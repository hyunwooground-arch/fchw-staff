// 앱 화면 파일을 기기에 저장해 두어 신호가 약한 운동장에서도 열리게 합니다.
// 데이터(구글 시트 요청)는 여기서 저장하지 않습니다.
const V = 'fchw-v2';
const FILES = ['./', 'index.html', 'config.js', 'css/app.css', 'js/core.js', 'js/home.js', 'js/events.js', 'js/players.js', 'js/money.js', 'js/misc.js', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  // 새 버전을 먼저 받아 보고, 안 되면 저장해 둔 것을 씁니다.
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
