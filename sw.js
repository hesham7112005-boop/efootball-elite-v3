// Efootball Elite - app shell cache. Bump VERSION to ship a new build.
const VERSION = 'ee3-2';
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'assets/css/app.css',
  'assets/js/app.js',
  'assets/js/api.js',
  'assets/js/auth.js',
  'assets/js/data.js',
  'assets/js/util.js',
  'assets/js/data/media-core.js',
  'assets/js/views/home.js'
];
const IMG_CACHE = VERSION + '-img';
const MAX_IMG = 220;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // pages: fresh copy when online, saved copy when not
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(r => {
        const copy = r.clone();
        caches.open(VERSION).then(c => c.put('index.html', copy)).catch(() => {});
        return r;
      }).catch(() => caches.match('index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // images: cache first, they never change
  if (req.destination === 'image') {
    e.respondWith(caches.open(IMG_CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const r = await fetch(req);
        if (r && (r.ok || r.type === 'opaque')) {
          c.put(req, r.clone()).then(() => trim(c)).catch(() => {});
        }
        return r;
      } catch { return hit || Response.error(); }
    }));
    return;
  }

  // our own code and styles: serve fast, refresh behind the scenes
  if (url.origin === location.origin) {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => {
        if (r && r.ok) c.put(req, r.clone()).catch(() => {});
        return r;
      }).catch(() => hit);
      return hit || net;
    }));
  }
});

async function trim(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_IMG) return;
  for (const k of keys.slice(0, keys.length - MAX_IMG)) await cache.delete(k);
}
