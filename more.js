// more.js — متشابهات + مراجعة سريعة ٥ دقايق
const norm = (s) => String(s || '')
  .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DF-\u06E8]/g, '')
  .replace(/[\u0671\u0623\u0625\u0622]/g, 'ا')
  .replace(/[\u0649\u0626]/g, 'ي').replace(/\u0624/g, 'و').replace(/\u0629/g, 'ه').replace(/\u0621/g, '')
  .replace(/\s+/g, ' ').trim();

const shuffle = (a) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

// ====== متشابهات ======
export function initMutashabihat(p, ctx) {
  const { S, T, el, esc } = ctx;
  let G = null;
  const head = el('div', 'qa-hint', 'آيات يتشابه لفظها في القرآن. التطبيق يعرض عليك آية ويطلب منك السورة، والخيارات كلها من الآيات المتشابهة معها — عشان تفرّق بينهم.');
  const startB = el('button', 'qa-main', 'ابدأ تدريب المتشابهات'); startB.type = 'button';
  const box = el('div', '');
  const note = el('div', 'qa-hint', '');
  p.append(head, startB, note, box);

  async function load() {
    if (G) return G;
    try { G = await (await fetch('mutashabihat.json')).json(); } catch (e) { G = { groups: [] }; }
    return G;
  }

  startB.onclick = async () => {
    const data = await load();
    const groups = (data.groups || []).filter((g) => g.length >= 2);
    if (!groups.length) { note.textContent = 'ملف المتشابهات مش متاح دلوقتي. جرّب تاني بعد شوية.'; return; }
    box.innerHTML = '';
    note.textContent = '';
    let i = 0, score = 0;
    const qs = shuffle(groups).slice(0, 10);
    function show() {
      box.innerHTML = '';
      if (i >= qs.length) return done();
      const g = qs[i];
      const target = g[Math.floor(Math.random() * g.length)];
      const sameSurah = g.filter((x) => x[0] === target[0] && x[1] !== target[1]);
      const opts = shuffle([target[0], ...shuffle(g.filter((x) => x[0] !== target[0]).map((x) => x[0])).slice(0, 3)]);
      box.append(el('div', 'qa-pk', 'السؤال ' + (i + 1) + ' من ' + qs.length));
      box.append(el('div', 'qa-qq', 'في أي سورة هذه الآية؟'));
      box.append(el('div', 'qa-acard qa-at', esc(T[target[0] - 1][target[1] - 1]) + ' <span class="qa-n">﴿' + target[1] + '﴾</span>'));
      const ob = el('div', 'qa-opts');
      const fb = el('div', 'qa-fb'); fb.hidden = true;
      const nx = el('button', 'qa-main', 'التالي'); nx.type = 'button'; nx.hidden = true;
      opts.forEach((s) => {
        const b = el('button', 'qa-opt', esc(S[s - 1][0])); b.type = 'button';
        b.onclick = () => {
          [...ob.children].forEach((x) => { x.disabled = true; });
          if (s === target[0]) { b.classList.add('ok'); score++; } else b.classList.add('bad');
          [...ob.children].forEach((x) => { if (x.textContent === S[target[0] - 1][0]) x.classList.add('ok'); });
          fb.hidden = false;
          const sims = g.filter((x) => !(x[0] === target[0] && x[1] === target[1]));
          fb.innerHTML = (s === target[0] ? '<b class="g">صحيح</b>' : '<b class="r">خطأ</b>') +
            '<div>الصواب: سورة ' + esc(S[target[0] - 1][0]) + ' · آية ' + target[1] + '</div>' +
            (sims.length ? '<div class="qa-hint">الآيات المتشابهة معها: ' + sims.slice(0, 4).map((x) => esc(S[x[0] - 1][0]) + ' ' + x[1]).join(' · ') + '</div>' : '') +
            (sameSurah.length ? '<div class="qa-hint">وفي نفس السورة كمان: آية ' + sameSurah.map((x) => x[1]).join('، ') + '</div>' : '');
          nx.hidden = false;
        };
        ob.append(b);
      });
      box.append(ob, fb, nx);
      nx.onclick = () => { i++; show(); };
    }
    function done() {
      box.innerHTML = '';
      box.append(el('div', 'qa-score', score + ' / ' + qs.length));
      box.append(el('div', 'qa-hint', score === qs.length ? 'ما شاء الله، بتفرّق بين المتشابهات كويس.' : 'كرّر التدريب على المتشابهات، دي أكتر حاجة بتلخبط الحفظ.'));
      const again = el('button', 'qa-main', 'جولة جديدة'); again.type = 'button'; again.onclick = () => startB.onclick();
      box.append(again);
    }
    show();
  };
}

// ====== مراجعة سريعة ٥ دقايق ======
export function initQuickReview(p, ctx) {
  const { S, T, el, esc } = ctx;
  const head = el('div', 'qa-hint', '١٠ أسئلة في ٥ دقايق من السور اللي بدأت تسمّعها. الأسئلة من حفظك: إكمال الآية اللي بعدها، وتمييز الآيات المتشابهة.');
  const startB = el('button', 'qa-main', 'ابدأ المراجعة (٥ دقايق)'); startB.type = 'button';
  const box = el('div', '');
  const prog = el('div', 'qa-hint', '');
  p.append(head, prog, startB, box);

  function progressSurahs() {
    let pr = {};
    try { pr = JSON.parse(localStorage.getItem('qa-tasmee-progress') || '{}'); } catch (e) {}
    return Object.keys(pr).map((k) => +k).filter((s) => s >= 1 && s <= 114);
  }

  startB.onclick = () => {
    const mine = progressSurahs();
    box.innerHTML = '';
    const pool = mine.length ? mine : [];
    if (!pool.length) {
      prog.innerHTML = 'لسه مافيش سور في سجل التسميع. ابدأ بتسميع مقطع صغير من «تسميع» الأول، وبعدها المراجعة هتسحب منه.';
      return;
    }
    prog.textContent = '';
    const qs = [];
    const seen = new Set();
    let guard = 0;
    while (qs.length < 10 && guard++ < 400) {
      const s = pool[Math.floor(Math.random() * pool.length)];
      const n = S[s - 1][1];
      if (n < 3) continue;
      const a = 1 + Math.floor(Math.random() * (n - 1));
      const key = s + ':' + a;
      if (seen.has(key)) continue;
      seen.add(key);
      const answer = T[s - 1][a];
      const opts = [answer];
      let g2 = 0;
      while (opts.length < 4 && g2++ < 60) {
        const b = 1 + Math.floor(Math.random() * n);
        const cand = T[s - 1][b - 1];
        if (b !== a && cand && !opts.includes(cand)) opts.push(cand);
      }
      if (opts.length < 3) continue;
      qs.push({ q: 'الآية اللي بعد «' + T[s - 1][a - 1] + '» في سورة ' + S[s - 1][0] + '؟', opts: shuffle(opts), ans: answer, s, a: a + 1 });
    }
    if (!qs.length) { prog.textContent = 'مقدرتش أجهز أسئلة من السور المسجلة. جرّب سورة أطول.'; return; }
    let i = 0, score = 0;
    const timer = el('div', 'qa-pk', '');
    const t0 = Date.now();
    const iv = setInterval(() => {
      const left = 300 - Math.floor((Date.now() - t0) / 1000);
      timer.textContent = 'الوقت: ' + Math.max(0, Math.floor(left / 60)) + ':' + String(Math.max(0, left % 60)).padStart(2, '0');
      if (left <= 0) { clearInterval(iv); done(); }
    }, 1000);
    function show() {
      box.innerHTML = '';
      if (i >= qs.length) return done();
      const q = qs[i];
      box.append(timer);
      box.append(el('div', 'qa-pk', 'السؤال ' + (i + 1) + ' من ' + qs.length));
      box.append(el('div', 'qa-qq', esc(q.q)));
      const ob = el('div', 'qa-opts');
      const nx = el('button', 'qa-main', i + 1 < qs.length ? 'التالي' : 'النتيجة'); nx.type = 'button'; nx.hidden = true;
      q.opts.forEach((o) => {
        const b = el('button', 'qa-opt', esc(o)); b.type = 'button';
        b.onclick = () => {
          [...ob.children].forEach((x) => { x.disabled = true; if (x.textContent === q.ans) x.classList.add('ok'); });
          if (o === q.ans) score++; else b.classList.add('bad');
          nx.hidden = false;
        };
        ob.append(b);
      });
      box.append(ob, nx);
      nx.onclick = () => { i++; show(); };
    }
    function done() {
      clearInterval(iv);
      box.innerHTML = '';
      box.append(el('div', 'qa-score', score + ' / ' + qs.length));
      box.append(el('div', 'qa-hint', 'خلصت في ' + Math.round((Date.now() - t0) / 1000) + ' ثانية.'));
      const again = el('button', 'qa-main', 'مراجعة تانية'); again.type = 'button'; again.onclick = () => startB.onclick();
      box.append(again);
    }
    show();
  };
}
