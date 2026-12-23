/** 鼎盈决策系统 · scope-aware PWA shell cache */
const SCOPE = new URL(self.registration.scope);
const CACHE_PREFIX = 'dingying-shell-';
const SCOPE_SUFFIX = ':' + encodeURIComponent(SCOPE.pathname);
const CACHE_NAME = CACHE_PREFIX + '2026-12-23.65' + SCOPE_SUFFIX;
const SHELL_URL = new URL('./', SCOPE).href;
const PRECACHE_URLS = ['./', './config.js', './manifest.json', './assets/tokens.css', './assets/icon.svg']
  .map(path => new URL(path, SCOPE).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME)
    .then(cache => cache.addAll(PRECACHE_URLS)).catch(() => {})
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  // Legacy caches were origin-wide. Only the root installation owns those names.
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key !== CACHE_NAME && key.startsWith(CACHE_PREFIX) && (
      key.endsWith(SCOPE_SUFFIX) ||
      key === CACHE_PREFIX + 'scope-v2:' + SCOPE.pathname ||
      (SCOPE.pathname === '/' && /^dingying-shell-\d{4}-\d{2}-\d{2}\.\d+$/.test(key))
    ))
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

function canCache(response) {
  return response && response.ok && response.type === 'basic' &&
    !/(?:^|,)\s*(?:no-store|private)(?:\s|,|=|$)/i.test(response.headers.get('Cache-Control') || '');
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  const path = url.pathname.slice(SCOPE.pathname.length);
  if (path === 'api' || path.startsWith('api/')) return;

  const cachePromise = caches.open(CACHE_NAME).catch(() => null);
  if (req.mode === 'navigate' || path === '' || path === 'index.html') {
    const network = fetch(req);
    event.waitUntil(network.then(response => {
      if (!canCache(response)) return;
      const copy = response.clone();
      return cachePromise.then(cache => cache?.put(SHELL_URL, copy));
    }).catch(() => {}));
    event.respondWith(network.catch(async () => {
      const cache = await cachePromise;
      return (await cache?.match(SHELL_URL)) || Response.error();
    }));
    return;
  }

  if (!(path.startsWith('assets/') || path.startsWith('shared/') || path === 'config.js' || path === 'manifest.json')) return;
  // Deploy injects an eight-hex content fingerprint. A matching cached version
  // is immutable; mutable URLs still revalidate on each access.
  const fingerprinted = /^[0-9a-f]{8}$/.test(url.searchParams.get('v') || '');
  const cached = cachePromise.then(cache => cache?.match(req)).catch(() => undefined);
  const network = cached.then(async hit => {
    if (hit && fingerprinted) return hit;
    try {
      const response = await fetch(req);
      if (canCache(response)) {
        const copy = response.clone();
        try { const cache = await cachePromise; await cache?.put(req, copy); } catch (_) {}
      }
      return response;
    } catch (_) { return hit || Response.error(); }
  });
  event.waitUntil(network.then(() => {}, () => {}));
  event.respondWith(cached.then(hit => hit || network));
});
