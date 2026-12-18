import { chromium } from 'playwright-core';
const base = process.argv[2] || 'http://127.0.0.1:5181/';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => window.__JINGCI__ && !document.getElementById('boot'), null, { timeout: 30000 });
await page.waitForTimeout(500);
for (const tab of ['words', 'grammar', 'speaking', 'me']) {
  await page.click(`[data-act="tab"][data-tab="${tab}"]`);
  await page.waitForTimeout(450);
  await page.screenshot({ path: `snapshots/smoke-${tab}.png` });
  console.log(tab, 'ok');
}
if (errs.length) console.log(errs.join('\n')); else console.log('NO ERRORS');
await browser.close();
