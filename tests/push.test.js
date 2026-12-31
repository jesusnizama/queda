import test from 'node:test';
import assert from 'node:assert/strict';
import { encrypt, vapid, b64, unb64 } from '../server/push.js';
import worker, { parse, slot, validEndpoint } from '../server/worker.js';

const UA = 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', AUTH = 'BTBZMqHH6r4Tts7J_aSIgg';
test('cifrado idéntico al ejemplo oficial (RFC 8291)', async () => {
  const pub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', d = 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', raw = unb64(pub), c = { name: 'ECDH', namedCurve: 'P-256' };
  const jwk = { kty: 'EC', crv: 'P-256', x: b64(raw.slice(1, 33)), y: b64(raw.slice(33)), d };
  const pair = { publicKey: await crypto.subtle.importKey('raw', raw, c, true, []), privateKey: await crypto.subtle.importKey('jwk', jwk, c, false, ['deriveBits']) };
  const out = await encrypt('When I grow up, I want to be a watermelon', UA, AUTH, { pair, salt: unb64('DGv6ra1nlYgDCS1FRnbzlw') });
  assert.equal(b64(out), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
const key = async () => { const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); return { k, jwk: await crypto.subtle.exportKey('jwk', k.privateKey) }; };
test('la firma del servidor es válida', async () => {
  const { k, jwk } = await key(), h = await vapid('https://web.push.apple.com/abc', jwk, 'https://x.y/');
  const [, a, b, c] = h.match(/^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=[\w-]{87}$/);
  assert.equal(JSON.parse(new TextDecoder().decode(unb64(b))).aud, 'https://web.push.apple.com');
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k.publicKey, unb64(c), new TextEncoder().encode(`${a}.${b}`)));
});
test('solo acepta servicios de avisos reales y horas válidas', () => {
  assert.ok(validEndpoint('https://web.push.apple.com/x'));
  for (const e of ['http://web.push.apple.com/x', 'https://web.push.apple.com.evil.com/', 'https://localhost/', 'https://web.push.apple.com:99/']) assert.equal(validEndpoint(e), false);
  const b = { sub: { endpoint: 'https://web.push.apple.com/x', keys: { p256dh: UA, auth: AUTH } }, time: '08:00', tz: 'America/Lima' };
  assert.ok(parse(b)); assert.equal(parse({ ...b, time: '08:07' }), null); assert.equal(parse({ ...b, tz: 'Luna/Base' }), null); assert.equal(parse(null), null);
});
test('avisa a la hora local de cada teléfono, una vez, y olvida los que ya no existen', async () => {
  const at = Date.UTC(2026, 11, 31, 13, 0, 9); assert.equal(slot(at, 'America/Lima'), '08:00');
  const { jwk } = await key(), kv = new Map(), sent = [], real = globalThis.fetch;
  const env = { ORIGIN: 'https://jesusnizama.github.io', VAPID: JSON.stringify(jwk), SUBS: { get: async (k, t) => { const v = kv.get(k)?.v ?? null; return t === 'json' && v ? JSON.parse(v) : v; }, put: async (k, v, o) => kv.set(k, { v, m: o.metadata }), delete: async k => kv.delete(k), list: async () => ({ keys: [...kv].map(([name, x]) => ({ name, metadata: x.m })), list_complete: true }) } };
  let status = 201; globalThis.fetch = async (u, o) => { sent.push([u, o.body.length]); return new Response(null, { status }); };
  const call = (method, body, origin = env.ORIGIN) => worker.fetch(new Request('https://w.dev/sub', { method, body: JSON.stringify(body), headers: { Origin: origin } }), env);
  const run = async ms => { const w = []; await worker.scheduled({ scheduledTime: ms }, env, { waitUntil: p => w.push(p) }); await Promise.all(w); };
  try {
    const b = { sub: { endpoint: 'https://web.push.apple.com/x', keys: { p256dh: UA, auth: AUTH } }, time: '08:00', tz: 'America/Lima' };
    assert.equal((await call('POST', b, 'https://otro.com')).status, 404);
    assert.equal((await call('POST', b)).status, 200); assert.equal(sent.length, 1);
    await call('POST', b); assert.equal(sent.length, 1, 'cambiar la hora no reenvía el saludo');
    await run(at); assert.equal(sent.length, 2); await run(at + 9e5); assert.equal(sent.length, 2);
    status = 410; await run(at); assert.equal(kv.size, 0);
    status = 500; assert.equal((await call('POST', b)).status, 502); assert.equal(kv.size, 0);
  } finally { globalThis.fetch = real; }
});
test('la página tiene permiso para hablar con el servidor de avisos', async () => {
  const { readFileSync } = await import('node:fs'), read = f => readFileSync(new URL(`../docs/${f}`, import.meta.url), 'utf8');
  const server = read('avisos.js').match(/^const SERVER = '([^']+)'/m)[1];
  assert.ok(read('index.html').match(/connect-src ([^;"]+)/)[1].split(' ').includes(server));
});
