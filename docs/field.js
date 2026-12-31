// El mes en barras: una por día, su altura es la plata libre que quedaba. Al deslizar el dedo se agrandan y se leen.
import { reduced } from './motion.js';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => 1 - (1 - t) ** 4;
let prev = null;
export function mountField(cv, s, { enter, onPick, onDrop }) {
  const c = cv.getContext('2d'), dpr = Math.min(3, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, w = W / s.dim, bw = Math.min(5, w * .46);
  cv.width = W * dpr; cv.height = H * dpr;
  const lv = s.series.map(v => clamp(v / s.free)), old = prev?.key === s.ym ? prev.lv : null; prev = { key: s.ym, lv };
  let grow = 1, morph = 1, sel = s.day, zoom = 0, live = 0;
  const paint = () => {
    if (!cv.isConnected) return; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    for (let d = 1; d <= s.dim; d++) {
      const x = (d - .5) * w, pace = H - 3 - (1 - d / s.dim) * (H - 14);
      if (d > s.day) { c.fillStyle = 'rgba(233,239,250,.34)'; c.beginPath(); c.arc(x, pace, 1.1, 0, 7); c.fill(); continue; }
      const near = Math.exp(-(((d - sel) / 1.7) ** 2)) * zoom, g = ease(clamp(grow * 1.9 - (d / Math.max(1, s.day)) * .9)), l = lerp(old ? old[d - 1] : lv[d - 1], lv[d - 1], morph);
      const h = Math.max(4, l * (H - 14) * g) + near * 8, b = bw * (1 + near * .75), now = d === s.day, age = 1 - (s.day - d) / Math.max(14, s.day);
      c.fillStyle = l <= 0 ? '#ff4a3d' : now && !zoom ? '#fff' : `rgba(236,241,250,${lerp(.20 + .34 * age * age, d === Math.round(sel) ? 1 : .18 + near * .6, zoom)})`;
      c.beginPath(); c.roundRect(x - b / 2, H - h, b, h, b / 2); c.fill();
    }
  };
  const tween = (ms, fn) => {
    const id = ++live; if (reduced) { fn(1); paint(); return; } const t0 = performance.now();
    const step = t => { if (id !== live || !cv.isConnected) return; const k = clamp((t - t0) / ms); fn(k); paint(); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  };
  if (enter && s.day) { grow = 0; paint(); tween(1000, k => { grow = k; }); }
  else if (old && old.some((v, i) => v !== lv[i])) { morph = 0; paint(); tween(700, k => { morph = ease(k); }); }
  else paint();
  if (!s.day) return;
  let down = false, was = 0;
  const to = e => {
    const b = cv.getBoundingClientRect(), d = clamp(Math.ceil((e.clientX - b.left) / b.width * s.dim), 1, s.day); if (d === was) return; was = d;
    const a = sel, z = zoom; grow = morph = 1; onPick(d); tween(220, k => { sel = lerp(a, d, ease(k)); zoom = lerp(z, 1, ease(k)); });
  };
  cv.onpointerdown = e => { down = true; was = 0; to(e); }; cv.onpointermove = e => { if (down) to(e); };
  cv.onpointerup = cv.onpointercancel = cv.onpointerleave = () => { if (!down) return; down = false; onDrop(); const a = sel, z = zoom; tween(380, k => { sel = lerp(a, s.day, ease(k)); zoom = lerp(z, 0, ease(k)); }); };
}
