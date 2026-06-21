importScripts('https://www.gstatic.com/firebasejs/9.22.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyB_9p6Cpoi8Lk7QHjXrgkTtGHz0GpiispQ",
  authDomain: "project-b4d5f9ea-c2a0-4ddd-a1b.firebaseapp.com",
  projectId: "project-b4d5f9ea-c2a0-4ddd-a1b",
  storageBucket: "project-b4d5f9ea-c2a0-4ddd-a1b.firebasestorage.app",
  messagingSenderId: "821282026055",
  appId: "1:821282026055:web:a3c0ca26c4323950fbf762",
  measurementId: "G-CTM3C64WTH"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/hero-bg.jpg'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
