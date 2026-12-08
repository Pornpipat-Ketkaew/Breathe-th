// Regenerates docs/*.png with mocked data: `node scripts/screenshot.js`
// (start the dev server first: `npm start`).
import { chromium, devices } from 'playwright';
import { forecastResponse, snapshotResponse } from '../tests/fixtures.js';

const base = process.env.BASE_URL || 'http://localhost:8080/';
const shots = [
  { file: 'docs/screenshot-desktop.png', url: '?p=chiang-mai&lang=en', viewport: { width: 1280, height: 1500 }, scheme: 'light' },
  { file: 'docs/screenshot-dark.png', url: '?p=bangkok&lang=th', viewport: { width: 1280, height: 1500 }, scheme: 'dark' },
  { file: 'docs/screenshot-mobile.png', url: '?p=bangkok&lang=th', device: devices['iPhone 13'], scheme: 'light' },
  { file: 'docs/og.png', url: '?p=chiang-mai&lang=en', viewport: { width: 1200, height: 630 }, scheme: 'light', scale: 1 },
];

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined });
for (const s of shots) {
  const ctx = await browser.newContext(s.device ?? { viewport: s.viewport, deviceScaleFactor: s.scale ?? 2 });
  const page = await ctx.newPage();
  await page.emulateMedia({ colorScheme: s.scheme, reducedMotion: 'reduce' });
  await page.clock.setFixedTime(new Date('2026-11-27T10:20:00+07:00'));
  await page.route('https://air-quality-api.open-meteo.com/**', (route) => {
    const lats = new URL(route.request().url()).searchParams.get('latitude').split(',');
    const json = lats.length > 1 ? snapshotResponse(lats.length) : forecastResponse({ base: Number(lats[0]) > 17 ? 62 : 34 });
    return route.fulfill({ json });
  });
  await page.goto(base + s.url, { waitUntil: 'networkidle' });
  await page.waitForSelector('#rank li');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: s.file, fullPage: Boolean(s.fullPage) });
  console.log('saved', s.file);
  await ctx.close();
}
await browser.close();
