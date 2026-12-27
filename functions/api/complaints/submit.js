const ALLOWED_ORIGINS = new Set([
  'https://aiartistcraft.com',
  'https://www.aiartistcraft.com',
  'http://127.0.0.1:8788',
  'http://localhost:8788'
]);
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const ipBuckets = new Map();

function corsHeaders(request) {
  const origin = request?.headers?.get('Origin') || '';
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://aiartistcraft.com';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin'
  };
}

function json(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(request),
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}

function checkRateLimit(request) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const now = Date.now();
  const recent = (ipBuckets.get(ip) || []).filter(ts => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipBuckets.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipBuckets.set(ip, recent);
  if (ipBuckets.size > 2000) {
    for (const [k, v] of ipBuckets) {
      if (!v.some(ts => now - ts < RATE_WINDOW_MS)) ipBuckets.delete(k);
    }
  }
  return true;
}

async function verifyOptionalTurnstile(env, request, token) {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;
  const form = new URLSearchParams({
    secret: env.TURNSTILE_SECRET_KEY,
    response: String(token),
    remoteip: request.headers.get('CF-Connecting-IP') || ''
  });
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form
  });
  if (!res.ok) return false;
  const outcome = await res.json().catch(() => ({}));
  return outcome.success === true;
}

async function sendEmail(env, to, subject, html) {
  if (!env.RESEND_API_KEY) throw new Error('Email service is not configured.');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.COMPLAINT_FROM_EMAIL || 'AI Artist Craft <contact@aiartistcraft.com>',
      to: [to],
      subject,
      html
    })
  });
  if (!r.ok) throw new Error(`Email provider returned ${r.status}`);
  return r.json();
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function onRequestOptions({ request }) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function onRequestPost({ request, env }) {
  try {
    if (!checkRateLimit(request)) {
      return json(request, { error: 'Too many submissions. Please wait a few minutes and try again.' }, 429);
    }
    const b = await request.json();
    const name = String(b.name || '').trim();
    const email = String(b.email || '').trim().toLowerCase();
    const subject = String(b.subject || '').trim();
    const message = String(b.message || '').trim();
    if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !subject || subject.length > 180 || message.length < 5 || message.length > 5000) {
      return json(request, { error: 'Please check your name, email, subject and message.' }, 400);
    }
    // Honeypot bot trap
    if (String(b.website || '').trim()) return json(request, { ok: true });
    // Activates automatically when TURNSTILE_SECRET_KEY is configured in Cloudflare
    if (!(await verifyOptionalTurnstile(env, request, b.turnstile_token || b['cf-turnstile-response']))) {
      return json(request, { error: 'Human verification failed. Please try again.' }, 403);
    }
    const base = String(env.SUPABASE_URL || '').replace(/\/$/, '');
    const key = env.SUPABASE_SERVICE_ROLE_KEY;
    if (!base || !key) {
      console.error('Complaint submit missing Supabase secrets');
      return json(request, { error: 'Service temporarily unavailable. Please try again later.' }, 503);
    }
    const r = await fetch(`${base}/rest/v1/complaints`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({ name, email, subject, message, status: 'new' })
    });
    if (!r.ok) {
      const detail = await r.text().catch(() => '');
      console.error('Complaint insert failed:', r.status, detail.slice(0, 1200));
      return json(request, { error: 'Could not save the complaint. Please try again later.' }, 502);
    }
    const [row] = await r.json();
    if (!row?.complaint_number) {
      console.error('Complaint saved without complaint_number');
      return json(request, { error: 'Could not generate a complaint ticket. Please contact support.' }, 500);
    }
    const link = `${new URL(request.url).origin}/track-complaint`;
    let emailSent = true;
    try {
      await sendEmail(
        env,
        email,
        `Complaint registered: ${row.complaint_number}`,
        `<p>Hello ${esc(name)},</p><p>Your message has been received by AI Artist Craft.</p><p><b>Complaint Number: ${esc(row.complaint_number)}</b></p><p>To check its status, visit <a href="${link}">${link}</a> and enter your complaint number and email address.</p><p>AI Artist Craft Support</p>`
      );
    } catch (e) {
      console.error('Complaint confirmation email failed:', e?.message);
      emailSent = false;
    }
    return json(request, { ok: true, complaint_number: row.complaint_number, email_sent: emailSent });
  } catch (e) {
    console.error('Complaint submit error:', e?.message);
    return json(request, { error: 'Could not submit complaint. Please try again.' }, 500);
  }
}
