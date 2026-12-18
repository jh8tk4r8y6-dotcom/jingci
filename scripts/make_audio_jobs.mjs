// 生成 Edge TTS 配音任务清单：48 句口语 + 36 条语法例句 + 700 个缺录音单词（美/英）。
// Usage: node scripts/make_audio_jobs.mjs <out.json>
import fs from 'node:fs';
import { SPEAKING_PACKS } from '../src/speaking.js';
import { GRAMMAR } from '../src/grammar.js';

const out = process.argv[2] || 'audio_jobs.json';
const jobs = [];

// 每个口语场景固定一种人格化音色（6 个不同声音）
for (const p of SPEAKING_PACKS) {
  p.sentences.forEach((s, i) => jobs.push({
    out: `audio/speaking/${p.id}-${i}.mp3`, text: s.en, voice: p.voiceId, rate: '-4%',
  }));
}

// 语法例句轮流使用同一组 6 个神经语音，避免“机器播报”的单一声线
const voices = ['en-US-AvaMultilingualNeural', 'en-US-AndrewMultilingualNeural', 'en-US-EmmaMultilingualNeural', 'en-US-BrianMultilingualNeural', 'en-GB-HollieNeural', 'en-GB-OliverNeural'];
GRAMMAR.forEach((g, gi) => g.examples.forEach((ex, ei) => jobs.push({
  out: `audio/grammar/${g.id}-${ei}.mp3`, text: ex.en, voice: voices[(gi + ei) % voices.length], rate: '-4%',
})));

// 5300 个词已有 endict 真人录音；为其余 700 个词生成美/英神经语音兜底。
const data = JSON.parse(fs.readFileSync(new URL('../data/words.json', import.meta.url), 'utf8'));
const missing = data.words.filter(w => !(w.a & 1) || !(w.a & 2));
const safeWordFile = (w) => /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(w) ? w + '_' : w;
for (const w of missing) {
  jobs.push({ out: `audio/words/us/${safeWordFile(w.w)}.mp3`, text: w.w, voice: 'en-US-AvaMultilingualNeural', rate: '-4%' });
  jobs.push({ out: `audio/words/uk/${safeWordFile(w.w)}.mp3`, text: w.w, voice: 'en-GB-HollieNeural', rate: '-4%' });
}

fs.writeFileSync(out, JSON.stringify(jobs));
console.log('jobs', jobs.length, '→', out, '| missing words', missing.length);
