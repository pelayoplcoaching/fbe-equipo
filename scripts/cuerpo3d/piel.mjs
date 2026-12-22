// La piel (FMA7163), solo donde hace falta para que la figura no sea una calavera: la cabeza, las manos y los pies.
// Cada zona es lo que cae en la caja de sus huesos (con margen). Las caras de dentro (boca, nariz) las quita despues la etapa de «lo que se ve».
// node piel.mjs <FMA7163.stl>
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
import { piezas } from './leer.mjs';
await MeshoptSimplifier.ready;
const ps = piezas();
const caja = (re, margen, f = () => true) => { let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; let n = 0; for (const p of ps) { if (p.g !== 'hueso' || !re.test(p.n) || !f(p)) continue; n++; for (let i = 0; i < p.P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p.P[i + k]); mx[k] = Math.max(mx[k], p.P[i + k]); } } return { mn: mn.map((x) => x - margen), mx: mx.map((x) => x + margen), n }; };
const der = (p) => /right/i.test(p.n), izq = (p) => /left/i.test(p.n);
const MANO = /scaphoid|lunate|triquetral|pisiform|trapezium|trapezoid|capitate|hamate|metacarpal|phalanx of (right|left) (thumb|index|middle|ring|little) finger|phalanx of (right|left) thumb/i;
const PIE = /calcaneus|talus|navicular|cuboid|cuneiform|metatarsal|toe/i;
const CABEZA = /Frontal bone|parietal bone|Occipital bone|temporal bone|Sphenoid|Ethmoid|maxilla|Mandible|zygomatic bone|nasal bone|lacrimal|Vomer|palatine/i;
const zonas = {
  cabeza: caja(CABEZA, 25), mano_d: caja(MANO, 16, der), mano_i: caja(MANO, 16, izq), pie_d: caja(PIE, 16, der), pie_i: caja(PIE, 16, izq),
};
// la cabeza, desde la barbilla; las manos, desde la muneca (el borde de arriba de los huesos del carpo); los pies, desde el tobillo
const mand = caja(/Mandible/i, 0); zonas.cabeza.mn[2] = mand.mn[2] + 4;
for (const k of ['mano_d', 'mano_i']) zonas[k].mx[2] -= 12;
for (const k of ['pie_d', 'pie_i']) zonas[k].mx[2] -= 10;
console.log(Object.fromEntries(Object.entries(zonas).map(([k, z]) => [k, `${z.n} huesos z ${z.mn[2].toFixed(0)}..${z.mx[2].toFixed(0)} x ${z.mn[0].toFixed(0)}..${z.mx[0].toFixed(0)}`])));
const b = readFileSync(process.argv[2]); const nt = b.readUInt32LE(80); const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
const OBJ = { cabeza: 14000, mano_d: 7000, mano_i: 7000, pie_d: 4500, pie_i: 4500 };
const info = {};
for (const [nombre, z] of Object.entries(zonas)) {
  const mapa = new Map(); const pos = []; const idx = [];
  for (let t = 0; t < nt; t++) {
    const o = 84 + t * 50 + 12; let dentro = true; const v = [];
    for (let k = 0; k < 3 && dentro; k++) { const x = dv.getFloat32(o + k * 12, true), y = dv.getFloat32(o + k * 12 + 4, true), zz = dv.getFloat32(o + k * 12 + 8, true); if (x < z.mn[0] || x > z.mx[0] || y < z.mn[1] || y > z.mx[1] || zz < z.mn[2] || zz > z.mx[2]) dentro = false; v.push(x, y, zz); }
    if (!dentro) continue;
    for (let k = 0; k < 3; k++) { const key = `${dv.getUint32(o + k * 12, true)}:${dv.getUint32(o + k * 12 + 4, true)}:${dv.getUint32(o + k * 12 + 8, true)}`; let i = mapa.get(key); if (i === undefined) { i = pos.length / 3; mapa.set(key, i); pos.push(v[k * 3], v[k * 3 + 1], v[k * 3 + 2]); } idx.push(i); }
  }
  const P = new Float32Array(pos); let I = new Uint32Array(idx);
  // la piel trae dos capas (la de fuera y otra por dentro): se queda la de fuera, que es la parte suelta con la caja mas grande
  { const nv = P.length / 3; const pa = new Int32Array(nv).map((_, i) => i); const f = (x) => { while (pa[x] !== x) { pa[x] = pa[pa[x]]; x = pa[x]; } return x; };
    for (let t = 0; t < I.length; t += 3) { const a = f(I[t]); pa[f(I[t + 1])] = a; pa[f(I[t + 2])] = a; }
    const comp = new Map();
    for (let t = 0; t < I.length; t += 3) { const r = f(I[t]); let c = comp.get(r); if (!c) { c = { r, n: 0, mn: [1e9, 1e9, 1e9], mx: [-1e9, -1e9, -1e9] }; comp.set(r, c); } c.n++; for (const v of [I[t], I[t + 1], I[t + 2]]) for (let k = 0; k < 3; k++) { c.mn[k] = Math.min(c.mn[k], P[v * 3 + k]); c.mx[k] = Math.max(c.mx[k], P[v * 3 + k]); } }
    const l = [...comp.values()].filter((c) => c.n > I.length / 3 * 0.02).map((c) => ({ ...c, d: Math.hypot(c.mx[0] - c.mn[0], c.mx[1] - c.mn[1], c.mx[2] - c.mn[2]) })).sort((a, b2) => b2.d - a.d);
    console.log(nombre, 'capas', l.map((c) => `${c.n}t d${c.d.toFixed(0)}`).join(' '));
    const fuera = l[0].r; const I4 = []; for (let t = 0; t < I.length; t += 3) if (f(I[t]) === fuera) I4.push(I[t], I[t + 1], I[t + 2]); I = new Uint32Array(I4); }
  const [I2] = MeshoptSimplifier.simplify(I, P, 3, Math.min(I.length, OBJ[nombre] * 3), 0.02, []);
  const usa = new Map(); const P2 = []; const I3 = new Uint32Array(I2.length);
  for (let i = 0; i < I2.length; i++) { let j = usa.get(I2[i]); if (j === undefined) { j = P2.length / 3; usa.set(I2[i], j); P2.push(P[I2[i] * 3], P[I2[i] * 3 + 1], P[I2[i] * 3 + 2]); } I3[i] = j; }
  writeFileSync(`piezas/PIEL_${nombre}.bin`, Buffer.concat([Buffer.from(new Uint32Array([P2.length / 3, I3.length / 3]).buffer), Buffer.from(new Float32Array(P2).buffer), Buffer.from(I3.buffer)]));
  info[nombre] = [I.length / 3, I3.length / 3];
}
console.log(JSON.stringify(info));
unlinkSync(process.argv[2]);
