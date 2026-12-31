import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../docs/logic.js';

const rec = ({ cents, ...o }) => ({ id: 'r' + Math.random().toString(36).slice(2), name: 'x', cat: 'otros', day: 1, start: '2026-01', end: null, only: {}, done: {}, ...o, amounts: o.amounts || [{ from: '2026-01', cents }] });
const mov = (date, cents, kind = 'gasto') => ({ id: 'm' + Math.random().toString(36).slice(2), kind, name: 'x', cat: 'comida', date, cents, at: 0 });
const now = new Date(2026, 5, 10, 12);

test('queda = ingresos - fijos - gastos, y reparte por día', () => {
  const s = L.emptyState();
  s.rec = [rec({ kind: 'ingreso', cents: 300000 }), rec({ kind: 'fijo', cents: 120000 })];
  s.movs = [mov('2026-06-02', 5050), mov('2026-06-09', 20000, 'ingreso'), mov('2026-05-30', 99999)];
  const r = L.summary(s, '2026-06', now);
  assert.equal(r.income, 320000);
  assert.equal(r.left, 320000 - 120000 - 5050);
  assert.equal(r.daysLeft, 21);
  assert.equal(r.perDay, Math.floor(194950 / 21));
  assert.equal(r.pendingIncome, 300000);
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
