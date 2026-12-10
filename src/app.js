import {
  LEVELS, WHO_24H_GUIDELINE, levelFor, thaiAqi, rolling24h, cigarettes, nowIndex,
  bestWindow, dailySummary, trend, nearest, isBurningSeason,
} from './aqi.js';
import { forecastUrl, snapshotUrl, parseForecast, parseSnapshot, fetchJson } from './api.js';
import { PROVINCES, REGIONS, provinceById, searchProvinces } from './provinces.js';
import { t, detectLang, maskKey } from './i18n.js';
import { renderChart } from './chart.js';
import { MAP_VIEWBOX, MAP_PATHS } from './map-data.js';

const $ = (sel) => document.querySelector(sel);
const store = (() => { try { return window.localStorage; } catch { return null; } })();
const save = (k, v) => { try { store?.setItem(k, v); } catch { /* ignore */ } };
const load = (k) => { try { return store?.getItem(k) ?? null; } catch { return null; } };

const state = {
  lang: detectLang({ search: location.search, saved: load('lang'), navigatorLangs: navigator.languages ?? [] }),
  /** @type {{ id: string | null, lat: number, lon: number, label?: string, nearId?: string }} */
  place: null,
  forecast: null,
  fetchedAt: 0,
  stale: false,
  snapshot: null,
  sort: 'worst',
  region: 'all',
  rankExpanded: false,
};

const tr = (key, vars) => t(state.lang, key, vars);
const locale = () => (state.lang === 'th' ? 'th-TH' : 'en-GB');
const toDate = (localIso) => new Date(`${localIso}:00+07:00`);
const fmt = (opts) => new Intl.DateTimeFormat(locale(), { timeZone: 'Asia/Bangkok', ...opts });
const fmtNum = (v, digits = 0) => (typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString(locale(), { maximumFractionDigits: digits, minimumFractionDigits: digits }) : '–');
const hhmm = (localIso) => localIso.slice(11, 16);
const bangkokNowIso = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16);
const placeName = (p) => (state.lang === 'th' ? p.th : p.en);

function currentLabel() {
  const p = state.place;
  if (!p) return '';
  if (p.id) return placeName(provinceById(p.id));
  const near = p.nearId ? provinceById(p.nearId) : null;
  return near ? `${tr('myLocation')} · ${tr('near', { place: placeName(near) })}` : tr('myLocation');
}

/* ---------- Static text ---------- */

function applyStaticText() {
  document.documentElement.lang = state.lang;
  document.title = tr('htmlTitle');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = tr(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-ph]')) el.placeholder = tr(el.dataset.i18nPh);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', tr(el.dataset.i18nAria));
  $('#lang').lang = state.lang === 'th' ? 'en' : 'th';

  $('#legend').innerHTML = LEVELS.map((l) => {
    const range = l.max === Infinity ? `> 75 µg/m³ · AQI 200+` : `${l.min === 0 ? 0 : l.min}–${l.max} µg/m³ · AQI ${l.aqiMin}–${l.aqiMax}`;
    return `<li style="--c:${l.color}"><b>${tr('level_' + l.id)}</b><span>${range}</span></li>`;
  }).join('');
  for (const path of document.querySelectorAll('#map path')) {
    path.querySelector('title').textContent = placeName(provinceById(path.dataset.id));
  }

  const region = $('#region');
  region.innerHTML = [`<option value="all">${tr('allRegions')}</option>`, ...REGIONS.map((r) => `<option value="${r}">${tr('region_' + r)}</option>`)].join('');
  region.value = state.region;
}

/* ---------- Search combobox ---------- */

function setupSearch() {
  const input = $('#search');
  const list = $('#search-list');
  let items = [];
  let active = -1;

  const close = () => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  };
  const highlight = (i) => {
    active = i;
    [...list.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
    if (i >= 0 && list.children[i]) {
      input.setAttribute('aria-activedescendant', list.children[i].id);
      list.children[i].scrollIntoView({ block: 'nearest' });
    }
  };
  const open = () => {
    items = searchProvinces(input.value).slice(0, 77);
    list.innerHTML = items.length
      ? items.map((p, i) => `<li id="opt-${p.id}" role="option" aria-selected="false" data-i="${i}"><span>${placeName(p)}</span><span class="alt">${state.lang === 'th' ? p.en : p.th}</span></li>`).join('')
      : `<li class="empty" role="option" aria-disabled="true" aria-selected="false">${tr('noMatch')}</li>`;
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    highlight(items.length && input.value ? 0 : -1);
  };
  const choose = (p) => {
    close();
    input.value = '';
    input.blur();
    selectProvince(p.id);
  };

  input.addEventListener('input', open);
  input.addEventListener('focus', open);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) open(); highlight(Math.min(items.length - 1, active + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(Math.max(0, active - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); const p = items[active >= 0 ? active : 0]; if (p && !list.hidden) choose(p); }
    else if (e.key === 'Escape') { close(); }
  });
  list.addEventListener('mousedown', (e) => e.preventDefault());
  list.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-i]');
    if (li) choose(items[Number(li.dataset.i)]);
  });
  input.addEventListener('blur', () => setTimeout(close, 100));
}

/* ---------- Scale bar + map (built once) ---------- */

// The bar shows 0–100 µg/m³; the last level is open-ended.
const SCALE_MAX = 100;
const scalePos = (v) => `${(Math.min(Math.max(v, 0), SCALE_MAX) / SCALE_MAX) * 100}%`;

function setupScale() {
  $('#scale-bar').innerHTML = LEVELS.map((l) => {
    const width = Math.min(l.max, SCALE_MAX) - (l.min === 0 ? 0 : l.min - 0.1);
    return `<i style="--c:${l.color};flex:${width}"></i>`;
  }).join('');
  $('#scale-ticks').innerHTML = [0, 15, 25, 37.5, 75].map((v) => `<span style="left:${scalePos(v)}">${v}</span>`).join('');
}

function setupMap() {
  const svg = $('#map');
  svg.setAttribute('viewBox', MAP_VIEWBOX);
  svg.innerHTML = PROVINCES.map((p) => `<path d="${MAP_PATHS[p.id]}" data-id="${p.id}"><title></title></path>`).join('');
  // The map is a mouse/touch shortcut; keyboard and screen-reader users get the same
  // choices from the ranking list next to it, so the map itself stays aria-hidden.
  svg.addEventListener('click', (e) => {
    const path = e.target.closest('path[data-id]');
    if (path) selectProvince(path.dataset.id);
  });
}

function colorMap() {
  if (!state.snapshot) return;
  PROVINCES.forEach((p, i) => {
    const v = state.snapshot[i];
    const path = document.querySelector(`#map path[data-id="${p.id}"]`);
    if (!path) return;
    const l = v === null ? null : levelFor(v);
    path.style.setProperty('--c', l ? l.color : '');
    path.querySelector('title').textContent = `${placeName(p)}${v === null ? '' : ` · ${Math.round(v)} µg/m³`}`;
  });
}

/* ---------- Data loading ---------- */

async function loadForecast() {
  const p = state.place;
  $('#dashboard').setAttribute('aria-busy', 'true');
  $('#error').hidden = true;
  try {
    const res = await fetchJson(forecastUrl(p.lat, p.lon));
    state.forecast = parseForecast(res.data);
    state.fetchedAt = res.at;
    state.stale = Boolean(res.stale);
    renderForecast();
  } catch (err) {
    console.warn('forecast failed', err);
    $('#error').hidden = false;
  } finally {
    $('#dashboard').setAttribute('aria-busy', 'false');
  }
}

async function loadSnapshot() {
  $('#rank-summary').textContent = tr('rankLoading');
  try {
    const res = await fetchJson(snapshotUrl(PROVINCES), { maxAgeMs: 30 * 60 * 1000, timeoutMs: 25000 });
    state.snapshot = parseSnapshot(res.data, PROVINCES.length);
    renderRanking();
  } catch (err) {
    console.warn('snapshot failed', err);
    $('#rank-summary').textContent = tr('errorTitle');
  }
}

/* ---------- Rendering ---------- */

function setLevelTheme(level) {
  const root = document.documentElement;
  root.style.setProperty('--lvl', level ? level.color : '#9aa7a4');
  root.style.setProperty('--lvl-ink', level ? level.ink : '#13201d');
}

function renderForecast() {
  const f = state.forecast;
  if (!f) return;
  const idx = nowIndex(f.time, f.current.time ?? bangkokNowIso());
  const pmNow = typeof f.current.pm25 === 'number' ? f.current.pm25 : f.pm25[idx];
  const level = levelFor(pmNow);
  const avg = rolling24h(f.pm25, idx);
  const aqi = thaiAqi(avg ?? pmNow);

  setLevelTheme(level);
  $('#place').textContent = currentLabel();
  $('#updated').textContent = tr('updated', { time: fmt({ dateStyle: 'medium', timeStyle: 'short' }).format(new Date(state.fetchedAt)) });
  // Global models read low in Southeast Asia's burning season, so say so then.
  $('#season-note').hidden = !isBurningSeason(new Date(state.fetchedAt));
  $('#pm-now').textContent = fmtNum(pmNow);
  $('#level-name').textContent = level ? tr('level_' + level.id) : '–';
  $('#scale-marker').style.left = scalePos(pmNow ?? 0);

  const tnd = trend(f.pm25, idx);
  const trendEl = $('#trend');
  trendEl.dataset.trend = tnd ?? '';
  trendEl.textContent = tnd ? tr('trend_' + tnd) : '';

  const ratio = (avg ?? pmNow) / WHO_24H_GUIDELINE;
  $('#who').textContent = ratio > 1.05 ? tr('who', { x: fmtNum(ratio, 1) }) : tr('whoBelow');
  const cig = cigarettes(avg ?? pmNow);
  $('#cig').textContent = cig >= 0.5 ? tr('cig', { n: fmtNum(cig, 1) }) : tr('cigNone');

  $('#s-thai').textContent = aqi ? (aqi.above ? '200+' : String(aqi.value)) : '–';
  $('#s-avg').textContent = fmtNum(avg);
  $('#s-pm10').textContent = fmtNum(f.current.pm10 ?? f.pm10[idx]);
  $('#s-uv').textContent = fmtNum(f.current.uv ?? f.uv[idx], 1);

  const lid = level?.id ?? 'moderate';
  $('#adv-general').textContent = tr('adviceGeneral_' + lid);
  $('#adv-sensitive').textContent = tr('adviceSensitive_' + lid);
  $('#mask').textContent = tr(maskKey(lid));

  const best = bestWindow(f.time, f.pm25, idx);
  $('#best').textContent = best
    ? `${dayWord(best.start)} ${tr('bestBody', { start: hhmm(best.start), end: hhmm(best.end), avg: fmtNum(best.avg) })}`
    : tr('bestNone');

  const notice = $('#notice');
  notice.hidden = !state.stale;
  notice.textContent = state.stale ? tr('offline') : '';

  renderHourly(idx);
  renderChartSection(idx);
  renderDaily(idx);
  highlightRanking();
}

function dayWord(localIso) {
  const today = bangkokNowIso().slice(0, 10);
  const day = localIso.slice(0, 10);
  if (day === today) return tr('today');
  const tomorrow = new Date(Date.parse(today + 'T00:00:00Z') + 86400e3).toISOString().slice(0, 10);
  if (day === tomorrow) return tr('tomorrow');
  return fmt({ weekday: 'short' }).format(toDate(localIso));
}

function renderHourly(idx) {
  const f = state.forecast;
  const cells = [];
  for (let i = idx; i < Math.min(f.time.length, idx + 24); i++) {
    const v = f.pm25[i];
    const l = levelFor(v);
    const time = f.time[i];
    const midnight = i !== idx && hhmm(time) === '00:00';
    const label = i === idx ? tr('now') : midnight ? fmt({ weekday: 'short' }).format(toDate(time)) : hhmm(time);
    cells.push(`<li class="${i === idx ? 'is-now' : ''}${midnight ? ' is-day' : ''}" style="--c:${l ? l.color : 'var(--surface-2)'}">
      <time datetime="${time}">${label}</time><b>${fmtNum(v)}</b><i aria-hidden="true"></i>
      <span class="sr-only">${l ? tr('level_' + l.id) : ''}</span>
    </li>`);
  }
  $('#hourly').innerHTML = cells.join('');
}

function renderChartSection(idx) {
  const f = state.forecast;
  const from = Math.max(0, idx - 24);
  const to = Math.min(f.time.length - 1, idx + 72);
  const root = $('#chart');
  const tick = fmt({ weekday: 'short', day: 'numeric' });
  const tip = fmt({ weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  const draw = () => renderChart(root, {
    times: f.time, pm25: f.pm25, from, to, nowIdx: idx,
    formatTick: (s) => ({ day: tick.format(toDate(s)), hour: hhmm(s) }),
    formatTip: (s) => tip.format(toDate(s)),
    nowLabel: tr('now'),
    levelLabel: (id) => tr('level_' + id),
  });
  draw();
  if (!root._observer) {
    let last = root.clientWidth;
    root._observer = new ResizeObserver(() => {
      if (Math.abs(root.clientWidth - last) > 8) { last = root.clientWidth; root._redraw?.(); }
    });
    root._observer.observe(root);
  }
  root._redraw = draw;

  let maxI = idx;
  for (let i = idx; i <= to; i++) if ((f.pm25[i] ?? -1) > (f.pm25[maxI] ?? -1)) maxI = i;
  root.setAttribute('aria-label', tr('chartLabel', {
    place: currentLabel(), now: fmtNum(f.pm25[idx]), max: fmtNum(f.pm25[maxI]),
    maxDay: tip.format(toDate(f.time[maxI])),
  }));

  const rows = [];
  for (let i = from; i <= to; i++) {
    const v = f.pm25[i];
    const l = levelFor(v);
    rows.push(`<tr${i === idx ? ' class="is-now"' : ''}><td>${tip.format(toDate(f.time[i]))}${i === idx ? ` · ${tr('now')}` : ''}</td><td>${fmtNum(v)}</td><td>${l ? tr('level_' + l.id) : '–'}</td></tr>`);
  }
  $('#chart-table').innerHTML = `<thead><tr><th scope="col">${tr('time')}</th><th scope="col">PM2.5 (µg/m³)</th><th scope="col">${tr('legendTitle').split(' (')[0]}</th></tr></thead><tbody>${rows.join('')}</tbody>`;
}

function renderDaily(idx) {
  const f = state.forecast;
  const today = f.time[idx].slice(0, 10);
  const days = dailySummary(f.time, f.pm25).filter((d) => d.date >= today).slice(0, 4);
  const dateFmt = fmt({ day: 'numeric', month: 'short' });
  $('#daily').innerHTML = days.map((d) => {
    const l = levelFor(d.avg);
    return `<li class="day" style="--c:${l.color}">
      <span class="day-name">${dayWord(d.date + 'T12:00')}<small>${dateFmt.format(toDate(d.date + 'T12:00'))}</small></span>
      <span class="day-level"><i aria-hidden="true"></i>${tr('level_' + l.id)}</span>
      <span class="day-num"><b>${fmtNum(d.avg)}</b><small>${tr('dailyAvg')} µg/m³</small></span>
      <span class="day-num"><b>${fmtNum(d.max)}</b><small>${tr('dailyMax')}</small></span>
    </li>`;
  }).join('');
}

function renderRanking() {
  if (!state.snapshot) return;
  const rows = PROVINCES.map((p, i) => ({ p, v: state.snapshot[i] }))
    .filter((r) => r.v !== null && (state.region === 'all' || r.p.region === state.region));
  const collator = new Intl.Collator(locale());
  if (state.sort === 'worst') rows.sort((a, b) => b.v - a.v);
  else if (state.sort === 'best') rows.sort((a, b) => a.v - b.v);
  else rows.sort((a, b) => collator.compare(placeName(a.p), placeName(b.p)));

  const bad = rows.filter((r) => levelFor(r.v).id === 'sensitive' || levelFor(r.v).id === 'unhealthy').length;
  $('#rank-summary').textContent = tr('rankSummary', { n: bad });
  const limit = 10;
  const collapsible = state.region === 'all' && rows.length > limit;
  const shown = collapsible && !state.rankExpanded ? rows.slice(0, limit) : rows;
  const more = $('#rank-more');
  more.hidden = !collapsible;
  more.setAttribute('aria-expanded', String(state.rankExpanded));
  more.textContent = state.rankExpanded ? tr('showLess') : tr('showAll', { n: rows.length });
  $('#rank').innerHTML = shown.map((r, i) => {
    const l = levelFor(r.v);
    return `<li><button type="button" data-id="${r.p.id}" style="--c:${l.color}" aria-label="${placeName(r.p)}: ${Math.round(r.v)} µg/m³, ${tr('level_' + l.id)}">
      <span class="n">${i + 1}</span>
      <span class="name">${placeName(r.p)}</span>
      <span class="val">${Math.round(r.v)}</span>
    </button></li>`;
  }).join('');
  colorMap();
  highlightRanking();
}

function highlightRanking() {
  for (const b of document.querySelectorAll('#rank button')) {
    if (b.dataset.id === state.place?.id) b.setAttribute('aria-current', 'true');
    else b.removeAttribute('aria-current');
  }
  for (const path of document.querySelectorAll('#map path')) {
    const on = path.dataset.id === state.place?.id;
    path.classList.toggle('is-current', on);
    if (on) path.parentNode.appendChild(path); // draw the outline on top of its neighbours
  }
}

/* ---------- Actions ---------- */

function updateUrl() {
  const params = new URLSearchParams();
  if (state.place?.id) params.set('p', state.place.id);
  else if (state.place) { params.set('lat', state.place.lat.toFixed(3)); params.set('lon', state.place.lon.toFixed(3)); }
  params.set('lang', state.lang);
  history.replaceState(null, '', `${location.pathname}?${params}`);
}

function selectProvince(id) {
  const p = provinceById(id) ?? provinceById('bangkok');
  state.place = { id: p.id, lat: p.lat, lon: p.lon };
  save('province', p.id);
  updateUrl();
  loadForecast();
}

function selectCoords(lat, lon) {
  const near = nearest(PROVINCES, lat, lon);
  state.place = { id: null, lat, lon, nearId: near && near.km < 150 ? near.place.id : undefined };
  updateUrl();
  loadForecast();
}

function setupLocate() {
  const btn = $('#locate');
  if (!('geolocation' in navigator)) { btn.hidden = true; return; }
  btn.addEventListener('click', () => {
    const label = btn.querySelector('span');
    label.textContent = tr('locating');
    btn.disabled = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        btn.disabled = false;
        label.textContent = tr('useLocation');
        selectCoords(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        btn.disabled = false;
        label.textContent = tr('useLocation');
        toast(tr('locationDenied'));
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
}

function setupShare() {
  $('#share').addEventListener('click', async () => {
    const f = state.forecast;
    const url = location.href;
    let text = 'Breathe TH';
    if (f) {
      const idx = nowIndex(f.time, f.current.time ?? bangkokNowIso());
      const pm = f.current.pm25 ?? f.pm25[idx];
      text = tr('shareText', { place: currentLabel(), pm: fmtNum(pm), level: tr('level_' + levelFor(pm).id) });
    }
    try {
      if (navigator.share) await navigator.share({ title: 'Breathe TH', text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); toast(tr('copied')); }
    } catch { /* user cancelled */ }
  });
}

function setupControls() {
  $('#lang').addEventListener('click', () => {
    state.lang = state.lang === 'th' ? 'en' : 'th';
    save('lang', state.lang);
    applyStaticText();
    updateUrl();
    renderForecast();
    renderRanking();
  });
  $('#retry').addEventListener('click', () => { loadForecast(); if (!state.snapshot) loadSnapshot(); });
  $('#region').addEventListener('change', (e) => { state.region = e.target.value; renderRanking(); });
  $('#rank-more').addEventListener('click', () => { state.rankExpanded = !state.rankExpanded; renderRanking(); });
  for (const b of document.querySelectorAll('[data-sort]')) {
    b.addEventListener('click', () => {
      state.sort = b.dataset.sort;
      for (const o of document.querySelectorAll('[data-sort]')) o.setAttribute('aria-pressed', String(o === b));
      renderRanking();
    });
  }
  $('#rank').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-id]');
    if (!b) return;
    selectProvince(b.dataset.id);
    $('#now').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
  window.addEventListener('online', () => loadForecast());
  // Refresh when the tab comes back after a while (data updates hourly).
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - state.fetchedAt > 30 * 60 * 1000) {
      loadForecast();
      loadSnapshot();
    }
  });
}

function initialPlace() {
  const q = new URLSearchParams(location.search);
  const lat = Number(q.get('lat'));
  const lon = Number(q.get('lon'));
  if (q.has('lat') && q.has('lon') && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
    return () => selectCoords(lat, lon);
  }
  const id = q.get('p') ?? load('province') ?? 'bangkok';
  return () => selectProvince(provinceById(id) ? id : 'bangkok');
}

function init() {
  setupScale();
  setupMap();
  applyStaticText();
  setupSearch();
  setupLocate();
  setupShare();
  setupControls();
  initialPlace()();
  loadSnapshot();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

init();
