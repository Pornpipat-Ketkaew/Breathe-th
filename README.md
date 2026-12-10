# Breathe TH · ค่าฝุ่นวันนี้

[![CI](https://github.com/Pornpipat-Ketkaew/Breathe-th/actions/workflows/ci.yml/badge.svg)](https://github.com/Pornpipat-Ketkaew/Breathe-th/actions/workflows/ci.yml)
[![Deploy](https://github.com/Pornpipat-Ketkaew/Breathe-th/actions/workflows/pages.yml/badge.svg)](https://github.com/Pornpipat-Ketkaew/Breathe-th/actions/workflows/pages.yml)
[![Release](https://img.shields.io/github/v/release/Pornpipat-Ketkaew/Breathe-th)](https://github.com/Pornpipat-Ketkaew/Breathe-th/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-teal.svg)](LICENSE)

**Live site → https://pornpipat-ketkaew.github.io/Breathe-th/**

PM2.5 air quality, a 4-day forecast and plain-language health advice for **all 77 provinces of Thailand**, in **Thai and English**.
Every dry season millions of people in Bangkok and the North ask the same question each morning: *is the air safe today, and when is it safe to go out?*
Breathe TH answers that in one glance, on any phone, for free.

<p align="center">
  <img src="docs/screenshot-desktop.png" alt="Breathe TH on desktop showing Chiang Mai: PM2.5 75 µg/m³, 'Starting to affect health', health advice, best time to go outside and an hourly chart" width="72%">
  <img src="docs/screenshot-mobile.png" alt="Breathe TH on a phone in Thai showing Bangkok" width="24%">
</p>

## Features

| | |
|---|---|
| **PM2.5 right now** | The reading with its Thai level, a scale bar showing where it sits between "very good" and "affects health", the trend for the next 3 hours, how many times over the WHO guideline it is, and a "≈ N cigarettes a day" comparison that makes the number easy to understand. |
| **Thai AQI, done properly** | Implements the Pollution Control Department's 2023 PM2.5 breakpoints (24-hour average, interpolated sub-index). PM10 and UV index shown alongside. |
| **Health advice** | Official PCD wording for everyone and for sensitive groups (children, older adults, pregnant women, heart and lung patients), plus a simple "do I need an N95?" answer. |
| **Best time to be outside** | Finds the cleanest 2-hour window between 06:00 and 22:00 in the next 24 hours: when to run, walk the kids to school or open the windows. |
| **Next 24 hours** | One cell per hour, coloured by level, so you can see at a glance when the air gets better or worse. |
| **Hourly chart** | Past 24 h and the next 72 h, drawn as dependency-free SVG with the level bands behind it. Works with mouse, touch and keyboard (← →, Shift for 6 h jumps), and has a data-table alternative for screen readers. |
| **Daily outlook** | Average and peak for today and the next 3 days. |
| **Map of Thailand** | All 77 provinces coloured by their PM2.5 right now, next to a ranking that sorts (worst, best, A–Z) and filters by region. Tap a province on either to open it. |
| **Use my location** | Uses the browser's geolocation and names the nearest province. |
| **Thai / English** | Full translation, language remembered and kept in shareable links (`?p=chiang-mai&lang=en`). Thai dates use the Buddhist calendar automatically. |
| **Works offline** | Service worker caches the app; the last data is saved and shown with a clear "offline" notice. Installable as a PWA. |
| **Accessible** | Semantic HTML, ARIA combobox for search, skip link, visible focus, live regions, colour never used alone, WCAG AA contrast checked by axe in CI, respects reduced motion. Light and dark themes. |

## Design

The layout follows air-quality and weather services such as IQAir, AQICN and yr.no rather than a landing-page template:

- **Colour means air quality.** The interface is neutral (off-white, near-black text, grey rules); the only strong colours are the five Thai AQI levels, so they stand out wherever they appear.
- **Data before decoration.** The reading is a large number with its level and a scale bar, not a badge. Forecasts are a strip of hourly cells and a table of days, and the country view is a real map.
- **Rules instead of cards.** Sections are separated by whitespace and thin lines; there are no shadows, and every control uses the same small 6 px radius.
- **Tabular figures** so numbers in lists and tables line up.

## How it works

```
Browser ──► Open-Meteo Air Quality API (free, no key, CORS)
              └─ Copernicus CAMS global forecast, ~45 km grid
```

There is **no backend, no build step and no runtime dependency**: plain HTML, CSS and ES modules, about 49 KB gzipped in total (half of it is the province map), hosted on GitHub Pages.

```
index.html          page structure (semantic, bilingual via data-i18n)
styles.css          responsive layout, light/dark themes
src/aqi.js          pure logic: Thai AQI, levels, 24-h mean, best window, daily summary, trend, nearest place
src/api.js          Open-Meteo URLs, response parsing, fetch with timeout + localStorage cache
src/chart.js        SVG chart with tooltips and keyboard support
src/i18n.js         Thai/English strings and language detection
src/provinces.js    77 provinces (Thai/English names, coordinates, region) + search
src/map-data.js     SVG outlines of the 77 provinces (generated by scripts/build-map.js from Natural Earth)
src/app.js          UI wiring and state
sw.js               offline app shell
```

### The Thai AQI formula

For a 24-hour mean concentration *X* that falls in the band *[Xi, Xj]* with index range *[Ii, Ij]*:

```
AQI = (Ij − Ii) / (Xj − Xi) × (X − Xi) + Ii
```

| Level | PM2.5 (µg/m³) | AQI |
|---|---|---|
| 🔵 Very good · ดีมาก | 0 – 15.0 | 0 – 25 |
| 🟢 Good · ดี | 15.1 – 25.0 | 26 – 50 |
| 🟡 Moderate · ปานกลาง | 25.1 – 37.5 | 51 – 100 |
| 🟠 Starting to affect health · เริ่มมีผลกระทบต่อสุขภาพ | 37.6 – 75.0 | 101 – 200 |
| 🔴 Affects health · มีผลกระทบต่อสุขภาพ | > 75.0 | > 200 |

## Testing

```bash
npm install
npm test            # 27 unit tests (node:test): AQI maths, data, i18n, API parsing, caching
npm run test:e2e    # 26 Playwright tests on desktop + mobile, incl. axe accessibility scans
```

End-to-end tests mock the API with deterministic fixtures and freeze the clock, so they run offline and never flake on real air quality. They cover the language switch, keyboard search in Thai and English, ranking sort/filter, chart keyboard tooltips, geolocation, error + retry, offline fallback, horizontal overflow and WCAG 2.1 AA checks. GitHub Actions runs everything on every push; a second workflow deploys to GitHub Pages.

## Run locally

```bash
npm start           # http://localhost:8080 (zero-dependency static server)
```

Or open the folder with any static server. Screenshots in `docs/` are regenerated with `node scripts/screenshot.js`.

## Data and limitations

- Values are **model estimates** from the Copernicus Atmosphere Monitoring Service (CAMS), served by [Open-Meteo](https://open-meteo.com/) under CC BY 4.0. They are not station measurements and can differ from local readings, especially near fires or busy roads. For official station data see [Air4Thai](http://air4thai.pcd.go.th/) by the Pollution Control Department.
- Province coordinates are the provincial seat, so one value represents the city, not the whole province. The map colours each whole province with that value.
- Province outlines come from [Natural Earth](https://www.naturalearthdata.com/) (public domain), simplified for the web.
- The cigarette comparison follows Berkeley Earth's rule of thumb (22 µg/m³ for 24 hours ≈ one cigarette). It is a communication aid, not a medical measure.
- This site gives general information, not medical advice.

## Roadmap

- [ ] Show the nearest Pollution Control Department station reading next to the model estimate
- [ ] Optional alert when tomorrow's air in your province reaches "affects health"
- [ ] District-level values for Bangkok and Chiang Mai

Ideas and bug reports are welcome in the [issues](https://github.com/Pornpipat-Ketkaew/Breathe-th/issues).

## Contributing

Pull requests are welcome, especially translation fixes. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first, and see [CHANGELOG.md](CHANGELOG.md) for what changed in each version. Security problems: see [SECURITY.md](SECURITY.md).

---

## ภาษาไทย

**Breathe TH** คือเว็บไซต์ดูค่าฝุ่น PM2.5 ของทั้ง 77 จังหวัด ใช้งานฟรีบนมือถือ ไม่ต้องติดตั้งแอป

- ค่าฝุ่นตอนนี้ พร้อมระดับตามเกณฑ์ AQI ของกรมควบคุมมลพิษ (ฉบับปี 2566)
- คำแนะนำสุขภาพสำหรับประชาชนทั่วไปและกลุ่มเสี่ยง และควรใส่หน้ากาก N95 หรือไม่
- **ช่วงเวลาที่อากาศดีที่สุด** ใน 24 ชั่วโมงข้างหน้า สำหรับออกกำลังกายหรือเปิดหน้าต่าง
- กราฟรายชั่วโมง ย้อนหลัง 24 ชม. และพยากรณ์ 72 ชม. และแนวโน้มรายวัน 4 วัน
- แผนที่ 77 จังหวัดระบายสีตามค่าฝุ่นตอนนี้ อันดับค่าฝุ่นทั่วประเทศ กรองตามภาคได้ และปุ่ม "ใช้ตำแหน่งของฉัน"
- ใช้งานได้ทั้งภาษาไทยและอังกฤษ รองรับโหมดมืด และเปิดดูข้อมูลล่าสุดได้แม้ออฟไลน์

ข้อมูลเป็นค่าประมาณจากแบบจำลอง CAMS ผ่าน Open-Meteo ไม่ใช่ค่าจากสถานีตรวจวัด

## License

[MIT](LICENSE) © 2026 Pornpipat Ketkaew
