// Pure air-quality logic. No DOM, no network: everything here is unit-tested.
//
// Thai AQI follows the Pollution Control Department (PCD) breakpoints for
// PM2.5 that took effect on 1 June 2023 (24-hour average, µg/m³).

/** @typedef {{ id: string, min: number, max: number, aqiMin: number, aqiMax: number, color: string, ink: string }} Level */

/** @type {Level[]} */
export const LEVELS = [
  { id: 'excellent', min: 0, max: 15.0, aqiMin: 0, aqiMax: 25, color: '#2fa8e0', ink: '#062a3d' },
  { id: 'good', min: 15.1, max: 25.0, aqiMin: 26, aqiMax: 50, color: '#3bb371', ink: '#062b16' },
  { id: 'moderate', min: 25.1, max: 37.5, aqiMin: 51, aqiMax: 100, color: '#f2c230', ink: '#3a2c00' },
  { id: 'sensitive', min: 37.6, max: 75.0, aqiMin: 101, aqiMax: 200, color: '#f08a24', ink: '#3b1d00' },
  { id: 'unhealthy', min: 75.1, max: Infinity, aqiMin: 201, aqiMax: Infinity, color: '#d23b3b', ink: '#ffffff' },
];

/** Upper limits of each band, used for chart bands and tests. */
export const PM25_BREAKS = [15, 25, 37.5, 75];

/** WHO 2021 guideline for the 24-hour mean of PM2.5. */
export const WHO_24H_GUIDELINE = 15;

/** Berkeley Earth rule of thumb: 22 µg/m³ for 24 h ≈ smoking one cigarette. */
export const PM25_PER_CIGARETTE = 22;

const round1 = (x) => Math.round(x * 10) / 10;

const isNum = (x) => typeof x === 'number' && Number.isFinite(x);

/**
 * Level for a PM2.5 concentration. Values are rounded to 1 decimal first,
 * the same precision the PCD uses, so 15.04 is "excellent" and 15.06 is "good".
 * @param {number} pm25
 * @returns {Level | null}
 */
export function levelFor(pm25) {
  if (!isNum(pm25) || pm25 < 0) return null;
  const x = round1(pm25);
  return LEVELS.find((l) => x <= l.max) ?? LEVELS[LEVELS.length - 1];
}

/**
 * Thai AQI sub-index for PM2.5 using linear interpolation inside a band:
 *   AQI = (Ij − Ii) / (Xj − Xi) × (X − Xi) + Ii
 * The PCD does not define an upper limit for the top band, so anything above
 * 75 µg/m³ is reported as 201 and flagged with `above: true` ("200+").
 * @param {number} pm25
 * @returns {{ value: number, above: boolean } | null}
 */
export function thaiAqi(pm25) {
  const level = levelFor(pm25);
  if (!level) return null;
  if (level.max === Infinity) return { value: level.aqiMin, above: true };
  const x = round1(pm25);
  const value = ((level.aqiMax - level.aqiMin) / (level.max - level.min)) * (x - level.min) + level.aqiMin;
  return { value: Math.max(level.aqiMin, Math.round(value)), above: false };
}

/**
 * Mean of the values that are numbers. Returns null if fewer than `minCount` exist.
 * @param {(number|null)[]} values
 */
export function mean(values, minCount = 1) {
  const nums = values.filter(isNum);
  if (nums.length < Math.max(1, minCount)) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

/**
 * 24-hour average ending at hour `index` (inclusive). Needs at least 18 of the
 * 24 hours, mirroring the 75 % data-completeness rule used for daily means.
 * @param {(number|null)[]} series hourly values
 * @param {number} index
 */
export function rolling24h(series, index) {
  if (index < 0 || index >= series.length) return null;
  const start = Math.max(0, index - 23);
  if (index - start + 1 < 18) return null;
  return mean(series.slice(start, index + 1), 18);
}

/**
 * "Breathing this air for a day ≈ N cigarettes" (rounded to 0.1).
 * @param {number} pm25
 */
export function cigarettes(pm25) {
  if (!isNum(pm25) || pm25 <= 0) return 0;
  return round1(pm25 / PM25_PER_CIGARETTE);
}

/**
 * Index of the hourly slot that contains `isoNow` ("YYYY-MM-DDTHH:MM", local time).
 * Falls back to the last slot that is not later than now.
 * @param {string[]} times hourly local timestamps, ascending
 * @param {string} isoNow
 */
export function nowIndex(times, isoNow) {
  if (!times.length) return -1;
  const hour = isoNow.slice(0, 13) + ':00';
  const exact = times.indexOf(hour);
  if (exact !== -1) return exact;
  let idx = -1;
  for (let i = 0; i < times.length; i++) if (times[i] <= isoNow) idx = i;
  return idx === -1 ? 0 : idx;
}

/**
 * Best window to be outside: the `hours`-long stretch with the lowest mean
 * PM2.5 among the next `lookahead` hours, only during waking hours
 * (06:00 – 21:00 start, ends by 22:00).
 * @param {string[]} times
 * @param {(number|null)[]} pm25
 * @param {number} fromIndex
 * @returns {{ start: string, end: string, avg: number } | null}
 */
export function bestWindow(times, pm25, fromIndex, { hours = 2, lookahead = 24, firstHour = 6, lastEnd = 22 } = {}) {
  let best = null;
  const stop = Math.min(times.length - hours, fromIndex + lookahead - hours);
  for (let i = Math.max(0, fromIndex); i <= stop; i++) {
    const h = Number(times[i].slice(11, 13));
    if (h < firstHour || h + hours > lastEnd) continue;
    const slice = pm25.slice(i, i + hours);
    if (slice.some((v) => !isNum(v))) continue;
    const avg = mean(slice);
    if (best === null || avg < best.avg - 1e-9) {
      best = { start: times[i], end: addHours(times[i], hours), avg };
    }
  }
  return best;
}

/** Add whole hours to a local "YYYY-MM-DDTHH:MM" string without time-zone drift. */
export function addHours(localIso, hours) {
  const [d, t] = localIso.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [hh, mm] = t.split(':').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day, hh + hours, mm));
  return dt.toISOString().slice(0, 16);
}

/**
 * Group hourly values by local date and summarise each day.
 * @param {string[]} times
 * @param {(number|null)[]} pm25
 * @returns {{ date: string, avg: number, max: number, min: number }[]}
 */
export function dailySummary(times, pm25) {
  /** @type {Map<string, number[]>} */
  const byDay = new Map();
  times.forEach((t, i) => {
    const v = pm25[i];
    if (!isNum(v)) return;
    const day = t.slice(0, 10);
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(v);
  });
  return [...byDay.entries()]
    .filter(([, vals]) => vals.length >= 18)
    .map(([date, vals]) => ({
      date,
      avg: mean(vals),
      max: Math.max(...vals),
      min: Math.min(...vals),
    }));
}

/**
 * Trend over the next few hours compared with now.
 * @returns {'rising' | 'falling' | 'steady' | null}
 */
export function trend(pm25, index, ahead = 3) {
  const now = pm25[index];
  const later = mean(pm25.slice(index + 1, index + 1 + ahead), ahead);
  if (!isNum(now) || later === null) return null;
  const diff = later - now;
  const threshold = Math.max(2, now * 0.1);
  if (diff > threshold) return 'rising';
  if (diff < -threshold) return 'falling';
  return 'steady';
}

/** Great-circle distance in km. */
export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/**
 * Closest place to a coordinate.
 * @template {{ lat: number, lon: number }} T
 * @param {T[]} places
 * @returns {{ place: T, km: number } | null}
 */
export function nearest(places, lat, lon) {
  let best = null;
  for (const place of places) {
    const km = haversineKm(lat, lon, place.lat, place.lon);
    if (!best || km < best.km) best = { place, km };
  }
  return best;
}

/**
 * January to April: crop and forest burning in northern Thailand and its
 * neighbours. Global models such as CAMS tend to underestimate PM2.5 then.
 * @param {Date} date
 */
export function isBurningSeason(date) {
  const month = Number(new Intl.DateTimeFormat('en', { month: 'numeric', timeZone: 'Asia/Bangkok' }).format(date));
  return month >= 1 && month <= 4;
}
