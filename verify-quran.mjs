#!/usr/bin/env node
// يتحقق أن نص القرآن داخل data.json مطابق حرفًا بحرف للمصدر الموثّق في sources/quran-uthmani.txt
// (تنزيل — الرسم العثماني، رواية حفص عن عاصم).
//
// التشغيل:  node scripts/verify-quran.mjs
// يطبع عدد الآيات المقارنة وعدد الفروق، ويخرج بكود 1 لو فيه أي فرق.
//
// التحويل الوحيد المسموح: المصدر يضع البسملة في أول آية من كل سورة (عدا الفاتحة والتوبة)،
// والتطبيق يعرض البسملة منفصلة، فتُحذف البسملة من أول آية فقط. لا يُغيَّر أي حرف آخر.
import { readFileSync } from 'node:fs';

const SRC = new URL('./quran-uthmani.txt', import.meta.url);
const DATA = new URL('./data.json', import.meta.url);

const BASMALA_WORDS = 4;

const canon = (t) =>
  t.replace(/\u0670/g, '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0640]/g, '')
    .replace(/[\u200C-\u200F\uFEFF]/g, '')
    .replace(/[\u0671\u0672\u0673\u0623\u0625\u0622]/g, 'ا')
    .replace(/\s+/g, ' ')
    .trim();

const raw = readFileSync(SRC, 'utf8');
const src = new Map();
for (const line of raw.split('\n')) {
  if (!line || line.startsWith('#') || line.startsWith('$$')) continue;
  const [s, a, ...rest] = line.split('|');
  if (!rest.length) continue;
  src.set(`${+s}:${+a}`, rest.join('|'));
}

const data = JSON.parse(readFileSync(DATA, 'utf8'));
const S = data.S, T = data.T;

// البسملة كما هي في المصدر: أول آية من الفاتحة
const basmala = src.get('1:1').split(' ').map(canon);
const stripBasmala = (surah, text) => {
  if (surah < 2) return text;
  const w = text.split(' ');
  if (w.length <= BASMALA_WORDS) return text;
  const head = w.slice(0, BASMALA_WORDS).map(canon);
  return head.every((x, i) => x === basmala[i]) ? w.slice(BASMALA_WORDS).join(' ') : text;
};

let compared = 0, exact = 0;
const diffs = [];
for (let s = 1; s <= 114; s++) {
  const n = S[s - 1][1];
  if (T[s - 1].length !== n) {
    diffs.push({ ref: `${s}:count`, got: `${T[s - 1].length} آية`, want: `${n} آية` });
  }
  for (let a = 1; a <= n; a++) {
    const want = stripBasmala(s, src.get(`${s}:${a}`) ?? '');
    const got = T[s - 1][a - 1] ?? '';
    compared++;
    if (got === want) exact++;
    else diffs.push({ ref: `${s}:${a}`, got, want });
  }
}

console.log(`المصدر: quran-uthmani.txt (Tanzil — الرسم العثماني، حفص عن عاصم)`);
console.log(`آيات المصدر: ${src.size} · آيات التطبيق: ${compared}`);
console.log(`مطابقة حرف بحرف: ${exact}/${compared}`);
if (diffs.length) {
  console.log(`فروق: ${diffs.length}`);
  for (const d of diffs.slice(0, 20)) {
    console.log(`  ${d.ref}\n    التطبيق: ${d.got}\n    المصدر:  ${d.want}`);
  }
  process.exit(1);
}
console.log('لا فروق: النص مطابق للمصدر بالكامل.');
