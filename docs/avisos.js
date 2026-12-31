// Aviso diario. El servidor solo sabe a qué teléfono despertar y a qué hora; el monto lo calcula el propio teléfono (sw.js).
const SERVER = 'https://finan-avisos.finan-avisos.workers.dev'; // dirección del servidor de avisos
const PUBLIC_KEY = 'BMnfkRTrVr1F-NDL6FVFAgATN7wbH9cDWJUPzzpBPmHl0DtqGxanB0_95aPsRZ4By0fHCOkLzDQZjtWOm_-YlvM';
const KEY = 'finan-aviso';
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

export const enabled = () => !!SERVER;
export const current = () => read(); // { time, tz } o null
export const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// Copia de los datos para que el aviso pueda calcularse con la app cerrada
export const mirror = json => { window.caches?.open('finan-datos').then(c => c.put('estado', new Response(json))).catch(() => {}); };

async function post(method, body) {
  const r = await fetch(SERVER + '/sub', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('servidor ' + r.status);
}
async function subscribe(time) {
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(PUBLIC_KEY) });
  await post('POST', { sub: sub.toJSON(), time, tz: zone() });
  localStorage.setItem(KEY, JSON.stringify({ time, tz: zone() }));
}
export async function turnOn(time) { // debe llamarse desde un toque: iOS lo exige para pedir permiso
  if (await Notification.requestPermission() !== 'granted') throw new Error('permiso');
  await subscribe(time);
}
export async function turnOff() {
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  localStorage.removeItem(KEY);
  if (sub) { await post('DELETE', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
}
// Al abrir la app: si el teléfono perdió el registro o cambió de zona horaria, lo repara
export async function repair() {
  const c = read(); if (!SERVER || !c || !supported() || Notification.permission !== 'granted') return;
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (!sub || c.tz !== zone()) await subscribe(c.time);
}
