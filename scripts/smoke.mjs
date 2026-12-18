import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
mkdirSync('snapshots', { recursive: true });
const base = process.argv[2] || 'http://127.0.0.1:5181/';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-webgl', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 });
try { await page.waitForFunction(() => window.__JINGCI__ && !document.getElementById('boot'), null, { timeout: 30000 }); } catch (e) { errs.push('WAIT: ' + e.message); }
await page.waitForTimeout(700);
await page.screenshot({ path: 'snapshots/smoke-home.png' });
console.log('title', await page.title());
console.log('stats', await page.evaluate(() => window.__JINGCI__ ? JSON.stringify({ words: window.__JINGCI__.words.length, stats: window.__JINGCI__.stats(), ui: window.__JINGCI__.ui.tab }) : 'no __JINGCI__'));
if (errs.length) console.log(errs.join('\n')); else console.log('NO ERRORS');
await browser.close();
