const ALLOWED_ORIGINS = new Set([
  'https://aiartistcraft.com',
  'https://www.aiartistcraft.com',
  'http://127.0.0.1:8788',
  'http://localhost:8788'
]);
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;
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

export async function onRequestOptions({ request }) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function onRequestPost({ request, env }) {
  try {
    if (!checkRateLimit(request)) {
      return json(request, { error: 'Too many lookups. Please wait a few minutes and try again.' }, 429);
    }
    const b = await request.json();
    const ticket = String(b.complaint_number || '').trim().toUpperCase();
    const email = String(b.email || '').trim().toLowerCase();
    if (!/^AAC-\d{8}-\d{5,}$/.test(ticket) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json(request, { error: 'Enter a valid complaint number and email.' }, 400);
    }
    const base = String(env.SUPABASE_URL || '').replace(/\/$/, '');
    const key = env.SUPABASE_SERVICE_ROLE_KEY;
    if (!base || !key) {
      console.error('Complaint track missing Supabase secrets');
      return json(request, { error: 'Service temporarily unavailable. Please try again later.' }, 503);
    }
    const q = new URLSearchParams({
      complaint_number: `eq.${ticket}`,
      email: `eq.${email}`,
      select: 'complaint_number,name,subject,message,status,admin_reply,created_at,updated_at,replied_at',
      limit: '1'
    });
    const r = await fetch(`${base}/rest/v1/complaints?${q}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!r.ok) {
      console.error('Complaint track failed:', r.status);
      return json(request, { error: 'Could not check complaint status.' }, 502);
    }
    const rows = await r.json();
    if (!rows.length) return json(request, { error: 'No complaint found with this number and email.' }, 404);
    return json(request, { ok: true, complaint: rows[0] });
  } catch (e) {
    console.error('Complaint track error:', e?.message);
    return json(request, { error: 'Could not check status.' }, 500);
  }
}
