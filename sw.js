// Electronics Research AI — service worker (installable app + offline app shell).
// Pages: network-first with cached fallback. Static assets: cache-first.
// API calls and third-party research APIs are never cached here (fresh results only).
const VERSION = 'era-v1';
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, '');
const SHELL = ['/', '/search/', '/papers/', '/library/', '/chat/', '/settings/', '/manifest.webmanifest', '/icons/icon-192.png'].map((p) => BASE + p);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith(BASE + '/api/') || url.pathname.startsWith(BASE + '/videos/')) return;

  if (url.pathname.startsWith(BASE + '/_next/static/') || url.pathname.startsWith(BASE + '/icons/') || url.pathname.startsWith(BASE + '/ocr/')) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      })),
    );
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match(BASE + '/'))),
    );
  }
});
