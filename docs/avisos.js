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

// Cada paso tiene tiempo límite y un error con nombre, para poder decir qué falló de verdad
const wait = ms => new Promise(r => setTimeout(r, ms));
const fail = (step, detail = '') => Object.assign(new Error(step), { step, detail: String(detail).slice(0, 80) });
const within = (p, ms, step) => Promise.race([p, wait(ms).then(() => { throw fail(step, 'tardó demasiado'); })]);

async function post(method, body, tries = 1) {
  for (let i = 1; ; i++) {
    let r, e;
    try { r = await within(fetch(SERVER + '/sub', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), 12000, 'red'); }
    catch (x) { e = x.step ? x : fail('red', x.message); }
    if (r?.ok) return;
    if (r) { const j = await r.json().catch(() => ({})); e = fail('servidor', [r.status, j.status, j.reason].filter(Boolean).join(' ')); }
    if (i >= tries || r?.status < 500) throw e;
    await wait(1500 * i);
  }
}
async function worker() {
  if (!await navigator.serviceWorker.getRegistration()) await navigator.serviceWorker.register('sw.js', { type: 'module' }).catch(e => { throw fail('app', e.message); });
  return within(navigator.serviceWorker.ready, 10000, 'app');
}
async function subscribe(time) {
  const reg = await worker(), ask = () => within(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(PUBLIC_KEY) }), 45000, 'registro');
  let sub = await reg.pushManager.getSubscription();
  try { sub ||= await ask(); } catch (e) { throw e.step ? e : fail('registro', `${e.name}: ${e.message}`); }
  try { await post('POST', { sub: sub.toJSON(), time, tz: zone() }, 3); }
  catch (e) { // registro vencido: se pide uno nuevo una sola vez
    if (!/ 4(04|10)\b/.test(e.detail)) throw e;
    await sub.unsubscribe(); sub = await ask(); await post('POST', { sub: sub.toJSON(), time, tz: zone() });
  }
  localStorage.setItem(KEY, JSON.stringify({ time, tz: zone() }));
}
export async function turnOn(time) { // debe llamarse desde un toque: iOS lo exige para pedir permiso
  const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (p !== 'granted') throw fail('permiso', p);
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
