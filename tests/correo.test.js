import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { parse, cents, arrange, advise, guess } from '../docs/correo.js';
const at = Date.UTC(2026, 11, 31, 12), m = (from, subject, text, o) => ({ id: 'a', at, from, subject, text, ...o });
const BCP = 'BCP Notificaciones <notificaciones@notificacionesbcp.com.pe>', YAPE = 'notificaciones@yape.pe', LEMON = 'notificaciones@lemoncash.com.ar';
const yape = (to = 'Rosa Per*') => m(YAPE, 'Por tu seguridad, te notificaremos por cada yapeo que realices', `¡Hola, Ana Tor*! ¡Acabas de yapear exitosamente! Monto de yapeo* S/ 45.00 Yapero Ana Tor* Tu número de celular XXXXXXXXX111 Fecha y Hora de la operación 30 diciembre 2026 - 07:31 p. m. Celular del Beneficiario XXXXXXXXX222 Nombre del Beneficiario ${to} Nº de operación 27450000`);
const pick = x => [x.kind, x.cents, x.cur, x.name, x.self];

test('lee montos en todos los formatos', () => { assert.deepEqual(['87.72', '3.5', '100', '1,234.50', '1.234,50', '1,500', '12,345,678', '87.72.'].map(cents), [8772, 350, 10000, 123450, 123450, 150000, 1234567800, 8772]); });
test('entiende los avisos de BCP, Yape y Lemon', () => {
  const buy = (a, w) => m(BCP, 'Realizaste un consumo', `Hola Ana Maria, Realizaste un consumo de ${a} con tu Tarjeta de Débito BCP en ${w}. Por tu seguridad, te enviamos los datos de tu operación. Monto Total del consumo ${a}`);
  assert.deepEqual(pick(parse(buy('S/ 87.72', 'Adobe'))), ['gasto', 8772, 'PEN', 'Adobe', false]);
  assert.deepEqual(pick(parse(buy('US$ 9.99', 'Amazon.com Prime'))), ['gasto', 999, 'USD', 'Amazon.com Prime', false]);
  const got = n => m(BCP, 'Constancia de recepción de Yapeo a celular BCP', `Hola Ana Maria, Recibiste un yapeo de S/ 150.00 de ${n}. Por tu seguridad te enviamos los datos de tu yapeo. Monto`);
  assert.deepEqual(pick(parse(got('Ana Maria Torres Paz'))), ['ingreso', 15000, 'PEN', 'Ana Maria Torres Paz', true]);
  assert.equal(parse(got('Luis Paz')).self, false);
  assert.deepEqual(pick(parse(yape())), ['gasto', 4500, 'PEN', 'Rosa Per*', false]); assert.equal(parse(yape('Ana Tor*')).self, true);
  assert.deepEqual(pick(parse(m(LEMON, 'Enviaste S/ 3.5 💸', 'Realizaste un envío de soles'))), ['gasto', 350, 'PEN', 'Envío con Lemon', false]);
  assert.deepEqual(pick(parse(m(LEMON, 'Recibiste S/ 100 🙌', 'Recibiste dinero en tu cuenta'))), ['ingreso', 10000, 'PEN', 'Recibido en Lemon', false]);
});
test('entiende los consumos de BBVA', () => {
  const b = (text, from = 'BBVA <procesos@bbva.com.pe>', sub = 'Has realizado un consumo con tu tarjeta BBVA') => parse(m(from, sub, text)), tail = ' Fecha: 19/12/2026 Hora: 21:44:25 Este se cargará a tu tarjeta terminada en *0000';
  assert.deepEqual(pick(b('Hola, ANA Has realizado el siguiente consumo: Comercio: IZI*DON PEPE GRILL Monto: 30.00 Moneda: PEN' + tail)), ['gasto', 3000, 'PEN', 'Don Pepe Grill', false]);
  assert.deepEqual(pick(b('Hola, ANA Has realizado el siguiente consumo: Comercio: SPOTIFY Monto: Moneda: 1,230.50 USD' + tail)), ['gasto', 123050, 'USD', 'Spotify', false]);
  assert.equal(b('Pide tu préstamo de S/ 5,000', 'BBVA <ofertas@bbva.com.pe>', 'Oferta'), null);
  assert.equal(b('Tu consumo fue rechazado. Comercio: X Monto: 30.00 Moneda: PEN'), null); assert.equal(guess('Don Pepe Grill'), 'comida');
});
test('ignora lo ajeno, lo rechazado y la publicidad; avisa lo que no entiende', () => {
  assert.equal(parse(m('x@notificacionesbcp.com.pe.evil.com', 'Enviaste S/ 5', '')), null);
  assert.equal(parse(m(BCP, 'Consumo rechazado', 'Tu consumo de S/ 20 fue rechazado')), null);
  assert.equal(parse(m(LEMON, 'Novedades', 'Conoce la app')), null);
  assert.equal(parse(m(BCP, 'Estado', 'Saldo S/ 20.00')).unread, true);
});
test('no cuenta doble ni toma por gasto lo que pasa entre cuentas', () => {
  const x = (id, bank, kind, min, o) => ({ id, bank, kind, cents: 4500, cur: 'PEN', name: id, at: at + min * 6e4, self: false, ...o });
  assert.deepEqual(arrange([x('b', 'BCP', 'gasto', 1), x('a', 'Yape', 'gasto', 0)]).map(i => i.id), ['a']);
  assert.deepEqual(arrange([x('b', 'BCP', 'gasto', 1), x('a', 'Yape', 'gasto', 0, { st: 'ok' })]), []);
  assert.equal(arrange([x('a', 'Yape', 'gasto', 0), x('b', 'Yape', 'gasto', 1)]).length, 2, 'dos yapeos iguales son dos gastos');
  assert.deepEqual(arrange([x('a', 'Yape', 'gasto', 0), x('b', 'Lemon', 'ingreso', 2)]).map(i => i.self), [true, true]);
});
test('reconoce fijos, lo ya anotado y otra moneda', () => {
  const x = { id: 'a', kind: 'gasto', cents: 8772, cur: 'PEN', name: 'Adobe', at }, r = { id: 'r', kind: 'fijo', name: 'Adobe', cents: 8500, isDone: false }, mv = { id: 'm', kind: 'gasto', cents: 8772, when: at };
  assert.equal(advise(x, [r], [], 'PEN', new Set()).rec, 'r'); assert.equal(advise(x, [{ ...r, isDone: true }], [], 'PEN', new Set()).do, 'add');
  assert.equal(advise(x, [], [mv], 'PEN', new Set()).do, 'skip'); assert.equal(advise(x, [], [mv], 'PEN', new Set(['m'])).do, 'add');
  assert.equal(advise({ ...x, cur: 'USD' }, [r], [mv], 'PEN', new Set()).do, 'form'); assert.equal(guess('PLAZA VEA MIRAFLORES'), 'mercado'); assert.equal(guess('Rosa Per*'), 'otros');
});
test('el programa de Gmail exige la clave, filtra remitentes y tapa números', () => {
  const props = new Map(), html = '<style>.x{}</style><p>Hola <b>Ana Maria,</b></p><h1>Realizaste un consumo de <b>S/&nbsp;87.72</b> con tu <b>Tarjeta de D&eacute;bito <span>BCP</span></b> en <b>Adobe.</b></h1><p>Por tu seguridad, te enviamos los datos. Tarjeta 4557 8800 1234 5678</p>';
  const mail = from => ({ internalDate: String(at), payload: { mimeType: 'multipart/alternative', headers: [{ name: 'From', value: from }, { name: 'Subject', value: 'Consumo' }], parts: [{ mimeType: 'text/html', body: { data: [...Buffer.from(html)] } }] } });
  const box = { a: mail(BCP), b: mail('Otro <x@otro.com>'), c: mail('BBVA <ofertas@bbva.com.pe>') }; let q;
  const ctx = vm.createContext({ console, Gmail: { Users: { Messages: { list: (_, o) => { q = o.q; return { messages: Object.keys(box).map(id => ({ id })) }; }, get: (_, id) => box[id] } } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v), deleteProperty: k => props.delete(k) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, Utilities: { newBlob: b => ({ getDataAsString: () => Buffer.from(b).toString('utf8') }) },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: s => ({ setMimeType: () => s }) } });
  vm.runInContext(readFileSync(new URL('../correo/Codigo.gs', import.meta.url), 'utf8'), ctx);
  const post = o => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(o) } })), k = 'a'.repeat(64), k2 = 'b'.repeat(64), list = key => post({ action: 'list', key, since: at });
  assert.equal(list(k).error, 'clave'); assert.equal(post({ action: 'pair', key: k }).ok, true); assert.equal(post({ action: 'pair', key: k2 }).error, 'ocupado'); assert.equal(list(k2).error, 'clave');
  const { mails } = list(k); assert.equal(mails.length, 1); assert.doesNotMatch(mails[0].text, /4557|5678/); assert.deepEqual(pick(parse(mails[0])), ['gasto', 8772, 'PEN', 'Adobe', false]); assert.match(q, /from:\(notificacionesbcp/);
  assert.equal(post({ action: 'list', key: k, since: at, have: ['a'] }).mails.length, 0); assert.equal(post({ action: 'unpair', key: k }).ok, true); assert.equal(list(k).error, 'clave');
});
