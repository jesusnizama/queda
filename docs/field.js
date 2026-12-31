// El cometa: horizontal = día del mes, vertical = plata libre que queda. Al tocarlo se vuelve puntos y se recorre día a día.
import { reduced } from './motion.js';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = t => 1 - (1 - t) ** 3;
let prev = null;

export function mountField(cv, s, { enter, onPick, onDrop }) {
  const ctx = cv.getContext('2d'), dpr = Math.min(3, devicePixelRatio || 1);
  const W = cv.clientWidth, H = cv.clientHeight, PY = 26, day = Math.max(1, s.day);
  cv.width = W * dpr; cv.height = H * dpr;
  const lv = s.series.map(v => clamp(v / s.free)), key = s.ym;
  const old = prev && prev.key === key ? prev.lv : null; prev = { key, lv };
  const xOf = d => (d - .5) / s.dim * W;
  const small = document.createElement('canvas'), P = 8, cols = Math.round(W / P), rows = Math.round(H / P);
  small.width = cols; small.height = rows; const sc = small.getContext('2d', { willReadFrequently: true });

  let head = day, morph = 1, dots = 0, live = 0;
  const level = d => { // nivel suavizado entre días; antes del día 1 estaba todo completo
    const at = i => i < 1 ? 1 : lerp(old ? old[i - 1] : lv[i - 1], lv[i - 1], morph);
    const i = Math.floor(d), f = d - i; return lerp(at(i), at(Math.min(s.dim, i + 1)), f * f * (3 - 2 * f));
  };
  const yOf = d => PY + (1 - level(d)) * (H - PY * 2);

  function comet(c) {
    const pts = []; let len = 0, px = xOf(head), py = yOf(head);
    pts.push([px, py, 0]);
    for (let d = head - .08; xOf(d) > -46; d -= .08) { const x = xOf(d), y = yOf(Math.max(0, d)); len += Math.hypot(x - px, y - py); px = x; py = y; if (len - pts.at(-1)[2] >= 4) pts.push([x, y, len]); }
    const far = Math.max(90, Math.min(len, W * .8));
    for (let i = pts.length - 1; i >= 0; i--) {
      const [x, y, d] = pts[i], u = clamp(d / far); if (u >= 1) continue;
      const R = 17 + 20 * clamp(d / 190), soft = clamp(d / 46), hot = clamp((d - 4) / 24), cold = clamp((d - 90) / 230);
      const r = lerp(lerp(255, 255, hot), 120, cold), g = lerp(lerp(255, 38, hot), 6, cold), b = lerp(lerp(255, 44, hot), 22, cold);
      const a = lerp(1, .24, clamp((d - 14) / 60)) * (1 - u) ** 1.25, col = k => `rgba(${r | 0},${g | 0},${b | 0},${k})`;
      const gr = c.createRadialGradient(x, y, R * lerp(.93, 0, soft), x, y, R); gr.addColorStop(0, col(a)); gr.addColorStop(1, col(0));
      c.fillStyle = gr; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
    }
  }
  function paint() {
    if (!cv.isConnected) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    // ritmo parejo: de todo el día 1 a cero el último
    ctx.strokeStyle = 'rgba(214,226,246,.34)'; ctx.lineWidth = 1; ctx.setLineDash([2, 5]);
    ctx.beginPath(); ctx.moveTo(0, PY); ctx.lineTo(W, H - PY); ctx.stroke(); ctx.setLineDash([]);
    if (!s.day) return;
    const x = xOf(head), y = yOf(head);
    ctx.strokeStyle = 'rgba(214,226,246,.26)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    if (dots < 1) { ctx.globalAlpha = 1 - dots; comet(ctx); ctx.globalAlpha = 1; }
    if (dots > 0) {
      sc.setTransform(cols / W, 0, 0, rows / H, 0, 0); sc.clearRect(0, 0, W, H); comet(sc);
      const px = sc.getImageData(0, 0, cols, rows).data, cw = W / cols, ch = H / rows;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const k = (j * cols + i) * 4, a = px[k + 3] / 255, v = Math.sqrt(a) * dots;
        ctx.fillStyle = a > .02 ? `rgb(${px[k]},${px[k + 1]},${px[k + 2]})` : 'rgba(190,206,235,.30)';
        ctx.beginPath(); ctx.arc((i + .5) * cw, (j + .5) * ch, Math.max(.75 * dots, v * cw * .56), 0, 7); ctx.fill();
      }
    }
  }
  function tween(ms, fn) {
    const id = ++live; if (reduced || !ms) { fn(1); paint(); return; }
    const t0 = performance.now();
    const step = t => { if (id !== live || !cv.isConnected) return; const k = clamp((t - t0) / ms); fn(ease(k)); paint(); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  if (enter && s.day) { head = 0; morph = 1; paint(); tween(1100, k => { head = day * k; }); }
  else if (old && old.some((v, i) => v !== lv[i])) { morph = 0; paint(); tween(800, k => { morph = k; }); }
  else paint();

  if (!s.day) return;
  // calienta el lienzo pequeño para que el primer toque no se trabe
  setTimeout(() => { if (cv.isConnected && !dots) { comet(sc); sc.getImageData(0, 0, cols, rows); } }, enter ? 1250 : 900);
  let down = false;
  const to = e => {
    const b = cv.getBoundingClientRect(), d = clamp(Math.ceil((e.clientX - b.left) / b.width * s.dim), 1, s.day);
    const h0 = head, d0 = dots; morph = 1; onPick(d);
    tween(260, k => { head = lerp(h0, d, k); dots = lerp(d0, 1, k); });
  };
  let lastD = 0;
  cv.onpointerdown = e => { down = true; lastD = 0; to(e); };
  cv.onpointermove = e => { if (!down) return; const b = cv.getBoundingClientRect(), d = Math.ceil((e.clientX - b.left) / b.width * s.dim); if (d !== lastD) { lastD = d; to(e); } };
  cv.onpointerup = cv.onpointercancel = cv.onpointerleave = () => {
    if (!down) return; down = false; onDrop();
    const h0 = head, d0 = dots; tween(560, k => { head = lerp(h0, day, k); dots = lerp(d0, 0, k); });
  };
}
