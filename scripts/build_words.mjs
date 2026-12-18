// Builds data/words.json (6000 unique headwords) from open word-list sources.
// Sources:
//   - Oxford3000 / Oxford5000 word lists from RealKai42/qwerty-learner (public dicts folder)
//   - COCA word frequency list (coca20000, same repo) for the final frequency-ranked supplement
//   - KyleBing/english-vocabulary (BSD-3-Clause) for structured meanings, example sentences and phrases
//   - ismartcoding/endict for the availability of human US/UK word recordings (optional playback)
// Usage: node scripts/build_words.mjs <source-data-dir> <output-json>
import fs from 'node:fs';
import path from 'node:path';

const srcDir = process.argv[2] || path.join(import.meta.dirname, '..', '..', '.tmp', 'worddata');
const outFile = process.argv[3] || path.join(import.meta.dirname, '..', 'data', 'words.json');
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(srcDir, name), 'utf8'));
const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

const O3 = readJson('Oxford3000.json');
const O5 = readJson('Oxford5000.json');
const coca = readJson('coca20000.json');
const common = readJson('common5000.json');
const audioFlags = JSON.parse(fs.readFileSync(path.join(srcDir, '_audioflags.json'), 'utf8'));

// Merge every KyleBing dictionary we downloaded into one bag per word.
const kyle = new Map();
for (const f of fs.readdirSync(srcDir).filter(f => /^kv-.+\.jsonl$/.test(f))) {
  for (const line of fs.readFileSync(path.join(srcDir, f), 'utf8').trim().split(/\r?\n/)) {
    let o; try { o = JSON.parse(line); } catch { continue; }
    if (!o.word) continue;
    const k = o.word.toLowerCase();
    let e = kyle.get(k);
    if (!e) { e = { translations: o.translations || [], phrases: o.phrases || [], sentences: [], us: o.us || '', uk: o.uk || '' }; kyle.set(k, e); }
    if (!e.us && o.us) e.us = o.us;
    if (!e.uk && o.uk) e.uk = o.uk;
    if (!e.translations.length && o.translations?.length) e.translations = o.translations;
    if (!e.phrases.length && o.phrases?.length) e.phrases = o.phrases;
    for (const s of o.sentences || []) if (s.sentence) e.sentences.push(s);
  }
}

// Fallback resources for natural example sentences.
let essential = new Map();
try {
  const es = JSON.parse(fs.readFileSync(path.join(srcDir, 'essential4000-sentence.json'), 'utf8'));
  essential = new Map(es.map(x => [(x.name || '').toLowerCase(), (x.trans && x.trans[0]) || '']));
} catch { /* optional */ }
let tatoeba = new Map();
try {
  const wanted = new Set();
  for (const arr of [O3, O5, coca]) for (const e of arr) wanted.add(clean(e.name).toLowerCase());
  for (const line of fs.readFileSync(path.join(srcDir, 'tatoeba', 'cmn.txt'), 'utf8').split(/\r?\n/)) {
    const p = line.split('\t'); if (p.length < 2) continue;
    const en = p[0].trim(), zh = p[1].trim();
    if (!/^[A-Z]/.test(en) || !/[.!?]$/.test(en) || en.length < 12 || en.length > 120) continue;
    for (const t of en.toLowerCase().match(/[a-z']+/g) || []) if (wanted.has(t) && !tatoeba.has(t)) tatoeba.set(t, { en, zh });
  }
} catch { /* optional */ }

const seen = new Set();
const picked = [];
const add = (arr, source) => {
  for (const e of arr) {
    const w = clean(e.name).toLowerCase();
    if (!/^[a-z]{2,}$/.test(w) || seen.has(w)) continue;
    seen.add(w);
    picked.push({ word: w, raw: e, source });
    if (picked.length >= 6000) return true;
  }
  return false;
};
add(O3, 'core');
if (picked.length < 6000) add(O5, 'core');
if (picked.length < 6000) {
  for (const e of coca) {
    const w = clean(e.name).toLowerCase();
    if (!/^[a-z]{3,}$/.test(w) || seen.has(w)) continue;
    seen.add(w);
    picked.push({ word: w, raw: e, source: 'plus' });
    if (picked.length >= 6000) break;
  }
}
if (picked.length !== 6000) throw new Error('expected 6000 words, got ' + picked.length);

const STRIP_NOTE = /^(时态|名\s*词|副\s*词|形容词|动词|过去式|过去分词|现在分词|第三人称|比较级|最高级|名 词|副 词|形容词|过去 式)/;
function meaningLines(raw, ky) {
  const out = [];
  if (ky && ky.translations?.length) {
    for (const t of ky.translations.slice(0, 4)) {
      const z = clean(t.translation); if (!z) continue;
      const p = clean(t.type);
      out.push(p ? `${p}. ${z}` : z);
    }
  }
  if (!out.length) {
    for (const line of raw.trans || []) {
      const s = clean(line);
      if (!s || STRIP_NOTE.test(s)) continue;
      out.push(s);
    }
  }
  if (!out.length) {
    const cm = common.find(x => x.name.toLowerCase() === raw.name?.toLowerCase());
    for (const line of cm?.trans || []) { const s = clean(line); if (s) out.push(s); }
  }
  return [...new Set(out)].slice(0, 4);
}

function pickSentence(ky, word) {
  const looksGood = (en) => {
    en = clean(en);
    if (en.length < 12 || en.length > 130) return false;
    if (/[=()\[\]]/.test(en)) return false;                 // dictionary gloss fragments
    if (!/^[A-Z0-9"']/.test(en)) return false;              // capitalised sentence start
    if (!/[.!?]["']?$/.test(en)) return false;              // complete sentence with an ending
    if (en.split(/\s+/).length < 3) return false;
    return new RegExp('\\b' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(en);
  };
  let best = null, bestScore = -1e9;
  const seen = new Set();
  for (const s of ky?.sentences || []) {
    let en = clean(s.sentence).replace(/[’‘]/g, "'"), zh = clean(s.translation);
    if (!en || !zh || seen.has(en) || !looksGood(en)) continue;
    seen.add(en);
    const score = 100 - Math.abs(en.length - 52);
    if (score > bestScore) { bestScore = score; best = { en, zh }; }
  }
  if (best) return best;
  const es = essential.get(word);
  if (es && looksGood(es)) return { en: clean(es), zh: '' };
  const tat = tatoeba.get(word);
  if (tat) return { en: clean(tat.en), zh: clean(tat.zh) };
  return null;
}

const words = picked.map(({ word, raw, source }) => {
  const ky = kyle.get(word);
  let us = clean(raw.usphone || raw.us || ky?.us || '');
  let uk = clean(raw.ukphone || raw.uk || ky?.uk || '');
  us = us.replace(/^\/|\/$/g, ''); uk = uk.replace(/^\/|\/$/g, '');
  const t = meaningLines(raw, ky);
  const ex = pickSentence(ky, word);
  const phrases = (ky?.phrases || []).filter(p => p.phrase && p.translation).slice(0, 3)
    .map(p => [clean(p.phrase), clean(p.translation)]);
  return {
    w: word,
    us, uk, t,
    ex: ex ? ex.en : '',
    ez: ex ? ex.zh : '',
    ph: phrases,
    a: audioFlags[word] || 0,
    s: source,
  };
});
words.sort((a, b) => a.w.localeCompare(b.w));

// 词库内部仍按下标稳定存储（保护已有学习进度），但另存一份洗牌后的学习/展示顺序。
// 固定种子的 Fisher–Yates：每次构建结果一致，列表既不是 A→Z，也不是倒序。
let seed = 19861219;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const order = words.map((_, i) => i);
for (let i = order.length - 1; i > 0; i--) {
  const j = Math.floor(rnd() * (i + 1));
  const t = order[i]; order[i] = order[j]; order[j] = t;
}

const payload = {
  meta: {
    count: words.length,
    title: '鲸词 · 6000 核心词',
    generated: new Date().toISOString(),
    audioBase: 'https://cdn.jsdelivr.net/gh/ismartcoding/endict@main/audio/',
    sources: [
      'Oxford3000 / Oxford5000 lists (RealKai42/qwerty-learner)',
      'COCA frequency list (coca20000)',
      'KyleBing/english-vocabulary (BSD-3-Clause): meanings, examples, phrases',
      'ismartcoding/endict: US/UK pronunciation recordings',
    ],
  },
  order,
  words,
};

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(payload));
const size = fs.statSync(outFile).size;
console.log('wrote', outFile, 'words', words.length, 'bytes', size);
console.log('examples', words.filter(w => w.ex).length, 'with sound', words.filter(w => w.a & 1).length,
  'core', words.filter(w => w.s === 'core').length, 'plus', words.filter(w => w.s === 'plus').length);
console.log('shuffled order head:', order.slice(0, 12).map(i => words[i].w).join(', '));
console.log('sample:', JSON.stringify(words.slice(0, 2), null, 1).slice(0, 1600));
