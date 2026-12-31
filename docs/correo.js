// Consumos que llegan por correo. El programa de correo/Codigo.gs (en el Gmail de cada quien) entrega el texto; aquí se interpreta.
const KEY = 'finan-correo', DAY = 864e5;
const BANKS = [['BCP', /@([\w-]+\.)*notificacionesbcp\.com\.pe$/], ['Yape', /@([\w-]+\.)*yape\.pe$/], ['Lemon', /@([\w-]+\.)*lemoncash\.com\.ar$/], ['BBVA', /^procesos@bbva\.com\.pe$/]];

/* ---------- Interpretar ---------- */
export function cents(s) { // "87.72", "3.5", "1,234.50", "1.234,50", "1,500"
  s = s.replace(/[.,]+$/, ''); const i = Math.max(s.lastIndexOf('.'), s.lastIndexOf(',')), many = /[.,]/.test(s.slice(0, i)) && s[i] === s.match(/[.,]/)?.[0];
  const dec = i >= 0 && !many && s.length - i - 1 <= 2 ? s.slice(i + 1) : '';
  return Number((dec ? s.slice(0, i) : s).replace(/[.,]/g, '')) * 100 + Number(dec.padEnd(2, '0'));
}
const M = String.raw`(S\/\.?|US\$|USD|\$)\s*(\d[\d.,]*)`;
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/ +/g, ' ').trim();
// "IZI*DON PEPE" → "Don Pepe": quita al cobrador intermedio y las mayúsculas gritadas
const tidy = s => { s = s.replace(/^(izi(pay)?|niubiz|culqi|mp|mercadopago|payu|pyu|dlc|vendemas|openpay)\s?\*\s*/i, '').trim(); return s.length > 4 && s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s.*-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : s; };
const same = (a, b) => { a = plain(a); b = plain(b); return a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a)); };
// Devuelve un movimiento, null si no es de plata, o { unread } si trae un monto pero no se entiende
export function parse(m) {
  const from = (m.from.match(/<([^>]+)>/)?.[1] || m.from).trim().toLowerCase(), bank = BANKS.find(b => b[1].test(from))?.[0];
  if (!bank) return null;
  const t = m.text.replace(/\s+/g, ' ').trim(), all = `${m.subject} ${t}`, me = t.match(/Hola,?\s+([^,!]{2,60})[,!]/i)?.[1] || '';
  const base = { id: m.id, at: m.at, bank }, make = (kind, x, name) => ({ ...base, kind, cents: cents(x[2]), cur: /^[SP]/i.test(x[1]) ? 'PEN' : 'USD', name: tidy(name).replace(/[\s.]+$/, '').slice(0, 60), self: !!me && same(name, me) });
  const find = (re, s = t) => s.match(new RegExp(re.replace('$M', M), 'i'));
  if (/rechazad|denegad|no se (pudo|realiz)|fallid|no pudimos/i.test(`${m.subject} ${t.slice(0, 300)}`)) return null;
  let x;
  if (bank === 'BCP') {
    if ((x = find(String.raw`consumo de $M con tu .{3,60}? en (.+?)\.?\s*(?:Por tu seguridad|Monto|$)`))) return make('gasto', x, x[3]);
    if ((x = find(String.raw`Recibiste un yapeo de $M de (.+?)\.?\s*(?:Por tu seguridad|Monto|$)`))) return make('ingreso', x, x[3]);
  }
  if (bank === 'Yape' && /Acabas de yapear/i.test(t) && (x = find(String.raw`Monto de yapeo\*?\s*$M`)))
    return make('gasto', x, t.match(/Nombre del Beneficiario:?\s+(.+?)\s+(?:N[º°o.]|Número|Destino|Mensaje|Celular|Fecha)/i)?.[1] || 'Yapeo');
  if (bank === 'Lemon' && (x = find(String.raw`(?:Enviaste|Pagaste|Gastaste) $M`, m.subject))) return make('gasto', x, 'Envío con Lemon');
  if (bank === 'Lemon' && (x = find(String.raw`Recibiste $M`, m.subject))) return make('ingreso', x, 'Recibido en Lemon');
  if (bank === 'BBVA') { // el monto y la moneda vienen en casillas separadas, juntas o cruzadas
    const n = t.match(/(?:Monto|Importe)[^:\d]{0,20}:?\s*(?:Moneda:?\s*)?(?:S\/|US\$|\$|PEN|USD)?\s*(\d[\d.,]*)/i), c = t.match(/Moneda:?.{0,30}?\b(PEN|USD)\b/i)?.[1] || t.match(/(S\/|US\$|\bPEN\b|\bUSD\b)/i)?.[1];
    if (n && c && !/devoluci|extorno|anulaci|recibi/i.test(all)) {
      const shop = t.match(/Comercio:?\s+(.+?)\s+(?:Monto|Moneda|Importe|Fecha|Hora)\b/i)?.[1];
      if (shop || /has realizado|realizaste|pagaste|enviaste/i.test(all)) return make('gasto', [0, c, n[1]], shop || (/transfer/i.test(all) ? 'Transferencia' : 'Pago con BBVA'));
    }
    if (n && c) return /recibi|devoluci|extorno|anulaci/i.test(all) ? make('ingreso', [0, c, n[1]], 'Recibido en BBVA') : { ...base, unread: true, subject: m.subject.slice(0, 90) };
  }
  // Otros avisos de los mismos bancos: se propone lo que se pueda y siempre se confirma a mano
  if (!(x = find('$M', all))) return null;
  if (/recibiste|devoluci|extorno|te abonaron|te enviaron/i.test(all)) return make('ingreso', x, `Recibido en ${bank}`);
  if (/retir(o|aste)/i.test(all)) return make('gasto', x, 'Retiro de efectivo');
  if (/realizaste|hiciste|pagaste|enviaste|yapeaste|transferiste|compraste/i.test(all)) return make('gasto', x, /transfer/i.test(all) ? 'Transferencia' : `Pago con ${bank}`);
  return { ...base, unread: true, subject: m.subject.slice(0, 90) };
}
// Une avisos repetidos de una misma operación y detecta plata que solo pasó entre tus cuentas
export function arrange(items) {
  const list = items.filter(x => !x.unread).sort((a, b) => a.at - b.at), out = [], twin = new Set();
  for (const x of list) {
    const near = (y, min) => y !== x && y.bank !== x.bank && y.cents === x.cents && y.cur === x.cur && Math.abs(y.at - x.at) <= min * 6e4;
    const dup = list.find(y => near(y, 10) && y.kind === x.kind && !twin.has(y.id) && (y.at < x.at || (y.at === x.at && y.id < x.id)));
    if (dup) { twin.add(x.id); continue; }
    if (!x.st) out.push({ ...x, self: x.self || list.some(y => near(y, 15) && y.kind !== x.kind && y.st !== 'ok') });
  }
  return out.reverse();
}
const WORDS = { comida: 'grill|parrilla|cevicheria|restaurant|pizza|burger|kfc|mcdonald|bembos|starbucks|cafe|chifa|polleria|rappi|pedidosya|sushi|norky|popeyes|tambo|oxxo|panader', mercado: 'plaza ?vea|wong|metro|tottus|vivanda|makro|mass|minimarket|bodega|market', transporte: 'uber|cabify|didi|indrive|grifo|primax|repsol|petroperu|taxi|peaje|metropolitano', salidas: 'cine|bar|teleticket|joinnus|netflix|spotify', compras: 'saga|falabella|ripley|oechsle|amazon|mercado ?libre|zara|h m|aliexpress|temu|shein|adobe|apple|google', salud: 'inkafarma|mifarma|farmacia|botica|clinica|dental|laboratorio', casa: 'sodimac|promart|maestro|ikea|casaideas' };
export const guess = name => Object.entries(WORDS).find(([, w]) => new RegExp(`\\b(${w})`).test(plain(name)))?.[0] || 'otros';
// Qué conviene hacer con cada uno: ya anotado, es un fijo, entre cuentas, otra moneda o normal
export function advise(x, recs, movs, currency, mailMovs) {
  if (x.self) return { do: 'skip', why: 'Entre tus cuentas' };
  if (x.cur !== currency) return { do: 'form', why: 'Falta el monto en tu moneda' };
  const known = movs.find(m => m.kind === x.kind && m.cents === x.cents && Math.abs(m.when - x.at) < 1.5 * DAY && !mailMovs.has(m.id));
  if (known) return { do: 'skip', why: 'Ya lo anotaste' };
  const r = recs.find(r => !r.isDone && r.kind === (x.kind === 'gasto' ? 'fijo' : 'ingreso') && (r.cents === x.cents || (same(r.name, x.name) && r.cents < x.cents * 2 && r.cents > x.cents / 2)));
  if (r) return { do: 'rec', rec: r.id, why: x.kind === 'gasto' ? `Es tu fijo ${r.name}` : `Es tu ingreso ${r.name}` };
  return { do: 'add', why: '' };
}

/* ---------- Guardar y traer ---------- */
const URL_OK = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/;
export const box = () => { try { const b = JSON.parse(localStorage.getItem(KEY)); return b?.url ? b : null; } catch { return null; } };
const put = b => localStorage.setItem(KEY, JSON.stringify(b));
export const dump = () => localStorage.getItem(KEY);
export const restore = items => { const b = box(); if (b && items) { b.items = JSON.parse(items).items; put(b); } };
export const pending = () => arrange(box()?.items || []);
export const unread = () => (box()?.items || []).filter(x => x.unread && !x.st);
export const mailMovs = () => new Set((box()?.items || []).map(x => x.mov).filter(Boolean));
export function settle(id, st, mov) { const b = box(), x = b?.items.find(i => i.id === id); if (x) { x.st = st; if (mov) x.mov = mov; put(b); } }

async function call(url, body) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 30000); let r;
  try { r = await fetch(url, { method: 'POST', body: JSON.stringify(body), signal: stop.signal, credentials: 'omit' }); const j = JSON.parse(await r.text()); if (j.error) throw Object.assign(new Error(j.error), { known: true }); return j; }
  catch (e) { throw new Error(e.known ? e.message : r ? 'permiso' : 'red'); } finally { clearTimeout(t); }
}
export async function connect(text) {
  const url = text.trim(); if (!URL_OK.test(url)) throw new Error('enlace');
  const key = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
  await call(url, { action: 'pair', key });
  const d = new Date(); d.setHours(0, 0, 0, 0); put({ url, key, start: d.getTime(), last: 0, items: [] });
}
export async function disconnect() { const b = box(); localStorage.removeItem(KEY); if (b) await call(b.url, { action: 'unpair', key: b.key }).catch(() => {}); }
let running = null;
export const sync = force => running ||= (async () => { // devuelve cuántos nuevos llegaron
  const b = box(); if (!b || (!force && Date.now() - b.last < 6e4)) return 0;
  const since = Math.max(b.start, Date.now() - 5 * DAY);
  const { mails } = await call(b.url, { action: 'list', key: b.key, since, have: b.items.filter(x => x.at >= since - DAY).map(x => x.id) });
  const now = box(); if (!now || now.key !== b.key) return 0; // se desconectó mientras tanto
  const ids = new Set(now.items.map(x => x.id)), fresh = mails.filter(m => !ids.has(m.id) && m.at >= now.start).map(m => parse(m) || { id: m.id, at: m.at, unread: true, st: 'no' });
  now.items = [...now.items, ...fresh].filter(x => !x.st || x.at > Date.now() - 45 * DAY); now.last = Date.now(); put(now);
  return fresh.filter(x => !x.st).length;
})().finally(() => { running = null; });
