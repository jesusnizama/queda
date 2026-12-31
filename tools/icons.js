// Dibuja el ícono: la mascota real (mismo shader de docs/pet.js) mirando al frente. Usa Chrome sin ventana. Uso: node tools/icons.js
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = new URL('../docs/', import.meta.url), dir = mkdtempSync(join(tmpdir(), 'finan-')), wait = ms => new Promise(r => setTimeout(r, ms));
const pet = readFileSync(new URL('pet.js', root), 'utf8').replace(/^import .*$/m, 'const reduced = false;');
const page = `<script type="module">
import { FS, LOOKS } from 'data:text/javascript;base64,${Buffer.from(pet).toString('base64')}';
const N = 1536, cv = Object.assign(document.createElement('canvas'), { width: N, height: N }), gl = cv.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true });
const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
gl.attachShader(p, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
const u = n => gl.getUniformLocation(p, n), L = LOOKS.bien;
gl.uniformMatrix3fv(u('M'), false, [1, 0, 0, 0, 1, 0, 0, 0, 1]); gl.uniform2f(u('R'), N, N); gl.uniform2f(u('shp'), 0, 0); gl.uniform2f(u('sq'), 1, 1); gl.uniform2f(u('gaze'), 0, 0); gl.uniform4f(u('eye'), .088, .108, 0, 0);
for (const k of 'ABC') gl.uniform3fv(u(k), L[k]); gl.uniform1f(u('t'), 0); gl.viewport(0, 0, N, N); gl.drawArrays(gl.TRIANGLES, 0, 3);
window.out = [180, 512].map(S => { const c = Object.assign(document.createElement('canvas'), { width: S, height: S }), x = c.getContext('2d', { alpha: false }); x.imageSmoothingQuality = 'high';
  const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#1d1f26'); g.addColorStop(1, '#050507'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  const d = S * 1.36; x.drawImage(cv, (S - d) / 2, (S - d) / 2, d, d); return c.toDataURL('image/png'); });
</script>`;
writeFileSync(join(dir, 'i.html'), page);
const ch = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=9411', `--user-data-dir=${dir}/p`, '--no-first-run', `file://${dir}/i.html`], { stdio: 'ignore' });
try {
  let t; for (let i = 0; i < 50 && !t; i++) { await wait(200); t = (await fetch('http://127.0.0.1:9411/json').then(r => r.json()).catch(() => [])).find(x => x.type === 'page'); }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  const ask = () => new Promise(r => { ws.onmessage = e => r(JSON.parse(e.data).result?.result?.value); ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'JSON.stringify(window.out||null)' } })); });
  let out; for (let i = 0; i < 40 && !out; i++) { out = JSON.parse(await ask() || 'null'); await wait(250); }
  if (!out) throw new Error('Chrome no dibujó el ícono');
  [180, 512].forEach((s, i) => writeFileSync(new URL(`icons/finan-${s}.png`, root), Buffer.from(out[i].split(',')[1], 'base64'))); ws.close();
} finally { ch.kill(); await wait(500); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }
process.exit();
