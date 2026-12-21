// 앱 화면 파일을 기기에 저장해 두어 신호가 약한 운동장에서도 열리게 합니다.
// 데이터(구글 시트 요청)는 여기서 저장하지 않습니다.
const V = 'fchw-v31';
const FILES = ['./', 'index.html', 'config.js', 'css/app.css', 'js/core.js', 'js/home.js', 'js/events.js', 'js/players.js', 'js/money.js', 'js/misc.js', 'js/sched.js', 'js/gm.js', 'js/hwp.js', 'js/player-app.js', 'img/gm-head.png', 'img/gm-mark.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon-180.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k.startsWith('fchw-')).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  // 새 버전을 먼저 받아 보고, 안 되면 저장해 둔 것을 씁니다.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

/* ── 푸시 알림 ── */
importScripts('config.js');
const FB_VER = '10.14.1';
// 알림을 누르면 앱을 열고 해당 화면으로 (서버가 data 에 {screen, id} 를 실어 보냄)
self.addEventListener('notificationclick', e => {
  const n = e.notification, d = (n.data && (n.data.FCM_MSG ? n.data.FCM_MSG.data : n.data)) || {};
  const hash = d.screen === 'event' && d.id ? '#/event/' + d.id : d.screen === 'todo' ? '#/todos' : d.screen === 'tournament' && d.id ? '#/doc/' + d.id : '#/';
  n.close(); e.stopImmediatePropagation();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ fchwOpen: hash }); return c.focus(); }
    return self.clients.openWindow(self.registration.scope + 'index.html' + hash);
  }));
});
if (self.FCHW_FIREBASE) {
  importScripts(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app-compat.js`, `https://www.gstatic.com/firebasejs/${FB_VER}/firebase-messaging-compat.js`);
  firebase.initializeApp(self.FCHW_FIREBASE.config);
  // notification 이 들어 있는 메시지는 Firebase 가 알아서 띄우고, data 만 온 메시지는 여기서 띄웁니다.
  firebase.messaging().onBackgroundMessage(p => {
    if (p.notification) return;
    const d = p.data || {};
    return self.registration.showNotification(d.title || 'FC현우 스태프', { body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', data: d });
  });
}
