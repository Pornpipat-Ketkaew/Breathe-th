import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS, levelFor, thaiAqi, mean, rolling24h, cigarettes, nowIndex, bestWindow,
  addHours, dailySummary, trend, haversineKm, nearest, isBurningSeason,
} from '../src/aqi.js';
import { hours } from './fixtures.js';

test('levels cover 0 to infinity without gaps', () => {
  assert.equal(LEVELS[0].min, 0);
  for (let i = 1; i < LEVELS.length; i++) {
    assert.ok(Math.abs(LEVELS[i].min - (LEVELS[i - 1].max + 0.1)) < 1e-9, `gap before ${LEVELS[i].id}`);
    assert.equal(LEVELS[i].aqiMin, LEVELS[i - 1].aqiMax + 1);
  }
  assert.equal(LEVELS.at(-1).max, Infinity);
});

test('levelFor uses PCD 2023 PM2.5 breakpoints', () => {
  const cases = [
    [0, 'excellent'], [15, 'excellent'], [15.04, 'excellent'], [15.06, 'good'], [25, 'good'],
    [25.1, 'moderate'], [37.5, 'moderate'], [37.6, 'sensitive'], [75, 'sensitive'], [75.1, 'unhealthy'], [500, 'unhealthy'],
  ];
  for (const [pm, id] of cases) assert.equal(levelFor(pm)?.id, id, `pm=${pm}`);
});

test('levelFor rejects bad input', () => {
  for (const bad of [null, undefined, NaN, -1, '20', Infinity]) assert.equal(levelFor(bad), null);
});

test('thaiAqi interpolates inside each band', () => {
  assert.deepEqual(thaiAqi(0), { value: 0, above: false });
  assert.deepEqual(thaiAqi(15), { value: 25, above: false });
  assert.deepEqual(thaiAqi(15.1), { value: 26, above: false });
  assert.deepEqual(thaiAqi(25), { value: 50, above: false });
  assert.deepEqual(thaiAqi(37.5), { value: 100, above: false });
  assert.deepEqual(thaiAqi(37.6), { value: 101, above: false });
  assert.deepEqual(thaiAqi(75), { value: 200, above: false });
  assert.deepEqual(thaiAqi(120), { value: 201, above: true });
  assert.equal(thaiAqi(-3), null);
});

test('thaiAqi is monotonic', () => {
  let prev = -1;
  for (let pm = 0; pm <= 75; pm += 0.1) {
    const v = thaiAqi(pm).value;
    assert.ok(v >= prev, `AQI dropped at ${pm.toFixed(1)}`);
    prev = v;
  }
});

test('mean ignores nulls and enforces a minimum count', () => {
  assert.equal(mean([1, 2, 3]), 2);
  assert.equal(mean([1, null, 3]), 2);
  assert.equal(mean([null, null]), null);
  assert.equal(mean([1, 2], 3), null);
});

test('rolling24h needs 18 of 24 hours', () => {
  const s = Array.from({ length: 48 }, (_, i) => i);
  assert.equal(rolling24h(s, 23), mean(s.slice(0, 24)));
  assert.equal(rolling24h(s, 47), mean(s.slice(24, 48)));
  assert.equal(rolling24h(s, 16), null);
  assert.equal(rolling24h(s, 17), mean(s.slice(0, 18)));
  const gappy = s.map((v, i) => (i >= 24 && i < 31 ? null : v));
  assert.equal(rolling24h(gappy, 47), null);
  assert.equal(rolling24h(s, 99), null);
});

test('cigarettes follows 22 µg/m³ per cigarette', () => {
  assert.equal(cigarettes(22), 1);
  assert.equal(cigarettes(55), 2.5);
  assert.equal(cigarettes(0), 0);
  assert.equal(cigarettes(null), 0);
});

test('nowIndex finds the current hour or falls back', () => {
  const t = hours('2026-11-27', 1);
  assert.equal(nowIndex(t, '2026-11-27T10:00'), 10);
  assert.equal(nowIndex(t, '2026-11-27T10:45'), 10);
  assert.equal(nowIndex(t, '2026-11-26T22:00'), 0);
  assert.equal(nowIndex(t, '2026-11-29T01:00'), 23);
  assert.equal(nowIndex([], '2026-11-27T10:00'), -1);
});

test('addHours crosses midnight and month ends', () => {
  assert.equal(addHours('2026-11-27T23:00', 2), '2026-11-28T01:00');
  assert.equal(addHours('2026-11-30T23:00', 1), '2026-12-01T00:00');
  assert.equal(addHours('2026-12-31T22:00', 3), '2027-01-01T01:00');
});

test('bestWindow picks the cleanest daytime window', () => {
  const t = hours('2026-11-27', 2);
  const pm = t.map((s) => {
    const h = Number(s.slice(11, 13));
    return h === 3 || h === 4 ? 1 : h === 15 || h === 16 ? 10 : 50; // the 03:00 dip is at night
  });
  const best = bestWindow(t, pm, 8);
  assert.deepEqual(best, { start: '2026-11-27T15:00', end: '2026-11-27T17:00', avg: 10 });
});

test('bestWindow respects lookahead, skips gaps and handles no data', () => {
  const t = hours('2026-11-27', 2);
  const pm = t.map(() => 30);
  pm[12] = 50;
  pm[14] = null;
  pm[20] = pm[21] = 1; // cleaner, but beyond the 6-hour lookahead
  const best = bestWindow(t, pm, 12, { lookahead: 6 });
  assert.equal(best.start, '2026-11-27T15:00');
  assert.equal(best.avg, 30);
  assert.equal(bestWindow(t, t.map(() => null), 0), null);
});

test('dailySummary groups by local date and drops incomplete days', () => {
  const t = hours('2026-11-27', 2).concat(['2026-11-29T00:00', '2026-11-29T01:00']);
  const pm = t.map((s) => (s.startsWith('2026-11-27') ? 10 : 20));
  pm[0] = 34;
  const days = dailySummary(t, pm);
  assert.equal(days.length, 2);
  assert.equal(days[0].date, '2026-11-27');
  assert.equal(days[0].max, 34);
  assert.equal(days[0].min, 10);
  assert.equal(days[0].avg, (34 + 23 * 10) / 24);
  assert.equal(days[1].avg, 20);
});

test('trend detects rising, falling and steady air', () => {
  assert.equal(trend([30, 40, 45, 50], 0), 'rising');
  assert.equal(trend([50, 40, 35, 30], 0), 'falling');
  assert.equal(trend([30, 31, 30, 29], 0), 'steady');
  assert.equal(trend([30, 31], 0), null);
});

test('haversine and nearest place', () => {
  const bkk = { id: 'bkk', lat: 13.7563, lon: 100.5018 };
  const cnx = { id: 'cnx', lat: 18.7883, lon: 98.9853 };
  const km = haversineKm(bkk.lat, bkk.lon, cnx.lat, cnx.lon);
  assert.ok(km > 570 && km < 600, `got ${km}`);
  assert.equal(nearest([bkk, cnx], 18.8, 99).place.id, 'cnx');
  assert.equal(nearest([], 0, 0), null);
});

test('burning season is January to April, in Thai time', () => {
  assert.equal(isBurningSeason(new Date('2027-01-15T12:00:00Z')), true);
  assert.equal(isBurningSeason(new Date('2027-04-30T12:00:00Z')), true);
  assert.equal(isBurningSeason(new Date('2027-05-01T12:00:00Z')), false);
  assert.equal(isBurningSeason(new Date('2026-12-31T18:00:00Z')), true); // already 1 Jan in Bangkok
});
