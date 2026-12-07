// Minimal service worker: caches the page shell and icons only.
// Large media is deliberately left to the browser's normal HTTP cache.
const CACHE = 'jb-shell-v1';
const SHELL = ['./', 'index.html', 'favicon.png', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const url = new URL(req.url);
  if (/\.(mp4|png|jpg)$/i.test(url.pathname) && !url.pathname.includes('/icons/') && !url.pathname.endsWith('favicon.png')) return;
  if (req.mode === 'navigate') {
    // network-first so content updates show up; fall back to cached shell offline
    e.respondWith(fetch(req).then(r => {
      caches.open(CACHE).then(c => c.put('index.html', r.clone()));
      return r;
    }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
