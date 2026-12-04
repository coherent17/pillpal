// Lets the web app open without a connection and send notifications on Android.
const CACHE = 'pillpal-shell-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // The drug list is cached by the app itself, and other sites are left alone.
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/data/')) return;

  const save = (response) => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
    }
    return response;
  };

  // Files with a content hash in their name never change. Everything else is fetched
  // fresh when possible, so a new release shows up immediately.
  const hashed = url.pathname.includes('/_expo/static/') || url.pathname.includes('/assets/');
  event.respondWith(
    hashed
      ? caches.match(event.request).then((hit) => hit || fetch(event.request).then(save))
      : fetch(event.request).then(save).catch(() => caches.match(event.request).then((hit) => hit || Response.error())),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((windows) => (windows[0] ? windows[0].focus() : self.clients.openWindow('./'))),
  );
});
