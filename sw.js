// Works offline: fetch the newest files when there is a connection, fall back to the saved copy when there isn't.
const CACHE = 'piano-note-tutor-v1';
const FILES = ['./', 'style.css', 'phone.css', 'sketch.js', 'music.js', 'app.js', 'shantell-sans.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('piano-note-tutor-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return Promise.race([fresh.catch(() => saved), new Promise(r => setTimeout(r, 2500, saved))]);
  })());
});
