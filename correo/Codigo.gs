// Finan · lector de correos del banco. Vive en tu cuenta de Google y solo puede LEER Gmail.
// Entrega a tu app los avisos de estos remitentes, y a nadie más: hace falta la clave que tu app crea al conectarse.
const REMITENTES = ['notificacionesbcp.com.pe', 'yape.pe', 'lemoncash.com.ar', 'procesos@bbva.com.pe'];

function doPost(e) {
  let r;
  try { r = atender(JSON.parse(e.postData.contents)); } catch (err) { console.error(err); r = { error: 'interno' }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function atender(p) {
  const props = PropertiesService.getScriptProperties();
  if (!/^[0-9a-f]{64}$/.test(p.key)) return { error: 'clave' };
  if (p.action === 'pair') {
    const lock = LockService.getScriptLock(); lock.waitLock(5000);
    try { const k = props.getProperty('CLAVE'); if (k && k !== p.key) return { error: 'ocupado' }; probar(); props.setProperty('CLAVE', p.key); return { ok: true }; }
    finally { lock.releaseLock(); }
  }
  if (props.getProperty('CLAVE') !== p.key) return { error: 'clave' };
  if (p.action === 'unpair') { props.deleteProperty('CLAVE'); return { ok: true }; }
  if (p.action === 'list') return { mails: buscar(Number(p.since) || Date.now(), new Set(Array.isArray(p.have) ? p.have : [])) };
  return { error: 'accion' };
}
// Ejecuta esta función una vez en el editor para dar el permiso
function probar() { return Gmail.Users.Messages.list('me', { q: 'from:(' + REMITENTES.join(' OR ') + ')', maxResults: 1 }).resultSizeEstimate; }
// Ejecuta esta función si cambias de teléfono: olvida la clave y permite conectar otro
function desconectar() { PropertiesService.getScriptProperties().deleteProperty('CLAVE'); }

function buscar(desde, yaTiene) {
  const min = Date.now() - 40 * 864e5, q = 'from:(' + REMITENTES.join(' OR ') + ') -in:spam after:' + Math.floor(Math.max(desde, min) / 1000), ids = [];
  let pageToken;
  do { const r = Gmail.Users.Messages.list('me', { q: q, maxResults: 100, includeSpamTrash: true, pageToken: pageToken }); (r.messages || []).forEach(m => ids.push(m.id)); pageToken = r.nextPageToken; } while (pageToken && ids.length < 300);
  // los más antiguos primero: si son muchos, el resto llega en la siguiente consulta
  return ids.filter(id => !yaTiene.has(id)).reverse().slice(0, 60).map(leer).filter(Boolean);
}
function leer(id) {
  const m = Gmail.Users.Messages.get('me', id, { format: 'full' }), h = n => (m.payload.headers.find(x => x.name.toLowerCase() === n) || {}).value || '';
  const from = (h('from').match(/<([^>]+)>/) || [0, h('from')])[1].trim().toLowerCase(), dominio = from.split('@')[1] || '';
  if (!REMITENTES.some(d => from === d || dominio === d || dominio.endsWith('.' + d))) return null;
  // se tapan números largos (cuentas, tarjetas, celulares): Finan no los necesita
  const tapar = s => s.replace(/\d(?:[ -]?\d){8,}/g, '•••');
  return { id: id, at: Number(m.internalDate), from: from, subject: tapar(h('subject')).slice(0, 200), text: tapar(texto(m.payload)).slice(0, 2500) };
}
function texto(p) {
  const partes = []; (function ver(x) { if (x.body && x.body.data && /^text\/(html|plain)$/.test(x.mimeType)) partes.push(x); (x.parts || []).forEach(ver); })(p);
  const x = partes.find(y => y.mimeType === 'text/html') || partes[0]; if (!x) return '';
  const bytes = typeof x.body.data === 'string' ? Utilities.base64DecodeWebSafe(x.body.data) : x.body.data;
  const s = Utilities.newBlob(bytes).getDataAsString('UTF-8'); return x.mimeType === 'text/html' ? limpiar(s) : s.replace(/\s+/g, ' ').trim();
}
function limpiar(s) {
  const E = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', iexcl: '¡', iquest: '¿', ordm: 'º', deg: '°' };
  return s.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(style|script|head|title)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<\/?(b|strong|span|i|em|a|font|u)\b[^>]*>/gi, '').replace(/<[^>]+>/g, ' ')
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, h, n) => String.fromCodePoint(parseInt(n, h ? 16 : 10))).replace(/&(\w+);/g, (t, n) => E[n] || t).replace(/[\s\u00a0\u200b-\u200f\u034f\ufeff]+/g, ' ').trim();
}
