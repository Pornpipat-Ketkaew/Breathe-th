// Deterministic fake Open-Meteo responses for tests (no network needed).

/** Local "YYYY-MM-DDTHH:00" timestamps for `days` days starting at `startDay`. */
export function hours(startDay, days) {
  const out = [];
  const start = Date.parse(`${startDay}T00:00:00Z`);
  for (let i = 0; i < days * 24; i++) out.push(new Date(start + i * 3600e3).toISOString().slice(0, 16));
  return out;
}

/** A smooth daily cycle: dirty mornings and nights, cleaner afternoons. */
export function forecastResponse({ startDay = '2026-11-26', nowHour = '2026-11-27T10:00', base = 40 } = {}) {
  const time = hours(startDay, 5);
  const pm = time.map((t, i) => {
    const h = Number(t.slice(11, 13));
    const daily = Math.cos(((h - 7) / 24) * 2 * Math.PI) * 14;
    return Math.round((base + daily + i * 0.08) * 10) / 10;
  });
  const idx = time.indexOf(nowHour);
  return {
    latitude: 13.75, longitude: 100.5, timezone: 'Asia/Bangkok',
    current: { time: nowHour, interval: 3600, pm2_5: pm[idx], pm10: Math.round(pm[idx] * 1.4), us_aqi: 112, uv_index: 6.2 },
    hourly: {
      time,
      pm2_5: pm,
      pm10: pm.map((v) => Math.round(v * 1.4)),
      us_aqi: pm.map((v) => Math.round(v * 2.6)),
      uv_index: time.map((t) => { const h = Number(t.slice(11, 13)); return h >= 7 && h <= 17 ? Math.round(Math.sin(((h - 7) / 10) * Math.PI) * 90) / 10 : 0; }),
    },
  };
}

/** Multi-location snapshot: one entry per requested coordinate. */
export function snapshotResponse(count) {
  return Array.from({ length: count }, (_, i) => ({
    latitude: 0, longitude: 0, location_id: i,
    current: { time: '2026-11-27T10:00', interval: 3600, pm2_5: Math.round((8 + ((i * 37) % 90)) * 10) / 10 },
  }));
}
