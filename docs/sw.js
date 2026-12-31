// Red primero, copia local si no hay internet. También arma el aviso diario con los datos del teléfono.
import { normalize, notice } from './logic.js';
const CACHE = 'finan-v10', DATA = 'finan-datos';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'logic.js', 'motion.js', 'pet.js', 'sky.js', 'field.js', 'avisos.js', 'correo.js', 'manifest.webmanifest', 'icons/finan-180.png', 'icons/finan-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== DATA && /^(finan|queda)-/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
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
// iOS exige mostrar siempre un aviso cuando llega uno, por eso hay texto de respaldo
self.addEventListener('push', e => e.waitUntil((async () => {
  let n = { title: 'Finan', body: 'Abre la app para ver cuánto puedes gastar hoy.' }, hola = false;
  try { hola = e.data?.json().kind === 'hola'; } catch { /* sin contenido */ }
  try { const r = await (await caches.open(DATA)).match('estado'); if (r) n = notice(normalize(await r.json())); } catch { /* queda el respaldo */ }
  if (hola) n = { title: 'Aviso diario activado', body: `Así se verá: ${n.title}.` };
  await self.registration.showNotification(n.title, { body: n.body, tag: 'finan-dia', icon: 'icons/finan-180.png' });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(w => w[0] ? w[0].focus() : self.clients.openWindow('./'))); });
