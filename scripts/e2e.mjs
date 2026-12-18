// 鲸词 · iPhone 尺寸实机 E2E（Playwright + Chrome 假麦克风）
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
mkdirSync('snapshots', { recursive: true });
const url = process.argv[2] || 'http://127.0.0.1:5181/';
let pass = 0, fail = 0;
const errors = [];
const check = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (cond) pass++; else fail++; };

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  acceptDownloads: true,
});
await context.grantPermissions(['microphone'], { origin: new URL(url).origin });
const page = await context.newPage();
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 600)); });
const ev = (fn, arg) => page.evaluate(fn, arg);
const ready = () => page.waitForFunction(() => window.__JINGCI__ && !document.getElementById('boot'), null, { timeout: 45000 });
const tab = async (name) => { await page.click(`#tabbar [data-act="tab"][data-tab="${name}"]`); await page.waitForTimeout(250); };

await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await ready(); await page.waitForTimeout(500);

// ---- 1. Word data integrity ----
const dc = await ev(() => {
  const w = window.__JINGCI__.words;
  const order = window.__JINGCI__.order;
  return { n: w.length, uniq: new Set(w.map(x => x.w)).size, alpha: w.every(x => /^[a-z]+$/.test(x.w)), t: w.every(x => x.t && x.t.length), ex: w.filter(x => x.ex).length, ez: w.filter(x => x.ez).length, au: w.filter(x => x.a & 1).length, phones: w.filter(x => x.us || x.uk).length, first: w[0].w,
    orderLen: order?.length, orderUniq: order ? new Set(order).size : 0, orderHead: order?.slice(0, 8).map(i => w[i].w), orderZip: order ? order.every((id, i) => id === i) : true,
    sortedStore: w.every((x, i) => i === 0 || w[i - 1].w.localeCompare(x.w) <= 0) };
});
check(dc.n === 6000 && dc.uniq === 6000, `词库恰好 6000 个不重复的单词 (${dc.n}/${dc.uniq})`);
check(dc.alpha && dc.t, '每个词条都是纯字母单词且带中文释义');
check(dc.ex >= 5000 && dc.ez >= 4500, `例句覆盖 ${dc.ex} 个（带译文 ${dc.ez} 个）`);
check(dc.au >= 5300 && dc.phones >= 5990, `发音数据：${dc.au} 个真人美音录音，${dc.phones} 个带音标`);
check(dc.orderLen === 6000 && dc.orderUniq === 6000 && !dc.orderZip, `另有 6000 词洗牌顺序（不是 A→Z）：${dc.orderHead.join(' → ')} …`);
check(dc.first === 'abandon' && dc.sortedStore, '词库下标保持稳定（兼容旧进度），排序只由 order 驱动');
check(await page.locator('#tabbar .nav-item').count() === 5, '底部 5 个 Tab：首页/单词/语法/口语/我的');
const sc = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
check(sc, '390px 视口无横向溢出');

// ---- 2. Study session: reveal + good + close ----
await page.click('.hero-btn'); await page.waitForTimeout(300);
const firstId = await ev(() => window.__JINGCI__.order[0]);
const firstWord = dc.orderHead[0];
let st = await ev(() => ({ study: !!window.__JINGCI__.ui.study, total: window.__JINGCI__.ui.study?.items.length, word: document.querySelector('.study-card .sc-word')?.textContent || document.querySelector('.sc-word')?.textContent, firstRowId: document.querySelector('.hero-btn') ? null : null }));
check(st.study && st.total === 20 && st.word === firstWord, `开始今日学习进入学习卡：20 个新词，第一张 ${firstWord}（乱序第一词）`);
check(await ev(() => document.getElementById('tabbar').offsetParent === null), '学习页进入沉浸模式，隐藏底部 Tab');
await page.click('.front-card .sc-word'); await page.waitForTimeout(250);
check(await page.locator('.back-card .sc-defs li').count() > 0 && await page.locator('.back-card .sc-ex').count() === 1, '点击卡片翻开释义和例句');
await page.click('[data-act="study-rate"][data-grade="good"]'); await page.waitForTimeout(250);
st = await ev(() => { const g = window.__JINGCI__, S = g.state(), st = g.stats(); return { i: g.ui.study?.i, seen: !!S.progress[String(window.__JINGCI__.order[0])]?.seen, dn: g.ui.study?.results.good, learned: st.learned, todayNew: st.today.new }; });
check(st.i === 1 && st.seen && st.dn === 1 && st.learned === 1 && st.todayNew === 1, `认识 → 记录 SRS 进度，今日新词 1/20 (${JSON.stringify(st)})`);
await page.click('.study-top [data-act="study-close"]'); await page.waitForTimeout(250);
check(await ev(() => document.querySelector('.hero-count strong')?.textContent === '1'), '回到首页，今日新词进度显示 1');

// Force due review to verify review path
await ev(() => { const g = window.__JINGCI__, S = g.state(); S.progress[String(g.order[0])].due = Date.now() - 1000; g.save(); });
await tab('words'); await tab('home');
check(await ev(() => document.querySelector('.hero-note')?.textContent.includes('1 个词在等你复习')), '到期复习词会出现在首页提示里');
await page.click('.hero-mini[data-mode="review"]'); await page.waitForTimeout(250);
check(await ev(() => window.__JINGCI__.ui.study?.items.length === 1 && window.__JINGCI__.ui.study.items[0].type === 'review'), '只复习 → 队列里只有到期的那 1 个词');
await page.click('.front-card .sc-word'); await page.waitForTimeout(200); await page.click('[data-act="study-rate"][data-grade="good"]'); await page.waitForTimeout(250);
check(await page.locator('.study-done-page').count() === 1, '完成一张复习卡后出现本轮总结');
await page.click('.study-done-page [data-act="study-close"]'); await page.waitForTimeout(250);
const afterReview = await ev(() => { const s = window.__JINGCI__.stats(); return { due: s.due, review: s.today.review, learned: s.learned }; });
check(afterReview.due === 0 && afterReview.review === 1 && afterReview.learned === 1, `复习计数正确 (${JSON.stringify(afterReview)})`);

// ---- 3. Words: search, detail sheet, audio hook, favorite, filter ----
await tab('words');
check(await page.locator('.word-row').count() > 10, '单词列表已渲染');
await page.fill('#word-search', 'apple'); await page.waitForTimeout(200);
let txt = await page.locator('#word-list').innerText();
check(txt.includes('apple') && txt.includes('苹果'), '搜索 apple 同时命中英文和中文释义');
await page.click('#search-clear'); await page.waitForTimeout(200);
check((await ev(() => document.querySelector('#word-count')?.textContent)).includes('6000'), '清空搜索恢复 6000 个词');
await page.fill('#word-search', 'abandon'); await page.waitForTimeout(200);
check(await page.locator('.word-row[data-id="0"]').count() === 1, '乱序列表里搜索 abandon 也能找到（进度按词条 id 绑定，不随乱序丢失）');
await page.click('.word-row[data-id="0"]'); await page.waitForTimeout(300);
check(await page.locator('.word-sheet .ws-word').textContent() === 'abandon' && (await page.locator('.word-sheet').innerText()).includes('放弃'), '点击单词打开详情抽屉：拼写、音标、释义');
await ev(() => {
  window.__audioLog = [];
  window.__spoken = [];
  window.__RealAudio = window.Audio;
  window.Audio = function (url) {
    window.__audioLog.push(String(url));
    const o = { preload: '', playbackRate: 1, onerror: null, onplaying: null, readyState: 0, pause() {}, addEventListener() {} };
    o.play = () => { setTimeout(() => { if (o.onplaying) o.onplaying(); }, 0); return Promise.resolve(); };
    return o;
  };
  try {
    window.speechSynthesis.speak = (u) => window.__spoken.push({ text: u.text, lang: u.lang });
    window.speechSynthesis.cancel = () => {};
  } catch (e) {
    try { Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak(u) { window.__spoken.push({ text: u.text, lang: u.lang }); }, cancel() {}, getVoices() { return []; } } }); } catch (e2) {}
  }
});
await page.click('.phon[data-accent="us"]'); await page.waitForTimeout(80);
await page.click('.phon[data-accent="uk"]'); await page.waitForTimeout(80);
let audioLog = await ev(() => window.__audioLog.slice());
check(audioLog.some(u => u.includes('/audio/us/abandon.mp3')) && audioLog.some(u => u.includes('/audio/uk/abandon.mp3')), `点美/英音标按钮请求真人录音 (${audioLog.length} 次)`);
await ev(() => window.__JINGCI__.speech.playWord('can', 'us', 0, 1)); await page.waitForTimeout(80);
let spoken = await ev(() => window.__spoken.splice(0));
audioLog = await ev(() => window.__audioLog.slice());
check(audioLog.some(u => u.includes('/audio/words/us/can.mp3')), '缺真人录音的词改用预生成的神经网络配音 (can → audio/words/us/can.mp3)');
await ev(() => {
  window.Audio = function (url) {
    window.__audioLog.push(String(url));
    return { preload: '', playbackRate: 1, onerror: null, onplaying: null, readyState: 0, play() { return Promise.reject(new Error('offline')); }, pause() {}, addEventListener() {} };
  };
  window.__JINGCI__.speech.playWord('abandon', 'us', 3, 1);
});
await page.waitForTimeout(120);
spoken = await ev(() => window.__spoken.splice(0));
check(spoken.some(x => x.text === 'abandon' && x.lang === 'en-US'), '录音加载失败时才回退到系统语音合成兜底');
await page.click('[data-act="play-example"]'); await page.waitForTimeout(80);
spoken = await ev(() => window.__spoken.splice(0));
check(spoken.length > 0 && spoken[0].text.includes('abandon'), '例句支持点击朗读');
await page.click('.ws-actions [data-act="toggle-fav"]'); await page.waitForTimeout(200);
check(await ev(() => window.__JINGCI__.state().progress['0']?.fav === true) && await page.locator('.ws-actions [data-act="toggle-fav"].on').count() === 1, '收藏按钮写入本地进度并即时点亮');
await page.click('.sheet-close'); await page.waitForTimeout(200);
check(await page.locator('.word-row[data-id="0"] .wr-fav').count() === 1, '关闭抽屉后列表同步星星标记');
await page.click('#search-clear'); await page.waitForTimeout(200);
await page.click('.chip[data-filter="fav"]'); await page.waitForTimeout(200);
check((await ev(() => document.querySelector('#word-count')?.textContent)) === '1 个词' && (await page.locator('#word-list').innerText()).includes('abandon'), '收藏筛选只显示收藏词');
await page.click('.chip[data-filter="all"]'); await page.waitForTimeout(200);
await page.evaluate(() => { window.Audio = window.__RealAudio; });

// ---- 4. Grammar: map + lesson + quiz + progress ----
await tab('grammar');
const lessonNos = await page.$$eval('.lesson-no', els => els.map(e => e.textContent));
check(await page.locator('.lesson-card').count() === 12 && lessonNos.join(',') === '01,02,03,04,05,06,07,08,09,10,11,12', `语法地图 12 课，编号连续 (${lessonNos.join(',')})`);
await page.click('[data-act="open-grammar"][data-id="sentence"]'); await page.waitForTimeout(300);
check((await page.locator('.lesson-hero h1').textContent()).includes('句子骨架') && (await page.locator('.formula-card p').textContent()).includes('S + V'), '打开第 1 课：标题、核心公式、讲解');
check(await page.locator('.qq-opt').count() === 12 && await page.locator('.quiz-q').count() === 3, '第 1 课随堂测 3 题 × 4 选项');
const answers = await ev(() => window.__JINGCI__.grammar.find(g => g.id === 'sentence').quiz.map(q => q.a));
for (let i = 0; i < answers.length; i++) { await page.click(`[data-act="answer-quiz"][data-q="${i}"][data-opt="${answers[i]}"]`); await page.waitForTimeout(120); }
let gr = await ev(() => ({ s: window.__JINGCI__.state().grammar.sentence, d: window.__JINGCI__.state().daily[Object.keys(window.__JINGCI__.state().daily)[0]] }));
check(gr.s?.completed && gr.s.best === 3 && gr.s.total === 3, `三题全对 → 自动记录语法完成 (${JSON.stringify(gr.s)})`);
check((await page.locator('.quiz-result').innerText()).includes('3 / 3'), '测验结果卡显示答对 3 / 3');
await page.click('.detail-top [data-act="grammar-back"]'); await page.waitForTimeout(250);
check((await page.locator('.gp-copy strong').innerText()).startsWith('1'), '返回语法地图，完成进度变为 1/12');

// ---- 5. Speaking: pack, practice sheet, TTS hook, recorder ----
await tab('speaking');
check(await page.locator('.pack').count() === 8 && await page.locator('.pack.open .sent-row').count() === 6, '口语页 8 个场景，首个展开有 6 句');
check((await page.locator('.pack.open .pack-info small').textContent()).includes('配音 Ava'), '每个场景标注了不同的神经配音音色');
await ev(() => {
  window.__spoken = []; window.__audioLog = [];
  window.Audio = function (url) {
    window.__audioLog.push(String(url));
    const o = { preload: '', playbackRate: 1, onerror: null, onplaying: null, readyState: 2, pause() {}, addEventListener() {} };
    window.__lastAudio = o;
    o.play = () => { setTimeout(() => { if (o.onplaying) o.onplaying(); }, 0); return Promise.resolve(); };
    return o;
  };
});
await page.click('.pack-body [data-act="open-practice"][data-key="meet-0"]'); await page.waitForTimeout(400);
check((await page.locator('.practice-sheet .ps-en').textContent()).includes('Nice to meet you'), '打开跟读抽屉：英文句子 + 中文 + 建议');
check((await page.locator('.ps-voice').textContent()).includes('Ava'), '跟读抽屉显示当前示范音色 Ava · 美式女声');
await page.click('.listen-btn[data-act="play-practice"][data-key="meet-0"][data-slow="0"]'); await page.waitForTimeout(120);
let spAudio = await ev(() => window.__audioLog.slice());
check(spAudio.some(u => u.includes('audio/speaking/meet-0.mp3')), '点“听示范”播放预生成的神经配音文件，不再使用机器 TTS');
await page.click('.listen-btn[data-act="play-practice"][data-key="meet-0"][data-slow="1"]'); await page.waitForTimeout(80);
check(await ev(() => window.__lastAudio?.playbackRate === 0.78), '慢速示范用同一段真人感音频 0.78× 播放');
await page.click('.rec-btn[data-act="rec-toggle"]');
await page.waitForFunction(() => window.__JINGCI__.ui.rec?.status === 'recording', null, { timeout: 15000 }).catch(() => {});
check(await ev(() => window.__JINGCI__.ui.rec?.status === 'recording'), '点击录音 → 取得假麦克风并进入录音状态');
await page.waitForTimeout(500);
check(await page.locator('#rec-time').count() === 1 && await page.locator('.rec-bars i').count() === 5, '录音中显示计时和声波动画');
await page.click('.rec-btn[data-act="rec-toggle"]');
await page.waitForFunction(() => window.__JINGCI__.ui.rec?.status === 'ready', null, { timeout: 15000 }).catch(() => {});
const recRes = await ev(() => ({ status: window.__JINGCI__.ui.rec?.status, url: document.querySelector('.rec-audio')?.getAttribute('src') || '', spoke: window.__JINGCI__.state().speaking['meet-0'] }));
check(recRes.status === 'ready' && recRes.url.startsWith('blob:') && recRes.spoke?.count === 1, `结束录音生成可回放的本地音频，口语进度 +1 (${recRes.status}, ${recRes.url.slice(0, 22)}…)`);
check(await page.locator('.rec-ready-actions [data-act="practice-done"]').count() === 1, '录完出现“重录 / 完成跟读”');

// ---- 5b. Speaking score: fake Web Speech recognition → transcript alignment → score ----
await ev(() => {
  window.__fakeTranscript = 'Hi I am Lin nice to meet you';
  class FakeSR {
    constructor() { this.lang = ''; this.interimResults = false; this.continuous = false; this.maxAlternatives = 1; window.__lastSR = this; }
    start() { setTimeout(() => { const res = [{ transcript: window.__fakeTranscript }]; res.isFinal = true; const ev = { resultIndex: 0, results: [res] }; if (this.onresult) this.onresult(ev); if (this.onend) this.onend(); }, 20); }
    stop() { if (this.onend) this.onend(); } abort() {}
  }
  window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
});
check(await ev(() => window.__JINGCI__.speech.scoreSentence("Hi, I'm Lin. Nice to meet you.", 'hi i am lin nice to meet you', 2.4).score >= 92), '评分函数：完全匹配 → 92 分以上');
check(await ev(() => window.__JINGCI__.speech.scoreSentence("Hi, I'm Lin. Nice to meet you.", 'hello world', 2.0).verdict === 'retry'), '评分函数：完全不对 → 识别有误');
await page.click('[data-act="score-start"]');
await page.waitForFunction(() => window.__JINGCI__.ui.score?.status === 'done', null, { timeout: 10000 }).catch(() => {});
let scored = await ev(() => { const g = window.__JINGCI__, sc = g.ui.score, p = g.state().speaking['meet-0']; return { status: sc?.status, score: sc?.result?.score, verdict: sc?.result?.verdict, label: sc?.result?.verdictLabel, hits: document.querySelectorAll('.tok.hit').length, misses: document.querySelectorAll('.tok.miss').length, ring: document.querySelector('.score-ring strong')?.textContent, p }; });
check(scored.status === 'done' && scored.verdict === 'perfect' && scored.score >= 92 && scored.hits === 8 && scored.misses === 0, `完整读出句子 → 识别正确并打分 (${scored.score} 分，${scored.label})`);
check(scored.ring === String(scored.score) && scored.p?.bestScore === scored.score, '分数显示在评分环，并写入 bestScore（最高分）');
await ev(() => { window.__fakeTranscript = 'Hi I am Lin nice to see you'; });
await page.click('[data-act="score-retry"]');
await page.waitForFunction(() => window.__JINGCI__.ui.score?.status === 'done' && window.__JINGCI__.ui.score.result.verdict !== 'perfect', null, { timeout: 10000 }).catch(() => {});
let scored2 = await ev(() => { const sc = window.__JINGCI__.ui.score; return { verdict: sc?.result?.verdict, score: sc?.result?.score, misses: document.querySelectorAll('.tok.miss').length, wrong: document.querySelector('.score-wrong')?.textContent || '', p: window.__JINGCI__.state().speaking['meet-0'] }; });
check(scored2.verdict === 'good' && scored2.score < scored.score && scored2.misses === 1 && scored2.wrong.includes('meet') && scored2.p.bestScore === scored.score, `漏读/读错一个词 → 标红并扣分 (${scored2.score} 分，${scored2.verdict})`);
await ev(() => { window.__fakeTranscript = 'hello world'; });
await page.click('[data-act="score-retry"]');
await page.waitForFunction(() => window.__JINGCI__.ui.score?.status === 'done' && window.__JINGCI__.ui.score.result.verdict === 'retry', null, { timeout: 10000 }).catch(() => {});
let scored3 = await ev(() => { const sc = window.__JINGCI__.ui.score; return { verdict: sc?.result?.verdict, label: sc?.result?.verdictLabel, score: sc?.result?.score }; });
check(scored3.verdict === 'retry' && scored3.score < 50 && /识别有误/.test(scored3.label || ''), `完全说错 → 识别有误 (${scored3.score} 分：${scored3.label})`);
await page.click('.rec-ready-actions [data-act="practice-done"]'); await page.waitForTimeout(250);
check(await page.locator('.sheet').count() === 0 && (await page.locator('.section-head span').textContent()).includes('1/48'), '完成跟读关闭抽屉，口语已开口 1/48');
check((await ev(() => window.__JINGCI__.stats().speakAvg)) === scored.score && (await page.locator('.section-head span').textContent()).includes(`均分 ${scored.score}`), '口语均分写入统计并显示在口语页');

// ---- 6. Me: settings, install help, export, persistence ----
await tab('me');
const meText = await page.locator('.me-page').innerText();
check(meText.includes('1') && meText.includes('1/12'), '“我的”汇总学习档案数据');
await page.click('[data-act="set-goal"][data-goal="10"]'); await page.waitForTimeout(150);
check(await ev(() => window.__JINGCI__.state().settings.dailyNew === 10), '每日新词目标可改为 10');
await page.click('[data-act="set-accent"][data-accent="uk"]'); await page.waitForTimeout(150);
check(await ev(() => window.__JINGCI__.state().settings.accent === 'uk'), '发音偏好可切换成英音');
await page.click('[data-act="install-help"]'); await page.waitForTimeout(200);
check(await page.locator('.install-steps li').count() === 4 && (await page.locator('.install-sheet').innerText()).includes('添加到主屏幕'), '“添加到主屏幕”给出 iPhone Safari 四步安装指引');
await page.click('.sheet-close'); await page.waitForTimeout(200);
let dl = null;
try { const p = page.waitForEvent('download', { timeout: 5000 }); await page.click('[data-act="export-data"]'); dl = await p; } catch (e) {}
check(dl && /jingci-backup-\d{4}-\d{2}-\d{2}\.json/.test(dl.suggestedFilename()), `导出学习记录下载 JSON 备份 (${dl?.suggestedFilename?.() || 'n/a'})`);

await page.reload({ waitUntil: 'domcontentloaded' }); await ready(); await page.waitForTimeout(400);
let persisted = await ev(() => { const g = window.__JINGCI__, s = g.stats(), S = g.state(); return { learned: s.learned, grammar: s.grammarDone, spoke: s.spokeCount, goal: S.settings.dailyNew, accent: S.settings.accent, fav: S.progress['0']?.fav, dailyNew: s.today.new, best: S.speaking['meet-0']?.bestScore, avg: s.speakAvg }; });
check(persisted.learned === 1 && persisted.grammar === 1 && persisted.spoke === 1 && persisted.goal === 10 && persisted.accent === 'uk' && persisted.fav === true && persisted.best >= 92 && persisted.avg === persisted.best, `刷新后所有学习进度、口语最高分和偏好仍保留 (${JSON.stringify(persisted)})`);
await tab('me');
await page.click('[data-act="reset-data"]'); await page.waitForTimeout(150);
check(await ev(() => window.__JINGCI__.ui.confirmReset === true) && (await page.locator('[data-act="reset-data"]').innerText()).includes('再点一次'), '清除记录需要二次确认');
await page.click('[data-act="reset-data"]'); await page.waitForTimeout(200);
const afterReset = await ev(() => window.__JINGCI__.stats());
check(afterReset.learned === 0 && afterReset.grammarDone === 0 && afterReset.spokeCount === 0, '二次确认后学习记录清零');

// ---- 7. PWA: manifest, icons, service worker, offline ----
const manifest = await ev(async () => { const r = await fetch('./manifest.webmanifest'); const j = await r.json(); return { name: j.name, short: j.short_name, display: j.display, start: j.start_url, icons: j.icons.length, theme: j.theme_color }; });
check(manifest.display === 'standalone' && manifest.icons === 3 && manifest.name.includes('鲸词') && manifest.short === '鲸词', `PWA manifest 完整 (${JSON.stringify(manifest)})`);
let iconsOk = true;
for (const p of ['icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/icon-maskable-512.png']) { const r = await page.evaluate(async (p) => (await fetch(p)).ok, p); if (!r) iconsOk = false; }
check(iconsOk, '三套 PWA 图标 + apple-touch-icon 均可访问');
const swReady = await ev(async () => { try { const r = await navigator.serviceWorker.ready; return { active: !!r.active, scope: r.scope }; } catch (e) { return { active: false, err: String(e) }; } });
check(swReady.active === true, `Service Worker 已激活 (${swReady.scope || ''})`);
await page.waitForTimeout(700);
const ctl = await ev(() => !!navigator.serviceWorker.controller);
check(ctl, '页面被 Service Worker 接管，可离线启动');
if (ctl) {
  await context.setOffline(true);
  try {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 25000 });
    await ready(); await page.waitForTimeout(500);
    const off = await ev(() => ({ words: window.__JINGCI__.words.length, title: document.title }));
    check(off.words === 6000, `断网后重新打开仍能进入首页并加载 6000 词 (${off.words})`);
  } catch (e) { check(false, '断网重建失败：' + e.message.slice(0, 120)); }
  await context.setOffline(false);
  await page.waitForTimeout(200);
}

console.log(`\n${fail === 0 ? 'ALL PASS' : 'FAILED'} · ${pass} passed, ${fail} failed`);
if (errors.length) console.log('RUNTIME ERRORS\n' + errors.slice(0, 15).join('\n')); else console.log('NO RUNTIME ERRORS');
await browser.close();
process.exit(fail ? 1 : 0);
