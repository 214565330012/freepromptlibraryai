'use strict';

const CACHE_NAME = 'ai-artist-craft-shell-v1';
const SHELL_ASSETS = [
  '/assets/pwa-icon-192.png?v=1',
  '/assets/logo-icon.png?v=5',
  '/assets/favicon-64.png?v=5'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network-first fetch handler enables Chrome/Edge PWA install icon while keeping content & ads fresh.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin') || url.pathname.startsWith('/supabase/')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('/'))
    );
    return;
  }

  if (SHELL_ASSETS.some(asset => url.pathname + url.search === asset)) {
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req))
    );
  }
});

self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) { data = { body: event.data?.text() || 'A new prompt is available.' }; }
  const title = data.title || 'AI Artist Craft';
  const options = {
    body: data.body || 'A new AI prompt has been published. Tap to explore it.',
    icon: '/assets/logo-icon.png?v=5',
    badge: '/assets/favicon-64.png?v=5',
    data: { url: data.url || '/' },
    tag: data.tag || 'fpl-new-prompt',
    renotify: true
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && 'focus' in client) {
        await client.focus();
        if ('navigate' in client) await client.navigate(target);
        return;
      }
    }
    if (clients.openWindow) await clients.openWindow(target);
  })());
});
