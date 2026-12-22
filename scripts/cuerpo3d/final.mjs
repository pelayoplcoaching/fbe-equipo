// Etapa 2: simplificar cada pieza cerrada a su presupuesto, quitar lo que no se ve desde fuera y dar las piezas finales.
// node final.mjs <ratio> <salida.png>   (ratio: parte de los triangulos de la etapa 1 que se queda cada musculo de grupo)
import { writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
import { piezas } from './leer.mjs';
import { pintar } from './pinta.mjs';
await MeshoptSimplifier.ready;
export const PESO = { hueso: 0.3, n_musculo: 0.42, piel: 1.1 };
const compactar = (P, I) => { const usa = new Map(); const P2 = []; const I2 = new Uint32Array(I.length); for (let i = 0; i < I.length; i++) { let j = usa.get(I[i]); if (j === undefined) { j = P2.length / 3; usa.set(I[i], j); P2.push(P[I[i] * 3], P[I[i] * 3 + 1], P[I[i] * 3 + 2]); } I2[i] = j; } return { P: new Float32Array(P2), I: I2 }; };
export function visibles(ps, { ESC = 1.6, anillos = 1 } = {}) {
  let base = 0; for (const p of ps) { p.base = base; base += p.I.length / 3; }
  const visto = new Uint8Array(base); const C = [0, -100, 815];
  const W = Math.ceil(760 * ESC), H = Math.ceil(1760 * ESC); const zb = new Float32Array(W * H), ib = new Int32Array(W * H);
  const dirs = []; for (const el of [-45, -25, -10, 0, 10, 25, 45]) for (let a = 0; a < 360; a += 12) dirs.push([el, a + (el % 2 ? 6 : 0)]);
  for (const el of [-70, 70]) for (let a = 0; a < 360; a += 30) dirs.push([el, a]); dirs.push([90, 0], [-90, 0]);
  for (const [el, az] of dirs) {
    const e = el * Math.PI / 180, a = az * Math.PI / 180; const f = [Math.cos(e) * Math.sin(a), -Math.cos(e) * Math.cos(a), Math.sin(e)]; let r = [Math.cos(a), Math.sin(a), 0];
    let u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]]; if (Math.abs(el) === 90) { r = [1, 0, 0]; u = [0, el > 0 ? 1 : -1, 0]; }
    zb.fill(-Infinity); ib.fill(-1);
    for (const p of ps) {
      const nv = p.P.length / 3; const X = new Float32Array(nv), Y = new Float32Array(nv), Z = new Float32Array(nv);
      for (let i = 0; i < nv; i++) { const x = p.P[i * 3] - C[0], y = p.P[i * 3 + 1] - C[1], z = p.P[i * 3 + 2] - C[2]; X[i] = (x * r[0] + y * r[1] + z * r[2]) * ESC + W / 2; Y[i] = (x * u[0] + y * u[1] + z * u[2]) * ESC + H / 2; Z[i] = x * f[0] + y * f[1] + z * f[2]; }
      for (let t = 0; t < p.I.length; t += 3) {
        const a0 = p.I[t], a1 = p.I[t + 1], a2 = p.I[t + 2]; const x0 = X[a0], y0 = Y[a0], x1 = X[a1], y1 = Y[a1], x2 = X[a2], y2 = Y[a2];
        const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (area === 0) continue;
        const xa = Math.max(0, Math.floor(Math.min(x0, x1, x2))), xb = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2))), ya = Math.max(0, Math.floor(Math.min(y0, y1, y2))), yb = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)));
        const z0 = Z[a0], z1 = Z[a1], z2 = Z[a2], inv = 1 / area, id = p.base + t / 3;
        for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { const px = x + 0.5, py = y + 0.5; const w0 = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) * inv, w1 = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) * inv, w2 = 1 - w0 - w1; if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue; const z = w0 * z0 + w1 * z1 + w2 * z2, k = y * W + x; if (z > zb[k]) { zb[k] = z; ib[k] = id; } }
      }
    }
    for (let k = 0; k < W * H; k++) if (ib[k] >= 0) visto[ib[k]] = 1;
  }
  return ps.map((p) => {
    const nt = p.I.length / 3; let v = visto.subarray(p.base, p.base + nt);
    for (let n = 0; n < anillos; n++) { const toca = new Uint8Array(p.P.length / 3); for (let t = 0; t < nt; t++) if (v[t]) { toca[p.I[t * 3]] = 1; toca[p.I[t * 3 + 1]] = 1; toca[p.I[t * 3 + 2]] = 1; } const v2 = new Uint8Array(v); for (let t = 0; t < nt; t++) if (!v[t] && (toca[p.I[t * 3]] + toca[p.I[t * 3 + 1]] + toca[p.I[t * 3 + 2]] >= 2)) v2[t] = 1; v = v2; }
    const I = []; for (let t = 0; t < nt; t++) if (v[t]) I.push(p.I[t * 3], p.I[t * 3 + 1], p.I[t * 3 + 2]);
    return { ...p, ...compactar(p.P, new Uint32Array(I)) };
  }).filter((p) => p.I.length);
}
const area = (p) => { let s = 0; for (let t = 0; t < p.I.length; t += 3) { const a = p.I[t] * 3, b = p.I[t + 1] * 3, c = p.I[t + 2] * 3; const ax = p.P[b] - p.P[a], ay = p.P[b + 1] - p.P[a + 1], az = p.P[b + 2] - p.P[a + 2], bx = p.P[c] - p.P[a], by = p.P[c + 1] - p.P[a + 1], bz = p.P[c + 2] - p.P[a + 2]; s += Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2; } return s; };
// Cada pieza, segun su superficie (elevada a 0.8: las pequenas no se quedan en nada) y su clase; k se ajusta para llegar al total
export function construir(objetivo) {
  const base = piezas().map((p) => ({ ...p, a: Math.pow(area(p), 0.8) * (PESO[p.g] || 1) }));
  const hacer = (k) => base.map((p) => {
    const nt = p.I.length / 3; const obj = Math.max(20, Math.round(p.a * k));
    if (obj >= nt) return p;
    const [I2] = MeshoptSimplifier.simplify(p.I, p.P, 3, obj * 3, 0.1, []);
    return { ...p, ...compactar(p.P, I2) };
  });
  let k = objetivo / base.reduce((s, p) => s + p.a, 0), ps = null;
  for (let n = 0; n < 4; n++) { ps = hacer(k); const tot = ps.reduce((s, p) => s + p.I.length / 3, 0); if (Math.abs(tot - objetivo) / objetivo < 0.03) break; k *= objetivo / tot; }
  const antes = ps.reduce((a, p) => a + p.I.length / 3, 0);
  const vis = visibles(ps, { anillos: 2 });
  const g = {}; for (const p of vis) { g[p.g] = (g[p.g] || 0) + p.I.length / 3; }
  return { ps: vis, antes, total: vis.reduce((a, p) => a + p.I.length / 3, 0), vert: vis.reduce((a, p) => a + p.P.length / 3, 0), g };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const r = construir(Number(process.argv[2] || 50000));
  console.log('ratio', process.argv[2], 'cerrado', r.antes, 'visible', r.total, 'vertices', r.vert, JSON.stringify(r.g));
  if (process.argv[3]) writeFileSync(process.argv[3], pintar(r.ps, [0, 55, 180, 235]));
}
