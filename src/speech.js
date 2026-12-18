// 鲸词 · 发音：美/英真人录音（jsDelivr），失败时自动退回系统语音合成
let currentAudio = null;

export function stopAudio() {
  if (currentAudio) { try { currentAudio.pause(); currentAudio.currentTime = 0; } catch (e) {} currentAudio = null; }
  try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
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

/**
 * 播放单词发音。audioFlag: 1 = 有美音录音，2 = 有英音录音（来自 endict 音频清单）。
 * 录音文件可用时用真实人声；缺少录音或加载失败时自动退回 speechSynthesis。
 */
export function playWord(word, accent = 'us', audioFlag = 0, rate = 1) {
  stopAudio();
  const bit = accent === 'uk' ? 2 : 1;
  if ((audioFlag & bit) && window.Audio) {
    const base = (window.__JINGCI_AUDIO_BASE__ || 'https://cdn.jsdelivr.net/gh/ismartcoding/endict@main/audio/');
    const a = new Audio(base + accent + '/' + encodeURIComponent(word) + '.mp3');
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
