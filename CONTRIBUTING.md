# Contributing

Thanks for helping make air quality easier to understand. Bug reports, translation fixes and small pull requests are all welcome.

## Reporting a problem

Open an issue with the **Bug report** template. Please include the province, the language, your device and browser, and a screenshot if something looks wrong.

Wrong numbers are not always a bug: the values are model estimates from Copernicus CAMS (see [Data and limitations](README.md#data-and-limitations)) and can differ from station readings.

## Development setup

You need Node.js 20 or newer. There is no build step.

```bash
npm install
npx playwright install chromium   # once, for the end-to-end tests
npm start                         # http://localhost:8080
```

## Making a change

1. Fork the repository and create a branch from `main`.
2. Keep calculations in `src/aqi.js` pure (no DOM), and add a unit test in `tests/` for any change to them.
3. Add every new piece of text to both Thai and English in `src/i18n.js`.
4. Run `npm run check` (unit tests, end-to-end tests and accessibility scans) and make sure it passes.
5. Open a pull request and fill in the template.

## Style

- Plain HTML, CSS and ES modules, with no runtime dependencies and no build step.
- Colour is used only for air-quality levels, and never as the only way to show information.
- One logical change per commit, with a short imperative message such as `Fix ranking sort for ties`.
- Add a line under `[Unreleased]` in [CHANGELOG.md](CHANGELOG.md) for anything a user would notice.

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE) and that you follow the [Code of Conduct](CODE_OF_CONDUCT.md).
