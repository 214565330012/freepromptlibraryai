'use strict';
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
      if (client.url.startsWith(self.location.origin) && 'focus' in client) { await client.focus(); if ('navigate' in client) await client.navigate(target); return; }
    }
    if (clients.openWindow) await clients.openWindow(target);
  })());
});
