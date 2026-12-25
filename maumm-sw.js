/* maumm-sw.js — maumm.org 앱 공통 알림 도우미 (아이폰 홈 화면 앱은 이게 있어야 알림을 띄울 수 있어요)
   화면 저장(캐시)은 하지 않고, 알림 보여 주기와 알림을 눌렀을 때 앱 열기만 해요. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    const w = ws.find((c) => c.url.startsWith(url)) || ws[0];
    return w ? w.focus() : self.clients.openWindow(url);
  }));
});
// 나중에 서버 알림(Web Push)을 붙이면 여기서 받아요
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: '새 알림', body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || '💬 새 메시지', { body: d.body || '', tag: d.tag, data: { url: d.url } }));
});
