// Quran recitations app. initApp(root, D) where D = {S, R, E, T}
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
  const bPrev = el('button', 'qa-btn', '⏮ السابق');
  const bNext = el('button', 'qa-btn', 'التالي ⏭');
  const bSpeed = el('button', 'qa-btn', '1×');
  [bPrev, bNext, bSpeed].forEach((b) => (b.type = 'button'));
  ctr.append(bPrev, bNext, bSpeed);
  const perr = el('div', 'qa-err'); perr.hidden = true;
  player.append(title, sub, audio, ctr, perr);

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
    if (autoplay) audio.play().catch(() => {});
  }
  function planDone() {
    title.textContent = 'انتهت التلاوة ✔';
    sub.textContent = 'وقفت عند نقطة التوقف اللي اخترتها';
    queue.finished = true;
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

  // ---------- tabs ----------
  const tabs = el('div', 'qa-tabs');
  const names = [['t', '⏱ وقتك'], ['r', 'القرّاء'], ['s', 'السور'], ['a', 'الآيات']];
  const panels = {};
  names.forEach(([k, n]) => {
    const b = el('button', 'qa-tab', n); b.type = 'button'; b.dataset.k = k;
    b.onclick = () => showTab(k); tabs.append(b);
    panels[k] = el('div', 'qa-panel');
  });
  function showTab(k) {
    [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k));
    Object.entries(panels).forEach(([kk, p]) => (p.hidden = kk !== k));
  }
  root.append(player, tabs, panels.t, panels.r, panels.s, panels.a);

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
    p.append(inp, chips, el('div', 'qa-lbl', 'القارئ'), rq, rsel, msel, el('div', 'qa-lbl', 'أقف عند'), stopBox, stopNote, ssel, goB, out);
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
      const m0 = parseFloat(inp.value);
      out.innerHTML = '';
      if (!(m0 > 0)) { out.append(el('div', 'qa-err', 'اكتب عدد الدقائق أو اختر رقمًا من الأزرار.')); return; }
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
        out.append(el('div', 'qa-count', 'وقتك ' + m0 + ' دقيقة · ' + esc(R[ri][0]) + sp));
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
          row.onclick = () => { queue = { kind: 'surah', r: i, m: mi, list: avail(), pos: avail().indexOf(sid) }; load(); markRows(); };
          rowsMap[sid] = row; grid.append(row);
        });
      }
      all.onclick = () => { queue = { kind: 'surah', r: i, m: mi, list: avail(), pos: 0 }; load(); markRows(); };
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

  showTab('t');
}
