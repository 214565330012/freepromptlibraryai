(() => {
  'use strict';
  const SUPABASE = window.supabaseClient;
  const VAPID_PUBLIC_KEY = 'BEWhPsaoFYv-Q3VIwv4g1WmOln-J6zDd25-pZwPtRffRlXzXCNBwQJAtGPka63uBJHWx7IbCrTG51xSVnHdWR0I';
  const PROMPT = 'fpl-notification-prompt-v1';
  const SEEN = 'fpl-seen-site-notifications-v1';
  // Start the worker registration once and reuse it when the user opts in.
  let serviceWorkerReadyPromise = null;
  function getServiceWorkerReady() {
    if (!serviceWorkerReadyPromise) {
      serviceWorkerReadyPromise = navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .then(() => navigator.serviceWorker.ready)
        .catch(error => { serviceWorkerReadyPromise = null; throw error; });
    }
    return serviceWorkerReadyPromise;
  }
  const b64url = (value) => {
    const bytes = value instanceof ArrayBuffer ? new Uint8Array(value) : value;
    let binary = ''; bytes.forEach(byte => binary += String.fromCharCode(byte));
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  };
  const fromB64url = (value) => {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
    return Uint8Array.from(atob(padded), char => char.charCodeAt(0));
  };
  function addStyles() {
    if (document.getElementById('fpl-notification-styles')) return;
    const style = document.createElement('style'); style.id = 'fpl-notification-styles';
    style.textContent = `
      .fpl-notice-backdrop{position:fixed;inset:0;background:rgba(17,20,38,.48);display:grid;place-items:center;padding:18px;z-index:100000}
      .fpl-notice-card{width:min(420px,100%);background:var(--card-bg,#fff);color:var(--text,#202033);border:1px solid rgba(120,110,170,.2);border-radius:20px;padding:24px;box-shadow:0 20px 70px rgba(20,15,50,.25);font-family:inherit}
      .fpl-notice-card h2{font-size:21px;line-height:1.3;margin:0 0 9px}.fpl-notice-card p{font-size:14px;line-height:1.6;margin:0 0 18px;opacity:.78}
      .fpl-notice-actions{display:flex;gap:10px}.fpl-notice-actions button{flex:1;min-height:46px;border-radius:12px;padding:10px 12px;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;border:1px solid #7762d2}
      .fpl-notice-allow{background:linear-gradient(110deg,#6b79e7,#8b4eb5);color:white}.fpl-notice-later{background:transparent;color:inherit}
      .fpl-notice-toast{position:fixed;z-index:99998;right:16px;bottom:18px;width:min(360px,calc(100vw - 32px));padding:15px 17px;border-radius:15px;background:#fff;color:#25223b;box-shadow:0 8px 32px rgba(25,20,55,.22);border-left:5px solid #7861d0;font-family:inherit;font-size:14px;line-height:1.5}
      .fpl-notice-toast strong{display:block;margin-bottom:4px}.fpl-notice-toast a{color:#6956c8;font-weight:700;text-decoration:none}.fpl-notice-close{float:right;border:0;background:transparent;font-size:20px;cursor:pointer;color:inherit}
      @media(max-width:480px){.fpl-notice-card{padding:21px}.fpl-notice-actions{flex-direction:column}.fpl-notice-toast{right:12px;bottom:12px;width:calc(100vw - 24px)}}`;
    document.head.appendChild(style);
  }
  function showOptIn() {
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window) || localStorage.getItem(PROMPT)) return;
    addStyles();
    const backdrop = document.createElement('div'); backdrop.className = 'fpl-notice-backdrop'; backdrop.innerHTML = `
      <section class="fpl-notice-card" role="dialog" aria-modal="true" aria-labelledby="fplNoticeTitle">
        <h2 id="fplNoticeTitle">Get new AI prompt alerts 🔔</h2>
        <p>Get a notification when AI Artist Craft publishes a new prompt. You can change this choice anytime in your browser settings.</p>
        <div class="fpl-notice-actions"><button type="button" class="fpl-notice-allow">Allow Notifications</button><button type="button" class="fpl-notice-later">Maybe Later</button></div>
      </section>`;
    document.body.appendChild(backdrop);
    const close = () => { localStorage.setItem(PROMPT, 'shown'); backdrop.remove(); };
    backdrop.querySelector('.fpl-notice-later').addEventListener('click', close);
    backdrop.querySelector('.fpl-notice-allow').addEventListener('click', async (event) => {
      const button = event.currentTarget; button.disabled = true; button.textContent = 'Enabling…';
      try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') await enablePush();
        else showToast('Browser notifications are off. New prompt updates will still appear here when you visit the website.');
      } catch (error) { console.warn('Push notification setup failed:', error); showToast('Could not enable push alerts. You can try again from your browser settings.'); }
      close();
    });
  }
  async function enablePush({ quiet = false } = {}) {
    if (!SUPABASE) throw new Error('Supabase client is unavailable.');
    const registration = await getServiceWorkerReady();
    let subscription = await registration.pushManager.getSubscription();
    const alreadySubscribed = Boolean(subscription);
    if (!subscription) subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64url(VAPID_PUBLIC_KEY) });
    const json = subscription.toJSON();
    const { error } = await SUPABASE.from('push_subscriptions').upsert({
      endpoint: json.endpoint, p256dh: json.keys?.p256dh, auth: json.keys?.auth, updated_at: new Date().toISOString()
    }, { onConflict: 'endpoint' });
    if (error) throw error;
    if (!quiet && !alreadySubscribed) showToast('Notifications enabled! We will alert you when a new prompt is published.');
  }
  function showToast(message, title = 'AI Artist Craft') {
    addStyles(); const toast = document.createElement('div'); toast.className = 'fpl-notice-toast';
    toast.innerHTML = `<button class="fpl-notice-close" aria-label="Close">×</button><strong>${title}</strong><span></span>`;
    toast.querySelector('span').textContent = message;
    toast.querySelector('button').addEventListener('click', () => toast.remove());
    document.body.appendChild(toast); setTimeout(() => toast.remove(), 4000);
  }
  async function showNewSiteNotifications() {
    if (!SUPABASE) return;
    try {
      const { data, error } = await SUPABASE.from('site_notifications').select('id,title,body,url,created_at').eq('is_published', true).order('created_at', { ascending: false }).limit(5);
      if (error) throw error;
      const seen = new Set(JSON.parse(localStorage.getItem(SEEN) || '[]'));
      const fresh = (data || []).filter(item => !seen.has(String(item.id))).reverse();
      if (!fresh.length) return;
      const ids = [...seen, ...fresh.map(item => String(item.id))].slice(-100);
      localStorage.setItem(SEEN, JSON.stringify(ids));
      const latest = fresh[fresh.length - 1];
      addStyles(); const toast = document.createElement('div'); toast.className = 'fpl-notice-toast';
      const link = document.createElement('a'); link.href = latest.url || '/'; link.textContent = 'View new prompt →';
      const close = document.createElement('button'); close.className = 'fpl-notice-close'; close.type = 'button'; close.textContent = '×'; close.setAttribute('aria-label','Close'); close.addEventListener('click',()=>toast.remove());
      const heading = document.createElement('strong'); heading.textContent = '✨ New on AI Artist Craft';
      const body = document.createElement('div'); body.textContent = latest.title || latest.body || 'A new prompt has been published.';
      toast.append(close, heading, body, link); document.body.appendChild(toast); setTimeout(()=>toast.remove(),5000);
    } catch (error) { console.debug('In-site notifications are not available yet:', error.message); }
  }
  function addEnableLink() {
    const host = document.querySelector('.footer-support-column');
    if (!host || document.getElementById('fplEnableNotifications')) return;
    const button = document.createElement('button'); button.id = 'fplEnableNotifications'; button.type = 'button'; button.textContent = '🔔 Enable Notifications';
    button.style.cssText = 'display:block;margin-top:12px;padding:8px 0;border:0;background:transparent;color:inherit;font-family:inherit;font-size:14px;font-weight:600;text-align:left;cursor:pointer';
    button.addEventListener('click', async () => {
      if (!('Notification' in window)) return showToast('This browser does not support push notifications.');
      if (Notification.permission === 'denied') return showToast('Notifications are blocked in browser settings. Allow them for aiartistcraft.com, then reload.');
      try { const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission(); if (permission === 'granted') await enablePush(); else showToast('Browser permission was not granted. In-site updates will still appear when you visit.'); }
      catch (error) { showToast(error.message || 'Could not enable notifications.'); }
    });
    host.appendChild(button);
  }
  async function start() {
    if ('serviceWorker' in navigator) getServiceWorkerReady().catch(error => console.debug('Service worker registration failed:', error));
    addEnableLink();
    await showNewSiteNotifications();
    // Users who skip or deny browser permission still see new prompt alerts while browsing.
    window.setInterval(showNewSiteNotifications, 60000);
    if (!('Notification' in window) || !('PushManager' in window)) return;
    if (Notification.permission === 'granted') {
      try { await enablePush({ quiet:true }); } catch (error) { console.debug('Existing push subscription sync skipped:', error.message); }
    } else if (Notification.permission === 'default') setTimeout(showOptIn, 1800);
    // If permission is denied, the in-site notification feed above remains available.
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
