var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// .wrangler/tmp/pages-rwZj9g/functionsWorker-0.1898937083997273.mjs
var __defProp2 = Object.defineProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
var cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
var json = /* @__PURE__ */ __name2((d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } }), "json");
var esc = /* @__PURE__ */ __name2((s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), "esc");
async function onRequestOptions() {
  return new Response(null, { status: 204, headers: cors });
}
__name(onRequestOptions, "onRequestOptions");
__name2(onRequestOptions, "onRequestOptions");
async function onRequestPost({ request, env }) {
  try {
    const auth = request.headers.get("Authorization") || "";
    if (!auth.startsWith("Bearer ")) return json({ error: "Admin sign-in required." }, 401);
    const base = String(env.SUPABASE_URL || "").replace(/\/$/, ""), key = env.SUPABASE_SERVICE_ROLE_KEY;
    const u = await fetch(`${base}/auth/v1/user`, { headers: { apikey: key, Authorization: auth } });
    if (!u.ok) return json({ error: "Admin session expired. Sign in again." }, 401);
    const adminCheck = await fetch(`${base}/rest/v1/rpc/is_admin`, { method: "POST", headers: { apikey: key, Authorization: auth, "Content-Type": "application/json" }, body: "{}" });
    if (!adminCheck.ok || !await adminCheck.json()) return json({ error: "Admin permission required." }, 403);
    const b = await request.json(), id = Number(b.id), reply = String(b.reply || "").trim(), status = String(b.status || "waiting_customer");
    if (!Number.isInteger(id) || id < 1 || !reply || reply.length > 5e3 || !["new", "in_progress", "waiting_customer", "resolved", "closed"].includes(status)) return json({ error: "Enter a reply and valid status." }, 400);
    const q = new URLSearchParams({ id: `eq.${id}`, select: "id,complaint_number,name,email,subject" });
    const get = await fetch(`${base}/rest/v1/complaints?${q}`, { headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" } });
    if (!get.ok) {
      const detail = (await get.text()).slice(0, 500);
      console.error("Complaint lookup failed", get.status, detail);
      throw new Error(`Complaint lookup failed (HTTP ${get.status}). ${detail || "Check Supabase service-role key and complaint table columns."}`);
    }
    const rows = await get.json();
    if (!rows.length) return json({ error: "Complaint not found." }, 404);
    const c = rows[0];
    const upd = await fetch(`${base}/rest/v1/complaints?id=eq.${id}`, { method: "PATCH", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ admin_reply: reply, status, replied_at: (/* @__PURE__ */ new Date()).toISOString(), updated_at: (/* @__PURE__ */ new Date()).toISOString() }) });
    if (!upd.ok) throw new Error("Could not save admin reply.");
    let emailSent = true;
    try {
      const link = `${new URL(request.url).origin}/track-complaint`;
      const mail = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: env.COMPLAINT_FROM_EMAIL || "AI Artist Craft <contact@aiartistcraft.com>", to: [c.email], subject: `Reply to your complaint ${c.complaint_number}`, html: `<p>Hello ${esc(c.name)},</p><p>AI Artist Craft has replied to your complaint <b>${esc(c.complaint_number)}</b>.</p><blockquote>${esc(reply).replace(/\n/g, "<br>")}</blockquote><p>View your updated status: <a href="${link}">${link}</a></p>` }) });
      if (!mail.ok) emailSent = false;
    } catch (_) {
      emailSent = false;
    }
    return json({ ok: true, email_sent: emailSent });
  } catch (e) {
    return json({ error: e.message || "Could not send reply." }, 500);
  }
}
__name(onRequestPost, "onRequestPost");
__name2(onRequestPost, "onRequestPost");
var cors2 = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
var json2 = /* @__PURE__ */ __name2((data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors2, "Content-Type": "application/json", "Cache-Control": "no-store" } }), "json");
async function sendEmail(env, to, subject, html) {
  if (!env.RESEND_API_KEY) throw new Error("Email service is not configured.");
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: env.COMPLAINT_FROM_EMAIL || "AI Artist Craft <contact@aiartistcraft.com>", to: [to], subject, html }) });
  if (!r.ok) throw new Error(`Email provider returned ${r.status}`);
  return r.json();
}
__name(sendEmail, "sendEmail");
__name2(sendEmail, "sendEmail");
var esc2 = /* @__PURE__ */ __name2((s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), "esc");
async function onRequestOptions2() {
  return new Response(null, { status: 204, headers: cors2 });
}
__name(onRequestOptions2, "onRequestOptions2");
__name2(onRequestOptions2, "onRequestOptions");
async function onRequestPost2({ request, env }) {
  try {
    const b = await request.json();
    const name = String(b.name || "").trim(), email = String(b.email || "").trim().toLowerCase(), subject = String(b.subject || "").trim(), message = String(b.message || "").trim();
    if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !subject || subject.length > 180 || message.length < 5 || message.length > 5e3) return json2({ error: "Please check your name, email, subject and message." }, 400);
    if (String(b.website || "").trim()) return json2({ ok: true });
    const base = String(env.SUPABASE_URL || "").replace(/\/$/, ""), key = env.SUPABASE_SERVICE_ROLE_KEY;
    if (!base || !key) throw new Error("Database service is not configured.");
    const r = await fetch(`${base}/rest/v1/complaints`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ name, email, subject, message, status: "new" }) });
    if (!r.ok) {
      const detail = await r.text().catch(() => "");
      console.error("Complaint insert failed:", r.status, detail.slice(0, 1200));
      let message2 = "Could not save the complaint. Please check the complaint table and database settings.";
      try {
        const parsed = JSON.parse(detail);
        if (parsed.message) message2 = parsed.message;
        else if (parsed.hint) message2 = parsed.hint;
      } catch (_) {
      }
      throw new Error(message2.slice(0, 350));
    }
    const [row] = await r.json();
    if (!row?.complaint_number) throw new Error("Complaint was saved but ticket number was not generated. Run the complaint migration.");
    const link = `${new URL(request.url).origin}/track-complaint`;
    let emailSent = true;
    try {
      await sendEmail(env, email, `Complaint registered: ${row.complaint_number}`, `<p>Hello ${esc2(name)},</p><p>Your message has been received by AI Artist Craft.</p><p><b>Complaint Number: ${esc2(row.complaint_number)}</b></p><p>To check its status, visit <a href="${link}">${link}</a> and enter your complaint number and email address.</p><p>AI Artist Craft Support</p>`);
    } catch (e) {
      emailSent = false;
    }
    return json2({ ok: true, complaint_number: row.complaint_number, email_sent: emailSent });
  } catch (e) {
    return json2({ error: e.message || "Could not submit complaint." }, 500);
  }
}
__name(onRequestPost2, "onRequestPost2");
__name2(onRequestPost2, "onRequestPost");
var cors3 = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
var json3 = /* @__PURE__ */ __name2((d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...cors3, "Content-Type": "application/json", "Cache-Control": "no-store" } }), "json");
async function onRequestOptions3() {
  return new Response(null, { status: 204, headers: cors3 });
}
__name(onRequestOptions3, "onRequestOptions3");
__name2(onRequestOptions3, "onRequestOptions");
async function onRequestPost3({ request, env }) {
  try {
    const b = await request.json(), ticket = String(b.complaint_number || "").trim().toUpperCase(), email = String(b.email || "").trim().toLowerCase();
    if (!/^AAC-\d{8}-\d{5,}$/.test(ticket) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json3({ error: "Enter a valid complaint number and email." }, 400);
    const base = String(env.SUPABASE_URL || "").replace(/\/$/, ""), key = env.SUPABASE_SERVICE_ROLE_KEY;
    if (!base || !key) throw new Error("Complaint tracking database settings are missing in Cloudflare.");
    const q = new URLSearchParams({ complaint_number: `eq.${ticket}`, email: `eq.${email}`, select: "complaint_number,name,subject,message,status,admin_reply,created_at,updated_at,replied_at", limit: "1" });
    const r = await fetch(`${base}/rest/v1/complaints?${q}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!r.ok) throw new Error("Could not check complaint status.");
    const rows = await r.json();
    if (!rows.length) return json3({ error: "No complaint found with this number and email." }, 404);
    return json3({ ok: true, complaint: rows[0] });
  } catch (e) {
    return json3({ error: e.message || "Could not check status." }, 500);
  }
}
__name(onRequestPost3, "onRequestPost3");
__name2(onRequestPost3, "onRequestPost");
var enc = new TextEncoder();
var b64u = /* @__PURE__ */ __name2((bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, ""), "b64u");
var unb64u = /* @__PURE__ */ __name2((value) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)), (c) => c.charCodeAt(0)), "unb64u");
var json4 = /* @__PURE__ */ __name2((data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }), "json");
async function makeVapidToken(endpoint, env) {
  const audience = new URL(endpoint).origin;
  const now = Math.floor(Date.now() / 1e3);
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(enc.encode(JSON.stringify({ aud: audience, exp: now + 12 * 60 * 60, sub: env.VAPID_SUBJECT || "mailto:contact@aiartistcraft.com" })));
  const unsigned = `${head}.${body}`;
  const key = await crypto.subtle.importKey("pkcs8", unb64u(env.VAPID_PRIVATE_KEY), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(unsigned));
  return `${unsigned}.${b64u(sig)}`;
}
__name(makeVapidToken, "makeVapidToken");
__name2(makeVapidToken, "makeVapidToken");
async function hkdfBits(ikm, salt, info, length) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8));
}
__name(hkdfBits, "hkdfBits");
__name2(hkdfBits, "hkdfBits");
async function encryptPayload(subscription, payload) {
  const clientPublic = unb64u(subscription.p256dh);
  const authSecret = unb64u(subscription.auth);
  const subscriberKey = await crypto.subtle.importKey("raw", clientPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const serverPair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const serverPublic = new Uint8Array(await crypto.subtle.exportKey("raw", serverPair.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: subscriberKey }, serverPair.privateKey, 256));
  const keyInfo = new Uint8Array([...enc.encode("WebPush: info\0"), ...clientPublic, ...serverPublic]);
  const ikm = await hkdfBits(shared, authSecret, keyInfo, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdfBits(ikm, salt, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdfBits(ikm, salt, enc.encode("Content-Encoding: nonce\0"), 12);
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const plain = new Uint8Array([...enc.encode(JSON.stringify(payload)), 2]);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, aes, plain));
  const recordSize = new Uint8Array([0, 0, 16, 0]);
  return new Uint8Array([...salt, ...recordSize, serverPublic.length, ...serverPublic, ...cipher]);
}
__name(encryptPayload, "encryptPayload");
__name2(encryptPayload, "encryptPayload");
async function sendOne(subscription, payload, env) {
  const token = await makeVapidToken(subscription.endpoint, env);
  const body = await encryptPayload(subscription, payload);
  return fetch(subscription.endpoint, { method: "POST", headers: {
    "Authorization": `vapid t=${token}, k=${env.VAPID_PUBLIC_KEY}`,
    "Content-Encoding": "aes128gcm",
    "Content-Type": "application/octet-stream",
    "TTL": "86400"
  }, body });
}
__name(sendOne, "sendOne");
__name2(sendOne, "sendOne");
function slugify(value) {
  return String(value || "new-prompt").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "new-prompt";
}
__name(slugify, "slugify");
__name2(slugify, "slugify");
async function onRequestPost4({ request, env }) {
  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_PUBLIC_KEY) return json4({ error: "Push service is not configured. Add the required Cloudflare secrets first." }, 503);
    const accessToken = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (!accessToken) return json4({ error: "Admin login required." }, 401);
    const userResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${accessToken}` } });
    if (!userResponse.ok) return json4({ error: "Admin session is invalid. Sign in again." }, 401);
    const user = await userResponse.json();
    const adminResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(user.id)}&select=user_id&limit=1`, { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } });
    const admins = await adminResponse.json();
    if (!adminResponse.ok || !admins.length) return json4({ error: "This account is not an authorised administrator." }, 403);
    const input = await request.json();
    const promptId = Number(input.promptId);
    if (!Number.isFinite(promptId) || promptId <= 0) return json4({ error: "A valid prompt ID is required." }, 400);
    const promptResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/prompts?id=eq.${promptId}&select=id,title,type,status&limit=1`, { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } });
    const prompts = await promptResponse.json();
    if (!promptResponse.ok || !prompts.length || prompts[0].status !== "published") return json4({ error: "Only published prompts can trigger notifications." }, 400);
    const prompt = prompts[0];
    const route = prompt.type === "Video" ? "video-prompts" : "photo-prompts";
    const url = new URL(`/${route}/${slugify(prompt.title)}-${prompt.id}`, new URL(request.url).origin).href;
    const title = String(prompt.title || "New AI Prompt").slice(0, 180);
    const bodyText = "A new prompt has just been published on AI Artist Craft.";
    const insertResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/site_notifications`, { method: "POST", headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "content-type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ prompt_id: promptId, title, body: bodyText, url, is_published: true }) });
    if (!insertResponse.ok) {
      const detail = await insertResponse.text();
      if (insertResponse.status === 409 || detail.includes("site_notifications_prompt_id_unique")) return json4({ ok: true, duplicate: true, sent: 0 });
      return json4({ error: `Could not save the site notification: ${detail}` }, 502);
    }
    const subscriptionsResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/push_subscriptions?select=endpoint,p256dh,auth`, { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } });
    if (!subscriptionsResponse.ok) return json4({ error: "Notification saved, but subscriptions could not be loaded." }, 502);
    const subscriptions = await subscriptionsResponse.json();
    let sent = 0, expired = 0, failed = 0;
    for (const subscription of subscriptions) {
      try {
        const response = await sendOne(subscription, { title: "AI Artist Craft \xB7 New Prompt", body: title, url, tag: `fpl-prompt-${promptId}` }, env);
        if (response.ok) sent++;
        else if (response.status === 404 || response.status === 410) {
          expired++;
          await fetch(`${env.SUPABASE_URL}/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(subscription.endpoint)}`, { method: "DELETE", headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } });
        } else failed++;
      } catch (_) {
        failed++;
      }
    }
    return json4({ ok: true, siteNotification: true, subscriptions: subscriptions.length, sent, expired, failed });
  } catch (error) {
    return json4({ error: error?.message || "Push notification failed." }, 500);
  }
}
__name(onRequestPost4, "onRequestPost4");
__name2(onRequestPost4, "onRequestPost");
var CATEGORY_GUIDES = {
  "portrait-photo-prompt": {
    enTitle: "How to Get Natural AI Portrait Results",
    hiTitle: "\u0928\u0947\u091A\u0941\u0930\u0932 AI \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u0915\u0948\u0938\u0947 \u092C\u0928\u093E\u090F\u0902",
    enIntro: "Portrait prompts work best when you preserve the subject's authentic facial proportions, skin texture, and natural eye catchlights. Always begin with a sharp, front-facing photo taken in even daylight rather than a filtered selfie.",
    hiIntro: "\u0905\u091A\u094D\u091B\u0947 AI \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u0915\u0947 \u0932\u093F\u090F \u0905\u0938\u0932\u0940 \u091A\u0947\u0939\u0930\u0947 \u0915\u0947 \u0905\u0928\u0941\u092A\u093E\u0924, \u0928\u0947\u091A\u0941\u0930\u0932 \u0938\u094D\u0915\u093F\u0928 \u091F\u0947\u0915\u094D\u0938\u091A\u0930 \u0914\u0930 \u0906\u0902\u0916\u094B\u0902 \u0915\u0940 \u0938\u094D\u0935\u093E\u092D\u093E\u0935\u093F\u0915 \u091A\u092E\u0915 \u0915\u094B \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0930\u0916\u0928\u093E \u0938\u092C\u0938\u0947 \u091C\u093C\u0930\u0942\u0930\u0940 \u0939\u0948\u0964 \u092D\u093E\u0930\u0940 \u092B\u093C\u093F\u0932\u094D\u091F\u0930 \u0935\u093E\u0932\u0940 \u0938\u0947\u0932\u094D\u092B\u093C\u0940 \u0915\u0947 \u092C\u091C\u093E\u092F \u0938\u093E\u092B\u093C \u0914\u0930 \u0905\u091A\u094D\u091B\u0940 \u0930\u094B\u0936\u0928\u0940 \u0935\u093E\u0932\u0940 \u092B\u094B\u091F\u094B \u0905\u092A\u0932\u094B\u0921 \u0915\u0930\u0947\u0902\u0964",
    ratio: "4:5 or 2:3",
    lighting: "Soft window side light, overcast daylight, or 85mm studio softbox",
    enTips: [
      "Keep the expression in your prompt close to the reference photo so facial features do not drift.",
      "Ask for authentic skin pores and natural stray hairs instead of 'flawless airbrushed skin'.",
      "Use 85mm lens cues for flattering proportions and creamy background separation."
    ],
    hiTips: [
      "\u091A\u0947\u0939\u0930\u0947 \u0915\u094B \u092A\u0939\u091A\u093E\u0928\u0928\u0947 \u092F\u094B\u0917\u094D\u092F \u0930\u0916\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u092A\u094D\u0930\u0949\u092E\u094D\u092A\u094D\u091F \u092E\u0947\u0902 \u0935\u0939\u0940 \u092D\u093E\u0935 \u0932\u093F\u0916\u0947\u0902 \u091C\u094B \u0906\u092A\u0915\u0940 \u0930\u0947\u092B\u0930\u0947\u0902\u0938 \u092B\u094B\u091F\u094B \u092E\u0947\u0902 \u0939\u0948\u0964",
      "'\u0938\u094D\u092E\u0942\u0925 \u090F\u092F\u0930\u092C\u094D\u0930\u0936 \u0938\u094D\u0915\u093F\u0928' \u0915\u0940 \u091C\u0917\u0939 '\u0928\u0947\u091A\u0941\u0930\u0932 \u0938\u094D\u0915\u093F\u0928 \u091F\u0947\u0915\u094D\u0938\u091A\u0930 \u0914\u0930 \u0935\u093E\u0938\u094D\u0924\u0935\u093F\u0915 \u092C\u093E\u0932' \u0932\u093F\u0916\u0947\u0902\u0964",
      "\u092C\u0947\u0939\u0924\u0930\u0940\u0928 \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u0921\u0947\u092A\u094D\u0925 \u0915\u0947 \u0932\u093F\u090F 85mm \u0932\u0947\u0902\u0938 \u0914\u0930 \u0938\u0949\u092B\u094D\u091F \u092C\u0948\u0915\u0917\u094D\u0930\u093E\u0909\u0902\u0921 \u092C\u094B\u0915\u0947 \u0915\u093E \u0909\u092A\u092F\u094B\u0917 \u0915\u0930\u0947\u0902\u0964"
    ]
  },
  "fashion-prompt": {
    enTitle: "Editorial Fashion & Outfit Prompting Tips",
    hiTitle: "\u092B\u093C\u0948\u0936\u0928 \u0914\u0930 \u0906\u0909\u091F\u092B\u093C\u093F\u091F AI \u092A\u094D\u0930\u0949\u092E\u094D\u092A\u094D\u091F \u0915\u0947 \u091F\u093F\u092A\u094D\u0938",
    enIntro: "Fashion prompts shine when you describe real fabric physics\u2014matte linen creases, flowing georgette drape, crisp blazer tailoring, or metallic embroidery\u2014instead of vague labels like 'stylish clothes'.",
    hiIntro: "\u092B\u093C\u0948\u0936\u0928 \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u0924\u092C \u0905\u0938\u0932\u0940 \u0926\u093F\u0916\u0924\u0947 \u0939\u0948\u0902 \u091C\u092C \u0906\u092A \u0915\u092A\u0921\u093C\u094B\u0902 \u0915\u0947 \u092A\u094D\u0930\u0915\u093E\u0930 \u0914\u0930 \u092C\u0928\u093E\u0935\u091F \u0915\u094B \u0938\u093E\u092B\u093C \u0932\u093F\u0916\u0947\u0902\u2014\u091C\u0948\u0938\u0947 \u0932\u093F\u0928\u0928 \u0915\u0940 \u0938\u093F\u0932\u0935\u091F\u0947\u0902, \u091C\u0949\u0930\u094D\u091C\u0947\u091F \u0915\u093E \u092C\u0939\u093E\u0935, \u092B\u093F\u091F\u0947\u0921 \u092C\u094D\u0932\u0947\u091C\u093C\u0930 \u092F\u093E \u092C\u093E\u0930\u0940\u0915 \u0915\u0922\u093C\u093E\u0908\u0964",
    ratio: "4:5 or 9:16",
    lighting: "Diffused softbox studio light or golden-hour urban backlight",
    enTips: [
      "Name the exact color shade (emerald green, ivory cream, burgundy, olive) for clean palette harmony.",
      "Specify footwear and posture so full-body framing stays grounded with natural shadows.",
      "Keep accessories minimal so hands, watches, and jewelry render accurately."
    ],
    hiTips: [
      "\u0915\u092A\u0921\u093C\u094B\u0902 \u0915\u0947 \u0938\u091F\u0940\u0915 \u0930\u0902\u0917 (\u091C\u0948\u0938\u0947 \u092E\u0948\u0930\u0942\u0928, \u0906\u0907\u0935\u0930\u0940, \u0911\u0932\u093F\u0935 \u0917\u094D\u0930\u0940\u0928) \u0932\u093F\u0916\u0928\u0947 \u0938\u0947 \u0915\u0932\u0930 \u092C\u0948\u0932\u0947\u0902\u0938 \u0936\u093E\u0928\u0926\u093E\u0930 \u0906\u0924\u093E \u0939\u0948\u0964",
      "\u092B\u093C\u0941\u0932-\u092C\u0949\u0921\u0940 \u092B\u094B\u091F\u094B \u0915\u0947 \u0932\u093F\u090F \u091C\u0942\u0924\u0947 \u0914\u0930 \u0916\u0921\u093C\u0947 \u0939\u094B\u0928\u0947 \u0915\u093E \u092A\u094B\u091C\u093C \u0938\u093E\u092B\u093C \u092C\u0924\u093E\u090F\u0902 \u0924\u093E\u0915\u093F \u092A\u0930\u091B\u093E\u0908\u0902 \u0935\u093E\u0938\u094D\u0924\u0935\u093F\u0915 \u0932\u0917\u0947\u0964",
      "\u0905\u0928\u093E\u0935\u0936\u094D\u092F\u0915 \u092D\u093E\u0930\u0940 \u0917\u0939\u0928\u0947 \u0915\u092E \u0930\u0916\u0947\u0902 \u091C\u093F\u0938\u0938\u0947 \u0939\u093E\u0925 \u0914\u0930 \u091C\u094D\u0935\u0947\u0932\u0930\u0940 \u0938\u093E\u092B\u093C \u0935 \u0938\u0939\u0940 \u092C\u0928\u0947\u0902\u0964"
    ]
  },
  "wedding-prompt": {
    enTitle: "Authentic Indian Wedding & Bridal Prompt Guide",
    hiTitle: "\u0930\u093F\u092F\u0932 \u0907\u0902\u0921\u093F\u092F\u0928 \u0935\u0947\u0921\u093F\u0902\u0917 \u0914\u0930 \u092C\u094D\u0930\u093E\u0907\u0921\u0932 \u092A\u094D\u0930\u0949\u092E\u094D\u092A\u094D\u091F \u0917\u093E\u0907\u0921",
    enIntro: "Wedding photography balances grand venues, intricate embroidery, and heartfelt human emotion. Describing traditional fabrics like Banarasi silk, zari borders, and ivory sherwanis alongside warm venue lighting keeps every portrait timeless.",
    hiIntro: "\u0936\u093E\u0926\u0940 \u0915\u0940 \u0924\u0938\u094D\u0935\u0940\u0930\u094B\u0902 \u092E\u0947\u0902 \u092D\u0935\u094D\u092F \u0938\u091C\u093E\u0935\u091F \u0915\u0947 \u0938\u093E\u0925 \u0905\u0938\u0932\u0940 \u092D\u093E\u0935\u0928\u093E \u0914\u0930 \u092C\u093E\u0930\u0940\u0915 \u092A\u093E\u0930\u0902\u092A\u0930\u093F\u0915 \u0915\u0922\u093C\u093E\u0908 \u0926\u093F\u0916\u0928\u0940 \u091A\u093E\u0939\u093F\u090F\u0964 \u092C\u0928\u093E\u0930\u0938\u0940 \u0938\u093F\u0932\u094D\u0915, \u091C\u093C\u0930\u0940 \u092C\u0949\u0930\u094D\u0921\u0930, \u0906\u0907\u0935\u0930\u0940 \u0936\u0947\u0930\u0935\u093E\u0928\u0940 \u0914\u0930 \u0917\u0930\u094D\u092E \u0932\u093E\u0907\u091F\u093F\u0902\u0917 \u0915\u093E \u0909\u0932\u094D\u0932\u0947\u0916 \u0915\u0930\u0928\u0947 \u0938\u0947 \u092B\u094B\u091F\u094B \u0939\u092E\u0947\u0936\u093E \u0915\u094D\u0932\u093E\u0938\u093F\u0915 \u0926\u093F\u0916\u0924\u0940 \u0939\u0948\u0964",
    ratio: "4:5 or 2:3",
    lighting: "Warm mandap fairy lights, chandelier glow, or golden sunset courtyard light",
    enTips: [
      "Upload clear photos of both bride and groom in similar lighting when generating couple wedding frames.",
      "Keep jewelry scale realistic\u2014describe medium jhumkas, delicate bangles, and neat dupatta pleats.",
      "Preserve authentic expressions and traditional posture without over-saturating reds and golds."
    ],
    hiTips: [
      "\u0915\u092A\u0932 \u0935\u0947\u0921\u093F\u0902\u0917 \u092B\u094B\u091F\u094B \u0915\u0947 \u0932\u093F\u090F \u0926\u0942\u0932\u094D\u0939\u093E-\u0926\u0941\u0932\u094D\u0939\u0928 \u0926\u094B\u0928\u094B\u0902 \u0915\u0940 \u0938\u093E\u092B\u093C \u0935 \u0938\u092E\u093E\u0928 \u0930\u094B\u0936\u0928\u0940 \u0935\u093E\u0932\u0940 \u0924\u0938\u094D\u0935\u0940\u0930\u0947\u0902 \u0905\u092A\u0932\u094B\u0921 \u0915\u0930\u0947\u0902\u0964",
      "\u0917\u0939\u0928\u094B\u0902 \u0915\u093E \u0906\u0915\u093E\u0930 \u0938\u0902\u0924\u0941\u0932\u093F\u0924 \u0932\u093F\u0916\u0947\u0902\u2014\u091C\u0948\u0938\u0947 \u092E\u0940\u0921\u093F\u092F\u092E \u091D\u0941\u092E\u0915\u0947, \u0928\u093E\u091C\u093C\u0941\u0915 \u091A\u0942\u0921\u093C\u093F\u092F\u093E\u0902 \u0914\u0930 \u0938\u093E\u092B\u093C \u0926\u0941\u092A\u091F\u094D\u091F\u093E \u0921\u094D\u0930\u0947\u092A\u0964",
      "\u0932\u093E\u0932 \u0914\u0930 \u0938\u0941\u0928\u0939\u0930\u0947 \u0930\u0902\u0917 \u0915\u094B \u091C\u093C\u094D\u092F\u093E\u0926\u093E \u091A\u092E\u0915\u0926\u093E\u0930 \u0928 \u092C\u0928\u093E\u090F\u0902 \u0924\u093E\u0915\u093F \u0924\u094D\u0935\u091A\u093E \u0915\u0940 \u091F\u094B\u0928 \u0938\u094D\u0935\u093E\u092D\u093E\u0935\u093F\u0915 \u0930\u0939\u0947\u0964"
    ]
  },
  "couple-prompt": {
    enTitle: "How to Make Two-Person AI Couple Photos Look Real",
    hiTitle: "\u0926\u094B \u0932\u094B\u0917\u094B\u0902 \u0915\u0940 AI \u0915\u092A\u0932 \u092B\u094B\u091F\u094B \u0915\u094B \u0905\u0938\u0932\u0940 \u0915\u0948\u0938\u0947 \u092C\u0928\u093E\u090F\u0902",
    enIntro: "When combining two reference photos, consistency in light direction, eye height, and natural posture is everything. Clear head-and-shoulders photos for both partners dramatically improve likeness.",
    hiIntro: "\u0926\u094B \u0905\u0932\u0917 \u0930\u0947\u092B\u0930\u0947\u0902\u0938 \u092B\u094B\u091F\u094B \u0938\u0947 \u0915\u092A\u0932 \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u092C\u0928\u093E\u0924\u0947 \u0938\u092E\u092F \u0930\u094B\u0936\u0928\u0940 \u0915\u0940 \u0926\u093F\u0936\u093E, \u090A\u0902\u091A\u093E\u0908 \u0915\u093E \u0905\u0928\u0941\u092A\u093E\u0924 \u0914\u0930 \u0938\u094D\u0935\u093E\u092D\u093E\u0935\u093F\u0915 \u092A\u094B\u091C\u093C \u0938\u092C\u0938\u0947 \u092E\u0939\u0924\u094D\u0935\u092A\u0942\u0930\u094D\u0923 \u0939\u094B\u0924\u0947 \u0939\u0948\u0902\u0964 \u0926\u094B\u0928\u094B\u0902 \u0915\u0940 \u0938\u093E\u092B\u093C \u0915\u094D\u0932\u094B\u091C\u093C-\u0905\u092A \u092B\u094B\u091F\u094B \u092C\u0947\u0939\u0924\u0930 \u092A\u0930\u093F\u0923\u093E\u092E \u0926\u0947\u0924\u0940 \u0939\u0948\u0964",
    ratio: "4:5 or 9:16",
    lighting: "Golden hour rim light, soft lakeside overcast, or warm caf\xE9 window light",
    enTips: [
      "Assign each person's outfit and position clearly ('person on the left', 'person on the right').",
      "Avoid tightly intertwined fingers; relaxed shoulder leans and natural embraces look cleaner.",
      "Match background mood and color temperature across both faces."
    ],
    hiTips: [
      "\u0926\u094B\u0928\u094B\u0902 \u0935\u094D\u092F\u0915\u094D\u0924\u093F\u092F\u094B\u0902 \u0915\u0940 \u091C\u0917\u0939 \u0914\u0930 \u0915\u092A\u0921\u093C\u0947 \u0905\u0932\u0917-\u0905\u0932\u0917 \u0938\u093E\u092B\u093C \u0932\u093F\u0916\u0947\u0902 ('\u092C\u093E\u0908\u0902 \u0913\u0930', '\u0926\u093E\u0908\u0902 \u0913\u0930')\u0964",
      "\u0909\u0902\u0917\u0932\u093F\u092F\u094B\u0902 \u0915\u0947 \u091C\u091F\u093F\u0932 \u092A\u094B\u091C\u093C \u0915\u0940 \u091C\u0917\u0939 \u0915\u0902\u0927\u0947 \u092A\u0930 \u0939\u0932\u094D\u0915\u093E \u091D\u0941\u0915\u093E\u0935 \u092F\u093E \u0938\u094D\u0935\u093E\u092D\u093E\u0935\u093F\u0915 \u0906\u0932\u093F\u0902\u0917\u0928 \u091A\u0941\u0928\u0947\u0902\u0964",
      "\u0926\u094B\u0928\u094B\u0902 \u091A\u0947\u0939\u0930\u094B\u0902 \u092A\u0930 \u090F\u0915 \u0939\u0940 \u0926\u093F\u0936\u093E \u0938\u0947 \u092A\u0921\u093C\u0928\u0947 \u0935\u093E\u0932\u0940 \u0930\u094B\u0936\u0928\u0940 \u0915\u093E \u0935\u0930\u094D\u0923\u0928 \u0915\u0930\u0947\u0902\u0964"
    ]
  },
  "birthday-prompt": {
    enTitle: "Stylish Birthday Portrait & Poster Prompt Tips",
    hiTitle: "\u0938\u094D\u091F\u093E\u0907\u0932\u093F\u0936 \u092C\u0930\u094D\u0925\u0921\u0947 \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u0914\u0930 \u092A\u094B\u0938\u094D\u091F\u0930 \u0915\u0947 \u091F\u093F\u092A\u094D\u0938",
    enIntro: "Great birthday edits feel celebratory without drowning the subject in noisy balloons or misspelled text. Keep the background cohesive with one or two accent colors and reserve clean space if you plan to add a name or date.",
    hiIntro: "\u092C\u0922\u093C\u093F\u092F\u093E \u092C\u0930\u094D\u0925\u0921\u0947 \u090F\u0921\u093F\u091F \u092E\u0947\u0902 \u0938\u091C\u093E\u0935\u091F \u0916\u0942\u092C\u0938\u0942\u0930\u0924 \u0926\u093F\u0916\u0924\u0940 \u0939\u0948 \u092A\u0930 \u091A\u0947\u0939\u0930\u093E \u092E\u0941\u0916\u094D\u092F \u0930\u0939\u0924\u093E \u0939\u0948\u0964 \u090F\u0915 \u092F\u093E \u0926\u094B \u0925\u0940\u092E \u0930\u0902\u0917 \u091A\u0941\u0928\u0947\u0902 \u0914\u0930 \u0905\u0917\u0930 \u0928\u093E\u092E \u092F\u093E \u0924\u093E\u0930\u0940\u0916 \u0932\u093F\u0916\u0928\u093E \u0939\u094B \u0924\u094B \u0916\u093E\u0932\u0940 \u091C\u0917\u0939 \u091C\u093C\u0930\u0942\u0930 \u0930\u0916\u0947\u0902\u0964",
    ratio: "4:5 or 9:16",
    lighting: "Warm party bokeh, soft sunlit garden glow, or clean studio strobe",
    enTips: [
      'Put exact short text inside quotation marks (like "Happy Birthday") or add text later in Canva.',
      "Choose matching decor tones\u2014royal blue & gold, pastel pink & ivory, or classic black & silver.",
      "Keep the celebrant centered in the upper two-thirds so faces stay sharp and uncropped."
    ],
    hiTips: [
      '\u0938\u091F\u0940\u0915 \u091B\u094B\u091F\u093E \u091F\u0947\u0915\u094D\u0938\u094D\u091F \u0939\u092E\u0947\u0936\u093E \u0915\u094B\u091F\u0947\u0936\u0928 \u092E\u093E\u0930\u094D\u0915 ("Happy Birthday") \u092E\u0947\u0902 \u0932\u093F\u0916\u0947\u0902 \u092F\u093E \u092C\u093E\u0926 \u092E\u0947\u0902 \u0910\u092A \u0938\u0947 \u091C\u094B\u0921\u093C\u0947\u0902\u0964',
      "\u0938\u091C\u093E\u0935\u091F \u0915\u0947 \u0932\u093F\u090F 2 \u092E\u0948\u091A\u093F\u0902\u0917 \u0930\u0902\u0917 \u091A\u0941\u0928\u0947\u0902\u2014\u091C\u0948\u0938\u0947 \u0930\u0949\u092F\u0932 \u092C\u094D\u0932\u0942 \u0914\u0930 \u0917\u094B\u0932\u094D\u0921, \u092F\u093E \u092A\u0947\u0938\u094D\u091F\u0932 \u092A\u093F\u0902\u0915 \u0914\u0930 \u0935\u094D\u0939\u093E\u0907\u091F\u0964",
      "\u0935\u094D\u092F\u0915\u094D\u0924\u093F \u0915\u094B \u092B\u094D\u0930\u0947\u092E \u0915\u0947 \u090A\u092A\u0930 \u0926\u094B-\u0924\u093F\u0939\u093E\u0908 \u0939\u093F\u0938\u094D\u0938\u0947 \u092E\u0947\u0902 \u0930\u0916\u0947\u0902 \u0924\u093E\u0915\u093F \u091A\u0947\u0939\u0930\u093E \u0938\u093E\u092B\u093C \u0926\u093F\u0916\u0947\u0964"
    ]
  },
  "baby-photo-prompt": {
    enTitle: "Gentle & Natural Baby Photography Prompt Guide",
    hiTitle: "\u0915\u094D\u092F\u0942\u091F \u0914\u0930 \u0928\u0947\u091A\u0941\u0930\u0932 \u092C\u0947\u092C\u0940 \u092B\u094B\u091F\u094B \u092A\u094D\u0930\u0949\u092E\u094D\u092A\u094D\u091F \u0917\u093E\u0907\u0921",
    enIntro: "Baby portraits depend on softness, warmth, and strict preservation of natural age and tiny features. Simple wooden props, cotton blankets, and bright window light always look more endearing than harsh neon setups.",
    hiIntro: "\u092C\u0947\u092C\u0940 \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u0915\u0940 \u0916\u0942\u092C\u0938\u0942\u0930\u0924\u0940 \u0938\u093E\u0926\u0917\u0940, \u0915\u094B\u092E\u0932 \u0930\u094B\u0936\u0928\u0940 \u0914\u0930 \u092C\u091A\u094D\u091A\u0947 \u0915\u0940 \u0905\u0938\u0932\u0940 \u0909\u092E\u094D\u0930 \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0930\u0916\u0928\u0947 \u092E\u0947\u0902 \u0939\u0948\u0964 \u0932\u0915\u0921\u093C\u0940 \u0915\u0947 \u092A\u094D\u0930\u0949\u092A\u094D\u0938, \u0915\u0949\u091F\u0928 \u0915\u0902\u092C\u0932 \u0914\u0930 \u0916\u093F\u0921\u093C\u0915\u0940 \u0915\u0940 \u092A\u094D\u0930\u093E\u0915\u0943\u0924\u093F\u0915 \u0930\u094B\u0936\u0928\u0940 \u0938\u092C\u0938\u0947 \u092A\u094D\u092F\u093E\u0930\u0947 \u092A\u0930\u093F\u0923\u093E\u092E \u0926\u0947\u0924\u0940 \u0939\u0948\u0964",
    ratio: "4:5 or 2:3",
    lighting: "Bright diffused morning window light with soft warm shadows",
    enTips: [
      "Explicitly state 'preserve exact infant age, chubby cheeks, and innocent expression'.",
      "Keep outfits breathable and comfortable\u2014linen rompers, denim overalls, knit caps.",
      "Use safe, realistic studio props like wooden rocking horses, woven baskets, or soft flowers."
    ],
    hiTips: [
      "\u092C\u091A\u094D\u091A\u0947 \u0915\u0940 \u0905\u0938\u0932\u0940 \u0909\u092E\u094D\u0930 \u0914\u0930 \u092E\u093E\u0938\u0942\u092E \u091A\u0947\u0939\u0930\u093E \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0930\u0916\u0928\u0947 \u0915\u093E \u0938\u094D\u092A\u0937\u094D\u091F \u0928\u093F\u0930\u094D\u0926\u0947\u0936 \u091C\u093C\u0930\u0942\u0930 \u0926\u0947\u0902\u0964",
      "\u0939\u0932\u094D\u0915\u0947 \u0914\u0930 \u0906\u0930\u093E\u092E\u0926\u093E\u092F\u0915 \u0915\u092A\u0921\u093C\u0947 \u0932\u093F\u0916\u0947\u0902\u2014\u0932\u093F\u0928\u0928 \u0930\u094B\u092E\u094D\u092A\u0930, \u0921\u0947\u0928\u093F\u092E \u0913\u0935\u0930\u0911\u0932 \u092F\u093E \u0938\u0949\u092B\u094D\u091F \u0915\u0949\u091F\u0928 \u0921\u094D\u0930\u0947\u0938\u0964",
      "\u0938\u093F\u0902\u092A\u0932 \u092A\u094D\u0930\u0949\u092A\u094D\u0938 \u091C\u0948\u0938\u0947 \u0932\u0915\u0921\u093C\u0940 \u0915\u093E \u0916\u093F\u0932\u094C\u0928\u093E, \u092C\u093E\u0938\u094D\u0915\u0947\u091F \u092F\u093E \u0939\u0932\u094D\u0915\u0947 \u092B\u0942\u0932 \u0909\u092A\u092F\u094B\u0917 \u0915\u0930\u0947\u0902\u0964"
    ]
  },
  "baby-birthday-prompt": {
    enTitle: "Adorable Baby Birthday Setup & Cake-Smash Tips",
    hiTitle: "\u092C\u0947\u092C\u0940 \u092C\u0930\u094D\u0925\u0921\u0947 \u0914\u0930 \u0915\u0947\u0915-\u0938\u094D\u092E\u0948\u0936 \u092B\u094B\u091F\u094B \u092A\u094D\u0930\u0949\u092E\u094D\u092A\u094D\u091F \u091F\u093F\u092A\u094D\u0938",
    enIntro: "First-birthday and toddler portraits look magical when balloons, pastel banners, and mini cakes complement the child without cluttering the frame. Soft matte colors keep attention squarely on the baby's smile.",
    hiIntro: "\u092A\u0939\u0932\u0947 \u091C\u0928\u094D\u092E\u0926\u093F\u0928 \u0914\u0930 \u091B\u094B\u091F\u0947 \u092C\u091A\u094D\u091A\u094B\u0902 \u0915\u0940 \u0924\u0938\u094D\u0935\u0940\u0930\u0947\u0902 \u092A\u0947\u0938\u094D\u091F\u0932 \u0917\u0941\u092C\u094D\u092C\u093E\u0930\u094B\u0902, \u0939\u0932\u094D\u0915\u0940 \u0938\u091C\u093E\u0935\u091F \u0914\u0930 \u091B\u094B\u091F\u0947 \u0915\u0947\u0915 \u0915\u0947 \u0938\u093E\u0925 \u0938\u092C\u0938\u0947 \u092A\u094D\u092F\u093E\u0930\u0940 \u0932\u0917\u0924\u0940 \u0939\u0948\u0902\u0964 \u092E\u0948\u091F \u0930\u0902\u0917 \u0930\u0916\u0928\u0947 \u0938\u0947 \u092C\u091A\u094D\u091A\u0947 \u0915\u0940 \u092E\u0941\u0938\u094D\u0915\u093E\u0928 \u0928\u093F\u0916\u0930 \u0915\u0930 \u0906\u0924\u0940 \u0939\u0948\u0964",
    ratio: "4:5 or 2:3",
    lighting: "Warm indoor daylight or soft evenly lit studio backdrop",
    enTips: [
      "Limit balloon garlands to 2\u20133 gentle pastel shades so colors stay calm and editorial.",
      'Describe the exact milestone number clearly ("ONE" or "1") with minimal clean lettering.',
      "Upload a bright, smiling reference photo so the generated expression stays natural."
    ],
    hiTips: [
      "\u0917\u0941\u092C\u094D\u092C\u093E\u0930\u094B\u0902 \u092E\u0947\u0902 \u0915\u0947\u0935\u0932 2\u20133 \u092A\u0947\u0938\u094D\u091F\u0932 \u0930\u0902\u0917 \u0930\u0916\u0947\u0902 \u0924\u093E\u0915\u093F \u092C\u0948\u0915\u0917\u094D\u0930\u093E\u0909\u0902\u0921 \u0938\u093E\u092B\u093C \u0914\u0930 \u0915\u094D\u0932\u093E\u0938\u0940 \u0926\u093F\u0916\u0947\u0964",
      '\u0938\u0939\u0940 \u0909\u092E\u094D\u0930 \u0938\u0902\u0916\u094D\u092F\u093E (\u091C\u0948\u0938\u0947 "1" \u092F\u093E "ONE") \u0938\u093E\u092B\u093C \u0936\u092C\u094D\u0926\u094B\u0902 \u092E\u0947\u0902 \u0932\u093F\u0916\u0947\u0902\u0964',
      "\u092C\u091A\u094D\u091A\u0947 \u0915\u0940 \u092E\u0941\u0938\u094D\u0915\u0941\u0930\u093E\u0924\u0940 \u0939\u0941\u0908 \u0914\u0930 \u0938\u093E\u092B\u093C \u0930\u094B\u0936\u0928\u0940 \u0935\u093E\u0932\u0940 \u0930\u0947\u092B\u0930\u0947\u0902\u0938 \u092B\u094B\u091F\u094B \u0939\u0940 \u0905\u092A\u0932\u094B\u0921 \u0915\u0930\u0947\u0902\u0964"
    ]
  },
  "children-photo-prompt": {
    enTitle: "Creative & Safe Kids Portrait Prompting Tips",
    hiTitle: "\u0915\u094D\u0930\u093F\u090F\u091F\u093F\u0935 \u0914\u0930 \u0930\u093F\u092F\u0932 \u0915\u093F\u0921\u094D\u0938 \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u092A\u094D\u0930\u0949\u092E\u094D\u092A\u094D\u091F \u091F\u093F\u092A\u094D\u0938",
    enIntro: "Children's fantasy, garden, and outdoor adventure portraits should still look unmistakably like the real child. Keeping age-accurate proportions, playful natural poses, and gentle storytelling backgrounds delivers memorable family keepsakes.",
    hiIntro: "\u092C\u091A\u094D\u091A\u094B\u0902 \u0915\u0947 \u092B\u0948\u0902\u091F\u0947\u0938\u0940, \u0917\u093E\u0930\u094D\u0921\u0928 \u092F\u093E \u0906\u0909\u091F\u0921\u094B\u0930 \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u092E\u0947\u0902 \u0905\u0938\u0932\u0940 \u092C\u091A\u094D\u091A\u0947 \u0915\u0940 \u092A\u0939\u091A\u093E\u0928 \u0914\u0930 \u0909\u092E\u094D\u0930 \u092C\u093F\u0932\u094D\u0915\u0941\u0932 \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0930\u0939\u0928\u0940 \u091A\u093E\u0939\u093F\u090F\u0964 \u092A\u094D\u092F\u093E\u0930\u0947 \u092A\u094D\u0930\u093E\u0915\u0943\u0924\u093F\u0915 \u092A\u094B\u091C\u093C \u0914\u0930 \u0915\u0939\u093E\u0928\u0940 \u091C\u0948\u0938\u0947 \u092C\u0948\u0915\u0917\u094D\u0930\u093E\u0909\u0902\u0921 \u0938\u092C\u0938\u0947 \u092F\u093E\u0926\u0917\u093E\u0930 \u0924\u0938\u094D\u0935\u0940\u0930 \u092C\u0928\u093E\u0924\u0947 \u0939\u0948\u0902\u0964",
    ratio: "4:5 or 2:3",
    lighting: "Warm late-afternoon garden light or soft airy fantasy glow",
    enTips: [
      "Always include 'maintain exact child's age and natural proportions; do not make the child look older'.",
      "Choose lively, age-appropriate poses such as sitting on a floral swing or standing near soft bubbles.",
      "Avoid overly dark horror moods or harsh adult styling."
    ],
    hiTips: [
      "\u0939\u092E\u0947\u0936\u093E \u0932\u093F\u0916\u0947\u0902 \u0915\u093F \u092C\u091A\u094D\u091A\u0947 \u0915\u0940 \u0905\u0938\u0932\u0940 \u0909\u092E\u094D\u0930 \u0914\u0930 \u091A\u0947\u0939\u0930\u0947 \u0915\u0940 \u092C\u0928\u093E\u0935\u091F \u0928 \u092C\u0926\u0932\u0947\u0964",
      "\u0909\u092E\u094D\u0930 \u0915\u0947 \u0905\u0928\u0941\u0938\u093E\u0930 \u0938\u094D\u0935\u093E\u092D\u093E\u0935\u093F\u0915 \u092A\u094B\u091C\u093C \u091A\u0941\u0928\u0947\u0902\u2014\u091C\u0948\u0938\u0947 \u092B\u0942\u0932\u094B\u0902 \u0935\u093E\u0932\u0947 \u091D\u0942\u0932\u0947 \u092A\u0930 \u092C\u0948\u0920\u0928\u093E \u092F\u093E \u092A\u093E\u0930\u094D\u0915 \u092E\u0947\u0902 \u092E\u0941\u0938\u094D\u0915\u0941\u0930\u093E\u0928\u093E\u0964",
      "\u0917\u0939\u0930\u0947 \u0921\u093E\u0930\u094D\u0915 \u092F\u093E \u092C\u0939\u0941\u0924 \u091C\u093C\u094D\u092F\u093E\u0926\u093E \u0935\u092F\u0938\u094D\u0915 \u0938\u094D\u091F\u093E\u0907\u0932 \u0938\u0947 \u092C\u091A\u0947\u0902\u0964"
    ]
  },
  "festival-photo-prompt": {
    enTitle: "Diwali, Navratri & Indian Festival Portrait Guide",
    hiTitle: "\u0926\u093F\u0935\u093E\u0932\u0940, \u0928\u0935\u0930\u093E\u0924\u094D\u0930\u093F \u0914\u0930 \u092D\u093E\u0930\u0924\u0940\u092F \u0924\u094D\u092F\u094B\u0939\u093E\u0930 \u092B\u094B\u091F\u094B \u0917\u093E\u0907\u0921",
    enIntro: "Festival edits come alive through warm practical lighting\u2014glowing earthen diyas, marigold garlands, brass lamps, and colorful festive bokeh. Balancing warmth prevents skin tones from turning overly orange.",
    hiIntro: "\u0924\u094D\u092F\u094B\u0939\u093E\u0930\u094B\u0902 \u0915\u0940 \u0924\u0938\u094D\u0935\u0940\u0930\u094B\u0902 \u0915\u0940 \u0905\u0938\u0932\u0940 \u091C\u093E\u0928 \u092E\u093F\u091F\u094D\u091F\u0940 \u0915\u0947 \u0926\u0940\u092F\u094B\u0902 \u0915\u0940 \u0930\u094B\u0936\u0928\u0940, \u0917\u0947\u0902\u0926\u0947 \u0915\u0947 \u092B\u0942\u0932\u094B\u0902 \u0914\u0930 \u0930\u0902\u0917\u0940\u0928 \u0938\u091C\u093E\u0935\u091F \u092E\u0947\u0902 \u0939\u094B\u0924\u0940 \u0939\u0948\u0964 \u0930\u094B\u0936\u0928\u0940 \u0915\u094B \u0938\u0902\u0924\u0941\u0932\u093F\u0924 \u0930\u0916\u0928\u0947 \u0938\u0947 \u0924\u094D\u0935\u091A\u093E \u0915\u093E \u0930\u0902\u0917 \u0938\u094D\u0935\u093E\u092D\u093E\u0935\u093F\u0915 \u092C\u0928\u093E \u0930\u0939\u0924\u093E \u0939\u0948\u0964",
    ratio: "4:5 or 9:16",
    lighting: "Warm diya candlelight balanced with soft ambient dusk light",
    enTips: [
      "Name festival elements specifically: earthen diyas, rangoli patterns, marigold torans, or festive lanterns.",
      "Keep background lights gently blurred so the person's face remains the brightest focal point.",
      "Add 'true-to-life skin tones under warm festive lighting' to avoid orange color casts."
    ],
    hiTips: [
      "\u0924\u094D\u092F\u094B\u0939\u093E\u0930 \u0915\u0947 \u0938\u091F\u0940\u0915 \u0924\u0924\u094D\u0935 \u0932\u093F\u0916\u0947\u0902\u2014\u092E\u093F\u091F\u094D\u091F\u0940 \u0915\u0947 \u0926\u0940\u092F\u0947, \u0930\u0902\u0917\u094B\u0932\u0940, \u0917\u0947\u0902\u0926\u0947 \u0915\u0940 \u092E\u093E\u0932\u093E \u092F\u093E \u092A\u093E\u0930\u0902\u092A\u0930\u093F\u0915 \u0932\u093E\u0932\u091F\u0947\u0928\u0964",
      "\u092A\u0940\u091B\u0947 \u0915\u0940 \u0932\u093E\u0907\u091F\u094D\u0938 \u0915\u094B \u0939\u0932\u094D\u0915\u093E \u092C\u094D\u0932\u0930 \u0930\u0916\u0947\u0902 \u0924\u093E\u0915\u093F \u091A\u0947\u0939\u0930\u093E \u0938\u093E\u092B\u093C \u0914\u0930 \u092A\u094D\u0930\u092E\u0941\u0916 \u0930\u0939\u0947\u0964",
      "\u0911\u0930\u0947\u0902\u091C \u091F\u094B\u0928 \u0938\u0947 \u092C\u091A\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F '\u092A\u094D\u0930\u093E\u0915\u0943\u0924\u093F\u0915 \u0938\u094D\u0915\u093F\u0928 \u091F\u094B\u0928' \u091C\u093C\u0930\u0942\u0930 \u091C\u094B\u0921\u093C\u0947\u0902\u0964"
    ]
  },
  "devotional-bhkti": {
    enTitle: "Respectful Devotional & Spiritual AI Art Guidelines",
    hiTitle: "\u0936\u094D\u0930\u0926\u094D\u0927\u093E\u092A\u0942\u0930\u094D\u0923 \u092D\u0915\u094D\u0924\u093F \u0914\u0930 \u0906\u0927\u094D\u092F\u093E\u0924\u094D\u092E\u093F\u0915 AI \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u0917\u093E\u0907\u0921",
    enIntro: "Devotional themes\u2014such as serene temple backdrops, divine waterfall atmospheres, or tranquil sunrise silhouettes\u2014look most meaningful when created with grace, calm lighting, and deep cultural respect.",
    hiIntro: "\u092D\u0915\u094D\u0924\u093F \u0914\u0930 \u0906\u0927\u094D\u092F\u093E\u0924\u094D\u092E\u093F\u0915 \u0925\u0940\u092E\u2014\u091C\u0948\u0938\u0947 \u0936\u093E\u0902\u0924 \u092E\u0902\u0926\u093F\u0930 \u092A\u094D\u0930\u093E\u0902\u0917\u0923, \u0938\u0942\u0930\u094D\u092F\u094B\u0926\u092F \u0915\u0940 \u0906\u092D\u093E \u092F\u093E \u0926\u093F\u0935\u094D\u092F \u0935\u093E\u0924\u093E\u0935\u0930\u0923\u2014\u0938\u094C\u092E\u094D\u092F \u0930\u094B\u0936\u0928\u0940, \u0936\u093E\u0902\u0924\u093F \u0914\u0930 \u092A\u0942\u0930\u0947 \u0938\u092E\u094D\u092E\u093E\u0928 \u0915\u0947 \u0938\u093E\u0925 \u092C\u0928\u093E\u090F \u091C\u093E\u0928\u0947 \u092A\u0930 \u0938\u092C\u0938\u0947 \u092A\u094D\u0930\u092D\u093E\u0935\u0936\u093E\u0932\u0940 \u0926\u093F\u0916\u0924\u0947 \u0939\u0948\u0902\u0964",
    ratio: "4:5 or 9:16",
    lighting: "Soft golden sunrise rays, gentle temple lamp glow, or misty ethereal backlight",
    enTips: [
      "Use serene, dignified poses and calm expressions suited to spiritual storytelling.",
      "Keep water, mist, and sunrise halos soft and realistic rather than flashy neon effects.",
      "Respect religious symbols and traditional iconography without cartoonish distortion."
    ],
    hiTips: [
      "\u0936\u093E\u0902\u0924, \u092E\u0930\u094D\u092F\u093E\u0926\u093F\u0924 \u092A\u094B\u091C\u093C \u0914\u0930 \u0935\u093F\u0928\u092E\u094D\u0930 \u092D\u093E\u0935 \u091A\u0941\u0928\u0947\u0902 \u091C\u094B \u0906\u0927\u094D\u092F\u093E\u0924\u094D\u092E\u093F\u0915 \u092D\u093E\u0935\u0928\u093E \u0938\u0947 \u092E\u0947\u0932 \u0916\u093E\u090F\u0902\u0964",
      "\u0927\u0941\u0902\u0927, \u092A\u093E\u0928\u0940 \u0914\u0930 \u0938\u0941\u0928\u0939\u0930\u0940 \u0915\u093F\u0930\u0923\u094B\u0902 \u0915\u094B \u0915\u094B\u092E\u0932 \u0914\u0930 \u092A\u094D\u0930\u093E\u0915\u0943\u0924\u093F\u0915 \u0930\u0916\u0947\u0902\u2014\u0924\u0947\u091C\u093C \u0928\u093F\u092F\u0949\u0928 \u0930\u0902\u0917 \u0938\u0947 \u092C\u091A\u0947\u0902\u0964",
      "\u0927\u093E\u0930\u094D\u092E\u093F\u0915 \u092A\u094D\u0930\u0924\u0940\u0915\u094B\u0902 \u0915\u093E \u0938\u092E\u094D\u092E\u093E\u0928\u092A\u0942\u0930\u094D\u0935\u0915 \u0914\u0930 \u0938\u094D\u0935\u093E\u092D\u093E\u0935\u093F\u0915 \u091A\u093F\u0924\u094D\u0930\u0923 \u0915\u0930\u0947\u0902\u0964"
    ]
  },
  "saree-photo-prompt": {
    enTitle: "Silk, Georgette & Zari Saree AI Portrait Tips",
    hiTitle: "\u0938\u093F\u0932\u094D\u0915, \u091C\u0949\u0930\u094D\u091C\u0947\u091F \u0914\u0930 \u091C\u093C\u0930\u0940 \u0938\u093E\u0921\u093C\u0940 AI \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u091F\u093F\u092A\u094D\u0938",
    enIntro: "The realism of a saree portrait lies in the pleats, pallu drape, weave sheen, and matching jewelry scale. Naming the exact saree style\u2014Banarasi, Kanjeevaram, organza, or black georgette\u2014produces crisp, authentic fabric detail.",
    hiIntro: "\u0938\u093E\u0921\u093C\u0940 \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u0915\u0940 \u0905\u0938\u0932\u093F\u092F\u0924 \u0909\u0938\u0915\u0940 \u092A\u094D\u0932\u0940\u091F\u094D\u0938, \u092A\u0932\u094D\u0932\u0942 \u0915\u0947 \u092C\u0939\u093E\u0935, \u0915\u092A\u0921\u093C\u0947 \u0915\u0940 \u091A\u092E\u0915 \u0914\u0930 \u0938\u0939\u0940 \u0917\u0939\u0928\u094B\u0902 \u0915\u0947 \u0905\u0928\u0941\u092A\u093E\u0924 \u092E\u0947\u0902 \u0939\u094B\u0924\u0940 \u0939\u0948\u0964 \u092C\u0928\u093E\u0930\u0938\u0940, \u0915\u093E\u0902\u091C\u0940\u0935\u0930\u092E, \u0911\u0930\u094D\u0917\u0947\u0902\u091C\u093C\u093E \u092F\u093E \u092C\u094D\u0932\u0948\u0915 \u091C\u0949\u0930\u094D\u091C\u0947\u091F \u091C\u0948\u0938\u093E \u0938\u091F\u0940\u0915 \u0928\u093E\u092E \u0932\u093F\u0916\u0947\u0902\u0964",
    ratio: "4:5 or 2:3",
    lighting: "Soft window side light, heritage courtyard golden hour, or clean overcast garden light",
    enTips: [
      "Describe the blouse neckline, sleeve embroidery, and pallu drape neatly over the shoulder.",
      "Pair rich silks with medium antique gold jhumkas and delicate glass bangles.",
      "Inspect waist pleats and fingers closely; refine with a quick follow-up prompt if needed."
    ],
    hiTips: [
      "\u092C\u094D\u0932\u093E\u0909\u091C\u093C \u0915\u0940 \u0915\u0922\u093C\u093E\u0908 \u0914\u0930 \u0915\u0902\u0927\u0947 \u092A\u0930 \u092A\u0932\u094D\u0932\u0942 \u0915\u093E \u092C\u0939\u093E\u0935 \u0938\u094D\u092A\u0937\u094D\u091F \u0930\u0942\u092A \u0938\u0947 \u0932\u093F\u0916\u0947\u0902\u0964",
      "\u092D\u093E\u0930\u0940 \u0938\u093F\u0932\u094D\u0915 \u0915\u0947 \u0938\u093E\u0925 \u092E\u0940\u0921\u093F\u092F\u092E \u0917\u094B\u0932\u094D\u0921 \u091D\u0941\u092E\u0915\u0947 \u0914\u0930 \u0928\u093E\u091C\u093C\u0941\u0915 \u091A\u0942\u0921\u093C\u093F\u092F\u094B\u0902 \u0915\u093E \u0938\u0902\u0924\u0941\u0932\u0928 \u0930\u0916\u0947\u0902\u0964",
      "\u092A\u094D\u0932\u0940\u091F\u094D\u0938 \u0914\u0930 \u0909\u0902\u0917\u0932\u093F\u092F\u094B\u0902 \u0915\u0940 \u091C\u093E\u0902\u091A \u0915\u0930\u0947\u0902; \u091C\u093C\u0930\u0942\u0930\u0924 \u0939\u094B \u0924\u094B \u090F\u0915 \u091B\u094B\u091F\u0947 \u092B\u093C\u0949\u0932\u094B-\u0905\u092A \u0938\u0947 \u0938\u0941\u0927\u093E\u0930\u0947\u0902\u0964"
    ]
  },
  "cinematic": {
    enTitle: "Cinematic Color Grading & Mood Guide",
    hiTitle: "\u0938\u093F\u0928\u0947\u092E\u0948\u091F\u093F\u0915 \u0915\u0932\u0930 \u0917\u094D\u0930\u0947\u0921\u093F\u0902\u0917 \u0914\u0930 \u092E\u0942\u0921 \u0917\u093E\u0907\u0921",
    enIntro: "Cinematic photography tells a story through atmospheric haze, intentional shadows, and film-inspired color palettes like teal-and-amber or muted sage-and-crimson.",
    hiIntro: "\u0938\u093F\u0928\u0947\u092E\u0948\u091F\u093F\u0915 \u092B\u094B\u091F\u094B\u0936\u0942\u091F \u0935\u093E\u0924\u093E\u0935\u0930\u0923, \u0939\u0932\u094D\u0915\u0940 \u0927\u0941\u0902\u0927, \u0917\u0939\u0930\u0940 \u092A\u0930\u091B\u093E\u0908\u0902 \u0914\u0930 \u092B\u093C\u093F\u0932\u094D\u092E \u091C\u0948\u0938\u0947 \u0930\u0902\u0917 \u0938\u0902\u092F\u094B\u091C\u0928 (\u091C\u0948\u0938\u0947 \u091F\u0940\u0932-\u090F\u092E\u094D\u092C\u0930 \u092F\u093E \u0921\u0940\u092A \u0930\u0947\u0921-\u0917\u094D\u0930\u0940\u0928) \u0915\u0947 \u092E\u093E\u0927\u094D\u092F\u092E \u0938\u0947 \u090F\u0915 \u0915\u0939\u093E\u0928\u0940 \u0915\u0939\u0924\u093E \u0939\u0948\u0964",
    ratio: "9:16 or 16:9",
    lighting: "Directional backlighting, subtle atmospheric mist, and controlled filmic shadows",
    enTips: [
      "Specify subtle 35mm film grain and realistic shadow roll-off instead of heavy HDR glow.",
      "Keep one clear light source (streetlamp, sunset window, or fogged headlight).",
      "Match wardrobe mood to the story\u2014dark coats, matte linen, or structured heritage silhouettes."
    ],
    hiTips: [
      "\u091C\u093C\u094D\u092F\u093E\u0926\u093E HDR \u091A\u092E\u0915 \u0915\u0940 \u091C\u0917\u0939 \u0939\u0932\u094D\u0915\u093E 35mm \u092B\u093C\u093F\u0932\u094D\u092E \u0917\u094D\u0930\u0947\u0928 \u0914\u0930 \u092A\u094D\u0930\u093E\u0915\u0943\u0924\u093F\u0915 \u092A\u0930\u091B\u093E\u0908\u0902 \u0932\u093F\u0916\u0947\u0902\u0964",
      "\u090F\u0915 \u092E\u0941\u0916\u094D\u092F \u0930\u094B\u0936\u0928\u0940 \u0938\u094D\u0930\u094B\u0924 \u0930\u0916\u0947\u0902 (\u0938\u094D\u091F\u094D\u0930\u0940\u091F \u0932\u0948\u0902\u092A, \u0916\u093F\u0921\u093C\u0915\u0940 \u0915\u0940 \u0927\u0942\u092A \u092F\u093E \u0927\u0941\u0902\u0927 \u092E\u0947\u0902 \u0939\u0947\u0921\u0932\u093E\u0907\u091F)\u0964",
      "\u0915\u092A\u0921\u093C\u094B\u0902 \u0915\u093E \u0930\u0902\u0917 \u092E\u093E\u0939\u094C\u0932 \u0915\u0947 \u0939\u093F\u0938\u093E\u092C \u0938\u0947 \u0938\u0902\u0924\u0941\u0932\u093F\u0924 \u0930\u0916\u0947\u0902\u0964"
    ]
  },
  "social-media": {
    enTitle: "Social Media DP, Reel Cover & Story Tips",
    hiTitle: "\u0938\u094B\u0936\u0932 \u092E\u0940\u0921\u093F\u092F\u093E DP, \u0930\u0940\u0932 \u0915\u0935\u0930 \u0914\u0930 \u0938\u094D\u091F\u094B\u0930\u0940 \u091F\u093F\u092A\u094D\u0938",
    enIntro: "Scroll-stopping social portraits balance crisp eye contact, clean uncluttered backgrounds, and smart negative space for captions or profile cropping.",
    hiIntro: "\u0938\u094B\u0936\u0932 \u092E\u0940\u0921\u093F\u092F\u093E \u0915\u0947 \u0932\u093F\u090F \u0906\u0915\u0930\u094D\u0937\u0915 \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u092E\u0947\u0902 \u0938\u093E\u092B\u093C \u0906\u0908-\u0915\u0949\u0928\u094D\u091F\u0948\u0915\u094D\u091F, \u0936\u093E\u0902\u0924 \u092C\u0948\u0915\u0917\u094D\u0930\u093E\u0909\u0902\u0921 \u0914\u0930 \u0915\u094D\u0930\u0949\u092A\u093F\u0902\u0917 \u092F\u093E \u0915\u0948\u092A\u094D\u0936\u0928 \u0915\u0947 \u0932\u093F\u090F \u0938\u0939\u0940 \u0916\u093E\u0932\u0940 \u091C\u0917\u0939 \u091C\u093C\u0930\u0942\u0930\u0940 \u0939\u094B\u0924\u0940 \u0939\u0948\u0964",
    ratio: "1:1, 4:5 or 9:16",
    lighting: "Bright even natural light or crisp studio rim lighting",
    enTips: [
      "Use 1:1 for circular profile avatars and keep eyes centered comfortably inside the circle.",
      "Use 9:16 with safe empty space near the bottom for Reel captions and UI buttons.",
      "Stick to high-contrast outfits against clean backgrounds so thumbnails pop at small sizes."
    ],
    hiTips: [
      "\u0917\u094B\u0932 \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 DP \u0915\u0947 \u0932\u093F\u090F 1:1 \u0930\u0947\u0936\u093F\u092F\u094B \u091A\u0941\u0928\u0947\u0902 \u0914\u0930 \u091A\u0947\u0939\u0930\u093E \u092C\u093F\u0932\u094D\u0915\u0941\u0932 \u092C\u0940\u091A \u092E\u0947\u0902 \u0930\u0916\u0947\u0902\u0964",
      "\u0930\u0940\u0932/\u0936\u0949\u0930\u094D\u091F\u094D\u0938 (9:16) \u092E\u0947\u0902 \u0928\u0940\u091A\u0947 \u0915\u0948\u092A\u094D\u0936\u0928 \u0914\u0930 \u0906\u0907\u0915\u0928 \u0915\u0947 \u0932\u093F\u090F \u0916\u093E\u0932\u0940 \u091C\u0917\u0939 \u091B\u094B\u0921\u093C\u0947\u0902\u0964",
      "\u0938\u093E\u092B\u093C \u092C\u0948\u0915\u0917\u094D\u0930\u093E\u0909\u0902\u0921 \u0915\u0947 \u0938\u093E\u092E\u0928\u0947 \u0915\u0902\u091F\u094D\u0930\u093E\u0938\u094D\u091F \u0935\u093E\u0932\u0947 \u0915\u092A\u0921\u093C\u0947 \u091A\u0941\u0928\u0947\u0902 \u0924\u093E\u0915\u093F \u091B\u094B\u091F\u093E \u0925\u0902\u092C\u0928\u0947\u0932 \u092D\u0940 \u0938\u093E\u092B\u093C \u0926\u093F\u0916\u0947\u0964"
    ]
  }
};
function getCategoryGuide(categoryName) {
  const key = String(categoryName || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (CATEGORY_GUIDES[key]) return CATEGORY_GUIDES[key];
  for (const [slug, guide] of Object.entries(CATEGORY_GUIDES)) {
    if (key.includes(slug.replace(/-photo-prompt|-prompt$/, ""))) return guide;
  }
  return {
    enTitle: `Tips for ${categoryName || "AI Photo"} Prompts`,
    hiTitle: `${categoryName || "AI \u092B\u094B\u091F\u094B"} \u092A\u094D\u0930\u0949\u092E\u094D\u092A\u094D\u091F \u0915\u0947 \u0932\u093F\u090F \u0909\u092A\u092F\u094B\u0917\u0940 \u091F\u093F\u092A\u094D\u0938`,
    enIntro: `Use clear, well-lit reference photos when trying ${categoryName || "these"} AI prompts. Keep facial proportions unchanged, choose an appropriate aspect ratio, and customize one detail (outfit, color, or background) at a time for natural results.`,
    hiIntro: `${categoryName || "\u0907\u0928"} AI \u092A\u094D\u0930\u0949\u092E\u094D\u092A\u094D\u091F \u0915\u093E \u0909\u092A\u092F\u094B\u0917 \u0915\u0930\u0924\u0947 \u0938\u092E\u092F \u0938\u093E\u092B\u093C \u0914\u0930 \u0905\u091A\u094D\u091B\u0940 \u0930\u094B\u0936\u0928\u0940 \u0935\u093E\u0932\u0940 \u0930\u0947\u092B\u0930\u0947\u0902\u0938 \u092B\u094B\u091F\u094B \u091A\u0941\u0928\u0947\u0902\u0964 \u0905\u0938\u0932\u0940 \u091A\u0947\u0939\u0930\u0947 \u0915\u0940 \u092C\u0928\u093E\u0935\u091F \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0930\u0916\u0947\u0902, \u0938\u0939\u0940 \u0906\u0938\u094D\u092A\u0947\u0915\u094D\u091F \u0930\u0947\u0936\u093F\u092F\u094B \u0938\u0947\u091F \u0915\u0930\u0947\u0902 \u0914\u0930 \u090F\u0915 \u092C\u093E\u0930 \u092E\u0947\u0902 \u0915\u0947\u0935\u0932 \u090F\u0915 \u091A\u0940\u091C\u093C \u092C\u0926\u0932\u0947\u0902\u0964`,
    ratio: "4:5 or 9:16",
    lighting: "Even natural daylight or soft directional rim light",
    enTips: [
      "Upload an unfiltered front or three-quarter reference photo for accurate facial likeness.",
      "Preserve natural skin texture and avoid stacking conflicting lighting styles.",
      "Refine small details inside the same chat using short follow-up edits."
    ],
    hiTips: [
      "\u0938\u091F\u0940\u0915 \u091A\u0947\u0939\u0930\u0947 \u0915\u0947 \u0932\u093F\u090F \u092C\u093F\u0928\u093E \u092B\u093C\u093F\u0932\u094D\u091F\u0930 \u0935\u093E\u0932\u0940 \u0938\u093E\u092B\u093C \u092B\u094B\u091F\u094B \u0905\u092A\u0932\u094B\u0921 \u0915\u0930\u0947\u0902\u0964",
      "\u0928\u0947\u091A\u0941\u0930\u0932 \u0938\u094D\u0915\u093F\u0928 \u091F\u0947\u0915\u094D\u0938\u091A\u0930 \u092C\u0928\u093E\u090F \u0930\u0916\u0947\u0902 \u0914\u0930 \u0926\u094B \u0909\u0932\u091F\u0940 \u0932\u093E\u0907\u091F\u093F\u0902\u0917 \u0936\u0948\u0932\u093F\u092F\u093E\u0902 \u0928 \u092E\u093F\u0932\u093E\u090F\u0902\u0964",
      "\u091B\u094B\u091F\u0947 \u0938\u0941\u0927\u093E\u0930 \u0915\u0947 \u0932\u093F\u090F \u0909\u0938\u0940 \u091A\u0948\u091F \u092E\u0947\u0902 \u091B\u094B\u091F\u093E \u092B\u093C\u0949\u0932\u094B-\u0905\u092A \u0928\u093F\u0930\u094D\u0926\u0947\u0936 \u0926\u0947\u0902\u0964"
    ]
  };
}
__name(getCategoryGuide, "getCategoryGuide");
__name2(getCategoryGuide, "getCategoryGuide");
function htmlEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}
__name(htmlEscape, "htmlEscape");
__name2(htmlEscape, "htmlEscape");
function hasPromptGuide(article) {
  if (!article || typeof article !== "object") return false;
  return Boolean(
    String(article.intro_en || "").trim() && (Array.isArray(article.steps) && article.steps.length || Array.isArray(article.faq) && article.faq.length)
  );
}
__name(hasPromptGuide, "hasPromptGuide");
__name2(hasPromptGuide, "hasPromptGuide");
function renderPromptGuideHtml(article, item) {
  if (!hasPromptGuide(article)) return "";
  const title = String(item?.title || "This Prompt").trim();
  const introEn = String(article.intro_en || "").trim();
  const introHi = String(article.intro_hi || "").trim();
  const steps = Array.isArray(article.steps) ? article.steps.map((s) => String(s || "").trim()).filter(Boolean) : [];
  const ideas = Array.isArray(article.ideas) ? article.ideas.map((s) => String(s || "").trim()).filter(Boolean) : [];
  const faq = Array.isArray(article.faq) ? article.faq.filter((f) => f && String(f.q || "").trim() && String(f.a || "").trim()) : [];
  const introCard = introEn ? `<article class="pg-glass-card pg-intro">
      <span class="pg-badge">01 \xB7 Introduction</span>
      <h2>About \u201C${htmlEscape(title)}\u201D</h2>
      <p>${htmlEscape(introEn)}</p>
      ${introHi ? `<p class="pg-hi-note" lang="hi">${htmlEscape(introHi)}</p>` : ""}
    </article>` : "";
  const stepsCard = steps.length ? `<article class="pg-glass-card pg-steps">
      <span class="pg-badge">02 \xB7 Step-by-Step Guide</span>
      <h2>How to Create This Photo in Gemini &amp; ChatGPT</h2>
      <ol class="pg-step-list">${steps.map((s, i) => `<li><span class="pg-step-num">${i + 1}</span><span>${htmlEscape(s)}</span></li>`).join("")}</ol>
      <p class="pg-guide-cta"><a href="/guides/gemini-photo-editing-guide">Read the full Gemini Photo Editing Guide (EN &amp; \u0939\u093F\u0928\u094D\u0926\u0940) \u2192</a></p>
    </article>` : "";
  const ideasCard = ideas.length ? `<article class="pg-glass-card pg-ideas">
      <span class="pg-badge">03 \xB7 Customization</span>
      <h2>Editing Ideas &amp; Pro Tips</h2>
      <ul class="pg-idea-list">${ideas.map((idea) => `<li>${htmlEscape(idea)}</li>`).join("")}</ul>
    </article>` : "";
  const faqCard = faq.length ? `<article class="pg-glass-card pg-faq">
      <span class="pg-badge">04 \xB7 FAQ</span>
      <h2>Frequently Asked Questions</h2>
      <div class="pg-faq-list">${faq.map((f, i) => `<details class="pg-faq-item"${i === 0 ? " open" : ""}><summary>${htmlEscape(f.q)}</summary><p>${htmlEscape(f.a)}</p></details>`).join("")}</div>
    </article>` : "";
  return `<section class="pg-article-wrap" id="promptGuideArticle" aria-label="Prompt guide and FAQ">${introCard}${stepsCard}${ideasCard}${faqCard}</section>`;
}
__name(renderPromptGuideHtml, "renderPromptGuideHtml");
__name2(renderPromptGuideHtml, "renderPromptGuideHtml");
function buildFaqSchema(article) {
  const faq = Array.isArray(article?.faq) ? article.faq.filter((f) => f && String(f.q || "").trim() && String(f.a || "").trim()) : [];
  if (!faq.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: String(f.q).trim(),
      acceptedAnswer: { "@type": "Answer", text: String(f.a).trim() }
    }))
  };
}
__name(buildFaqSchema, "buildFaqSchema");
__name2(buildFaqSchema, "buildFaqSchema");
var SUPABASE_URL = "https://poktxcaedrrhwfgbiosz.supabase.co";
var SUPABASE_KEY = "sb_publishable_4fKPJL2HrWg0-TI90Y2uLw_VyM5xtHn";
var SITE_ORIGIN = "https://aiartistcraft.com";
function slugify2(value) {
  return String(value ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "prompt";
}
__name(slugify2, "slugify2");
__name2(slugify2, "slugify");
function promptPath(item) {
  const type = String(item?.type || "photo").toLowerCase();
  const section = type.includes("video") ? "video-prompts" : "photo-prompts";
  return `/${section}/${slugify2(item?.title)}-${encodeURIComponent(item?.id)}`;
}
__name(promptPath, "promptPath");
__name2(promptPath, "promptPath");
function categoryPath(category) {
  return `/categories/${slugify2(category?.name)}-${encodeURIComponent(category?.id)}`;
}
__name(categoryPath, "categoryPath");
__name2(categoryPath, "categoryPath");
function sapuaPath(item) {
  return `/sapua-prompts/${slugify2(item?.title)}-${encodeURIComponent(item?.id)}`;
}
__name(sapuaPath, "sapuaPath");
__name2(sapuaPath, "sapuaPath");
function plainText(value) {
  return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/\*\*+/g, "").replace(/\b(ENGLISH ABOUT|ENGLISH|HINDI ABOUT|HINDI)\s*:?\s*/gi, "").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&#39;|&apos;/gi, "'").replace(/&quot;/gi, '"').replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/\s+/g, " ").trim();
}
__name(plainText, "plainText");
__name2(plainText, "plainText");
function formatRichTextHtml(value) {
  return htmlEscape2(String(value ?? "").replace(/FreePromptLibraryAI/gi, "AI Artist Craft")).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>").replace(/\r?\n/g, "<br>");
}
__name(formatRichTextHtml, "formatRichTextHtml");
__name2(formatRichTextHtml, "formatRichTextHtml");
function makeDescription(value, fallback, max = 155) {
  const source = plainText(value) || fallback;
  if (source.length <= max) return source;
  const shortened = source.slice(0, max - 1);
  const lastSpace = shortened.lastIndexOf(" ");
  return `${(lastSpace > max * 0.65 ? shortened.slice(0, lastSpace) : shortened).trim()}\u2026`;
}
__name(makeDescription, "makeDescription");
__name2(makeDescription, "makeDescription");
async function fetchRows(table, query) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: { apikey: SUPABASE_KEY, Accept: "application/json" }
  });
  if (!response.ok) throw new Error(`Supabase ${table} request failed (${response.status})`);
  return response.json();
}
__name(fetchRows, "fetchRows");
__name2(fetchRows, "fetchRows");
async function getAsset(context, path) {
  if (!context.env?.ASSETS?.fetch) throw new Error("Cloudflare Pages ASSETS binding is unavailable.");
  const assetUrl = new URL(path, context.request.url);
  return context.env.ASSETS.fetch(assetUrl);
}
__name(getAsset, "getAsset");
__name2(getAsset, "getAsset");
function htmlEscape2(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}
__name(htmlEscape2, "htmlEscape2");
__name2(htmlEscape2, "htmlEscape");
function regexEscape(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
__name(regexEscape, "regexEscape");
__name2(regexEscape, "regexEscape");
function setMeta(html, attribute, key, content) {
  const safeKey = regexEscape(key);
  const pattern = new RegExp(`<meta\\b(?=[^>]*\\b${attribute}\\s*=\\s*["']${safeKey}["'])[^>]*>`, "i");
  const tag = `<meta ${attribute}="${htmlEscape2(key)}" content="${htmlEscape2(content)}">`;
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace(/<\/head>/i, `${tag}
</head>`);
}
__name(setMeta, "setMeta");
__name2(setMeta, "setMeta");
function setCanonical(html, canonical) {
  const tag = `<link rel="canonical" href="${htmlEscape2(canonical)}">`;
  const pattern = /<link\b(?=[^>]*\brel\s*=\s*["']canonical["'])[^>]*>/i;
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace(/<\/head>/i, `${tag}
</head>`);
}
__name(setCanonical, "setCanonical");
__name2(setCanonical, "setCanonical");
function setTitle(html, title) {
  const tag = `<title>${htmlEscape2(title)}</title>`;
  return /<title\b[^>]*>[\s\S]*?<\/title>/i.test(html) ? html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, tag) : html.replace(/<\/head>/i, `${tag}
</head>`);
}
__name(setTitle, "setTitle");
__name2(setTitle, "setTitle");
function setSchema(html, schema, id = "seoSchema") {
  const json5 = JSON.stringify(schema).replace(/</g, "\\u003c");
  const tag = `<script type="application/ld+json" id="${id}">${json5}<\/script>`;
  const pattern = new RegExp(`<script\\b(?=[^>]*\\bid=["']${regexEscape(id)}["'])[^>]*>[\\s\\S]*?<\\/script>`, "i");
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace(/<\/head>/i, `${tag}
</head>`);
}
__name(setSchema, "setSchema");
__name2(setSchema, "setSchema");
function applySeo(html, seo) {
  let output = setTitle(html, seo.title);
  output = setMeta(output, "name", "description", seo.description);
  output = setMeta(output, "name", "robots", "index,follow,max-image-preview:large");
  output = setMeta(output, "property", "og:type", seo.type || "website");
  output = setMeta(output, "property", "og:site_name", "AI Artist Craft");
  output = setMeta(output, "property", "og:title", seo.title);
  output = setMeta(output, "property", "og:description", seo.description);
  output = setMeta(output, "property", "og:url", seo.canonical);
  output = setMeta(output, "property", "og:image", seo.image || `${SITE_ORIGIN}/assets/trending-photo.svg`);
  output = setMeta(output, "name", "twitter:card", "summary_large_image");
  output = setMeta(output, "name", "twitter:title", seo.title);
  output = setMeta(output, "name", "twitter:description", seo.description);
  output = setMeta(output, "name", "twitter:image", seo.image || `${SITE_ORIGIN}/assets/trending-photo.svg`);
  output = setCanonical(output, seo.canonical);
  output = setSchema(output, seo.schema, seo.schemaId || "seoSchema");
  return output;
}
__name(applySeo, "applySeo");
__name2(applySeo, "applySeo");
function setPromptElementContent(html, id, content) {
  const pattern = new RegExp('(<([a-z][\\w:-]*)\\b(?=[^>]*\\bid="' + regexEscape(id) + '")[^>]*>)[\\s\\S]*?(</\\2>)', "i");
  return html.replace(pattern, function(_match, open, _tag, close) {
    return open + content + close;
  });
}
__name(setPromptElementContent, "setPromptElementContent");
__name2(setPromptElementContent, "setPromptElementContent");
function updatePromptTag(html, id, updater) {
  const pattern = new RegExp('<([a-z][\\w:-]*)\\b(?=[^>]*\\bid="' + regexEscape(id) + '")[^>]*>', "i");
  return html.replace(pattern, updater);
}
__name(updatePromptTag, "updatePromptTag");
__name2(updatePromptTag, "updatePromptTag");
function setPromptHidden(html, id, hidden) {
  return updatePromptTag(html, id, function(tag) {
    if (hidden) return /\shidden(?:\s|=|>)/i.test(tag) ? tag : tag.replace(/>$/, " hidden>");
    return tag.replace(/\s+hidden(?:\s*=\s*(?:["'][^"']*["']|[^\s>]+))?/i, "");
  });
}
__name(setPromptHidden, "setPromptHidden");
__name2(setPromptHidden, "setPromptHidden");
function setPromptAttr(html, id, name, value) {
  return updatePromptTag(html, id, function(tag) {
    const escaped = htmlEscape2(value);
    const attr = new RegExp("\\s" + regexEscape(name) + `\\s*=\\s*(?:"[^"]*"|'[^']*')`, "i");
    return attr.test(tag) ? tag.replace(attr, " " + name + '="' + escaped + '"') : tag.replace(/>$/, " " + name + '="' + escaped + '">');
  });
}
__name(setPromptAttr, "setPromptAttr");
__name2(setPromptAttr, "setPromptAttr");
function safePromptImage(value) {
  const valueString = String(value || "").trim();
  return /^https?:\/\//i.test(valueString) ? valueString : "";
}
__name(safePromptImage, "safePromptImage");
__name2(safePromptImage, "safePromptImage");
function promptHydrationData(item) {
  const fields = [
    "id",
    "title",
    "title_hi",
    "type",
    "category",
    "aspect_ratio",
    "duration",
    "about",
    "about_text",
    "thumbnail_about_text",
    "content_text",
    "prompt_text",
    "prompt_en",
    "prompt_hi",
    "how_to_use",
    "show_how_to_use",
    "image_url",
    "thumbnail_url",
    "detail_image_width",
    "updated_at",
    "seo_title_en",
    "seo_title_hi",
    "seo_description_en",
    "seo_description_hi",
    "seo_article",
    "prompt_variants",
    "extra_sections",
    "content_blocks",
    "related_prompts",
    "related_prompt_ids"
  ];
  const data = {};
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(item, field)) data[field] = item[field];
  }
  return data;
}
__name(promptHydrationData, "promptHydrationData");
__name2(promptHydrationData, "promptHydrationData");
function renderPromptDetailHtml(html, sourceItem) {
  const item = promptHydrationData(sourceItem);
  const title = String(item.title || "AI Prompt");
  const isVideo = String(item.type || "Photo").toLowerCase().includes("video");
  const thumbnail = safePromptImage(item.thumbnail_url || item.image_url);
  const sample = safePromptImage(item.image_url);
  const about = String(item.about_text || item.about || "").trim();
  const thumbnailAbout = String(item.thumbnail_about_text || "").trim();
  const prompt = String(item.content_text || item.prompt_text || item.prompt_en || item.prompt_hi || "").trim();
  const how = String(item.how_to_use || "Copy the prompt, open your preferred photo or video generator, add a reference image when required, and paste the prompt.");
  const tags = [item.type, item.category, item.aspect_ratio].filter(Boolean).map(function(value) {
    return "<span>" + htmlEscape2(value) + "</span>";
  }).join("");
  const widthNumber = Number(item.detail_image_width);
  const width = Number.isFinite(widthNumber) ? Math.min(100, Math.max(50, widthNumber)) : 80;
  html = updatePromptTag(html, "detailContent", function(tag) {
    return tag.replace(/\s+hidden(?:\s*=\s*(?:["'][^"']*["']|[^\s>]+))?/i, "").replace(/>$/, ' data-server-rendered="true" style="--prompt-detail-image-width:' + width + '%">');
  });
  html = setPromptElementContent(html, "detailKicker", isVideo ? "FREE AI VIDEO PROMPT" : "FREE AI PHOTO PROMPT");
  html = setPromptElementContent(html, "detailTitle", htmlEscape2(title));
  html = setPromptElementContent(html, "crumbTitle", htmlEscape2(title));
  html = setPromptElementContent(html, "detailTags", tags);
  html = setPromptElementContent(html, "aboutContent", formatRichTextHtml(about));
  html = setPromptElementContent(html, "thumbnailAboutContent", formatRichTextHtml(thumbnailAbout));
  html = setPromptElementContent(html, "promptText", htmlEscape2(prompt));
  html = setPromptElementContent(html, "howToUseContent", htmlEscape2(how));
  const variantsHtml = (Array.isArray(item.prompt_variants) ? item.prompt_variants : []).map(function(variant) {
    const text = String(variant && variant.prompt_text || "").trim();
    if (!text) return "";
    const heading = variant.name || variant.format_key || "Additional prompt format";
    return '<article class="format-variant-card"><h3>' + htmlEscape2(heading) + '</h3><pre class="format-variant-prompt-text">' + htmlEscape2(text) + "</pre></article>";
  }).join("");
  if (variantsHtml) {
    html = setPromptElementContent(html, "formatVariants", variantsHtml);
    html = setPromptHidden(html, "formatVariants", false);
  }
  const extraHtml = (Array.isArray(item.extra_sections) ? item.extra_sections : []).map(function(section) {
    const heading = section && (section.heading || section.heading_en || section.heading_hi) || "More information";
    const content = section && (section.content || section.content_en || section.content_hi || section.paragraph_en || section.paragraph_hi) || "";
    const image = safePromptImage(section && section.image_url);
    return '<article class="extra-section-card"><h2>' + htmlEscape2(heading) + "</h2>" + (image ? '<img src="' + htmlEscape2(image) + '" alt="' + htmlEscape2(section.image_alt || heading) + '" loading="lazy">' : "") + "<p>" + htmlEscape2(content) + "</p></article>";
  }).join("");
  if (extraHtml) {
    html = setPromptElementContent(html, "extraSections", extraHtml);
    html = setPromptHidden(html, "extraSections", false);
  }
  const blocksHtml = (Array.isArray(item.content_blocks) ? item.content_blocks : []).map(function(block) {
    const isPrompt = String(block && block.type || "").toLowerCase() === "prompt";
    const heading = block && (block.title || block.heading) || (isPrompt ? "Additional prompt" : "More information");
    const content = isPrompt ? block.prompt_text || "" : block.content || block.text || "";
    const about2 = block && block.about_text || "";
    const image = safePromptImage(block && block.image_url);
    if (!String(content).trim() && !image) return "";
    return '<article class="content-block-card"><h2>' + htmlEscape2(heading) + "</h2>" + (about2 ? "<p>" + htmlEscape2(about2) + "</p>" : "") + (image ? '<img src="' + htmlEscape2(image) + '" alt="' + htmlEscape2(block.image_alt || heading) + '" loading="lazy">' : "") + (isPrompt ? '<pre class="content-block-prompt-text">' + htmlEscape2(content) + "</pre>" : "<p>" + htmlEscape2(content) + "</p>") + "</article>";
  }).join("");
  if (blocksHtml) {
    html = setPromptElementContent(html, "contentBlocks", blocksHtml);
    html = setPromptHidden(html, "contentBlocks", false);
  }
  html = setPromptElementContent(html, "previewName", htmlEscape2(title));
  html = setPromptElementContent(html, "previewCategory", htmlEscape2(String(item.category || "").toUpperCase() + (isVideo ? " VIDEO PROMPT" : " PHOTO PROMPT")));
  html = setPromptHidden(html, "notFound", true);
  html = setPromptHidden(html, "detailThumbnailPanel", !thumbnail);
  html = setPromptHidden(html, "thumbnailAboutPanel", !thumbnailAbout);
  html = setPromptHidden(html, "mainImageAboutPanel", !about);
  html = setPromptHidden(html, "relatedSection", true);
  if (item.show_how_to_use === false) {
    const howPanel = /<section\b(?=[^>]*\bclass=["'][^"']*\bhow-to-panel\b[^"']*["'])[^>]*>/i;
    html = html.replace(howPanel, function(tag) {
      return /\shidden(?:\s|=|>)/i.test(tag) ? tag : tag.replace(/>$/, " hidden>");
    });
  }
  if (thumbnail) {
    html = setPromptAttr(html, "detailThumbnailImage", "src", thumbnail);
    html = setPromptAttr(html, "detailThumbnailImage", "alt", title + " AI prompt preview");
  }
  if (sample) {
    html = setPromptAttr(html, "sampleImage", "src", sample);
    html = setPromptAttr(html, "sampleImage", "alt", title + " AI prompt example");
    html = setPromptHidden(html, "sampleImage", false);
    html = setPromptHidden(html, "previewLabel", true);
    html = setPromptHidden(html, "previewIcon", true);
    html = setPromptHidden(html, "previewCategory", true);
    html = setPromptHidden(html, "previewName", true);
    html = setPromptHidden(html, "previewNote", true);
    html = updatePromptTag(html, "previewArt", function(tag) {
      return tag.replace(/class=(["'])([^"']*)\1/i, function(_match, quote, value) {
        return "class=" + quote + value + " has-sample-image" + quote;
      });
    });
  }
  const json5 = JSON.stringify(item).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  if (hasPromptGuide(item.seo_article)) {
    const articleHtml = renderPromptGuideHtml(item.seo_article, item);
    if (!html.includes('id="promptGuideArticle"')) {
      html = html.replace('<section class="related-section"', articleHtml + '\n    <section class="related-section"');
    }
    const faqJson = buildFaqSchema(item.seo_article);
    if (faqJson) html = setSchema(html, faqJson, "faqSchema");
  } else {
    const g = getCategoryGuide(item.category || "");
    const ratio = item.aspect_ratio || g.ratio;
    const insightHtml = `<section class="prompt-insight-box" id="promptInsightBox" aria-label="Prompt technique and result guide"><div class="cat-guide-grid"><div class="cat-guide-col"><span class="cat-guide-badge">TECHNIQUE &amp; RESULT (ENGLISH)</span><h2>How to Get the Best Result from \u201C${htmlEscape2(title)}\u201D</h2><p><strong>Technique behind this prompt:</strong> Built for <strong>${htmlEscape2(item.category || "AI Photo Editing")}</strong> in <strong>${htmlEscape2(ratio)}</strong> framing. ${htmlEscape2(g.enIntro)}</p><p><strong>Expected result:</strong> A natural portrait preserving your uploaded face while applying this outfit, pose, and lighting (${htmlEscape2(g.lighting)}).</p><p><strong>How to customize safely:</strong> Change only one line at a time so facial identity remains accurate.</p></div><div class="cat-guide-col"><span class="cat-guide-badge">\u0924\u0930\u0940\u0915\u093C\u093E \u0914\u0930 \u092A\u0930\u093F\u0923\u093E\u092E (\u0939\u093F\u0928\u094D\u0926\u0940)</span><h2>\u092C\u0947\u0939\u0924\u0930 \u092A\u0930\u093F\u0923\u093E\u092E \u0915\u0948\u0938\u0947 \u092A\u093E\u090F\u0902</h2><p><strong>\u0907\u0938 \u092A\u094D\u0930\u0949\u092E\u094D\u092A\u094D\u091F \u0915\u0947 \u092A\u0940\u091B\u0947 \u0915\u0940 \u0924\u0915\u0928\u0940\u0915:</strong> \u092F\u0939 <strong>${htmlEscape2(item.category || "AI Photo Editing")}</strong> \u092A\u094D\u0930\u0949\u092E\u094D\u092A\u094D\u091F <strong>${htmlEscape2(ratio)}</strong> \u092B\u093C\u0949\u0930\u094D\u092E\u0947\u091F \u0915\u0947 \u0932\u093F\u090F \u092C\u0928\u093E\u092F\u093E \u0917\u092F\u093E \u0939\u0948\u0964 ${htmlEscape2(g.hiIntro)}</p><p><strong>\u0905\u092A\u0947\u0915\u094D\u0937\u093F\u0924 \u092A\u0930\u093F\u0923\u093E\u092E:</strong> \u0906\u092A\u0915\u0940 \u0930\u0947\u092B\u0930\u0947\u0902\u0938 \u092B\u094B\u091F\u094B \u0915\u093E \u0905\u0938\u0932\u0940 \u091A\u0947\u0939\u0930\u093E \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0930\u0916\u0924\u0947 \u0939\u0941\u090F \u0938\u093E\u092B\u093C \u0930\u094B\u0936\u0928\u0940 \u0914\u0930 \u0935\u093E\u0938\u094D\u0924\u0935\u093F\u0915 \u092C\u0928\u093E\u0935\u091F \u0935\u093E\u0932\u093E \u092A\u094B\u0930\u094D\u091F\u094D\u0930\u0947\u091F \u0924\u0948\u092F\u093E\u0930 \u0939\u094B\u0924\u093E \u0939\u0948\u0964</p><a class="cat-guide-link" href="/guides/preserve-exact-face-identity">Face Identity &amp; Lighting Guide \u092A\u0922\u093C\u0947\u0902 \u2192</a></div></div></section>`;
    if (!html.includes('id="promptInsightBox"')) {
      html = html.replace('<section class="related-section"', insightHtml + '\n    <section class="related-section"');
    }
  }
  const script = '<script type="application/json" id="serverPromptData">' + json5 + "<\/script>";
  if (!html.includes('id="serverPromptData"')) {
    if (html.includes('<script src="detail.js')) html = html.replace('<script src="detail.js', script + '\n<script src="detail.js');
    else html = html.replace(/<\/body>/i, script + "\n</body>");
  }
  return html;
}
__name(renderPromptDetailHtml, "renderPromptDetailHtml");
__name2(renderPromptDetailHtml, "renderPromptDetailHtml");
async function serveSeoPage(context, assetPath, seo, options = {}) {
  const asset = await getAsset(context, assetPath);
  if (!asset.ok) return new Response("Page template not found.", { status: 500 });
  let html = applySeo(await asset.text(), seo);
  if (!/<base\b/i.test(html)) html = html.replace(/<head\b[^>]*>/i, (match2) => `${match2}
<base href="/">`);
  if (options.promptDetail) html = renderPromptDetailHtml(html, options.promptDetail);
  if (options.sapuaDetail) {
    const s = options.sapuaDetail;
    html = html.replace('<section id="sapuaCollectionView">', '<section id="sapuaCollectionView" hidden>').replace('<section id="sapuaDetailView" hidden>', '<section id="sapuaDetailView">').replace(/<h1 id="sapuaDetailTitle" class="sapua-detail-title">[\s\S]*?<\/h1>/i, `<h1 id="sapuaDetailTitle" class="sapua-detail-title">${htmlEscape2(s.title)}</h1>`).replace(/<p id="sapuaDetailDescription" class="sapua-detail-description">[\s\S]*?<\/p>/i, `<p id="sapuaDetailDescription" class="sapua-detail-description">${htmlEscape2(s.description || "")}</p>`).replace(/<img id="sapuaDetailPhoto"[^>]*>/i, `<img id="sapuaDetailPhoto" class="sapua-detail-photo" src="${htmlEscape2(s.image || "")}" alt="${htmlEscape2(s.title)}" loading="eager" fetchpriority="high" decoding="async">`);
    if (s.about) {
      html = html.replace(/<div id="sapuaAboutText">[\s\S]*?<\/div>/i, `<div id="sapuaAboutText">${formatRichTextHtml(s.about)}</div>`);
    }
    if (s.prompt) {
      html = html.replace(/<pre id="sapuaPromptText">[\s\S]*?<\/pre>/i, `<pre id="sapuaPromptText">${htmlEscape2(s.prompt)}</pre>`);
    }
    if (Array.isArray(s.sections) && s.sections.length) {
      const extraHtml = s.sections.map((sec) => {
        const h = htmlEscape2(sec?.heading || "");
        const d = formatRichTextHtml(sec?.description || "");
        return `<section class="sapua-content-box sapua-extra-content-box">${h ? `<h2>${h}</h2>` : ""}${d ? `<div class="sapua-extra-description">${d}</div>` : ""}</section>`;
      }).join("");
      html = html.replace(/<section id="sapuaExtraSections"[^>]*>[\s\S]*?<\/section>/i, `<section id="sapuaExtraSections" class="sapua-extra-sections" aria-label="Additional Sapua information">${extraHtml}</section>`);
    }
  }
  if (options.categoryGuideHtml && !html.includes('id="categoryGuideBox"')) {
    if (options.categoryHeading) html = setPromptElementContent(html, "categoryTitle", htmlEscape2(options.categoryHeading));
    if (options.categoryDesc) html = setPromptElementContent(html, "categoryDescription", htmlEscape2(options.categoryDesc));
    html = html.replace('<div id="categoryPromptGrid"', options.categoryGuideHtml + '\n<div id="categoryPromptGrid"');
  }
  if (options.fallbackHtml) html = html.replace(/<body\b[^>]*>/i, (match2) => `${match2}
<noscript>${options.fallbackHtml}</noscript>`);
  const headers = new Headers(asset.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
  return new Response(html, { status: 200, headers });
}
__name(serveSeoPage, "serveSeoPage");
__name2(serveSeoPage, "serveSeoPage");
function notFound() {
  return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Page not found | AI Artist Craft</title></head><body><h1>Page not found</h1><p>This prompt may have been unpublished or the URL is incorrect.</p><a href="/">Return to AI Artist Craft</a></body></html>', {
    status: 404,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
  });
}
__name(notFound, "notFound");
__name2(notFound, "notFound");
function temporaryError() {
  return new Response("Temporarily unable to load this page. Please try again shortly.", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "60" }
  });
}
__name(temporaryError, "temporaryError");
__name2(temporaryError, "temporaryError");
function parseIdFromSlug(value) {
  const match2 = String(value || "").match(/-(\d+)$/);
  return match2 ? { id: match2[1], slug: String(value).slice(0, -(match2[1].length + 1)) } : null;
}
__name(parseIdFromSlug, "parseIdFromSlug");
__name2(parseIdFromSlug, "parseIdFromSlug");
function redirectToCanonical(context, canonical) {
  const url = new URL(canonical, context.request.url);
  return Response.redirect(url.toString(), 301);
}
__name(redirectToCanonical, "redirectToCanonical");
__name2(redirectToCanonical, "redirectToCanonical");
async function onRequestGet(context) {
  try {
    const parsed = parseIdFromSlug(context.params.slug);
    if (!parsed) return notFound();
    const categoryRows = await fetchRows("prompt_categories", `select=id,name,name_hi,updated_at,is_published,seo_title_en,seo_title_hi,seo_description_en,seo_description_hi,seo_search_phrases&id=eq.${encodeURIComponent(parsed.id)}&is_published=eq.true&limit=1`);
    const category = categoryRows[0];
    if (!category) return notFound();
    const canonical = categoryPath(category);
    if (canonical !== new URL(context.request.url).pathname) return redirectToCanonical(context, canonical);
    let linkRows = [];
    try {
      linkRows = await fetchRows("prompt_category_items", `select=prompt_id&category_id=eq.${encodeURIComponent(category.id)}&limit=1000`);
    } catch (linkError) {
      console.warn("Category prompt-link lookup unavailable; using category-name fallback.", linkError);
    }
    const linkedIds = [...new Set((linkRows || []).map((row) => String(row.prompt_id)).filter((value) => /^\d+$/.test(value)))];
    let prompts = [];
    if (linkedIds.length) {
      const inList = linkedIds.join(",");
      prompts = await fetchRows("prompts", `select=id,title,type,category,about_text,prompt_en,image_url,thumbnail_url,updated_at&status=eq.published&id=in.(${inList})&limit=1000`);
    }
    const namedPrompts = await fetchRows("prompts", `select=id,title,type,category,about_text,prompt_en,image_url,thumbnail_url,updated_at&status=eq.published&category=eq.${encodeURIComponent(category.name)}&limit=1000`);
    const byId = /* @__PURE__ */ new Map();
    [...prompts, ...namedPrompts].forEach((prompt) => byId.set(String(prompt.id), prompt));
    prompts = [...byId.values()].sort((a, b) => Number(a.id) - Number(b.id));
    const title = category.seo_title_en || category.seo_title_hi || `${category.name} AI Photo Prompts Copy-Paste | AI Artist Craft`;
    const description = makeDescription(category.seo_description_en || category.seo_description_hi || `Explore free ${category.name} AI photo and video prompts. Browse examples, open individual prompt pages, and copy prompts to create your own AI images and videos.`, `Browse ${category.name} prompts on AI Artist Craft.`);
    const itemList = prompts.map((prompt, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: prompt.title,
      url: `https://aiartistcraft.com${promptPath(prompt)}`
    }));
    const schema = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: title,
      description,
      url: `https://aiartistcraft.com${canonical}`,
      isPartOf: { "@type": "WebSite", name: "AI Artist Craft", url: "https://aiartistcraft.com/" },
      mainEntity: { "@type": "ItemList", numberOfItems: itemList.length, itemListElement: itemList }
    };
    const cards = prompts.map((prompt) => {
      const url = `https://aiartistcraft.com${promptPath(prompt)}`;
      const summary = makeDescription(prompt.about_text || prompt.prompt_en, `${prompt.title} AI prompt`, 170);
      const image = prompt.thumbnail_url || prompt.image_url;
      return `<article><a href="${escapeHtml(url)}">${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(prompt.title)}" loading="lazy">` : ""}<h2>${escapeHtml(prompt.title)}</h2><p>${escapeHtml(summary)}</p></a></article>`;
    }).join("");
    const g = getCategoryGuide(category.name);
    const guideHtml = `<section class="cat-guide-box" id="categoryGuideBox" aria-label="Category prompting guide"><div class="cat-guide-grid"><div class="cat-guide-col"><span class="cat-guide-badge">ENGLISH GUIDE</span><h2>${escapeHtml(g.enTitle)}</h2><p>${escapeHtml(g.enIntro)}</p><p class="cat-guide-specs"><strong>Best Ratio:</strong> ${escapeHtml(g.ratio)} \xB7 <strong>Lighting:</strong> ${escapeHtml(g.lighting)}</p><ul>${g.enTips.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul></div><div class="cat-guide-col"><span class="cat-guide-badge">\u0939\u093F\u0928\u094D\u0926\u0940 \u0917\u093E\u0907\u0921</span><h2>${escapeHtml(g.hiTitle)}</h2><p>${escapeHtml(g.hiIntro)}</p><ul>${g.hiTips.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul><a class="cat-guide-link" href="/guides">Read all 10 English &amp; Hindi AI Editing Guides \u2192</a></div></div></section>`;
    const fallbackHtml = `<main><h1>${escapeHtml(category.name)} AI Prompts</h1><p>${escapeHtml(description)}</p>${guideHtml}<section>${cards}</section></main>`;
    return await serveSeoPage(context, "/category.html", { title, description, canonical: `https://aiartistcraft.com${canonical}`, type: "website", schema, schemaId: "categorySchema" }, { fallbackHtml, categoryGuideHtml: guideHtml, categoryHeading: category.name, categoryDesc: description });
  } catch (error) {
    console.error("Category SEO route failed", error);
    return temporaryError();
  }
}
__name(onRequestGet, "onRequestGet");
__name2(onRequestGet, "onRequestGet");
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
__name(escapeHtml, "escapeHtml");
__name2(escapeHtml, "escapeHtml");
async function onRequestGet2(context) {
  try {
    const parsed = parseIdFromSlug(context.params.slug);
    if (!parsed) return notFound();
    const rows = await fetchRows("prompts", `select=*&id=eq.${encodeURIComponent(parsed.id)}&status=eq.published&limit=1`);
    const item = rows[0];
    if (!item) return notFound();
    if (String(item.type || "").toLowerCase().includes("video")) return redirectToCanonical(context, promptPath(item));
    const canonical = promptPath(item);
    if (canonical !== new URL(context.request.url).pathname) return redirectToCanonical(context, canonical);
    const summary = item.about_text || item.thumbnail_about_text || item.content_text || item.prompt_en;
    const description = makeDescription(item.seo_description_en || item.seo_description_hi || summary, `Explore the ${item.title} AI photo editing prompt. View the example and copy this free prompt for Gemini, ChatGPT and other AI image tools on AI Artist Craft.`);
    const title = item.seo_title_en || item.seo_title_hi || `${item.title} | Free AI Photo Editing Prompt Copy-Paste | AI Artist Craft`;
    const image = item.thumbnail_url || item.image_url || "";
    const schema = {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: item.title,
      headline: item.title,
      description,
      url: `https://aiartistcraft.com${canonical}`,
      inLanguage: "en",
      genre: item.category || "AI photo prompt",
      isAccessibleForFree: true,
      ...image ? { image } : {},
      ...item.updated_at ? { dateModified: item.updated_at } : {}
    };
    const fallbackHtml = `<main><h1>${escapeHtml2(item.title)}</h1><p>${escapeHtml2(description)}</p><nav aria-label="Prompt links"><a href="/">Home</a> <a href="/all-prompts">All Photo Prompts</a> <a href="/category">Categories</a></nav></main>`;
    return await serveSeoPage(context, "/prompt.html", { title, description, canonical: `https://aiartistcraft.com${canonical}`, image, type: "article", schema, schemaId: "promptSchema" }, { promptDetail: item, fallbackHtml });
  } catch (error) {
    console.error("Photo prompt SEO route failed", error);
    return temporaryError();
  }
}
__name(onRequestGet2, "onRequestGet2");
__name2(onRequestGet2, "onRequestGet");
function escapeHtml2(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
__name(escapeHtml2, "escapeHtml2");
__name2(escapeHtml2, "escapeHtml");
async function onRequestGet3(context) {
  try {
    const parsed = parseIdFromSlug(context.params.slug);
    if (!parsed) return notFound();
    const rows = await fetchRows("sapua_items", `select=id,title,description,image_url,video_url,thumbnail_url,about_text,prompt_text,content_sections,updated_at,is_published,seo_title_en,seo_title_hi,seo_description_en,seo_description_hi,seo_search_phrases&id=eq.${encodeURIComponent(parsed.id)}&is_published=eq.true&limit=1`);
    const item = rows[0];
    if (!item) return notFound();
    const canonical = sapuaPath(item);
    if (canonical !== new URL(context.request.url).pathname) return redirectToCanonical(context, canonical);
    const summary = item.description || item.about_text || `Watch the ${item.title} Sapua video example, download the character reference photo, and copy the video-generation prompt.`;
    const description = makeDescription(item.seo_description_en || item.seo_description_hi || summary, `Explore the ${item.title} Sapua video prompt. Watch the example, download the character reference photo, and copy the prompt for AI video creation.`);
    const title = item.seo_title_en || item.seo_title_hi || `${item.title} | Free Sapua Video Prompt Copy-Paste | AI Artist Craft`;
    const image = item.thumbnail_url || item.image_url || "";
    const schema = {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: item.title,
      headline: item.title,
      description,
      url: `https://aiartistcraft.com${canonical}`,
      inLanguage: "en",
      genre: "Sapua AI video prompt",
      isAccessibleForFree: true,
      ...image ? { image } : {},
      ...item.updated_at ? { dateModified: item.updated_at } : {}
    };
    const fallbackHtml = `<main><h1>${escapeHtml3(item.title)}</h1><p>${escapeHtml3(description)}</p>${item.about_text ? `<p>${escapeHtml3(plainText(item.about_text))}</p>` : ""}${item.prompt_text ? `<pre>${escapeHtml3(item.prompt_text)}</pre>` : ""}${image ? `<img src="${escapeHtml3(image)}" alt="${escapeHtml3(item.title)} Sapua character reference" loading="lazy">` : ""}<nav><a href="/">Home</a> <a href="/sapua">Sapua Video Prompts</a> <a href="/guides/sapua-google-flow-video-tutorial">Sapua Google Flow Guide</a></nav></main>`;
    return await serveSeoPage(context, "/sapua.html", { title, description, canonical: `https://aiartistcraft.com${canonical}`, image, type: "article", schema, schemaId: "sapuaSchema" }, {
      sapuaDetail: {
        title: item.title,
        description: item.description,
        image,
        about: item.about_text || item.description || "",
        prompt: item.prompt_text || "",
        sections: Array.isArray(item.content_sections) ? item.content_sections : []
      },
      fallbackHtml
    });
  } catch (error) {
    console.error("Sapua prompt SEO route failed", error);
    return temporaryError();
  }
}
__name(onRequestGet3, "onRequestGet3");
__name2(onRequestGet3, "onRequestGet");
function escapeHtml3(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
__name(escapeHtml3, "escapeHtml3");
__name2(escapeHtml3, "escapeHtml");
async function onRequestGet4(context) {
  try {
    const parsed = parseIdFromSlug(context.params.slug);
    if (!parsed) return notFound();
    const rows = await fetchRows("prompts", `select=*&id=eq.${encodeURIComponent(parsed.id)}&status=eq.published&limit=1`);
    const item = rows[0];
    if (!item) return notFound();
    if (!String(item.type || "").toLowerCase().includes("video")) return redirectToCanonical(context, promptPath(item));
    const canonical = promptPath(item);
    if (canonical !== new URL(context.request.url).pathname) return redirectToCanonical(context, canonical);
    const summary = item.about_text || item.thumbnail_about_text || item.content_text || item.prompt_en;
    const description = makeDescription(item.seo_description_en || item.seo_description_hi || summary, `Explore the ${item.title} AI video generation prompt. Read the example and copy this free prompt for your AI video workflow on AI Artist Craft.`);
    const title = item.seo_title_en || item.seo_title_hi || `${item.title} | Free AI Video Prompt Copy-Paste | AI Artist Craft`;
    const image = item.thumbnail_url || item.image_url || "";
    const schema = {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: item.title,
      headline: item.title,
      description,
      url: `https://aiartistcraft.com${canonical}`,
      inLanguage: "en",
      genre: item.category || "AI video prompt",
      isAccessibleForFree: true,
      ...image ? { image } : {},
      ...item.updated_at ? { dateModified: item.updated_at } : {}
    };
    const fallbackHtml = `<main><h1>${escapeHtml4(item.title)}</h1><p>${escapeHtml4(description)}</p><nav aria-label="Prompt links"><a href="/">Home</a> <a href="/sapua">Sapua Video Prompts</a> <a href="/all-prompts">All Photo Prompts</a> <a href="/category">Categories</a></nav></main>`;
    return await serveSeoPage(context, "/prompt.html", { title, description, canonical: `https://aiartistcraft.com${canonical}`, image, type: "article", schema, schemaId: "promptSchema" }, { promptDetail: item, fallbackHtml });
  } catch (error) {
    console.error("Video prompt SEO route failed", error);
    return temporaryError();
  }
}
__name(onRequestGet4, "onRequestGet4");
__name2(onRequestGet4, "onRequestGet");
function escapeHtml4(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
__name(escapeHtml4, "escapeHtml4");
__name2(escapeHtml4, "escapeHtml");
async function onRequestGet5(context) {
  const url = new URL(context.request.url);
  const id = url.searchParams.get("id");
  if (!id || !/^\d+$/.test(id.trim())) {
    return Response.redirect(new URL("/all-prompts", url.origin), 301);
  }
  try {
    const rows = await fetchRows("prompts", `select=*&id=eq.${encodeURIComponent(id.trim())}&status=eq.published&limit=1`);
    const item = rows[0];
    if (!item) return notFound();
    const canonical = promptPath(item);
    return Response.redirect(new URL(canonical, url.origin), 301);
  } catch (error) {
    console.error("Prompt detail page failed", error);
    return temporaryError();
  }
}
__name(onRequestGet5, "onRequestGet5");
__name2(onRequestGet5, "onRequestGet");
var GUIDE_SLUGS = [
  "gemini-photo-editing-guide",
  "preserve-exact-face-identity",
  "lighting-and-camera-keywords",
  "aspect-ratios-guide",
  "fix-ai-face-distortion",
  "sapua-google-flow-video-tutorial",
  "indian-traditional-saree-portrait-tips",
  "double-exposure-portrait-guide",
  "couple-and-wedding-photo-prompts-guide",
  "responsible-ai-photo-editing-checklist"
];
function xmlEscape(value) {
  return String(value ?? "").replace(/[<>&'"]/g, (char) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    '"': "&quot;"
  })[char]);
}
__name(xmlEscape, "xmlEscape");
__name2(xmlEscape, "xmlEscape");
async function fetchAll(table, query) {
  const rows = [];
  const pageSize = 1e3;
  for (let offset = 0; ; offset += pageSize) {
    const batch = await fetchRows(table, `${query}&limit=${pageSize}&offset=${offset}`);
    rows.push(...batch);
    if (batch.length < pageSize) break;
  }
  return rows;
}
__name(fetchAll, "fetchAll");
__name2(fetchAll, "fetchAll");
function urlEntry(loc, lastmod) {
  const safeLoc = xmlEscape(loc);
  const date = lastmod && !Number.isNaN(Date.parse(lastmod)) ? `<lastmod>${new Date(lastmod).toISOString().slice(0, 10)}</lastmod>` : "";
  return `<url><loc>${safeLoc}</loc>${date}</url>`;
}
__name(urlEntry, "urlEntry");
__name2(urlEntry, "urlEntry");
async function onRequestGet6() {
  try {
    const [prompts, categories, sapuaItems] = await Promise.all([
      fetchAll("prompts", "select=id,title,type,updated_at&status=eq.published"),
      fetchAll("prompt_categories", "select=id,name,updated_at&is_published=eq.true"),
      fetchAll("sapua_items", "select=id,title,updated_at&is_published=eq.true")
    ]);
    const entries = /* @__PURE__ */ new Map();
    const add = /* @__PURE__ */ __name2((path, updatedAt) => {
      const loc = `${SITE_ORIGIN}${path}`;
      const existing = entries.get(loc);
      if (!existing || updatedAt && (!existing.updatedAt || Date.parse(updatedAt) > Date.parse(existing.updatedAt))) {
        entries.set(loc, { loc, updatedAt });
      }
    }, "add");
    add("/");
    add("/all-prompts");
    add("/all-prompts?view=celebration");
    add("/category");
    add("/sapua");
    add("/guides", "2026-12-25");
    for (const slug of GUIDE_SLUGS) {
      add(`/guides/${slug}`, "2026-12-25");
    }
    for (const slug of ["about", "contact", "privacy", "terms", "disclaimer", "dmca"]) {
      add(`/page?slug=${slug}`);
    }
    for (const prompt of prompts) {
      if (prompt.id !== null && prompt.id !== void 0 && prompt.title) {
        add(promptPath(prompt), prompt.updated_at);
      }
    }
    for (const category of categories) {
      if (category.id !== null && category.id !== void 0 && category.name) {
        add(categoryPath(category), category.updated_at);
      }
    }
    for (const item of sapuaItems) {
      if (item.id !== null && item.id !== void 0 && item.title) {
        add(sapuaPath(item), item.updated_at);
      }
    }
    const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` + [...entries.values()].map((item) => urlEntry(item.loc, item.updatedAt)).join("") + `</urlset>`;
    return new Response(body, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600"
      }
    });
  } catch (error) {
    console.error("Sitemap generation failed", error);
    return new Response("Sitemap generation failed. Please try again later.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "60" }
    });
  }
}
__name(onRequestGet6, "onRequestGet6");
__name2(onRequestGet6, "onRequestGet");
var VALID_INFO_SLUGS = /* @__PURE__ */ new Set(["about", "contact", "privacy", "terms", "disclaimer", "dmca"]);
var PAGE_TITLES = {
  about: "About Us | AI Artist Craft",
  contact: "Contact Us | AI Artist Craft",
  privacy: "Privacy Policy | AI Artist Craft",
  terms: "Terms & Conditions | AI Artist Craft",
  disclaimer: "Disclaimer | AI Artist Craft",
  dmca: "DMCA | AI Artist Craft"
};
var PAGE_DESCRIPTIONS = {
  about: "Learn more about AI Artist Craft, our editorial approach, and our free AI photo editing prompts, Sapua video prompts, and guides.",
  contact: "Contact AI Artist Craft for support, feedback, copyright inquiries, suggestions, or complaints.",
  privacy: "Read the AI Artist Craft Privacy Policy explaining cookies, analytics, ads, and data handling.",
  terms: "Read the AI Artist Craft Terms and Conditions for using our prompts, guides, and website.",
  disclaimer: "Read the AI Artist Craft Disclaimer regarding AI-generated outputs and third-party tools.",
  dmca: "Read the AI Artist Craft DMCA and copyright takedown policy."
};
function slugifyLocal(value) {
  return String(value ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
__name(slugifyLocal, "slugifyLocal");
__name2(slugifyLocal, "slugifyLocal");
function redirect301(url, pathWithQuery) {
  return Response.redirect(new URL(pathWithQuery, url.origin).toString(), 301);
}
__name(redirect301, "redirect301");
__name2(redirect301, "redirect301");
function htmlEscape3(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}
__name(htmlEscape3, "htmlEscape3");
__name2(htmlEscape3, "htmlEscape");
function brandClean(value) {
  return String(value ?? "").replace(/FreePromptLibraryAI/gi, "AI Artist Craft");
}
__name(brandClean, "brandClean");
__name2(brandClean, "brandClean");
function linkifyPolicyTerms(value) {
  let text = htmlEscape3(brandClean(value));
  const links = [["Terms & Conditions", "terms"], ["Privacy Policy", "privacy"], ["Disclaimer", "disclaimer"]];
  for (const [label, target] of links) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp("(^|[^A-Za-z0-9_/-])(" + escaped + ")(?![A-Za-z0-9_])", "gi");
    text = text.replace(re, (_match, prefix, word) => `${prefix}<a href="/page?slug=${target}">${word}</a>`);
  }
  return text.replace(/\r?\n/g, "<br>");
}
__name(linkifyPolicyTerms, "linkifyPolicyTerms");
__name2(linkifyPolicyTerms, "linkifyPolicyTerms");
function replaceOrInsertHeadTag(html, pattern, tag) {
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace(/<\/head>/i, `${tag}
</head>`);
}
__name(replaceOrInsertHeadTag, "replaceOrInsertHeadTag");
__name2(replaceOrInsertHeadTag, "replaceOrInsertHeadTag");
function applyCanonicalAndMeta(html, canonical, title, description) {
  let out = replaceOrInsertHeadTag(
    html,
    /<link\b(?=[^>]*\brel\s*=\s*["']canonical["'])[^>]*>/i,
    `<link rel="canonical" href="${htmlEscape3(canonical)}">`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\b(?=[^>]*\bproperty\s*=\s*["']og:url["'])[^>]*>/i,
    `<meta property="og:url" content="${htmlEscape3(canonical)}">`
  );
  if (title) {
    out = replaceOrInsertHeadTag(out, /<title\b[^>]*>[\s\S]*?<\/title>/i, `<title>${htmlEscape3(title)}</title>`);
    out = replaceOrInsertHeadTag(
      out,
      /<meta\b(?=[^>]*\bproperty\s*=\s*["']og:title["'])[^>]*>/i,
      `<meta property="og:title" content="${htmlEscape3(title)}">`
    );
  }
  if (description) {
    out = replaceOrInsertHeadTag(
      out,
      /<meta\b(?=[^>]*\bname\s*=\s*["']description["'])[^>]*>/i,
      `<meta name="description" content="${htmlEscape3(description)}">`
    );
    out = replaceOrInsertHeadTag(
      out,
      /<meta\b(?=[^>]*\bproperty\s*=\s*["']og:description["'])[^>]*>/i,
      `<meta property="og:description" content="${htmlEscape3(description)}">`
    );
  }
  return out;
}
__name(applyCanonicalAndMeta, "applyCanonicalAndMeta");
__name2(applyCanonicalAndMeta, "applyCanonicalAndMeta");
function injectInfoPageContent(html, slug, page) {
  const titleText = brandClean(page?.title || PAGE_TITLES[slug]?.replace(/\s*\|\s*AI Artist Craft$/, "") || "Information");
  const introText = brandClean(page?.intro || "");
  const sections = Array.isArray(page?.sections) ? page.sections : [];
  let sectionsHtml = sections.map((section) => {
    const heading = htmlEscape3(brandClean(section?.heading || ""));
    const content = linkifyPolicyTerms(section?.content || "");
    return `<section class="content-page-section">${heading ? `<h2>${heading}</h2>` : ""}<p>${content}</p></section>`;
  }).join("");
  if (slug === "contact" && (!sectionsHtml || sectionsHtml.length < 250)) {
    sectionsHtml += `<section class="content-page-section"><h2>Direct Support Email</h2><p>For general questions, broken prompt reports, partnership inquiries, or feedback, please write to <a href="mailto:contact@aiartistcraft.com">contact@aiartistcraft.com</a>. We typically respond within 24\u201348 business hours.</p></section><section class="content-page-section"><h2>Copyright, Attribution &amp; DMCA</h2><p>If you believe any image, sample, or text on AI Artist Craft infringes your rights, please review our <a href="/page?slug=dmca">DMCA policy</a> and send us the exact page URL along with ownership details so we can review and address your request promptly.</p></section><section class="content-page-section"><h2>Suggest a Prompt or Guide</h2><p>Looking for a specific Gemini photo editing tutorial, traditional outfit prompt, or Sapua video workflow? Submit your suggestion using the form below and our editorial team will review it.</p></section>`;
  }
  let out = html.replace(
    /<h1 id="contentPageTitle">[\s\S]*?<\/h1>/i,
    `<h1 id="contentPageTitle">${htmlEscape3(titleText)}</h1>`
  );
  if (introText) {
    out = out.replace(
      /<p class="content-page-intro" id="contentPageIntro">[\s\S]*?<\/p>/i,
      `<p class="content-page-intro" id="contentPageIntro">${htmlEscape3(introText)}</p>`
    );
  }
  if (sectionsHtml) {
    out = out.replace(
      /<div id="contentPageSections" class="content-page-sections">[\s\S]*?<\/div>/i,
      `<div id="contentPageSections" class="content-page-sections">${sectionsHtml}</div>`
    );
  }
  return out;
}
__name(injectInfoPageContent, "injectInfoPageContent");
__name2(injectInfoPageContent, "injectInfoPageContent");
async function onRequest(context) {
  const request = context.request;
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") return context.next();
  const url = new URL(request.url);
  const path = url.pathname;
  const search = url.searchParams;
  if (path === "/index.html") {
    return redirect301(url, "/");
  }
  if (path === "/guides.html") {
    return redirect301(url, "/guides");
  }
  if (path.startsWith("/guides/") && path.endsWith(".html")) {
    return redirect301(url, path.slice(0, -5));
  }
  if (path === "/prompt.html" || path === "/prompt") {
    const id = (search.get("id") || "").trim();
    if (!id || !/^\d+$/.test(id)) {
      return redirect301(url, "/all-prompts");
    }
    try {
      const rows = await fetchRows("prompts", `select=id,title,type&id=eq.${encodeURIComponent(id)}&status=eq.published&limit=1`);
      if (rows && rows[0]) {
        return redirect301(url, promptPath(rows[0]));
      }
    } catch (error) {
      console.warn("Middleware prompt redirect lookup failed:", error);
    }
    return context.next();
  }
  if (path === "/category.html" || path === "/category") {
    const id = (search.get("id") || "").trim();
    const slug = (search.get("slug") || "").trim().toLowerCase();
    if (id && /^\d+$/.test(id)) {
      try {
        const rows = await fetchRows("prompt_categories", `select=id,name&id=eq.${encodeURIComponent(id)}&is_published=eq.true&limit=1`);
        if (rows && rows[0]) {
          return redirect301(url, categoryPath(rows[0]));
        }
      } catch (error) {
        console.warn("Middleware category id redirect lookup failed:", error);
      }
    } else if (slug) {
      try {
        const rows = await fetchRows("prompt_categories", "select=id,name&is_published=eq.true&limit=1000");
        const match2 = (rows || []).find((cat) => slugifyLocal(cat.name) === slugifyLocal(slug));
        if (match2) {
          return redirect301(url, categoryPath(match2));
        }
      } catch (error) {
        console.warn("Middleware category slug redirect lookup failed:", error);
      }
    }
    if (path === "/category.html") {
      return redirect301(url, `/category${url.search}`);
    }
    return context.next();
  }
  if (path === "/sapua.html" || path === "/sapua") {
    const id = (search.get("id") || "").trim();
    if (id && /^\d+$/.test(id)) {
      try {
        const rows = await fetchRows("sapua_items", `select=id,title&id=eq.${encodeURIComponent(id)}&is_published=eq.true&limit=1`);
        if (rows && rows[0]) {
          return redirect301(url, sapuaPath(rows[0]));
        }
      } catch (error) {
        console.warn("Middleware sapua redirect lookup failed:", error);
      }
    }
    if (path === "/sapua.html") {
      return redirect301(url, `/sapua${url.search}`);
    }
    return context.next();
  }
  if (path === "/all-prompts.html" || path === "/all-prompts") {
    const view = (search.get("view") || "").trim().toLowerCase();
    if (view === "video") {
      return redirect301(url, "/sapua");
    }
    if (view === "photo" || view === "all") {
      return redirect301(url, "/all-prompts");
    }
    if (path === "/all-prompts.html") {
      return redirect301(url, view === "celebration" ? "/all-prompts?view=celebration" : "/all-prompts");
    }
    if (view === "celebration") {
      const response = await context.next();
      const contentType = response.headers.get("Content-Type") || "";
      if (response.status === 200 && contentType.includes("text/html") && method === "GET") {
        const html = applyCanonicalAndMeta(
          await response.text(),
          "https://aiartistcraft.com/all-prompts?view=celebration",
          "All Celebration Prompts | AI Artist Craft",
          "Explore free AI birthday, baby birthday, wedding, festival, engagement and mehendi photo prompts."
        );
        const headers = new Headers(response.headers);
        headers.set("Content-Type", "text/html; charset=utf-8");
        headers.delete("Content-Length");
        return new Response(html, { status: 200, headers });
      }
      return response;
    }
    return context.next();
  }
  if (path === "/page.html" || path === "/page") {
    const rawSlug = (search.get("slug") || "about").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    const slug = VALID_INFO_SLUGS.has(rawSlug) ? rawSlug : "about";
    if (path === "/page.html") {
      return redirect301(url, `/page?slug=${encodeURIComponent(slug)}`);
    }
    const response = await context.next();
    const contentType = response.headers.get("Content-Type") || "";
    if (response.status === 200 && contentType.includes("text/html") && method === "GET") {
      const canonical = `https://aiartistcraft.com/page?slug=${encodeURIComponent(slug)}`;
      let html = applyCanonicalAndMeta(
        await response.text(),
        canonical,
        PAGE_TITLES[slug] || "Information | AI Artist Craft",
        PAGE_DESCRIPTIONS[slug] || "Information and support page for AI Artist Craft."
      );
      try {
        const rows = await fetchRows("content_pages", `select=slug,title,intro,sections,is_published&slug=eq.${encodeURIComponent(slug)}&limit=1`);
        const page = rows && rows[0];
        if (page && page.is_published !== false) {
          html = injectInfoPageContent(html, slug, page);
        } else if (slug === "contact") {
          html = injectInfoPageContent(html, slug, { title: "Contact Us", intro: "Get in touch with AI Artist Craft.", sections: [] });
        }
      } catch (error) {
        console.warn("Middleware content_pages SSR lookup failed:", error);
      }
      const headers = new Headers(response.headers);
      headers.set("Content-Type", "text/html; charset=utf-8");
      headers.set("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
      headers.delete("Content-Length");
      return new Response(html, { status: 200, headers });
    }
    return response;
  }
  return context.next();
}
__name(onRequest, "onRequest");
__name2(onRequest, "onRequest");
var routes = [
  {
    routePath: "/api/complaints/reply",
    mountPath: "/api/complaints",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions]
  },
  {
    routePath: "/api/complaints/reply",
    mountPath: "/api/complaints",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost]
  },
  {
    routePath: "/api/complaints/submit",
    mountPath: "/api/complaints",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions2]
  },
  {
    routePath: "/api/complaints/submit",
    mountPath: "/api/complaints",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost2]
  },
  {
    routePath: "/api/complaints/track",
    mountPath: "/api/complaints",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions3]
  },
  {
    routePath: "/api/complaints/track",
    mountPath: "/api/complaints",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost3]
  },
  {
    routePath: "/api/push/send",
    mountPath: "/api/push",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost4]
  },
  {
    routePath: "/categories/:slug",
    mountPath: "/categories",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet]
  },
  {
    routePath: "/photo-prompts/:slug",
    mountPath: "/photo-prompts",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet2]
  },
  {
    routePath: "/sapua-prompts/:slug",
    mountPath: "/sapua-prompts",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet3]
  },
  {
    routePath: "/video-prompts/:slug",
    mountPath: "/video-prompts",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet4]
  },
  {
    routePath: "/prompt.html",
    mountPath: "/",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet5]
  },
  {
    routePath: "/sitemap.xml",
    mountPath: "/",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet6]
  },
  {
    routePath: "/",
    mountPath: "/",
    method: "",
    middlewares: [onRequest],
    modules: []
  }
];
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
__name2(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name2(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name2(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name2(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name2(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name2(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
__name2(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
__name2(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name2(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
__name2(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
__name2(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
__name2(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
__name2(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
__name2(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
__name2(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
__name2(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");
__name2(pathToRegexp, "pathToRegexp");
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
__name2(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
__name2(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name2(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name2(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name2((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
var drainBody = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
__name2(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = pages_template_worker_default;
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
__name2(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
__name2(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");
__name2(__facade_invoke__, "__facade_invoke__");
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  static {
    __name(this, "___Facade_ScheduledController__");
  }
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name2(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name2(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name2(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
__name2(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name2((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name2((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
__name2(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;

// C:/Users/cellc/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default2 = drainBody2;

// C:/Users/cellc/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError2(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError2(e.cause)
  };
}
__name(reduceError2, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError2(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default2 = jsonError2;

// .wrangler/tmp/bundle-2YBhko/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__2 = [
  middleware_ensure_req_body_drained_default2,
  middleware_miniflare3_json_error_default2
];
var middleware_insertion_facade_default2 = middleware_loader_entry_default;

// C:/Users/cellc/AppData/Local/npm-cache/_npx/32026684e21afda6/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__2 = [];
function __facade_register__2(...args) {
  __facade_middleware__2.push(...args.flat());
}
__name(__facade_register__2, "__facade_register__");
function __facade_invokeChain__2(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__2(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__2, "__facade_invokeChain__");
function __facade_invoke__2(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__2(request, env, ctx, dispatch, [
    ...__facade_middleware__2,
    finalMiddleware
  ]);
}
__name(__facade_invoke__2, "__facade_invoke__");

// .wrangler/tmp/bundle-2YBhko/middleware-loader.entry.ts
var __Facade_ScheduledController__2 = class ___Facade_ScheduledController__2 {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__2)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler2(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__2(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__2(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler2, "wrapExportedHandler");
function wrapWorkerEntrypoint2(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__2(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__2(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint2, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY2;
if (typeof middleware_insertion_facade_default2 === "object") {
  WRAPPED_ENTRY2 = wrapExportedHandler2(middleware_insertion_facade_default2);
} else if (typeof middleware_insertion_facade_default2 === "function") {
  WRAPPED_ENTRY2 = wrapWorkerEntrypoint2(middleware_insertion_facade_default2);
}
var middleware_loader_entry_default2 = WRAPPED_ENTRY2;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__2 as __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default2 as default
};
//# sourceMappingURL=functionsWorker-0.1898937083997273.js.map
