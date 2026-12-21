'use strict';

const FLAT_RATE_PRICES = Object.freeze({
  '14': {
    cents: 39900,
    dollars: 399,
    labelEn: '14-Yard Dumpster Rental — Flat Rate',
    labelEs: 'Renta de Contenedor de 14 Yardas — Precio Fijo'
  },
  '20': {
    cents: 49900,
    dollars: 499,
    labelEn: '20-Yard Dumpster Rental — Flat Rate',
    labelEs: 'Renta de Contenedor de 20 Yardas — Precio Fijo'
  }
});

const CORE_ZIPS = new Set([
  // Fresno
  '93701', '93702', '93703', '93704', '93705', '93706', '93710', '93711',
  '93720', '93721', '93722', '93723', '93725', '93726', '93727', '93728', '93730',
  // Clovis
  '93611', '93612', '93619'
]);

const TIME_SLOTS = Object.freeze({
  '08:00': '8:00 AM – 9:00 AM',
  '09:00': '9:00 AM – 10:00 AM',
  '10:00': '10:00 AM – 11:00 AM',
  '11:00': '11:00 AM – 12:00 PM',
  '12:00': '12:00 PM – 1:00 PM',
  '13:00': '1:00 PM – 2:00 PM',
  '14:00': '2:00 PM – 3:00 PM',
  '15:00': '3:00 PM – 4:00 PM',
  '16:00': '4:00 PM – 5:00 PM',
  '17:00': '5:00 PM – 6:00 PM',
  '18:00': '6:00 PM – 7:00 PM',
  '19:00': '7:00 PM – 8:00 PM',
  '20:00': '8:00 PM – 9:00 PM',
  '21:00': '9:00 PM – 10:00 PM',
  '22:00': '10:00 PM – 11:00 PM',
  '23:00': '11:00 PM – 12:00 AM',
  '00:00': '12:00 AM – 1:00 AM'
});

const HEAVY_DEBRIS_PATTERN = /\b(dirt|soil|concrete|asphalt|brick|masonry|roofing|shingles?|heavy)\b/i;

function getTodayPacificISO(now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(now);
    const y = parts.find(p => p.type === 'year')?.value;
    const m = parts.find(p => p.type === 'month')?.value;
    const d = parts.find(p => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch (_) {
    // Fallback to UTC date
  }
  return now.toISOString().slice(0, 10);
}

function isValidCalendarDate(isoDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function sanitizeReturnPath(rawPath) {
  if (typeof rawPath !== 'string') return '/fresno';
  const trimmed = rawPath.trim();
  if (/^\/[a-z0-9\-/]*(\.html)?$/i.test(trimmed) && !trimmed.includes('..') && !trimmed.startsWith('//')) {
    return trimmed === '/' ? '/fresno' : trimmed;
  }
  return '/fresno';
}

function isHeavyDebris(debris) {
  return HEAVY_DEBRIS_PATTERN.test(String(debris || ''));
}

function validateBookingPayload(body, now = new Date()) {
  if (!body || typeof body !== 'object') {
    return { ok: false, status: 400, code: 'INVALID_BODY', field: 'body', error: 'Invalid request body.' };
  }

  const size = String(body.size || '').trim();
  const priceInfo = FLAT_RATE_PRICES[size];
  if (!priceInfo) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_SIZE',
      field: 'size',
      error: 'Please choose either the 14-yard ($399) or 20-yard ($499) dumpster.'
    };
  }

  const date = String(body.date || '').trim();
  if (!isValidCalendarDate(date)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_DATE',
      field: 'date',
      error: 'Please select a valid delivery date.'
    };
  }

  const todayISO = getTodayPacificISO(now);
  if (date < todayISO) {
    return {
      ok: false,
      status: 400,
      code: 'PAST_DATE',
      field: 'date',
      error: 'Delivery date must be today or in the future.'
    };
  }

  const maxDate = new Date(now.getTime() + 185 * 24 * 60 * 60 * 1000);
  const maxISO = getTodayPacificISO(maxDate);
  if (date > maxISO) {
    return {
      ok: false,
      status: 400,
      code: 'DATE_TOO_FAR',
      field: 'date',
      error: 'Please choose a delivery date within the next 6 months.'
    };
  }

  const timeSlotRaw = String(body.timeSlot || '').trim();
  const timeLabel = TIME_SLOTS[timeSlotRaw];
  if (!timeLabel) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_TIME_SLOT',
      field: 'timeSlot',
      error: 'Please select a 1-hour delivery window.'
    };
  }

  const debris = String(body.debris || '').trim();
  if (!debris || debris.length > 100) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_DEBRIS',
      field: 'debris',
      error: 'Please select a debris type.'
    };
  }

  if (isHeavyDebris(debris)) {
    return {
      ok: false,
      status: 400,
      code: 'HEAVY_DEBRIS_QUOTE_REQUIRED',
      field: 'debris',
      error: 'Dirt, concrete, and roofing require an upfront custom quote. Please text us at (559) 495-8034.'
    };
  }

  const zip = String(body.zip || '').trim();
  if (!/^\d{5}$/.test(zip)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_ZIP',
      field: 'zip',
      error: 'Please enter a valid 5-digit delivery ZIP code.'
    };
  }

  if (!CORE_ZIPS.has(zip)) {
    return {
      ok: false,
      status: 400,
      code: 'OUT_OF_AREA_ZIP',
      field: 'zip',
      error: 'This ZIP code is outside our flat-rate Fresno & Clovis zone. Please text us for a custom quote.'
    };
  }

  const address = String(body.address || '').trim();
  if (address.length < 5 || address.length > 200) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_ADDRESS',
      field: 'address',
      error: 'Please enter a valid street address for delivery.'
    };
  }

  const lang = String(body.lang || 'en').toLowerCase() === 'es' ? 'es' : 'en';
  const returnPath = sanitizeReturnPath(body.returnPath);

  return {
    ok: true,
    data: {
      size,
      priceInfo,
      date,
      timeSlot: timeSlotRaw,
      timeLabel,
      debris,
      zip,
      address,
      lang,
      returnPath
    }
  };
}

function resolveOrigin(req) {
  if (process.env.SITE_URL) {
    return process.env.SITE_URL.replace(/\/+$/, '');
  }
  const proto = (req.headers && req.headers['x-forwarded-proto']) || 'https';
  const host = (req.headers && (req.headers['x-forwarded-host'] || req.headers.host)) || 'bigbrosdumpster.com';
  return `${proto}://${host}`;
}

function buildStripeParams(order, origin) {
  const { size, priceInfo, date, timeSlot, timeLabel, debris, zip, address, lang, returnPath } = order;
  const productName = lang === 'es' ? priceInfo.labelEs : priceInfo.labelEn;
  const description = lang === 'es'
    ? `Renta de 7 días · Entrega ${date} (${timeLabel}) · ${debris} · ${address}, ZIP ${zip}. Incluye hasta 1 tonelada. Cancelación gratis antes de las 3 p.m. del día anterior.`
    : `7-day rental · Delivery ${date} (${timeLabel}) · ${debris} · ${address}, ZIP ${zip}. Includes up to 1 ton. Free cancellation before 3 p.m. the day before delivery.`;

  const submitMsg = lang === 'es'
    ? 'Cobro único al reservar, sin cargos ocultos. Cancelación o reprogramación gratis antes de las 3 p.m. del día anterior.'
    : 'Charged now with zero hidden fees. Free cancellation or rescheduling before 3 p.m. the day before delivery.';

  const successParams = new URLSearchParams({
    size,
    date,
    time: timeLabel,
    debris,
    zip
  });
  const successUrl = `${origin}/order-confirmed?session_id={CHECKOUT_SESSION_ID}&${successParams.toString()}`;
  const cancelUrl = `${origin}${returnPath}?order=canceled#booking`;

  const params = new URLSearchParams();
  params.set('mode', 'payment');
  params.set('payment_method_types[0]', 'card');
  params.set('locale', lang);
  params.set('phone_number_collection[enabled]', 'true');
  params.set('success_url', successUrl);
  params.set('cancel_url', cancelUrl);

  params.set('line_items[0][quantity]', '1');
  params.set('line_items[0][price_data][currency]', 'usd');
  params.set('line_items[0][price_data][unit_amount]', String(priceInfo.cents));
  params.set('line_items[0][price_data][product_data][name]', productName);
  params.set('line_items[0][price_data][product_data][description]', description);

  params.set('custom_text[submit][message]', submitMsg);

  const meta = {
    size: `${size} yard`,
    flat_rate_usd: String(priceInfo.dollars),
    delivery_date: date,
    delivery_window: timeLabel,
    delivery_time_code: timeSlot,
    debris_type: debris,
    delivery_zip: zip,
    delivery_address: address,
    source_page: returnPath
  };

  for (const [k, v] of Object.entries(meta)) {
    params.set(`metadata[${k}]`, v);
    params.set(`payment_intent_data[metadata][${k}]`, v);
  }

  return params;
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 32768) {
        reject(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.', code: 'METHOD_NOT_ALLOWED' });
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch (_) {
    return res.status(400).json({ error: 'Malformed JSON request body.', code: 'INVALID_JSON' });
  }

  const validation = validateBookingPayload(body);
  if (!validation.ok) {
    return res.status(validation.status).json({
      error: validation.error,
      code: validation.code,
      field: validation.field
    });
  }

  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecretKey) {
    return res.status(503).json({
      error: 'Online checkout is temporarily unavailable. Please text or call (559) 495-8034 to book.',
      code: 'STRIPE_NOT_CONFIGURED'
    });
  }

  const origin = resolveOrigin(req);
  const stripeParams = buildStripeParams(validation.data, origin);

  try {
    const fetchImpl = handler._fetch || globalThis.fetch;
    const stripeResp = await fetchImpl('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeSecretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: stripeParams.toString()
    });

    const stripeData = await stripeResp.json();
    if (!stripeResp.ok || !stripeData.url) {
      return res.status(502).json({
        error: 'Unable to start checkout right now. Please try again or text (559) 495-8034.',
        code: 'STRIPE_API_ERROR'
      });
    }

    return res.status(200).json({
      url: stripeData.url,
      id: stripeData.id
    });
  } catch (_) {
    return res.status(502).json({
      error: 'Unable to connect to payment processor. Please try again or text (559) 495-8034.',
      code: 'STRIPE_NETWORK_ERROR'
    });
  }
}

handler.FLAT_RATE_PRICES = FLAT_RATE_PRICES;
handler.CORE_ZIPS = CORE_ZIPS;
handler.TIME_SLOTS = TIME_SLOTS;
handler.isHeavyDebris = isHeavyDebris;
handler.validateBookingPayload = validateBookingPayload;
handler.buildStripeParams = buildStripeParams;
handler.sanitizeReturnPath = sanitizeReturnPath;

module.exports = handler;
