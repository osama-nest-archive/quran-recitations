const C = 'quran-v14';
const AUDIO = 'qa-audio-v1';
const A = ['./', 'index.html', 'quran.js', 'offline.js', 'tasmee.js', 'more.js', 'meanings.js', 'meanings.json', 'mutashabihat.json', 'style.css', 'data.json', 'manifest.webmanifest', 'install/index.html', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'amiri-quran-arabic.woff2', 'amiri-arabic.woff2', 'amiri-bold-arabic.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(A)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C && k !== AUDIO).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (/\.mp3(\?|$)/i.test(u.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(AUDIO);
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const r = await fetch(req);
        if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()).catch(() => {});
        return r;
      } catch (err) { return new Response('', { status: 504, statusText: 'offline' }); }
    })());
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(req).then((r) => { const x = r.clone(); caches.open(C).then((c) => c.put(req, x)).catch(() => {}); return r; })
    .catch(() => caches.match(req).then((m) => m || (req.mode === 'navigate' ? caches.match('index.html') : undefined))));
});
