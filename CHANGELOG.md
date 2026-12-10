# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- CodeQL security scanning on every push and weekly; results are in the Security tab.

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
