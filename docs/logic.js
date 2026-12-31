// Cálculos puros, sin interfaz. Todo el dinero va en céntimos enteros.
export const pad = n => String(n).padStart(2, '0');
export const ymOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
export const dateOf = d => `${ymOf(d)}-${pad(d.getDate())}`;
export const daysIn = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
export const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); return ymOf(new Date(y, m - 1 + n, 1)); };
export const sum = (list, f = x => x.cents) => list.reduce((a, x) => a + f(x), 0);

export const emptyState = () => ({ v: 1, currency: 'PEN', hide: false, rec: [], movs: [] });

// "1234.5" -> 123450
export const toCents = s => {
  const [a, b = ''] = String(s).split('.');
  return Number(a || 0) * 100 + Number((b + '00').slice(0, 2));
};

// Monto vigente de un recurrente: primero el ajuste "solo este mes", luego la última versión.
export const amountFor = (r, ym) => {
  if (r.only[ym] != null) return r.only[ym];
  let v = null;
  for (const a of r.amounts) if (a.from <= ym && (!v || a.from > v.from)) v = a;
  return v ? v.cents : 0;
};

export const recurring = (state, ym, kind) => state.rec
  .filter(r => r.kind === kind && r.start <= ym && (!r.end || ym <= r.end))
  .map(r => ({ ...r, cents: amountFor(r, ym), dueDay: Math.min(r.day, daysIn(ym)), isDone: !!r.done[ym] }))
  .sort((a, b) => a.dueDay - b.dueDay || a.name.localeCompare(b.name));

export const movements = (state, ym, kind) => state.movs
  .filter(m => m.date.startsWith(ym) && (!kind || m.kind === kind))
  .sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);

export function setAmount(r, ym, cents, onlyThis) {
  if (onlyThis) { r.only[ym] = cents; return; }
  delete r.only[ym];
  r.amounts = [...r.amounts.filter(a => a.from < ym), { from: ym, cents }];
}

// Quitar un recurrente conserva los meses anteriores.
export function stopRecurring(state, id, ym) {
  const r = state.rec.find(x => x.id === id);
  if (!r) return;
  if (r.start >= ym) state.rec = state.rec.filter(x => x.id !== id);
  else r.end = addMonths(ym, -1);
}

export function summary(state, ym, now = new Date()) {
  const today = dateOf(now), cur = ymOf(now), dim = daysIn(ym);
  const when = ym === cur ? 'now' : ym < cur ? 'past' : 'future';
  const day = when === 'now' ? now.getDate() : when === 'past' ? dim : 0;
  const fixed = recurring(state, ym, 'fijo'), incomes = recurring(state, ym, 'ingreso');
  const extra = movements(state, ym, 'ingreso'), spends = movements(state, ym, 'gasto');

  const income = sum(incomes) + sum(extra);
  const fixedTotal = sum(fixed), spent = sum(spends);
  const pendingIncome = sum(incomes.filter(x => !x.isDone)) + sum(extra.filter(x => x.date > today));
  const pendingFixed = sum(fixed.filter(x => !x.isDone));
  const free = income - fixedTotal;      // libre después de fijos
  const left = free - spent;             // lo que queda de verdad
  const daysLeft = when === 'now' ? dim - day + 1 : when === 'future' ? dim : 0;
  const perDay = daysLeft && left > 0 ? Math.floor(left / daysLeft) : 0;

  const perDate = Array(dim).fill(0);
  for (const s of spends) perDate[Number(s.date.slice(8)) - 1] += s.cents;
  let acc = 0;
  const series = perDate.map(c => free - (acc += c));
  const spentToDate = day ? free - series[day - 1] : 0;
  const pace = Math.round(free * day / dim) - spentToDate; // > 0: gastas más lento que un ritmo parejo

  return { ym, when, day, dim, income, fixedTotal, spent, free, left, perDay, daysLeft, pendingIncome, pendingFixed, series, pace, fixed, incomes, extra, spends };
}

export function byCategory(list) {
  const m = new Map();
  for (const x of list) m.set(x.cat, (m.get(x.cat) || 0) + x.cents);
  return [...m].map(([cat, cents]) => ({ cat, cents })).sort((a, b) => b.cents - a.cents);
}

// Valida una copia importada: reconstruye cada campo y rechaza lo que no cuadra.
export function normalize(raw) {
  const YM = /^\d{4}-(0[1-9]|1[0-2])$/, DT = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, ID = /^[\w-]{1,64}$/;
  const bad = () => { throw new Error('Copia no válida'); };
  const ok = (c, v) => (c ? v : bad());
  const cents = v => ok(Number.isSafeInteger(v) && v >= 0, v);
  const text = v => ok(typeof v === 'string', v).slice(0, 60);
  const kind = (v, list) => ok(list.includes(v), v);
  if (!raw || raw.v !== 1 || !Array.isArray(raw.rec) || !Array.isArray(raw.movs)) bad();
  return {
    v: 1,
    currency: ['PEN', 'USD', 'EUR', 'MXN'].includes(raw.currency) ? raw.currency : 'PEN',
    hide: !!raw.hide,
    rec: raw.rec.map(r => ({
      id: ok(ID.test(r.id), r.id), kind: kind(r.kind, ['fijo', 'ingreso']), name: text(r.name), cat: text(r.cat),
      day: ok(Number.isInteger(r.day) && r.day >= 1 && r.day <= 31, r.day),
      start: ok(YM.test(r.start), r.start), end: r.end == null ? null : ok(YM.test(r.end), r.end),
      amounts: ok(Array.isArray(r.amounts), r.amounts).map(a => ({ from: ok(YM.test(a.from), a.from), cents: cents(a.cents) })),
      only: Object.fromEntries(Object.entries(r.only || {}).map(([k, v]) => [ok(YM.test(k), k), cents(v)])),
      done: Object.fromEntries(Object.entries(r.done || {}).filter(([, v]) => v).map(([k]) => [ok(YM.test(k), k), true])),
    })),
    movs: raw.movs.map(m => ({
      id: ok(ID.test(m.id), m.id), kind: kind(m.kind, ['gasto', 'ingreso']), name: text(m.name), cat: text(m.cat),
      date: ok(DT.test(m.date), m.date), cents: cents(m.cents), at: Number(m.at) || 0,
    })),
  };
}
