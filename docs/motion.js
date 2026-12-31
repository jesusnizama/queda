// Movimiento: destello al tocar, números que ruedan y dígitos que entran con resorte.
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const SNAP = 'cubic-bezier(.2, 1.35, .4, 1)', OUT = 'cubic-bezier(.16, 1, .3, 1)';

export function flash(btn, x, y) {
  if (reduced) return;
  const b = btn.getBoundingClientRect(), w = document.createElement('span');
  w.className = 'fl'; w.innerHTML = '<i></i>';
  const size = Math.max(90, Math.min(260, b.width * 1.3));
  Object.assign(w.firstChild.style, { left: x - b.left + 'px', top: y - b.top + 'px', width: size + 'px', height: size + 'px' });
  btn.append(w);
  w.firstChild.animate([{ opacity: .95, transform: 'translate(-50%,-50%) scale(.35)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.5)' }], { duration: 620, easing: OUT }).onfinish = () => w.remove();
}

// Cada dígito es una tira 0-9. Se dibuja en el valor anterior y luego rueda al nuevo.
const STRIP = '0123456789'.split('').map(n => `<b>${n}</b>`).join('');
export function reels(text, prev) {
  const digits = text.replace(/\D/g, ''), old = (prev ?? '').replace(/\D/g, '').padStart(digits.length, '0').slice(-digits.length);
  let k = 0;
  return [...text].map(ch => {
    if (!/\d/.test(ch)) return `<span class="sep">${ch}</span>`;
    const i = k++;
    return `<span class="reel" data-d="${ch}" style="--d:${reduced ? ch : old[i]};--w:${digits.length - 1 - i}"><u>${ch}</u><span>${STRIP}</span></span>`;
  }).join('');
}
export function spin(root) {
  const list = root.querySelectorAll('.reel'); if (!list.length) return;
  root.offsetWidth; // fija el punto de partida antes de rodar
  list.forEach(r => r.style.setProperty('--d', r.dataset.d));
}

// Reacomoda los caracteres del monto y hace entrar el nuevo.
export function typeInto(el, html, dir) {
  const before = [...el.querySelectorAll('[data-k]')].map(x => [x.dataset.k, x.getBoundingClientRect().left]);
  const old = new Map(before);
  el.innerHTML = html;
  if (reduced) return;
  el.querySelectorAll('[data-k]').forEach(x => {
    const was = old.get(x.dataset.k);
    if (was == null) x.animate([{ opacity: 0, transform: 'translateY(.55em) scale(.6)', filter: 'blur(8px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 340, easing: SNAP });
    else { const dx = was - x.getBoundingClientRect().left; if (Math.abs(dx) > .5) x.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 300, easing: OUT }); }
  });
  if (dir < 0) el.firstElementChild?.animate([{ transform: 'scale(.965)' }, { transform: 'none' }], { duration: 260, easing: SNAP });
}
export const shake = el => reduced || el.animate([0, -9, 8, -5, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 340 });

// Vuelve a un estado previo sin transición y pasa al actual con ella.
export function from(el, prop, old, now) { if (!el || reduced) return; el.style.transition = 'none'; el.style[prop] = old; el.offsetWidth; el.style.transition = ''; el.style[prop] = now; }
