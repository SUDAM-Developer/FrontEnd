import { parsePushMessage } from './message.js';

self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));

self.addEventListener('push', (event) => {
  let message;
  try {
    message = parsePushMessage(event.data?.json(), self.location.origin);
  } catch {
    return;
  }
  if (!message) return;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const active = windows.find(
        (client) => client.visibilityState === 'visible' && client.focused,
      );
      if (active) {
        const handled = await new Promise((resolve) => {
          const channel = new MessageChannel();
          const finish = (value) => {
            clearTimeout(timeout);
            channel.port1.close();
            resolve(value);
          };
          const timeout = setTimeout(() => finish(false), 1000);
          channel.port1.onmessage = (reply) => finish(reply.data?.handled === true);
          try {
            active.postMessage({ type: 'sudam.teacher-push', message }, [channel.port2]);
          } catch {
            finish(false);
          }
        });
        if (handled) return;
      }
      await self.registration.showNotification(message.title, {
        body: message.body,
        icon: '/apple-touch-icon.png',
        data: message,
        ...(message.id ? { tag: message.id } : {}),
      });
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const message = parsePushMessage(
        {
          notification: { body: '알림 열기' },
          data: { url: event.notification.data?.url },
        },
        self.location.origin,
      );
      const url = new URL(message.url, self.location.origin).href;
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const existing = windows.find(
        (client) => new URL(client.url).origin === self.location.origin,
      );
      if (existing) {
        try {
          const target = existing.url === url ? existing : await existing.navigate(url);
          if (target) {
            await target.focus();
            return;
          }
        } catch {
          /* 기존 창으로 이동할 수 없으면 새 창을 엽니다. */
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
