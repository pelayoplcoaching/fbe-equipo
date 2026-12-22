// (23/12/2026, punto 23 de «claude/propuesta-alto-nivel-fable.md») «Tu cuerpo en 3D»: el mapa muscular en una figura que se gira con
// el dedo. Aqui, lo que no es pantalla: leer el archivo de la figura (modelos/cuerpo3d-1.bin, hecho con scripts/cuerpo3d/ a partir
// de BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0: licencias/bodyparts3d.txt), pintarla con WebGL y saber que
// grupo hay bajo el dedo. Sin dependencias. Nada se mueve solo: se pinta cuando cambia algo (un giro, los colores, el tamano).
// Se carga solo al pedir el 3D (ui/Cuerpo3D.jsx).
// Ejes del modelo: z hacia arriba, el frente mira a -y, la derecha de la persona es -x.

// El orden de los grupos en el archivo: los trece del mapa (logica/calculos.js, GRUPOS), los musculos que no cuentan series, los huesos
// que se ven y la piel (la cabeza, las manos y los pies)
export const GRUPOS_3D = ['pectoral', 'espalda', 'deltoides', 'cuadriceps', 'gluteo', 'isquiotibiales', 'biceps', 'triceps', 'abdominales', 'gemelo', 'antebrazo', 'aductores', 'lumbares', 'neutro', 'hueso', 'piel'];

// Un color de la hoja de estilos (rgb(), rgba() o color(srgb ...)) -> [r, g, b, a] de 0 a 1
export function leerColor(css) {
  const m = String(css).match(/-?[\d.]+(?:e-?\d+)?%?/g);
  if (!m || m.length < 3) return [0.5, 0.5, 0.5, 1];
  const srgb = /^color\(/.test(css);
  const n = m.map((x, i) => (x.endsWith('%') ? parseFloat(x) / 100 : i < 3 && !srgb ? parseFloat(x) / 255 : parseFloat(x)));
  return [n[0], n[1], n[2], n.length > 3 ? n[3] : 1];
}

// El archivo, del movil si ya se bajo una vez (su propia cache: vale sin conexion) o de la red, y descomprimido
const CACHE = 'fbe-cuerpo3d-1';
let pedida = null;
export function cargarFigura(url) {
  if (!pedida) pedida = (async () => {
    if (typeof DecompressionStream !== 'function') throw new Error('figura: sin descompresion');
    let c = null, r = null;
    try { c = await caches.open(CACHE); r = await c.match(url); } catch { c = null; }
    if (!r) {
      r = await fetch(url);
      if (!r.ok) throw new Error(`figura: ${r.status}`);
      try { await c?.put(url, r.clone()); } catch { /* sin sitio: la proxima vez, de la red */ }
    }
    return leerFigura(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  })().catch((e) => { pedida = null; throw e; });
  return pedida;
}

// El archivo ya descomprimido -> { pos (Float32, centrado y a escala 1 = alto/2), nor, gru (Uint8 por vertice), ind (Uint16), grupos }
export function leerFigura(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x44334246 || dv.getUint8(4) !== 1) throw new Error('figura: formato');
  const ng = dv.getUint8(5);
  const min = [dv.getFloat32(8, true), dv.getFloat32(12, true), dv.getFloat32(16, true)], paso = dv.getFloat32(20, true);
  const cab = []; let nv = 0, nt = 0;
  for (let g = 0; g < ng; g++) { const v = dv.getUint32(24 + g * 8, true), t = dv.getUint32(28 + g * 8, true); cab.push([v, t, nv, nt]); nv += v; nt += t; }
  if (nv > 65535) throw new Error('figura: vertices');
  const q = new Int32Array(nv * 3), ind = new Uint16Array(nt * 3), gru = new Uint8Array(nv);
  let o = 24 + ng * 8;
  const u16 = () => { const v = dv.getUint16(o, true); o += 2; return (v >>> 1) ^ -(v & 1); };
  cab.forEach(([v, t, v0, t0], g) => {
    for (let k = 0; k < 3; k++) { let a = 0; for (let i = 0; i < v; i++) { a += u16(); q[(v0 + i) * 3 + k] = a; } }
    let a = 0; for (let i = 0; i < t * 3; i++) { a += u16(); ind[t0 * 3 + i] = v0 + a; }
    gru.fill(g, v0, v0 + v);
  });
  // a milimetros, y de ahi a una caja centrada (el alto entero mide 2)
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < nv * 3; i++) { const k = i % 3; if (q[i] < mn[k]) mn[k] = q[i]; if (q[i] > mx[k]) mx[k] = q[i]; }
  const esc = 2 / (mx[2] - mn[2]), c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
  const pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv * 3; i++) pos[i] = (q[i] - c[i % 3]) * esc;
  // normales: la suma de las de sus caras (pesa mas la cara grande)
  const nor = new Float32Array(nv * 3);
  for (let t = 0; t < ind.length; t += 3) {
    const a = ind[t] * 3, b = ind[t + 1] * 3, d = ind[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[d] - pos[a], vy = pos[d + 1] - pos[a + 1], vz = pos[d + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const j of [a, b, d]) { nor[j] += nx; nor[j + 1] += ny; nor[j + 2] += nz; }
  }
  for (let i = 0; i < nv * 3; i += 3) { const m = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= m; nor[i + 1] /= m; nor[i + 2] /= m; }
  return { pos, nor, gru, ind, grupos: ng, ancho: (mx[0] - mn[0]) * esc, fondo: (mx[1] - mn[1]) * esc, mmPorUnidad: paso / esc };
}

const VS = `attribute vec3 p; attribute vec3 n; attribute float g;
uniform mat3 r; uniform vec2 e; uniform vec3 c[16]; uniform float s;
varying vec3 vn; varying vec3 vc; varying float vs;
void main() { vec3 q = r * p; vn = r * n; int i = int(g + .5); vc = c[i]; vs = abs(g - s) < .5 ? 1. : 0.;
  gl_Position = vec4(q.x * e.x, q.y * e.y, -q.z * .45, 1.); }`;
const FS = `precision mediump float; varying vec3 vn; varying vec3 vc; varying float vs; uniform vec3 l;
void main() { vec3 n = normalize(vn); float cara = gl_FrontFacing ? 1. : -1.; n *= cara;
  float k = max(dot(n, normalize(vec3(-.4, .55, .75))), 0.), f = .5 + .5 * n.y, b = pow(1. - max(n.z, 0.), 3.);
  vec3 col = vc * (.36 + .5 * k + .2 * f) + l * b * .22 + vs * .09;
  if (cara < 0.) col *= .55;
  gl_FragColor = vec4(col, 1.); }`;

// Un visor sobre un <canvas>. colores: Float32Array de grupos × 3 (0 a 1). Devuelve { giro, girar, colorear, elegir, grupoEn, medir, pintar, soltar }
export function crearVisor(canvas, fig, { colores, luz = [1, 1, 1], giro = 0, cabeceo = 0.06 } = {}) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const buf = (datos, nombre, n) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, nombre); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 0, 0); return b; };
  const bs = [buf(fig.pos, 'p', 3), buf(fig.nor, 'n', 3), buf(new Float32Array(fig.gru), 'g', 1)];
  const bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, fig.ind, gl.STATIC_DRAW);
  const U = (n) => gl.getUniformLocation(pr, n);
  gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
  let col = new Float32Array(48), elegido = -1, pedido = 0, vivo = true, R = null;
  const est = { giro, cabeceo };
  const matriz = () => {
    const cy = Math.cos(est.giro), sy = Math.sin(est.giro), cx = Math.cos(est.cabeceo), sx = Math.sin(est.cabeceo);
    // del modelo (z arriba, frente a -y) a la vista (x derecha, y arriba, z hacia quien mira), girado sobre la vertical y cabeceado
    // modelo -> mundo: X = x, Y = z, Z = -y ; giro sobre Y ; cabeceo sobre X
    const m = [cy, 0, sy, 0, 1, 0, -sy, 0, cy];                       // giro sobre Y (filas)
    const b = [1, 0, 0, 0, 0, 1, 0, -1, 0];                            // base: (x, z, -y)
    const c = [1, 0, 0, 0, cx, -sx, 0, sx, cx];                        // cabeceo
    const mul = (A, B) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return o; };
    return mul(c, mul(m, b));
  };
  const pintar = () => {
    pedido = 0; if (!vivo) return;
    const w = canvas.width, h = canvas.height; gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    R = matriz();
    // (uniformMatrix3fv va por columnas)
    gl.uniformMatrix3fv(U('r'), false, new Float32Array([R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]));
    // la figura entera cabe a lo alto (mide 2) con un poco de aire; a lo ancho, lo que de la proporcion
    const ey = 0.94, ex = ey * h / w;
    gl.uniform2f(U('e'), ex, ey); gl.uniform3fv(U('c[0]'), col); gl.uniform3fv(U('l'), luz); gl.uniform1f(U('s'), elegido);
    gl.drawElements(gl.TRIANGLES, fig.ind.length, gl.UNSIGNED_SHORT, 0);
  };
  const pedir = () => { if (!pedido && vivo) pedido = requestAnimationFrame(pintar); };
  // que grupo hay en un punto del lienzo (x, y de 0 a 1 desde arriba a la izquierda), o -1
  const grupoEn = (x, y) => {
    if (!R) R = matriz();
    const w = canvas.width, h = canvas.height, ey = 0.94, ex = ey * h / w;
    const qx = (x * 2 - 1) / ex, qy = (1 - y * 2) / ey;   // en la vista
    // el rayo va a lo largo de z de la vista: se buscan los triangulos que lo cruzan y gana el mas cercano (z mayor)
    const P = fig.pos; let mejor = -1, zm = -1e9;
    const X = (i) => R[0] * P[i] + R[1] * P[i + 1] + R[2] * P[i + 2], Y = (i) => R[3] * P[i] + R[4] * P[i + 1] + R[5] * P[i + 2], Z = (i) => R[6] * P[i] + R[7] * P[i + 1] + R[8] * P[i + 2];
    for (let t = 0; t < fig.ind.length; t += 3) {
      const a = fig.ind[t] * 3, b = fig.ind[t + 1] * 3, c = fig.ind[t + 2] * 3;
      const x0 = X(a), y0 = Y(a), x1 = X(b), y1 = Y(b), x2 = X(c), y2 = Y(c);
      if ((x0 < qx && x1 < qx && x2 < qx) || (x0 > qx && x1 > qx && x2 > qx) || (y0 < qy && y1 < qy && y2 < qy) || (y0 > qy && y1 > qy && y2 > qy)) continue;
      const ar = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (!ar) continue;
      const w0 = ((x1 - qx) * (y2 - qy) - (x2 - qx) * (y1 - qy)) / ar, w1 = ((x2 - qx) * (y0 - qy) - (x0 - qx) * (y2 - qy)) / ar, w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const z = w0 * Z(a) + w1 * Z(b) + w2 * Z(c);
      if (z > zm) { zm = z; mejor = fig.gru[fig.ind[t]]; }
    }
    return mejor;
  };
  const api = {
    get giro() { return est.giro; },
    girar(g, c = est.cabeceo) { est.giro = g; est.cabeceo = Math.max(-0.35, Math.min(0.35, c)); pedir(); },
    colorear(c, l) { col.set(c.subarray(0, Math.min(c.length, 48))); if (l) luz = l; pedir(); },
    elegir(g) { elegido = g == null ? -1 : g; pedir(); },
    grupoEn,
    medir(ancho, alto, dpr = 1) { const w = Math.max(1, Math.round(ancho * dpr)), h = Math.max(1, Math.round(alto * dpr)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } pedir(); },
    pintar,
    soltar() { vivo = false; cancelAnimationFrame(pedido); bs.forEach((b) => gl.deleteBuffer(b)); gl.deleteBuffer(bi); gl.deleteProgram(pr); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
  if (colores) col.set(colores.subarray(0, Math.min(colores.length, 48)));
  return api;
}
