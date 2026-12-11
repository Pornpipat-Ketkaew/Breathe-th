// Open-Meteo Air Quality API client (free, no key, CORS enabled).
// Data: CAMS global atmospheric composition forecasts (0.4° grid, about 45 km, near Thailand).
// Docs: https://open-meteo.com/en/docs/air-quality-api

export const API_BASE = 'https://air-quality-api.open-meteo.com/v1/air-quality';
export const TIMEZONE = 'Asia/Bangkok';

const HOURLY = ['pm2_5', 'pm10', 'us_aqi', 'uv_index'];
const CURRENT = ['pm2_5', 'pm10', 'us_aqi', 'uv_index'];

const fixed = (n) => Number(n).toFixed(4);

/** URL for one location: 1 past day + 4 forecast days of hourly data. */
export function forecastUrl(lat, lon) {
  const params = new URLSearchParams({
    latitude: fixed(lat),
    longitude: fixed(lon),
    current: CURRENT.join(','),
    hourly: HOURLY.join(','),
    timezone: TIMEZONE,
    past_days: '1',
    forecast_days: '4',
  });
  return `${API_BASE}?${params}`;
}

/** URL for many locations at once (current PM2.5 only). */
export function snapshotUrl(places) {
  const params = new URLSearchParams({
    latitude: places.map((p) => fixed(p.lat)).join(','),
    longitude: places.map((p) => fixed(p.lon)).join(','),
    current: 'pm2_5',
    timezone: TIMEZONE,
  });
  return `${API_BASE}?${params}`;
}

/**
 * Normalise a single-location response into the shape the UI uses.
 * Throws if the response is not usable.
 */
export function parseForecast(json) {
  if (!json || json.error) throw new Error(json?.reason || 'Bad response');
  const h = json.hourly;
  if (!h || !Array.isArray(h.time) || !Array.isArray(h.pm2_5)) throw new Error('Missing hourly data');
  const c = json.current ?? {};
  return {
    time: h.time,
    pm25: h.pm2_5,
    pm10: h.pm10 ?? [],
    usAqi: h.us_aqi ?? [],
    uv: h.uv_index ?? [],
    current: {
      time: c.time ?? null,
      pm25: c.pm2_5 ?? null,
      pm10: c.pm10 ?? null,
      usAqi: c.us_aqi ?? null,
      uv: c.uv_index ?? null,
    },
  };
}

/**
 * Normalise a multi-location response. Open-Meteo returns an array in input
 * order for several coordinates, and a plain object for one.
 * @returns {(number|null)[]} PM2.5 per place, same order as requested
 */
export function parseSnapshot(json, count) {
  const list = Array.isArray(json) ? json : [json];
  if (list.length !== count) throw new Error(`Expected ${count} locations, got ${list.length}`);
  return list.map((item) => {
    const v = item?.current?.pm2_5;
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  });
}

const CACHE_PREFIX = 'breathe-th:v1:';

/** fetch JSON with a timeout and a small localStorage cache for offline use. */
export async function fetchJson(url, { maxAgeMs = 10 * 60 * 1000, timeoutMs = 15000, storage = globalThis.localStorage } = {}) {
  const key = CACHE_PREFIX + url;
  const cached = readCache(storage, key);
  if (cached && Date.now() - cached.at < maxAgeMs) return { data: cached.data, at: cached.at, fromCache: true };

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    writeCache(storage, key, data);
    return { data, at: Date.now(), fromCache: false };
  } catch (err) {
    if (cached) return { data: cached.data, at: cached.at, fromCache: true, stale: true };
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function readCache(storage, key) {
  try {
    const raw = storage?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(storage, key, data) {
  try {
    storage?.setItem(key, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // Storage full or blocked (private mode): caching is optional.
  }
}
