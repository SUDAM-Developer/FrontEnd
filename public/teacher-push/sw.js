self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));

self.addEventListener('push', (event) => {
  let payload;
  try {
    payload = event.data?.json();
  } catch {
    return;
  }
  if (!payload) return;
  event.waitUntil(
    self.registration.showNotification('수담', {
      body: '새 알림이 있어요. 수담에서 확인해 주세요.',
      icon: '/apple-touch-icon.png',
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/home'));
});
