import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROVINCES, REGIONS, provinceById, searchProvinces } from '../src/provinces.js';
import { STRINGS, t, detectLang, maskKey } from '../src/i18n.js';
import { LEVELS } from '../src/aqi.js';
import { forecastUrl, snapshotUrl, parseForecast, parseSnapshot, fetchJson } from '../src/api.js';
import { forecastResponse, snapshotResponse } from './fixtures.js';

test('there are 77 provinces with unique ids and names', () => {
  assert.equal(PROVINCES.length, 77);
  for (const key of ['id', 'th', 'en']) assert.equal(new Set(PROVINCES.map((p) => p[key])).size, 77, key);
});

test('every province is inside Thailand and in a known region', () => {
  for (const p of PROVINCES) {
    assert.ok(p.lat > 5.6 && p.lat < 20.5 && p.lon > 97.3 && p.lon < 105.7, p.id);
    assert.ok(REGIONS.includes(p.region), p.id);
    assert.match(p.th, /^[฀-๿]+$/, p.id);
  }
  const counts = Object.fromEntries(REGIONS.map((r) => [r, PROVINCES.filter((p) => p.region === r).length]));
  assert.deepEqual(counts, { north: 9, northeast: 20, central: 22, east: 7, west: 5, south: 14 });
});

test('search works in Thai and English and ranks prefixes first', () => {
  assert.equal(searchProvinces('chiang')[0].id, 'chiang-mai');
  assert.equal(searchProvinces('เชียงใหม่')[0].id, 'chiang-mai');
  assert.equal(searchProvinces('CHIANG RAI')[0].id, 'chiang-rai');
  assert.equal(searchProvinces('ภูเก็ต')[0].id, 'phuket');
  assert.equal(searchProvinces('nakhon')[0].en.startsWith('Nakhon'), true);
  assert.equal(searchProvinces('').length, 77);
  assert.deepEqual(searchProvinces('zzzz'), []);
  assert.equal(provinceById('nope'), null);
});

test('Thai and English have exactly the same keys and placeholders', () => {
  const th = Object.keys(STRINGS.th).sort();
  const en = Object.keys(STRINGS.en).sort();
  assert.deepEqual(th, en);
  const ph = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  for (const k of th) assert.equal(ph(STRINGS.th[k]), ph(STRINGS.en[k]), k);
});

test('every level and region has labels and advice in both languages', () => {
  for (const lang of ['th', 'en']) {
    for (const l of LEVELS) {
      for (const prefix of ['level_', 'adviceGeneral_', 'adviceSensitive_']) assert.ok(STRINGS[lang][prefix + l.id], `${lang} ${prefix}${l.id}`);
      assert.ok(STRINGS[lang][maskKey(l.id)]);
    }
    for (const r of REGIONS) assert.ok(STRINGS[lang]['region_' + r]);
  }
});

test('t fills placeholders and falls back safely', () => {
  assert.equal(t('en', 'updated', { time: '10:00' }), 'Model estimate · updated 10:00');
  assert.equal(t('th', 'near', { place: 'ลำปาง' }), 'ใกล้ ลำปาง');
  assert.equal(t('en', 'near'), 'near {place}');
  assert.equal(t('xx', 'retry'), 'Try again');
  assert.equal(t('en', 'no-such-key'), 'no-such-key');
});

test('detectLang order: URL, saved, browser, Thai', () => {
  assert.equal(detectLang({ search: '?lang=en', saved: 'th' }), 'en');
  assert.equal(detectLang({ search: '?lang=fr', saved: 'en' }), 'en');
  assert.equal(detectLang({ navigatorLangs: ['de-DE', 'en-US'] }), 'en');
  assert.equal(detectLang({ navigatorLangs: ['th-TH', 'en'] }), 'th');
  assert.equal(detectLang(), 'th');
});

test('API URLs ask for the right data', () => {
  const u = new URL(forecastUrl(13.7563, 100.5018));
  assert.equal(u.hostname, 'air-quality-api.open-meteo.com');
  assert.equal(u.searchParams.get('latitude'), '13.7563');
  assert.equal(u.searchParams.get('timezone'), 'Asia/Bangkok');
  assert.equal(u.searchParams.get('past_days'), '1');
  assert.match(u.searchParams.get('hourly'), /pm2_5/);
  const s = new URL(snapshotUrl(PROVINCES));
  assert.equal(s.searchParams.get('latitude').split(',').length, 77);
  assert.equal(s.searchParams.get('current'), 'pm2_5');
});

test('parseForecast normalises a response and rejects errors', () => {
  const f = parseForecast(forecastResponse());
  assert.equal(f.time.length, 120);
  assert.equal(f.pm25.length, 120);
  assert.equal(f.current.time, '2026-11-27T10:00');
  assert.throws(() => parseForecast({ error: true, reason: 'Latitude must be in range' }), /Latitude/);
  assert.throws(() => parseForecast({}), /hourly/);
  assert.throws(() => parseForecast(null));
});

test('parseSnapshot keeps order and turns bad values into null', () => {
  const json = snapshotResponse(3);
  json[1].current.pm2_5 = null;
  assert.deepEqual(parseSnapshot(json, 3), [8, null, 82]);
  assert.deepEqual(parseSnapshot({ current: { pm2_5: 12 } }, 1), [12]);
  assert.throws(() => parseSnapshot(json, 77), /Expected 77/);
});

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
}

test('fetchJson caches, reuses and falls back to stale data offline', async (t) => {
  const storage = memoryStorage();
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls++; return { ok: true, json: async () => ({ n: calls }) }; });
  const a = await fetchJson('https://x.test/a', { storage });
  assert.deepEqual([a.data, a.fromCache], [{ n: 1 }, false]);
  const b = await fetchJson('https://x.test/a', { storage });
  assert.deepEqual([b.data, b.fromCache, calls], [{ n: 1 }, true, 1]);

  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('offline'); });
  const c = await fetchJson('https://x.test/a', { storage, maxAgeMs: 0 });
  assert.equal(c.stale, true);
  assert.deepEqual(c.data, { n: 1 });
  await assert.rejects(fetchJson('https://x.test/other', { storage }), /offline/);
});

test('fetchJson treats HTTP errors as failures', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 429, json: async () => ({}) }));
  await assert.rejects(fetchJson('https://x.test/b', { storage: memoryStorage() }), /HTTP 429/);
});
