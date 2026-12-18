import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const dir = path.join(import.meta.dirname, '..', 'icons');
const svg = fs.readFileSync(path.join(dir, 'favicon.svg'), 'utf8');
const svgSquare = svg.replace('rx="112"', 'rx="0"');
const data = (s) => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64');

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox'] });

async function shot(size, name, inner, bg = 'transparent') {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<style>html,body{margin:0;width:100%;height:100%;background:${bg};overflow:hidden}img{display:block;width:100%;height:100%}</style>${inner}`, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(dir, name), omitBackground: bg === 'transparent' });
  await page.close();
  console.log('made', name);
}

for (const s of [192, 512]) await shot(s, `icon-${s}.png`, `<img src="${data(svg)}">`);
await shot(180, 'apple-touch-icon.png', `<img src="${data(svgSquare)}">`, '#143f3a');
// Maskable: full-bleed background with the mark kept inside the 80% safe zone.
const mask = `<div style="width:100%;height:100%;background:#143f3a;display:grid;place-items:center"><img src="${data(svgSquare)}" style="width:80%;height:80%;border-radius:26%"></div>`;
await shot(512, 'icon-maskable-512.png', mask, '#143f3a');
await browser.close();
