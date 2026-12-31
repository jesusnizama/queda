// Web Push con las herramientas del navegador (RFC 8291 y 8292), sin dependencias.
const enc = new TextEncoder();
export const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const hkdf = async (salt, ikm, info, len) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8));

export async function encrypt(text, p256dh, auth, test = {}) {
  const ua = unb64(p256dh), curve = { name: 'ECDH', namedCurve: 'P-256' };
  const pair = test.pair || await crypto.subtle.generateKey(curve, true, ['deriveBits']);
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), salt = test.salt || crypto.getRandomValues(new Uint8Array(16));
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, curve, false, []) }, pair.privateKey, 256));
  const ikm = await hkdf(unb64(auth), secret, cat(enc.encode('WebPush: info\0'), ua, as), 32);
  const key = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']), cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, as.length]), as, body);
}
export async function vapid(endpoint, jwk, subject, now = Date.now()) {
  const part = o => b64(enc.encode(JSON.stringify(o)));
  const head = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })}`;
  const k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return `vapid t=${head}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(head)))}, k=${b64(cat(new Uint8Array([4]), unb64(jwk.x), unb64(jwk.y)))}`;
}
