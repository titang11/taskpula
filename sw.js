const CACHE = 'taskpula-v41';
const FILES = [
  './',
  './index.html',
  './styles.css',
  './brand-glass.css',
  './homepage-ad.css',
  './platform-refurbishment.css',
  './taskpula-experience.css',
  './taskpula-ui-2026.css',
  './purchase-rewards-glass.css',
  './app.js',
  './modules.js',
  './circle.js',
  './admin.js',
  './admin-extensions.js',
  './skillup.js',
  './legal.js','./ads.js',
  './navigation.js',
  './liquid-glass-interactions.js',
  './experience.js',
  './insights.js',
  './onboarding.js',
  './manifest.webmanifest',
  './assets/taskpula-logo.svg',
  './assets/taskpula-icon.svg'
];

const CACHEABLE_DESTINATIONS = new Set(['document', 'script', 'style', 'image', 'font', 'manifest']);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('taskpula-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isNavigation = request.mode === 'navigate';
  if (!isNavigation && !CACHEABLE_DESTINATIONS.has(request.destination)) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        const cache = await caches.open(CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;

      if (isNavigation) {
        const appShell = await cache.match('./index.html');
        if (appShell) return appShell;
      }

      throw error;
    }
  })());
});
