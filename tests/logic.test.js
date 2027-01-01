import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../docs/logic.js';

const rec = ({ cents, ...o }) => ({ id: 'r' + Math.random().toString(36).slice(2), name: 'x', cat: 'otros', day: 1, start: '2026-01', end: null, only: {}, done: {}, ...o, amounts: o.amounts || [{ from: '2026-01', cents }] });
const mov = (date, cents, kind = 'gasto') => ({ id: 'm' + Math.random().toString(36).slice(2), kind, name: 'x', cat: 'comida', date, cents, at: 0 });
const now = new Date(2026, 5, 10, 12);

test('queda = ingresos - fijos - gastos, y reparte por día', () => {
  const s = L.emptyState();
  s.rec = [rec({ kind: 'ingreso', cents: 300000, start: '2026-06', done: { '2026-06': true }, }), rec({ kind: 'fijo', cents: 120000, start: '2026-06' })];
  s.movs = [mov('2026-06-02', 5050), mov('2026-06-09', 20000, 'ingreso')];
  const r = L.summary(s, '2026-06', now);
  assert.equal(r.income, 320000);
  assert.equal(r.left, 320000 - 120000 - 5050);
  assert.equal(r.daysLeft, 21);
  assert.equal(r.perDay, Math.floor(194950 / 21));
  assert.equal(r.pendingIncome, 0);
  assert.equal(r.series.at(-1), r.left);
});
test('marcar pagado no cambia lo que queda', () => {
  const s = L.emptyState();
  s.rec = [rec({ kind: 'ingreso', cents: 1000 }), rec({ kind: 'fijo', cents: 400 })];
  const a = L.summary(s, '2026-06', now).left;
  s.rec[1].done['2026-06'] = true;
  const r = L.summary(s, '2026-06', now);
  assert.equal(r.left, a); assert.equal(r.pendingFixed, 0);
});
test('cambiar el monto no altera meses pasados; "solo este mes" no altera los siguientes', () => {
  const r = rec({ kind: 'fijo', cents: 100 });
  L.setAmount(r, '2026-06', 200, false);
  L.setAmount(r, '2026-07', 999, true);
  assert.deepEqual(['2026-05', '2026-06', '2026-07', '2026-08'].map(m => L.amountFor(r, m)), [100, 200, 999, 200]);
});
test('quitar un fijo conserva el historial', () => {
  const s = L.emptyState(); s.rec = [rec({ kind: 'fijo', cents: 100 })];
  L.stopRecurring(s, s.rec[0].id, '2026-06');
  assert.equal(L.recurring(s, '2026-05', 'fijo').length, 1);
  assert.equal(L.recurring(s, '2026-06', 'fijo').length, 0);
});
test('día 31 cae en el último día del mes y los meses cruzan de año', () => {
  const s = L.emptyState(); s.rec = [rec({ kind: 'fijo', cents: 1, day: 31 })];
  assert.equal(L.recurring(s, '2026-02', 'fijo')[0].dueDay, 28);
  assert.equal(L.addMonths('2026-12', 1), '2027-01');
});
test('céntimos exactos', () => {
  assert.equal(L.toCents('0.1') + L.toCents('0.2'), 30);
  assert.equal(L.toCents('1234.5'), 123450);
  assert.equal(L.toCents('19.99'), 1999);
});
test('la copia se restaura igual y rechaza basura', () => {
  const s = L.emptyState(); s.rec = [rec({ kind: 'fijo', cents: 100 })]; s.movs = [mov('2026-06-01', 5)];
  assert.deepEqual(L.normalize(JSON.parse(JSON.stringify(s))), s);
  assert.throws(() => L.normalize({ v: 1, rec: [], movs: [{ ...s.movs[0], id: '"><img>' }] }));
  assert.throws(() => L.normalize({}));
});

test('la deuda baja con cuotas pagadas y abonos, y termina sola', () => {
  const s = L.emptyState(), d = rec({ kind: 'fijo', cents: 30000, start: '2026-05', debt: 100000, amounts: [{ from: '2026-05', cents: 30000 }] }); s.rec = [d];
  d.done['2026-05'] = true;
  s.movs = [{ ...mov('2026-06-03', 20000), debt: d.id }];
  const i = L.debtInfo(s, d, '2026-06');
  assert.deepEqual([i.paid, i.left, i.months, i.next, i.end], [50000, 50000, 2, '2026-06', '2026-07']);
  const pay = m => L.recurring(s, m, 'fijo', '2026-06').map(x => x.cents);
  assert.deepEqual([pay('2026-06'), pay('2026-07'), pay('2026-08')], [[30000], [20000], []]);
});
test('una cuota pasada sin pagar no baja el saldo', () => {
  const s = L.emptyState(), d = rec({ kind: 'fijo', cents: 30000, start: '2026-04', debt: 60000 }); s.rec = [d];
  assert.equal(L.debtInfo(s, d, '2026-06').left, 60000);
  assert.equal(L.debtPayment(s, d, '2026-07', '2026-06'), 30000);
  assert.equal(L.debtPayment(s, d, '2026-08', '2026-06'), 0);
});
test('el límite de hoy no se estira al gastar y castiga los días siguientes', () => {
  const s = L.emptyState(); s.rec = [rec({ kind: 'ingreso', cents: 210000, done: { '2026-06': true }, })];
  let r = L.summary(s, '2026-06', now);
  assert.deepEqual([r.limit, r.todayFree], [10000, 10000]);
  s.movs = [mov('2026-06-10', 4000)]; r = L.summary(s, '2026-06', now);
  assert.deepEqual([r.limit, r.todayFree], [10000, 6000]);
  s.movs = [mov('2026-06-10', 50000)]; r = L.summary(s, '2026-06', now);
  assert.deepEqual([r.limit, r.todayFree, r.tomorrow], [10000, -40000, 8000]);
});
test('la copia conserva deudas y abonos', () => {
  const s = L.emptyState(), d = rec({ kind: 'fijo', cents: 1, debt: 500, of: 12 }); s.rec = [d]; s.movs = [{ ...mov('2026-06-01', 5), debt: d.id }];
  assert.deepEqual(L.normalize(JSON.parse(JSON.stringify(s))), s);
});

test('el aviso diario dice el límite de hoy y lo que vence', () => {
  const s = L.emptyState(); assert.match(L.notice(s, now).body, /Anota/);
  s.rec = [rec({ kind: 'ingreso', cents: 210000 + 5000, start: '2026-06', done: { '2026-06': true }, }), rec({ kind: 'fijo', cents: 5000, start: '2026-06', day: 10, name: 'Luz' })];
  assert.deepEqual(L.notice(s, now), { title: 'Hoy puedes gastar S/ 100.00', body: 'Te quedan S/ 2,100.00 hasta el 30. Hoy vence Luz (S/ 50.00).' });
  s.hide = true; assert.doesNotMatch(JSON.stringify(L.notice(s, now)), /\d/); s.hide = false;
  s.movs = [mov('2026-06-02', 300000)]; assert.deepEqual(L.notice(s, now).title, 'Hoy no gastes');
});

test('cuota 10 de 12 desde enero: faltan tres y termina en marzo', () => {
  const s = L.emptyState(), d = rec({ kind: 'fijo', cents: 20000, start: '2027-01', debt: 60000, of: 12, day: 20 }); s.rec = [d];
  const now = '2026-12', pay = m => L.recurring(s, m, 'fijo', now).map(x => x.cents);
  assert.deepEqual([pay('2026-12'), pay('2027-01'), pay('2027-03'), pay('2027-04')], [[], [20000], [20000], []]);
  let i = L.debtInfo(s, d, now); assert.deepEqual([i.months, i.next, i.end], [3, '2027-01', '2027-03']);
  d.done['2027-01'] = true; i = L.debtInfo(s, d, '2027-01'); assert.deepEqual([i.months, i.next, i.left], [2, '2027-02', 40000]);
});

test('pagar en diciembre la cuota de enero descuenta diciembre y libera enero', () => {
  const s = L.emptyState(), d = rec({ kind: 'fijo', cents: 43600, start: '2027-01', debt: 130800, of: 12, day: 20 }), now = new Date(2026, 11, 31);
  s.rec = [rec({ kind: 'ingreso', cents: 300000, start: '2026-12', done: { '2026-12': true }, amounts: [{ from: '2026-12', cents: 300000 }] }), { ...d, amounts: [{ from: '2027-01', cents: 43600 }] }];
  const r = s.rec[1], left = m => L.summary(s, m, now).left; assert.deepEqual([left('2026-12'), left('2027-01')], [300000, 256400]);
  s.movs = [{ ...mov('2026-12-31', 43600), debt: r.id, covers: '2027-01' }];
  assert.deepEqual([left('2026-12'), left('2027-01'), left('2027-02'), left('2027-03'), left('2027-04')], [256400, 300000, 256400, 256400, 300000]);
  let i = L.debtInfo(s, r, '2026-12'); assert.deepEqual([i.left, i.months, i.next, i.end], [87200, 2, '2027-02', '2027-03']);
  assert.deepEqual(L.normalize(JSON.parse(JSON.stringify(s))), s);
  s.movs[0].cents = 40000; assert.equal(L.debtPayment(s, r, '2027-01', '2026-12'), 3600, 'si pagó de menos, falta la diferencia');
  delete s.movs[0].covers; s.movs[0].cents = 43600; assert.deepEqual([left('2027-01'), left('2027-02'), left('2027-03')], [256400, 256400, 300000], 'un extra acorta el final');
  s.movs = []; assert.equal(L.debtInfo(s, r, '2026-12').left, 130800);
});

test('el sueldo que aún no llega no se puede gastar; lo que sobró del mes anterior sí', () => {
  const s = L.emptyState(), at = d => new Date(2027, 0, d, 9), sum = d => L.summary(s, '2027-01', at(d));
  const pay = rec({ kind: 'ingreso', name: 'Sueldo', cents: 200000, day: 31, start: '2026-12', done: { '2026-12': true }, amounts: [{ from: '2026-12', cents: 200000 }] });
  s.rec = [pay, rec({ kind: 'fijo', cents: 30000, day: 15, start: '2027-01', amounts: [{ from: '2027-01', cents: 30000 }] })];
  s.movs = [mov('2026-12-20', 110000)];
  let r = sum(1); assert.deepEqual([r.carry, r.left, r.limit, r.until, r.wait.name], [90000, 60000, 2000, 31, 'Sueldo']);
  assert.match(L.notice(s, at(1)).body, /Te quedan S\/ 600\.00 hasta el 31/);
  pay.day = 1; r = sum(1); assert.deepEqual([r.left, r.late.length], [60000, 1], 'se esperaba hoy y no llegó: tampoco cuenta');
  pay.done['2027-01'] = true; assert.equal(sum(1).left, 260000); delete pay.done['2027-01']; pay.day = 31;
  s.open = { '2027-01': 45000 }; assert.equal(sum(1).left, 15000, 'manda lo que corrigió a mano');
  assert.deepEqual(L.normalize(JSON.parse(JSON.stringify(s))), s);
  s.open = { '2027-01': 10000 }; assert.deepEqual([sum(1).left, sum(1).limit], [-20000, 0]);
  assert.match(L.notice(s, at(1)).body, /Te faltan S\/ 200\.00 hasta el 31/);
  assert.throws(() => L.normalize({ ...s, open: { '2027-01': -5 } }));
});
test('lo que vence después del cobro lo paga ese cobro, y un cobro chico no libera todo', () => {
  const s = L.emptyState(), at = new Date(2026, 5, 1, 9); s.open = { '2026-06': 40000 };
  s.rec = [rec({ kind: 'ingreso', cents: 200000, day: 5, start: '2026-06' }), rec({ kind: 'fijo', cents: 90000, day: 10, start: '2026-06' })];
  let r = L.summary(s, '2026-06', at); assert.deepEqual([r.left, r.until, r.limit], [40000, 5, 5000]); // 1500/30 = 50 al cierre: manda lo más ajustado
  s.rec[0].amounts[0].cents = 1000; s.rec[0].day = 12; s.rec[1].amounts[0].cents = 10000; r = L.summary(s, '2026-06', at);
  assert.deepEqual([r.left, r.limit], [30000, Math.floor(31000 / 30)]);
});
test('un mes que cerró en rojo no resta plata al siguiente', () => {
  const s = L.emptyState(); s.movs = [mov('2026-05-10', 5000)]; assert.equal(L.carryOf(s, '2026-06', '2026-06'), 0); assert.equal(L.carryOf(L.emptyState(), '2026-06'), 0);
});
