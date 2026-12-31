// La mascota: un cubo de cristal en 3D real (se calcula en la GPU). Mira tu dedo, parpadea, se duerme y reacciona a tu plata.
import { reduced } from './motion.js';
export const FS = `precision highp float;
uniform vec2 R; uniform mat3 M; uniform vec2 shp,sq,gaze; uniform vec4 eye; uniform vec3 A,B,C; uniform float t;
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float map(vec3 p){
  p.xy/=sq; float r=mix(.27,.60,shp.x);
  float d=box(p,vec3(.62,.62,mix(.40,.60,shp.x)),r);
  vec2 k=abs(p.xy); float o=max(max(k.x,k.y),(k.x+k.y)*.7071)-.60; vec2 w=vec2(o+.16,abs(p.z)-.24);
  float f=min(max(w.x,w.y),0.)+length(max(w,0.))-.16;
  return mix(d,f,shp.y)*min(sq.x,sq.y);
}
vec3 nrm(vec3 p){ vec2 e=vec2(.007,-.007); return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
float blob(vec2 p,vec2 c,float k){ p-=c; return exp(-dot(p,p)*k); }
void main(){
  vec2 u=(gl_FragCoord.xy/R*2.-1.)*1.15; gl_FragColor=vec4(0.);
  if(dot(u,u)>1.3) return;
  vec3 ow=vec3(0.,0.,4.4), dw=normalize(vec3(u,0.)-ow), o=ow*M, d=dw*M; // v*M aplica la rotación inversa
  float s=3.2, m=1e3, ms=s;
  for(int i=0;i<72;i++){ float h=map(o+d*s); if(h<m){m=h;ms=s;} if(h<.0002||s>5.8) break; s+=h*.9; }
  float px=2.3/R.x, al=1.-smoothstep(0.,px*1.6,m); if(al<=0.) return;
  vec3 p=o+d*ms, n=nrm(p), nw=M*n; float nv=max(0.,-dot(n,d)), fr=pow(1.-nv,2.2);
  // color difuso dentro del cristal
  vec2 q=(p+refract(d,n,.78)*.42).xy/sq; q+=.05*vec2(sin(t*.7+q.y*5.),cos(t*.6+q.x*4.));
  vec3 c=A*.10+.012;
  c=mix(c,A,clamp(blob(q,vec2(.05,-.16),4.6)*1.25,0.,1.));
  c=mix(c,B,clamp(blob(q,vec2(.42+.05*sin(t*.5),.16),7.)*1.05,0.,1.));
  c=mix(c,C,clamp(blob(q,vec2(-.10+.06*sin(t*.4),.50),6.)*1.05,0.,1.));
  c=mix(c,C*.55,clamp(blob(q,vec2(-.58,-.08),7.)*.75,0.,1.));
  c*=.82+.18*nv;
  // filo esmerilado y reflejos de estudio
  c=mix(c,mix(C,vec3(.95,.86,.80),.35)*.62,smoothstep(.12,.85,fr)*.8);
  vec3 r=reflect(dw,nw);
  float win=smoothstep(.40,.80,r.y)*smoothstep(1.,.82,r.y)*smoothstep(-.80,-.35,r.x)*smoothstep(.62,.10,r.x);
  c+=win*.34; c+=smoothstep(.72,.95,-r.y)*C*.16+pow(max(0.,dot(nw,normalize(vec3(.75,.35,.35)))),14.)*.22;
  // ojos
  vec2 e=p.xy/sq-gaze; float sd=e.x<0.?-1.:1.; e.x=abs(e.x)-.185; float a=eye.w; e=mat2(cos(a),-sin(a),sin(a),cos(a))*e;
  float er=min(eye.x,eye.y); vec2 k=vec2(e.x,e.y+eye.z*(e.x*e.x/(eye.y*eye.y)-.4)); vec2 z=abs(k)-vec2(eye.y,eye.x)+er*.95;
  float ed=(length(max(z,0.))+min(max(z.x,z.y),0.)-er*.95), on=smoothstep(.25,.6,n.z);
  c+=mix(A,vec3(1.),.45)*exp(-max(ed,0.)*17.)*.34*on;
  vec3 ec=mix(mix(A,vec3(1.),.72),vec3(1.),smoothstep(-.07,.05,e.y)); c=mix(c,ec,smoothstep(px*1.6,-px*1.6,ed)*on);
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)*.022;
  gl_FragColor=vec4(clamp(c,0.,1.)*al,al);
}`;
// Forma y color dicen cómo va el mes: cubo azul = bien, ámbar = justo, rojo con aristas = te pasaste, esfera verde = entró plata
export const LOOKS = {
  bien: { A: [.04, .07, 1], B: [1, .16, .74], C: [.96, .90, 1], round: 0, facet: 0 },
  nuevo: { A: [.10, .17, .42], B: [.52, .66, 1], C: [.97, .97, 1], round: .25, facet: 0 },
  justo: { A: [1, .34, .02], B: [1, .10, .30], C: [1, .90, .70], round: .15, facet: 0 },
  mal: { A: [.86, .02, .02], B: [1, .36, .04], C: [1, .60, .42], round: 0, facet: 1 },
  entra: { A: [.02, .56, .06], B: [.36, 1, .22], C: [.90, 1, .88], round: 1, facet: 0 },
};
const spring = (x, k = 170, c = 17) => ({ x, v: 0, to: x, k, c });
const S = { ox: spring(0, 120, 16), oy: spring(0, 120, 16), size: spring(0, 130, 15), yaw: spring(0, 90, 12), pitch: spring(0, 90, 12), roll: spring(0, 120, 9), sx: spring(1, 320, 13), hop: spring(0, 190, 13),
  gx: spring(0, 190, 21), gy: spring(0, 190, 21), open: spring(.075, 420, 34), wide: spring(.098, 300, 26), bend: spring(0, 260, 26), tilt: spring(0, 200, 22), round: spring(.25, 110, 14), facet: spring(0, 110, 18) };
const col = { A: [...LOOKS.nuevo.A], B: [...LOOKS.nuevo.B], C: [...LOOKS.nuevo.C] };
let el, gl, U, slot = () => null, base = 'nuevo', flashLook = null, flashEnd = 0, face = null, faceEnd = 0, shut = false;
let aim = null, aimEnd = 0, blinkAt = 0, glanceAt = 0, active = 0, asleep = false, raf = 0, last = 0, T = 0, at = null, anchor = '', wake = () => {};
export const petAt = () => at;

const FACES = { // abertura, ancho, curva, inclinación
  normal: [.075, .098, 0, 0], feliz: [.030, .100, .060, 0], sorpresa: [.128, .092, 0, 0], preocupado: [.062, .090, 0, -.30], serio: [.050, .104, 0, .28], dormido: [.013, .100, -.022, 0], guino: [.030, .100, .060, 0],
};
const setFace = (f, ms) => { face = f; faceEnd = performance.now() + ms; };
const setLook = (l, ms) => { flashLook = l; flashEnd = performance.now() + ms; };
export function mood(m) { base = m; wake(); }
export function look(x, y, ms = 1600) { aim = [x, y]; aimEnd = performance.now() + ms; wake(); }
export function hush(v) { shut = v; wake(); }
export function react(what) {
  if (!gl) return; wake();
  if (['entra', 'pagado', 'gasto', 'toque'].includes(what)) { aim = null; S.gx.idle = S.gy.idle = 0; glanceAt = performance.now() + 1800; } // te mira a ti
  const up = v => { S.hop.v -= v; }, sq = v => { S.sx.v += v; };
  ({
    tecla: () => { sq(1.5); S.pitch.v += .8; },
    borrar: () => { sq(-1.6); S.roll.v += (Math.random() - .5) * 3; },
    tope: () => { S.yaw.v += 9; setFace('serio', 700); },
    gasto: () => { sq(5.5); setFace('sorpresa', 750); setLook('mal', 900); S.roll.v += 3; },
    fijo: () => { S.pitch.v += 8; sq(2); setFace('normal', 700); },
    entra: () => { up(620); sq(-3); setFace('feliz', 1900); setLook('entra', 2100); if (!reduced) S.yaw.to += Math.PI * 2; },
    pagado: () => { up(380); setFace('feliz', 1300); },
    quitar: () => { sq(4); setFace('preocupado', 1000); },
    deshacer: () => { setFace('sorpresa', 600); if (!reduced) S.yaw.to -= Math.PI * 2; },
    deuda: () => { S.pitch.v += 6; sq(3); setFace('serio', 900); },
    alto: () => { S.yaw.v += 11; sq(3); setFace('serio', 1600); setLook('mal', 2200); },
    cambia: () => { S.yaw.v += 3; sq(-1.4); },
    toque: () => { up(300); sq(6); setFace('feliz', 1200); S.roll.v += (Math.random() - .5) * 14; },
  })[what]?.();
}

export function startPet(root, getSlot) {
  el = root; slot = getSlot;
  const cv = el.querySelector('canvas'); gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;
  cv.width = cv.height = 224 * Math.min(2.5, devicePixelRatio || 1);
  const setup = () => {
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.viewport(0, 0, cv.width, cv.height);
    U = Object.fromEntries(['R', 'M', 'shp', 'sq', 'gaze', 'eye', 'A', 'B', 'C', 't'].map(k => [k, gl.getUniformLocation(pr, k)])); return true;
  };
  if (!setup()) { gl = null; return; }
  raise(); el.classList.add('on');
  wake = () => { active = performance.now(); if (asleep) { asleep = false; setFace('sorpresa', 350); S.sx.v -= 2; } if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  addEventListener('pointerdown', e => {
    look(e.clientX, e.clientY, 2200);
    if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) < at.size * .6 && !e.target.closest('button, input, canvas')) react('toque');
  }, { passive: true });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) look(e.clientX, e.clientY, 1600); }, { passive: true });
  addEventListener('scroll', () => wake(), { passive: true }); addEventListener('resize', () => wake());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { if (setup()) wake(); });
  wake();
}
// Capa superior: así puede sentarse encima de la hoja de anotar
export function raise() { if (!el?.showPopover) return; try { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } catch { /* sin popover: queda como elemento fijo */ } }

function frame(now) {
  raf = 0; if (document.hidden) return;
  const dt = Math.min(.034, (now - last) / 1000 || .016); last = now; T += dt;
  if (faceEnd < now) face = null; if (flashEnd < now) flashLook = null;
  const idle = now - active; if (idle > 14000 && !asleep) asleep = true;
  const sl = slot(); // {id, x, y, size}
  if (sl) {
    if (sl.id !== anchor) { if (at) { S.ox.x = at.x - sl.x; S.oy.x = at.y - S.hop.x - sl.y; S.sx.v -= 2.4; S.roll.v += Math.sign(sl.x - at.x) * 3; } anchor = sl.id; }
    S.size.to = sl.size;
  } else S.size.to = 0;
  const L = LOOKS[flashLook || base]; S.round.to = L.round; S.facet.to = L.facet;
  for (const k of ['A', 'B', 'C']) for (let i = 0; i < 3; i++) col[k][i] += (L[k][i] - col[k][i]) * (reduced ? 1 : Math.min(1, dt * 7));
  // mirada
  let dx = 0, dy = 0;
  if (aim && aimEnd > now && at) { dx = Math.max(-1, Math.min(1, (aim[0] - at.x) / 170)); dy = Math.max(-1, Math.min(1, (aim[1] - at.y) / 220)); }
  else { aim = null; if (now > glanceAt) { glanceAt = now + 1700 + Math.random() * 2600; const c = Math.random() < .5; S.gx.idle = c ? 0 : Math.random() * 1.4 - .7; S.gy.idle = c ? .1 : Math.random() * .9 - .3; } dx = asleep ? 0 : S.gx.idle || 0; dy = asleep ? .35 : S.gy.idle || 0; }
  const calm = 1 - .5 * S.round.x; dx *= calm; dy *= calm;
  S.gx.to = dx * .14; S.gy.to = -dy * .15; const turns = Math.round(S.yaw.to / (Math.PI * 2)) * Math.PI * 2; S.yaw.to = turns + dx * .46; S.pitch.to = dy * .36; S.roll.to = asleep ? .10 : dx * -.05;
  // cara
  const f = FACES[face || (shut || asleep ? 'dormido' : base === 'mal' ? 'preocupado' : 'normal')];
  if (now > blinkAt) blinkAt = now + 2200 + Math.random() * 3200;
  const blink = blinkAt - now < 120 && !asleep && !face;
  S.open.to = blink ? .008 : f[0]; S.wide.to = f[1]; S.bend.to = f[2]; S.tilt.to = f[3];
  let busy = 0;
  for (const k in S) { const s = S[k]; if (reduced) { s.x = s.to; s.v = 0; continue; } for (let i = 0; i < 2; i++) { s.v += ((s.to - s.x) * s.k - s.v * s.c) * dt / 2; s.x += s.v * dt / 2; } busy += Math.abs(s.v); }
  const breath = reduced ? 0 : Math.sin(T * (asleep ? 1.3 : 2)) * (asleep ? .016 : .010), wx = Math.max(.72, Math.min(1.3, S.sx.x)) + breath, wy = 1 / Math.sqrt(wx) / Math.sqrt(wx) ** .6;
  if (sl) {
    at = { x: sl.x + S.ox.x, y: sl.y + S.oy.x + S.hop.x, size: S.size.x };
    el.style.transform = `translate3d(${at.x - 112}px,${at.y - 112 + (reduced ? 0 : Math.sin(T * 1.5) * at.size * .018)}px,0) scale(${Math.max(0, S.size.x) / 128})`;
  } else el.style.transform = 'scale(0)';
  const cy = Math.cos(S.yaw.x), sy = Math.sin(S.yaw.x), cx = Math.cos(S.pitch.x), sx = Math.sin(S.pitch.x), cr = Math.cos(S.roll.x), sr = Math.sin(S.roll.x);
  // Rz * Ry * Rx, por columnas
  gl.uniformMatrix3fv(U.M, false, [cr * cy, sr * cy, -sy, cr * sy * sx - sr * cx, sr * sy * sx + cr * cx, cy * sx, cr * sy * cx + sr * sx, sr * sy * cx - cr * sx, cy * cx]);
  gl.uniform2f(U.R, gl.canvas.width, gl.canvas.height); gl.uniform2f(U.shp, S.round.x, Math.max(0, Math.min(1, S.facet.x))); gl.uniform2f(U.sq, wx, wy); gl.uniform2f(U.gaze, S.gx.x, S.gy.x);
  gl.uniform4f(U.eye, Math.max(.008, S.open.x), Math.max(.03, S.wide.x), S.bend.x, S.tilt.x); gl.uniform3fv(U.A, col.A); gl.uniform3fv(U.B, col.B); gl.uniform3fv(U.C, col.C); gl.uniform1f(U.t, T);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (reduced ? (faceEnd > now || flashEnd > now) : idle < 24000) raf = requestAnimationFrame(frame); // dormida del todo: deja de gastar batería
}
