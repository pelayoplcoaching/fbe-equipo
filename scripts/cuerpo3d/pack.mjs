// Etapa 3: la figura final en un solo archivo. node pack.mjs <objetivo> <salida>
// Formato (despues de descomprimir gzip), little-endian:
//   'FB3D', u8 version (1), u8 grupos, u16 bits; f32 minX, minY, minZ, paso (mm por unidad)
//   por grupo: u32 vertices, u32 triangulos
//   por grupo: X, Y, Z (u16 por vertice: diferencia con el anterior, en zigzag) e indices (u16 por indice, igual)
import { writeFileSync } from 'node:fs';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { MeshoptEncoder } from 'meshoptimizer';
import { construir } from './final.mjs';
import { pintar } from './pinta.mjs';
await MeshoptEncoder.ready;
export const ORDEN = ['pectoral', 'espalda', 'deltoides', 'cuadriceps', 'gluteo', 'isquiotibiales', 'biceps', 'triceps', 'abdominales', 'gemelo', 'antebrazo', 'aductores', 'lumbares', 'n_musculo', 'hueso', 'piel'];
const BITS = 13;
const r = construir(Number(process.argv[2] || 52000));
let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
for (const p of r.ps) for (let i = 0; i < p.P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p.P[i + k]); mx[k] = Math.max(mx[k], p.P[i + k]); }
const paso = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / ((1 << BITS) - 1);
const zz = (d) => ((d << 1) ^ (d >> 31)) & 0xffff;
const grupos = ORDEN.map((g) => {
  const ps = r.ps.filter((p) => p.g === g);
  // juntar las piezas del grupo, cuantizar y soldar lo que cae en el mismo punto dentro de cada pieza
  const Q = []; const I = [];
  for (const p of ps) {
    const base = Q.length / 3;
    for (let i = 0; i < p.P.length; i += 3) Q.push(Math.round((p.P[i] - mn[0]) / paso), Math.round((p.P[i + 1] - mn[1]) / paso), Math.round((p.P[i + 2] - mn[2]) / paso));
    for (const i of p.I) I.push(base + i);
  }
  // sin triangulos degenerados tras cuantizar
  const I2 = []; for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; const ig = (u, v) => Q[u * 3] === Q[v * 3] && Q[u * 3 + 1] === Q[v * 3 + 1] && Q[u * 3 + 2] === Q[v * 3 + 2]; if (!ig(a, b) && !ig(b, c) && !ig(a, c)) I2.push(a, b, c); }
  // (reorderMesh ordena los triangulos para que los indices vecinos se parezcan y renumera los vertices en ese orden: lo hace en el propio array)
  const I3 = new Uint32Array(I2);
  const [remap, unicos] = MeshoptEncoder.reorderMesh(I3, true, false);
  const Q2 = new Int32Array(unicos * 3); for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) { Q2[remap[i] * 3] = Q[i * 3]; Q2[remap[i] * 3 + 1] = Q[i * 3 + 1]; Q2[remap[i] * 3 + 2] = Q[i * 3 + 2]; }
  return { g, nv: unicos, nt: I3.length / 3, Q: Q2, I: I3 };
});
for (const G of grupos) if (G.nv > 65535) throw new Error('grupo con demasiados vertices: ' + G.g);
const partes = [];
const cab = Buffer.alloc(8 + 16 + grupos.length * 8); cab.write('FB3D', 0, 'latin1'); cab[4] = 1; cab[5] = grupos.length; cab.writeUInt16LE(BITS, 6);
cab.writeFloatLE(mn[0], 8); cab.writeFloatLE(mn[1], 12); cab.writeFloatLE(mn[2], 16); cab.writeFloatLE(paso, 20);
grupos.forEach((G, n) => { cab.writeUInt32LE(G.nv, 24 + n * 8); cab.writeUInt32LE(G.nt, 28 + n * 8); });
partes.push(cab);
for (const G of grupos) {
  for (let k = 0; k < 3; k++) { const a = new Uint16Array(G.nv); let ant = 0; for (let i = 0; i < G.nv; i++) { const v = G.Q[i * 3 + k]; a[i] = zz(v - ant); ant = v; } partes.push(Buffer.from(a.buffer)); }
  const a = new Uint16Array(G.nt * 3); let ant = 0; for (let i = 0; i < a.length; i++) { a[i] = zz(G.I[i] - ant); ant = G.I[i]; } partes.push(Buffer.from(a.buffer));
}
const crudo = Buffer.concat(partes); const gz = gzipSync(crudo, { level: 9 });
const salida = process.argv[3] || 'cuerpo3d.bin';
writeFileSync(salida, gz); writeFileSync(salida + '.crudo', crudo);
console.log('grupos', grupos.map((G) => `${G.g}:${G.nt}`).join(' '));
console.log('vertices', grupos.reduce((s, G) => s + G.nv, 0), 'triangulos', grupos.reduce((s, G) => s + G.nt, 0), 'crudo', crudo.length, 'gzip', gz.length, 'brotli', brotliCompressSync(crudo).length, 'paso mm', paso.toFixed(3), 'min', mn.map((x) => x.toFixed(1)), 'max', mx.map((x) => x.toFixed(1)));
