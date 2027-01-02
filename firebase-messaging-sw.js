// MAGB Member Hub v2.2.112 — Firebase Cloud Messaging Background Service Worker
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyDPVK8EYWTErOA7X9rjAQh9mDBZ2R2zQhs",
  authDomain: "magb-suite.firebaseapp.com",
  projectId: "magb-suite",
  storageBucket: "magb-suite.firebasestorage.app",
  messagingSenderId: "455367595137",
  appId: "1:455367595137:web:7e4879c9331b20e803a980"
});

const APP_SCOPE = new URL('./', self.location.href).href;
const messaging = firebase.messaging();
messaging.onBackgroundMessage((payload) => {
  // If FCM compat already receives a notification payload, skip manual showNotification to avoid duplicates.
  if (payload && payload.notification) return;
  const d = (payload && payload.data) || {};
  const title = d.title || 'MAGB Firehouse Dispatch';
  const options = {
    body: d.body || 'New update in Member Hub',
    icon: 'https://lh3.googleusercontent.com/d/1fH560Jes7eGGgUB8eCXS6twuFWHdc7M8=w192',
    badge: 'https://lh3.googleusercontent.com/d/1fH560Jes7eGGgUB8eCXS6twuFWHdc7M8=w192',
    data: { tab: d.tab || 'tasks', url: d.url || './' }
  };
  return self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = (event.notification && event.notification.data) || {};
  const tab = data.tab || 'tasks';
  const fallbackUrl = new URL('./?v2tab=' + encodeURIComponent(tab), APP_SCOPE).href;
  let targetUrl = fallbackUrl;
  if (data.url) {
    try {
      const candidate = new URL(String(data.url), APP_SCOPE).href;
      if (candidate.startsWith(APP_SCOPE)) targetUrl = candidate;
    } catch (_e) {}
  }
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client && client.url && client.url.startsWith(APP_SCOPE)) {
          client.postMessage({ type: 'MAGB_OPEN_TAB', tab });
          return client.focus();
        }
      }
      return clients.openWindow(targetUrl);
    })
  );
});
