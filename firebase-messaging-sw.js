// Service worker لإشعارات «حاضر» (Firebase Cloud Messaging)
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAAWAIWat6kFVa3AAQHVKld4ctdyg-hLak",
  authDomain: "hader-fcba9.firebaseapp.com",
  projectId: "hader-fcba9",
  storageBucket: "hader-fcba9.firebasestorage.app",
  messagingSenderId: "240366786779",
  appId: "1:240366786779:web:c03cd0a1e684ad5d6ed4fe"
});

const messaging = firebase.messaging();

// رسائل البيانات (data-only) اللي بيبعتها جدول المواعيد
messaging.onBackgroundMessage(payload => {
  if (payload.notification) return; // FCM بيعرضها لوحده
  const d = payload.data || {};
  self.registration.showNotification(d.title || "حاضر", {
    body: d.body || "",
    icon: "icons/icon-192.png",
    badge: "icons/icon-192.png",
    dir: "rtl",
    lang: "ar",
    tag: d.tag || undefined
  });
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) if ("focus" in c) return c.focus();
    return clients.openWindow("./");
  }));
});

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
