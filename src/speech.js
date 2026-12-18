// 鲸词 · 发音：美/英真人录音（jsDelivr），失败时自动退回系统语音合成
let currentAudio = null;

export function stopAudio() {
  if (currentAudio) { try { currentAudio.pause(); currentAudio.currentTime = 0; } catch (e) {} currentAudio = null; }
  try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
}

function assetBase() { return window.__JINGCI_BASE__ || './'; }

// Windows 不允许把 CON/PRN/AUX/NUL/COM1… 当普通文件名；打包时给这些词的文件名加下划线。
export function safeWordFile(word) {
  return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(word) ? word + '_' : word;
}

function pickVoice(accent) {
  if (!window.speechSynthesis) return null;
  const lang = accent === 'uk' ? 'en-GB' : 'en-US';
  let vs = window.speechSynthesis.getVoices() || [];
  let hit = vs.filter(v => (v.lang || '').replace('_', '-').toLowerCase().startsWith(lang.toLowerCase()));
  if (!hit.length) hit = vs.filter(v => /^en/i.test(v.lang || ''));
  if (!hit.length) return null;
  const prefer = accent === 'uk' ? /Daniel|Kate|Serena|Sonia|Libby|Google UK/i : /Samantha|Alex|Aaron|Google US|Google US English/i;
  return hit.find(v => prefer.test(v.name)) || hit[0];
}

export function speakText(text, opts = {}) {
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return false;
  try {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = opts.accent === 'uk' ? 'en-GB' : 'en-US';
    u.rate = opts.rate || 1;
    u.pitch = 1;
    const v = pickVoice(opts.accent);
    if (v) u.voice = v;
    synth.speak(u);
    return true;
  } catch (e) { return false; }
}

function fallbackSpeech(word, accent, rate) {
  // 等 voiceschanged 一点点，某些 iOS 版本首次获取不到 voice
  try { window.speechSynthesis && window.speechSynthesis.getVoices(); } catch (e) {}
  speakText(word, { accent, rate });
}

// 播放打包好的神经网络示范音频（口语 / 语法例句），失败时自动退回到 speechSynthesis。
export function playAudioFile(path, opts = {}) {
  stopAudio();
  if (!window.Audio) { speakText(opts.fallbackText || '', opts); return; }
  const url = /^https?:/i.test(path) ? path : assetBase() + path;
  const a = new Audio(url); currentAudio = a;
  a.preload = 'auto';
  try { a.playbackRate = opts.rate || 1; } catch (e) {}
  let fell = false;
  const fallback = () => {
    if (fell || currentAudio !== a) return;
    fell = true; try { a.pause(); } catch (e) {}
    if (opts.fallbackText) fallbackSpeech(opts.fallbackText, opts.accent || 'us', opts.fallbackRate || opts.rate || 1);
  };
  a.onerror = fallback;
  const timer = setTimeout(() => { if (currentAudio === a && !fell && a.readyState < 2) { try { a.pause(); } catch (e) {} fallback(); } }, 2200);
  a.onplaying = () => clearTimeout(timer);
  try { const p = a.play(); if (p && p.catch) p.catch(fallback); } catch (e) { fallback(); }
}

/**
 * 播放单词发音。audioFlag: 1 = 有美音录音，2 = 有英音录音（endict 真人录音）。
 * 5300 个有真人录音的词用录音；其余 700 个词用预先生成的神经网络音频（audio/words）。
 * 任何音频加载失败才会退回 speechSynthesis。
 */
export function playWord(word, accent = 'us', audioFlag = 0, rate = 1) {
  stopAudio();
  const bit = accent === 'uk' ? 2 : 1;
  if (window.Audio) {
    const url = (audioFlag & bit)
      ? (window.__JINGCI_AUDIO_BASE__ || 'https://cdn.jsdelivr.net/gh/ismartcoding/endict@main/audio/') + accent + '/' + encodeURIComponent(word) + '.mp3'
      : assetBase() + 'audio/words/' + accent + '/' + encodeURIComponent(safeWordFile(word)) + '.mp3';
    const a = new Audio(url);
    currentAudio = a;
    a.preload = 'auto';
    try { a.playbackRate = Math.min(1.3, Math.max(0.6, rate)); } catch (e) {}
    let fell = false;
    const fallback = () => {
      if (fell || currentAudio !== a) return;
      fell = true; try { a.pause(); } catch (e) {}
      fallbackSpeech(word, accent, rate);
    };
    a.onerror = fallback;
    const timer = setTimeout(() => { if (currentAudio === a && !fell && a.readyState < 2) { try { a.pause(); } catch (e) {} fallback(); } }, 1800);
    a.onplaying = () => clearTimeout(timer);
    try {
      const p = a.play();
      if (p && p.catch) p.catch(fallback);
    } catch (e) { fallback(); }
    return;
  }
  fallbackSpeech(word, accent, rate);
}

// ---------------------------------------------------------------------------
// 口语评分（浏览器语音识别结果 → 文本对齐 → 分数）
// ---------------------------------------------------------------------------
const CONTRACTIONS = {
  "i'm": 'i am', im: 'i am', "i've": 'i have', ive: 'i have', "i'll": 'i will', ill: 'i will', "i'd": 'i would',
  "you're": 'you are', youre: 'you are', "you've": 'you have', "you'll": 'you will', "you'd": 'you would',
  "he's": 'he is', "she's": 'she is', "it's": 'it is', its: 'it is', "that's": 'that is', thats: 'that is',
  "there's": 'there is', "what's": 'what is', whats: 'what is', "how's": 'how is', hows: 'how is',
  "where's": 'where is', "who's": 'who is', "let's": 'let us', lets: 'let us',
  "we're": 'we are', "we've": 'we have', "we'll": 'we will', "we'd": 'we would',
  "they're": 'they are', "they've": 'they have', "they'll": 'they will', "they'd": 'they would',
  "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not',
  "don't": 'do not', dont: 'do not', "doesn't": 'does not', "didn't": 'did not',
  "can't": 'cannot', cant: 'cannot', cannot: 'cannot', "won't": 'will not', wont: 'will not',
  "haven't": 'have not', "hasn't": 'has not', "hadn't": 'had not',
  "wouldn't": 'would not', "couldn't": 'could not', "shouldn't": 'should not',
  "mustn't": 'must not', "needn't": 'need not',
};

export function normalizeEnglishTokens(text) {
  let s = String(text || '').toLowerCase().replace(/[’‘`]/g, "'");
  s = s.replace(/[a-z]+'[a-z]+|[a-z]+/g, (m) => CONTRACTIONS[m] || m);
  s = s.replace(/[^a-z0-9\s]/g, ' ');
  return s.split(/\s+/).filter(Boolean);
}

function alignTokens(expected, heard) {
  const n = expected.length, m = heard.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = 0; i <= n; i++) dp[i][0] = i;
  for (let j = 0; j <= m; j++) dp[0][j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const cost = expected[i - 1] === heard[j - 1] ? 0 : 1;
    dp[i][j] = Math.min(dp[i - 1][j - 1] + cost, dp[i - 1][j] + 1, dp[i][j - 1] + 1);
  }
  const ops = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && expected[i - 1] === heard[j - 1] && dp[i][j] === dp[i - 1][j - 1]) { ops.push({ type: 'match', expected: expected[i - 1], heard: heard[j - 1] }); i--; j--; }
    else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) { ops.push({ type: 'sub', expected: expected[i - 1], heard: heard[j - 1] }); i--; j--; }
    else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) { ops.push({ type: 'miss', expected: expected[i - 1] }); i--; }
    else { ops.push({ type: 'extra', heard: heard[j - 1] }); j--; }
  }
  return ops.reverse();
}

export function scoreSentence(expectedText, heardText, durationSec = 3) {
  const expected = normalizeEnglishTokens(expectedText);
  const heard = normalizeEnglishTokens(heardText);
  const ops = alignTokens(expected, heard);
  const matches = ops.filter(o => o.type === 'match').length;
  const subs = ops.filter(o => o.type === 'sub').length;
  const missing = ops.filter(o => o.type === 'miss').length;
  const extras = ops.filter(o => o.type === 'extra').length;
  const completed = heard.length > 0;
  const accuracy = completed ? Math.round(Math.min(100, (matches + subs * 0.5) / Math.max(1, expected.length) * 100)) : 0;
  const completeness = completed ? Math.round(matches / Math.max(1, expected.length) * 100) : 0;
  let fluency = 0;
  let wpm = 0;
  if (completed && durationSec > 0) {
    wpm = Math.round(heard.length / durationSec * 60);
    if (wpm < 45) fluency = Math.max(20, Math.round(wpm / 45 * 60));
    else if (wpm < 80) fluency = Math.round(60 + (wpm - 45) / 35 * 40);
    else if (wpm <= 180) fluency = 100;
    else if (wpm <= 240) fluency = Math.round(100 - (wpm - 180) / 60 * 40);
    else fluency = 45;
  }
  let score = completed ? Math.round(accuracy * 0.55 + completeness * 0.25 + fluency * 0.20) : 0;
  score = Math.max(0, Math.min(100, score - Math.min(12, extras * 3)));
  let verdict, verdictLabel, verdictTone;
  if (!completed) { verdict = 'retry'; verdictLabel = '没有听到内容 · 再试一次'; verdictTone = 'bad'; score = 0; }
  else if (missing === 0 && subs === 0 && extras === 0) { verdict = 'perfect'; verdictLabel = '识别正确 · 说得漂亮'; verdictTone = 'great'; score = Math.max(92, score); }
  else if (accuracy >= 80 && missing <= 1) { verdict = 'good'; verdictLabel = '基本正确 · 再顺一点'; verdictTone = 'good'; }
  else if (accuracy >= 50) { verdict = 'partial'; verdictLabel = '有些出入 · 再读一遍'; verdictTone = 'mid'; }
  else { verdict = 'retry'; verdictLabel = '识别有误 · 再试一次'; verdictTone = 'bad'; }
  return {
    score, verdict, verdictLabel, verdictTone, accuracy, completeness, fluency, wpm,
    matched: matches, total: expected.length, missing, substitutions: subs, extras,
    alignment: ops, heard: heardText || '',
  };
}

export function speechRecognitionAvailable() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function canRecord() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
}

export async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  let mime = '';
  for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/mpeg']) {
    if (window.MediaRecorder.isTypeSupported && window.MediaRecorder.isTypeSupported(m)) { mime = m; break; }
  }
  const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.start();
  return {
    rec, stream, chunks,
    stop() {
      return new Promise((resolve) => {
        const finish = () => {
          try { stream.getTracks().forEach(t => t.stop()); } catch (e) {}
          const blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' });
          resolve(URL.createObjectURL(blob));
        };
        if (rec.state === 'inactive') return finish();
        rec.addEventListener('stop', finish, { once: true });
        try { rec.stop(); } catch (e) { finish(); }
      });
    },
  };
}
