// Lưu sẵn cả game vào máy để mở được khi không có mạng. Mỗi bản mới có mã riêng nên máy sẽ tự tải lại.
const V = 'meolong-1b4a59c7e0', F = ["./", "main.js", "run.js", "data.js", "art.js", "audio.js", "fonts/fonts.css", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "fonts/baloo-2-latin-600-normal.woff2", "fonts/baloo-2-vietnamese-600-normal.woff2", "fonts/baloo-2-latin-700-normal.woff2", "fonts/baloo-2-vietnamese-700-normal.woff2", "fonts/baloo-2-latin-800-normal.woff2", "fonts/baloo-2-vietnamese-800-normal.woff2", "fonts/nunito-latin-600-normal.woff2", "fonts/nunito-vietnamese-600-normal.woff2", "fonts/nunito-latin-700-normal.woff2", "fonts/nunito-vietnamese-700-normal.woff2", "fonts/nunito-latin-800-normal.woff2", "fonts/nunito-vietnamese-800-normal.woff2"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('meolong-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
