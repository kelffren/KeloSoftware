// KELO Academy — Service Worker dedicado exclusivamente a Web Push (scope: ./push/)
// Sin fetch handler para no interferir con la caché de KELO Turbo (/sw.js) ni con otras rutas.
const API_BASE = 'https://academy-api.85-155-181-64.sslip.io';
const DEFAULT_URL = 'https://keloacademy.com/academy/?view=ganar-mas';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    try {
      data = { body: event.data ? event.data.text() : '' };
    } catch {
      data = {};
    }
  }

  const title = data.title || 'KELO Academy · Tu inglés de hoy';
  const options = {
    body: data.body || '5 minutos hoy para avanzar en Inglés para Ganar Más.',
    icon: data.icon || '../icons/avatar-192.png',
    badge: data.badge || '../icons/avatar-48.png',
    tag: data.tag || 'kelo-ganar-mas',
    renotify: true,
    data: {
      url: data.url || DEFAULT_URL,
      eventId: data.eventId || '',
      type: data.type || 'daily',
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const payload = event.notification.data || {};
  const targetUrl = payload.url || DEFAULT_URL;
  const eventId = payload.eventId || '';

  const trackPromise = eventId
    ? fetch(API_BASE + '/api/push/track-open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId }),
      }).catch(() => {})
    : Promise.resolve();

  const openPromise = self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((clientList) => {
      for (const client of clientList) {
        if (client.url && client.url.includes('/academy/')) {
          return client.focus().then((focused) => {
            try {
              if (focused && 'navigate' in focused) return focused.navigate(targetUrl);
            } catch {}
            return focused;
          });
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
    .catch(() => {});

  event.waitUntil(Promise.all([trackPromise, openPromise]));
});
