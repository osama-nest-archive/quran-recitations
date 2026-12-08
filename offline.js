// طابور تحميل التلاوات للاستخدام أوفلاين — محفوظ في IndexedDB ويكمل من حيث وقف.
const CACHE = 'qa-audio-v1';
const DB = 'qa-offline';
const STORE = 'queue';
const CONC = 3;
export const EVERYAYAH = { 'ahmad-hudhaifi': 'Hudhaify_64kbps' };
export function ayahFolder(slug) {
  if (!slug) return null;
  for (const k in EVERYAYAH) if (slug.indexOf(k) >= 0) return EVERYAYAH[k];
  return null;
}
export function ayahItems(folder, S, surahs) {
  const out = [];
  (surahs || S.map((_, i) => i + 1)).forEach((sid) => {
    const n = S[sid - 1][1];
    for (let a = 1; a <= n; a++) out.push({ url: 'https://everyayah.com/data/' + folder + '/' + String(sid).padStart(3, '0') + String(a).padStart(3, '0') + '.mp3', name: S[sid - 1][0] + ' ' + a });
  });
  return out;
}

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function put(k, v) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function get(k) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(STORE, 'readonly'); const q = t.objectStore(STORE).get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }

export function makeQueue() {
  let q = null, running = false, lock = null;
  const subs = [];
  const emit = () => { const s = state(); subs.forEach((f) => { try { f(s); } catch (e) {} }); };
  function state() {
    if (!q) return { total: 0, done: 0, bytes: 0, eta: 0, label: '', active: false, finished: false, missing: 0 };
    const done = q.items.filter((i) => i.done).length;
    const bytes = Math.round(done * (q.avgBytes || 6.8e6));
    const est = Math.round(q.items.length * (q.avgBytes || 6.8e6));
    const remain = q.items.length - done;
    const rate = q.avg || 4e5;
    return { total: q.items.length, done, bytes, est, eta: Math.round((remain * (q.avgBytes || 6e6)) / rate), label: q.label, active: running, finished: q.items.length > 0 && remain === 0, missing: remain, unit: q.unit || 'سورة' };
  }
  const onChange = (f) => subs.push(f);
  async function has(url) { try { const c = await caches.open(CACHE); return !!(await c.match(url, { ignoreSearch: true })); } catch (e) { return false; } }

  async function one(item) {
    if (item.done) return;
    if (await has(item.url)) { item.done = true; return; }
    const t0 = Date.now();
    try {
      const res = await fetch(item.url, { mode: 'no-cors' });
      const c = await caches.open(CACHE);
      await c.put(new Request(item.url), res.clone());
      item.done = true;
      // الردود opaque مش بتظهر الحجم، فبنقيس أول 3 ملفات من الكاش ونقدّر الباقي
      try {
        const stored = await c.match(item.url, { ignoreSearch: true });
        if (stored) { const b = await stored.blob(); if (b && b.size) { item.bytes = b.size; if (!q.avgBytes) q.avgBytes = b.size; else q.avgBytes = Math.round((q.avgBytes * 0.8) + (b.size * 0.2)); } }
      } catch (e) {}
      if (item.bytes) { const dt = (Date.now() - t0) / 1000; if (dt > 0.3) q.avg = Math.round(item.bytes / dt); }
    } catch (e) { item.tries = (item.tries || 0) + 1; }
  }
  async function persist() { try { await put('current', { label: q.label, avg: q.avg, avgBytes: q.avgBytes, unit: q.unit, items: q.items.map((i) => ({ url: i.url, name: i.name, done: i.done, bytes: i.bytes || 0 })) }); } catch (e) {} }

  async function run() {
    if (running || !q) return;
    running = true; emit();
    try { if ('wakeLock' in navigator) lock = await navigator.wakeLock.request('screen').catch(() => null); } catch (e) {}
    let guard = 0;
    while (q && guard++ < 100000) {
      const batch = q.items.filter((i) => !i.done && (i.tries || 0) < 3).slice(0, CONC);
      if (!batch.length) break;
      if (!navigator.onLine) break;
      await Promise.all(batch.map(one));
      await persist(); emit();
    }
    running = false;
    try { lock && lock.release(); } catch (e) {}
    lock = null; await persist(); emit();
  }

  async function start(label, items, avgItem, unit) {
    const arr = [];
    for (const it of items) arr.push({ url: it.url, name: it.name, done: await has(it.url), bytes: 0 });
    q = { label, items: arr, avg: q ? q.avg : 4e5, avgBytes: avgItem || 6.8e6, unit: unit || 'سورة' };
    await persist(); emit(); run();
  }
  async function restore() {
    try {
      const saved = await get('current');
      if (saved && saved.items && saved.items.length) { q = saved; emit(); }
    } catch (e) {}
  }
  const resume = () => { if (q) run(); };
  const stop = () => { running = false; emit(); };
  const clear = async () => { q = null; try { await put('current', null); } catch (e) {} emit(); };
  return { start, resume, stop, clear, restore, state, onChange, has };
}
export const fmtMB = (b) => (b / 1048576).toFixed(0) + ' ميجا';
export const fmtEta = (s) => {
  if (!s || !isFinite(s) || s <= 0) return '—';
  const m = Math.round(s / 60);
  return m >= 60 ? Math.floor(m / 60) + ' ساعة و' + (m % 60) + ' دقيقة' : m + ' دقيقة';
};
