// MAGB Executive Portal v2.2.45 — Firebase Cloud Messaging Background Service Worker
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

const messaging = firebase.messaging();
messaging.onBackgroundMessage((payload) => {
  const n = (payload && payload.notification) || {};
  const d = (payload && payload.data) || {};
  const title = n.title || d.title || 'MAGB Firehouse Dispatch';
  const options = {
    body: n.body || d.body || 'New update in Executive Portal',
    icon: 'https://lh3.googleusercontent.com/d/1fH560Jes7eGGgUB8eCXS6twuFWHdc7M8=w192',
    badge: 'https://lh3.googleusercontent.com/d/1fH560Jes7eGGgUB8eCXS6twuFWHdc7M8=w192',
    data: { tab: d.tab || 'tasks', url: d.url || './' }
  };
  self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const tab = (event.notification && event.notification.data && event.notification.data.tab) || 'tasks';
  const targetUrl = './?v2tab=' + encodeURIComponent(tab);
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) {
          client.postMessage({ type: 'MAGB_OPEN_TAB', tab });
          return client.focus();
        }
      }
      return clients.openWindow(targetUrl);
    })
  );
});
