// Red primero, copia local si no hay internet. Los datos del usuario nunca pasan por aquí.
const CACHE = 'queda-v3';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'logic.js', 'motion.js', 'pet.js', 'sky.js', 'field.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 2500);
    try {
      const res = await fetch(e.request.url, { signal: stop.signal, cache: 'no-cache' });
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    } catch { return (await cache.match(e.request, { ignoreSearch: true })) || (await cache.match('index.html')); }
    finally { clearTimeout(timer); }
  })());
});
