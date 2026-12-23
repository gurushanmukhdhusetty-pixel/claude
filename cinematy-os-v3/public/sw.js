// Shows a notification when one arrives, and opens the right screen when it's tapped. It keeps nothing else.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
const pages = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
self.addEventListener('push', (e) => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(Promise.all([
    self.registration.showNotification(m.title || 'Cinematy OS', { body: m.body || '', icon: '/icon-192.png', badge: '/badge.png', tag: m.tag || undefined, renotify: !!m.tag, data: m.url || '/' }),
    m.n && self.navigator.setAppBadge ? self.navigator.setAppBadge(m.n).catch(() => {}) : null,
    pages().then((a) => a.forEach((c) => c.postMessage({ fresh: true }))), // open screens show it too
  ]));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const to = e.notification.data || '/';
  e.waitUntil(pages().then((a) => { const c = a[0]; if (!c) return self.clients.openWindow(to); c.postMessage({ go: to }); return c.focus(); }));
});
