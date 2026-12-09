// Quran recitations app. initApp(root, D) where D = {S, R, E, T}
import { initTasmee } from './tasmee.js';
import { initMutashabihat, initQuickReview } from './more.js';
import { loadMeanings, openWordSheet, normWord } from './meanings.js';
import { makeQueue, fmtMB, fmtEta, ayahFolder, ayahItems } from './offline.js';
export function initApp(root, D) {
  const S = D.S, R = D.R, E = D.E, T = D.T;
  const pad = (n, w = 3) => String(n).padStart(w, '0');
  const norm = (s) => String(s || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/^ال/, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const nrm2 = (s) => norm(s).replace(/(^| )ال/g, '$1').replace(/\s/g, '');
  const SN = S.map((s) => nrm2(s[0]));
  const RN = R.map((r) => nrm2(r[0]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  root.innerHTML = '';
  root.classList.add('qa-root');
  root.setAttribute('dir', 'rtl');

  // ---------- player ----------
  const player = el('div', 'qa-player');
  const title = el('div', 'qa-ptitle', 'اختر قارئًا أو سورة للبدء');
  const sub = el('div', 'qa-psub', 'القرآن الكريم كاملًا بأصوات القرّاء');
  const audio = document.createElement('audio');
  audio.controls = true; audio.preload = 'none';
  const ctr = el('div', 'qa-ctr');
  const bPrev = el('button', 'qa-btn'); bPrev.innerHTML = '<span class="qa-ico">⏮</span><span>السابق</span>';
  const bNext = el('button', 'qa-btn'); bNext.innerHTML = '<span class="qa-ico">⏭</span><span>التالي</span>';
  const bSpeed = el('button', 'qa-btn', '1×');
  [bPrev, bNext, bSpeed].forEach((b) => (b.type = 'button'));
  ctr.append(bPrev, bNext, bSpeed);
  const perr = el('div', 'qa-err'); perr.hidden = true;
  player.append(title, sub, audio, ctr, perr);
  // --- PWA extras: download-for-offline button, badges, install bar ---
  const IC_INSTALL = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-inline-end:6px"><path d="M12 3v11"/><path d="M7.5 9.5 12 14l4.5-4.5"/><path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13A1.5 1.5 0 0 0 20 19.5V17"/></svg>';
  const bDl = el('button', 'qa-btn', '⬇ تحميل'); bDl.type = 'button'; ctr.append(bDl);
  const badge = el('div', 'qa-badge'); badge.hidden = true;
  const dlInfo = el('div', 'qa-dlinfo');
  const installBar = el('div', 'qa-installbar'); installBar.hidden = true;
  player.append(badge, dlInfo, installBar);
  const st = document.createElement('style');
  st.textContent = '.qa-ctr{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-top:10px}.qa-ctr .qa-btn{height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;text-align:center;padding:4px 1px;font-size:12px;line-height:1.2;min-width:0;box-sizing:border-box;white-space:nowrap;overflow:hidden}.qa-ctr .qa-ico{font-size:14px;line-height:1}.qa-ctr .qa-installbtn svg{margin:0!important;display:block}.qa-resume{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#fff8e1;border:1px solid #e6d9a8;border-radius:10px;padding:8px;margin:6px 0;font-size:13px}.qa-resume span{flex:1;min-width:140px}.qa-badge{font-size:12.5px;color:#d7efde;margin-top:6px;font-weight:600}.qa-badge.qa-off{color:#ffd8d2;font-weight:800}.qa-installbar{margin-top:6px}.qa-dlinfo{font-size:12px;color:#d7efde;margin-top:6px;line-height:1.6}.qa-dlbox{display:block;background:#eef6ef;color:#14271d;border:1px solid #bcd8c1;border-radius:10px;padding:10px;margin-top:6px;font-size:12px}.qa-dlb{display:block;line-height:1.7;margin:0 0 8px;white-space:normal}.qa-bar{display:block;height:10px;background:#d8e6da;border-radius:6px;overflow:hidden;margin:0 0 8px;position:relative}.qa-bar i{display:block;height:100%;background:#0f5132;transition:width .3s}.qa-dlh{display:block;font-size:11px;color:#555;line-height:1.6;margin:0}.qa-dlbox .qa-btn{background:#0f5132;color:#fff;border-color:#0f5132}.qa-offstat{font-size:12px;margin-top:4px;font-weight:700}.qa-offstat.ok{color:#0f5132}.qa-offstat.miss{color:#b3261e}.qa-icard{position:fixed;left:8px;right:8px;bottom:66px;z-index:2147483000;display:flex;align-items:center;gap:8px;background:#f6c445;color:#0b3d26;padding:12px;border-radius:14px;margin:0;box-shadow:0 4px 12px rgba(0,0,0,.18);border:2px solid #0f5132;font-family:inherit}.qa-icard-t{flex:1;font-size:12.5px;line-height:1.5;text-align:right}.qa-icard-btn{background:#0f5132;color:#fff;border:0;border-radius:10px;padding:9px 12px;font-size:14px;font-weight:800;font-family:inherit;white-space:nowrap}.qa-icard-x{background:transparent;color:#5b4a12;border:0;font-size:18px;padding:4px 8px;font-family:inherit}.qa-installbtn{background:#f6c445;color:#0b3d26;font-weight:800}';
  document.head.append(st);

  let queue = null; // {kind:'surah', r, m, list, pos} | {kind:'ayah', folder, name, s, a, continuous}
  const speeds = [1, 1.25, 1.5, 0.75]; let si = 0;
  bSpeed.onclick = () => { si = (si + 1) % speeds.length; audio.playbackRate = speeds[si]; bSpeed.textContent = speeds[si] + '×'; };
  audio.addEventListener('ratechange', () => {});
  audio.addEventListener('error', () => { perr.hidden = false; perr.textContent = 'تعذّر تحميل هذا الملف. تأكد من الإنترنت أو جرّب قارئًا آخر.'; });
  audio.addEventListener('playing', () => { perr.hidden = true; });


  // Hosted mode: the sandbox only allows blob: media, so stream the mp3 through fetch + MediaSource.
  let ctl = null, curObj = null;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function setSrc(url) {
    if (ctl) { ctl.abort(); ctl = null; }
    if (curObj) { URL.revokeObjectURL(curObj); curObj = null; }
    if (!D.hosted) { audio.src = url; return; }
    const MS = window.MediaSource;
    if (!MS || !MS.isTypeSupported('audio/mpeg')) { streamBlob(url); return; }
    const my = (ctl = new AbortController());
    const ms = new MS();
    curObj = URL.createObjectURL(ms);
    audio.src = curObj;
    ms.addEventListener('sourceopen', async () => {
      if (my.signal.aborted) return;
      let sb;
      try { sb = ms.addSourceBuffer('audio/mpeg'); } catch (e) { return; }
      const append = async (chunk) => {
        for (;;) {
          if (my.signal.aborted) return false;
          while (sb.updating) await sleep(20);
          try { sb.appendBuffer(chunk); break; }
          catch (e) {
            if (e.name === 'QuotaExceededError') {
              const cut = audio.currentTime - 20;
              if (cut > 1 && sb.buffered.length) { try { sb.remove(0, cut); } catch (_) {} await sleep(100); } else await sleep(500);
            } else return false;
          }
        }
        while (sb.updating) await sleep(20);
        return true;
      };
      try {
        const res = await fetch(url, { signal: my.signal });
        if (!res.ok) throw new Error('http ' + res.status);
        const rd = res.body.getReader();
        for (;;) {
          const { done, value } = await rd.read();
          if (done) break;
          // do not run far ahead of playback (saves memory on long surahs)
          while (!my.signal.aborted && sb.buffered.length && sb.buffered.end(sb.buffered.length - 1) - audio.currentTime > 180) await sleep(1000);
          if (!(await append(value))) return;
        }
        if (!my.signal.aborted && ms.readyState === 'open') { while (sb.updating) await sleep(20); ms.endOfStream(); }
      } catch (e) {
        if (!my.signal.aborted) { perr.hidden = false; perr.textContent = 'تعذّر تحميل هذا الملف. تأكد من الإنترنت أو جرّب قارئًا آخر.'; }
      }
    }, { once: true });
  }
  async function streamBlob(url) {
    const my = (ctl = new AbortController());
    try {
      const res = await fetch(url, { signal: my.signal });
      const b = await res.blob();
      if (my.signal.aborted) return;
      curObj = URL.createObjectURL(b); audio.src = curObj; audio.playbackRate = speeds[si]; audio.play().catch(() => {});
    } catch (e) { if (!my.signal.aborted) { perr.hidden = false; perr.textContent = 'تعذّر تحميل هذا الملف.'; } }
  }

  function surahUrl(q) { const m = R[q.r][1][q.m]; return m[1] + pad(q.list[q.pos]) + '.mp3'; }
  function ayahUrl(q) { return 'https://everyayah.com/data/' + q.folder + '/' + pad(q.s) + pad(q.a) + '.mp3'; }
  function setMedia(t, s) {
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: t, artist: s, album: 'القرآن الكريم' });
        navigator.mediaSession.setActionHandler('nexttrack', () => step(1));
        navigator.mediaSession.setActionHandler('previoustrack', () => step(-1));
      } catch (e) {}
    }
  }
  function load(autoplay = true) {
    if (!queue) return;
    perr.hidden = true;
    if (queue.kind === 'surah') {
      const sid = queue.list[queue.pos];
      title.textContent = 'سورة ' + S[sid - 1][0];
      sub.textContent = R[queue.r][0] + ' · ' + R[queue.r][1][queue.m][0];
      setSrc(surahUrl(queue));
      setMedia(title.textContent, R[queue.r][0]);
    } else {
      title.textContent = 'سورة ' + S[queue.s - 1][0] + ' · آية ' + queue.a;
      sub.textContent = queue.name;
      if (queue.plan) updRemain();
      setSrc(ayahUrl(queue));
      setMedia(title.textContent, queue.name);
      if (!queue.plan) highlightAyah();
    }
    audio.playbackRate = speeds[si];
    if (queue.startAt) {
      const at = queue.startAt; queue.startAt = 0;
      const seek = () => { try { audio.currentTime = at; } catch (e) {} };
      if (audio.readyState >= 1) seek(); else audio.addEventListener('loadedmetadata', seek, { once: true });
    }
    if (autoplay) audio.play().catch(() => {});
    refreshDl();
  }
  function planDone() {
    title.textContent = 'انتهت التلاوة ✔';
    sub.textContent = 'وقفت عند نقطة التوقف اللي اخترتها';
    queue.finished = true;
    if (queue.onDone) { try { queue.onDone(); } catch (e) {} }
  }
  function updSplan() {
    if (!queue || !queue.splan || queue.finished) return;
    const last = queue.list.length - 1; let rem;
    if (queue.pos === last && queue.stopAt != null) rem = queue.stopAt - audio.currentTime;
    else { rem = queue.durs[queue.pos] - audio.currentTime; for (let i = queue.pos + 1; i <= last; i++) rem += (i === last && queue.stopAt != null) ? queue.stopAt : queue.durs[i]; }
    sub.textContent = R[queue.r][0] + ' · المتبقي ' + fmt(Math.max(0, rem) / speeds[si]);
  }
  audio.addEventListener('timeupdate', () => {
    if (queue && queue.splan && !queue.finished) {
      if (queue.pos === queue.list.length - 1 && queue.stopAt != null && audio.currentTime >= queue.stopAt) { audio.pause(); planDone(); return; }
      updSplan();
    }
  });
  function updRemain() {
    if (!queue || !queue.plan || queue.finished) return;
    const rem = Math.max(0, queue.remain[queue.idx0 + (planIndex())] - (audio.currentTime || 0) * speeds[si]);
    sub.textContent = queue.name + ' · المتبقي ' + fmt(rem / speeds[si]);
  }
  function planIndex() {
    let n = 0; for (let i = 0; i < queue.pi; i++) n += queue.plan[i][2] - queue.plan[i][1] + 1;
    return n + (queue.a - queue.plan[queue.pi][1]);
  }
  audio.addEventListener('timeupdate', updRemain);
  function step(d) {
    if (!queue) return;
    if (queue.kind === 'surah') {
      const p = queue.pos + d;
      if (p < 0 || p >= queue.list.length) return;
      queue.pos = p; load(); markRows();
    } else if (queue.plan) {
      const pl = queue.plan; let pi = queue.pi, a = queue.a + d;
      if (a > pl[pi][2]) { if (pi + 1 >= pl.length) { planDone(); return; } pi++; a = pl[pi][1]; }
      else if (a < pl[pi][1]) { if (pi === 0) return; pi--; a = pl[pi][2]; }
      queue.pi = pi; queue.s = pl[pi][0]; queue.a = a; load();
    } else {
      let { s, a } = queue; a += d;
      if (a < 1) { if (s === 1) return; s--; a = S[s - 1][1]; }
      else if (a > S[s - 1][1]) { if (s === 114) return; s++; a = 1; }
      queue.s = s; queue.a = a; load();
      if (ayahState.s !== s) showSurahText(s);
    }
  }
  bPrev.onclick = () => step(-1);
  bNext.onclick = () => step(1);
  audio.addEventListener('ended', () => {
    if (!queue) return;
    if (queue.kind === 'surah') { if (queue.splan && queue.pos === queue.list.length - 1) planDone(); else step(1); }
    else if (queue.continuous || queue.plan) step(1);
  });
  // ---------- resume position ----------
  const DL = 'qa-audio-v1', RK = 'qa-resume';
  let lastSave = 0;
  function curUrl() { if (!queue) return ''; return queue.kind === 'surah' ? surahUrl(queue) : ayahUrl(queue); }
  function savePos(force) {
    if (!queue || queue.finished) return;
    const now = Date.now(); if (!force && now - lastSave < 1000) return; lastSave = now;
    const o = { kind: queue.kind, t: audio.currentTime || 0, at: now };
    if (queue.kind === 'surah') { o.r = queue.r; o.m = queue.m; o.list = queue.list; o.pos = queue.pos; }
    else { o.folder = queue.folder; o.name = queue.name; o.s = queue.s; o.a = queue.a; }
    try { localStorage.setItem(RK, JSON.stringify(o)); } catch (e) {}
  }
  audio.addEventListener('timeupdate', () => savePos(false));
  audio.addEventListener('pause', () => savePos(true));
  window.addEventListener('pagehide', () => savePos(true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') savePos(true); });

  const resumeBar = el('div', 'qa-resume'); resumeBar.hidden = true;
  player.insertBefore(resumeBar, perr);
  function offerResume() {
    let o = null; try { o = JSON.parse(localStorage.getItem(RK) || 'null'); } catch (e) {}
    if (!o || !o.kind) return;
    let label = '';
    if (o.kind === 'surah' && Array.isArray(o.list) && o.list[o.pos] && R[o.r]) label = 'سورة ' + S[o.list[o.pos] - 1][0] + ' — ' + R[o.r][0];
    else if (o.kind === 'ayah' && o.s) label = 'سورة ' + S[o.s - 1][0] + ' · آية ' + o.a + (o.name ? ' — ' + o.name : '');
    else return;
    resumeBar.innerHTML = '<span>آخر موضع وقفت عنده: ' + esc(label) + ' · ' + fmt(o.t || 0) + '</span>';
    const bGo = el('button', 'qa-btn', '▶ كمّل من هنا'); bGo.type = 'button';
    const bX = el('button', 'qa-btn', 'مسح'); bX.type = 'button';
    bGo.onclick = () => {
      if (o.kind === 'surah') queue = { kind: 'surah', r: o.r, m: o.m, list: o.list, pos: o.pos, startAt: o.t || 0 };
      else queue = { kind: 'ayah', folder: o.folder, name: o.name, s: o.s, a: o.a, startAt: o.t || 0 };
      resumeBar.hidden = true; load();
      if (typeof markRows === 'function') { try { markRows(); } catch (e) {} }
    };
    bX.onclick = () => { try { localStorage.removeItem(RK); } catch (e) {} resumeBar.hidden = true; };
    resumeBar.append(bGo, bX);
    resumeBar.hidden = false;
  }

  // ---------- download for offline ----------
  async function isCached(url) { try { const c = await caches.open(DL); return !!(await c.match(url)); } catch (e) { return false; } }
  async function dlCount() { try { const c = await caches.open(DL); return (await c.keys()).length; } catch (e) { return 0; } }
  async function refreshDl() {
    const url = curUrl();
    if (!url) { bDl.textContent = '⬇ تحميل'; bDl.disabled = true; }
    else { bDl.disabled = false; bDl.textContent = (await isCached(url)) ? '✔ محمّلة' : '⬇ تحميل'; }
    const n = await dlCount();
    dlInfo.textContent = n ? ('محفوظ على جهازك: ' + n + ' ملف صوت — يشتغل من غير نت') : 'مفيش صوت محفوظ — التطبيق بينزّل القرآن كله أوفلاين أول ما تفتحه على واي فاي';
  }
  // ---------- offline queue: كل سور القارئ ----------
  const dlBox = el('div', 'qa-dlbox'); dlBox.hidden = true; player.append(dlBox);
  const offStat = el('div', 'qa-offstat'); player.append(offStat);
  const bLater = el('button', 'qa-btn qa-dlstart', '⬇ ابدأ تحميل القرآن أوفلاين'); bLater.type = 'button'; bLater.hidden = true; player.append(bLater);
  const Q = makeQueue();
  Q.onChange((st) => {
    if (!st.total) { dlBox.hidden = true; return; }
    bLater.hidden = true;
    dlBox.hidden = false;
    dlInfo.hidden = !!(st.active && !st.finished);
    const pct = Math.round((100 * st.done) / st.total);
    dlBox.innerHTML = '<div class="qa-dlb">' + (st.finished ? '✔ «' + esc(st.label) + '» اتنزّل بالكامل — بيشتغل أوفلاين' : 'بننزّل «' + esc(st.label) + '»: ' + st.done + ' من ' + st.total + ' ' + st.unit + ' (' + pct + '%)') + '</div>'
      + '<div class="qa-bar"><i style="width:' + pct + '%"></i></div>'
      + '<div class="qa-dlh">حوالي ' + fmtMB(st.bytes) + ' محمّلة من ' + fmtMB(st.est) + (st.finished ? '' : ' · فاضل تقريبًا ' + fmtEta(st.eta)) + '</div>';
    if (st.active && !st.finished) { offStat.hidden = true; return; }
    offStat.hidden = false;
    offStat.className = 'qa-offstat ' + (st.missing ? 'miss' : 'ok');
    offStat.textContent = st.missing ? ('أوفلاين: ناقص ' + st.missing + ' ' + st.unit + ' من «' + st.label + '»') : ('أوفلاين كامل ✓ — «' + st.label + '» محفوظ بالكامل');
  });
  function ayahFolderFor(ri, mi) { const m = R[ri] && R[ri][1][mi || 0]; return m ? ayahFolder(m[1]) : null; }
  function reciterItems(ri, mi) {
    const m = R[ri][1][mi || 0];
    const af = ayahFolderFor(ri, mi);
    if (af) return ayahItems(af, S, m[2] && m[2].length ? m[2] : null);
    const list = m[2] || S.map((_, i) => i + 1);
    return list.map((sid) => ({ url: m[1] + pad(sid) + '.mp3', name: S[sid - 1][0] }));
  }
  function startAll(ri, mi) {
    if (!R[ri]) return;
    const m = R[ri][1][mi || 0];
    const isAyah = !!ayahFolderFor(ri, mi);
    Q.start(R[ri][0], reciterItems(ri, mi), isAyah ? 28 * 1024 : 6.8e6, isAyah ? 'آية' : 'سورة');
    try { localStorage.setItem('qa-offline-started', '1'); } catch (e) {}
  }
  bLater.onclick = () => {
    bLater.hidden = true;
    let o = null; try { o = JSON.parse(localStorage.getItem('qa-resume') || 'null'); } catch (e) {}
    const ri = o && typeof o.r === 'number' ? o.r : 0, mi = o && typeof o.m === 'number' ? o.m : 0;
    startAll(ri, mi);
  };
  async function offStatus() {
    const st0 = Q.state();
    if (st0 && st0.total) { offStat.className = 'qa-offstat ' + (st0.missing ? 'miss' : 'ok'); offStat.textContent = st0.missing ? ('أوفلاين: ناقص ' + st0.missing + ' ' + st0.unit + ' من «' + st0.label + '»') : ('أوفلاين كامل ✓ — «' + st0.label + '» محفوظ بالكامل'); return; }
    const ri = (queue && queue.kind === 'surah') ? queue.r : 0;
    const mi = (queue && queue.kind === 'surah') ? queue.m : 0;
    if (!R[ri]) return;
    const items = reciterItems(ri, mi);
    let have = 0;
    const c = await caches.open('qa-audio-v1').catch(() => null);
    if (c) for (const it of items) { if (await c.match(it.url, { ignoreSearch: true })) have++; }
    const miss = items.length - have;
    offStat.className = 'qa-offstat ' + (miss ? 'miss' : 'ok');
    offStat.textContent = miss ? ('أوفلاين: ناقص ' + miss + ' سورة من «' + R[ri][0] + '»') : ('أوفلاين كامل ✓ — كل سور «' + R[ri][0] + '» محفوظة');
  }
  (async function autoStart() {
    await Q.restore();
    const rq = Q.state();
    if (rq && rq.total && rq.missing > 0) { offStatus(); Q.resume(); return; }
    if (rq && rq.total) { offStatus(); return; }
    let done = null; try { done = localStorage.getItem('qa-offline-started'); } catch (e) {}
    if (done) { offStatus(); return; }
    const cn = navigator.connection || {};
    if (cn.saveData) return;
    let o = null; try { o = JSON.parse(localStorage.getItem('qa-resume') || 'null'); } catch (e) {}
    const ri = o && typeof o.r === 'number' ? o.r : 0, mi = o && typeof o.m === 'number' ? o.m : 0;
    const estItems = R[ri] ? reciterItems(ri, mi) : S;
    const estPer = ayahFolderFor(ri, mi) ? 28 * 1024 : 6.8e6;
    const est = Math.round((estItems.length * estPer) / 1048576) + ' ميجا تقريبًا';
    if (String(cn.type || '') !== 'wifi') { // نسأل إلا لو واي فاي متأكد — على iOS الـAPI مش موجود فمينفعش ننزّل 300 ميجا من غير سؤال
      dlBox.hidden = false;
      dlBox.innerHTML = '<div class="qa-dlb">تنزيل «' + esc(R[ri] ? R[ri][0] : '') + '» للاستخدام أوفلاين — حوالي ' + est + '؟ (لو مش على واي فاي هيتحمّل من بياناتك)</div>';
      const bYes = el('button', 'qa-btn', 'نزّل دلوقتي'); bYes.type = 'button';
      const bNo = el('button', 'qa-btn', 'لاحقًا على واي فاي'); bNo.type = 'button';
      bYes.onclick = () => { dlBox.innerHTML = ''; startAll(ri, mi); };
      bNo.onclick = () => { dlBox.hidden = true; bLater.hidden = false; };
      dlBox.append(bYes, bNo);
      return;
    }
    setTimeout(() => startAll(ri, mi), 1200);
  })();

  bDl.onclick = async () => {
    const url = curUrl(); if (!url) return;
    bDl.disabled = true; bDl.textContent = 'جاري التحميل…';
    try { const res = await fetch(url, { mode: 'no-cors' }); const c = await caches.open(DL); await c.put(new Request(url), res.clone()); }
    catch (e) { bDl.textContent = 'فشل التحميل — جرّب تاني'; bDl.disabled = false; return; }
    await refreshDl();
  };
  audio.addEventListener('playing', () => { savePos(true); refreshDl(); });

  // ---------- online / offline badge ----------
  function net() {
    const on = navigator.onLine;
    badge.hidden = false;
    badge.textContent = on ? '✓ متصل — كل التلاوات متاحة' : 'أوفلاين — الصوت المحمّل بس هو اللي شغال';
    badge.classList.toggle('qa-off', !on);
  }
  window.addEventListener('online', net); window.addEventListener('offline', net);

  // ---------- install prompt (شريط رفيع، مرة في اليوم، ويقفل مع أي تفاعل) ----------
  let deferred = null;
  const isStandalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
  const INST_KEY = 'qa-install-dismissed';
  const DAY = 86400000;
  const instSeen = () => { try { const v = +localStorage.getItem(INST_KEY) || 0; return v > 0 && (Date.now() - v) < DAY; } catch (e) { return false; } };
  const instMark = () => { try { localStorage.setItem(INST_KEY, String(Date.now())); } catch (e) {} };
  const hideCard = () => { const c = document.getElementById('qa-install-card'); if (c) c.remove(); };
  function showInstallCard(mode) {
    if (document.getElementById('qa-install-card')) return;
    if (instSeen() || isStandalone()) return;
    const ios = mode === 'ios';
    const card = el('div', 'qa-icard'); card.id = 'qa-install-card';
    card.innerHTML = '<span class="qa-icard-t">' + (ios ? 'ثبّت التطبيق: زر المشاركة ⤴ ← «إضافة إلى الشاشة الرئيسية»' : 'ثبّت التطبيق على شاشة تليفونك') + '</span>';
    const big = el('button', 'qa-icard-btn', ios ? 'تمام' : 'تثبيت'); big.type = 'button';
    if (!ios) big.innerHTML = IC_INSTALL + 'تثبيت';
    const later = el('button', 'qa-icard-x', '✕'); later.type = 'button';
    big.onclick = async () => {
      instMark();
      if (ios) { hideCard(); cleanup(); return; }
      if (deferred) { try { deferred.prompt(); await deferred.userChoice; } catch (e) {} deferred = null; }
      hideCard(); cleanup();
    };
    later.onclick = () => { instMark(); hideCard(); cleanup(); };
    card.append(big, later);
    document.body.append(card);
    const kill = (ev) => { if (ev && ev.target && card.contains(ev.target)) return; instMark(); hideCard(); cleanup(); };
    const y0 = window.scrollY || 0;
    const onScroll = () => { if (Math.abs((window.scrollY || 0) - y0) > 24) kill(); };
    function cleanup() {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('click', kill, true);
      document.removeEventListener('touchstart', kill, true);
      try { audio.removeEventListener('playing', kill); } catch (e) {}
    }
    setTimeout(() => {
      window.addEventListener('scroll', onScroll, { passive: true });
      document.addEventListener('click', kill, true);
      document.addEventListener('touchstart', kill, true);
      try { audio.addEventListener('playing', kill); } catch (e) {}
    }, 1000);
    setTimeout(() => { if (document.getElementById('qa-install-card')) { instMark(); hideCard(); cleanup(); } }, 15000);
  }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; showInstallCard('chrome'); });
  window.addEventListener('appinstalled', () => { instMark(); hideCard(); });
  {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
    if (ios && !isStandalone()) setTimeout(() => showInstallCard('ios'), 900);
    else setTimeout(() => { if (deferred) showInstallCard('chrome'); }, 900);
  }
  const bInst = el('button', 'qa-btn qa-installbtn', 'تثبيت'); bInst.type = 'button';
  bInst.innerHTML = IC_INSTALL + '<span>تثبيت</span>';
  bInst.onclick = () => { if (deferred) { deferred.prompt(); deferred = null; } else showInstallCard(/iphone|ipad/i.test(navigator.userAgent) ? 'ios' : 'chrome'); };
  ctr.insertBefore(bInst, ctr.firstChild);
  if (installBar && installBar.parentNode) installBar.remove();

  // ---------- navigation: 4 sections, each with simple sub-tabs ----------
  const ICON = {
    l: '<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z"/>',
    m: '<path d="M12 6c-2-1.5-5-2-8-1.500v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500v-13C17 4 14 4.500 12 6zM12 6v13"/>',
    p: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    x: '<circle cx="12" cy="12" r="8"/><path d="M8.500 12.500l2.500 2.500 4.500-5"/>',
  };
  const groups = [
    ['l', 'استمع', [['r', 'القرّاء'], ['s', 'السور'], ['a', 'آية بآية']]],
    ['m', 'اقرأ', [['m', 'المصحف']]],
    ['p', 'خطتي', [['t', 'حسب وقتك'], ['k', 'ختمتي']]],
    ['x', 'اختبر', [['q', 'اختبار'], ['v', 'تسميع'], ['h', 'متشابهات'], ['z', 'مراجعة سريعة']]],
  ];
  const panels = {};
  const tabs = el('div', 'qa-tabs');
  const nav = el('nav', 'qa-nav');
  const lastSub = {}; let curGroup = 'l';
  groups.forEach(([g, label, subs]) => {
    subs.forEach(([k]) => { panels[k] = el('div', 'qa-panel'); });
    const b = el('button', 'qa-navb', '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICON[g] + '</svg><span>' + label + '</span>');
    b.type = 'button'; b.dataset.g = g; b.onclick = () => showTab(lastSub[g] || subs[0][0]); nav.append(b);
  });
  function showTab(k) {
    const grp = groups.find((x) => x[2].some((y) => y[0] === k)) || groups[0];
    curGroup = grp[0]; lastSub[curGroup] = k;
    [...nav.children].forEach((b) => b.classList.toggle('on', b.dataset.g === curGroup));
    tabs.innerHTML = '';
    if (grp[2].length > 1) grp[2].forEach(([kk, n]) => { const b = el('button', 'qa-tab' + (kk === k ? ' on' : ''), n); b.type = 'button'; b.onclick = () => showTab(kk); tabs.append(b); });
    tabs.hidden = grp[2].length < 2;
    Object.entries(panels).forEach(([kk, p]) => (p.hidden = kk !== k));
    player.hidden = curGroup === 'x';
    try { localStorage.setItem('qa-tab', k); } catch (e) {}
    window.scrollTo({ top: 0 });
  }
  root.append(player, tabs, panels.t, panels.k, panels.m, panels.q, panels.v, panels.h, panels.z, panels.r, panels.s, panels.a, nav);

  const searchBox = (ph) => { const i = el('input', 'qa-input'); i.type = 'search'; i.placeholder = ph; i.setAttribute('enterkeyhint', 'search'); i.autocomplete = 'off'; return i; };
  const marks = [];
  function markRows() {
    marks.forEach((f) => f());
  }

  const fmt = (sec) => { sec = Math.round(sec); const m = Math.floor(sec / 60), x = sec % 60; return m + ':' + String(x).padStart(2, '0'); };

  // ---------- time tab ----------
  (function () {
    const p = panels.t;
    const RUB = D.RUB || [];
    const rubAt = {}; RUB.forEach(([s, a]) => { (rubAt[s] = rubAt[s] || []).push(a); });
    const TIMING = 'https://www.mp3quran.net/api/v3/ayat_timing';
    const tcache = {};
    async function timing(read, s) {
      const k = read + '/' + s;
      if (tcache[k]) return tcache[k];
      const res = await fetch(TIMING + '?surah=' + s + '&read=' + read);
      if (!res.ok) throw new Error('timing ' + res.status);
      const j = await res.json();
      const arr = []; j.forEach((x) => { if (x.ayah >= 1) arr[x.ayah] = x.end_time / 1000; });
      return (tcache[k] = arr); // arr[ayah] = end second
    }
    p.append(el('div', 'qa-hint', 'قل كم دقيقة معاك، واختر نقطة التوقف. التلاوة <b>مش هتتقطع</b> وقت وصولك: هتكمّل لحد أقرب آية أو ربع أو نهاية سورة.'));
    const inp = searchBox('عدد الدقائق، مثال: 12'); inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = 1; inp.max = 600;
    const untilLbl = el('div', 'qa-lbl', 'أو قل: معايا لحد الساعة كام (مثلًا لحد الأذان أو ميعاد خروجك)');
    const until = el('input', 'qa-input'); until.type = 'time';
    until.oninput = () => { if (until.value) inp.value = ''; };
    inp.oninput = () => { if (inp.value) until.value = ''; };
    const chips = el('div', 'qa-chips');
    [5, 10, 15, 20, 30, 45, 60].forEach((m) => { const b = el('button', 'qa-chip', m + ' د'); b.type = 'button'; b.onclick = () => { inp.value = m; go(); }; chips.append(b); });
    // reciter
    const rq = searchBox('ابحث عن القارئ…');
    const rsel = el('select', 'qa-input');
    const msel = el('select', 'qa-input');
    function fillR() {
      const q = nrm2(rq.value); const keep = rsel.value; rsel.innerHTML = '';
      R.forEach((r, i) => { if (q && !RN[i].includes(q)) return; const o = el('option', '', esc(r[0])); o.value = i; rsel.append(o); });
      if ([...rsel.options].some((o) => o.value === keep)) rsel.value = keep;
      fillM();
    }
    function fillM() {
      msel.innerHTML = '';
      if (rsel.value === '') return;
      R[+rsel.value][1].forEach((m, k) => { const o = el('option', '', esc(m[0])); o.value = k; msel.append(o); });
      msel.hidden = R[+rsel.value][1].length < 2;
      updStops();
    }
    rq.oninput = fillR; rsel.onchange = fillM; msel.onchange = updStops;
    // stop type
    let stop = 'surah';
    const stopBox = el('div', 'qa-chips');
    const stopNote = el('div', 'qa-hint');
    const stopBtns = {};
    [['ayah', 'آخر آية'], ['rub', 'ربع (ربع الحزب)'], ['surah', 'نهاية السورة']].forEach(([k, n]) => {
      const b = el('button', 'qa-chip', n); b.type = 'button';
      b.onclick = () => { if (b.disabled) return; stop = k; paintStops(); };
      stopBtns[k] = b; stopBox.append(b);
    });
    function curMoshaf() { return R[+rsel.value][1][+msel.value || 0]; }
    function hasTiming() { return !!curMoshaf()[3]; }
    function paintStops() {
      const ok = hasTiming();
      stopBtns.ayah.disabled = stopBtns.rub.disabled = !ok;
      if (!ok && stop !== 'surah') stop = 'surah';
      Object.entries(stopBtns).forEach(([k, b]) => b.classList.toggle('on', k === stop));
      stopNote.textContent = ok ? '' : 'هذا القارئ مالوش توقيت للآيات عندنا، فالتوقف عنده على نهاية السورة بس.';
      stopNote.hidden = ok;
    }
    function updStops() { paintStops(); }
    // start
    const ssel = el('select', 'qa-input');
    ssel.append(Object.assign(el('option', '', 'ابدأ من: اقترح لي'), { value: '0' }));
    S.forEach((x, i) => { const o = el('option', '', 'ابدأ من سورة ' + esc(x[0])); o.value = i + 1; ssel.append(o); });
    const goB = el('button', 'qa-main', 'اختر لي تلاوة'); goB.type = 'button';
    const out = el('div', 'qa-plans');
    p.append(inp, chips, untilLbl, until, el('div', 'qa-lbl', 'القارئ'), rq, rsel, msel, el('div', 'qa-lbl', 'أقف عند'), stopBox, stopNote, ssel, goB, out);
    fillR();
    // default: Alafasy hafs if present
    const di = R.findIndex((r) => r[0] === 'مشاري العفاسي');
    if (di >= 0) { rsel.value = di; fillM(); }
    paintStops();

    function seqFrom(m, startSurah) {
      const list = m[2] || S.map((_, i) => i + 1);
      const i0 = list.indexOf(startSurah); if (i0 < 0) return null;
      return { list: list.slice(i0), durs: m[4].slice(i0) };
    }
    async function stopsIn(m, seq, idx, cum, mode) {
      // stops inside seq surah idx (cum = start time of that surah). returns [{t, ayah|null(full)}]
      const s = seq.list[idx], dur = seq.durs[idx];
      const res = [];
      const nextIsRubStart = idx + 1 < seq.list.length && (rubAt[seq.list[idx + 1]] || []).includes(1);
      if (mode === 'surah') { res.push({ t: cum + dur, ayah: null, s }); return res; }
      const tm = await timing(m[3], s);
      const n = S[s - 1][1];
      if (mode === 'ayah') {
        for (let a = 1; a <= n; a++) if (tm[a] != null) res.push({ t: cum + (a === n ? Math.max(tm[a], dur) : tm[a]), ayah: a === n ? null : a, endSec: tm[a], s });
      } else {
        (rubAt[s] || []).forEach((a2) => { if (a2 > 1 && tm[a2 - 1] != null) res.push({ t: cum + tm[a2 - 1], ayah: a2 - 1, endSec: tm[a2 - 1], s }); });
        if (nextIsRubStart) res.push({ t: cum + dur, ayah: null, s });
      }
      return res;
    }
    async function planFor(m, startSurah, T, mode) {
      const seq = seqFrom(m, startSurah); if (!seq) return null;
      const cumS = []; let c = 0; seq.durs.forEach((d) => { cumS.push(c); c += d; });
      let ci = seq.durs.findIndex((d, i) => cumS[i] + d >= T);
      if (ci < 0) ci = seq.durs.length - 1; // sequence ends before T: take everything
      let after = null, before = null;
      // after: first stop >= T
      for (let i = ci; i < seq.list.length && !after; i++) { const st = await stopsIn(m, seq, i, cumS[i], mode); after = st.find((x) => x.t >= T) ? { ...st.find((x) => x.t >= T), i } : null; if (i - ci > 3) break; }
      for (let i = ci; i >= 0 && !before; i--) { const st = await stopsIn(m, seq, i, cumS[i], mode); const f = st.filter((x) => x.t <= T); if (f.length) before = { ...f[f.length - 1], i }; if (ci - i > 3) break; }
      const mk = (x) => x && ({ seq, i: x.i, stopAt: x.ayah == null ? null : x.endSec + 0.12, last: x, t: x.t, startSurah });
      return { after: mk(after), before: mk(before) };
    }
    function describe(pl) {
      const x = pl.last, seq = pl.seq;
      const s0 = S[seq.list[0] - 1][0];
      const endName = S[x.s - 1][0];
      const upto = x.ayah == null ? 'نهاية سورة ' + endName : 'سورة ' + endName + ' عند الآية ' + x.ayah;
      return 'من أول سورة ' + s0 + ' إلى ' + upto;
    }
    function start(ri, mi, pl) {
      const seq = pl.seq; const list = seq.list.slice(0, pl.i + 1); const durs = seq.durs.slice(0, pl.i + 1);
      const lastFull = pl.stopAt == null;
      queue = { kind: 'surah', r: ri, m: mi, list, pos: 0, splan: true, durs, stopAt: pl.stopAt, lastFull };
      load(); markRows();
    }
    let running = 0;
    async function go() {
      let m0 = parseFloat(inp.value);
      let untilTxt = '';
      if (!(m0 > 0) && until.value) {
        const [hh, mm] = until.value.split(':').map(Number); const now = new Date(); const tg = new Date(now); tg.setHours(hh, mm, 0, 0);
        if (tg <= now) tg.setDate(tg.getDate() + 1);
        m0 = Math.max(1, Math.round((tg - now) / 60000)); untilTxt = ' (لحد ' + until.value + ')';
      }
      out.innerHTML = '';
      if (!(m0 > 0)) { out.append(el('div', 'qa-err', 'اكتب عدد الدقائق أو اختر رقمًا من الأزرار أو حدد الساعة.')); return; }
      if (rsel.value === '') { out.append(el('div', 'qa-err', 'اختر قارئًا.')); return; }
      const ri = +rsel.value, mi = +msel.value || 0, m = R[ri][1][mi];
      const T = m0 * 60 / speeds[si];
      const mode = stop;
      const my = ++running;
      out.append(el('div', 'qa-count', 'جاري الحساب…'));
      try {
        const list = m[2] || S.map((_, i) => i + 1);
        let starts;
        if (+ssel.value) starts = [+ssel.value];
        else {
          // rank starts by how close the sequence ends to T at a surah boundary
          const cand = [];
          list.forEach((s, i0) => {
            let c = 0, j = i0; while (j < list.length && c < T) { c += m[4][j]; j++; }
            if (c >= T * 0.85 || j >= list.length) cand.push([Math.abs(c - T), s]);
          });
          cand.sort((a, b) => a[0] - b[0]);
          starts = cand.slice(0, 3).map((x) => x[1]);
        }
        const plans = [];
        for (const st of starts) {
          const r = await planFor(m, st, T, mode); if (!r) continue;
          if (r.after) plans.push({ kind: 'تكمّل بعد وصولك', pl: r.after, diff: r.after.t - T });
          if (r.before) plans.push({ kind: 'تخلص قبل وصولك', pl: r.before, diff: r.before.t - T });
        }
        if (my !== running) return;
        out.innerHTML = '';
        if (!plans.length) { out.append(el('div', 'qa-err', 'مقدرتش أحسب خطة لهذا القارئ. جرّب قارئًا آخر أو نهاية السورة.')); return; }
        plans.sort((a, b) => Math.abs(a.diff) - Math.abs(b.diff));
        const sp = speeds[si] !== 1 ? ' · بسرعة ' + speeds[si] + '×' : '';
        out.append(el('div', 'qa-count', 'وقتك ' + m0 + ' دقيقة' + untilTxt + ' · ' + esc(R[ri][0]) + sp));
        plans.slice(0, 4).forEach((x) => {
          const d = Math.abs(x.diff) * speeds[si];
          const card = el('div', 'qa-plan');
          const when = x.diff >= 0 ? 'تكمّل ' + fmt(d) + ' بعد وصولك' : 'تخلص قبل وصولك بـ ' + fmt(d);
          card.innerHTML = '<div class="qa-pk">' + x.kind + '</div><div class="qa-pl">' + esc(describe(x.pl)) + '</div><div class="qa-pt">المدة ' + fmt(x.pl.t * speeds[si]) + ' · ' + when + '</div>';
          const b = el('button', 'qa-main', '▶ ابدأ'); b.type = 'button'; b.onclick = () => start(ri, mi, x.pl);
          card.append(b); out.append(card);
        });
        out.append(el('div', 'qa-hint', 'المدة تقديرية وممكن تختلف ثواني قليلة.'));
      } catch (e) {
        if (my !== running) return;
        out.innerHTML = '';
        out.append(el('div', 'qa-err', 'تعذّر تحميل توقيت الآيات. تأكد من الإنترنت أو اختر "نهاية السورة".'));
      }
    }
    goB.onclick = go;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  })();

  // ---------- khatma by minutes tab ----------
  const TIMINGURL = 'https://www.mp3quran.net/api/v3/ayat_timing';
  const tcache2 = {};
  async function timingOf(read, sid) {
    const k = read + '/' + sid;
    if (tcache2[k]) return tcache2[k];
    const res = await fetch(TIMINGURL + '?surah=' + sid + '&read=' + read);
    if (!res.ok) throw new Error('timing ' + res.status);
    const j = await res.json(); const arr = [];
    j.forEach((x) => { if (x.ayah >= 1) arr[x.ayah] = x.end_time / 1000; });
    return (tcache2[k] = arr);
  }
  const store = {
    get(k, d) { try { const v = localStorage.getItem('tilawat.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('tilawat.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  (function () {
    const p = panels.k;
    const RUB = D.RUB || [];
    const rubAt = {}; RUB.forEach(([s, a]) => { (rubAt[s] = rubAt[s] || []).push(a); });
    const full = [];
    R.forEach((r, i) => r[1].forEach((m, k) => { if (m[3] && m[4] && (!m[2] || m[2].length === 114)) full.push([i, k]); }));
    p.append(el('div', 'qa-hint', 'ختمة بالاستماع على <b>قد وقتك كل يوم</b>: قل كم دقيقة تقدر تسمع يوميًا، والتطبيق يقسّم لك المصحف على أيام، وكل يوم <b>ينتهي عند نهاية ربع أو سورة</b> بدل ما يقطع في نص الكلام، ويكمّل بكرة من نفس المكان.'));
    const body = el('div', 'qa-kbody'); p.append(body);
    let st = store.get('khatma', null);
    let busy = 0;
    const fm = (sec) => { const mm = Math.round(sec / 60); return mm + ' دقيقة'; };
    function totalSec(m) { return m[4].reduce((a, b) => a + b, 0); }
    function doneFrac() {
      if (!st) return 0;
      const m = R[st.r][1][st.m]; const list = m[2] || S.map((_, i) => i + 1);
      let c = 0; for (let i = 0; i < list.length; i++) { if (list[i] < st.s) c += m[4][i]; else break; }
      return c / totalSec(m);
    }
    function drawSetup() {
      body.innerHTML = '';
      const chips = el('div', 'qa-chips'); let mins = 20;
      const inp = searchBox('دقائق في اليوم'); inp.type = 'number'; inp.inputMode = 'numeric'; inp.value = 20; inp.min = 5; inp.max = 300;
      [10, 15, 20, 30, 45, 60].forEach((x) => { const b = el('button', 'qa-chip', x + ' د'); b.type = 'button'; b.onclick = () => { inp.value = x; upd(); }; chips.append(b); });
      const rq = searchBox('ابحث عن القارئ…'); const rs = el('select', 'qa-input');
      function fill() {
        const q = nrm2(rq.value); const keep = rs.value; rs.innerHTML = '';
        full.forEach(([i, k], n) => { if (q && !RN[i].includes(q)) return; const o = el('option', '', esc(R[i][0]) + (R[i][1].length > 1 ? ' · ' + esc(R[i][1][k][0]) : '')); o.value = n; rs.append(o); });
        if ([...rs.options].some((o) => o.value === keep)) rs.value = keep;
        upd();
      }
      const info = el('div', 'qa-count');
      function upd() {
        if (rs.value === '') { info.textContent = ''; return; }
        const [i, k] = full[+rs.value]; const tot = totalSec(R[i][1][k]); const d = Math.ceil(tot / 60 / (+inp.value || 20));
        info.textContent = 'مدة المصحف كاملًا بصوت ' + R[i][0] + ': حوالي ' + Math.round(tot / 3600) + ' ساعة، يعني ختمة في حوالي ' + d + ' يوم.';
      }
      rq.oninput = fill; rs.onchange = upd; inp.oninput = upd;
      const di = full.findIndex(([i]) => R[i][0] === 'مشاري العفاسي');
      const goB = el('button', 'qa-main', 'ابدأ ختمتي'); goB.type = 'button';
      goB.onclick = () => {
        const [i, k] = full[+rs.value]; const m = R[i][1][k]; const list = m[2] || S.map((_, x) => x + 1);
        st = { r: i, m: k, min: Math.min(300, Math.max(5, +inp.value || 20)), s: list[0], a: 1, days: 0, started: Date.now(), last: '', streak: 0, listened: 0 };
        store.set('khatma', st); drawToday();
      };
      body.append(el('div', 'qa-lbl', 'كم دقيقة تسمع يوميًا؟'), inp, chips, el('div', 'qa-lbl', 'القارئ'), rq, rs, info, goB);
      fill(); if (di >= 0) { rs.value = full.findIndex(([i]) => i === full[di][0]); upd(); }
    }
    async function dayPlan(m, list, s0, a0, T) {
      let i0 = list.indexOf(s0); if (i0 < 0) i0 = list.findIndex((x) => x > s0); if (i0 < 0) return null;
      let cum = 0, prev = null, startOff = 0;
      for (let i = i0; i < list.length; i++) {
        const sid = list[i], n = S[sid - 1][1], durS = m[4][i];
        const tm = await timingOf(m[3], sid);
        const off = (i === i0 && a0 > 1 && tm[a0 - 1] != null) ? tm[a0 - 1] : 0;
        if (i === i0) startOff = off;
        const cands = [];
        (rubAt[sid] || []).forEach((a2) => { if (a2 > (i === i0 ? a0 : 1) && tm[a2 - 1] != null) cands.push({ t: cum + tm[a2 - 1] - off, s: sid, a: a2 - 1, i }); });
        cands.push({ t: cum + durS - off, s: sid, a: n, full: true, i });
        for (const c of cands) {
          if (c.t >= T) {
            const pick = (prev && (T - prev.t) < (c.t - T)) ? prev : c;
            return { i0, startOff, end: pick };
          }
          prev = c;
        }
        cum += durS - off;
      }
      return prev ? { i0, startOff, end: prev, last: true } : null;
    }
    async function drawToday() {
      const my = ++busy; body.innerHTML = '';
      if (!st) return drawSetup();
      const m = R[st.r][1][st.m]; const list = m[2] || S.map((_, x) => x + 1);
      const frac = Math.round(doneFrac() * 100);
      const head = el('div', 'qa-plan');
      head.innerHTML = '<div class="qa-pk">ختمتك · ' + esc(R[st.r][0]) + ' · ' + st.min + ' دقيقة يوميًا</div><div class="qa-pl">أنجزت ' + frac + '٪ · ' + st.days + ' يوم</div>' +
        '<div class="qa-bar"><i style="width:' + frac + '%"></i></div>' + (st.streak > 1 ? '<div class="qa-pt">🔥 ' + st.streak + ' أيام متتالية</div>' : '');
      body.append(head);
      if (st.s > 114 || list.indexOf(st.s) < 0 && !list.some((x) => x >= st.s)) {
        body.append(el('div', 'qa-count', 'ما شاء الله، ختمت المصحف كله! 🎉 تقبّل الله منك.'));
        const again = el('button', 'qa-main', 'ابدأ ختمة جديدة'); again.type = 'button';
        again.onclick = () => { store.set('khatma', null); st = null; drawSetup(); }; body.append(again); return;
      }
      const card = el('div', 'qa-plan'); card.append(el('div', 'qa-count', 'جاري حساب ورد اليوم…')); body.append(card);
      try {
        const pl = await dayPlan(m, list, st.s, st.a, st.min * 60 / speeds[si]);
        if (my !== busy) return;
        card.innerHTML = '';
        if (!pl) { card.append(el('div', 'qa-err', 'مقدرتش أحسب ورد اليوم.')); }
        else {
          const e = pl.end, ni = e.i;
          const from = 'سورة ' + S[st.s - 1][0] + (st.a > 1 ? ' من الآية ' + st.a : '');
          const to = e.full ? 'نهاية سورة ' + S[e.s - 1][0] : 'سورة ' + S[e.s - 1][0] + ' عند الآية ' + e.a;
          card.append(el('div', 'qa-pk', 'ورد اليوم'), el('div', 'qa-pl', esc(from) + ' ← ' + esc(to)), el('div', 'qa-pt', 'حوالي ' + fm(e.t) + ' ' + (speeds[si] !== 1 ? '(بسرعة ' + speeds[si] + '×)' : '')));
          const b = el('button', 'qa-main', '▶ ابدأ ورد اليوم'); b.type = 'button';
          b.onclick = () => {
            const sl = list.slice(pl.i0, ni + 1), durs = m[4].slice(pl.i0, ni + 1);
            const nextS = e.full ? (list[ni + 1] || 115) : e.s, nextA = e.full ? 1 : e.a + 1;
            queue = { kind: 'surah', r: st.r, m: st.m, list: sl, pos: 0, splan: true, durs, stopAt: e.full ? null : timeAfter(e) , lastFull: !!e.full, startAt: pl.startOff,
              onDone: () => {
                const today = new Date().toDateString();
                const y = new Date(Date.now() - 864e5).toDateString();
                st.streak = st.last === today ? st.streak : (st.last === y ? st.streak + 1 : 1);
                if (st.last !== today) st.days++;
                st.last = today; st.s = nextS; st.a = nextA; store.set('khatma', st);
                setTimeout(drawToday, 300);
              } };
            load(); markRows();
          };
          card.append(b);
          const rs = el('button', 'qa-chip', 'تخطّي لليوم التالي بدون سماع'); rs.type = 'button';
          rs.onclick = () => { st.s = e.full ? (list[ni + 1] || 115) : e.s; st.a = e.full ? 1 : e.a + 1; store.set('khatma', st); drawToday(); };
          card.append(rs);
          function timeAfter(x) { return tcache2[m[3] + '/' + x.s][x.a] + 0.12; }
        }
      } catch (err) { if (my === busy) { card.innerHTML = ''; card.append(el('div', 'qa-err', 'تعذّر تحميل توقيت الآيات. تأكد من الإنترنت.')); } }
      const rst = el('button', 'qa-chip', 'إعادة ضبط الختمة'); rst.type = 'button';
      rst.onclick = () => { if (confirm('تبدأ ختمة جديدة وتمسح التقدم؟')) { store.set('khatma', null); st = null; drawSetup(); } };
      body.append(rst);
    }
    if (st) drawToday(); else drawSetup();
  })();

  // ---------- switch reciter from the same ayah ----------
  (function () {
    const b = el('button', 'qa-btn'); b.innerHTML = '<span class="qa-ico">↻</span><span>قارئ آخر</span>'; b.type = 'button'; ctr.append(b);
    const box = el('div', 'qa-swap'); box.hidden = true; player.append(box);
    b.onclick = () => {
      if (!queue || queue.kind !== 'surah') { box.hidden = false; box.textContent = 'شغّل سورة الأول، وبعدين اختر قارئًا تاني يكمّل من نفس الآية.'; return; }
      if (!box.hidden && box.dataset.open) { box.hidden = true; box.dataset.open = ''; return; }
      box.dataset.open = '1'; box.hidden = false; box.innerHTML = '';
      const sid = queue.list[queue.pos];
      const q0 = el('input', 'qa-input'); q0.type = 'search'; q0.placeholder = 'ابحث عن القارئ…';
      const lst = el('div', 'qa-swl'); box.append(el('div', 'qa-psub', 'كمّل سورة ' + esc(S[sid - 1][0]) + ' من نفس الموضع بصوت:'), q0, lst);
      const cands = [];
      R.forEach((r, i) => r[1].forEach((m, k) => { if ((!m[2] || m[2].includes(sid)) && !(i === queue.r && k === queue.m)) cands.push([i, k]); }));
      function draw() {
        const q = nrm2(q0.value); lst.innerHTML = ''; let n = 0;
        cands.forEach(([i, k]) => {
          if (q && !RN[i].includes(q)) return; if (++n > 40) return;
          const r = el('button', 'qa-swr', esc(R[i][0]) + ' <small>' + esc(R[i][1][k][0]) + '</small>'); r.type = 'button';
          r.onclick = () => doSwap(i, k, sid); lst.append(r);
        });
        if (!n) lst.append(el('div', 'qa-psub', 'لا توجد نتائج'));
      }
      q0.oninput = draw; draw();
    };
    async function doSwap(i2, k2, sid) {
      const old = R[queue.r][1][queue.m], nu = R[i2][1][k2];
      const cur = audio.currentTime || 0, idx = queue.list.indexOf(sid);
      let at = 0, exact = false;
      try {
        if (old[3] && nu[3]) {
          const t1 = await timingOf(old[3], sid), t2 = await timingOf(nu[3], sid);
          let a = 1; for (let x = 1; x < t1.length; x++) { if (t1[x] != null && t1[x] >= cur - 0.2) { a = x; break; } a = x; }
          at = a > 1 && t2[a - 1] != null ? t2[a - 1] : 0; exact = true;
          const rest = (nu[2] ? queue.list.slice(idx).filter((x) => nu[2].includes(x)) : queue.list.slice(idx));
          queue = { kind: 'surah', r: i2, m: k2, list: rest, pos: 0, startAt: at };
          load(); markRows(); sub.textContent = R[i2][0] + ' · من الآية ' + a;
        } else {
          const dOld = old[4] ? old[4][(old[2] ? old[2].indexOf(sid) : sid - 1)] : 0, dNew = nu[4] ? nu[4][(nu[2] ? nu[2].indexOf(sid) : sid - 1)] : 0;
          at = dOld && dNew ? Math.max(0, cur / dOld * dNew - 2) : 0;
          const rest = (nu[2] ? queue.list.slice(idx).filter((x) => nu[2].includes(x)) : queue.list.slice(idx));
          queue = { kind: 'surah', r: i2, m: k2, list: rest, pos: 0, startAt: at };
          load(); markRows();
        }
      } catch (e) {
        queue = { kind: 'surah', r: i2, m: k2, list: [sid], pos: 0 }; load(); markRows();
      }
      const box = player.querySelector('.qa-swap'); box.hidden = true; box.dataset.open = '';
    }
  })();

  // ---------- reciters tab ----------
  (function () {
    const p = panels.r;
    const inp = searchBox('ابحث عن قارئ بالاسم…');
    const count = el('div', 'qa-count');
    const list = el('div', 'qa-list');
    const detail = el('div', 'qa-detail'); detail.hidden = true;
    p.append(inp, count, list, detail);
    function renderList() {
      const q = nrm2(inp.value);
      list.innerHTML = '';
      let n = 0;
      R.forEach((r, i) => {
        if (q && !RN[i].includes(q)) return;
        n++;
        const row = el('button', 'qa-row', '<span>' + esc(r[0]) + '</span><small>' + r[1].length + (r[1].length > 1 ? ' روايات/مصاحف' : ' مصحف') + '</small>');
        row.type = 'button'; row.onclick = () => openReciter(i);
        list.append(row);
      });
      count.textContent = n + ' قارئ';
      if (!n) list.append(el('div', 'qa-empty', 'لا توجد نتائج'));
    }
    inp.oninput = renderList;
    function openReciter(i) {
      list.hidden = inp.hidden = count.hidden = true; detail.hidden = false; detail.innerHTML = '';
      const back = el('button', 'qa-back', '→ كل القرّاء'); back.type = 'button';
      back.onclick = () => { detail.hidden = true; list.hidden = inp.hidden = count.hidden = false; };
      const h = el('div', 'qa-dh', esc(R[i][0]));
      detail.append(back, h);
      let mi = 0;
      let sel = null;
      if (R[i][1].length > 1) {
        sel = el('select', 'qa-input');
        R[i][1].forEach((m, k) => { const o = el('option', '', esc(m[0]) + (m[2] ? ' (' + m[2].length + ' سورة)' : '')); o.value = k; sel.append(o); });
        sel.onchange = () => { mi = +sel.value; drawSurahs(); };
        detail.append(sel);
      }
      const all = el('button', 'qa-main', '▶ تشغيل المصحف كاملًا بالتتابع'); all.type = 'button';
      const sInp = searchBox('ابحث عن سورة…');
      const grid = el('div', 'qa-list qa-in');
      detail.append(all, sInp, grid);
      const avail = () => R[i][1][mi][2] || S.map((_, k) => k + 1);
      let rowsMap = {};
      function drawSurahs() {
        const q = nrm2(sInp.value);
        grid.innerHTML = ''; rowsMap = {};
        avail().forEach((sid) => {
          if (q && !(SN[sid - 1].includes(q) || String(sid) === q)) return;
          const row = el('button', 'qa-row', '<b>' + sid + '</b><span>' + esc(S[sid - 1][0]) + '</span><small>' + S[sid - 1][1] + ' آية</small>');
          row.type = 'button'; row.dataset.sid = sid;
          row.onclick = () => {
            const af = ayahFolderFor(i, mi);
            if (af) { queue = { kind: 'ayah', folder: af, name: R[i][0], s: sid, a: 1, continuous: true }; load(); return; }
            queue = { kind: 'surah', r: i, m: mi, list: avail(), pos: avail().indexOf(sid) }; load(); markRows();
          };
          rowsMap[sid] = row; grid.append(row);
        });
      }
      all.onclick = () => {
        const af = ayahFolderFor(i, mi);
        if (af) { queue = { kind: 'ayah', folder: af, name: R[i][0], s: avail()[0], a: 1, continuous: true }; load(); return; }
        queue = { kind: 'surah', r: i, m: mi, list: avail(), pos: 0 }; load(); markRows();
      };
      sInp.oninput = drawSurahs;
      marks.push(() => {
        Object.values(rowsMap).forEach((r) => r.classList.remove('now'));
        if (queue && queue.kind === 'surah' && queue.r === i && queue.m === mi) {
          const r = rowsMap[queue.list[queue.pos]]; if (r) { r.classList.add('now'); r.scrollIntoView({ block: 'nearest' }); }
        }
      });
      drawSurahs();
    }
    renderList();
  })();

  // ---------- surahs tab ----------
  (function () {
    const p = panels.s;
    const inp = searchBox('ابحث عن سورة بالاسم أو الرقم…');
    const list = el('div', 'qa-list');
    const detail = el('div', 'qa-detail'); detail.hidden = true;
    p.append(inp, list, detail);
    function renderList() {
      const q = nrm2(inp.value);
      list.innerHTML = '';
      S.forEach((s, i) => {
        if (q && !(SN[i].includes(q) || String(i + 1) === q)) return;
        const row = el('button', 'qa-row', '<b>' + (i + 1) + '</b><span>' + esc(s[0]) + '</span><small>' + s[1] + ' آية</small>');
        row.type = 'button'; row.onclick = () => openSurah(i + 1); list.append(row);
      });
      if (!list.children.length) list.append(el('div', 'qa-empty', 'لا توجد نتائج'));
    }
    inp.oninput = renderList;
    function openSurah(sid) {
      inp.hidden = list.hidden = true; detail.hidden = false; detail.innerHTML = '';
      const back = el('button', 'qa-back', '→ كل السور'); back.type = 'button';
      back.onclick = () => { detail.hidden = true; inp.hidden = list.hidden = false; };
      detail.append(back, el('div', 'qa-dh', 'سورة ' + esc(S[sid - 1][0])));
      const rInp = searchBox('ابحث عن قارئ لهذه السورة…');
      const grid = el('div', 'qa-list qa-in');
      detail.append(rInp, grid);
      const cands = [];
      R.forEach((r, i) => r[1].forEach((m, k) => { if (!m[2] || m[2].includes(sid)) cands.push([i, k]); }));
      function draw() {
        const q = nrm2(rInp.value);
        grid.innerHTML = '';
        cands.forEach(([i, k]) => {
          if (q && !RN[i].includes(q)) return;
          const row = el('button', 'qa-row', '<span>' + esc(R[i][0]) + '</span><small>' + esc(R[i][1][k][0]) + '</small>');
          row.type = 'button';
          row.onclick = () => { queue = { kind: 'surah', r: i, m: k, list: [sid], pos: 0 }; load(); };
          grid.append(row);
        });
        if (!grid.children.length) grid.append(el('div', 'qa-empty', 'لا توجد نتائج'));
      }
      rInp.oninput = draw; draw();
    }
    renderList();
  })();

  // ---------- ayahs tab ----------
  const ayahState = { s: 0 };
  let textBox, highlightAyah = () => {}, showSurahText = () => {};
  (function () {
    const p = panels.a;
    const hint = el('div', 'qa-hint', 'اكتب اسم السورة ورقم الآية، مثل: <b>البقرة 255</b> أو <b>يس 1</b> أو <b>2:255</b>');
    const inp = searchBox('مثال: الكهف 10');
    const go = el('button', 'qa-main', 'ابحث عن الآية'); go.type = 'button';
    const rsel = el('select', 'qa-input');
    E.forEach((e, i) => { const o = el('option', '', esc(e[0])); o.value = i; rsel.append(o); });
    const msg = el('div', 'qa-err'); msg.hidden = true;
    const card = el('div', 'qa-acard'); card.hidden = true;
    const box = el('div', 'qa-list qa-in qa-text'); textBox = box;
    const chk = el('label', 'qa-chk', '<input type="checkbox" checked> تشغيل الآيات التالية تلقائيًا'); const cont = chk.firstChild;
    p.append(hint, inp, go, el('div', 'qa-lbl', 'القارئ'), rsel, chk, msg, card, box);
    const rows = {};
    function parse(t) {
      t = t.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
      let m = t.match(/^\s*(\d{1,3})\s*[:\-\s،,]\s*(\d{1,3})\s*$/);
      if (m) return { s: +m[1], a: +m[2] };
      m = t.match(/^(.*?)[\s:\-،,]*(\d{1,3})\s*$/);
      let nameP = t, a = 1;
      if (m) { nameP = m[1]; a = +m[2]; } else a = 1;
      let q = nrm2(nameP.replace(/^سوره\s*/, ''));
      if (!q) return null;
      let hit = SN.findIndex((x) => x === q);
      if (hit < 0) { const hs = SN.map((x, i) => (x.includes(q) ? i : -1)).filter((i) => i >= 0); if (hs.length) hit = hs[0]; }
      if (hit < 0) return null;
      return { s: hit + 1, a, named: true, hadNum: !!m };
    }
    function fail(t) { msg.hidden = false; msg.textContent = t; card.hidden = true; }
    function showText(s) {
      ayahState.s = s; box.innerHTML = ''; Object.keys(rows).forEach((k) => delete rows[k]);
      T[s - 1].forEach((tx, i) => {
        const r = el('button', 'qa-ay', esc(tx) + ' <span class="qa-n">﴿' + (i + 1) + '﴾</span>');
        r.type = 'button'; r.onclick = () => playAyah(s, i + 1);
        rows[i + 1] = r; box.append(r);
      });
    }
    showSurahText = showText;
    highlightAyah = () => {
      Object.values(rows).forEach((r) => r.classList.remove('now'));
      if (queue && queue.kind === 'ayah') {
        const r = rows[queue.a]; if (r) { r.classList.add('now'); r.scrollIntoView({ block: 'nearest' }); }
        card.hidden = false;
        card.innerHTML = '<div class="qa-ref">سورة ' + esc(S[queue.s - 1][0]) + ' · الآية ' + queue.a + '</div><div class="qa-at">' + esc(T[queue.s - 1][queue.a - 1]) + '</div>';
      }
    };
    function playAyah(s, a) {
      const e = E[+rsel.value];
      queue = { kind: 'ayah', folder: e[1], name: e[0], s, a, continuous: cont.checked };
      load();
    }
    cont.onchange = () => { if (queue && queue.kind === 'ayah') queue.continuous = cont.checked; };
    rsel.onchange = () => { if (queue && queue.kind === 'ayah') { queue.folder = E[+rsel.value][1]; queue.name = E[+rsel.value][0]; load(); } };
    function search() {
      msg.hidden = true;
      const r = parse(inp.value);
      if (!r) return fail('لم أتعرف على اسم السورة. جرّب كتابتها بشكل مختلف.');
      if (r.s < 1 || r.s > 114) return fail('رقم السورة بين 1 و 114.');
      const n = S[r.s - 1][1];
      if (r.a < 1 || r.a > n) return fail('سورة ' + S[r.s - 1][0] + ' فيها ' + n + ' آية فقط.');
      showText(r.s); playAyah(r.s, r.a);
    }
    go.onclick = search;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') search(); });
    showText(1);
  })();

  // ---------- mushaf reading tab ----------
  (function () {
    const p = panels.m;
    const LS = 'qa-mushaf';
    let st = {}; try { st = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) {}
    st.s = st.s || 1; st.a = st.a || 1; st.fs = st.fs || 24;
    const save = () => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) {} };
    const sel = el('select', 'qa-input');
    S.forEach((s, i) => { const o = el('option', '', (i + 1) + '. ' + esc(s[0])); o.value = i + 1; sel.append(o); });
    const bar = el('div', 'qa-mbar');
    const bPrev = el('button', 'qa-chip', 'السورة السابقة'), bNext = el('button', 'qa-chip', 'السورة التالية');
    const bMinus = el('button', 'qa-chip', 'تصغير الخط'), bPlus = el('button', 'qa-chip', 'تكبير الخط');
    [bPrev, bNext, bMinus, bPlus].forEach((b) => { b.type = 'button'; bar.append(b); });
    const chk = el('label', 'qa-chk', '<input type="checkbox"> تشغيل صوت الآية عند لمسها'); const playOn = chk.firstChild;
    const rsel = el('select', 'qa-input');
    E.forEach((e, i) => { const o = el('option', '', esc(e[0])); o.value = i; rsel.append(o); });
    const resume = el('button', 'qa-main', 'متابعة من حيث توقفت'); resume.type = 'button';
    const info = el('div', 'qa-hint', 'المس أي كلمة تشوف معناها من المعجم. ولمن تعلّم موضعك اضغط «علّم موضعي هنا» في الورقة اللي تحت. يُحفظ مكان القراءة على جهازك فقط.');
    const credit = el('div', 'qa-credit', 'النص القرآني: الرسم العثماني، رواية حفص عن عاصم — من مشروع <a href="https://tanzil.net/" target="_blank" rel="noopener">تنزيل</a> (CC BY 3.0). معاني الكلمات: معاجم عربية كلاسيكية (المصباح المنير، الصحاح، القاموس المحيط، مقاييس اللغة، جمهرة اللغة، لسان العرب) — معاني كلمات، مش تفسير.');
    const page = el('div', 'qa-mpage qa-text');
    p.append(resume, sel, bar, chk, el('div', 'qa-lbl', 'القارئ عند التشغيل'), rsel, info, page, credit);
    const rows = {};
    function render(s, a) {
      st.s = s; sel.value = s; page.innerHTML = ''; Object.keys(rows).forEach((k) => delete rows[k]);
      page.style.fontSize = st.fs + 'px';
      const head = el('div', 'qa-mhead', 'سورة ' + esc(S[s - 1][0]) + '<small> · ' + S[s - 1][1] + ' آية</small>');
      page.append(head);
      if (s !== 1 && s !== 9) page.append(el('div', 'qa-bism', 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'));
      const wrap = el('div', 'qa-mtext');
      T[s - 1].forEach((tx, i) => {
        const r = el('span', 'qa-may');
        tx.split(' ').forEach((w) => {
          const ws = el('span', 'qa-word', esc(w));
          ws.onclick = (ev) => {
            ev.stopPropagation();
            openWordSheet({ word: w, surah: s, surahName: S[s - 1][0], ayah: i + 1, ayahText: tx,
              onBookmark: () => { st.a = i + 1; save(); mark(); },
              onPlay: () => { queue = { kind: 'ayah', folder: E[+rsel.value][1], name: E[+rsel.value][0], s, a: i + 1, continuous: true }; load(); } });
          };
          r.append(ws, document.createTextNode(' '));
        });
        r.append(el('span', 'qa-n', '﴿' + (i + 1) + '﴾'));
        r.onclick = () => {
          st.a = i + 1; save(); mark();
          if (playOn.checked) { queue = { kind: 'ayah', folder: E[+rsel.value][1], name: E[+rsel.value][0], s, a: i + 1, continuous: true }; load(); }
        };
        rows[i + 1] = r; wrap.append(r);
      });
      page.append(wrap); mark();
      if (a > 1 && rows[a]) rows[a].scrollIntoView({ block: 'center' }); else if (a === 1) window.scrollTo({ top: p.offsetTop - 10 });
    }
    function mark() { Object.entries(rows).forEach(([k, r]) => r.classList.toggle('last', +k === st.a && st.s === +sel.value)); }
    sel.onchange = () => { st.a = 1; save(); render(+sel.value, 1); };
    bPrev.onclick = () => { if (st.s > 1) { st.a = 1; save(); render(st.s - 1, 1); } };
    bNext.onclick = () => { if (st.s < 114) { st.a = 1; save(); render(st.s + 1, 1); } };
    bMinus.onclick = () => { st.fs = Math.max(16, st.fs - 2); save(); page.style.fontSize = st.fs + 'px'; };
    bPlus.onclick = () => { st.fs = Math.min(48, st.fs + 2); save(); page.style.fontSize = st.fs + 'px'; };
    resume.onclick = () => render(st.s, st.a);
    resume.textContent = 'متابعة: سورة ' + S[st.s - 1][0] + ' آية ' + st.a;
    const prevH = highlightAyah;
    highlightAyah = () => {
      prevH();
      if (queue && queue.kind === 'ayah' && queue.s === +sel.value && !p.hidden) {
        Object.values(rows).forEach((r) => r.classList.remove('now'));
        const r = rows[queue.a]; if (r) { r.classList.add('now'); r.scrollIntoView({ block: 'nearest' }); }
      }
    };
    render(st.s, 1);
  })();

  // ---------- exam tab ----------
  (function () {
    const p = panels.q;
    let QA = null, MEAN = null;
    const rnd = (n) => Math.floor(Math.random() * n);
    const pick = (arr) => arr[rnd(arr.length)];
    const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const nwTok = (w) => norm(w).replace(/^ال/, '').replace(/\s/g, '').replace(/^(ال)+/, '');
    const words = (s) => { const o = []; s.split(/\s+/).filter(Boolean).forEach((w) => { if (!nwTok(w) && o.length) o[o.length - 1] += ' ' + w; else o.push(w); }); return o; };
    const closest = (arr, len, f, k) => { const sh = shuffle(arr); return sh.sort((a, b) => Math.abs(f(a) - len) - Math.abs(f(b) - len)).slice(0, k); };
    const nw = (s) => words(s).map((w) => norm(w).replace(/^ال/, '').replace(/\s/g, '').replace(/^(ال)+/, ''));
    const key = (s) => nw(s).join(' ');
    // ayah text index
    const all = [];
    T.forEach((sa, si) => sa.forEach((tx, ai) => all.push({ s: si + 1, a: ai + 1, t: tx, k: key(tx), n: words(tx).length })));
    const cnt = {}; all.forEach((x) => { cnt[x.k] = (cnt[x.k] || 0) + 1; });
    const uniq = (x) => cnt[x.k] === 1;
    const ref = (s, a) => 'سورة ' + S[s - 1][0] + ' · آية ' + a;
    const diffOK = (s, d) => d === 'easy' ? (s >= 78 || s === 1 || s === 36 || s === 55 || s === 67) : d === 'medium' ? (s >= 50 || [1, 18, 19, 20, 32, 36].includes(s)) : true;
    const poolCache = {};
    const pool = (d) => poolCache[d] || (poolCache[d] = all.filter((x) => diffOK(x.s, d) && uniq(x)));
    const lib = {};
    // memorisation: next ayah
    lib.next = (d) => {
      for (let t = 0; t < 200; t++) {
        const x = pick(pool(d)); const nx = T[x.s - 1][x.a]; if (!nx || x.n < 3 || words(nx).length < 2) continue;
        const nk = key(nx);
        const same = all.filter((y) => y.s === x.s && y.k !== nk && y.k !== x.k && y.a !== x.a + 1);
        const any = pool(d).filter((y) => y.k !== nk && y.k !== x.k);
        const base = (d === 'easy' ? any : same).filter((y, i, ar) => ar.findIndex((z) => z.k === y.k) === i);
        const ds = d === 'easy' ? shuffle(base).slice(0, 3) : closest(base, nx.length, (y) => y.t.length, 3);
        if (ds.length < 3) continue;
        return { type: 'حفظ', q: 'ما الآية التي تأتي بعد هذه الآية؟', show: x.t, ref: ref(x.s, x.a), opts: shuffle([nx, ...ds.map((y) => y.t)]), ans: nx, note: 'الآية التالية هي ' + ref(x.s, x.a + 1) };
      }
    };
    lib.surah = (d) => {
      for (let t = 0; t < 200; t++) {
        const x = pick(pool(d)); if (x.n < 4) continue;
        const near = [];
        for (let i = 1; i <= 114; i++) if (i !== x.s) near.push(i);
        const cand = d === 'hard' ? near.filter((i) => Math.abs(i - x.s) <= 6 || Math.abs(S[i - 1][1] - S[x.s - 1][1]) <= 15) : near;
        const ds = shuffle(cand).slice(0, 3); if (ds.length < 3) continue;
        const ans = S[x.s - 1][0];
        return { type: 'حفظ', q: 'من أي سورة هذه الآية؟', show: x.t, opts: shuffle([ans, ...ds.map((i) => S[i - 1][0])]), ans, note: ref(x.s, x.a) };
      }
    };
    lib.complete = (d) => {
      for (let t = 0; t < 200; t++) {
        const x = pick(pool(d)); if (x.n < 6) continue;
        const w = words(x.t), cut = Math.ceil(w.length / 2);
        const head = w.slice(0, cut).join(' '), tail = w.slice(cut).join(' ');
        const same = all.filter((y) => y.n >= 6 && y.k !== x.k && (d === 'hard' ? y.s === x.s : diffOK(y.s, d)));
        const tl = (y) => { const yw = words(y.t); return yw.slice(Math.ceil(yw.length / 2)).join(' '); };
        const cands = shuffle(same).map(tl).filter((e, i, ar) => e !== tail && ar.indexOf(e) === i);
        const ds = d === 'easy' ? cands.slice(0, 3) : closest(cands, tail.length, (e) => e.length, 3);
        if (ds.length < 3) continue;
        return { type: 'حفظ', q: 'أكمل الآية', show: head + ' ...', opts: shuffle([tail, ...ds]), ans: tail, note: ref(x.s, x.a) + '. الآية كاملة: ' + x.t };
      }
    };
    // mutashabihat
    let mut = null;
    function buildMut() {
      const idx = {};
      all.forEach((x) => { if (x.n >= 5) { const kk = nw(x.t).slice(0, 3).join(' '); (idx[kk] = idx[kk] || []).push(x); } });
      mut = [];
      Object.values(idx).forEach((g) => {
        if (g.length < 2 || g.length > 12) return;
        for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
          const A = g[i], B = g[j]; if (A.s === B.s || A.k === B.k) continue;
          const a = nw(A.t), b = nw(B.t); let l = 0; while (l < a.length && l < b.length && a[l] === b[l]) l++;
          if (l < 3 || l >= a.length - 1 || l >= b.length - 1) continue;
          mut.push({ A, B, l });
        }
      });
    }
    lib.mut = (d) => {
      if (!mut) buildMut();
      const f = mut.filter((m) => d === 'easy' ? m.l >= 6 : d === 'medium' ? (m.l >= 4 && m.l <= 6) : m.l <= 5);
      const ps = f.length > 10 ? f : mut;
      for (let t = 0; t < 100; t++) {
        const m = pick(ps); const flip = rnd(2) ? [m.A, m.B] : [m.B, m.A]; const tg = flip[0];
        const pre = words(tg.t).slice(0, m.l).join(' ');
        const pk = nw(tg.t).slice(0, m.l).join(' ');
        const hits = all.filter((y) => key(y.t).startsWith(pk));
        if (hits.filter((y) => y.s === tg.s).length !== 1) continue;
        const tails = []; const seen = new Set();
        hits.forEach((y) => { const e = words(y.t).slice(m.l).join(' '); const ek = key(e); if (nw(e).length >= 2 && !seen.has(ek)) { seen.add(ek); tails.push({ e, s: y.s, a: y.a }); } });
        let opts = shuffle(tails.filter((x) => x.s !== tg.s || x.a === tg.a)).slice(0, 4);
        const tgE = words(tg.t).slice(m.l).join(' ');
        if (!opts.some((o) => o.e === tgE)) opts[0] = tails.find((o) => o.e === tgE);
        const fill = d === 'easy' ? 3 : 4;
        if (opts.length < fill) {
          const f1 = nw(tg.t)[0];
          const extra = shuffle(all.filter((y) => y.n >= 6 && nw(y.t)[0] === f1 && !key(y.t).startsWith(pk) && y.s !== tg.s));
          extra.forEach((y) => { if (opts.length < fill) { const e = words(y.t).slice(m.l).join(' '); if (nw(e).length >= 2 && !opts.some((o) => o.e === e)) opts.push({ e, s: y.s, a: y.a }); } });
        }
        if (opts.length < 2) continue;
        opts = opts.slice(0, fill);
        if (!opts.some((o) => o.e === tgE)) continue;
        return { type: 'متشابهات', q: 'أكمل الآية الواردة في سورة ' + S[tg.s - 1][0], show: pre + ' ...', opts: shuffle(opts.map((o) => o.e)), ans: tgE, note: ref(tg.s, tg.a) + '. وبداية الآية نفسها تتشابه مع: ' + hits.filter((y) => y !== tg).slice(0, 4).map((y) => ref(y.s, y.a)).join('، ') };
      }
    };
    // meanings — من معاني الكلمات (معاجم موثّقة)، مفيش أي نص تفسير
    function firstGloss(txt) {
      let t = String(txt || '').replace(/\s+/g, ' ').trim();
      const cut = t.split(/[؛.،:]\s*/).filter((x) => x.length >= 6);
      if (cut.length) t = cut[0];
      t = t.replace(/[\s؛.،:]+$/, '');
      if (t.length > 64) {
        const h = t.slice(0, 64);
        const k = h.lastIndexOf(' ');
        t = (k > 30 ? h.slice(0, k) : h) + '…';
      }
      return t;
    }
    lib.word = (d) => {
      if (!MEAN) return null;
      const heads = Object.values(MEAN.roots).filter((y) => y && y.d && firstGloss(y.d).length >= 8);
      for (let t = 0; t < 80; t++) {
        const s2 = 1 + Math.floor(Math.random() * 114);
        const a2 = 1 + Math.floor(Math.random() * S[s2 - 1][1]);
        const ws = T[s2 - 1][a2 - 1].split(' ').filter((w) => MEAN.words[normWord(w)]);
        if (!ws.length) continue;
        const w = ws[Math.floor(Math.random() * ws.length)];
        const m = MEAN.roots[MEAN.words[normWord(w)]];
        const short = firstGloss(m && m.d);
        if (!short || short.length < 8) continue;
        const used = new Set([short]); const ds = [];
        for (const y of shuffle(heads)) {
          if (y.d === m.d) continue;
          const g = firstGloss(y.d);
          if (g.length < 8 || used.has(g) || Math.abs(g.length - short.length) > 25) continue;
          used.add(g); ds.push(g);
          if (ds.length === 3) break;
        }
        if (ds.length < 3) continue;
        return { type: 'معاني كلمات', q: 'ما معنى «' + w + '» في المعجم؟', show: T[s2 - 1][a2 - 1], opts: shuffle([short, ...ds]), ans: short,
          note: 'المصدر: ' + m.s + ' — دي معاني كلمات من معجم، مش تفسير. ' + ref(s2, a2) };
      }
    };
    const kinds = { hifz: ['next', 'surah', 'complete'], mut: ['mut'], mean: ['word'] };
    // ---- UI ----
    const cfg = { n: 10, d: 'medium', hifz: true, mut: true, mean: true };
    function chips(label, items, get, set) {
      const w = el('div', ''); w.append(el('div', 'qa-lbl', label));
      const c = el('div', 'qa-chips');
      items.forEach(([v, t]) => { const b = el('button', 'qa-chip', t); b.type = 'button'; b.onclick = () => { set(v); [...c.children].forEach((x, i) => x.classList.toggle('on', items[i][0] === get())); }; b.classList.toggle('on', get() === v); c.append(b); });
      w.append(c); return w;
    }
    function setup() {
      p.innerHTML = '';
      p.append(el('div', 'qa-hint', 'اختر عدد الأسئلة ومستوى الصعوبة وأنواع الأسئلة. والإجابة الصحيحة تظهر بعد كل سؤال.'));
      const cw = chips('عدد الأسئلة', [[5, '5'], [10, '10'], [20, '20'], [30, '30'], [50, '50']], () => cfg.n, (v) => { cfg.n = v; num.value = v; });
      const num = el('input', 'qa-input'); num.type = 'number'; num.min = 1; num.max = 100; num.value = cfg.n; num.placeholder = 'أو اكتب عددًا (1 إلى 100)';
      num.oninput = () => { const v = Math.max(1, Math.min(100, parseInt(num.value, 10) || 0)); if (v) { cfg.n = v; [...cw.lastChild.children].forEach((b) => b.classList.toggle('on', +b.textContent === v)); } };
      p.append(cw, num);
      p.append(chips('مستوى الصعوبة', [['easy', 'سهل'], ['medium', 'متوسط'], ['hard', 'صعب']], () => cfg.d, (v) => { cfg.d = v; }));
      p.append(el('div', 'qa-hint', 'سهل: سور قصيرة ومعروفة وخيارات متباعدة. متوسط: سور أكثر. صعب: القرآن كله وخيارات متقاربة من نفس السورة.'));
      p.append(el('div', 'qa-lbl', 'أنواع الأسئلة'));
      [['hifz', 'الحفظ (الآية التالية، اسم السورة، إكمال الآية)'], ['mut', 'المتشابهات'], ['mean', 'معاني الكلمات والآيات']].forEach(([k, t]) => {
        const l = el('label', 'qa-chk', '<input type="checkbox" checked> ' + t); l.firstChild.onchange = () => { cfg[k] = l.firstChild.checked; }; p.append(l);
      });
      const go = el('button', 'qa-main', 'ابدأ الاختبار'); go.type = 'button';
      const err = el('div', 'qa-err'); err.hidden = true;
      go.onclick = async () => {
        err.hidden = true;
        const sel = []; ['hifz', 'mut', 'mean'].forEach((k) => { if (cfg[k]) sel.push(...kinds[k]); });
        if (!sel.length) { err.hidden = false; err.textContent = 'اختر نوعًا واحدًا على الأقل.'; return; }
        go.disabled = true; go.textContent = 'جارٍ التحضير...';
        try {
          if (!MEAN && cfg.mean) { MEAN = await loadMeanings(); }
        } catch (e) { err.hidden = false; err.textContent = 'تعذّر تحميل بيانات الأسئلة. تأكد من الاتصال ثم أعد المحاولة.'; go.disabled = false; go.textContent = 'ابدأ الاختبار'; return; }
        const types = sel.filter((k) => MEAN || k !== 'word');
        const qs = []; const seen = new Set(); let guard = 0;
        while (qs.length < cfg.n && guard++ < cfg.n * 30) {
          const k = types[qs.length % types.length]; const q = lib[k](cfg.d);
          if (!q || seen.has(q.show + q.q)) continue; seen.add(q.show + q.q); qs.push(q);
        }
        run(shuffle(qs));
      };
      p.append(err, go);
    }
    function run(qs) {
      let i = 0, score = 0; const log = [];
      function show() {
        p.innerHTML = '';
        const q = qs[i];
        p.append(el('div', 'qa-pk', 'السؤال ' + (i + 1) + ' من ' + qs.length + ' · ' + q.type));
        const bar = el('div', 'qa-bar', '<i style="width:' + (i / qs.length * 100) + '%"></i>'); p.append(bar);
        p.append(el('div', 'qa-qq', esc(q.q)));
        if (q.show) p.append(el('div', 'qa-acard qa-at', esc(q.show)));
        const box = el('div', 'qa-opts'); p.append(box);
        const fb = el('div', 'qa-fb'); fb.hidden = true;
        const nx = el('button', 'qa-main', i + 1 < qs.length ? 'السؤال التالي' : 'عرض النتيجة'); nx.type = 'button'; nx.hidden = true;
        q.opts.forEach((o) => {
          const b = el('button', 'qa-opt', esc(o)); b.type = 'button';
          b.onclick = () => {
            [...box.children].forEach((x) => { x.disabled = true; if (x.textContent === q.ans) x.classList.add('ok'); });
            const good = o === q.ans; if (!good) b.classList.add('bad'); else score++;
            log.push({ q, picked: o, good });
            fb.hidden = false; fb.innerHTML = (good ? '<b class="g">صحيح</b>' : '<b class="r">خطأ</b>') + '<div>' + esc(q.note || '') + '</div>';
            nx.hidden = false;
          };
          box.append(b);
        });
        nx.onclick = () => { i++; if (i < qs.length) show(); else done(); };
        p.append(fb, nx);
      }
      function done() {
        p.innerHTML = '';
        const pct = Math.round(score / qs.length * 100);
        p.append(el('div', 'qa-score', score + ' / ' + qs.length + '<small> (' + pct + '٪)</small>'));
        p.append(el('div', 'qa-hint', pct >= 90 ? 'ما شاء الله، مستوى ممتاز.' : pct >= 60 ? 'جيد، واصل المراجعة.' : 'واصل المراجعة والتكرار، وبالتوفيق.'));
        const wrong = log.filter((l) => !l.good);
        if (wrong.length) {
          p.append(el('div', 'qa-lbl', 'ما أخطأت فيه:'));
          wrong.forEach((l) => p.append(el('div', 'qa-rev', '<div>' + esc(l.q.q) + '</div><div class="qa-at2">' + esc(l.q.show || '') + '</div><div class="r">إجابتك: ' + esc(l.picked) + '</div><div class="g">الصحيح: ' + esc(l.q.ans) + '</div><small>' + esc(l.q.note || '') + '</small>')));
        }
        const again = el('button', 'qa-main', 'اختبار جديد'); again.type = 'button'; again.onclick = setup;
        const same = el('button', 'qa-chip', 'إعادة بنفس الإعدادات'); same.type = 'button'; same.onclick = () => { go2(); };
        function go2() { const sel = []; ['hifz', 'mut', 'mean'].forEach((k) => { if (cfg[k]) sel.push(...kinds[k]); }); const types = sel.filter((k) => MEAN || k !== 'word'); const q2 = []; const seen = new Set(); let g = 0; while (q2.length < cfg.n && g++ < cfg.n * 30) { const k = types[q2.length % types.length]; const q = lib[k](cfg.d); if (!q || seen.has(q.show + q.q)) continue; seen.add(q.show + q.q); q2.push(q); } run(shuffle(q2)); }
        p.append(again, same);
      }
      show(); window.scrollTo({ top: 0 });
    }
    setup();
  })();

  // ---------- تسميع / متشابهات / مراجعة سريعة ----------
  initTasmee(panels.v, { S, T, E, el, esc });
  initMutashabihat(panels.h, { S, T, el, esc });
  initQuickReview(panels.z, { S, T, el, esc });
  loadMeanings();

  offerResume(); net(); refreshDl();
  { let k0 = 'r'; try { k0 = localStorage.getItem('qa-tab') || 'r'; } catch (e) {} showTab(panels[k0] ? k0 : 'r'); }
    }
