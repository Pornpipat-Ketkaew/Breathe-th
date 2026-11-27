import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { forecastResponse, snapshotResponse } from '../fixtures.js';

const NOW = new Date('2026-11-27T10:20:00+07:00');

/** Mock Open-Meteo so tests are fast, offline and deterministic. */
async function mockApi(page, { fail = false } = {}) {
  const calls = [];
  await page.route('https://fonts.googleapis.com/**', (r) => r.abort());
  await page.route('https://fonts.gstatic.com/**', (r) => r.abort());
  await page.route('https://air-quality-api.open-meteo.com/**', (route) => {
    const url = new URL(route.request().url());
    calls.push(url);
    if (fail) return route.fulfill({ status: 503, body: 'down' });
    const lats = url.searchParams.get('latitude').split(',');
    const body = lats.length > 1
      ? snapshotResponse(lats.length)
      : forecastResponse({ base: Number(lats[0]) > 17 ? 80 : 40 });
    return route.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } });
  });
  return calls;
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

test.describe('Thai browser', () => {
  test.use({ locale: 'th-TH' });
  test('defaults to Thai for Thai browsers', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'th');
  });
});

test('shows Bangkok in Thai with level, advice, chart, daily and ranking with level, advice, chart, daily and ranking', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await mockApi(page);
  await page.goto('/?lang=th');

  await expect(page.locator('html')).toHaveAttribute('lang', 'th');
  await expect(page.locator('#place')).toHaveText('กรุงเทพมหานคร');
  await expect(page.locator('#pm-now')).toHaveText(/^\d+$/);
  await expect(page.locator('#level-name')).not.toHaveText('–');
  await expect(page.locator('#adv-general')).not.toBeEmpty();
  await expect(page.locator('#best')).toContainText('วันนี้');
  await expect(page.locator('#chart svg')).toBeVisible();
  await expect(page.locator('#chart')).toHaveAttribute('aria-label', /กรุงเทพมหานคร/);
  await expect(page.locator('#daily li')).toHaveCount(4);
  await expect(page.locator('#daily li').first()).toContainText('วันนี้');
  await expect(page.locator('#rank li')).toHaveCount(10);
  await expect(page.locator('#legend li')).toHaveCount(5);
  expect(errors).toEqual([]);
});

test('switches to English and remembers it in the URL', async ({ page }) => {
  await mockApi(page);
  await page.goto('/?lang=th');
  await page.getByRole('button', { name: 'Switch to English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#place')).toHaveText('Bangkok');
  await expect(page.getByRole('heading', { name: 'Health advice' })).toBeVisible();
  await expect(page).toHaveURL(/lang=en/);
  await page.goto('/');
  await expect(page.locator('#place')).toHaveText('Bangkok');
});

test('search combobox finds a province by keyboard', async ({ page }) => {
  await mockApi(page);
  await page.goto('/?lang=en');
  const box = page.locator('#search');
  await box.fill('chiang m');
  await expect(page.getByRole('option').first()).toContainText('Chiang Mai');
  await box.press('Enter');
  await expect(page.locator('#place')).toHaveText('Chiang Mai');
  await expect(page).toHaveURL(/p=chiang-mai/);
  // Chiang Mai fixture is dirtier (base 80): orange or red level.
  await expect(page.locator('#level-name')).toHaveText(/affect/i);
  await expect(page.locator('#mask')).toContainText('N95');
});

test('Thai search works too', async ({ page }) => {
  await mockApi(page);
  await page.goto('/?lang=th');
  await page.locator('#search').fill('ภูเก็ต');
  await page.getByRole('option', { name: /ภูเก็ต/ }).click();
  await expect(page.locator('#place')).toHaveText('ภูเก็ต');
});

test('ranking sorts, filters by region and opens a province', async ({ page }) => {
  await mockApi(page);
  await page.goto('/?lang=en');
  const vals = async () => (await page.locator('#rank .val').allTextContents()).map(Number);
  await expect(page.locator('#rank li')).toHaveCount(10);
  await page.getByRole('button', { name: 'Show all 77 provinces' }).click();
  await expect(page.locator('#rank li')).toHaveCount(77);
  const worst = await vals();
  expect(worst).toEqual([...worst].sort((a, b) => b - a));
  await page.getByRole('button', { name: 'Best first' }).click();
  const best = await vals();
  expect(best).toEqual([...best].sort((a, b) => a - b));
  await page.locator('#region').selectOption('south');
  await expect(page.locator('#rank li')).toHaveCount(14);
  await page.locator('#region').selectOption('west');
  await expect(page.locator('#rank li')).toHaveCount(5);
  await expect(page.locator('#rank-more')).toBeHidden();
  await page.locator('#region').selectOption('south');
  await page.locator('#rank button', { hasText: 'Krabi' }).click();
  await expect(page.locator('#place')).toHaveText('Krabi');
  await expect(page.locator('#rank button[aria-current="true"]')).toContainText('Krabi');
});

test('chart tooltip follows the keyboard', async ({ page }) => {
  await mockApi(page);
  await page.goto('/?lang=en');
  const chart = page.locator('#chart');
  await chart.focus();
  await expect(chart.locator('.tip')).toBeVisible();
  const first = await chart.locator('.tip time').textContent();
  await chart.press('ArrowRight');
  await expect(chart.locator('.tip time')).not.toHaveText(first);
  await chart.press('Escape');
  await expect(chart.locator('.tip')).toBeHidden();
});

test('uses my location and names the nearest province', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 18.8, longitude: 99.0 });
  await mockApi(page);
  await page.goto('/?lang=en');
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.locator('#place')).toHaveText('My location · near Chiang Mai');
  await expect(page).toHaveURL(/lat=18\.800/);
});

test('shows a friendly error and recovers on retry', async ({ page }) => {
  await mockApi(page, { fail: true });
  await page.goto('/?lang=en');
  await expect(page.getByRole('alert')).toContainText('Could not load data');
  await page.unrouteAll();
  await mockApi(page);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('alert')).toBeHidden();
  await expect(page.locator('#place')).toHaveText('Bangkok');
});

test('offline: falls back to the last saved data', async ({ page }) => {
  await mockApi(page);
  await page.goto('/?lang=en');
  await expect(page.locator('#pm-now')).toHaveText(/^\d+$/);
  // Make the cache old, then fail the network.
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith('breathe-th:')) continue;
      const v = JSON.parse(localStorage.getItem(k));
      v.at -= 3600e3;
      localStorage.setItem(k, JSON.stringify(v));
    }
  });
  await page.unrouteAll();
  await mockApi(page, { fail: true });
  await page.reload();
  await expect(page.locator('#notice')).toContainText('offline');
  await expect(page.locator('#pm-now')).toHaveText(/^\d+$/);
});

for (const lang of ['th', 'en']) {
  test(`has no detectable accessibility violations (${lang})`, async ({ page }) => {
    await mockApi(page);
    await page.goto(`/?lang=${lang}`);
    await expect(page.locator('#rank li')).toHaveCount(10);
    await expect(page.locator('#daily li')).toHaveCount(4);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target} ${n.failureSummary}`).join(' | ')}`)).toEqual([]);
  });
}

test('layout does not overflow horizontally', async ({ page }) => {
  await mockApi(page);
  await page.goto('/?lang=th');
  await expect(page.locator('#rank li')).toHaveCount(10);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
