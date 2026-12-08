// tasmee.js — التسميع: محرك مقارنة الكلام بالنص + الشاشات + الأنماط
// يُستدعى من quran.js:  initTasmee(panel, { S, T, E, el, esc })

export function initTasmee(p, ctx) {
  const { S, T, E, el, esc } = ctx;
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('qa-tasmee-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('qa-tasmee-' + k, JSON.stringify(v)); } catch (e) {} },
  };

  // ---------- تطبيع الكلمات ----------
  const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DF-\u06E8\u06E1\u06E2]/g;
  const normW = (s) => String(s || '')
    .replace(MARKS, '')
    .replace(/[\u0671\u0623\u0625\u0622]/g, 'ا')
    .replace(/[\u0649\u0626]/g, 'ي').replace(/\u0624/g, 'و').replace(/\u0629/g, 'ه')
    .replace(/\u0621/g, '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\u0621-\u064Aa-z0-9]/g, '')
    .trim();

  const lev = (a, b) => {
    const m = a.length, n = b.length;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  };
  const same = (a, b) => {
    if (!a || !b) return false;
    if (a === b) return true;
    const L = Math.max(a.length, b.length);
    if (L < 5) return false;
    return lev(a, b) <= (L >= 9 ? 2 : 1);
  };

  const wordsOf = (txt) => {
    const out = [];
    String(txt).split(/\s+/).forEach((w) => {
      if (normW(w)) out.push(w);
      else if (out.length) out[out.length - 1] += ' ' + w;
    });
    return out;
  };
  const spokenWords = (txt) => String(txt).split(/\s+/).map(normW).filter(Boolean);

  // محاذاة كلام المستخدم مع الكلمات المتوقعة (DP)
  function align(spoken, exp, from) {
    const E2 = exp.slice(from);
    const m = spoken.length, n = E2.length;
    const D = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) D[i][0] = i;
    for (let j = 1; j <= n; j++) D[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const eq = same(spoken[i - 1], E2[j - 1].k);
        D[i][j] = Math.min(D[i - 1][j - 1] + (eq ? 0 : 1), D[i - 1][j] + 1, D[i][j - 1] + 1);
      }
    }
    let bj = n, bv = D[m][n];
    for (let j = 0; j <= n; j++) if (D[m][j] < bv) { bv = D[m][j]; bj = j; }
    const ops = [];
    let i = m, j = bj;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0) {
        const eq = same(spoken[i - 1], E2[j - 1].k);
        if (D[i][j] === D[i - 1][j - 1] + (eq ? 0 : 1)) { ops.push({ t: eq ? 'ok' : 'sub', e: from + j - 1, s: spoken[i - 1] }); i--; j--; continue; }
      }
      if (j > 0 && D[i][j] === D[i][j - 1] + 1) { ops.push({ t: 'miss', e: from + j - 1 }); j--; continue; }
      ops.push({ t: 'extra', s: spoken[i - 1], e: from + j }); i--;
    }
    ops.reverse();
    return { ops, end: from + bj, rest: spoken.slice(m - i) };
  }

  const pad = (n, w = 3) => String(n).padStart(w, '0');
  const ayahUrl = (folder, s, a) => 'https://everyayah.com/data/' + folder + '/' + pad(s) + pad(a) + '.mp3';

  // ---------- حالة ----------
  let mode = 'stop';          // stop | cont | sheikh
  let exp = [];               // [{w,k,a}]
  let ayahList = [];          // أرقام الآيات في المقطع
  let surah = 1, fromA = 1, toA = 7;
  let st = {};                // حالة الكلمات: 0 لم تُقرأ / 1 صحيحة / 2 خطأ
  let errs = [];              // [{i, kind, said, want, a}]
  let curAyah = 1;            // الآية التي نقرأها الآن
  let rec = null, active = false, spoken = '', heardTxt = '';
  let micOK = !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  // ---------- عناصر ----------
  p.innerHTML = '';
  const card = (cls) => el('div', cls || 'qa-card');
  const setup = card();
  const sess = card(); sess.hidden = true;
  const res = card(); res.hidden = true;
  const prog = card(); 
  const au = new Audio(); au.preload = 'none';

  // ====== شاشة الإعداد ======
  const head = el('div', 'qa-hint', 'سمّع محفوظك غيبًا كأنك تقرأ على شيخ: اختر السورة والمقطع، ثم اقرأ بصوتك. الكلمات تظهر واحدة واحدة صح، وأول ما تغلط يوقفك ويوريك الكلمة الصحيحة.');
  const selS = el('select', 'qa-input');
  S.forEach((s, i) => { const o = el('option', '', (i + 1) + '. ' + esc(s[0])); o.value = i + 1; selS.append(o); });
  const fromI = el('input', 'qa-input'); fromI.type = 'number'; fromI.min = 1; fromI.value = 1; fromI.inputMode = 'numeric';
  const toI = el('input', 'qa-input'); toI.type = 'number'; toI.min = 1; toI.value = 7; toI.inputMode = 'numeric';
  const rowRange = el('div', 'qa-mbar');
  const cFrom = el('div', 'qa-col'), cTo = el('div', 'qa-col');
  cFrom.append(el('div', 'qa-lbl', 'من آية'), fromI);
  cTo.append(el('div', 'qa-lbl', 'إلى آية'), toI);
  rowRange.append(cFrom, cTo);
  const chipsLen = el('div', 'qa-chips');
  [1, 3, 5, 10].forEach((n) => {
    const b = el('button', 'qa-chip', n + ' آية'); b.type = 'button';
    b.onclick = () => { const f = +fromI.value || 1; toI.value = Math.min(S[+selS.value - 1][1], f + n - 1); };
    chipsLen.append(b);
  });
  const modeRow = el('div', 'qa-chips');
  const modes = [['stop', 'تصحيح فوري'], ['cont', 'تسميع متصل'], ['sheikh', 'تسميع مع الشيخ']];
  modes.forEach(([k, n]) => {
    const b = el('button', 'qa-chip' + (k === mode ? ' on' : ''), n); b.type = 'button'; b.dataset.k = k;
    b.onclick = () => { mode = k; [...modeRow.children].forEach((x) => x.classList.toggle('on', x.dataset.k === k)); hintMode(); };
    modeRow.append(b);
  });
  const modeHint = el('div', 'qa-hint', '');
  function hintMode() {
    modeHint.innerHTML = mode === 'stop' ? 'يقف عند أول خطأ ويوريك الصواب، وبعدها تكمّل أو ترجع لآخر موضع صح.'
      : mode === 'cont' ? 'مايقفش: يعلّم الأخطاء ويكمّل لحد آخر المقطع، وفي الآخر يطلع تقرير بكل الأخطاء.'
      : 'الشيخ يقرأ آية، والتطبيق يستناك تقرأ اللي بعدها. يحتاج إنترنت.' ;
  }
  hintMode();
  const selE = el('select', 'qa-input');
  (E || []).forEach(([name, folder], i) => { const o = el('option', '', esc(name)); o.value = i; selE.append(o); });
  const eWrap = el('div', ''); eWrap.append(el('div', 'qa-lbl', 'صوت الشيخ'), selE);
  const showWordsChk = el('label', 'qa-chk', '<input type="checkbox"> أظهر الآية كاملة (للقراءة من المصحف)');
  const startB = el('button', 'qa-main', '▶ ابدأ التسميع'); startB.type = 'button';
  setup.append(head, el('div', 'qa-lbl', 'السورة'), selS, rowRange, chipsLen, el('div', 'qa-lbl', 'الوضع'), modeRow, modeHint, eWrap, showWordsChk, startB);

  // ====== شريط التقدم + خطة اليوم ======
  function renderProg() {
    prog.innerHTML = '';
    const pr = LS.get('progress', {});
    const keys = Object.keys(pr);
    const plan = LS.get('plan', { perDay: 5, last: '' });
    const today = new Date().toISOString().slice(0, 10);
    const last = keys.map((k) => pr[k]).sort((a, b) => (b.last || 0) - (a.last || 0))[0];
    const t = el('div', 'qa-plan');
    t.append(el('div', 'qa-pk', 'خطة التسميع اليومية'));
    if (!last) {
      t.append(el('div', 'qa-pl', 'لسه مافيش تقدم'), el('div', 'qa-pt', 'ابدأ بمقطع صغير (٥ آيات) وهيتسجل تقدمك لكل سورة، وخطة اليوم هتتبني عليه.'));
    } else {
      const s = last.s, a = last.a;
      const done = last.done || 0;
      const from = Math.min(S[s - 1][1], a + 1);
      const to = Math.min(S[s - 1][1], from + (plan.perDay || 5) - 1);
      t.append(el('div', 'qa-pl', 'سورة ' + esc(S[s - 1][0]) + ' · الآيات ' + from + '–' + to));
      t.append(el('div', 'qa-pt', 'آخر موضع وقفت عنده: آية ' + a + ' · محاولات مسجلة: ' + done + (plan.last === today ? ' · خطة النهاردة خلصت ✔' : '')));
      const b = el('button', 'qa-chip', 'ابدأ خطة اليوم'); b.type = 'button';
      b.onclick = () => { selS.value = s; fromI.value = from; toI.value = to; mode = 'stop'; [...modeRow.children].forEach((x) => x.classList.toggle('on', x.dataset.k === 'stop')); hintMode(); start(); };
      t.append(b);
      const per = el('input', 'qa-input'); per.type = 'number'; per.min = 1; per.max = 20; per.value = plan.perDay || 5; per.style.maxWidth = '90px';
      const savePer = el('button', 'qa-chip', 'احفظ عدد الآيات في اليوم'); savePer.type = 'button';
      savePer.onclick = () => { LS.set('plan', { perDay: Math.max(1, Math.min(20, +per.value || 5)), last: plan.last }); renderProg(); };
      const pr2 = el('div', 'qa-mbar'); pr2.append(per, savePer); t.append(pr2);
    }
    prog.append(t);
    if (keys.length) {
      const box = el('div', 'qa-plan');
      box.append(el('div', 'qa-pk', 'تقدمي لكل سورة'));
      keys.sort().slice(0, 40).forEach((k) => {
        const x = pr[k];
        const row = el('div', 'qa-pt', 'سورة ' + esc(S[x.s - 1][0]) + ' — وصلت لآية ' + x.a + ' · أفضل دقة ' + Math.round((x.best || 0) * 100) + '٪');
        box.append(row);
      });
      prog.append(box);
    }
  }

  // ====== شاشة التسميع ======
  const sTitle = el('div', 'qa-dh', '');
  const sSub = el('div', 'qa-hint', '');
  const ayBox = el('div', 'qa-tay');
  const nextBox = el('div', 'qa-tnext');
  const heard = el('div', 'qa-hint', '');
  const errBox = el('div', 'qa-acard'); errBox.hidden = true;
  const micB = el('button', 'qa-main', '🎙 اقرأ الآن'); micB.type = 'button';
  const typeB = el('button', 'qa-chip', 'اكتب بدل الميكروفون'); typeB.type = 'button';
  const ta = el('textarea', 'qa-input'); ta.rows = 3; ta.placeholder = 'اكتب محفوظك هنا ثم اضغط «صحّح»'; ta.hidden = true;
  const chk = el('button', 'qa-chip', 'صحّح'); chk.type = 'button'; chk.hidden = true;
  const stopB = el('button', 'qa-chip', 'إنهاء المقطع'); stopB.type = 'button';
  const ctlRow = el('div', 'qa-chips');
  ctlRow.append(micB, typeB, stopB);
  sess.append(sTitle, sSub, ayBox, nextBox, heard, errBox, ctlRow, ta, chk);

  // ====== شاشة النتيجة ======
  const resBox = el('div', '');
  res.append(resBox);

  p.append(setup, prog, sess, res);

  // ====== تشغيل الجلسة ======
  function clampRange() {
    const n = S[+selS.value - 1][1];
    const a = Math.max(1, Math.min(n, parseInt(fromI.value, 10) || 1));
    const b = Math.max(a, Math.min(n, parseInt(toI.value, 10) || a));
    fromI.value = a; toI.value = b;
    return [a, b];
  }
  selS.onchange = () => { fromI.value = 1; toI.value = Math.min(7, S[+selS.value - 1][1]); };

  function build() {
    const [a, b] = clampRange();
    surah = +selS.value; fromA = a; toA = b;
    ayahList = [];
    exp = [];
    for (let i = a; i <= b; i++) {
      ayahList.push(i);
      wordsOf(T[surah - 1][i - 1]).forEach((w) => exp.push({ w, k: normW(w), a: i }));
    }
    st = new Array(exp.length).fill(0);
    errs = []; spoken = ''; heardTxt = '';
    curAyah = a;
  }

  function start() {
    build();
    if (!exp.length) return;
    setup.hidden = true; prog.hidden = true; res.hidden = true; sess.hidden = false;
    errBox.hidden = true;
    sTitle.textContent = 'سورة ' + S[surah - 1][0];
    drawAyah();
    if (mode === 'sheikh') return sheikhTurn();
    if (micOK) startMic(); else { ta.hidden = false; chk.hidden = false; heard.textContent = 'الميكروفون غير متاح هنا. اكتب محفوظك في الصندوق ثم اضغط «صحّح».'; }
  }

  function drawAyah() {
    sSub.textContent = 'الآية ' + curAyah + ' من ' + toA + ' · الوضع: ' + (mode === 'cont' ? 'تسميع متصل' : mode === 'sheikh' ? 'مع الشيخ' : 'تصحيح فوري') + ' · التقدم ' + Math.round(okCount() / Math.max(1, exp.length) * 100) + '٪';
    const showAll = showWordsChk.firstChild.checked;
    ayBox.innerHTML = '';
    exp.forEach((x, i) => {
      if (x.a !== curAyah) return;
      const cls = st[i] === 1 ? 'tw-g' : st[i] === 2 ? 'tw-r' : (i === nextIdx() ? 'tw-cur' : 'tw-n');
      const sp = el('span', 'tw ' + cls, showAll || st[i] ? esc(x.w) : '﹏');
      if (st[i] === 2) sp.title = 'خطأ';
      ayBox.append(sp, document.createTextNode(' '));
    });
    const nxt = ayahList[ayahList.indexOf(curAyah) + 1];
    nextBox.innerHTML = '';
    if (nxt) {
      const b = el('button', 'qa-chip', 'إظهار الآية التالية (مخفية)'); b.type = 'button';
      b.onclick = () => { nextBox.innerHTML = ''; const t2 = el('div', 'qa-at', esc(T[surah - 1][nxt - 1])); nextBox.append(el('div', 'qa-ref', 'الآية ' + nxt), t2); };
      nextBox.append(b);
    }
  }
  const okCount = () => st.filter((x) => x === 1).length;
  const nextIdx = () => st.indexOf(0);

  function markError(i, kind, said) {
    if (i < exp.length) st[i] = 2;
    errs.push({ i, kind, said, want: i < exp.length ? exp[i].w : '', a: i < exp.length ? exp[i].a : curAyah });
  }

  function applyOps(ops, opts) {
    let firstBad = null;
    ops.forEach((o) => {
      if (o.t === 'ok') { if (st[o.e] === 0) st[o.e] = 1; }
      else {
        if (firstBad === null) firstBad = o;
        if (st[o.e] !== 1) markError(o.e, o.t, o.s || '');
      }
    });
    const endW = ops.length ? ops[ops.length - 1].e : -1;
    if (endW >= 0 && exp[endW]) curAyah = exp[endW].a;
    drawAyah();
    return firstBad;
  }

  function report(final) {
    const attempted = st.filter((x) => x !== 0).length;
    const total = attempted || exp.length;
    const ok = okCount();
    const acc = total ? ok / total : 0;
    sess.hidden = true;
    res.hidden = false;
    resBox.innerHTML = '';
    const grade = acc >= 0.98 ? 'ما شاء الله، تسميع متقن' : acc >= 0.9 ? 'كويس جدًا، فيه لخبطة بسيطة' : acc >= 0.7 ? 'محتاج مراجعة' : 'راجع المقطع تاني';
    resBox.append(el('div', 'qa-dh', 'نتيجة التسميع — ' + S[surah - 1][0]));
    const scope = (attempted && attempted < exp.length) ? ' (اتسمّع ' + attempted + ' من ' + exp.length + ' كلمة)' : '';
    resBox.append(el('div', 'qa-hint', 'الكلمات الصحيحة: ' + ok + ' من ' + total + scope + ' · الدقة: ' + Math.round(acc * 100) + '٪ · ' + grade));
    const bar = el('div', 'qa-bar'); const fill = el('i', ''); fill.style.width = Math.round(acc * 100) + '%'; bar.append(fill); resBox.append(bar);
    if (errs.length) {
      const list = el('div', 'qa-acard');
      list.append(el('div', 'qa-ref', 'الكلمات اللي اتلخبطت (' + errs.length + ')'));
      errs.slice(0, 40).forEach((e) => {
        const line = e.kind === 'sub' ? 'قلت «' + esc(e.said) + '» والصواب «' + esc(e.want) + '»'
          : e.kind === 'miss' ? 'نسيت «' + esc(e.want) + '»'
          : 'زدت كلمة «' + esc(e.said) + '»';
        list.append(el('div', 'qa-pt', '• ' + line + ' — آية ' + e.a));
      });
      resBox.append(list);
    } else {
      resBox.append(el('div', 'qa-hint', 'قراءة صحيحة بلا أخطاء.'));
    }
    // حفظ التقدم
    const pr = LS.get('progress', {});
    const lastOk = errs.length ? Math.max(0, errs[0].a - (errs[0].kind === 'miss' ? 1 : 0)) : toA;
    const prev = pr[surah] || { s: surah, a: fromA - 1, done: 0, best: 0 };
    pr[surah] = { s: surah, a: Math.max(prev.a, lastOk), done: (prev.done || 0) + 1, best: Math.max(prev.best || 0, acc), last: Date.now() };
    LS.set('progress', pr);

    const row = el('div', 'qa-chips');
    const again = el('button', 'qa-chip', 'أعد من آخر موضع صح'); again.type = 'button';
    again.onclick = () => {
      const idx = errs.length ? Math.max(0, errs[0].i - 1) : 0;
      const a = exp[idx] ? exp[idx].a : fromA;
      fromI.value = a; toI.value = toA; start();
    };
    const full = el('button', 'qa-chip', 'أعد المقطع من أوله'); full.type = 'button';
    full.onclick = () => { fromI.value = fromA; start(); };
    const back = el('button', 'qa-chip', 'رجوع للإعداد'); back.type = 'button';
    back.onclick = () => { res.hidden = true; sess.hidden = true; setup.hidden = false; prog.hidden = false; renderProg(); };
    row.append(again, full, back);
    if (acc >= 0.85) {
      const cert = el('button', 'qa-chip', '🎓 شهادة إتمام السورة'); cert.type = 'button';
      cert.onclick = () => certificate(acc);
      row.append(cert);
    }
    resBox.append(row);
  }

  // ====== الميكروفون ======
  function startMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { micOK = false; return; }
    try { if (rec) rec.abort(); } catch (e) {}
    rec = new SR();
    rec.lang = 'ar-SA'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    active = true;
    micB.textContent = '⏹ إيقاف الاستماع';
    heard.textContent = 'اقرأ الآن…';
    rec.onresult = (e) => {
      let interim = '';
      let gotFinal = false;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) { spoken += ' ' + t; gotFinal = true; } else interim += t;
      }
      heardTxt = (spoken + ' ' + interim).trim();
      heard.textContent = 'سمعت: ' + heardTxt;
      if (gotFinal) evaluate(false);
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        heard.textContent = 'لم يُسمح بالميكروفون. فعّل الإذن أو اكتب محفوظك بالأسفل.';
        micOK = false; active = false; micB.textContent = '🎙 اقرأ الآن'; ta.hidden = false; chk.hidden = false;
      } else if (e.error === 'network') heard.textContent = 'التعرف على الصوت محتاج إنترنت.';
    };
    rec.onend = () => { if (active) { try { rec.start(); } catch (e) {} } };
    try { rec.start(); } catch (e) { heard.textContent = 'تعذّر تشغيل الميكروفون.'; active = false; }
  }
  function stopMic() {
    active = false;
    try { if (rec) rec.stop(); } catch (e) {}
    micB.textContent = '🎙 اقرأ الآن';
  }

  // يقارن كل الكلام المسموع مع الكلمات من أول موضع لم يُقرأ
  function evaluate(fromText) {
    const sp = spokenWords(spoken);
    const from = Math.max(0, st.findIndex((x) => x !== 1));
    if (!sp.length) return;
    const r = align(sp, exp, 0);
    const bad = applyOps(r.ops);
    if (!bad) {
      const done = st.every((x) => x === 1);
      if (done) { stopMic(); report(true); }
      return;
    }
    if (mode === 'stop') {
      stopMic();
      showError(bad);
    } else {
      // متصل: نكمل، ونمسح الكلام المسموع لحد آخر كلمة اتظبطت
      spoken = '';
    }
  }

  function showError(bad) {
    const ex = exp[Math.min(bad.e, exp.length - 1)];
    errBox.hidden = false;
    errBox.innerHTML = '';
    errBox.append(el('div', 'qa-ref', 'آية ' + ex.a + ' — توقفت عند أول خطأ'));
    errBox.append(el('div', 'qa-r', bad.t === 'sub' ? 'قلت «' + esc(bad.s) + '» والصواب «' + esc(ex.w) + '»'
      : bad.t === 'miss' ? 'نسيت «' + esc(ex.w) + '»' : 'زدت كلمة «' + esc(bad.s) + '» — التالي «' + esc(ex.w) + '»'));
    errBox.append(el('div', 'qa-at', esc(T[surah - 1][ex.a - 1])));
    const row = el('div', 'qa-chips');
    const b1 = el('button', 'qa-chip', 'كانت صحيحة، كمّل'); b1.type = 'button';
    b1.onclick = () => {
      if (bad.t === 'extra') { spoken = spokenWords(spoken).filter((w) => w !== bad.s).join(' '); }
      else st[bad.e] = 1;
      errs = errs.filter((e) => e.i !== bad.e);
      errBox.hidden = true; drawAyah();
      spoken = ''; startMic();
    };
    const b2 = el('button', 'qa-chip', 'أعد من آخر موضع صح'); b2.type = 'button';
    b2.onclick = () => {
      const idx = Math.max(0, bad.e - 1);
      errBox.hidden = true; stopMic();
      spoken = ''; st = st.map((x, i) => (i < idx ? 1 : 0)); drawAyah(); startMic();
    };
    const b3 = el('button', 'qa-chip', 'أنهِ وأرني النتيجة'); b3.type = 'button';
    b3.onclick = () => { errBox.hidden = true; stopMic(); report(true); };
    row.append(b1, b2, b3);
    errBox.append(row);
  }

  // ====== نمط الشيخ ======
  async function sheikhTurn() {
    const idx = ayahList.indexOf(curAyah);
    const folder = (E && E[+selE.value]) ? E[+selE.value][1] : null;
    if (!folder) { heard.textContent = 'اختر صوت الشيخ أولًا.'; return; }
    if (idx > 0) {
      const prev = ayahList[idx - 1];
      heard.textContent = 'الشيخ يقرأ الآية ' + prev + '…';
      au.src = ayahUrl(folder, surah, prev);
      try { await au.play(); } catch (e) {}
      await new Promise((r) => { au.onended = r; });
    }
    heard.textContent = 'دورك: اقرأ الآية ' + curAyah;
    spoken = '';
    startMic();
    const done = () => {
      const nxt = ayahList[ayahList.indexOf(curAyah) + 1];
      if (nxt) { curAyah = nxt; drawAyah(); sheikhTurn(); } else { stopMic(); report(true); }
    };
    const watch = setInterval(() => {
      const i0 = exp.findIndex((x) => x.a === curAyah);
      let i1 = i0; while (i1 < exp.length && exp[i1].a === curAyah) i1++;
      if (i0 >= 0 && st.slice(i0, i1).every((x) => x === 1)) { clearInterval(watch); stopMic(); done(); }
    }, 500);
    // توقيف المراقبة لو المستخدم أنهى يدويًا
    const oldStop = stopB.onclick;
    stopB.onclick = () => { clearInterval(watch); if (oldStop) oldStop(); };
  }

  // ====== أزرار ======
  startB.onclick = () => start();
  stopB.onclick = () => { stopMic(); if (spoken.trim()) report(true); else { sess.hidden = true; setup.hidden = false; prog.hidden = false; renderProg(); } };
  micB.onclick = () => { if (active) { stopMic(); evaluate(false); } else { spoken = ''; startMic(); } };
  typeB.onclick = () => { const show = ta.hidden; ta.hidden = !show; chk.hidden = !show; if (show) ta.focus(); };
  chk.onclick = () => { spoken = ta.value; evaluate(true); };

  // ====== الشهادة ======
  async function certificate(acc) {
    const W = 1080, H = 1350;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#0f5132'; g.lineWidth = 14; g.strokeRect(40, 40, W - 80, H - 80);
    g.strokeStyle = '#c9a227'; g.lineWidth = 3; g.strokeRect(64, 64, W - 128, H - 128);
    g.fillStyle = '#0f5132'; g.textAlign = 'center';
    g.font = 'bold 58px Amiri, serif'; g.fillText('شهادة إتمام سورة', W / 2, 230);
    g.fillStyle = '#14271d'; g.font = 'bold 84px Amiri, serif';
    g.fillText('سورة ' + S[surah - 1][0], W / 2, 400);
    g.font = '38px Amiri, serif'; g.fillStyle = '#555';
    g.fillText('بعد تسميع كامل من الغيب', W / 2, 480);
    g.font = 'bold 46px Amiri, serif'; g.fillStyle = '#0f5132';
    g.fillText('بدقة ' + Math.round(acc * 100) + '٪', W / 2, 580);
    g.font = '34px Amiri, serif'; g.fillStyle = '#555';
    const d = new Date();
    g.fillText(d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }), W / 2, 660);
    g.strokeStyle = '#c9a227'; g.lineWidth = 2; g.beginPath(); g.moveTo(200, 720); g.lineTo(W - 200, 720); g.stroke();
    g.font = '30px Amiri, serif'; g.fillStyle = '#14271d';
    const line = '﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّذَّكِرٍ ﴾';
    g.fillText(line, W / 2, 800);
    g.font = '26px Amiri, serif'; g.fillStyle = '#7a7967';
    g.fillText('تطبيق تلاوات القرآن الكريم', W / 2, H - 130);
    const url = cv.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url; a.download = 'شهادة-' + S[surah - 1][0] + '.png';
    document.body.append(a); a.click(); a.remove();
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], 'certificate.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'شهادة إتمام سورة' });
    } catch (e) {}
  }

  // ---------- تشغيل ----------
  renderProg();
  p.append(el('div', 'qa-hint', ''));
  return { start, report };
}
