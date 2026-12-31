// Fondo vivo: nubes de luz negras, azules y blancas, a muy baja resolución (se ve difuso y gasta poco).
import { reduced } from './motion.js';
const FS = `precision highp float;
uniform vec2 r; uniform float t; uniform vec3 m; uniform vec3 p; uniform vec3 pc;
float h(vec2 v){ v=fract(v*vec2(123.34,456.21)); v+=dot(v,v+45.32); return fract(v.x*v.y); }
float n(vec2 v){ vec2 i=floor(v),f=fract(v); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec2 u=gl_FragCoord.xy/r, q=vec2(u.x*1.5,u.y*2.6);
  vec2 w=vec2(n(q+t*.10),n(q+vec2(5.2,1.3)-t*.08));
  float a=n(q+1.7*w+t*.06), b=n(q*.8-1.4*w+vec2(8.,3.)-t*.05);
  float lo=smoothstep(.34,.86,a), hi=smoothstep(.50,.92,b);
  vec3 c=vec3(.006,.008,.014);
  c+=vec3(.150,.225,.400)*lo*m.y;
  c+=vec3(.560,.660,.850)*hi*m.x*(.55+.45*lo);
  c+=vec3(.560,.030,.060)*smoothstep(.45,.95,n(q*.9+w*1.6+vec2(2.,9.)+t*.07))*m.z;
  c*=mix(.50,1.,smoothstep(.0,.55,u.y));                         // más oscuro abajo, donde hay listas
  c*=1.-.62*exp(-pow((u.x-.36)*2.2,2.)-pow((u.y-.82)*7.,2.));     // calma detrás del número
  c=c/(1.+c*.85);                                                  // tope de brillo: el texto blanco siempre se lee
  vec2 d=(u-p.xy)*vec2(r.x/r.y,1.); float e=p.z*1.1;
  c+=pc*(exp(-dot(d,d)*(26./(.15+e*3.)))*.55+exp(-pow((length(d)-e*.75)*13.,2.))*.30)*exp(-e*3.2)*step(0.,p.z);
  gl_FragColor=vec4(c+(h(gl_FragCoord.xy+t)-.5)/170.,1.);
}`;
const MOODS = { inicio: [1, 1, 0], fijos: [.35, 1.9, 0], gastos: [.45, .55, 1], ingresos: [1.45, .55, 0], rojo: [.4, .6, 1.15] };
const COLORS = { gasto: [1, .13, .17], fijo: [.25, .45, 1], ingreso: [.9, .95, 1] };
let mood = [...MOODS.inicio], goal = MOODS.inicio, pulse = null, wake = () => {};

export const setMood = k => { goal = MOODS[k] || MOODS.inicio; wake(); };
export const ping = (x, y, kind) => { if (reduced) return; pulse = { x: x / innerWidth, y: 1 - y / innerHeight, c: COLORS[kind] || COLORS.ingreso, at: performance.now() }; wake(); };

export function startSky(cv) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  let U, raf = 0, last = 0, T = 40, active = performance.now();
  const setup = () => {
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['r', 't', 'm', 'p', 'pc'].map(k => [k, gl.getUniformLocation(pr, k)]));
    return true;
  };
  if (!setup()) return;
  cv.classList.add('on');
  const size = () => { cv.width = Math.round(innerWidth / 4); cv.height = Math.round(innerHeight / 4); gl.viewport(0, 0, cv.width, cv.height); };
  const frame = now => {
    raf = 0; if (document.hidden) return;
    if (now - last < 30) { raf = requestAnimationFrame(frame); return; } // ~30 cuadros por segundo bastan
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const idle = Math.max(0, 1 - Math.max(0, now - active - 12000) / 5000); // se aquieta si no la tocas
    T += dt * 1.7 * idle;
    mood = mood.map((v, i) => reduced ? goal[i] : v + (goal[i] - v) * Math.min(1, dt * 4));
    const age = pulse ? (now - pulse.at) / 1000 : -1; if (age > 1.8) pulse = null;
    gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.t, T); gl.uniform3fv(U.m, mood);
    gl.uniform3f(U.p, pulse?.x || 0, pulse?.y || 0, pulse ? age : -1); gl.uniform3fv(U.pc, pulse?.c || [0, 0, 0]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduced && idle > 0) raf = requestAnimationFrame(frame);
  };
  wake = () => { active = performance.now(); if (!raf) raf = requestAnimationFrame(frame); };
  size(); wake();
  addEventListener('resize', () => { size(); wake(); });
  addEventListener('pointerdown', () => wake(), { passive: true }); addEventListener('scroll', () => wake(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cv.classList.remove('on'); });
  cv.addEventListener('webglcontextrestored', () => { if (setup()) { size(); cv.classList.add('on'); wake(); } });
}
