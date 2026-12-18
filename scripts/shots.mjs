import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
mkdirSync('docs', { recursive: true });
const url = process.argv[2] || 'http://127.0.0.1:5181/';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
await ctx.grantPermissions(['microphone'], { origin: new URL(url).origin });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const ev = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name) => { await page.waitForTimeout(340); await page.screenshot({ path: `docs/${name}.png` }); console.log('shot', name); };
await page.goto(url, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__JINGCI__ && !document.getElementById('boot'), null, { timeout: 45000 });
await page.waitForTimeout(500);
await shot('01-home');

// study front / back
await page.click('.hero-btn'); await shot('02-study-front');
await page.click('.front-card .sc-word'); await shot('03-study-back');
await page.click('[data-act="study-rate"][data-grade="good"]'); await page.waitForTimeout(200);
await page.click('.study-top [data-act="study-close"]'); await page.waitForTimeout(250);

// words + word sheet
await page.click('#tabbar [data-tab="words"]'); await shot('04-words');
await ev(() => { const g = window.__JINGCI__; const row = [...document.querySelectorAll('.word-row')].find(r => { const w = g.words[Number(r.dataset.id)]; return w.ex && w.ez && w.t.length > 1; }) || document.querySelector('.word-row'); row.click(); });
await shot('05-word-sheet');
await page.click('.sheet-close'); await page.waitForTimeout(200);

// grammar list + detail
await page.click('#tabbar [data-tab="grammar"]'); await shot('06-grammar');
await page.click('[data-act="open-grammar"][data-id="sentence"]'); await shot('07-grammar-detail');
await ev(() => { const q = document.getElementById('grammar-quiz'); if (q) q.scrollIntoView({ block: 'start' }); });
await page.waitForTimeout(350); await page.screenshot({ path: 'docs/08-grammar-quiz.png' }); console.log('shot', '08-grammar-quiz');
await page.click('.detail-top [data-act="grammar-back"]'); await page.waitForTimeout(200);

// speaking + practice sheet + recording
await page.click('#tabbar [data-tab="speaking"]'); await shot('09-speaking');
await page.click('.pack-body [data-act="open-practice"][data-key="meet-0"]'); await shot('10-practice-sheet');
await page.click('.rec-btn[data-act="rec-toggle"]');
await page.waitForFunction(() => window.__JINGCI__.ui.rec?.status === 'recording', null, { timeout: 10000 }).catch(() => {});
await page.waitForTimeout(500); await shot('11-recording');
await page.click('.rec-btn[data-act="rec-toggle"]');
await page.waitForFunction(() => window.__JINGCI__.ui.rec?.status === 'ready', null, { timeout: 10000 }).catch(() => {});
await shot('12-recording-ready');
await ev(() => {
  window.__fakeTranscript = 'Hi I am Lin nice to meet you';
  class FakeSR {
    start() { const self = this; setTimeout(() => { const res = [{ transcript: window.__fakeTranscript }]; res.isFinal = true; if (self.onresult) self.onresult({ resultIndex: 0, results: [res] }); setTimeout(() => { if (self.onend) self.onend(); }, 2600); }, 20); }
    stop() {} abort() {}
  }
  window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
});
await page.click('[data-act="score-start"]');
await page.waitForFunction(() => window.__JINGCI__.ui.score?.status === 'done', null, { timeout: 10000 }).catch(() => {});
await shot('16-score-result');
await ev(() => { window.__fakeTranscript = 'Hi I am Lin nice to see you'; });
await page.click('[data-act="score-retry"]');
await page.waitForFunction(() => window.__JINGCI__.ui.score?.status === 'done' && window.__JINGCI__.ui.score.result.verdict !== 'perfect', null, { timeout: 10000 }).catch(() => {});
await shot('17-score-retry');
await page.click('.sheet-close'); await page.waitForTimeout(200);

// me
await page.click('#tabbar [data-tab="me"]'); await shot('13-me');
await page.click('[data-act="install-help"]'); await shot('14-install');
await page.click('.sheet-close'); await page.waitForTimeout(200);

// home with a bit of progress
await ev(() => {
  const g = window.__JINGCI__, S = g.state();
  S.grammar.sentence = { completed: true, best: 3, last: 3, total: 3, attempts: 1, attemptDay: Object.keys(S.daily)[0], at: Date.now() };
  S.speaking['meet-0'] = { ...(S.speaking['meet-0'] || {}), count: 2, last: Date.now(), lastDay: Object.keys(S.daily)[0] };
  g.save();
});
await page.click('#tabbar [data-tab="home"]'); await shot('15-home-progress');
console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'NO ERRORS');
await browser.close();
