// Fondo: negro con una matriz de puntos que se enciende bajo el dedo y deja pasar ondas.
import { reduced } from './motion.js';
const FS = `precision highp float;
uniform vec2 r; uniform float t,z; uniform vec3 f; uniform vec3 p; uniform vec3 pc;
float h(vec2 v){ v=fract(v*vec2(123.34,456.21)); v+=dot(v,v+45.32); return fract(v.x*v.y); }
float n(vec2 v){ vec2 i=floor(v),k=fract(v); k=k*k*(3.-2.*k); return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y); }
void main(){
  vec2 q=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y)/z, g=(floor(q/9.)+.5)*9.;
  float m=smoothstep(.42,.80,n(g*.012+vec2(t*.05,-t*.03)))*(.45+.55*h(g));
  float d=length(g-f.xy), a=.045+.15*m+f.z*exp(-d*d/4200.)*.75; vec3 c=vec3(a)*vec3(.92,.96,1.05); float s=.62+f.z*exp(-d*d/4200.)*.9;
  if(p.z>=0.){ float w=length(g-p.xy)-p.z*620., e=exp(-w*w/2600.)*exp(-p.z*1.9); c+=pc*e*1.15; s+=e*1.7; }
  float k=1.-smoothstep(s-.5/z,s+.7/z,length(q-g)); gl_FragColor=vec4(vec3(.012,.013,.016)+c*k,1.);
}`;
const COLORS = { gasto: [1, .16, .12], fijo: [.22, .36, 1], ingreso: [.55, 1, .50], deuda: [1, .62, .18], neutro: [.8, .86, 1] };
let pulse = null, wake = () => {}, fx = 0, fy = 0, fz = 0, fto = 0;
export const ping = (x, y, kind = 'neutro') => { if (reduced) return; pulse = { x, y, c: COLORS[kind], at: performance.now() }; wake(); };
export function startSky(cv) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
  let U, raf = 0, last = 0, T = 40, active = 0; const z = Math.min(2, devicePixelRatio || 1);
  const setup = () => {
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram();
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['r', 't', 'z', 'f', 'p', 'pc'].map(k => [k, gl.getUniformLocation(pr, k)])); return true;
  };
  if (!setup()) return; cv.classList.add('on');
  const size = () => { cv.width = Math.round(innerWidth * z); cv.height = Math.round(innerHeight * z); gl.viewport(0, 0, cv.width, cv.height); };
  const frame = now => {
    raf = 0; if (document.hidden) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!reduced) T += dt; fz += (fto - fz) * Math.min(1, dt * (fto ? 14 : 3.2));
    const age = pulse ? (now - pulse.at) / 1000 : -1; if (age > 2) pulse = null;
    gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.t, T); gl.uniform1f(U.z, z); gl.uniform3f(U.f, fx, fy, fz);
    gl.uniform3f(U.p, pulse?.x || 0, pulse?.y || 0, pulse ? age : -1); gl.uniform3fv(U.pc, pulse?.c || [0, 0, 0]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduced && (now - active < 5000 || pulse || fz > .01)) raf = requestAnimationFrame(frame);
  };
  wake = () => { active = performance.now(); if (!raf) { last = active; raf = requestAnimationFrame(frame); } };
  size(); wake(); addEventListener('resize', () => { size(); wake(); });
  addEventListener('pointerdown', e => { fx = e.clientX; fy = e.clientY; fto = reduced ? 0 : 1; wake(); }, { passive: true });
  addEventListener('pointermove', e => { if (fto) { fx = e.clientX; fy = e.clientY; wake(); } }, { passive: true });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { fto = 0; wake(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cv.classList.remove('on'); });
  cv.addEventListener('webglcontextrestored', () => { if (setup()) { size(); cv.classList.add('on'); wake(); } });
}
