// Offline support: cache the app shell, serve it stale-while-revalidate.
// API responses are cached separately in localStorage by src/api.js.
const VERSION = 'breathe-th-v3';
const SHELL = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'src/app.js', 'src/aqi.js', 'src/api.js', 'src/chart.js', 'src/i18n.js', 'src/provinces.js', 'src/map-data.js',
  'public/icon.svg', 'public/icon-192.png',
  'public/fonts/fonts.css', 'public/fonts/plex-thai-thai-400.woff2', 'public/fonts/plex-thai-thai-600.woff2',
  'public/fonts/plex-thai-latin-400.woff2', 'public/fonts/plex-thai-latin-600.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(event.request, { ignoreSearch: url.pathname.endsWith('/') || url.pathname.endsWith('index.html') });
      const network = fetch(event.request)
        .then((res) => { if (res.ok) cache.put(event.request, res.clone()); return res; })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
