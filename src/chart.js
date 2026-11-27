// Dependency-free SVG chart of hourly PM2.5 with Thai AQI colour bands,
// a "now" marker, pointer + keyboard tooltips.

import { LEVELS, levelFor } from './aqi.js';

const NS = 'http://www.w3.org/2000/svg';
const PAD = { top: 16, right: 14, bottom: 40, left: 38 };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Nice y-axis maximum: at least 50, rounded up to a multiple of 25. */
export function niceMax(values) {
  const max = Math.max(0, ...values.filter((v) => typeof v === 'number' && Number.isFinite(v)));
  return Math.max(50, Math.ceil((max * 1.1) / 25) * 25);
}

/**
 * Render the chart into `root` (a positioned element). Re-render on resize.
 * @param {HTMLElement} root
 * @param {{ times: string[], pm25: (number|null)[], from: number, to: number, nowIdx: number,
 *           formatTick: (t: string) => { day: string, hour: string },
 *           formatTip: (t: string) => string, nowLabel: string, levelLabel: (id: string) => string }} opts
 */
export function renderChart(root, opts) {
  const { times, pm25, from, to, nowIdx } = opts;
  const width = Math.max(300, root.clientWidth || 640);
  const height = width < 520 ? 230 : 280;
  const iw = width - PAD.left - PAD.right;
  const ih = height - PAD.top - PAD.bottom;
  const n = to - from;
  const vals = pm25.slice(from, to + 1);
  const yMax = niceMax(vals);

  const x = (i) => PAD.left + ((i - from) / Math.max(1, n)) * iw;
  const y = (v) => PAD.top + ih - (Math.min(v, yMax) / yMax) * ih;

  // Background bands for each level.
  let bands = '';
  for (const l of LEVELS) {
    const lo = l.min === 0 ? 0 : l.min - 0.1;
    if (lo >= yMax) break;
    const hi = Math.min(l.max, yMax);
    bands += `<rect x="${PAD.left}" width="${iw}" y="${y(hi)}" height="${y(lo) - y(hi)}" fill="${l.color}" opacity="0.13"/>`;
  }

  // Grid lines at the level breakpoints.
  let grid = '';
  for (const b of [15, 25, 37.5, 75, 100, 150, 200, 300].filter((b) => b < yMax)) {
    if (b >= 100 && b % 50 !== 0) continue;
    grid += `<line x1="${PAD.left}" x2="${PAD.left + iw}" y1="${y(b)}" y2="${y(b)}" class="grid"/>`;
    grid += `<text x="${PAD.left - 6}" y="${y(b) + 4}" class="ylab" text-anchor="end">${b}</text>`;
  }
  grid += `<text x="${PAD.left - 6}" y="${y(0) + 4}" class="ylab" text-anchor="end">0</text>`;

  // X ticks: every 6 hours, day label at midnight.
  let ticks = '';
  const minGap = width < 520 ? 12 : 6;
  for (let i = from; i <= to; i++) {
    const hour = Number(times[i].slice(11, 13));
    if (hour % minGap !== 0) continue;
    const { day, hour: hourText } = opts.formatTick(times[i]);
    const xi = x(i);
    if (hour === 0) {
      ticks += `<line x1="${xi}" x2="${xi}" y1="${PAD.top}" y2="${PAD.top + ih}" class="midnight"/>`;
      ticks += `<text x="${xi + 4}" y="${height - 8}" class="xday">${esc(day)}</text>`;
    }
    ticks += `<text x="${xi}" y="${PAD.top + ih + 16}" class="xlab" text-anchor="middle">${esc(hourText)}</text>`;
  }

  // Line paths: solid for the past, dashed for the forecast, broken at gaps.
  const pathFor = (start, end) => {
    let d = '';
    let pen = false;
    for (let i = start; i <= end; i++) {
      const v = pm25[i];
      if (typeof v !== 'number') { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    }
    return d;
  };
  const areaFor = (start, end) => {
    const pts = [];
    for (let i = start; i <= end; i++) if (typeof pm25[i] === 'number') pts.push([x(i), y(pm25[i])]);
    if (pts.length < 2) return '';
    return `M${pts[0][0]},${y(0)}` + pts.map(([px, py]) => `L${px.toFixed(1)},${py.toFixed(1)}`).join('') + `L${pts[pts.length - 1][0]},${y(0)}Z`;
  };

  // Vertical gradient so the line takes the colour of the level it is in.
  const stops = [];
  for (const l of LEVELS) {
    const lo = l.min === 0 ? 0 : l.min;
    const hi = Math.min(l.max, yMax);
    if (lo > yMax) break;
    stops.push(`<stop offset="${(lo / yMax).toFixed(4)}" stop-color="${l.color}"/>`);
    stops.push(`<stop offset="${(hi / yMax).toFixed(4)}" stop-color="${l.color}"/>`);
  }
  const uid = 'g' + Math.random().toString(36).slice(2, 8);
  const nowX = x(nowIdx);

  root.innerHTML = `
    <svg xmlns="${NS}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${uid}" gradientUnits="userSpaceOnUse" x1="0" y1="${y(0)}" x2="0" y2="${y(yMax)}">${stops.join('')}</linearGradient>
        <linearGradient id="${uid}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity="0.18"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient>
      </defs>
      ${bands}${grid}${ticks}
      <path d="${areaFor(from, to)}" fill="url(#${uid}a)" class="area"/>
      <path d="${pathFor(from, nowIdx)}" fill="none" stroke="url(#${uid})" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${pathFor(nowIdx, to)}" fill="none" stroke="url(#${uid})" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round"/>
      <line x1="${nowX}" x2="${nowX}" y1="${PAD.top}" y2="${PAD.top + ih}" class="nowline"/>
      <text x="${nowX}" y="${PAD.top - 4}" class="nowlab" text-anchor="middle">${esc(opts.nowLabel)}</text>
      <g class="cursor" style="display:none">
        <line class="cursorline" y1="${PAD.top}" y2="${PAD.top + ih}"/>
        <circle r="5.5" class="cursordot"/>
      </g>
    </svg>
    <div class="tip" role="presentation" hidden></div>`;

  const svg = root.querySelector('svg');
  const cursor = svg.querySelector('.cursor');
  const cline = svg.querySelector('.cursorline');
  const cdot = svg.querySelector('.cursordot');
  const tip = root.querySelector('.tip');
  let active = nowIdx;

  const show = (i) => {
    i = Math.max(from, Math.min(to, i));
    active = i;
    const v = pm25[i];
    if (typeof v !== 'number') return hide();
    const xi = x(i);
    const lvl = levelFor(v);
    cursor.style.display = '';
    cline.setAttribute('x1', xi);
    cline.setAttribute('x2', xi);
    cdot.setAttribute('cx', xi);
    cdot.setAttribute('cy', y(v));
    cdot.setAttribute('fill', lvl.color);
    tip.hidden = false;
    tip.innerHTML = `<strong>${Math.round(v)} <small>µg/m³</small></strong><span>${esc(opts.levelLabel(lvl.id))}</span><time>${esc(opts.formatTip(times[i]))}</time>`;
    const tw = tip.offsetWidth;
    const left = Math.min(width - tw - 4, Math.max(4, xi - tw / 2));
    tip.style.transform = `translate(${left}px, ${Math.max(0, y(v) - tip.offsetHeight - 14)}px)`;
  };
  const hide = () => {
    cursor.style.display = 'none';
    tip.hidden = true;
  };
  const indexAt = (clientX) => {
    const rect = svg.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * width;
    return Math.round(from + ((px - PAD.left) / iw) * n);
  };

  svg.addEventListener('pointermove', (e) => show(indexAt(e.clientX)));
  svg.addEventListener('pointerdown', (e) => show(indexAt(e.clientX)));
  svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); });

  root.onkeydown = (e) => {
    const step = e.shiftKey ? 6 : 1;
    const keys = { ArrowLeft: -step, ArrowRight: step, Home: from - active, End: to - active };
    if (e.key in keys) {
      e.preventDefault();
      show(active + keys[e.key]);
    } else if (e.key === 'Escape') hide();
  };
  root.onfocus = () => show(active);
  root.onblur = hide;
}
