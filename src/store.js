// 鲸词 · 本地学习状态、间隔复习（SRS）和统计
export const STORE_KEY = 'jingci_state_v1';
const DAY = 86400000;
const BOX_DAYS = [0, 10 / 1440, 1, 3, 7, 15, 30]; // box → next interval (days)

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function shiftDay(offset, from = new Date()) {
  return new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset, 12, 0, 0);
}
export function todayKey() { return dayKey(new Date()); }

function freshDay() { return { new: 0, review: 0, grammar: 0, speak: 0 }; }
function freshState() {
  return {
    v: 1, created: Date.now(),
    settings: { dailyNew: 20, accent: 'us', rate: 1 },
    progress: {}, daily: {}, grammar: {}, speaking: {}, seenIntro: false,
  };
}
export function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (raw && raw.v === 1) {
      const s = { ...freshState(), ...raw };
      s.settings = { ...freshState().settings, ...(raw.settings || {}) };
      s.progress = raw.progress || {}; s.daily = raw.daily || {}; s.grammar = raw.grammar || {}; s.speaking = raw.speaking || {};
      return s;
    }
  } catch (e) { /* corrupted state starts fresh */ }
  return freshState();
}
export function saveState(state) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage blocked */ }
}
export function day(state, key = todayKey()) {
  if (!state.daily[key]) state.daily[key] = freshDay();
  return state.daily[key];
}
export function activityCount(d) { return (d.new || 0) + (d.review || 0) + (d.grammar || 0) + (d.speak || 0); }
export function hasActivity(state, key) { return activityCount(state.daily[key] || {}) > 0; }

export function stats(state) {
  const p = state.progress;
  let learned = 0, mastered = 0, fav = 0, due = 0, wrong = 0, right = 0;
  const now = Date.now();
  for (const k of Object.keys(p)) {
    const q = p[k];
    if (!q.seen) continue;
    learned++; if (q.mastered) mastered++; if (q.fav) fav++;
    if ((q.due || 0) <= now) due++;
    right += q.right || 0; wrong += q.wrong || 0;
  }
  let streak = 0;
  let d = new Date();
  if (!hasActivity(state, dayKey(d))) d = shiftDay(-1, d);
  for (let i = 0; i < 3650 && hasActivity(state, dayKey(d)); i++) { streak++; d = shiftDay(-1, d); }
  const today = day(state);
  const grammarDone = Object.values(state.grammar).filter(x => x.completed).length;
  const spokeCount = Object.values(state.speaking).filter(x => x.count > 0).length;
  const scored = Object.values(state.speaking).filter(x => x.bestScore != null);
  const speakAvg = scored.length ? Math.round(scored.reduce((a, x) => a + x.bestScore, 0) / scored.length) : null;
  const speakBest = scored.reduce((a, x) => Math.max(a, x.bestScore || 0), 0);
  const points = Object.values(state.daily).reduce((a, x) => a + (x.new || 0) * 10 + (x.review || 0) * 4 + (x.grammar || 0) * 15 + (x.speak || 0) * 8, 0);
  return {
    learned, mastered, fav, due, streak, today, grammarDone, spokeCount, speakAvg, speakBest, points,
    accuracy: right + wrong ? Math.round(right / (right + wrong) * 100) : 0,
  };
}

export function week(state) {
  const arr = [];
  const now = new Date(); const wk = ['日', '一', '二', '三', '四', '五', '六'];
  for (let i = 6; i >= 0; i--) {
    const d = shiftDay(-i, now); const key = dayKey(d); const x = state.daily[key] || {};
    arr.push({ key, label: wk[d.getDay()], day: d.getDate(), count: activityCount(x), active: activityCount(x) > 0, isToday: i === 0 });
  }
  return arr;
}

export function rateWord(state, id, grade) {
  const k = String(id), now = Date.now();
  const p = state.progress[k] || (state.progress[k] = { box: 0, due: 0, seen: false, right: 0, wrong: 0, fav: false, mastered: false });
  const t = day(state);
  if (!p.seen) { p.seen = true; p.box = 0; t.new++; p.firstAt = now; } else t.review++;
  if (grade === 'good') {
    p.right++; p.box = Math.min(6, (p.box || 0) + 1);
    p.due = now + (BOX_DAYS[p.box] || 30) * DAY;
    p.mastered = p.box >= 5;
  } else if (grade === 'hard') {
    p.wrong++; p.due = now + 12 * 3600e3; p.mastered = false;
  } else {
    p.wrong++; p.box = 1; p.due = now + 5 * 60e3; p.mastered = false;
  }
  p.lastAt = now;
  return p;
}

export function toggleFav(state, id) {
  const k = String(id);
  const p = state.progress[k] || (state.progress[k] = { box: 0, due: 0, seen: false, right: 0, wrong: 0, fav: false, mastered: false });
  p.fav = !p.fav; return p.fav;
}
export function toggleMaster(state, id) {
  const k = String(id);
  const p = state.progress[k] || (state.progress[k] = { box: 0, due: 0, seen: false, right: 0, wrong: 0, fav: false, mastered: false });
  p.mastered = !p.mastered; if (p.mastered) { p.seen = true; p.box = Math.max(5, p.box || 0); p.due = Date.now() + 15 * DAY; }
  return p.mastered;
}

export function buildSession(state, words, mode = 'daily', order = null) {
  const now = Date.now();
  const due = [];
  for (const k of Object.keys(state.progress)) {
    const p = state.progress[k]; const id = Number(k);
    if (p.seen && (p.due || 0) <= now && Number.isInteger(id) && id >= 0 && id < words.length) due.push({ id, type: 'review', due: p.due || 0 });
  }
  due.sort((a, b) => a.due - b.due);
  const t = day(state);
  const remaining = Math.max(0, state.settings.dailyNew - (t.new || 0));
  const fresh = [];
  const seq = order && order.length === words.length ? order : words.map((_, i) => i);
  for (const i of seq) if (!state.progress[String(i)]?.seen) fresh.push(i);
  let items = [];
  if (mode === 'review') items = due.slice(0, 50).map(x => ({ id: x.id, type: 'review' }));
  else if (mode === 'new') items = fresh.slice(0, 10).map(id => ({ id, type: 'new' }));
  else {
    items = [...due.slice(0, 30).map(x => ({ id: x.id, type: 'review' })), ...fresh.slice(0, remaining).map(id => ({ id, type: 'new' }))];
  }
  return items;
}

export function markGrammar(state, lessonId, score, total) {
  const prev = state.grammar[lessonId] || { completed: false, best: 0 };
  const t = day(state);
  if (prev.attemptDay !== todayKey()) { t.grammar = (t.grammar || 0) + 1; }
  state.grammar[lessonId] = {
    completed: true, best: Math.max(prev.best || 0, score), last: score, total, attempts: (prev.attempts || 0) + 1,
    attemptDay: todayKey(), at: Date.now(),
  };
}
export function markSpoken(state, key, score = null) {
  const prev = state.speaking[key] || { count: 0, last: 0 };
  const t = day(state);
  if (prev.lastDay !== todayKey()) t.speak = (t.speak || 0) + 1;
  prev.count = (prev.count || 0) + 1; prev.last = Date.now(); prev.lastDay = todayKey();
  if (score != null && Number.isFinite(score)) { prev.lastScore = score; prev.bestScore = Math.max(prev.bestScore || 0, score); }
  state.speaking[key] = prev;
}
export function resetState() { return freshState(); }
