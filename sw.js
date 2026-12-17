/* Skybound service worker — caches the app shell for offline open.
   Weather/API/tile traffic is cross-origin and always goes to the network;
   the app itself labels any last-good data it shows as stale. */
const CACHE = 'skybound-shell-v10';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // live data: network only, never SW-served
  e.respondWith(
    caches.match(e.request).then((hit) => {
      const net = fetch(e.request)
        .then((r) => {
          if (r && r.ok) {
            const cl = r.clone();
            caches.open(CACHE).then((c) => c.put(e.request, cl));
          }
          return r;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});
