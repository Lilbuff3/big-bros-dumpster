const MAX_PAYLOAD_BYTES = 10 * 1024; // 10 KB
const DEFAULT_TO_EMAIL = "will@bigbrosdumpster.com";
const DEFAULT_FROM_EMAIL = "Big Bros Dumpster Rentals <quotes@bigbrosdumpster.com>";

function sendJson(res, statusCode, payload) {
  if (typeof res.status === "function" && typeof res.json === "function") {
    return res.status(statusCode).json(payload);
  }
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function cleanText(value, maxLen) {
  if (typeof value !== "string" && typeof value !== "number") return "";
  return String(value).replace(/\r\n/g, "\n").trim().slice(0, maxLen);
}

function stripHeaderBreaks(value) {
  return String(value || "").replace(/[\r\n]+/g, " ").trim();
}

async function readJsonBody(req) {
  const contentLength = Number(req.headers?.["content-length"] || 0);
  if (contentLength > MAX_PAYLOAD_BYTES) {
    return { error: "Payload too large.", status: 413 };
  }

  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "string") {
      if (Buffer.byteLength(req.body, "utf8") > MAX_PAYLOAD_BYTES) {
        return { error: "Payload too large.", status: 413 };
      }
      try {
        const parsed = JSON.parse(req.body);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return { error: "Invalid JSON payload.", status: 400 };
        }
        return { data: parsed };
      } catch {
        return { error: "Invalid JSON payload.", status: 400 };
      }
    }

    if (typeof req.body === "object" && !Array.isArray(req.body)) {
      const serialized = JSON.stringify(req.body);
      if (Buffer.byteLength(serialized, "utf8") > MAX_PAYLOAD_BYTES) {
        return { error: "Payload too large.", status: 413 };
      }
      return { data: req.body };
    }

    return { error: "Invalid JSON payload.", status: 400 };
  }

  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_PAYLOAD_BYTES) {
      return { error: "Payload too large.", status: 413 };
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) {
    return { error: "Empty request body.", status: 400 };
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { error: "Invalid JSON payload.", status: 400 };
    }
    return { data: parsed };
  } catch {
    return { error: "Invalid JSON payload.", status: 400 };
  }
}

function validateQuotePayload(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { error: "Invalid payload." };
  }

  // Honeypot check: reject silently with 400 and never trigger external delivery
  const honeypot = cleanText(raw.website || raw.honeypot || "", 200);
  if (honeypot.length > 0) {
    return { error: "Invalid submission." };
  }

  const zip = cleanText(raw.zip, 10);
  const size = cleanText(raw.size, 40);
  const debris = cleanText(raw.debris, 120);
  const date = cleanText(raw.date, 40);
  const placement = cleanText(raw.placement, 80);
  const name = cleanText(raw.name, 120);
  const phone = cleanText(raw.phone, 40);
  const notes = cleanText(raw.notes, 2000);
  const lang = cleanText(raw.lang, 10).toLowerCase() === "es" ? "es" : "en";

  if (!/^\d{5}$/.test(zip)) {
    return { error: "A valid 5-digit ZIP code is required." };
  }
  if (!size) {
    return { error: "Dumpster size is required." };
  }
  if (!debris) {
    return { error: "Debris type is required." };
  }
  if (!phone && !name) {
    return { error: "Phone number or name is required." };
  }

  const lead = { zip, size, debris, date, placement, name, phone, notes, lang };
  const summaryLines = [
    `ZIP: ${zip}`,
    `Size: ${size.toLowerCase().includes("yard") ? size : `${size} yard`}`,
    `Debris: ${debris}`,
    `Needed: ${date || "ASAP"}`,
    placement ? `Placement: ${placement}` : "",
    name ? `Name: ${name}` : "",
    phone ? `Phone: ${phone}` : "",
    notes ? `Notes: ${notes}` : ""
  ].filter(Boolean);

  return {
    lead,
    summary: summaryLines.join("\n")
  };
}

async function deliverViaResend(lead, summary, receivedAt) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;

  const toEmail = process.env.QUOTE_TO_EMAIL || DEFAULT_TO_EMAIL;
  const fromEmail = process.env.QUOTE_FROM_EMAIL || DEFAULT_FROM_EMAIL;
  const subject = stripHeaderBreaks(
    `New Dumpster Quote Request — ZIP ${lead.zip} (${lead.size} yd)`
  );
  const text = [
    "Big Bros Dumpster Quote Request",
    "",
    summary,
    "",
    `Language: ${lead.lang.toUpperCase()}`,
    `Received: ${receivedAt}`
  ].join("\n");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject,
      text
    })
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend failed (${response.status}): ${detail.slice(0, 200)}`);
  }
  return "resend";
}

async function deliverViaWebhook(lead, summary, receivedAt) {
  const webhookUrl = process.env.QUOTE_WEBHOOK_URL || process.env.SMS_WEBHOOK_URL;
  if (!webhookUrl) return null;

  const headers = { "Content-Type": "application/json" };
  if (process.env.QUOTE_WEBHOOK_SECRET) {
    headers["Authorization"] = `Bearer ${process.env.QUOTE_WEBHOOK_SECRET}`;
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({
      to: process.env.QUOTE_TO_EMAIL || DEFAULT_TO_EMAIL,
      summary,
      lead,
      receivedAt
    })
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Webhook failed (${response.status}): ${detail.slice(0, 200)}`);
  }
  return "webhook";
}

async function deliverViaTwilio(lead, summary) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  const to = process.env.TWILIO_TO_NUMBER;
  if (!sid || !token || !from || !to) return null;

  const auth = Buffer.from(`${sid}:${token}`).toString("base64");
  const body = new URLSearchParams({
    From: from,
    To: to,
    Body: `Big Bros Quote (${lead.lang.toUpperCase()}):\n${summary}`
  });

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
    {
      method: "POST",
      headers: {
        "Authorization": `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: body.toString()
    }
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Twilio failed (${response.status}): ${detail.slice(0, 200)}`);
  }
  return "twilio";
}

async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { ok: false, error: "Method not allowed." });
  }

  const bodyResult = await readJsonBody(req);
  if (bodyResult.error) {
    return sendJson(res, bodyResult.status || 400, { ok: false, error: bodyResult.error });
  }

  const validated = validateQuotePayload(bodyResult.data);
  if (validated.error) {
    return sendJson(res, 400, { ok: false, error: validated.error });
  }

  const receivedAt = new Date().toISOString();
  const { lead, summary } = validated;

  const hasProvider = Boolean(
    process.env.RESEND_API_KEY ||
    process.env.QUOTE_WEBHOOK_URL ||
    process.env.SMS_WEBHOOK_URL ||
    (process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM_NUMBER &&
      process.env.TWILIO_TO_NUMBER)
  );

  if (!hasProvider) {
    return sendJson(res, 503, {
      ok: false,
      error: "Quote delivery service is not configured."
    });
  }

  const results = await Promise.allSettled([
    deliverViaResend(lead, summary, receivedAt),
    deliverViaWebhook(lead, summary, receivedAt),
    deliverViaTwilio(lead, summary)
  ]);

  const delivered = results
    .filter(r => r.status === "fulfilled" && r.value)
    .map(r => r.value);

  if (delivered.length === 0) {
    return sendJson(res, 502, {
      ok: false,
      error: "Unable to deliver quote request right now."
    });
  }

  return sendJson(res, 200, {
    ok: true,
    receivedAt,
    summary
  });
}

handler.validateQuotePayload = validateQuotePayload;
handler.MAX_PAYLOAD_BYTES = MAX_PAYLOAD_BYTES;

module.exports = handler;
