const enc = new TextEncoder();
const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');
const unb64u = (value) => Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/') + '='.repeat((4-value.length%4)%4)), c => c.charCodeAt(0));
const json = (data, status=200) => new Response(JSON.stringify(data), { status, headers: { 'content-type':'application/json; charset=utf-8', 'cache-control':'no-store' } });
async function makeVapidToken(endpoint, env) {
  const audience = new URL(endpoint).origin;
  const now = Math.floor(Date.now()/1000);
  const head = b64u(enc.encode(JSON.stringify({ typ:'JWT', alg:'ES256' })));
  const body = b64u(enc.encode(JSON.stringify({ aud:audience, exp:now+12*60*60, sub:env.VAPID_SUBJECT || 'mailto:contact@aiartistcraft.com' })));
  const unsigned = `${head}.${body}`;
  const key = await crypto.subtle.importKey('pkcs8', unb64u(env.VAPID_PRIVATE_KEY), { name:'ECDSA', namedCurve:'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name:'ECDSA', hash:'SHA-256' }, key, enc.encode(unsigned));
  return `${unsigned}.${b64u(sig)}`;
}
async function hkdfBits(ikm, salt, info, length) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name:'HKDF', hash:'SHA-256', salt, info }, key, length*8));
}
async function encryptPayload(subscription, payload) {
  const clientPublic = unb64u(subscription.p256dh);
  const authSecret = unb64u(subscription.auth);
  const subscriberKey = await crypto.subtle.importKey('raw', clientPublic, { name:'ECDH', namedCurve:'P-256' }, false, []);
  const serverPair = await crypto.subtle.generateKey({ name:'ECDH', namedCurve:'P-256' }, true, ['deriveBits']);
  const serverPublic = new Uint8Array(await crypto.subtle.exportKey('raw', serverPair.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name:'ECDH', public:subscriberKey }, serverPair.privateKey, 256));
  const keyInfo = new Uint8Array([...enc.encode('WebPush: info\0'), ...clientPublic, ...serverPublic]);
  const ikm = await hkdfBits(shared, authSecret, keyInfo, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdfBits(ikm, salt, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdfBits(ikm, salt, enc.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const plain = new Uint8Array([...enc.encode(JSON.stringify(payload)), 2]);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name:'AES-GCM', iv:nonce, tagLength:128 }, aes, plain));
  const recordSize = new Uint8Array([0,0,16,0]);
  return new Uint8Array([...salt, ...recordSize, serverPublic.length, ...serverPublic, ...cipher]);
}
async function sendOne(subscription, payload, env) {
  const token = await makeVapidToken(subscription.endpoint, env);
  const body = await encryptPayload(subscription, payload);
  return fetch(subscription.endpoint, { method:'POST', headers: {
    'Authorization':`vapid t=${token}, k=${env.VAPID_PUBLIC_KEY}`,
    'Content-Encoding':'aes128gcm', 'Content-Type':'application/octet-stream', 'TTL':'86400'
  }, body });
}
function slugify(value) { return String(value || 'new-prompt').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'') || 'new-prompt'; }
export async function onRequestPost({ request, env }) {
  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_PUBLIC_KEY) return json({ error:'Push service is not configured. Add the required Cloudflare secrets first.' }, 503);
    const accessToken = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i,'');
    if (!accessToken) return json({ error:'Admin login required.' }, 401);
    const userResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers:{ apikey:env.SUPABASE_SERVICE_ROLE_KEY, authorization:`Bearer ${accessToken}` } });
    if (!userResponse.ok) return json({ error:'Admin session is invalid. Sign in again.' }, 401);
    const user = await userResponse.json();
    const adminResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(user.id)}&select=user_id&limit=1`, { headers:{ apikey:env.SUPABASE_SERVICE_ROLE_KEY, authorization:`Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } });
    const admins = await adminResponse.json();
    if (!adminResponse.ok || !admins.length) return json({ error:'This account is not an authorised administrator.' }, 403);
    const input = await request.json();
    const promptId = Number(input.promptId);
    if (!Number.isFinite(promptId) || promptId <= 0) return json({ error:'A valid prompt ID is required.' }, 400);
    const promptResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/prompts?id=eq.${promptId}&select=id,title,type,status&limit=1`, { headers:{ apikey:env.SUPABASE_SERVICE_ROLE_KEY, authorization:`Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } });
    const prompts = await promptResponse.json();
    if (!promptResponse.ok || !prompts.length || prompts[0].status !== 'published') return json({ error:'Only published prompts can trigger notifications.' }, 400);
    const prompt = prompts[0];
    const route = prompt.type === 'Video' ? 'video-prompts' : 'photo-prompts';
    const url = new URL(`/${route}/${slugify(prompt.title)}-${prompt.id}`, new URL(request.url).origin).href;
    const title = String(prompt.title || 'New AI Prompt').slice(0,180);
    const bodyText = 'A new prompt has just been published on AI Artist Craft.';
    const insertResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/site_notifications`, { method:'POST', headers:{ apikey:env.SUPABASE_SERVICE_ROLE_KEY, authorization:`Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, 'content-type':'application/json', Prefer:'return=representation' }, body:JSON.stringify({ prompt_id:promptId, title, body:bodyText, url, is_published:true }) });
    if (!insertResponse.ok) {
      const detail = await insertResponse.text().catch(() => '');
      if (insertResponse.status === 409 || detail.includes('site_notifications_prompt_id_unique')) return json({ ok:true, duplicate:true, sent:0 });
      console.error('Site notification insert failed:', insertResponse.status, detail.slice(0, 500));
      return json({ error:'Could not save the site notification.' }, 502);
    }
    const subscriptionsResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/push_subscriptions?select=endpoint,p256dh,auth`, { headers:{ apikey:env.SUPABASE_SERVICE_ROLE_KEY, authorization:`Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } });
    if (!subscriptionsResponse.ok) return json({ error:'Notification saved, but subscriptions could not be loaded.' }, 502);
    const subscriptions = await subscriptionsResponse.json();
    let sent=0, expired=0, failed=0;
    for (const subscription of subscriptions) {
      try {
        const response = await sendOne(subscription, { title:'AI Artist Craft · New Prompt', body:title, url, tag:`fpl-prompt-${promptId}` }, env);
        if (response.ok) sent++;
        else if (response.status===404 || response.status===410) {
          expired++;
          await fetch(`${env.SUPABASE_URL}/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(subscription.endpoint)}`, { method:'DELETE', headers:{ apikey:env.SUPABASE_SERVICE_ROLE_KEY, authorization:`Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } });
        } else failed++;
      } catch (_) { failed++; }
    }
    return json({ ok:true, siteNotification:true, subscriptions:subscriptions.length, sent, expired, failed });
  } catch (error) {
    console.error('Push notification error:', error?.message);
    return json({ error:'Push notification failed.' }, 500);
  }
}
