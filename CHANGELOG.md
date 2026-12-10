# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- "Model estimate" label next to the update time, so it is clear the values are not station measurements.
- A burning-season note (January to April) that the model often reads lower than ground stations, with a link to the Pollution Control Department's Air4Thai.
- CodeQL security scanning on every push and weekly; results are in the Security tab.

### Changed
- The IBM Plex Sans Thai font is now served from the site itself (Thai and Latin subsets) instead of Google Fonts: no third-party requests besides the data API, and the font also works offline.

### Fixed
- The data notes said the CAMS grid is about 11 km; near Thailand Open-Meteo uses the global CAMS model, whose grid is about 45 km.

## [1.1.0] - 2026-12-08

### Added
- Map of Thailand with all 77 provinces coloured by their PM2.5 right now. Tap a province to open it.
- Province outlines generated from Natural Earth (public domain) by `scripts/build-map.js`.

### Changed
- Redesigned the page around the data: a neutral interface where colour only means air quality, a scale bar instead of a badge, an hourly strip and a table of days instead of cards, and tabular figures.
- New desktop, mobile and dark-mode screenshots in the README.

## [1.0.0] - 2026-11-27

### Added
- PM2.5 right now for all 77 provinces, with the Thai AQI calculated from the Pollution Control Department's 2023 breakpoints.
- Official health advice for everyone and for sensitive groups, and a "do I need an N95?" answer.
- Best 2-hour window to be outside in the next 24 hours.
- Hourly SVG chart (past 24 h and next 72 h) with keyboard and touch support and a data-table alternative.
- Daily outlook, ranking of all provinces, search in Thai and English, and "use my location".
- Thai and English with shareable links, light and dark themes.
- Offline support and install as an app (PWA).
- 27 unit tests and 26 Playwright end-to-end tests with axe accessibility scans, run by GitHub Actions; automatic deployment to GitHub Pages.

[Unreleased]: https://github.com/Pornpipat-Ketkaew/Breathe-th/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/Pornpipat-Ketkaew/Breathe-th/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/Pornpipat-Ketkaew/Breathe-th/releases/tag/v1.0.0
