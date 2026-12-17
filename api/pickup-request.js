// Vercel Serverless Function: /api/pickup-request
// Handles online pickup, swap-out, and rental extension requests for Big Bros Dumpster Rentals.

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX = 10;
const ipHits = new Map();

const VALID_MODES = new Set(["pickup", "swap", "extend"]);
const VALID_SIZES = new Set(["14", "20", "14-yard", "20-yard"]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ZIP_RE = /^\d{5}$/;

function getClientIp(req) {
  const fwd = req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"]);
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return (req.socket && req.socket.remoteAddress) || "unknown";
}

function isRateLimited(ip, now = Date.now()) {
  const recent = (ipHits.get(ip) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}

function cleanText(val, maxLen = 200) {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function normalizeSize(val) {
  const raw = cleanText(String(val || ""), 16).toLowerCase();
  if (raw === "14" || raw === "14-yard") return "14-yard";
  if (raw === "20" || raw === "20-yard") return "20-yard";
  return "";
}

function generateReferenceCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `BB-${suffix}`;
}

function validatePayload(body) {
  const errors = {};
  const mode = cleanText(body.mode, 20).toLowerCase();
  const address = cleanText(body.address, 200);
  const zip = cleanText(body.zip, 10);
  const name = cleanText(body.name, 120);
  const phone = cleanText(body.phone, 40);
  const currentSize = normalizeSize(body.currentSize);
  const replacementSize = normalizeSize(body.replacementSize);
  const jobsiteContact = cleanText(body.jobsiteContact, 120);
  const preferredDate = cleanText(body.preferredDate, 20);
  const newPickupDate = cleanText(body.newPickupDate, 20);
  const timeWindow = cleanText(body.timeWindow, 60);
  const notes = cleanText(body.notes, 600);
  const readinessLevel = Boolean(body.readinessLevel);
  const readinessClear = Boolean(body.readinessClear);
  const lang = cleanText(body.lang, 5) === "es" ? "es" : "en";

  if (!VALID_MODES.has(mode)) {
    errors.mode = "Invalid request type.";
  }
  if (address.length < 4) {
    errors.address = "Delivery street address is required.";
  }
  if (!ZIP_RE.test(zip)) {
    errors.zip = "Enter a valid 5-digit ZIP code.";
  }
  if (name.length < 2) {
    errors.name = "Your name is required.";
  }
  const phoneDigits = phone.replace(/\D/g, "");
  if (phoneDigits.length < 10) {
    errors.phone = "Enter a valid 10-digit mobile phone number.";
  }
  if (!currentSize) {
    errors.currentSize = "Select your current dumpster size.";
  }

  if (mode === "pickup" || mode === "swap") {
    if (!DATE_RE.test(preferredDate)) {
      errors.preferredDate = "Select a preferred date.";
    }
    if (!timeWindow) {
      errors.timeWindow = "Select a preferred time window.";
    }
    if (!readinessLevel) {
      errors.readinessLevel = "Confirm debris is level with the top rails.";
    }
    if (!readinessClear) {
      errors.readinessClear = "Confirm driveway and gate are clear.";
    }
  }

  if (mode === "swap" && !replacementSize) {
    errors.replacementSize = "Select a replacement dumpster size.";
  }

  if (mode === "extend") {
    if (!DATE_RE.test(newPickupDate)) {
      errors.newPickupDate = "Select your requested new pickup date.";
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      mode,
      address,
      zip,
      name,
      phone,
      currentSize,
      replacementSize: mode === "swap" ? replacementSize : "",
      jobsiteContact: mode === "swap" ? jobsiteContact : "",
      preferredDate: mode === "extend" ? newPickupDate : preferredDate,
      newPickupDate: mode === "extend" ? newPickupDate : "",
      timeWindow,
      readinessLevel: mode === "extend" ? false : readinessLevel,
      readinessClear: mode === "extend" ? false : readinessClear,
      notes,
      lang
    }
  };
}

async function forwardToDispatch(record) {
  const webhookUrl = process.env.PICKUP_WEBHOOK_URL;
  if (webhookUrl && typeof fetch === "function") {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const resp = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
        signal: controller.signal
      });
      if (!resp.ok) {
        throw new Error(`Dispatch webhook returned ${resp.status}`);
      }
      return { forwarded: true, channel: "webhook" };
    } finally {
      clearTimeout(timer);
    }
  }

  // Always log structured dispatch record for Vercel runtime logs when no webhook is set
  console.info("[big-bros-pickup-request]", JSON.stringify(record));
  return { forwarded: true, channel: "log" };
}

async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    res.setHeader("Retry-After", "600");
    return res.status(429).json({
      ok: false,
      error: "Too many requests. Please wait a few minutes or text (559) 495-8034."
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (e) {
      return res.status(400).json({ ok: false, error: "Invalid JSON payload." });
    }
  }

  if (!body || typeof body !== "object") {
    return res.status(400).json({ ok: false, error: "Missing request payload." });
  }

  // Honeypot spam trap: silently acknowledge without forwarding
  if (cleanText(body.website, 100)) {
    return res.status(200).json({
      ok: true,
      referenceCode: generateReferenceCode(),
      receivedAt: new Date().toISOString(),
      commitment: "Pickup within 24 hours"
    });
  }

  const result = validatePayload(body);
  if (!result.valid) {
    return res.status(400).json({
      ok: false,
      error: "Please check the highlighted fields.",
      fields: result.errors
    });
  }

  const referenceCode = generateReferenceCode();
  const receivedAt = new Date().toISOString();
  const dispatchRecord = {
    referenceCode,
    receivedAt,
    ...result.data
  };

  try {
    await forwardToDispatch(dispatchRecord);
  } catch (err) {
    console.error("[big-bros-pickup-request] dispatch forwarding failed:", err.message);
    return res.status(502).json({
      ok: false,
      error: "Unable to reach dispatch right now. Please use the text or email fallback."
    });
  }

  return res.status(200).json({
    ok: true,
    referenceCode,
    receivedAt,
    commitment: "Pickup within 24 hours",
    summary: result.data
  });
}

handler._resetRateLimit = () => ipHits.clear();
handler._validatePayload = validatePayload;

module.exports = handler;
