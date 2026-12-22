// MAGB Offline Service Worker (magb-exec-v2.0.0)
const CACHE_NAME = 'magb-exec-v2.0.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './styles-v2.css',
  './js/core.js',
  './js/views.js',
  './js/modals-ai.js',
  './js/ops-tasks.js',
  './js/firebase.js',
  './js/switchboard-v2.js',
  './manifest.webmanifest',
  'https://lh3.googleusercontent.com/d/1fH560Jes7eGGgUB8eCXS6twuFWHdc7M8=w192',
  'https://lh3.googleusercontent.com/d/1fH560Jes7eGGgUB8eCXS6twuFWHdc7M8=w512'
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
  if (url.includes('script.google.com') || url.includes('script.googleusercontent.com') || url.includes('accounts.google.com') || url.includes('firestore.googleapis.com') || url.includes('fcmregistrations.googleapis.com')) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then((res) => { if (res && res.ok) { const cp = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, cp)); } return res; }).catch(() => caches.match('./index.html')));
    return;
  }
  event.respondWith(caches.match(req).then((cached) => { const net = fetch(req).then((res) => { if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, cp)); } return res; }).catch(() => cached); return cached || net; }));
});
