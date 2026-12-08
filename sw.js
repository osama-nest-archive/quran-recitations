const C='quran-v5';
const A=['./','index.html','quran.js','tasmee.js','more.js','meanings.js','meanings.json','mutashabihat.json','style.css','data.json','manifest.webmanifest','icon-192.png','amiri-quran-arabic.woff2','amiri-arabic.woff2','amiri-bold-arabic.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin)return;
e.respondWith(fetch(e.request).then(r=>{const x=r.clone();caches.open(C).then(c=>c.put(e.request,x));return r}).catch(()=>caches.match(e.request)))});
