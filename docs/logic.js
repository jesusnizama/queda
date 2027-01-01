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

// Deudas: un fijo con `debt` (lo que se debía al anotarla). La cuota se cobra sola hasta que el saldo llega a cero.
const paysOf = (state, r) => state.movs.filter(m => m.debt === r.id);
// Lo que falta de la cuota de `ym`: un pago puede cubrirla antes, y entonces cuenta el día en que se pagó
const quotaOf = (state, r, ym) => Math.max(0, amountFor(r, ym) - sum(paysOf(state, r).filter(m => m.covers === ym)));
// Cuota que toca en `ym`. Los meses pasados sin pagar no bajan el saldo; los próximos se suponen pagados.
export function debtPayment(state, r, ym, cur = ymOf(new Date())) {
  const pays = paysOf(state, r); let bal = r.debt;
  for (let m = r.start; ; m = addMonths(m, 1)) {
    bal = Math.max(0, bal - sum(pays.filter(p => { const d = p.date.slice(0, 7); return d === m || (m === r.start && d < m); })));
    const pay = Math.min(quotaOf(state, r, m), bal);
    if (m >= ym) return pay;
    if (r.done[m] || m >= cur) bal -= pay;
  }
}
export function debtInfo(state, r, cur = ymOf(new Date())) {
  const paid = Math.min(r.debt, sum(paysOf(state, r)) + sum(Object.keys(r.done), m => debtPayment(state, r, m, cur)));
  const left = r.debt - paid, settled = m => r.done[m] || (amountFor(r, m) > 0 && !quotaOf(state, r, m));
  let m = r.start > cur ? r.start : cur, bal = left, months = 0, end = null;
  while (settled(m)) m = addMonths(m, 1);
  const next = m;
  for (let i = 0; bal > 0 && i < 600; i++, m = addMonths(m, 1)) { if (settled(m)) continue; const q = quotaOf(state, r, m); if (!q) break; bal -= q; months++; end = m; }
  return { total: r.debt, paid, left, months, next, end: bal > 0 ? null : end, quota: quotaOf(state, r, next) };
}
export const debts = state => state.rec.filter(r => r.debt != null && !r.end);

export const recurring = (state, ym, kind, cur) => state.rec
  .filter(r => r.kind === kind && r.start <= ym && (!r.end || ym <= r.end))
  .map(r => ({ ...r, cents: r.debt != null ? debtPayment(state, r, ym, cur) : amountFor(r, ym), dueDay: Math.min(r.day, daysIn(ym)), isDone: !!r.done[ym] }))
  .filter(r => r.debt == null || r.cents > 0)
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

// Con cuánta plata empezó el mes: lo que el usuario corrigió a mano o lo que sobró del anterior. Lo que no llegó no cuenta.
export function carryOf(state, ym, cur = ymOf(new Date())) {
  const first = [...state.rec.map(r => r.start), ...state.movs.map(m => m.date.slice(0, 7)), ...Object.keys(state.open || {})].sort()[0];
  let c = 0;
  for (let m = first; m && m <= ym; m = addMonths(m, 1)) {
    if (state.open?.[m] != null) c = state.open[m];
    if (m === ym) return c;
    c = Math.max(0, c + sum(recurring(state, m, 'ingreso', cur).filter(x => x.isDone)) + sum(movements(state, m, 'ingreso')) - sum(recurring(state, m, 'fijo', cur)) - sum(movements(state, m, 'gasto')));
  }
  return 0;
}

export function summary(state, ym, now = new Date()) {
  const today = dateOf(now), cur = ymOf(now), dim = daysIn(ym);
  const when = ym === cur ? 'now' : ym < cur ? 'past' : 'future';
  const day = when === 'now' ? now.getDate() : when === 'past' ? dim : 0;
  const fixed = recurring(state, ym, 'fijo', cur), incomes = recurring(state, ym, 'ingreso', cur);
  const extra = movements(state, ym, 'ingreso'), spends = movements(state, ym, 'gasto');

  const income = sum(incomes) + sum(extra);
  const fixedTotal = sum(fixed), spent = sum(spends);
  const pendingIncome = sum(incomes.filter(x => !x.isDone)) + sum(extra.filter(x => x.date > today));
  const pendingFixed = sum(fixed.filter(x => !x.isDone));
  const carry = when === 'future' ? 0 : carryOf(state, ym, cur);
  const daysLeft = when === 'now' ? dim - day + 1 : when === 'future' ? dim : 0;

  // Lo que se puede gastar de verdad. En el mes actual solo cuenta la plata que ya llegó: se mira cuánto queda
  // justo antes de cada cobro pendiente (con lo que vence hasta ahí) y al cierre del mes, y manda lo más ajustado.
  const late = incomes.filter(x => !x.isDone && x.dueDay <= day);
  const coming = when === 'now' ? [...incomes.filter(x => !x.isDone && x.dueDay > day), ...extra.filter(x => x.date > today).map(x => ({ ...x, dueDay: Number(x.date.slice(8)) }))].sort((a, b) => a.dueDay - b.dueDay) : [];
  const cash = carry + income - (when === 'future' ? 0 : pendingIncome) - (fixedTotal - pendingFixed) - spent;
  const point = (k, pay) => ({ avail: cash + sum(coming.filter(x => x.dueDay < k)) - sum(fixed.filter(x => !x.isDone && x.dueDay < k)), days: k - day, pay });
  const points = [...coming.map(x => point(x.dueDay, x)), point(dim + 1, null)];
  const tight = points.reduce((a, b) => b.avail < a.avail ? b : a);
  const left = tight.avail, wait = tight.pay;   // lo que queda de verdad, y el cobro que se espera
  const free = left + spent;                    // libre antes de tus gastos
  const share = (add, less) => Math.max(0, Math.min(...points.filter(p => p.days > less).map(p => Math.floor((p.avail + add) / (p.days - less)))));
  const perDay = daysLeft ? share(0, 0) : 0;

  // Límite de hoy: se fija con lo que había al empezar el día, así no se estira mientras gastas
  const spentToday = when === 'now' ? sum(spends.filter(x => x.date === today && !x.debt)) : 0;
  const limit = when === 'now' ? share(spentToday, 0) : 0;
  const tomorrow = when === 'now' && daysLeft > 1 ? share(0, 1) : 0;

  const perDate = Array(dim).fill(0);
  for (const s of spends) perDate[Number(s.date.slice(8)) - 1] += s.cents;
  let acc = 0;
  const series = perDate.map(c => free - (acc += c));
  const spentToDate = day ? free - series[day - 1] : 0;
  const pace = Math.round(free * day / dim) - spentToDate; // > 0: gastas más lento que un ritmo parejo

  return { ym, when, day, dim, carry, late, wait, until: wait ? wait.dueDay : dim, income, fixedTotal, spent, free, left, perDay, daysLeft, limit, spentToday, todayFree: limit - spentToday, tomorrow, pendingIncome, pendingFixed, series, pace, fixed, incomes, extra, spends };
}

export const SYMBOL = { PEN: 'S/', USD: '$', EUR: '€', MXN: 'MX$' };
// Texto del aviso diario. Se arma en el teléfono, con los datos del teléfono.
export function notice(state, now = new Date()) {
  const m = c => `${SYMBOL[state.currency]} ${Math.floor(c / 100).toLocaleString('en-US')}.${pad(c % 100)}`;
  const s = summary(state, ymOf(now), now);
  if (!s.income && !s.carry) return { title: 'Finan', body: 'Anota lo que te entra este mes para saber cuánto puedes gastar hoy.' };
  if (state.hide) return { title: 'Tu límite de hoy está listo', body: 'Ábrelo en Finan.' };
  const due = s.fixed.filter(x => !x.isDone && x.dueDay === s.day), late = s.fixed.filter(x => !x.isDone && x.dueDay < s.day);
  const bills = due.length ? ` Hoy vence ${due.map(x => `${x.name} (${m(x.cents)})`).join(', ')}.` : late.length ? ` Tienes ${late.length === 1 ? `vencido: ${late[0].name}` : `${late.length} pagos vencidos`}.` : '';
  if (s.left <= 0) return { title: 'Hoy no gastes', body: `${s.late.length ? `Si ya te llegó ${s.late[0].name}, márcalo en Finan.` : s.left < 0 ? `Te faltan ${m(-s.left)} hasta el ${s.until}.` : `No te queda plata libre hasta el ${s.until}.`}${bills}` };
  return { title: s.todayFree > 0 ? `Hoy puedes gastar ${m(s.todayFree)}` : 'Hoy ya no gastes', body: `Te quedan ${m(s.left)} hasta el ${s.until}.${bills}` };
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
    ...(raw.open == null ? {} : { open: Object.fromEntries(Object.entries(raw.open).map(([k, v]) => [ok(YM.test(k), k), cents(v)])) }), // con cuánto empezó cada mes, corregido a mano
    rec: raw.rec.map(r => ({
      id: ok(ID.test(r.id), r.id), kind: kind(r.kind, ['fijo', 'ingreso']), name: text(r.name), cat: text(r.cat),
      day: ok(Number.isInteger(r.day) && r.day >= 1 && r.day <= 31, r.day),
      start: ok(YM.test(r.start), r.start), end: r.end == null ? null : ok(YM.test(r.end), r.end),
      amounts: ok(Array.isArray(r.amounts), r.amounts).map(a => ({ from: ok(YM.test(a.from), a.from), cents: cents(a.cents) })),
      only: Object.fromEntries(Object.entries(r.only || {}).map(([k, v]) => [ok(YM.test(k), k), cents(v)])),
      done: Object.fromEntries(Object.entries(r.done || {}).filter(([, v]) => v).map(([k]) => [ok(YM.test(k), k), true])),
      ...(r.debt == null ? {} : { debt: cents(r.debt) }),
      ...(r.of == null ? {} : { of: ok(Number.isInteger(r.of) && r.of > 0 && r.of <= 600, r.of) }), // total de cuotas pactadas
    })),
    movs: raw.movs.map(m => ({
      id: ok(ID.test(m.id), m.id), kind: kind(m.kind, ['gasto', 'ingreso']), name: text(m.name), cat: text(m.cat),
      date: ok(DT.test(m.date), m.date), cents: cents(m.cents), at: Number(m.at) || 0,
      ...(m.debt == null ? {} : { debt: ok(ID.test(m.debt), m.debt) }),
      ...(m.covers == null ? {} : { covers: ok(YM.test(m.covers), m.covers) }),
    })),
  };
}
