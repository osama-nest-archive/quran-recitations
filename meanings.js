// meanings.js — معاني الكلمات: طبقة عرض من معاجم عربية موثّقة (مش تفسير)
let DATA = null;
let LOADING = null;

export function loadMeanings() {
  if (DATA) return Promise.resolve(DATA);
  if (!LOADING) {
    LOADING = fetch('meanings.json').then((r) => r.json()).then((j) => (DATA = j)).catch(() => null);
  }
  return LOADING;
}

export function normWord(s) {
  return String(s || '')
    .replace(/\u0670/g, '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0640\u06DF-\u06E8\u06E1\u06E2]/g, '')
    .replace(/[\u200C-\u200F\uFEFF]/g, '')
    .replace(/[\u0671\u0623\u0625\u0622]/g, 'ا')
    .replace(/\u0649/g, 'ي').replace(/\u0626/g, 'ي').replace(/\u0624/g, 'و').replace(/\u0621/g, '').replace(/\u0629/g, 'ه')
    .replace(/[^\u0621-\u064A]/g, '');
}

export function lookup(word) {
  if (!DATA) return null;
  const k = normWord(word);
  if (!k) return null;
  const head = DATA.words[k];
  if (!head) return null;
  const e = DATA.roots[head];
  if (!e) return null;
  return { head, text: e.d, source: e.s, lemma: e.l };
}

// ورقة سفلية بمعنى الكلمة
export function openWordSheet(o) {
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const old = document.getElementById('qa-msheet');
  if (old) old.remove();
  const wrap = el('div', 'qa-sheet-wrap'); wrap.id = 'qa-msheet';
  const sheet = el('div', 'qa-sheet');
  const close = el('button', 'qa-sheet-x', '✕'); close.type = 'button';
  close.onclick = () => wrap.remove();
  wrap.onclick = (ev) => { if (ev.target === wrap) wrap.remove(); };
  sheet.append(close);
  sheet.append(el('div', 'qa-sheet-w', esc(o.word)));
  const m = lookup(o.word);
  if (m) {
    sheet.append(el('div', 'qa-sheet-d', esc(m.text)));
    sheet.append(el('div', 'qa-sheet-s', 'المعنى من «' + esc(m.source) + '» · مادة «' + esc(m.head) + '»'));
  } else {
    sheet.append(el('div', 'qa-sheet-d', 'المعنى مش متوفر لهذه الكلمة في المعاجم المضمّنة لحد الآن.'));
  }
  sheet.append(el('div', 'qa-sheet-n', 'دي معاني كلمات من معاجم عربية، مش تفسير، ومش منسوبة لكتاب تفسير أو عالم.'));
  if (o.ayahText) {
    const box = el('div', 'qa-sheet-ay', esc(o.ayahText) + ' <span class="qa-n">﴿' + o.ayah + '﴾</span>');
    sheet.append(el('div', 'qa-sheet-ref', 'سورة ' + esc(o.surahName) + ' · آية ' + o.ayah), box);
  }
  const row = el('div', 'qa-chips');
  if (o.onBookmark) {
    const b = el('button', 'qa-chip', 'علّم موضعي هنا'); b.type = 'button';
    b.onclick = () => { o.onBookmark(); wrap.remove(); };
    row.append(b);
  }
  if (o.onPlay) {
    const b = el('button', 'qa-chip', '▶ شغّل الآية'); b.type = 'button';
    b.onclick = () => { o.onPlay(); wrap.remove(); };
    row.append(b);
  }
  if (row.children.length) sheet.append(row);
  wrap.append(sheet);
  document.body.append(wrap);
  requestAnimationFrame(() => wrap.classList.add('on'));
}
