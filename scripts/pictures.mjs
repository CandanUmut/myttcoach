// Makes docs/screens.png and public/og-image.png from the built app (icons: make-icons.mjs).
// Usage: npm run build && npx vite preview --port 4173 &  then  node scripts/pictures.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';

const url = 'http://localhost:4173/myttcoach/';
const coach = { level: 3, hand: 'R', with: 'partner', days: [1, 3, 5], minutes: 60 };
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });

async function shot(route, { theme = 'light', y = 0, wait = 600 } = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, colorScheme: theme });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2027-01-06T17:00:00'));
  await page.goto(url);
  await page.evaluate((c) => localStorage.setItem('thirdball:v1', JSON.stringify({ schemaVersion: 3, coach: c, settings: { theme: 'auto' } })), coach);
  await page.goto(`${url}#${route}`);
  await page.reload();
  await page.waitForTimeout(wait);
  await page.evaluate((top) => scrollTo(0, top), y);
  await page.waitForTimeout(200);
  const png = await page.screenshot();
  await ctx.close();
  return `data:image/png;base64,${png.toString('base64')}`;
}

async function draw(html, width, height, path, scale = 1) {
  const page = await b.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await page.setContent(html);
  await page.waitForTimeout(300);
  await page.screenshot({ path });
  await page.close();
}

const icon = `data:image/svg+xml;base64,${readFileSync('public/icon.svg').toString('base64')}`;
const today = await shot('/today');
const drill = await shot('/today', { y: 560 });
const schedule = await shot('/schedule');
const move = await shot('/moves/fh-loop-backspin', { wait: 5000 });
const dark = await shot('/today', { theme: 'dark' });

await draw(
  `<body style="margin:0;background:#dfe6e1;display:flex;gap:24px;padding:32px;box-sizing:border-box">${[today, drill, move, schedule, dark]
    .map((s) => `<img src="${s}" style="width:300px;border-radius:24px;box-shadow:0 8px 24px #0003">`)
    .join('')}`,
  5 * 300 + 4 * 24 + 64,
  714,
  'docs/screens.png',
  1.25,
);

await draw(
  `<style>body{margin:0;width:1200px;height:630px;background:#0e5a47;color:#fff;font-family:Arial,sans-serif;position:relative;overflow:hidden}
  img.p{position:absolute;width:300px;border-radius:32px;border:8px solid #0b1512;box-shadow:0 16px 40px #0006}</style>
  <div style="position:absolute;left:72px;top:88px;width:520px">
    <img src="${icon}" style="width:88px;border-radius:20px">
    <div style="font-size:72px;font-weight:700;margin-top:24px">Third Ball</div>
    <div style="font-size:33px;line-height:1.4;margin-top:16px">Table tennis training. One clear lesson for every training day.</div>
    <div style="font-size:24px;margin-top:32px;opacity:.85">Free. No account. Works offline.</div>
  </div>
  <img class="p" src="${today}" style="left:640px;top:56px"><img class="p" src="${move}" style="left:930px;top:120px">`,
  1200,
  630,
  'public/og-image.png',
);
await b.close();
