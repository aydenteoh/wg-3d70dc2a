// Offline cache: everything the app needs, so it works with no signal on the course.
const V = 'wg-v2';
const FILES = ['./', 'index.html', 'greens.json', 'manifest.json', 'icon.png',
  ...Array.from({ length: 18 }, (_, i) => `img/green${String(i + 1).padStart(2, '0')}.jpg`)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin !== location.origin) {
    // fonts: cache as they come, fall back to cache when offline
    e.respondWith(caches.open(V).then(c => fetch(e.request).then(r => { c.put(e.request, r.clone()); return r; }).catch(() => c.match(e.request))));
    return;
  }
  const page = u.pathname.endsWith('/') || u.pathname.endsWith('.html') || u.pathname.endsWith('.json');
  if (page) {
    // network first so updates arrive, cache when there is no signal
    e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true })));
  } else {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(m => m || fetch(e.request)));
  }
});
