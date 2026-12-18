import { GRAMMAR, GRAMMAR_STAGES } from './grammar.js';
import { SPEAKING_PACKS, SPEAKING_TIPS } from './speaking.js';
import * as ST from './store.js';
import { icon } from './icons.js';
import { playWord, speakText, stopAudio, canRecord, startRecording, playAudioFile, scoreSentence, speechRecognitionAvailable } from './speech.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const view = $('#view');
const nav = $('#tabbar');
const sheetRoot = $('#sheet-root');
const toastEl = $('#toast');

let DATA = null, WORDS = [], WORD_ORDER = [], WORD_RANK = new Int32Array(0), SPEAK_ALL = [], SPEAK_MAP = new Map(), GRAMMAR_MAP = new Map();
let S = ST.loadState();
let rec = null;       // active recording controller
let recTick = null;
let recUrl = null;
let toastTimer = null;
let recognizer = null;
let scoreSession = 0;

const UI = {
  tab: 'home', filter: 'all', query: '', listLimit: 30,
  sheet: null, study: null, grammarId: null, quizAnswers: {},
  speakingPack: 'meet', confirmReset: false,
  rec: null, // { status:'idle'|'starting'|'recording'|'ready'|'error', url, startedAt, error }
  score: null, // { key, status:'listening'|'done'|'error', ... }
};
// 学习顺序：基础 → 时态 → 进阶（显示编号按此顺序连续排列）
const GRAMMAR_LIST = ['sentence', 'nouns', 'modals', 'comparison', 'present', 'continuous', 'passive', 'nonfinite', 'relative', 'nounclauses', 'adverbial', 'subjunctive']
  .map(id => GRAMMAR.find(g => g.id === id)).filter(Boolean);

const safe = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n, l = 2) => String(n).padStart(l, '0');
const nowISO = () => new Date();

function toast(text) {
  if (!toastEl) return;
  toastEl.textContent = text; toastEl.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

function dueText(ts) {
  if (!ts) return '—';
  const d = ts - Date.now();
  if (d <= 0) return '现在';
  if (d < 3600000) return `${Math.ceil(d / 60000)} 分钟后`;
  if (d < 86400000) return `${Math.ceil(d / 3600000)} 小时后`;
  return `${Math.round(d / 86400000)} 天后`;
}
function dateLabel(d = new Date()) {
  const wk = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
  return `${d.getMonth() + 1}月${d.getDate()}日 · ${wk}`;
}
function dailySentence() {
  const start = new Date(2026, 0, 1);
  const n = Math.floor((Date.now() - start.getTime()) / 86400000);
  return SPEAK_ALL[((n % SPEAK_ALL.length) + SPEAK_ALL.length) % SPEAK_ALL.length];
}
function highlight(text, word) {
  const escaped = safe(text);
  try {
    const re = new RegExp(`\\b(${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(\\w*)`, 'ig');
    return escaped.replace(re, '<mark>$1$2</mark>');
  } catch (e) { return escaped; }
}
function phonetic(w) {
  return w.us || w.uk || '';
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
async function boot() {
  try {
    const res = await fetch(new URL('../data/words.json', import.meta.url));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    DATA = await res.json();
    WORDS = DATA.words;
    WORD_ORDER = Array.isArray(DATA.order) && DATA.order.length === WORDS.length ? DATA.order : WORDS.map((_, i) => i);
    WORD_RANK = new Int32Array(WORDS.length);
    WORD_ORDER.forEach((id, pos) => { WORD_RANK[id] = pos; });
    window.__JINGCI_AUDIO_BASE__ = DATA.meta.audioBase;
    SPEAK_ALL = SPEAKING_PACKS.flatMap(p => p.sentences.map((s, i) => ({ ...s, key: `${p.id}-${i}`, packTitle: p.title, packTip: p.tip, voice: p.voice, voiceId: p.voiceId, voiceLabel: `${p.voice} · ${p.voiceId.startsWith('en-GB') ? '英式' : '美式'}${p.voiceId.includes('Hollie') || p.voiceId.includes('Emma') || p.voiceId.includes('Ava') ? '女声' : '男声'}` })));
    SPEAK_MAP = new Map(SPEAK_ALL.map(s => [s.key, s]));
    GRAMMAR_MAP = new Map(GRAMMAR.map(g => [g.id, g]));
    const b = $('#boot'); if (b) b.remove();
    document.body.classList.add('ready');
    renderNav(); renderView();
    window.__JINGCI__ = {
      state: () => S, ui: UI, words: WORDS, grammar: GRAMMAR, speaking: SPEAKING_PACKS,
      order: WORD_ORDER, rank: WORD_RANK,
      stats: () => ST.stats(S), save: () => ST.saveState(S), store: ST,
      speech: { playWord, speakText, stopAudio, playAudioFile, scoreSentence, speechRecognitionAvailable },
    };
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  } catch (e) {
    const t = $('#boot-text'); if (t) t.textContent = '词库加载失败，请检查网络后刷新重试';
    console.error(e);
  }
}

// ---------------------------------------------------------------------------
// Navigation & root rendering
// ---------------------------------------------------------------------------
const TABS = [
  ['home', '首页', 'home'], ['words', '单词', 'book'], ['grammar', '语法', 'layers'],
  ['speaking', '口语', 'mic'], ['me', '我的', 'user'],
];
function renderNav() {
  nav.innerHTML = TABS.map(([id, label, ic]) =>
    `<button class="nav-item ${UI.tab === id && !UI.grammarId ? 'on' : ''}" data-act="tab" data-tab="${id}" aria-label="${label}">
      ${icon(ic)}<span>${label}</span></button>`).join('');
}
function renderView(opts = {}) {
  const immersive = !!(UI.study || UI.grammarId);
  document.body.classList.toggle('immersive', immersive);
  if (UI.study) view.innerHTML = viewStudy();
  else if (UI.grammarId) view.innerHTML = viewGrammarDetail();
  else if (UI.tab === 'words') view.innerHTML = viewWords();
  else if (UI.tab === 'grammar') view.innerHTML = viewGrammar();
  else if (UI.tab === 'speaking') view.innerHTML = viewSpeaking();
  else if (UI.tab === 'me') view.innerHTML = viewMe();
  else view.innerHTML = viewHome();
  if (opts.scrollTop) window.scrollTo(0, 0);
}
function go(tab) {
  stopAudio(); closeRecordingSilently();
  UI.tab = tab; UI.study = null; UI.grammarId = null; UI.sheet = null; UI.quizAnswers = {}; UI.confirmReset = false;
  UI.sheet = null; renderSheet(); renderNav(); renderView(); window.scrollTo(0, 0);
}

// ---------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------
function viewHome() {
  const st = ST.stats(S);
  const d = st.today || ST.day(S);
  const goal = S.settings.dailyNew;
  const remain = Math.max(0, goal - (d.new || 0));
  const pct = Math.min(100, Math.round(((d.new || 0) / goal) * 100));
  const dailyMode = (remain > 0 || st.due > 0) ? 'daily' : 'new';
  const wk = ST.week(S);
  const all = SPEAK_ALL;
  const ds = dailySentence();

  return `<div class="page home-page">
    <header class="home-head">
      <div class="brand"><span class="brand-mark">${icon('wave')}</span><span class="brand-name">鲸词</span></div>
      <span class="home-date">${dateLabel()}</span>
    </header>

    <p class="home-greeting">今天，也把词海<br>趟浅一点。</p>

    <section class="hero-card">
      <div class="hero-glow"></div>
      <div class="hero-top"><span class="hero-kicker">今日学习</span>
        <span class="streak-chip">${icon('flame')} 连续 ${st.streak} 天</span></div>
      <div class="hero-main">
        <div class="hero-copy">
          <p class="hero-label">今日新词</p>
          <div class="hero-count"><strong>${d.new || 0}</strong><span>/ ${goal}</span></div>
          <p class="hero-note">${st.due > 0 ? `${st.due} 个词在等你复习` : '今天还没有到期的复习'}</p>
          <button class="hero-btn" data-act="start-study" data-mode="${dailyMode}">${dailyMode === 'daily' ? '继续学习' : '再学 10 个'} ${icon('arrowRight')}</button>
        </div>
        <div class="hero-ring" style="--p:${pct * 3.6}deg">
          <div class="hero-ring-in"><strong>${pct}<small>%</small></strong><span>今日进度</span></div>
        </div>
      </div>
      <div class="hero-foot">
        <button class="hero-mini" data-act="start-study" data-mode="review" ${st.due ? '' : 'disabled'}>${icon('rotate')} 只复习 <b>${st.due}</b></button>
        <button class="hero-mini" data-act="start-study" data-mode="new">${icon('plus')} 加学 10 个</button>
      </div>
    </section>

    <section class="week-card">
      <div class="week-head"><span>本周足迹</span><small>${st.streak ? `坚持 ${st.streak} 天` : '从今天开始'}</small></div>
      <div class="week-days">${wk.map(x => `<div class="wd ${x.active ? 'on' : ''} ${x.isToday ? 'today' : ''}"><span>${x.label}</span><i>${x.active ? '✓' : ''}</i></div>`).join('')}</div>
    </section>

    <section class="home-features">
      <button class="feature-card feature-word" data-act="tab" data-tab="words">
        <div class="feature-head"><span class="feature-ic">${icon('book')}</span><span class="feature-go">${icon('arrowUpRight')}</span></div>
        <div class="feature-name">背单词</div>
        <p class="feature-desc">6000 个核心词，按记忆曲线复习</p>
        <div class="feature-progress"><i style="width:${Math.min(100, st.learned / 6000 * 100).toFixed(1)}%"></i></div>
        <span class="feature-meta">已学 ${st.learned} · 掌握 ${st.mastered}</span>
      </button>
      <div class="feature-split">
        <button class="feature-card feature-half feat-grammar" data-act="tab" data-tab="grammar">
          <span class="feature-ic">${icon('layers')}</span>
          <div class="feature-name">语法</div>
          <p class="feature-desc">${st.grammarDone}/12 课</p>
        </button>
        <button class="feature-card feature-half feat-speaking" data-act="tab" data-tab="speaking">
          <span class="feature-ic">${icon('mic')}</span>
          <div class="feature-name">口语</div>
          <p class="feature-desc">${st.spokeCount}/48 句</p>
        </button>
      </div>
    </section>

    <section class="daily-card">
      <div class="daily-top"><span class="eyebrow">每日一句</span><button class="icon-btn light" data-act="play-sentence" data-key="${ds.key}" aria-label="听示范">${icon('speaker')}</button></div>
      <p class="daily-en">${safe(ds.en)}</p>
      <p class="daily-zh">${safe(ds.zh)}</p>
      <button class="daily-go" data-act="open-practice" data-key="${ds.key}">${icon('mic')} 跟读这句</button>
    </section>

    <p class="home-foot">听一听 · 读一读 · 记一记</p>
  </div>`;
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------
const FILTERS = [['all', '全部'], ['new', '未学'], ['learning', '学习中'], ['mastered', '已掌握'], ['fav', '收藏']];
function wordFiltered() {
  const q = UI.query.trim().toLowerCase();
  const out = [];
  for (const i of WORD_ORDER) {
    const w = WORDS[i], p = S.progress[i];
    if (UI.filter === 'new' && p?.seen) continue;
    if (UI.filter === 'learning' && (!p?.seen || p.mastered)) continue;
    if (UI.filter === 'mastered' && !p?.mastered) continue;
    if (UI.filter === 'fav' && !p?.fav) continue;
    if (q && !w.w.toLowerCase().includes(q) && !w.t.join(' ').toLowerCase().includes(q) && !(w.ez || '').includes(q)) continue;
    out.push(i);
  }
  return out;
}
function wordRowHTML(id) {
  const w = WORDS[id], p = S.progress[id];
  const status = p?.mastered ? 'mastered' : p?.seen ? 'learning' : '';
  return `<button class="word-row ${status} ${p?.fav ? 'fav' : ''}" data-act="open-word" data-id="${id}">
    <span class="wr-index">${pad(WORD_RANK[id] + 1, 4)}</span>
    <span class="wr-main"><strong>${safe(w.w)}</strong><em>/${safe(phonetic(w))}/</em><span class="wr-mean">${safe(w.t[0] || '')}</span></span>
    <span class="wr-side">${p?.fav ? `<i class="wr-fav">${icon('starFill')}</i>` : ''}${p?.mastered ? `<i class="wr-done">${icon('check')}</i>` : ''}${icon('chevronRight')}</span>
  </button>`;
}
function wordListHTML(list) {
  if (!list.length) return `<div class="empty"><p>没有找到符合条件的词</p><small>换个关键词，或者切换筛选试试</small></div>`;
  const slice = list.slice(0, UI.listLimit);
  return slice.map(wordRowHTML).join('') + (list.length > UI.listLimit ? `<div class="more-wrap"><button class="btn btn-ghost btn-block" data-act="more-words">再加载 30 个</button></div>` : '') +
    `<p class="list-end">— 共 ${list.length} 个词 —</p>`;
}
function updateWordList() {
  const list = wordFiltered();
  const host = $('#word-list'); if (!host) return;
  host.innerHTML = wordListHTML(list);
  const c = $('#word-count'); if (c) c.textContent = `${list.length} 个词`;
}
function viewWords() {
  const st = ST.stats(S);
  const remain = Math.max(0, S.settings.dailyNew - (st.today.new || 0));
  const mode = (remain > 0 || st.due > 0) ? 'daily' : 'new';
  const list = wordFiltered();
  return `<div class="page words-page">
    <header class="page-head">
      <div><p class="eyebrow">WORD BANK</p><h1>6000 核心词</h1><p class="page-sub">${st.learned} 已学 · ${st.mastered} 已掌握 · ${st.due} 待复习</p></div>
    </header>
    <button class="big-cta" data-act="start-study" data-mode="${mode}">
      <span class="bc-ic">${icon(mode === 'daily' ? 'play' : 'plus')}</span>
      <span class="bc-copy"><b>${mode === 'daily' ? '开始今日学习' : '今日已达标 · 再学 10 个'}</b><small>${st.due ? `先复习 ${st.due} 个到期词，再学 ${remain} 个新词` : `新词 ${remain} 个 · 约 8 分钟`}</small></span>
      ${icon('chevronRight')}
    </button>
    <div class="search-box">${icon('search')}<input id="word-search" type="search" enterkeyhint="search" placeholder="搜英文或中文释义" value="${safe(UI.query)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="搜索单词"><button id="search-clear" class="search-clear ${UI.query ? '' : 'hidden'}" data-act="clear-search" aria-label="清空搜索">${icon('x')}</button></div>
    <div class="chips">${FILTERS.map(([k, label]) => `<button class="chip ${UI.filter === k ? 'on' : ''}" data-act="filter" data-filter="${k}">${label}</button>`).join('')}</div>
    <div class="list-meta"><span id="word-count">${list.length} 个词</span><span>乱序排列 · 可搜中文</span></div>
    <div id="word-list" class="word-list">${wordListHTML(list)}</div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Word detail sheet
// ---------------------------------------------------------------------------
function wordSheetHTML(id) {
  const w = WORDS[id], p = S.progress[id] || {};
  const status = !p.seen ? '还没学过这个词，今天就开始吧。' : p.mastered ? `已掌握 · 下次复习 ${dueText(p.due)}` : `复习第 ${Math.max(1, p.box || 1)} 级 · 下次复习 ${dueText(p.due)}`;
  return `<button class="sheet-close" data-act="close-sheet" aria-label="关闭">${icon('x')}</button>
    <div class="word-sheet">
      <p class="sheet-kicker">WORD · ${pad(WORD_RANK[id] + 1, 4)} / 6000</p>
      <h2 class="ws-word">${safe(w.w)}</h2>
      <div class="ws-phons">
        <button class="phon ${S.settings.accent === 'us' ? 'on' : ''}" data-act="play-word" data-id="${id}" data-accent="us"><span>美</span> /${safe(w.us || '—')}/ ${icon('speaker')}</button>
        <button class="phon ${S.settings.accent === 'uk' ? 'on' : ''}" data-act="play-word" data-id="${id}" data-accent="uk"><span>英</span> /${safe(w.uk || '—')}/ ${icon('speaker')}</button>
      </div>
      <div class="ws-section"><h3>释义</h3><ul class="ws-defs">${(w.t.length ? w.t : ['暂无释义']).map(z => `<li>${safe(z)}</li>`).join('')}</ul></div>
      ${w.ex ? `<div class="ws-section"><h3>例句</h3><div class="ws-ex"><p class="ws-ex-en">${highlight(w.ex, w.w)}</p>${w.ez ? `<p class="ws-ex-zh">${safe(w.ez)}</p>` : `<p class="ws-ex-zh muted">跟读这个句子，感受它的用法。</p>`}<button class="mini-play" data-act="play-example" data-id="${id}">${icon('speaker')} 朗读例句</button></div></div>` : ''}
      ${w.ph && w.ph.length ? `<div class="ws-section"><h3>常用搭配</h3><ul class="ws-phrases">${w.ph.map(([a, z]) => `<li><span>${safe(a)}</span><small>${safe(z)}</small></li>`).join('')}</ul></div>` : ''}
      <p class="ws-status ${p.mastered ? 'is-done' : ''}">${icon(p.mastered ? 'checkCircle' : 'clock')} ${status}</p>
      <div class="ws-actions">
        <button class="pill-btn ${p.fav ? 'on' : ''}" data-act="toggle-fav" data-id="${id}">${icon(p.fav ? 'starFill' : 'star')} ${p.fav ? '已收藏' : '收藏'}</button>
        <button class="pill-btn ${p.mastered ? 'on' : ''}" data-act="toggle-master" data-id="${id}">${icon('checkCircle')} ${p.mastered ? '已掌握' : '标记掌握'}</button>
      </div>
    </div>`;
}

// ---------------------------------------------------------------------------
// Study session
// ---------------------------------------------------------------------------
function startStudy(mode = 'daily') {
  const items = ST.buildSession(S, WORDS, mode, WORD_ORDER);
  if (!items.length) {
    toast(mode === 'review' ? '暂时没有到期的复习' : '今天的词已经学完了，试试“加学 10 个”');
    return;
  }
  UI.study = { items, i: 0, revealed: false, results: { again: 0, hard: 0, good: 0 }, mode, done: false };
  UI.sheet = null; renderSheet(); stopAudio(); renderNav(); renderView({ scrollTop: true });
}
function currentStudy() {
  if (!UI.study || UI.study.done) return null;
  const item = UI.study.items[UI.study.i];
  return { item, w: WORDS[item.id] };
}
function closeStudy() {
  UI.study = null; stopAudio(); UI.tab = 'home'; renderNav(); renderView({ scrollTop: true });
}
function viewStudy() {
  const st = UI.study, total = st.items.length, res = st.results;
  if (st.done) {
    return `<div class="study-page study-done-page">
      <div class="done-orbit"><span>${icon('check')}</span></div>
      <p class="eyebrow">SESSION COMPLETE</p>
      <h1>这组，收工。</h1>
      <p class="done-sub">${res.good} 个记住了，${res.hard + res.again} 个留给下一轮复习。</p>
      <div class="done-grid">
        <div><strong>${res.good}</strong><span>认识</span></div>
        <div><strong>${res.hard}</strong><span>模糊</span></div>
        <div><strong>${res.again}</strong><span>不认识</span></div>
      </div>
      <div class="done-actions">
        <button class="btn btn-ink btn-block" data-act="study-close">回到首页</button>
        <button class="btn btn-ghost btn-block" data-act="start-study" data-mode="new">再学 10 个</button>
      </div>
    </div>`;
  }
  const c = currentStudy(); if (!c) return '';
  const w = c.w, isReview = c.item.type === 'review';
  const pct = Math.round(st.i / total * 100);
  const ph = phonetic(w);
  const back = `<div class="study-card back-card">
      <div class="sc-head">
        <div><div class="sc-word small">${safe(w.w)}</div><div class="sc-phon">/${safe(ph)}/</div></div>
        <button class="sc-audio dark" data-act="study-play" aria-label="朗读单词">${icon('speaker')}</button>
      </div>
      <ul class="sc-defs">${w.t.map(z => `<li>${safe(z)}</li>`).join('')}</ul>
      ${w.ex ? `<div class="sc-ex"><p class="sc-ex-en">${highlight(w.ex, w.w)}</p>${w.ez ? `<p class="sc-ex-zh">${safe(w.ez)}</p>` : ''}<button class="text-audio" data-act="study-example">${icon('speaker')} 听例句</button></div>` : ''}
      ${w.ph && w.ph.length ? `<div class="sc-phrases">${w.ph.slice(0, 2).map(([a, z]) => `<div><b>${safe(a)}</b><span>${safe(z)}</span></div>`).join('')}</div>` : ''}
    </div>`;
  const front = `<div class="study-card front-card" data-act="study-reveal">
      <p class="sc-hint-top">${isReview ? '还记得它的意思吗' : '新词'}</p>
      <div class="sc-word">${safe(w.w)}</div>
      <div class="sc-phon">/${safe(ph)}/</div>
      <button class="sc-audio" data-act="study-play" aria-label="朗读单词">${icon('speaker')}</button>
      <p class="sc-hint">轻点卡片，翻开释义</p>
    </div>`;
  return `<div class="study-page">
    <header class="study-top">
      <button class="icon-btn" data-act="study-close" aria-label="退出学习">${icon('x')}</button>
      <div class="study-progress"><div class="sp-row"><span>${st.i + 1} / ${total}</span><span>${isReview ? '复习' : '新词'}</span></div><div class="sp-bar"><i style="width:${pct}%"></i></div></div>
      <span class="study-count">${total - st.i} 个</span>
    </header>
    <div class="study-stage">${st.revealed ? back : front}</div>
    <footer class="study-foot">
      ${!st.revealed ? `<button class="btn btn-ink btn-block" data-act="study-reveal">显示答案</button>` :
        `<div class="rate-row">
          <button class="rate again" data-act="study-rate" data-grade="again"><b>不认识</b><small>5 分钟后</small></button>
          <button class="rate hard" data-act="study-rate" data-grade="hard"><b>模糊</b><small>12 小时后</small></button>
          <button class="rate good" data-act="study-rate" data-grade="good"><b>认识</b><small>更久以后</small></button>
        </div>`}
    </footer>
  </div>`;
}

// ---------------------------------------------------------------------------
// Grammar
// ---------------------------------------------------------------------------
let quizMarked = new WeakSet();
function viewGrammar() {
  const st = ST.stats(S);
  return `<div class="page grammar-page">
    <header class="page-head"><div><p class="eyebrow">GRAMMAR</p><h1>语法地图</h1><p class="page-sub">12 个核心语法点 · 学完就能读懂长难句</p></div></header>
    <section class="grammar-progress">
      <div class="gp-copy"><span>已学完</span><strong>${st.grammarDone}<small>/ 12</small></strong></div>
      <div class="gp-ring" style="--p:${st.grammarDone / 12 * 360}deg"><span>${Math.round(st.grammarDone / 12 * 100)}%</span></div>
    </section>
    ${GRAMMAR_STAGES.map(stage => {
      const list = GRAMMAR_LIST.filter(g => g.stage === stage);
      return `<div class="stage-title"><span>${stage}</span><i></i></div>${list.map(g => {
        const done = !!S.grammar[g.id]?.completed;
        return `<button class="lesson-card ${done ? 'done' : ''}" data-act="open-grammar" data-id="${g.id}">
          <span class="lesson-no">${pad(GRAMMAR_LIST.indexOf(g) + 1)}</span>
          <span class="lesson-info"><span class="lesson-meta">${g.stage} · ${g.minutes} 分钟</span><strong>${safe(g.title)}<em>${safe(g.en)}</em></strong><small>${safe(g.desc)}</small></span>
          <span class="lesson-mark">${done ? icon('checkCircle') : icon('chevronRight')}</span>
        </button>`;
      }).join('')}`;
    }).join('')}
  </div>`;
}
function viewGrammarDetail() {
  const g = GRAMMAR_MAP.get(UI.grammarId); if (!g) return '';
  const idx = GRAMMAR_LIST.indexOf(g);
  const ans = UI.quizAnswers;
  const answeredCount = g.quiz.filter((_, i) => ans[i] !== undefined).length;
  const score = g.quiz.filter((q, i) => ans[i] === q.a).length;
  const allDone = answeredCount === g.quiz.length;
  const record = S.grammar[g.id];
  return `<div class="page lesson-page">
    <header class="detail-top">
      <button class="icon-btn" data-act="grammar-back" aria-label="返回语法地图">${icon('chevronLeft')}</button>
      <span class="detail-crumb">语法 · ${pad(idx + 1)} / ${pad(GRAMMAR_LIST.length)}</span>
      <span class="detail-top-right">${record?.completed ? icon('checkCircle') : ''}</span>
    </header>
    <div class="lesson-hero">
      <p class="eyebrow">${safe(g.stage)} · ${g.minutes} 分钟</p>
      <h1>${safe(g.title)}</h1>
      <p class="lesson-hero-en">${safe(g.en)}</p>
      <p class="lesson-intro">${safe(g.intro)}</p>
    </div>
    <section class="formula-card"><span>核心公式</span><p>${safe(g.formula)}</p></section>
    <section class="lesson-section"><h2>拆开来看</h2>
      ${g.points.map((p, i) => `<div class="point-row"><span class="point-no">${pad(i + 1)}</span><div><h3>${safe(p.t)}</h3><p>${safe(p.d)}</p></div></div>`).join('')}
    </section>
    <section class="lesson-section"><h2>例句</h2>
      ${g.examples.map((ex, exi) => `<div class="ex-row"><p class="ex-en">${safe(ex.en)}</p><p class="ex-zh">${safe(ex.zh)}</p><button class="text-audio" data-act="play-text" data-text="${safe(ex.en)}" data-src="audio/grammar/${g.id}-${exi}.mp3">${icon('speaker')} 听</button></div>`).join('')}
    </section>
    <section class="trap-card"><span>易错点</span><p>${safe(g.trap)}</p></section>
    <section class="lesson-section quiz-section" id="grammar-quiz"><h2>随堂测 <small>${answeredCount}/${g.quiz.length}</small></h2>
      ${g.quiz.map((q, qi) => {
        const chosen = ans[qi];
        return `<div class="quiz-q">
          <p class="qq-text"><b>${qi + 1}.</b> ${safe(q.q)}</p>
          <div class="qq-opts">${q.options.map((o, oi) => {
            const isChosen = chosen === oi, isRight = q.a === oi;
            const cls = chosen === undefined ? '' : isRight ? 'right' : (isChosen ? 'wrong' : 'muted');
            return `<button class="qq-opt ${cls}" data-act="answer-quiz" data-q="${qi}" data-opt="${oi}" ${chosen !== undefined ? 'disabled' : ''}><span>${'ABCD'[oi]}</span>${safe(o)}</button>`;
          }).join('')}</div>
          ${chosen !== undefined ? `<p class="qq-why ${chosen === q.a ? 'ok' : 'bad'}">${chosen === q.a ? '答对了。' : `正确答案是 ${'ABCD'[q.a]}。`}${safe(q.why)}</p>` : ''}
        </div>`;
      }).join('')}
      ${allDone ? `<div class="quiz-result"><div><strong>答对 ${score} / ${g.quiz.length}</strong><span>${score === g.quiz.length ? '全对，这一课稳了。' : '别急，看看解析再来一遍。'}</span></div><button class="pill-btn" data-act="grammar-retry">${icon('rotate')} 再做一遍</button></div>` : `<p class="quiz-note">每题作答后立刻出解析，做完自动记录。</p>`}
    </section>
    <button class="btn btn-ghost btn-block lesson-back-btn" data-act="grammar-back">${icon('chevronLeft')} 返回语法地图</button>
  </div>`;
}

// ---------------------------------------------------------------------------
// Speaking
// ---------------------------------------------------------------------------
function viewSpeaking() {
  const st = ST.stats(S);
  const ds = dailySentence();
  return `<div class="page speaking-page">
    <header class="page-head"><div><p class="eyebrow">SPEAKING</p><h1>张嘴练</h1><p class="page-sub">48 句高频口语 · 听真人示范 → 跟读 → 语音识别评分</p></div></header>
    <section class="speak-daily">
      <div class="sd-top"><span>今日跟读</span><button class="icon-btn light" data-act="play-sentence" data-key="${ds.key}" aria-label="听示范">${icon('speaker')}</button></div>
      <p class="sd-en">${safe(ds.en)}</p>
      <p class="sd-zh">${safe(ds.zh)}</p>
      <button class="sd-btn" data-act="open-practice" data-key="${ds.key}">${icon('mic')} 跟读这句</button>
    </section>
    <div class="tips-row">${SPEAKING_TIPS.map(t => `<div class="tip-card"><b>${safe(t.title)}</b><p>${safe(t.text)}</p></div>`).join('')}</div>
    <div class="section-head"><h2>场景口语</h2><span>${st.spokeCount}/48 句已开口${st.speakAvg != null ? ` · 均分 ${st.speakAvg}` : ''}</span></div>
    <div class="pack-list">${SPEAKING_PACKS.map((p, pi) => {
      const open = UI.speakingPack === p.id;
      return `<div class="pack ${open ? 'open' : ''}">
        <button class="pack-head" data-act="toggle-pack" data-pack="${p.id}" aria-expanded="${open}">
          <span class="pack-no">${pad(pi + 1)}</span>
          <span class="pack-info"><strong>${safe(p.title)}</strong><small>${safe(p.en)} · ${p.sentences.length} 句 · 配音 ${safe(p.voice)}</small></span>
          <span class="pack-chev">${icon(open ? 'chevronLeft' : 'chevronRight')}</span>
        </button>
        ${open ? `<div class="pack-body"><p class="pack-tip">${safe(p.tip)}</p>${p.sentences.map((s, si) => {
          const key = `${p.id}-${si}`, spoke = !!S.speaking[key];
          return `<div class="sent-row">
            <div class="sent-copy"><p class="sent-en">${safe(s.en)}</p><p class="sent-zh">${safe(s.zh)}</p></div>
            <div class="sent-btns"><button class="round-mini" data-act="play-sentence" data-key="${key}" aria-label="听示范">${icon('speaker')}</button><button class="round-mini ${spoke ? 'spoke' : ''}" data-act="open-practice" data-key="${key}" aria-label="跟读录音">${icon('mic')}</button></div>
          </div>`;
        }).join('')}</div>` : ''}
      </div>`;
    }).join('')}</div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Practice sheet & recording
// ---------------------------------------------------------------------------
function practiceSheetHTML(key) {
  const s = SPEAK_MAP.get(key); if (!s) return '';
  const r = UI.rec || { status: 'idle' };
  const recHTML = r.status === 'recording' ? `
      <div class="rec-live"><span class="rec-dot"></span><span>正在录音 <b id="rec-time">0.0s</b></span><div class="rec-bars"><i></i><i></i><i></i><i></i><i></i></div></div>
      <button class="rec-btn recording" data-act="rec-toggle">${icon('pause')} 停止录音</button>`
    : r.status === 'starting' ? `<p class="rec-note">正在请求麦克风权限…</p>`
    : r.status === 'ready' ? `
      <p class="rec-label">你的跟读</p>
      <audio class="rec-audio" controls src="${r.url}"></audio>
      <div class="rec-ready-actions"><button class="pill-btn" data-act="rec-toggle">${icon('rotate')} 重录</button><button class="pill-btn on" data-act="practice-done">${icon('check')} 完成跟读</button></div>`
    : r.status === 'error' ? `<p class="rec-error">${safe(r.error || '麦克风不可用')}</p><button class="rec-btn" data-act="rec-toggle">${icon('mic')} 再试一次</button>`
    : `<button class="rec-btn" data-act="rec-toggle">${icon('mic')} 点一下，开始跟读</button><p class="rec-note">建议先听两遍，再录下自己的声音。录音只留在你的手机上。</p>`;
  const prevBest = S.speaking[key]?.bestScore;
  return `<button class="sheet-close" data-act="close-sheet" aria-label="关闭">${icon('x')}</button>
    <div class="practice-sheet">
      <p class="sheet-kicker">${safe(s.packTitle)} · 跟读</p>
      <p class="ps-en">${safe(s.en)}</p>
      <p class="ps-zh">${safe(s.zh)}</p>
      <p class="ps-voice">${icon('volume')} 示范音色 ${safe(s.voiceLabel || 'Ava · 美式女声')}${prevBest != null ? ` · 最高 ${prevBest} 分` : ''}</p>
      <div class="ps-listen">
        <button class="listen-btn" data-act="play-practice" data-key="${key}" data-slow="0">${icon('speaker')} 听示范</button>
        <button class="listen-btn" data-act="play-practice" data-key="${key}" data-slow="1">${icon('volume')} 慢速 0.75×</button>
      </div>
      <p class="ps-tip">${safe(s.packTip)}</p>
      <div class="rec-area ${r.status === 'recording' ? 'is-rec' : ''}">${recHTML}</div>
      <div class="score-area">${scoreAreaHTML(key)}</div>
      <p class="ps-privacy">${icon('info')} 录音不会上传。语音评分使用浏览器自带识别服务，仅作练习参考。</p>
    </div>`;
}

function scoreAreaHTML(key) {
  const sc = UI.score && UI.score.key === key ? UI.score : null;
  const supported = speechRecognitionAvailable();
  if (!sc || sc.status === 'idle') {
    const prev = S.speaking[key]?.bestScore;
    return `<div class="score-head"><h3>口语评分</h3><span class="score-tag">识别 + 打分</span></div>
      <button class="score-btn" data-act="score-start" ${supported ? '' : 'disabled'}>${icon('mic')} 开始说 · 给这句话打分</button>
      <p class="score-note">${supported ? '点一下，读出上面的句子。说完会自动识别：对的词亮绿色，漏掉或读错的词标红，再给 0–100 分。' : '当前浏览器没有开放语音识别，请用 iPhone 的 Safari 打开这个页面。你仍然可以用上面的录音回放自检。'}${prev != null ? ` 目前最高 ${prev} 分。` : ''}</p>`;
  }
  if (sc.status === 'listening') {
    return `<div class="score-head"><h3>口语评分</h3><span class="score-tag live">正在识别…</span></div>
      <div class="score-live"><span class="rec-dot"></span><span>请读出上面的句子</span></div>
      <p class="score-interim" id="score-interim">${safe(sc.interim || '……')}</p>
      <button class="score-btn recording" data-act="score-stop">${icon('pause')} 说完了，停止并评分</button>`;
  }
  if (sc.status === 'error') {
    return `<div class="score-head"><h3>口语评分</h3></div>
      <p class="rec-error">${safe(sc.error || '识别失败，请再试一次。')}</p>
      <button class="score-btn" data-act="score-start">${icon('mic')} 再试一次</button>`;
  }
  const res = sc.result;
  const tokens = res.alignment.filter(o => o.type !== 'extra').map(o => `<span class="tok ${o.type === 'match' ? 'hit' : 'miss'}">${safe(o.expected)}</span>`).join(' ');
  const wrong = res.alignment.filter(o => o.type === 'sub' || o.type === 'miss');
  const extras = res.alignment.filter(o => o.type === 'extra');
  const wrongText = wrong.slice(0, 8).map(o => o.type === 'sub' ? `${safe(o.expected)} → 听到 ${safe(o.heard)}` : `${safe(o.expected)}（漏读）`).join('；');
  return `<div class="score-head"><h3>口语评分</h3><span class="score-tag">识别结果</span></div>
    <div class="score-result ${res.verdictTone}">
      <div class="score-top">
        <div class="score-ring" style="--p:${res.score * 3.6}deg"><div><strong>${res.score}</strong><span>分</span></div></div>
        <div class="score-sum"><h4 class="${res.verdictTone}">${safe(res.verdictLabel)}</h4><p>识别到：${res.heard ? safe(res.heard) : '（没有识别到语音）'}</p></div>
      </div>
      <div class="score-compare"><p class="sc-label">逐词对照</p><p class="score-tokens" lang="en">${tokens}</p>${wrongText ? `<p class="score-wrong">${wrongText}</p>` : ''}${extras.length ? `<p class="score-wrong">多说：${extras.slice(0, 6).map(o => safe(o.heard)).join(' ')}</p>` : ''}</div>
      <div class="score-metrics"><div><span>准确度</span><strong>${res.accuracy}</strong></div><div><span>完整度</span><strong>${res.completeness}</strong></div><div><span>流利度</span><strong>${res.fluency}</strong></div></div>
      <p class="score-note">评分来自语音识别文本与目标句的匹配度、完整度与语速，仅供口语练习参考。${res.score < 60 ? '放慢一点，把每个词读清楚再试一次。' : res.score < 90 ? '不错，再注意漏读或读错的词。' : ''}</p>
      <button class="pill-btn score-again" data-act="score-retry">${icon('rotate')} 再测一次</button>
    </div>`;
}

function startRec() {
  if (recognizer || UI.score?.status === 'listening') { toast('先等这次口语评分结束'); return; }
  if (!canRecord()) { UI.rec = { status: 'error', error: '当前浏览器不支持录音，请用 iPhone 自带 Safari 打开；也可以先听示范跟读。' }; renderSheet(); return; }
  UI.rec = { status: 'starting' };
  renderSheet();
  startRecording().then(ctrl => {
    rec = ctrl;
    UI.rec = { status: 'recording', startedAt: Date.now() };
    renderSheet();
    clearInterval(recTick);
    recTick = setInterval(() => {
      const el = document.getElementById('rec-time');
      if (!el || !UI.rec || UI.rec.status !== 'recording') { clearInterval(recTick); return; }
      el.textContent = ((Date.now() - UI.rec.startedAt) / 1000).toFixed(1) + 's';
    }, 120);
  }).catch((err) => {
    UI.rec = { status: 'error', error: '无法使用麦克风。请在浏览器设置里允许麦克风，然后重试。' };
    renderSheet();
  });
}
async function stopRec() {
  clearInterval(recTick);
  if (!rec) return;
  const ctrl = rec; rec = null;
  try {
    const url = await ctrl.stop();
    if (recUrl) { try { URL.revokeObjectURL(recUrl); } catch (e) {} }
    recUrl = url;
    UI.rec = { status: 'ready', url };
    const key = UI.sheet?.key;
    if (key) { ST.markSpoken(S, key); ST.saveState(S); }
    renderSheet();
  } catch (e) { UI.rec = { status: 'error', error: '录音保存失败，再试一次。' }; renderSheet(); }
}
function closeRecordingSilently() {
  clearInterval(recTick);
  if (rec) { try { rec.stop(); rec = null; } catch (e) {} }
  UI.rec = null;
  if (recUrl) { try { URL.revokeObjectURL(recUrl); } catch (e) {} recUrl = null; }
  cancelScoring();
}
function cancelScoring() {
  scoreSession++;
  if (recognizer) {
    const r = recognizer; recognizer = null;
    r.onresult = null; r.onerror = null; r.onend = null;
    try { r.abort ? r.abort() : r.stop(); } catch (e) {}
  }
  UI.score = null;
}
function scoreErrorText(code) {
  if (code === 'no-speech') return '没有听到声音，靠近手机、大声一点再读一遍。';
  if (code === 'not-allowed' || code === 'service-not-allowed') return '麦克风或语音识别权限被拒绝。请在系统设置里允许 Safari / 鲸词 使用麦克风，再试一次。';
  if (code === 'audio-capture') return '没有找到可用的麦克风。';
  if (code === 'network') return '语音识别需要联网，请检查网络后再试一次。';
  if (code === 'language-not-supported') return '当前设备不支持英语语音识别。';
  if (code === 'aborted') return '识别已取消。';
  return '没有识别成功，请再试一次。';
}
function startScoring() {
  if (!UI.sheet || UI.sheet.type !== 'practice') return;
  const key = UI.sheet.key, s = SPEAK_MAP.get(key); if (!s) return;
  if (UI.rec?.status === 'recording' || UI.rec?.status === 'starting') { toast('先停止录音，再做口语评分'); return; }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { UI.score = { key, status: 'error', error: scoreErrorText('service-not-allowed') }; renderSheet(); return; }
  if (recognizer) { try { recognizer.abort(); } catch (e) {} recognizer = null; }
  stopAudio();
  const gen = ++scoreSession;
  let transcript = '', finalText = '', firstResultAt = 0;
  const startedAt = performance.now();
  UI.score = { key, status: 'listening', interim: '' };
  // 必须在用户点击的同一个调用栈里 start()（iOS Safari 的硬性要求）
  let r;
  try {
    r = new SR();
    recognizer = r;
    r.lang = S.settings.accent === 'uk' ? 'en-GB' : 'en-US';
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    r.onresult = (ev) => {
      if (gen !== scoreSession) return;
      if (!firstResultAt) firstResultAt = performance.now();
      let all = '', fin = '';
      for (let i = 0; i < ev.results.length; i++) {
        const t = ev.results[i][0]?.transcript || '';
        all += (all ? ' ' : '') + t;
        if (ev.results[i].isFinal) fin += (fin ? ' ' : '') + t;
      }
      transcript = all.trim(); finalText = fin.trim();
      if (UI.score) UI.score.interim = transcript;
      const el = document.getElementById('score-interim'); if (el) el.textContent = transcript || '……';
    };
    r.onerror = (ev) => {
      if (gen !== scoreSession) return;
      scoreSession++; // 让随后的 onend 不再覆盖错误提示
      recognizer = null;
      UI.score = { key, status: 'error', error: scoreErrorText(ev.error) };
      renderSheet();
    };
    r.onend = () => {
      if (gen !== scoreSession) return;
      recognizer = null;
      const text = (finalText || transcript || '').trim();
      const endAt = performance.now();
      const dur = Math.max(0.6, (endAt - (firstResultAt || startedAt)) / 1000);
      const result = scoreSentence(s.en, text, dur);
      UI.score = { key, status: 'done', result };
      ST.markSpoken(S, key, result.score); ST.saveState(S);
      renderSheet();
    };
    renderSheet();
    r.start();
  } catch (e) {
    recognizer = null;
    UI.score = { key, status: 'error', error: scoreErrorText('') };
    renderSheet();
  }
}
function closeSheet() {
  stopAudio(); closeRecordingSilently();
  UI.sheet = null; renderSheet(); renderView();
}
function renderSheet() {
  const sh = UI.sheet;
  if (!sh) { sheetRoot.innerHTML = ''; document.body.classList.remove('sheet-open'); return; }
  document.body.classList.add('sheet-open');
  const old = sheetRoot.querySelector('.sheet'); const oldTop = old ? old.scrollTop : 0;
  let inner = '', label = '';
  if (sh.type === 'word') { inner = wordSheetHTML(sh.id); label = '单词详情'; }
  else if (sh.type === 'practice') { inner = practiceSheetHTML(sh.key); label = '跟读练习'; }
  else if (sh.type === 'install') { inner = installSheetHTML(); label = '添加到主屏幕'; }
  sheetRoot.innerHTML = `<div class="sheet-backdrop" data-act="close-sheet"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${label}"><div class="sheet-grip"></div>${inner}</section>`;
  if (old) { const nw = sheetRoot.querySelector('.sheet'); if (nw) nw.scrollTop = oldTop; }
}
function installSheetHTML() {
  const standalone = window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
  return `<button class="sheet-close" data-act="close-sheet" aria-label="关闭">${icon('x')}</button>
    <div class="install-sheet"><p class="sheet-kicker">iPhone · 安装到主屏幕</p><h2>把鲸词<br>装进手机</h2>
    ${standalone ? `<p class="install-ok">${icon('checkCircle')} 你已经在 App 模式里使用了。</p>` : `<ol class="install-steps"><li><span>1</span><p>用 iPhone 的 <b>Safari</b> 打开本页</p></li><li><span>2</span><p>点地址栏的 <b>分享</b> 按钮（方框向上箭头）</p></li><li><span>3</span><p>往下滑，点 <b>添加到主屏幕</b></p></li><li><span>4</span><p>点右上角 <b>添加</b>，桌面就有鲸词图标了</p></li></ol>`}
    <p class="install-note">装好后从桌面图标打开，没有浏览器地址栏，像原生 App 一样全屏显示；词库和进度会缓存在手机上。</p></div>`;
}

// ---------------------------------------------------------------------------
// Me
// ---------------------------------------------------------------------------
function viewMe() {
  const st = ST.stats(S);
  const remain = Math.max(0, S.settings.dailyNew - (st.today.new || 0));
  return `<div class="page me-page">
    <header class="page-head"><div><p class="eyebrow">MY DESK</p><h1>我的</h1><p class="page-sub">学习档案 · 偏好设置</p></div></header>
    <section class="me-card">
      <div class="me-sun"></div>
      <div class="me-main"><p class="me-hello">你的学习档案</p><div class="me-streak"><strong>${st.streak}</strong><span>天连续学习</span></div><p class="me-points">${st.points} 点学习积分</p></div>
      <div class="me-ring" style="--p:${Math.min(360, st.learned / 6000 * 360)}deg"><div><strong>${st.learned}</strong><span>已学</span></div></div>
    </section>
    <div class="stat-grid">
      <div class="stat-card"><span class="stat-ic teal">${icon('book')}</span><strong>${st.mastered}</strong><small>已掌握单词</small></div>
      <div class="stat-card"><span class="stat-ic orange">${icon('layers')}</span><strong>${st.grammarDone}/12</strong><small>语法课完成</small></div>
      <div class="stat-card"><span class="stat-ic blue">${icon('mic')}</span><strong>${st.spokeCount}/48</strong><small>已开口句子</small></div>
      <div class="stat-card"><span class="stat-ic gold">${icon('target')}</span><strong>${st.speakAvg != null ? st.speakAvg : '—'}</strong><small>口语平均分</small></div>
    </div>

    <section class="setting-card">
      <div class="setting-head"><span class="setting-label">学习偏好</span></div>
      <div class="set-row"><div class="set-copy"><strong>每日新词</strong><small>今天还能学 ${remain} 个</small></div><div class="seg">${[10, 20, 30, 50].map(n => `<button class="${S.settings.dailyNew === n ? 'on' : ''}" data-act="set-goal" data-goal="${n}">${n}</button>`).join('')}</div></div>
      <div class="set-row"><div class="set-copy"><strong>发音偏好</strong><small>单词默认用哪种口音</small></div><div class="seg"><button class="${S.settings.accent === 'us' ? 'on' : ''}" data-act="set-accent" data-accent="us">美音</button><button class="${S.settings.accent === 'uk' ? 'on' : ''}" data-act="set-accent" data-accent="uk">英音</button></div></div>
    </section>

    <section class="setting-card list-card">
      <button class="set-link" data-act="install-help">${icon('download')}<span><b>添加到主屏幕</b><small>iPhone 这样装成 App</small></span>${icon('chevronRight')}</button>
      <button class="set-link" data-act="export-data">${icon('download')}<span><b>导出学习记录</b><small>保存一份本地备份</small></span>${icon('chevronRight')}</button>
      <button class="set-link danger" data-act="reset-data">${icon('trash')}<span><b>${UI.confirmReset ? '再点一次 · 确认清除' : '清除全部学习记录'}</b><small>单词、语法、口语进度都会被清空</small></span>${icon('chevronRight')}</button>
    </section>

    <p class="about">鲸词 v1.1.0 · 6000 核心词 · 12 节语法课 · 48 句口语<br>所有进度只保存在这台手机上。</p>
  </div>`;
}

// ---------------------------------------------------------------------------
// Speech helpers
// ---------------------------------------------------------------------------
function playSentence(key, slow = false) {
  const s = SPEAK_MAP.get(key); if (!s) return;
  playAudioFile(`audio/speaking/${key}.mp3`, { rate: slow ? 0.78 : (S.settings.rate || 1), fallbackText: s.en, accent: S.settings.accent, fallbackRate: slow ? 0.75 : (S.settings.rate || 1) });
}
function playGrammarText(text, src = '') {
  if (src) {
    playAudioFile(src, { rate: S.settings.rate || 1, fallbackText: text, accent: S.settings.accent, fallbackRate: S.settings.rate || 1 });
    return;
  }
  stopAudio();
  speakText(text, { accent: S.settings.accent, rate: S.settings.rate || 1 });
}
function exportData() {
  try {
    const blob = new Blob([JSON.stringify({ app: 'jingci', exportedAt: new Date().toISOString(), state: S }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `jingci-backup-${ST.todayKey()}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('学习记录已导出');
  } catch (e) { toast('导出失败，请再试一次'); }
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const act = el.dataset.act;
  if (act === 'tab') { go(el.dataset.tab); return; }
  if (act === 'start-study') { startStudy(el.dataset.mode || 'daily'); return; }
  if (act === 'study-close') { closeStudy(); return; }
  if (act === 'study-reveal') {
    if (!UI.study || UI.study.revealed || UI.study.done) return;
    UI.study.revealed = true; renderView(); return;
  }
  if (act === 'study-play') { const c = currentStudy(); if (c) playWord(c.w.w, S.settings.accent, c.w.a, S.settings.rate || 1); return; }
  if (act === 'study-example') { const c = currentStudy(); if (c && c.w.ex) speakText(c.w.ex, { accent: S.settings.accent, rate: S.settings.rate || 1 }); return; }
  if (act === 'study-rate') {
    if (!UI.study || !UI.study.revealed || UI.study.done) return;
    const c = currentStudy(); if (!c) return;
    ST.rateWord(S, c.item.id, el.dataset.grade); UI.study.results[el.dataset.grade]++; ST.saveState(S);
    UI.study.i++; UI.study.revealed = false; if (UI.study.i >= UI.study.items.length) UI.study.done = true;
    renderView({ scrollTop: true }); return;
  }
  if (act === 'open-word') { UI.sheet = { type: 'word', id: Number(el.dataset.id) }; renderSheet(); return; }
  if (act === 'close-sheet') { closeSheet(); return; }
  if (act === 'play-word') { const id = Number(el.dataset.id), w = WORDS[id]; playWord(w.w, el.dataset.accent || S.settings.accent, w.a, S.settings.rate || 1); return; }
  if (act === 'play-example') { const w = WORDS[Number(el.dataset.id)]; if (w.ex) { stopAudio(); speakText(w.ex, { accent: S.settings.accent, rate: S.settings.rate || 1 }); } return; }
  if (act === 'toggle-fav') { toggleFavWord(Number(el.dataset.id)); return; }
  if (act === 'toggle-master') { toggleMasterWord(Number(el.dataset.id)); return; }
  if (act === 'filter') { UI.filter = el.dataset.filter; UI.listLimit = 30; renderView(); return; }
  if (act === 'clear-search') { UI.query = ''; UI.listLimit = 30; renderView(); return; }
  if (act === 'more-words') { UI.listLimit += 30; updateWordList(); return; }
  if (act === 'open-grammar') { UI.grammarId = el.dataset.id; UI.quizAnswers = {}; stopAudio(); renderNav(); renderView({ scrollTop: true }); return; }
  if (act === 'grammar-back') { UI.grammarId = null; UI.quizAnswers = {}; stopAudio(); renderNav(); renderView({ scrollTop: true }); return; }
  if (act === 'answer-quiz') {
    if (!UI.grammarId) return; const qi = Number(el.dataset.q), oi = Number(el.dataset.opt);
    if (UI.quizAnswers[qi] !== undefined) return;
    UI.quizAnswers[qi] = oi;
    const g = GRAMMAR_MAP.get(UI.grammarId);
    if (Object.keys(UI.quizAnswers).length === g.quiz.length) {
      const score = g.quiz.filter((q, i) => UI.quizAnswers[i] === q.a).length;
      ST.markGrammar(S, g.id, score, g.quiz.length); ST.saveState(S);
    }
    renderView(); return;
  }
  if (act === 'grammar-retry') { UI.quizAnswers = {}; const q = document.getElementById('grammar-quiz'); if (q) q.scrollIntoView({ block: 'start', behavior: 'smooth' }); renderView(); return; }
  if (act === 'play-text') { playGrammarText(el.dataset.text || '', el.dataset.src || ''); return; }
  if (act === 'toggle-pack') { UI.speakingPack = UI.speakingPack === el.dataset.pack ? null : el.dataset.pack; renderView(); return; }
  if (act === 'open-practice') { UI.rec = { status: 'idle' }; UI.score = null; UI.sheet = { type: 'practice', key: el.dataset.key }; stopAudio(); renderSheet(); return; }
  if (act === 'play-sentence') { playSentence(el.dataset.key, false); return; }
  if (act === 'play-practice') { playSentence(el.dataset.key, el.dataset.slow === '1'); return; }
  if (act === 'rec-toggle') { if (UI.rec?.status === 'recording') stopRec(); else startRec(); return; }
  if (act === 'score-start' || act === 'score-retry') { startScoring(); return; }
  if (act === 'score-stop') { if (recognizer) { try { recognizer.stop(); } catch (e) {} } return; }
  if (act === 'practice-done') { closeSheet(); toast('跟读完成，继续保持'); return; }
  if (act === 'install-help') { UI.sheet = { type: 'install' }; renderSheet(); return; }
  if (act === 'set-goal') { S.settings.dailyNew = Number(el.dataset.goal); ST.saveState(S); renderView(); toast(`每日新词设为 ${S.settings.dailyNew} 个`); return; }
  if (act === 'set-accent') { S.settings.accent = el.dataset.accent; ST.saveState(S); renderView(); return; }
  if (act === 'export-data') { exportData(); return; }
  if (act === 'reset-data') {
    if (!UI.confirmReset) { UI.confirmReset = true; renderView(); setTimeout(() => { if (UI.confirmReset) { UI.confirmReset = false; if (UI.tab === 'me') renderView(); } }, 4500); return; }
    S = ST.resetState(); ST.saveState(S); UI.confirmReset = false; UI.study = null; UI.grammarId = null; UI.sheet = null; UI.tab = 'home'; renderSheet(); renderNav(); renderView({ scrollTop: true }); toast('学习记录已清空'); return;
  }
});

document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'word-search') {
    UI.query = e.target.value; UI.listLimit = 30; updateWordList();
    const c = document.getElementById('search-clear'); if (c) c.classList.toggle('hidden', !UI.query);
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (UI.sheet) closeSheet();
    else if (UI.study) closeStudy();
    else if (UI.grammarId) { UI.grammarId = null; UI.quizAnswers = {}; renderNav(); renderView(); }
  }
});

function toggleFavWord(id) {
  const on = ST.toggleFav(S, id); ST.saveState(S); toast(on ? '已收藏' : '已取消收藏'); renderSheet();
  if (!UI.sheet) renderView();
}
function toggleMasterWord(id) {
  const on = ST.toggleMaster(S, id); ST.saveState(S); toast(on ? '已标记为掌握' : '已取消掌握'); renderSheet();
  if (!UI.sheet) renderView();
}

boot();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
