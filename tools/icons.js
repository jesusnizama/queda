// Dibuja el icono (campo de puntos con un cometa rojo) y lo guarda como PNG.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([l, b, c]); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
for (const S of [180, 512]) {
  const N = 9, cell = S / (N + 1.6), off = (S - cell * N) / 2, raw = Buffer.alloc(S * (S * 3 + 1));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const g = Math.max(0, 1 - Math.hypot(x / S - .3, y / S - .2) / .9) ** 2;
    let col = [6 + 60 * g, 5 + 5 * g, 7 + 12 * g];
    const cx = Math.floor((x - off) / cell), cy = Math.floor((y - off) / cell);
    if (cx >= 0 && cy >= 0 && cx < N && cy < N) {
      // cola desde arriba a la izquierda hasta la cabeza blanca
      const t = Math.min(1, Math.max(0, ((cx - 1) * 5 + (cy - 1.5) * 4) / 41));
      const d = Math.hypot(cx - 1 - 5 * t, cy - 1.5 - 4 * t);
      const heat = Math.max(0, 1 - d / (1 + 1.7 * t)) * (.35 + .65 * t);
      const r = cell * (.09 + .37 * Math.min(1, heat * 1.5));
      const px = off + (cx + .5) * cell, py = off + (cy + .5) * cell;
      const a = Math.min(1, Math.max(0, r - Math.hypot(x + .5 - px, y + .5 - py) + .5));
      const c = heat > .55 ? mix([255, 59, 71], [255, 255, 255], Math.min(1, (heat - .55) / .25)) : mix([70, 60, 64], [255, 45, 60], Math.min(1, heat * 3));
      col = mix(col, c, a);
    }
    const i = y * (S * 3 + 1) + 1 + x * 3; col.forEach((v, k) => raw[i + k] = Math.round(v));
  }
  const h = Buffer.alloc(13); h.writeUInt32BE(S, 0); h.writeUInt32BE(S, 4); h[8] = 8; h[9] = 2;
  writeFileSync(new URL(`../docs/icons/icon-${S}.png`, import.meta.url), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
