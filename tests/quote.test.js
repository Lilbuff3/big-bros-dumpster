const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const handler = require("../api/quote");

function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    headers,
    body: null,
    setHeader(key, value) {
      headers[key.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

const VALID_QUOTE = {
  zip: "93611",
  size: "14",
  debris: "Household junk",
  date: "2026-12-20",
  placement: "Driveway",
  name: "Alex Rivera",
  phone: "(559) 555-0148",
  notes: "Gate code 1234",
  lang: "en",
  page: "/index.html",
  website: "",
};

test("rejects non-POST methods with 405 and Allow: POST", async () => {
  const req = { method: "GET", headers: {} };
  const res = createMockRes();
  await handler(req, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, "POST");
  assert.equal(res.body.ok, false);
});

test("rejects honeypot spam without calling email provider", async () => {
  handler.resetRateLimit();
  let fetchCalled = false;
  const origFetch = global.fetch;
  global.fetch = async () => {
    fetchCalled = true;
    return { ok: true, json: async () => ({ id: "email_1" }) };
  };

  try {
    const req = {
      method: "POST",
      headers: { "x-forwarded-for": "10.0.0.1" },
      body: { ...VALID_QUOTE, website: "https://spam.example" },
    };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.ok, false);
    assert.equal(fetchCalled, false);
  } finally {
    global.fetch = origFetch;
  }
});

test("validates required fields and returns field-level errors", async () => {
  handler.resetRateLimit();
  const req = {
    method: "POST",
    headers: { "x-forwarded-for": "10.0.0.2" },
    body: {
      zip: "9361",
      size: "30",
      debris: "",
      name: "   ",
      phone: "123",
    },
  };
  const res = createMockRes();
  await handler(req, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.ok, false);
  assert.ok(res.body.fields.zip);
  assert.ok(res.body.fields.size);
  assert.ok(res.body.fields.debris);
  assert.ok(res.body.fields.name);
  assert.ok(res.body.fields.phone);
});

test("dispatches email to will@bigbrosdumpster.com and optional SMS webhook, returning 200 with referenceId", async () => {
  handler.resetRateLimit();
  const calls = [];
  const origFetch = global.fetch;
  const origKey = process.env.RESEND_API_KEY;
  const origSmsUrl = process.env.SMS_WEBHOOK_URL;
  const origSmsSecret = process.env.SMS_WEBHOOK_SECRET;

  process.env.RESEND_API_KEY = "re_test_123";
  process.env.SMS_WEBHOOK_URL = "https://hooks.example.test/sms";
  process.env.SMS_WEBHOOK_SECRET = "secret_token";

  global.fetch = async (url, opts) => {
    calls.push({ url, opts, body: JSON.parse(opts.body) });
    return { ok: true, status: 200, json: async () => ({ id: "ok" }) };
  };

  try {
    const req = {
      method: "POST",
      headers: { "x-forwarded-for": "10.0.0.3" },
      body: VALID_QUOTE,
    };
    const res = createMockRes();
    await handler(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.match(res.body.referenceId, /^BB-93611-\d{3}$/);
    assert.equal(calls.length, 2);

    // Check Resend email payload
    const emailCall = calls[0];
    assert.equal(emailCall.url, "https://api.resend.com/emails");
    assert.equal(emailCall.opts.headers.Authorization, "Bearer re_test_123");
    assert.deepEqual(emailCall.body.to, ["will@bigbrosdumpster.com"]);
    assert.ok(emailCall.body.subject.includes(res.body.referenceId));
    assert.ok(emailCall.body.text.includes("Alex Rivera"));
    assert.ok(emailCall.body.text.includes("(559) 555-0148"));
    assert.ok(emailCall.body.text.includes("93611"));
    assert.ok(emailCall.body.text.includes("14 yard ($399 flat)"));
    assert.ok(emailCall.body.text.includes("Household junk"));
    assert.ok(emailCall.body.text.includes("Gate code 1234"));

    // Check optional SMS webhook payload
    const smsCall = calls[1];
    assert.equal(smsCall.url, "https://hooks.example.test/sms");
    assert.equal(smsCall.opts.headers.Authorization, "Bearer secret_token");
    assert.equal(smsCall.body.referenceId, res.body.referenceId);
    assert.equal(smsCall.body.zip, "93611");
  } finally {
    global.fetch = origFetch;
    if (origKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = origKey;
    if (origSmsUrl === undefined) delete process.env.SMS_WEBHOOK_URL;
    else process.env.SMS_WEBHOOK_URL = origSmsUrl;
    if (origSmsSecret === undefined) delete process.env.SMS_WEBHOOK_SECRET;
    else process.env.SMS_WEBHOOK_SECRET = origSmsSecret;
  }
});

test("enforces per-IP rate limiting with HTTP 429 and Retry-After", async () => {
  handler.resetRateLimit();
  const origFetch = global.fetch;
  const origKey = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = "re_test_123";
  global.fetch = async () => ({ ok: true, status: 200, json: async () => ({ id: "ok" }) });

  try {
    for (let i = 0; i < 5; i++) {
      const res = createMockRes();
      await handler(
        { method: "POST", headers: { "x-forwarded-for": "10.0.0.99" }, body: VALID_QUOTE },
        res
      );
      assert.equal(res.statusCode, 200);
    }

    const blockedRes = createMockRes();
    await handler(
      { method: "POST", headers: { "x-forwarded-for": "10.0.0.99" }, body: VALID_QUOTE },
      blockedRes
    );
    assert.equal(blockedRes.statusCode, 429);
    assert.ok(Number(blockedRes.headers["retry-after"]) > 0);
  } finally {
    global.fetch = origFetch;
    if (origKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = origKey;
  }
});

test("returns HTTP 502 when Resend provider returns an error", async () => {
  handler.resetRateLimit();
  const origFetch = global.fetch;
  const origKey = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = "re_test_123";
  global.fetch = async () => ({ ok: false, status: 500, text: async () => "Resend down" });

  try {
    const res = createMockRes();
    await handler(
      { method: "POST", headers: { "x-forwarded-for": "10.0.0.50" }, body: VALID_QUOTE },
      res
    );
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.ok, false);
  } finally {
    global.fetch = origFetch;
    if (origKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = origKey;
  }
});

test("i18n.js has complete EN/ES key parity and app.js has zero mailto redirects", () => {
  const i18nSrc = fs.readFileSync(path.join(__dirname, "..", "js", "i18n.js"), "utf8");
  const sandbox = {
    localStorage: { getItem: () => "en", setItem: () => {} },
    document: { querySelectorAll: () => [], documentElement: {} },
  };
  vm.runInNewContext(`${i18nSrc}\nthis.__i18n = i18n;`, sandbox);
  const enKeys = Object.keys(sandbox.__i18n.en).sort();
  const esKeys = Object.keys(sandbox.__i18n.es).sort();
  assert.deepEqual(enKeys, esKeys, "EN and ES keys in js/i18n.js must match 1-to-1");

  const appSrc = fs.readFileSync(path.join(__dirname, "..", "js", "app.js"), "utf8");
  assert.equal(appSrc.includes("mailto:"), false, "js/app.js must not contain mailto: redirects");
});
