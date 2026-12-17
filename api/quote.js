const crypto = require("crypto");

const DEFAULT_TO_EMAIL = "will@bigbrosdumpster.com";
const DEFAULT_FROM_EMAIL = "Big Bros Website <quotes@bigbrosdumpster.com>";
const RESEND_API_URL = "https://api.resend.com/emails";

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_REQUESTS = 5;
const rateLimitStore = new Map();

const FLAT_RATES = {
  "14": "$399 flat",
  "20": "$499 flat",
};

function sanitizeString(value, maxLen = 200) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getClientIp(req) {
  const forwarded = req.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = req.headers?.["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function checkRateLimit(ip, now = Date.now()) {
  // Periodic cleanup of stale entries
  if (rateLimitStore.size > 500) {
    for (const [key, timestamps] of rateLimitStore.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) {
        rateLimitStore.delete(key);
      } else {
        rateLimitStore.set(key, fresh);
      }
    }
  }

  const timestamps = (rateLimitStore.get(ip) || []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(
      1,
      Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000)
    );
    rateLimitStore.set(ip, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  rateLimitStore.set(ip, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

function resetRateLimit() {
  rateLimitStore.clear();
}

function validatePayload(body) {
  const data = body && typeof body === "object" ? body : {};

  // Hidden honeypot check (automated spam bots often fill hidden inputs)
  const honeypot = sanitizeString(data.website || data._gotcha || "", 100);
  if (honeypot) {
    return { ok: false, spam: true, error: "Invalid submission.", fields: {} };
  }

  const zip = sanitizeString(String(data.zip ?? ""), 10);
  const size = sanitizeString(String(data.size ?? ""), 10);
  const debris = sanitizeString(String(data.debris ?? ""), 120);
  const date = sanitizeString(String(data.date ?? ""), 40);
  const placement = sanitizeString(String(data.placement ?? ""), 80);
  const name = sanitizeString(String(data.name ?? ""), 120);
  const phone = sanitizeString(String(data.phone ?? ""), 40);
  const notes = sanitizeString(String(data.notes ?? ""), 1000);
  const lang = data.lang === "es" ? "es" : "en";
  const page = sanitizeString(String(data.page ?? "/"), 200) || "/";

  const fields = {};

  if (!/^\d{5}$/.test(zip)) {
    fields.zip = "Enter a valid 5-digit ZIP code.";
  }
  if (size !== "14" && size !== "20") {
    fields.size = "Choose a 14-yard or 20-yard dumpster.";
  }
  if (!debris) {
    fields.debris = "Select a debris type.";
  }
  if (!name) {
    fields.name = "Enter your name.";
  }
  const phoneDigits = phone.replace(/\D/g, "");
  if (!phone || phoneDigits.length < 7 || phoneDigits.length > 15) {
    fields.phone = "Enter a valid phone number.";
  }

  if (Object.keys(fields).length > 0) {
    return {
      ok: false,
      spam: false,
      error: "Please check the required fields and try again.",
      fields,
    };
  }

  return {
    ok: true,
    spam: false,
    quote: {
      zip,
      size,
      debris,
      date: date || "ASAP",
      placement: placement || "Driveway",
      name,
      phone,
      notes,
      lang,
      page,
    },
  };
}

function generateReferenceId(zip) {
  const suffix = crypto.randomInt(100, 1000);
  return `BB-${zip}-${suffix}`;
}

function buildEmailContent(quote, referenceId, receivedAt) {
  const rate = FLAT_RATES[quote.size] || "";
  const subject = `New Quote Request ${referenceId} — ${quote.size}yd (${quote.zip})`;

  const textLines = [
    "Big Bros Dumpster Rentals — New Web Quote Request",
    "=================================================",
    `Reference ID: ${referenceId}`,
    `Received:     ${receivedAt}`,
    `Language:     ${quote.lang.toUpperCase()}`,
    `Page:         ${quote.page}`,
    "",
    `Name:         ${quote.name}`,
    `Phone:        ${quote.phone}`,
    `ZIP:          ${quote.zip}`,
    `Size:         ${quote.size} yard (${rate})`,
    `Debris:       ${quote.debris}`,
    `Needed:       ${quote.date}`,
    `Placement:    ${quote.placement}`,
    quote.notes ? `Notes:        ${quote.notes}` : "",
  ].filter(Boolean);

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1F2A22; max-width: 560px; line-height: 1.5;">
      <p style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #96582E; font-weight: 700; margin: 0 0 6px;">New Web Quote Request</p>
      <h2 style="margin: 0 0 16px; font-size: 22px;">Reference ID: ${escapeHtml(referenceId)}</h2>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr><td style="padding: 8px 0; border-bottom: 1px solid #DEE3D6; color: #66716A; width: 120px;">Contact</td><td style="padding: 8px 0; border-bottom: 1px solid #DEE3D6;"><strong>${escapeHtml(quote.name)}</strong> · ${escapeHtml(quote.phone)}</td></tr>
        <tr><td style="padding: 8px 0; border-bottom: 1px solid #DEE3D6; color: #66716A;">ZIP</td><td style="padding: 8px 0; border-bottom: 1px solid #DEE3D6;">${escapeHtml(quote.zip)}</td></tr>
        <tr><td style="padding: 8px 0; border-bottom: 1px solid #DEE3D6; color: #66716A;">Size</td><td style="padding: 8px 0; border-bottom: 1px solid #DEE3D6;">${escapeHtml(quote.size)} yard (${escapeHtml(rate)})</td></tr>
        <tr><td style="padding: 8px 0; border-bottom: 1px solid #DEE3D6; color: #66716A;">Debris</td><td style="padding: 8px 0; border-bottom: 1px solid #DEE3D6;">${escapeHtml(quote.debris)}</td></tr>
        <tr><td style="padding: 8px 0; border-bottom: 1px solid #DEE3D6; color: #66716A;">Delivery</td><td style="padding: 8px 0; border-bottom: 1px solid #DEE3D6;">${escapeHtml(quote.date)} · ${escapeHtml(quote.placement)}</td></tr>
        ${quote.notes ? `<tr><td style="padding: 8px 0; border-bottom: 1px solid #DEE3D6; color: #66716A;">Notes</td><td style="padding: 8px 0; border-bottom: 1px solid #DEE3D6;">${escapeHtml(quote.notes)}</td></tr>` : ""}
        <tr><td style="padding: 8px 0; color: #66716A;">Metadata</td><td style="padding: 8px 0; color: #66716A;">Lang: ${escapeHtml(quote.lang.toUpperCase())} · Page: ${escapeHtml(quote.page)} · ${escapeHtml(receivedAt)}</td></tr>
      </table>
    </div>
  `.trim();

  return { subject, text: textLines.join("\n"), html };
}

async function sendEmailViaResend(quote, referenceId, receivedAt) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured");
  }

  const toEmail = process.env.QUOTE_TO_EMAIL || DEFAULT_TO_EMAIL;
  const fromEmail = process.env.QUOTE_FROM_EMAIL || DEFAULT_FROM_EMAIL;
  const { subject, text, html } = buildEmailContent(quote, referenceId, receivedAt);

  const response = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Resend API error (${response.status}): ${errText.slice(0, 200)}`);
  }

  return response.json().catch(() => ({}));
}

async function dispatchOptionalSmsWebhook(quote, referenceId, receivedAt) {
  const webhookUrl = process.env.SMS_WEBHOOK_URL;
  if (!webhookUrl) return;

  const headers = { "Content-Type": "application/json" };
  if (process.env.SMS_WEBHOOK_SECRET) {
    headers.Authorization = `Bearer ${process.env.SMS_WEBHOOK_SECRET}`;
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        referenceId,
        receivedAt,
        ...quote,
      }),
    });
    if (!res.ok) {
      console.error(`SMS webhook returned ${res.status}`);
    }
  } catch (err) {
    console.error("SMS webhook dispatch failed:", err.message);
  }
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: "Invalid JSON payload." });
    }
  }

  const validation = validatePayload(body);
  if (!validation.ok) {
    return res.status(400).json({
      ok: false,
      error: validation.error,
      fields: validation.fields,
    });
  }

  const clientIp = getClientIp(req);
  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec));
    return res.status(429).json({
      ok: false,
      error: "Too many quote requests. Please wait a few minutes or call (559) 495-8034.",
    });
  }

  const { quote } = validation;
  const referenceId = generateReferenceId(quote.zip);
  const receivedAt = new Date().toISOString();

  try {
    await sendEmailViaResend(quote, referenceId, receivedAt);
    await dispatchOptionalSmsWebhook(quote, referenceId, receivedAt);
  } catch (err) {
    console.error("Quote delivery failed:", err.message);
    return res.status(502).json({
      ok: false,
      error: "We could not send your request right now. Please retry or call (559) 495-8034.",
    });
  }

  return res.status(200).json({
    ok: true,
    referenceId,
    receivedAt,
  });
}

handler.validatePayload = validatePayload;
handler.checkRateLimit = checkRateLimit;
handler.resetRateLimit = resetRateLimit;
handler.generateReferenceId = generateReferenceId;
handler.buildEmailContent = buildEmailContent;

module.exports = handler;
