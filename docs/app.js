import * as L from './logic.js';
import { reduced, SNAP, OUT, flash, reels, spin, typeInto, shake, from } from './motion.js';
import { startSky, ping } from './sky.js';
import { startPet, react, mood, hush, raise, petAt } from './pet.js';
import * as avisos from './avisos.js';
import * as mail from './correo.js';
import { mountField } from './field.js';

const KEY = 'queda';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- Catálogos ---------- */
const P = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  pin: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>',
  down: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  list: '<path d="M5 3.5l2.3 1.5L9.700 3.500 12 5l2.300-1.500L16.700 5 19 3.500V20.500L16.700 19 14.300 20.500 12 19 9.700 20.500 7.300 19 5 20.500zM9 10h6M9 14h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
  eyeoff: '<path d="M4 4l16 16M9.500 5.900A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.700M6 7.700A16 16 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-.9"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  back: '<path d="M9 5h11v14H9l-6-7zM12 9.500l5 5M17 9.500l-5 5"/>',
  food: '<path d="M7 3v7a2.500 2.500 0 0 0 2.500 0M4.500 3v5A2.500 2.500 0 0 0 7 10.500V21M9.500 3v5A2.500 2.500 0 0 1 7 10.500M17 21v-7h-3V8c0-3 1.500-5 3-5z"/>',
  cart: '<path d="M3 4h2.500l2 11h10l2-8H6.500"/><circle cx="9" cy="19" r="1.400"/><circle cx="16" cy="19" r="1.400"/>',
  bus: '<rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M8 17v3M16 17v3M8.500 14h.01M15.500 14h.01"/>',
  glass: '<path d="M5 4h14l-7 8zM12 12v8M8 20h8"/>', bag: '<path d="M5 8h14l1 12H4zM9 10V7a3 3 0 0 1 6 0v3"/>',
  heart: '<path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/>',
  dots: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/>', bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  wifi: '<path d="M3 9.500a13 13 0 0 1 18 0M6 13a8.500 8.500 0 0 1 12 0M9 16.400a4.200 4.200 0 0 1 6 0M12 19.500h.01"/>',
  play: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.500v5l4.500-2.500z"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>',
  book: '<path d="M12 6c-2-1.500-5-2-8-1.500v14c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500v-14C17 4 14 4.500 12 6zM12 6v14"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>', pig: '<path d="M12 3v18M16.500 7c-1-1.500-8-2.500-8 1.500 0 4 8 2.500 8 6.500s-7.500 3.500-9 1"/>',
  work: '<rect x="3" y="8" width="18" height="12" rx="3"/><path d="M9 8V5h6v3M3 13h18"/>', pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7.500l8 6 8-6"/>',
  shop: '<path d="M4 10l1.500-6h13L20 10a2.700 2.700 0 0 1-5.300 0 2.700 2.700 0 0 1-5.400 0A2.700 2.700 0 0 1 4 10zM5.500 13v7h13v-7"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const CATS = {
  gasto: [['comida', 'Comida', 'food'], ['mercado', 'Mercado', 'cart'], ['transporte', 'Transporte', 'bus'], ['salidas', 'Salidas', 'glass'], ['compras', 'Compras', 'bag'], ['salud', 'Salud', 'heart'], ['casa', 'Casa', 'home'], ['otros', 'Otros', 'dots'], ['abono', 'Abono a deuda', 'card']],
  fijo: [['vivienda', 'Alquiler', 'home'], ['servicios', 'Luz y agua', 'bolt'], ['internet', 'Internet y celular', 'wifi'], ['suscripciones', 'Suscripción', 'play'], ['deudas', 'Deuda', 'card'], ['educacion', 'Educación', 'book'], ['seguro', 'Seguro', 'shield'], ['ahorro', 'Ahorro', 'pig'], ['otros', 'Otro', 'dots']],
  ingreso: [['sueldo', 'Sueldo', 'work'], ['freelance', 'Freelance', 'pen'], ['negocio', 'Negocio', 'shop'], ['otros', 'Otro', 'dots']],
};
CATS.deuda = [['deudas', 'Deuda', 'card']];
const HIDDEN = ['abono', 'deudas']; // se asignan solas, no se eligen
const catOf = (kind, id) => CATS[kind].find(c => c[0] === id) || CATS[kind].at(-1);
const CUR = { PEN: ['S/', 'Soles'], USD: ['$', 'Dólares'], EUR: ['€', 'Euros'], MXN: ['MX$', 'Pesos mexicanos'] };

/* ---------- Estado ---------- */
let justDone = null, closing = null;
let state = load(), tab = 'inicio', now = new Date(), ym = L.ymOf(now), form = null, undoState = null, toastT;
function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return L.emptyState();
  try { return L.normalize(JSON.parse(raw)); }
  catch { localStorage.setItem(KEY + '-danado', raw); return L.emptyState(); } // nunca se pisa lo ilegible
}
function save() {
  try { const json = JSON.stringify(state); localStorage.setItem(KEY, json); avisos.mirror(json); return true; }
  catch { toast('No se pudo guardar. Revisa el espacio de tu iPhone.'); return false; }
}
const commit = () => { save(); render(); };
let undoMail = null;
const snap = () => { undoState = JSON.stringify(state); undoMail = mail.dump(); };

/* ---------- Formato ---------- */
const group = c => { const a = Math.abs(c); return [Math.floor(a / 100).toLocaleString('en-US'), L.pad(a % 100)]; };
const money = c => { if (state.hide) return '••••'; const [i, d] = group(c); return `${c < 0 ? '−' : ''}${CUR[state.currency][0]} ${i}.${d}`; };
const plain = c => { if (state.hide) return '••••'; const [i, d] = group(c); return `${c < 0 ? '−' : ''}${i}.${d}`; };
let shown = '';
const big = c => {
  const [i, d] = group(c), prev = shown; shown = i + d;
  const inner = state.hide ? '••••' : `${c < 0 ? '−' : ''}<span class="cur">${CUR[state.currency][0]}</span>${reels(i, prev.slice(0, -2))}<span class="dec">.${reels(d, prev.slice(-2))}</span>`;
  return `<div class="big" role="img" aria-label="${state.hide ? 'Monto oculto' : money(c)}"><span class="fit">${inner}</span></div>`;
};
// Ajusta el número al ancho disponible
const fit = root => root.querySelectorAll('.big').forEach(b => { const f = b.firstElementChild; if (!f) return; b.style.removeProperty('--kf'); const k = b.clientWidth / f.offsetWidth; if (k < 1) b.style.setProperty('--kf', (k * .99).toFixed(3)); });
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const mes = m => MES[Number(m.slice(5)) - 1];
const cap = s => s[0].toUpperCase() + s.slice(1);
const monthLabel = m => cap(mes(m)) + (m.slice(0, 4) === String(now.getFullYear()) ? '' : ' ' + m.slice(0, 4));
const dayLabel = d => {
  if (d === L.dateOf(now)) return 'Hoy';
  const y = new Date(now); y.setDate(y.getDate() - 1);
  if (d === L.dateOf(y)) return 'Ayer';
  const [a, b, c] = d.split('-').map(Number);
  return `${cap(new Date(a, b - 1, c).toLocaleDateString('es', { weekday: 'long' }))} ${c}`;
};

/* ---------- Piezas ---------- */
const topbar = () => `<div class="bar">
  <div class="month glass"><button data-act="month" data-n="-1" aria-label="Mes anterior">${ic('left')}</button><button class="lbl" data-act="today" aria-label="${monthLabel(ym)}, volver al mes actual">${monthLabel(ym)}</button><button data-act="month" data-n="1" aria-label="Mes siguiente">${ic('right')}</button></div>
  <div class="tools"><button class="round glass" data-act="hide" aria-label="${state.hide ? 'Mostrar' : 'Ocultar'} montos">${ic(state.hide ? 'eyeoff' : 'eye')}</button><button class="round glass" data-act="settings" aria-label="Ajustes">${ic('gear')}</button></div></div>`;

function recRow(r) {
  const c = catOf(r.kind, r.cat), inc = r.kind === 'ingreso';
  const late = !r.isDone && (ym < L.ymOf(now) || (ym === L.ymOf(now) && r.dueDay < now.getDate()));
  const sub = (r.debt != null ? 'Cuota · ' : '') + (r.isDone ? (inc ? 'Recibido' : 'Pagado') : late ? `${inc ? 'Se esperaba' : 'Venció'} el ${r.dueDay}` : `${inc ? 'Llega' : 'Vence'} el ${r.dueDay}`);
  return `<div class="row ${r.isDone ? 'done' : ''} ${justDone === r.id ? 'just' : ''}"><button class="main" data-act="editrec" data-id="${r.id}"><span class="ico">${ic(c[2])}</span><span class="t"><span>${esc(r.name)}</span><small class="${late && !inc ? 'late' : ''}">${sub}</small></span><span class="num">${money(r.cents)}</span></button>
  <button class="check" role="checkbox" aria-checked="${r.isDone}" aria-label="${esc(r.name)}: ${inc ? 'recibido' : 'pagado'}" data-act="done" data-id="${r.id}"><span>${ic('check')}</span></button></div>`;
}
function movRow(m, withDay) {
  const c = catOf(m.kind, m.cat), inc = m.kind === 'ingreso';
  const sub = [withDay && dayLabel(m.date), m.name !== c[1] && c[1]].filter(Boolean).join(' · ');
  return `<div class="row"><button class="main" data-act="editmov" data-id="${m.id}"><span class="ico">${ic(c[2])}</span><span class="t"><span>${esc(m.name)}</span>${sub ? `<small>${sub}</small>` : ''}</span><span class="num ${inc ? 'in' : ''}">${inc && !state.hide ? '+' : ''}${money(m.cents)}</span></button></div>`;
}

/* ---------- Pantallas ---------- */
function home(s) {
  const has = s.income || s.fixedTotal || s.spent || s.carry;
  if (!has) return guide(s) + inbox();
  const last = mes(ym);
  let line;
  if (s.when === 'past' && s.pendingIncome) line = `Falta marcar como recibido: ${money(s.pendingIncome)}.`;
  else if (s.when === 'now' && s.late.length) line = `Sin contar ${esc(s.late[0].name)}, que aún no marcas como recibido.`;
  else if (s.left < 0) line = s.when === 'past' ? 'Gastaste más de lo que entró.' : s.wait ? `Te falta para lo que vence antes del ${s.until}.` : 'Ya comprometiste más de lo que tienes.';
  else if (s.wait && s.when === 'now') line = `Hasta el ${s.until}, cuando llega ${esc(s.wait.name)}.`;
  else if (s.when === 'past') line = `Así cerraste ${last}.`;
  else if (s.when === 'now') line = s.daysLeft === 1 ? 'Hoy es el último día del mes.' : `Para ${s.daysLeft} días, hasta el ${s.dim}.`;
  else line = `Cálculo para ${last} con lo que ya tienes anotado.`;
  const pend = s.fixed.filter(x => !x.isDone);
  const due = s.when === 'now' && s.late.length ? `<section class="card"><header><h2>¿Ya te llegó?</h2></header>${s.late.map(recRow).join('')}</section>` : '';
  const pays = pend.length ? `<section class="card"><header><h2>Por pagar</h2><button class="link" data-act="tab" data-t="fijos">Ver fijos</button></header>${pend.slice(0, 4).map(recRow).join('')}</section>` : '';
  const recent = s.spends.length ? `<section class="card"><header><h2>Últimos gastos</h2><button class="link" data-act="tab" data-t="gastos">Ver todos</button></header>${s.spends.slice(0, 4).map(m => movRow(m, true)).join('')}</section>` : '';
  const tile = (t, sub, c, to, kind) => `<button class="tile g-${kind}" data-act="tab" data-t="${to}" aria-label="${t}: ${money(c)}. ${sub}"><span><i></i>${t}</span><b class="num" style="--n:${plain(c).length}">${plain(c)}</b><small>${sub}</small></button>`;
  const steps = !s.income || !s.fixedTotal ? guideCard(s) : '';
  return `${topbar()}
  <section class="slab"><i class="pet-slot" data-size="120"></i>
    <h1>${s.when === 'past' ? 'Te quedó' : 'Te queda de verdad'}</h1>${big(s.left)}<p>${line}</p>${s.when === 'now' && (s.income || s.carry) ? today(s) : ''}
    ${s.free > 0 ? field(s) : ''}</section>
  ${due}${inbox()}${steps}
  <section class="tiles">
    ${tile('Entra', s.pendingIncome ? `Falta ${plain(s.pendingIncome)}` : 'Recibido', s.income, 'ingresos', 'ingreso')}
    ${tile('Fijos', s.pendingFixed ? `Falta ${plain(s.pendingFixed)}` : s.fixed.length ? 'Pagados' : 'Ninguno', s.fixedTotal, 'fijos', 'fijo')}
    ${tile('Gastado', s.spends.length === 1 ? '1 gasto' : `${s.spends.length} gastos`, s.spent, 'gastos', 'gasto')}
  </section>${pays}${recent}`;
}
// Consumos que llegaron por correo y esperan tu toque
const mailDate = x => L.dateOf(new Date(x.at));
const mailMoney = x => x.cur === 'USD' && state.currency !== 'USD' && !state.hide ? `$ ${group(x.cents).join('.')}` : money(x.cents);
const dayName = d => d === L.dateOf(now) ? 'hoy' : d === L.dateOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)) ? 'ayer' : `${Number(d.slice(8))} de ${mes(d.slice(0, 7))}`;
const inboxList = () => {
  const movs = state.movs.map(m => ({ ...m, when: new Date(`${m.date}T12:00`).getTime() })), mine = mail.mailMovs();
  return mail.pending().map(x => { const m = mailDate(x).slice(0, 7); return { ...x, tip: mail.advise(x, [...L.recurring(state, m, 'fijo'), ...L.recurring(state, m, 'ingreso')], movs, state.currency, mine) }; });
};
function inbox() {
  const list = inboxList(), odd = mail.unread(); if (!list.length && !odd.length) return '';
  const row = x => `<div class="row mailrow"><button class="main" data-act="mail" data-id="${esc(x.id)}"><span class="t"><span>${esc(x.name)}</span><small>${esc([x.bank, dayName(mailDate(x)), x.tip.why].filter(Boolean).join(' · '))}</small></span><span class="num ${x.kind === 'ingreso' ? 'in' : ''}">${x.kind === 'ingreso' && !state.hide ? '+' : ''}${mailMoney(x)}</span></button><button class="ok ${x.tip.do}" data-act="mailok" data-id="${esc(x.id)}" aria-label="${esc(tipLabel(x))}">${ic(x.tip.do === 'skip' ? 'x' : 'check')}</button></div>`;
  const odds = odd.map(x => `<div class="row mailrow"><div class="main"><span class="t"><span>${esc(x.subject)}</span><small>${esc(x.bank)} · ${dayName(mailDate(x))} · No pude leerlo, anótalo a mano</small></span></div><button class="ok skip" data-act="mailno" data-id="${esc(x.id)}" aria-label="Quitar">${ic('x')}</button></div>`).join('');
  return `<section class="card inbox"><header><h2>Por confirmar</h2><span class="count">${list.length + odd.length}</span></header>${list.slice(0, 6).map(row).join('')}${list.length > 6 ? `<p class="note">Y ${list.length - 6} más. Aparecen al resolver estos.</p>` : ''}${odds}</section>`;
}
const tipLabel = x => ({ skip: 'No contar', form: 'Poner el monto', rec: x.kind === 'gasto' ? 'Marcar como pagado' : 'Marcar como recibido', add: x.kind === 'gasto' ? 'Anotar gasto' : 'Anotar ingreso' })[x.tip.do];
function addMail(x) { const id = `c${x.id}`; state.movs.push({ id, kind: x.kind, name: x.name, cat: x.kind === 'gasto' ? mail.guess(x.name) : 'otros', date: mailDate(x), cents: x.cents, at: Date.now() }); return id; }
function acceptMail(id, how) {
  const x = inboxList().find(i => i.id === id); if (!x) return; how ||= x.tip.do;
  if (how === 'form') return mailForm(x);
  snap(); let msg = 'No se cuenta';
  if (how === 'skip') mail.settle(id, 'no');
  else if (how === 'rec') {
    const r = state.rec.find(i => i.id === x.tip.rec), m = mailDate(x).slice(0, 7); r.done[m] = true;
    if (r.debt == null && L.amountFor(r, m) !== x.cents) L.setAmount(r, m, x.cents, true); // este mes vino con otro monto
    mail.settle(id, 'ok'); msg = x.kind === 'gasto' ? 'Pagado' : 'Recibido';
  } else { mail.settle(id, 'ok', addMail(x)); msg = 'Anotado'; }
  closeSheet(); commit(); if (how !== 'skip') pulse(x.kind); react(how === 'skip' ? 'cambia' : x.kind === 'ingreso' ? 'entra' : how === 'rec' ? 'pagado' : 'gasto');
  const s = L.summary(state, L.ymOf(now), now); toast(how === 'add' && x.kind === 'gasto' && s.income && mailDate(x) === L.dateOf(now) ? `Anotado. ${s.todayFree >= 0 ? `Hoy te quedan ${money(s.todayFree)}` : `Hoy te pasaste por ${money(-s.todayFree)}`}` : msg, true);
}
// Pagar una deuda: por defecto cubre la próxima cuota y se descuenta el día del pago
function payDebt(id, x) {
  const r = state.rec.find(i => i.id === id), i = L.debtInfo(state, r, L.ymOf(now)), own = !x || x.cur === state.currency;
  openForm('gasto');
  Object.assign(form, { debt: r.id, cat: 'abono', name: `Pago de ${r.name}`.slice(0, 60), date: x ? mailDate(x) : L.dateOf(now), amt: x ? own ? centsToStr(x.cents) : '' : centsToStr(Math.min(i.quota, i.left)), fresh: own, cover: true, covers: i.next, mail: x?.id });
  drawForm();
}
function mailForm(x) {
  openForm(x.kind); const own = x.cur === state.currency;
  Object.assign(form, { mail: x.id, name: x.name, date: mailDate(x), amt: own ? centsToStr(x.cents) : '', fresh: own, repeat: false, cat: x.kind === 'gasto' ? mail.guess(x.name) : 'otros' }); drawForm();
}
function mailSheet(id) {
  const x = inboxList().find(i => i.id === id); if (!x) return; endClose(); form = null; sheet.dataset.kind = x.kind;
  const alt = x.tip.do === 'skip' || x.tip.do === 'rec' ? `<button class="btn alt" data-act="mailok" data-id="${esc(id)}" data-how="${x.cur === state.currency ? 'add' : 'form'}">${x.kind === 'gasto' ? 'Sí es un gasto' : 'Sí es un ingreso'}${x.tip.do === 'rec' ? ' aparte' : ''}</button>` : '';
  sheet.innerHTML = `<div class="sheet stop" aria-label="Confirmar"><i class="grab"></i><h2>${esc(x.name)}</h2><p>${x.kind === 'gasto' ? 'Salieron' : 'Entraron'} <b>${mailMoney(x)}</b> · ${esc(x.bank)} · ${dayName(mailDate(x))}</p>${x.tip.why ? `<p class="hint">${esc(x.tip.why)}${x.self ? ': parece plata que solo moviste' : ''}</p>` : ''}
    <button class="btn" data-act="mailok" data-id="${esc(id)}">${tipLabel(x)}</button>${alt}${x.kind === 'gasto' && !x.self ? L.debts(state).filter(r => r.id !== x.tip.rec && L.debtInfo(state, r, L.ymOf(now)).left).slice(0, 3).map(r => `<button class="btn alt" data-act="mailpay" data-id="${esc(id)}" data-debt="${esc(r.id)}">Es un pago de ${esc(r.name)}</button>`).join('') : ''}${x.tip.do === 'form' ? '' : `<button class="btn alt" data-act="mailok" data-id="${esc(id)}" data-how="form">Cambiar datos y anotar</button>`}${x.tip.do === 'skip' ? '' : `<button class="hold" data-act="mailok" data-id="${esc(id)}" data-how="skip"><span>No contar</span></button>`}</div>`;
  showSheet();
}
let mailErr = '';
const MAILWHY = { enlace: 'Ese enlace no es del programa. Debe empezar con https://script.google.com/macros/s/ y terminar en /exec.', red: 'No pude conectar con Google. Revisa tu internet.', permiso: 'Google no dejó entrar. Revisa que el acceso sea "Cualquier usuario" y que diste el permiso.', ocupado: 'Ese programa ya está conectado a otro teléfono. Ejecuta "desconectar" en Google y prueba otra vez.', clave: 'Google ya no reconoce este teléfono. Desconecta y vuelve a conectar.', interno: 'El programa de Google falló. Ejecuta "probar" en Google para dar el permiso.' };
async function syncMail(force) {
  if (!mail.box()) return 0;
  try { const n = await mail.sync(force); mailErr = ''; if (n) { render(); if (!sheet.open) { react('cambia'); toast(n === 1 ? 'Llegó 1 movimiento por confirmar' : `Llegaron ${n} movimientos por confirmar`); } } return n; }
  catch (e) { mailErr = MAILWHY[e.message] || 'No pude leer los correos.'; return -1; }
}
function mailCard() {
  const b = mail.box(), min = b && Math.round((Date.now() - b.last) / 6e4);
  return `<section class="card" style="padding-block:4px">${b ? `<button class="opt" data-act="mailsync"><span>Correos del banco<small>${b.last ? `Revisado ${min < 1 ? 'ahora' : min < 60 ? `hace ${min} min` : `el ${dayName(L.dateOf(new Date(b.last)))}`}` : 'Conectado'} · Toca para revisar</small></span>${ic('mail')}</button>${mailErr ? `<p class="note bad">${esc(mailErr)}</p>` : ''}<button class="opt" data-act="mailoff"><span>Desconectar correo</span>${ic('x')}</button>` : `<button class="opt" data-act="mailset"><span>Traer gastos del correo<small>BCP, BBVA, Yape y Lemon</small></span>${ic('mail')}</button>`}</section>`;
}
function mailSetup(err = '', val = '') {
  endClose(); form = null; sheet.dataset.kind = '';
  sheet.innerHTML = `<div class="sheet"><i class="grab"></i><div class="bar"><h2>Conectar correo</h2><button class="round glass" data-act="close" aria-label="Cerrar">${ic('x')}</button></div>
  <p class="note">Pega el enlace del programa que instalaste en tu Google. Tus correos van directo de Google a este teléfono.</p>
  <div class="fields one"><label><span>Enlace</span><input id="murl" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/…/exec" value="${esc(val)}"></label></div>
  ${err ? `<p class="note bad" role="status">${esc(err)}</p>` : ''}<button class="btn" id="mgo" data-act="mailgo">Conectar</button></div>`;
  showSheet();
}
async function mailGo() {
  const v = $('#murl').value, b = $('#mgo'); b.disabled = true; b.textContent = 'Conectando…';
  try { await mail.connect(v); } catch (e) { if (sheet.open) mailSetup(MAILWHY[e.message] || 'No se pudo conectar.', v); return; }
  closeSheet(); react('pagado'); const n = await syncMail(true); if (!n) toast('Correo conectado. Aún no hay consumos de hoy'); else toast(n < 0 ? mailErr : `Correo conectado. ${n} por confirmar`);
}
// Cuánto queda del límite de hoy
function today(s) {
  const f = s.todayFree, t = s.limit <= 0 ? 'Hoy no puedes gastar' : f < 0 ? 'Hoy te pasaste por' : s.spentToday ? 'Hoy te quedan' : 'Hoy puedes gastar';
  const pct = s.limit > 0 ? Math.max(0, Math.min(1, f / s.limit)) * 100 : 0;
  return `<div class="today ${f < 0 || s.limit <= 0 ? 'over' : ''}"><div><span>${t}</span><b class="num">${money(Math.abs(s.limit <= 0 ? 0 : f))}</b></div><div class="meter"><i style="width:${pct}%"></i></div></div>`;
}
function guideCard(s) {
  const st = [[s.income, 'Lo que te entra', 'Tu sueldo u otros ingresos', 'ingreso'], [s.fixedTotal, 'Tus gastos fijos', 'Alquiler, luz, internet, cuotas', 'fijo'], [s.spent, 'Tu primer gasto', 'Lo del día a día', 'gasto']];
  const next = st.findIndex(x => !x[0]);
  return `<section class="card" style="padding-block:4px">${st.map((x, i) => `<button class="step ${x[0] ? 'ok' : i === next ? 'next' : ''}" data-act="add" data-k="${x[3]}"><span class="n">${x[0] ? ic('check') : i + 1}</span><span class="t">${x[1]}<small>${x[2]}</small></span>${ic('plus')}</button>`).join('')}</section>`;
}
const guide = s => `${topbar()}<section class="slab"><i class="pet-slot" data-size="132"></i><h1>Te queda de verdad</h1>${big(0)}</section>${guideCard(s)}<p class="note" style="text-align:center">Tus datos se guardan solo en este dispositivo.</p>`;

function field(s) {
  const x = d => ((d - .5) / s.dim * 100).toFixed(2);
  const marks = [1, 10, 20, s.dim].filter(d => s.when !== 'now' || Math.abs(d - s.day) > 3);
  return `<div class="field"><div class="read" id="read">${fieldText(s)}</div><canvas id="dots" role="img" aria-label="Plata libre día por día en ${mes(ym)}"></canvas>
  <div class="axis">${marks.map(d => `<span style="left:${x(d)}%">${d}</span>`).join('')}${s.when === 'now' ? `<span class="now" style="left:${x(s.day)}%">Hoy</span>` : ''}</div></div>`;
}
function fieldText(s) {
  if (s.when === 'future') return `<span>Libre después de fijos</span><b class="num">${money(s.free)}</b>`;
  if (s.when === 'past' || (s.spent && s.daysLeft === 1)) return `<span>Gastaste del dinero libre</span><b class="num">${Math.round(s.spent / s.free * 100)}%</b>`;
  if (!s.spent) return `<span>Aún no anotas gastos este mes</span>`;
  return s.pace >= 0 ? `<span>Vas holgado frente a tu ritmo</span><b class="num">+${money(s.pace)}</b>` : `<span>Vas más rápido que tu ritmo</span><b class="num">${money(s.pace)}</b>`;
}

const head = (thin, bold, body = '') => `<section class="head"><div><h1 class="title">${thin}<b>${bold}</b></h1>${body}</div><i class="pet-slot" data-size="74"></i></section>`;
function recScreen(s, kind) {
  const inc = kind === 'ingreso', list = inc ? s.incomes : s.fixed, extra = inc ? s.extra : [];
  const total = inc ? s.income : s.fixedTotal, pend = inc ? s.pendingIncome : s.pendingFixed;
  const any = list.length || extra.length;
  const from = inc && s.when !== 'future' && (any || s.carry) ? `<section class="card"><div class="row"><button class="main" data-act="saldo"><span class="ico">${ic('work')}</span><span class="t"><span>Empezaste ${mes(ym)} con</span><small>${state.open?.[ym] != null ? 'Lo pusiste tú' : `Sobró de ${mes(L.addMonths(ym, -1))}`} · Corregir</small></span><span class="num">${money(s.carry)}</span></button></div></section>` : '';
  const top = any ? `${big(total)}<p>${pend ? `${inc ? 'Falta recibir' : 'Falta pagar'} ${money(pend)}` : inc ? 'Ya recibiste todo' : 'Ya pagaste todo'}</p>` : '';
  const body = any ? `
    <div class="meter wide"><i style="width:${total ? (total - pend) / total * 100 : 0}%"></i></div>
    ${from}
    ${list.length ? `<section class="card"><header><h2>Cada mes</h2></header>${list.map(recRow).join('')}</section>` : ''}
    ${extra.length ? `<section class="card"><header><h2>Solo este mes</h2></header>${extra.map(m => movRow(m, true)).join('')}</section>` : ''}
    <button class="btn alt" data-act="add" data-k="${kind}">${inc ? 'Agregar ingreso' : 'Agregar gasto fijo'}</button>`
    : `<section class="card empty"><p>${inc ? 'Anota tu sueldo una vez y se repetirá cada mes.' : 'Anota lo que pagas todos los meses. Se descuenta solo, aunque aún no lo pagues.'}</p><button class="btn fit" data-act="add" data-k="${kind}">${inc ? 'Agregar ingreso' : 'Agregar gasto fijo'}</button></section>`;
  return `${topbar()}${inc ? head('', 'Ingresos', top) : head('Gastos ', 'fijos', top)}${body}`;
}

function spendScreen(s) {
  if (!s.spends.length) return `${topbar()}${head('', 'Gastos')}<section class="card empty"><p>No hay gastos anotados en ${mes(ym)}. Anótalos cuando pagues: toma tres toques.</p><button class="btn fit" data-act="add" data-k="gasto">Anotar gasto</button></section>`;
  const cats = L.byCategory(s.spends);
  const by = {}; for (const m of s.spends) (by[m.date] ||= []).push(m);
  return `${topbar()}${head('', 'Gastos', `${big(s.spent)}<p>${s.free > 0 ? `${Math.round(s.spent / s.free * 100)}% de tu dinero libre` : 'Este mes no tienes dinero libre después de fijos'}</p>`)}
  <section class="card"><header><h2>En qué se va</h2></header>${cats.map(c => `<div class="cat"><div><span>${catOf('gasto', c.cat)[1]}</span><span class="num">${money(c.cents)}</span></div><div class="meter"><i style="width:${c.cents / cats[0].cents * 100}%"></i></div></div>`).join('')}</section>
  <section class="card">${Object.entries(by).map(([d, l]) => `<div class="dayh"><span>${dayLabel(d)}</span><span class="num">${money(L.sum(l))}</span></div>${l.map(m => movRow(m)).join('')}`).join('')}</section>`;
}

const monthYear = m => `${mes(m)} de ${m.slice(0, 4)}`;
function debtScreen() {
  const list = L.debts(state).map(r => ({ r, i: L.debtInfo(state, r, L.ymOf(now)) })).sort((a, b) => !a.i.left - !b.i.left || a.i.left - b.i.left);
  if (!list.length) return `${topbar()}${head('', 'Deudas')}<section class="card empty"><p>Anota cuánto debes y cuánto pagas al mes. La cuota se descuenta sola de lo que te queda, y verás en qué mes terminas.</p><button class="btn fit" data-act="add" data-k="deuda">Agregar deuda</button></section>`;
  const open = list.filter(x => x.i.left), owe = L.sum(open, x => x.i.left), last = open.some(x => !x.i.end) ? null : open.map(x => x.i.end).sort().at(-1);
  const nth = (r, i) => r.of && i.months && i.months <= r.of ? r.of - i.months + 1 : 0;
  const card = ({ r, i }) => `<section class="card debt"><button class="main" data-act="editrec" data-id="${r.id}"><span class="t"><span>${esc(r.name)}</span><small>${i.left ? (d => nth(r, i) ? `${nth(r, i) - 1} de ${r.of} pagadas · Sigue la ${nth(r, i)}: ${money(Math.min(i.quota, i.left))} el ${d}` : `Cuota de ${money(Math.min(i.quota, i.left))} · próxima el ${d}`)(`${Math.min(r.day, L.daysIn(i.next))} de ${mes(i.next)}`) : 'Terminaste de pagarla'}</small></span><span class="num">${money(i.left)}</span></button>
    <div class="meter"><i style="width:${!i.left ? 100 : nth(r, i) ? (nth(r, i) - 1) / r.of * 100 : i.total ? i.paid / i.total * 100 : 100}%"></i></div>
    <div class="foot"><span>${nth(r, i) ? i.months === 1 ? 'Te falta 1 cuota' : `Te faltan ${i.months} cuotas` : `Pagado ${money(i.paid)} de ${money(i.total)}`}${i.end ? `<br>Terminas en ${monthYear(i.end)}` : ''}</span>${i.left ? `<button class="mini" data-act="abono" data-id="${r.id}">Pagar</button>` : ic('check')}</div></section>`;
  return `${topbar()}${head('', 'Deudas', `${big(owe)}<p>${owe ? last ? `Terminas en ${monthYear(last)}` : 'Es lo que debes en total' : 'No debes nada'}</p>`)}${list.map(card).join('')}<button class="btn alt" data-act="add" data-k="deuda">Agregar deuda</button>`;
}

let cur;
const TABS = [['inicio', 'home', 'Inicio'], ['fijos', 'pin', 'Fijos'], null, ['gastos', 'list', 'Gastos'], ['deudas', 'card', 'Deudas']];
const tabX = id => id === 'ingresos' ? .5 : TABS.findIndex(t => t && t[0] === id);
function drawNav() {
  $('#nav').innerHTML = '<i class="pill"></i>' + TABS.map(t => t ? `<button class="tab" data-act="tab" data-t="${t[0]}">${ic(t[1])}${t[2]}</button>` : `<button class="plus" data-act="add" aria-label="Anotar">${ic('plus')}</button>`).join('');
}
function syncNav() {
  const on = $(`#nav [data-t=${tab === 'ingresos' ? 'inicio' : tab}]`); // Ingresos cuelga de Inicio
  document.querySelectorAll('#nav .tab').forEach(b => b === on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('#nav .pill').style.cssText = `width:${on.offsetWidth}px;transform:translateX(${on.offsetLeft}px)`;
}
// dir: null = actualizar en el sitio; -1, 0, 1 = entrar desde ese lado
function render(dir = null) {
  now = new Date();
  cur = L.summary(state, ym, now);
  const el = $('#screen');
  el.className = dir == null ? '' : 'enter'; el.style.setProperty('--dir', dir || 0);
  el.innerHTML = tab === 'inicio' ? home(cur) : tab === 'fijos' ? recScreen(cur, 'fijo') : tab === 'ingresos' ? recScreen(cur, 'ingreso') : tab === 'deudas' ? debtScreen() : spendScreen(cur);
  document.body.dataset.tab = tab; justDone = null;
  mood(!cur.income && !cur.fixedTotal && !cur.spent ? 'nuevo' : cur.left < 0 ? 'mal' : cur.when === 'now' && cur.income && (cur.todayFree < 0 || (cur.daysLeft > 1 && cur.pace < 0)) ? 'justo' : 'bien'); hush(state.hide);
  syncNav(); fit(el); spin(el);
  if ($('#dots')) mountField($('#dots'), cur, {
    enter: dir != null,
    onPick: d => { $('#read').innerHTML = `<span>El ${d} de ${mes(ym)} te quedaba</span><b class="num">${money(cur.series[d - 1])}</b>`; },
    onDrop: () => { if ($('#read')) $('#read').innerHTML = fieldText(cur); },
  });
}

/* ---------- Hoja para anotar ---------- */
const sheet = $('#sheet');
function openForm(kind, item) {
  endClose();
  const isRec = item && 'amounts' in item, info = item?.debt != null && isRec ? L.debtInfo(state, item, L.ymOf(now)) : null, today = L.dateOf(now);
  form = {
    kind, id: item?.id || null, wasRec: !!isRec, repeat: item ? isRec : true,
    amt: item ? centsToStr(info ? info.left : isRec ? L.amountFor(item, ym) : item.cents) : '', fresh: !!item,
    cat: item?.cat || CATS[kind][0][0], name: item && item.name !== catOf(kind, item.cat)[1] ? item.name : '',
    day: isRec ? item.day : ym === L.ymOf(now) ? now.getDate() : 1,
    date: item?.date || (ym === L.ymOf(now) ? today : `${ym}-01`), only: isRec && !info ? item.only[ym] != null : false,
    plan: !item, next: 0, of: 0, quota: info ? centsToStr(info.quota) : '', debt: isRec ? null : item?.debt || null, covers: item?.covers || null, cover: !!item?.covers,
  };
  seg0 = SEG.findIndex(x => x[0] === kind); drawForm(); showSheet();
}
const centsToStr = c => c % 100 ? (c / 100).toFixed(2) : String(c / 100);
const SEG = [['gasto', 'Gasto'], ['fijo', 'Fijo'], ['ingreso', 'Ingreso'], ['deuda', 'Deuda']];
let seg0 = 0;
const amountHtml = () => {
  const [i, d] = form.amt.split('.'), zero = !L.toCents(form.amt), n = i || '0';
  let k = 0; // cada cifra conserva su identidad para poder moverse
  const whole = [...Number(n).toLocaleString('en-US')].map(ch => /\d/.test(ch) ? `<span data-k="${zero && !form.amt ? 'z' : 'i' + k++}">${ch}</span>` : `<span data-k="c${n.length - k}">${ch}</span>`).join('');
  const dec = d != null ? `<span data-k="p">.</span>${[...d].map((x, j) => `<span data-k="d${j}">${x}</span>`).join('')}` : '';
  return `<div class="big ${zero ? 'zero' : ''}"><span class="fit"><span class="cur" data-k="$">${CUR[state.currency][0]}</span>${whole}${dec}</span></div>`;
};
function showSheet() { if (!sheet.open) { sheet.showModal(); raise(); } fit(sheet); }
function endClose() { if (!closing) return; const a = closing; closing = null; a.cancel(); sheet.close(); }
function closeSheet(y = 0) {
  if (!sheet.open || closing) return;
  if (reduced) return sheet.close();
  sheet.classList.add('bye');
  closing = sheet.animate([{ transform: `translateY(${y}px)` }, { transform: 'translateY(105%)' }], { duration: 260, easing: 'cubic-bezier(.5, 0, .9, .5)', fill: 'forwards' });
  closing.onfinish = endClose;
}
sheet.addEventListener('close', () => { sheet.classList.remove('bye'); sheet.style.transform = ''; });
sheet.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
// Arrastrar hacia abajo para cerrar
let drag = null;
sheet.addEventListener('pointerdown', e => { if (e.target.closest('.grab, .amount') && sheet.scrollTop <= 0) drag = { y: e.clientY, t: e.timeStamp, d: 0, id: e.pointerId }; });
sheet.addEventListener('pointermove', e => {
  if (!drag) return; drag.d = Math.max(0, e.clientY - drag.y);
  if (drag.d > 4) { sheet.setPointerCapture(drag.id); sheet.style.transform = `translateY(${drag.d}px)`; }
});
const dragEnd = e => {
  if (!drag) return; const { d, t } = drag; drag = null; if (d <= 4) return;
  if (d > 130 || d / Math.max(1, e.timeStamp - t) > .6) return closeSheet(d);
  sheet.style.transform = ''; if (!reduced) sheet.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 380, easing: SNAP });
};
sheet.addEventListener('pointerup', dragEnd); sheet.addEventListener('pointercancel', dragEnd);
// Deuda en cuotas: el monto grande es la cuota y el total sale de las que faltan
const leftOver = f => f.next >= 1 && f.of >= f.next && f.of <= 600 ? f.of - f.next + 1 : 0;
const debtOf = f => f.plan ? { quota: L.toCents(f.amt), total: L.toCents(f.amt) * leftOver(f) } : { quota: L.toCents(f.quota), total: L.toCents(f.amt) };
const ready = () => form.kind === 'saldo' ? form.amt !== '' : L.toCents(form.amt) > 0 && (form.kind !== 'deuda' || (debtOf(form).quota > 0 && debtOf(form).total > 0));
// Aviso en vivo: qué pasa con tu plata si anotas esto
let over = false;
function hint() {
  const el = $('#hint'); if (!el) return;
  const g = ready() ? check() : null, was = over; let t = form.kind === 'saldo' ? 'La plata que tenías el día 1, antes de gastar' : '';
  over = !!g?.over;
  if (g && !g.free) t = g.over ? (g.day ? `Te pasas de hoy por ${money(g.by)}` : `No alcanza: te faltarían ${money(g.by)}`) : g.day ? `Hoy te quedarían ${money(g.after.todayFree)}` : `Te quedarían ${money(g.after.left)} en ${mes(g.m)}`;
  else if (form.kind === 'deuda' && form.plan) t = 'Pon cuánto pagas en cada cuota';
  else if (form.kind === 'deuda') t = 'Pon el total que te falta pagar, con intereses';
  else if (form.kind === 'gasto' && !form.debt && cur.when === 'now' && cur.income) t = cur.todayFree > 0 ? `Hoy puedes gastar ${money(cur.todayFree)}` : 'Ya usaste todo lo de hoy';
  if (form.kind === 'deuda' && form.plan && ready() && !over) { const n = leftOver(form); t = `${n === 1 ? 'Te falta 1 cuota' : `Te faltan ${n} cuotas`}: ${money(debtOf(form).total)} en total`; }
  el.textContent = t; el.classList.toggle('bad', over);
  if (over && !was) react('alto');
}
function drawForm() {
  const f = form, inc = f.kind === 'ingreso', owe = f.kind === 'deuda', rec = owe || f.kind === 'fijo' || (inc && f.repeat);
  const si = SEG.findIndex(x => x[0] === f.kind);
  const target = f.debt && state.rec.find(x => x.id === f.debt);
  if (f.kind === 'saldo') return drawSaldo();
  const head = f.debt ? `<h2>Pago${target ? ` de ${esc(target.name)}` : ''}</h2>` : f.id ? `<h2>${owe ? 'Editar deuda' : f.kind === 'fijo' ? 'Editar gasto fijo' : inc ? 'Editar ingreso' : 'Editar gasto'}</h2>`
    : `<div class="seg"><i style="transform:translateX(${si * 100}%)"></i>${SEG.map(([k, l]) => `<button data-act="kind" data-k="${k}" aria-pressed="${f.kind === k}">${l}</button>`).join('')}</div>`;
  const sl = sheet.querySelector('.chips')?.scrollLeft || 0;
  sheet.dataset.kind = f.kind;
  sheet.innerHTML = `<div class="sheet" aria-label="Anotar"><i class="grab"></i>
    <div class="bar">${head}<button class="round glass" data-act="close" aria-label="Cerrar">${ic('x')}</button></div>
    <div class="amount" id="amt" aria-live="polite">${amountHtml()}</div>
    <p class="hint" id="hint"></p>
    ${owe || f.debt ? '' : `<div class="chips">${CATS[f.kind].filter(([id]) => !HIDDEN.includes(id) || f.cat === id).map(([id, l, i]) => `<button class="chip" data-act="cat" data-c="${id}" aria-pressed="${f.cat === id}">${ic(i)}${l}</button>`).join('')}</div>`}
    <div class="fields ${owe ? f.plan ? 'plan' : 'three' : ''}"><label><span>Nombre</span><input id="fname" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="${owe ? 'Tarjeta, préstamo…' : esc(catOf(f.kind, f.cat)[1])}" value="${esc(f.name)}"></label>
      ${owe && f.plan ? `<label><span>Próxima cuota</span><input id="fnext" type="number" inputmode="numeric" min="1" max="600" placeholder="10" value="${f.next || ''}"></label><label><span>De un total de</span><input id="fof" type="number" inputmode="numeric" min="1" max="600" placeholder="12" value="${f.of || ''}"></label>` : owe ? `<label><span>Cuota al mes</span><input id="fquota" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${esc(f.quota)}"></label>` : ''}${rec ? `<label><span>${inc ? 'Llega el día' : 'Vence el día'}</span><input id="fday" type="number" inputmode="numeric" min="1" max="31" value="${f.day}"></label>` : `<label><span>Fecha</span><input id="fdate" type="date" value="${f.date}"></label>`}</div>
    ${inc && !f.id ? `<button class="tog" role="switch" aria-checked="${f.repeat}" data-act="repeat">Se repite cada mes<i></i></button>` : ''}
    ${f.debt && f.covers ? `<button class="tog" role="switch" aria-checked="${f.cover}" data-act="cover"><span>Es la cuota de ${mes(f.covers)}<small>Apágalo si es un pago extra</small></span><i></i></button>` : ''}
    ${owe && !f.id ? `<button class="tog" role="switch" aria-checked="${f.plan}" data-act="plan">Es en cuotas<i></i></button>` : ''}
    ${f.id && f.wasRec && !owe ? `<button class="tog" role="switch" aria-checked="${f.only}" data-act="only">Cambiar el monto solo en ${mes(ym)}<i></i></button>` : ''}
    ${padHtml()}
    <div class="${f.id ? 'two' : ''}">${f.id ? `<button class="del" data-act="remove" aria-label="Eliminar">${ic('trash')}</button>` : ''}<button class="btn" id="save" data-act="save" ${ready() ? '' : 'disabled'}>${f.id ? 'Guardar cambios' : 'Guardar'}</button></div></div>`;
  if (sheet.querySelector('.chips')) sheet.querySelector('.chips').scrollLeft = sl; fit(sheet); over = false; hint();
  for (const x of ['#fquota', '#fnext', '#fof']) if ($(x)) $(x).oninput = () => { readForm(); $('#save').disabled = !ready(); hint(); };
  if ($('#fdate')) $('#fdate').onchange = () => { readForm(); hint(); };
  from(sheet.querySelector('.seg > i'), 'transform', `translateX(${seg0 * 100}%)`, `translateX(${si * 100}%)`); seg0 = si;
}
const padHtml = () => `<div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '.', 0].map(k => `<button data-act="key" data-v="${k}" ${k === '.' ? 'aria-label="Punto decimal"' : ''}>${k}</button>`).join('')}<button data-act="key" data-v="del" aria-label="Borrar">${ic('back')}</button></div>`;
// Con cuánta plata empezó el mes: manda sobre el cálculo
function drawSaldo() {
  sheet.dataset.kind = 'ingreso';
  sheet.innerHTML = `<div class="sheet" aria-label="Plata al empezar el mes"><i class="grab"></i>
    <div class="bar"><h2>Empezaste ${mes(ym)} con</h2><button class="round glass" data-act="close" aria-label="Cerrar">${ic('x')}</button></div>
    <div class="amount" id="amt" aria-live="polite">${amountHtml()}</div><p class="hint" id="hint"></p>${padHtml()}
    <button class="btn" id="save" data-act="save" ${ready() ? '' : 'disabled'}>Guardar</button>${state.open?.[ym] != null ? '<button class="btn alt" data-act="saldoauto">Volver al cálculo de Finan</button>' : ''}</div>`;
  fit(sheet); over = false; hint();
}
function key(v) {
  let a = form.fresh && v !== 'del' ? '' : form.amt; const before = form.amt; form.fresh = false;
  if (v === 'del') a = a.slice(0, -1);
  else if (v === '.') { if (!a.includes('.')) a = (a || '0') + '.'; }
  else { const [i, d] = a.split('.'); if (d != null ? d.length < 2 : i.length < 8) a = a === '0' ? v : a + v; }
  if (a === before && v !== 'del') { react('tope'); return shake($('#amt')); }
  form.amt = a; typeInto($('#amt'), amountHtml(), v === 'del' ? -1 : 1); fit(sheet); react(v === 'del' ? 'borrar' : 'tecla'); hint();
  $('#save').disabled = !ready();
}
function readForm() {
  if ($('#fname')) form.name = $('#fname').value.trim();
  if ($('#fquota')) { const v = $('#fquota').value.replace(',', '.').replace(/[^\d.]/g, ''); form.quota = /^\d{0,8}(\.\d*)?$/.test(v) ? v : ''; }
  if ($('#fnext')) { form.next = parseInt($('#fnext').value, 10) || 0; form.of = parseInt($('#fof').value, 10) || 0; }
  if ($('#fday')) form.day = Math.min(31, Math.max(1, parseInt($('#fday').value, 10) || 1));
  if ($('#fdate')?.value) form.date = $('#fdate').value;
}
// Aplica el formulario sobre un estado (el real o uno de prueba) y devuelve el mes afectado
function applyForm(st) {
  const f = form, cents = L.toCents(f.amt), owe = f.kind === 'deuda';
  const name = f.name || catOf(f.kind, f.cat)[1], id = crypto.randomUUID?.() || 'i' + Date.now() + Math.random().toString(36).slice(2);
  if (owe) {
    const { quota, total } = debtOf(f), here = L.ymOf(now);
    if (f.id) {
      const r = st.rec.find(x => x.id === f.id), paid = L.debtInfo(st, r, here).paid, m = r.start > here ? r.start : here;
      Object.assign(r, { name, day: f.day, debt: total + paid });
      if (quota !== L.amountFor(r, m)) L.setAmount(r, m, quota, false);
      return m;
    }
    // si el día de este mes ya pasó, la primera cuota es el mes siguiente
    const start = ym === here && f.day < now.getDate() ? L.addMonths(ym, 1) : ym;
    st.rec.push({ id, kind: 'fijo', name, cat: 'deudas', day: f.day, start, end: null, amounts: [{ from: start, cents: quota }], only: {}, done: {}, debt: total, ...(f.plan ? { of: f.of } : {}) });
    return start;
  }
  if (f.kind === 'fijo' || (f.kind === 'ingreso' && f.repeat)) {
    if (f.id) {
      const r = st.rec.find(x => x.id === f.id);
      Object.assign(r, { name, cat: f.cat, day: f.day });
      if (cents !== L.amountFor(r, ym) || f.only !== (r.only[ym] != null)) L.setAmount(r, ym, cents, f.only);
    } else st.rec.push({ id, kind: f.kind, name, cat: f.cat, day: f.day, start: ym, end: null, amounts: [{ from: ym, cents }], only: {}, done: {} });
    return ym;
  }
  if (f.id) Object.assign(st.movs.find(x => x.id === f.id), { name, cat: f.cat, date: f.date, cents, ...(f.covers ? { covers: f.cover ? f.covers : undefined } : {}) });
  else st.movs.push({ id, kind: f.kind, name, cat: f.cat, date: f.date, cents, at: Date.now(), ...(f.debt ? { debt: f.debt, ...(f.cover ? { covers: f.covers } : {}) } : {}) });
  return f.date.slice(0, 7);
}
// Modo rígido: simula el cambio y dice si alcanza. Los gastos de hoy se miden contra el límite de hoy; lo demás, contra el mes.
function check() {
  if (form.kind === 'ingreso' || form.kind === 'saldo' || form.mail) return null; // lo del correo ya se pagó: no hay nada que frenar
  const st = structuredClone(state), m = applyForm(st), before = L.summary(state, m, now), after = L.summary(st, m, now);
  const g = { m, before, after, free: !before.income && !before.carry }; // sin ingresos anotados no hay contra qué medir
  if (g.free || after.left >= before.left) return g;
  g.day = form.kind === 'gasto' && !form.debt && form.date === L.dateOf(now) && after.left >= 0;
  g.by = g.day ? -after.todayFree : -after.left; g.over = g.by > 0;
  return g;
}
function saveForm() {
  readForm(); if (!ready()) return;
  if (form.kind === 'saldo') { const c = L.toCents(form.amt); snap(); state.open = { ...state.open, [ym]: c }; closeSheet(); commit(); react('entra'); return toast('Guardado', true); }
  const g = check(); if (g?.over) return drawStop(g);
  store();
}
function store() {
  const f = form; snap(); const m = applyForm(state);
  if (f.mail) mail.settle(f.mail, 'ok', f.kind === 'gasto' || (f.kind === 'ingreso' && !f.repeat) ? state.movs.at(-1).id : null);
  if (f.kind !== 'deuda') ym = m; // muestra el mes donde quedó anotado
  else if (tab !== 'deudas') { tab = 'deudas'; render(1); }
  const forced = over; closeSheet(); commit(); pulse(f.kind);
  react(f.kind === 'ingreso' ? 'entra' : f.debt ? 'pagado' : forced ? 'quitar' : f.kind); toast('Guardado', true);
}
function drawStop(g) {
  const buy = form.kind === 'gasto', b = g.before, a = g.after;
  const why = g.day ? (b.todayFree > 0 ? `Hoy te quedan ${money(b.todayFree)}. Con esto te pasas por ${money(g.by)}.` : `Ya usaste todo lo de hoy. Con esto te pasas por ${money(g.by)}.`)
    : b.left > 0 ? `Te quedan ${money(b.left)} en ${mes(g.m)}. Con esto te faltarían ${money(g.by)}.` : `Ya no te queda plata libre en ${mes(g.m)}. Con esto te faltarían ${money(g.by)}.`;
  const cost = g.day && b.daysLeft > 1 ? `Si lo anotas, desde mañana tu límite baja de ${money(b.tomorrow)} a ${money(a.tomorrow)} por día.` : '';
  over = true; react('alto');
  sheet.innerHTML = `<div class="sheet stop" aria-label="No te alcanza"><i class="grab"></i><h2>${g.day ? 'Te pasas de hoy' : 'No te alcanza'}</h2><div class="amount">${amountHtml()}</div>
    <p>${why}</p>${cost ? `<p class="note">${cost}</p>` : ''}
    <button class="btn" data-act="skip">${buy ? 'No lo gasto' : 'No lo tomo'}</button><button class="btn alt" data-act="edit">Cambiar monto</button>
    <button class="hold" data-act="force"><i></i><span>${buy ? 'Ya lo pagué: mantén presionado' : 'Anotar igual: mantén presionado'}</span></button></div>`;
  fit(sheet); if (!reduced) sheet.firstElementChild.animate([{ transform: 'translateX(-10px)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], { duration: 340 });
  const h = sheet.querySelector('.hold'); let t;
  const stop = () => { clearTimeout(t); h.classList.remove('on'); };
  h.onpointerdown = () => { h.classList.add('on'); t = setTimeout(() => { stop(); store(); }, 1500); };
  h.onpointerup = h.onpointerleave = h.onpointercancel = stop; h.oncontextmenu = e => e.preventDefault();
  h.onkeydown = e => { if (e.key === 'Enter' && !e.repeat) store(); };
}
function removeForm() {
  snap();
  if (form.wasRec) L.stopRecurring(state, form.id, form.kind === 'deuda' ? L.ymOf(now) : ym); else state.movs = state.movs.filter(x => x.id !== form.id);
  closeSheet(); commit(); react('quitar'); toast(form.wasRec && form.kind !== 'deuda' ? `Eliminado desde ${mes(ym)}` : 'Eliminado', true);
}

const pulse = k => { const a = petAt(); ping(a ? a.x : innerWidth / 2, a ? a.y : 160, k); };

/* ---------- Ajustes ---------- */
const HOURS = Array.from({ length: 36 }, (_, i) => `${L.pad(6 + (i >> 1))}:${i % 2 ? '30' : '00'}`);
function noticeCard() {
  const c = avisos.current();
  if (!avisos.supported()) return '<section class="card"><p class="note">Para recibir el aviso diario, abre Finan desde el ícono de tu pantalla de inicio.</p></section>';
  return `<section class="card" style="padding-block:4px"><button class="tog" role="switch" aria-checked="${busy ? noticeTo : !!c}" ${busy ? 'aria-busy="true"' : ''} data-act="notice"><span>Aviso diario<small>Cuánto puedes gastar hoy</small></span><i></i></button>
    ${noticeMsg ? `<p class="note ${busy ? '' : 'bad'}" role="status">${esc(noticeMsg)}</p>` : ''}
    ${c ? `<label class="opt"><span>Hora</span><select id="hour">${HOURS.map(h => `<option ${h === c.time ? 'selected' : ''}>${h}</option>`).join('')}</select></label>` : ''}</section>`;
}
let busy = false, noticeMsg = '', noticeTo = false;
const WHY = { permiso: 'Las notificaciones de Finan están bloqueadas. Actívalas en Ajustes del iPhone → Notificaciones.', red: 'No pude conectar con el servidor de avisos. Revisa tu internet y prueba otra vez.', servidor: 'El servicio de avisos rechazó el registro. Prueba otra vez.', registro: 'El iPhone no entregó el registro de avisos. Cierra Finan por completo, ábrela y prueba otra vez.', app: 'Finan no terminó de cargar. Ciérrala por completo, ábrela y prueba otra vez.' };
const redraw = () => { if (sheet.open && !form && !closing) openSettings(); };
async function setNotice(run, done, to = true) {
  if (busy) return; busy = true; noticeTo = to; noticeMsg = to ? 'Activando…' : 'Apagando…';
  const going = run(); redraw(); // primero la petición: iOS exige que salga directo del toque
  try { await going; noticeMsg = ''; toast(done); }
  catch (e) { noticeMsg = `${WHY[e.step] || 'No se pudo activar.'} (${e.step || e.name}: ${e.detail || e.message})`; }
  finally { busy = false; redraw(); }
}
function openSettings() {
  endClose();
  form = null; sheet.dataset.kind = '';
  sheet.innerHTML = `<div class="sheet"><i class="grab"></i><div class="bar"><h2>Ajustes</h2><button class="round glass" data-act="close" aria-label="Cerrar">${ic('x')}</button></div>
  <p class="note">Moneda. Cambia solo el símbolo, no convierte los montos.</p>
  <div class="chips">${Object.entries(CUR).map(([k, v]) => `<button class="chip" style="padding-left:15px" data-act="currency" data-c="${k}" aria-pressed="${state.currency === k}">${v[0]} ${v[1]}</button>`).join('')}</div>
  ${avisos.enabled() ? noticeCard() : ''}${mailCard()}
  <section class="card" style="padding-block:4px">
    <button class="opt" data-act="export"><span>Guardar una copia<small>${copyAge()}</small></span>${ic('down')}</button>
    <button class="opt" data-act="import"><span>Restaurar una copia<small>Reemplaza lo que hay ahora</small></span>${ic('right')}</button></section>
  <p class="note">Todo se guarda solo en este iPhone. Si borras el ícono o cambias de teléfono, se pierde: guarda una copia en iCloud de vez en cuando.</p></div>`;
  if ($('#hour')) $('#hour').onchange = e => setNotice(() => avisos.turnOn(e.target.value), `Te avisaré a las ${e.target.value}`);
  showSheet();
}
const COPY = 'finan-copia'; // cuándo se guardó la última copia
const markCopy = () => localStorage.setItem(COPY, L.dateOf(new Date()));
const copyAge = () => { const d = localStorage.getItem(COPY); if (!d) return 'Aún no guardas ninguna'; const n = Math.round((new Date(L.dateOf(now)) - new Date(d)) / 864e5); return n < 1 ? 'La última es de hoy' : n === 1 ? 'La última es de ayer' : `La última tiene ${n} días`; };
async function exportCopy() {
  const file = new File([JSON.stringify(state, null, 1)], `finan-${L.dateOf(new Date())}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); markCopy(); toast('Copia guardada'); closeSheet(); } catch (e) { if (e.name !== 'AbortError') toast('No se pudo guardar la copia'); }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); markCopy();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$('#file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const s = L.normalize(JSON.parse(await f.text())); snap(); state = s; closeSheet(); commit(); toast('Copia restaurada', true); }
  catch { closeSheet(); toast('Ese archivo no es una copia de Finan'); }
};

function toast(msg, undo) {
  clearTimeout(toastT);
  $('#toast').innerHTML = `<span>${msg}</span>${undo ? '<button data-act="undo">Deshacer</button>' : ''}`;
  try { $('#toast').hidePopover(); $('#toast').showPopover(); } catch { /* sin popover queda detrás de la hoja */ }
  $('#toast').classList.add('on'); toastT = setTimeout(() => $('#toast').classList.remove('on'), 4000);
}

/* ---------- Eventos ---------- */
const go = dir => { scrollTo(0, 0); render(dir); };
const toggle = k => {
  readForm(); const v = form[k]; form[k] = !v; drawForm();
  const b = sheet.querySelector(`[data-act=${k}]`); if (!b || reduced) return;
  b.classList.add('still'); b.setAttribute('aria-checked', v); b.offsetWidth; b.classList.remove('still'); b.setAttribute('aria-checked', !v);
};
const acts = {
  mail: d => mailSheet(d.id), mailok: d => acceptMail(d.id, d.how), mailno: d => { snap(); mail.settle(d.id, 'no'); commit(); toast('Quitado', true); },
  mailset: () => mailSetup(), mailgo: mailGo,
  mailsync: async () => { const n = await syncMail(true); redraw(); toast(n < 0 ? 'No pude revisar el correo' : n ? `${n} por confirmar en Inicio` : 'No hay consumos nuevos'); },
  mailoff: async () => { const p = mail.disconnect(); mailErr = ''; render(); openSettings(); await p; toast('Correo desconectado'); },
  notice: () => avisos.current() ? setNotice(avisos.turnOff, 'Aviso diario apagado', false) : setNotice(() => avisos.turnOn('08:00'), 'Te avisaré a las 08:00'),
  tab: d => { const dir = Math.sign(tabX(d.t) - tabX(tab)); tab = d.t; go(dir); },
  month: d => { ym = L.addMonths(ym, Number(d.n)); go(Number(d.n)); },
  today: () => { const m = L.ymOf(new Date()), dir = m < ym ? -1 : m > ym ? 1 : 0; ym = m; go(dir); },
  hide: () => { state.hide = !state.hide; commit(); },
  settings: openSettings, close: () => closeSheet(),
  add: d => openForm(d.k || ({ fijos: 'fijo', ingresos: 'ingreso', deudas: 'deuda' }[tab] ?? 'gasto')),
  editrec: d => { const r = state.rec.find(x => x.id === d.id); openForm(r.debt != null ? 'deuda' : r.kind, r); },
  editmov: d => { const m = state.movs.find(x => x.id === d.id); openForm(m.kind, m); },
  done: d => { const r = state.rec.find(x => x.id === d.id), on = !r.done[ym]; snap(); if (on) r.done[ym] = true; else delete r.done[ym]; justDone = on ? r.id : null; commit(); if (on) { react(r.kind === 'ingreso' ? 'entra' : 'pagado'); pulse(r.kind); } if (on) toast(r.kind === 'ingreso' ? 'Recibido' : 'Pagado', true); },
  abono: d => payDebt(d.id), cover: () => toggle('cover'),
  mailpay: d => { const x = inboxList().find(i => i.id === d.id); if (x) payDebt(d.debt, x); },
  saldo: () => { openForm('ingreso'); Object.assign(form, { kind: 'saldo', amt: centsToStr(cur.carry), fresh: true }); drawForm(); },
  saldoauto: () => { snap(); delete state.open[ym]; closeSheet(); commit(); toast('Listo', true); },
  edit: () => drawForm(), force: () => {},
  skip: () => { const n = form.kind === 'gasto' ? L.toCents(form.amt) : 0; closeSheet(); react('pagado'); toast(n ? `Bien. Te guardaste ${money(n)}` : 'Bien pensado'); },
  kind: d => { react('cambia'); readForm(); form.kind = d.k; form.cat = CATS[d.k][0][0]; drawForm(); },
  cat: d => { readForm(); form.cat = d.c; drawForm(); },
  repeat: () => toggle('repeat'), only: () => toggle('only'), plan: () => toggle('plan'),
  key: d => key(d.v), save: saveForm, remove: removeForm,
  currency: d => { state.currency = d.c; commit(); openSettings(); },
  export: exportCopy, import: () => $('#file').click(),
  undo: () => { if (undoState) { state = JSON.parse(undoState); mail.restore(undoMail); undoState = null; commit(); react('deshacer'); } $('#toast').classList.remove('on'); },
};
document.addEventListener('click', e => {
  if (e.target === sheet) return closeSheet();
  const b = e.target.closest('[data-act]'); if (b && !b.disabled) acts[b.dataset.act](b.dataset);
});
sheet.addEventListener('keydown', e => {
  if (!form || !$('#amt')) return;
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') e.target.blur(); return; }
  if (/^[0-9.]$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('del');
});
document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) flash(b, e.clientX, e.clientY); }, { passive: true });
document.addEventListener('touchstart', () => {}, { passive: true }); // activa :active en iOS
let seen = L.dateOf(now);
document.addEventListener('visibilitychange', () => { // al volver otro día, la app se pone al día
  const n = new Date(), d = L.dateOf(n);
  if (document.hidden) return; syncMail();
  if (d === seen) return;
  if (ym === seen.slice(0, 7)) ym = L.ymOf(n);
  seen = d; render();
});
let rw = innerWidth;
addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; render(); } });

navigator.storage?.persist?.();
if ('serviceWorker' in navigator && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') navigator.serviceWorker.register('sw.js', { type: 'module' }).then(() => avisos.repair()).catch(() => {});
avisos.mirror(JSON.stringify(state));
// Dónde vive la mascota: en la pantalla, o sentada en el borde de la hoja cuando está abierta
startPet($('#pet'), () => {
  if (sheet.open && !closing) {
    const r = sheet.getBoundingClientRect(), size = Math.max(0, Math.min(78, (r.top - 14) * .9));
    if (size < 34) { // pantalla chica: se acomoda junto al monto, si cabe
      const f = sheet.querySelector('#amt .fit')?.getBoundingClientRect();
      return f && f.left > 84 ? { id: 'monto', x: 46, y: f.top + f.height / 2, size: 46 } : null;
    }
    return { id: 'hoja', x: r.left + r.width / 2, y: r.top - size * .43, size };
  }
  const n = $('#screen .pet-slot'); if (!n) return null; const r = n.getBoundingClientRect();
  return { id: tab, x: r.left + r.width / 2, y: r.top + r.height / 2, size: Number(n.dataset.size) };
});
startSky($('#sky')); drawNav(); render(0); syncMail();
