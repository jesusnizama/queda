// Servidor de avisos de Finan. Solo guarda a qué teléfono avisar y a qué hora: nunca recibe montos.
import { encrypt, vapid } from './push.js';
const HOSTS = [/^web\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/];
const idOf = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

export const validEndpoint = e => { try { const u = new URL(e); return u.protocol === 'https:' && !u.port && e.length < 1024 && HOSTS.some(h => h.test(u.hostname)); } catch { return false; } };
export function parse(b) {
  const k = b?.sub?.keys, ok = validEndpoint(b?.sub?.endpoint) && /^[\w-]{87}$/.test(k?.p256dh) && /^[\w-]{22}$/.test(k?.auth) && /^([01]\d|2[0-3]):(00|15|30|45)$/.test(b.time);
  if (!ok) return null;
  try { new Intl.DateTimeFormat('en', { timeZone: b.tz }); } catch { return null; }
  return typeof b.tz === 'string' && b.tz.length < 64 ? { sub: { endpoint: b.sub.endpoint, p: k.p256dh, a: k.auth }, time: b.time, tz: b.tz } : null;
}
// "08:15" local para esa zona, redondeado al cuarto de hora
export function slot(ms, tz) {
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ms).split(':');
  return `${h}:${String(Math.floor(m / 15) * 15).padStart(2, '0')}`;
}
async function send(env, key, sub, kind) {
  const res = await fetch(sub.endpoint, { method: 'POST', body: await encrypt(JSON.stringify({ kind }), sub.p, sub.a),
    headers: { Authorization: await vapid(sub.endpoint, JSON.parse(env.VAPID), 'https://jesusnizama.github.io/queda/'), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '14400', Urgency: 'high' } });
  if (res.status === 404 || res.status === 410) await env.SUBS.delete(key); // el teléfono ya no existe
  const reason = res.ok ? '' : (await res.text()).slice(0, 120);
  if (!res.ok) console.error('push', kind, res.status, reason);
  return { status: res.status, reason };
}
export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': env.ORIGIN, 'Access-Control-Allow-Methods': 'POST, DELETE', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
    const out = (o, status = 200) => Response.json(o, { status, headers: cors });
    if (req.headers.get('Origin') !== env.ORIGIN || new URL(req.url).pathname !== '/sub') return out({ error: 'no' }, 404);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const text = await req.text(); let b; try { b = text.length < 4096 ? JSON.parse(text) : null; } catch { b = null; }
    if (req.method === 'DELETE') { if (!validEndpoint(b?.endpoint)) return out({ error: 'datos' }, 400); await env.SUBS.delete(await idOf(b.endpoint)); return out({ ok: true }); }
    if (req.method !== 'POST') return out({ error: 'no' }, 405);
    const p = parse(b); if (!p) return out({ error: 'datos' }, 400);
    const key = await idOf(p.sub.endpoint), isNew = !(await env.SUBS.get(key));
    if (isNew) { const s = await send(env, key, p.sub, 'hola'); if (s.status < 200 || s.status > 299) return out({ error: 'push', ...s }, 502); } // si no llega el primero, no se guarda
    await env.SUBS.put(key, JSON.stringify(p.sub), { metadata: { time: p.time, tz: p.tz } });
    return out({ ok: true });
  },
  async scheduled(ev, env, ctx) {
    let cursor;
    do {
      const page = await env.SUBS.list({ cursor });
      for (const k of page.keys) if (k.metadata && slot(ev.scheduledTime, k.metadata.tz) === k.metadata.time)
        ctx.waitUntil(env.SUBS.get(k.name, 'json').then(s => s && send(env, k.name, s, 'dia')).catch(e => console.error(e.message)));
      cursor = page.list_complete ? null : page.cursor;
    } while (cursor);
  },
};
