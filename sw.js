// MAGB Offline Service Worker (magb-member-v2.2.60)
const CACHE_NAME = 'magb-member-v2.2.60';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles-v2.css',
  './js/switchboard-v2-member.js',
  './manifest.webmanifest',

];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((c) => Promise.allSettled(CORE_ASSETS.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = req.url || '';
  if (url.includes('script.google.com') || url.includes('script.googleusercontent.com') || url.includes('firestore.googleapis.com') || url.includes('fcmregistrations.googleapis.com')) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then((res) => { if (res && res.ok) { const cp = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, cp)); } return res; }).catch(() => caches.match('./index.html')));
    return;
  }
  event.respondWith(caches.match(req, { ignoreSearch: true }).then((cached) => { const net = fetch(req).then((res) => { if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, cp)); } return res; }).catch(() => cached); return cached || net; }));
});
