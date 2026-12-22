// Etapa 1: cada pieza (STL binario) -> soldar vertices -> simplificar a un tamano medio -> piezas/<id>.bin (Float32 xyz + Uint32 indices).
// Borra el STL al acabar bien (son descargas propias, pesan mucho). Uso: node reducir.mjs <dirStl> <sel.tsv>
import { readFileSync, writeFileSync, existsSync, unlinkSync, readdirSync } from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;
const [dir, selTsv] = process.argv.slice(2);
const sel = new Map(readFileSync(selTsv, 'utf8').trim().split('\n').map((l) => { const [id, g, n] = l.split('\t'); return [id, { g, n }]; }));
const info = existsSync('piezas/info.json') ? JSON.parse(readFileSync('piezas/info.json', 'utf8')) : {};
let hechas = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.stl'))) {
  const id = f.replace('.stl', '');
  if (!sel.has(id)) continue;
  const b = readFileSync(`${dir}/${f}`);
  const nt = b.readUInt32LE(80);
  if (b.length < 84 + nt * 50) { console.log('corto', id); continue; }
  // soldar
  const mapa = new Map(); const pos = []; const idx = new Uint32Array(nt * 3);
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  for (let t = 0; t < nt; t++) {
    const o = 84 + t * 50 + 12;
    for (let k = 0; k < 3; k++) {
      const a = dv.getUint32(o + k * 12, true), c = dv.getUint32(o + k * 12 + 4, true), d = dv.getUint32(o + k * 12 + 8, true);
      const key = a * 4294967296 + c + ':' + d;   // (a,c) en un numero (53 bits no bastan del todo: se anade d aparte)
      let i = mapa.get(key);
      if (i === undefined) { i = pos.length / 3; mapa.set(key, i); pos.push(dv.getFloat32(o + k * 12, true), dv.getFloat32(o + k * 12 + 4, true), dv.getFloat32(o + k * 12 + 8, true)); }
      idx[t * 3 + k] = i;
    }
  }
  const P = new Float32Array(pos);
  const objetivo = Math.max(200, Math.min(6000, Math.round(nt * 0.06)));
  const [I2] = MeshoptSimplifier.simplify(idx, P, 3, Math.min(idx.length, objetivo * 3), 0.02, []);
  // compactar vertices usados
  const usa = new Map(); const P2 = []; const I3 = new Uint32Array(I2.length);
  for (let i = 0; i < I2.length; i++) { let j = usa.get(I2[i]); if (j === undefined) { j = P2.length / 3; usa.set(I2[i], j); P2.push(P[I2[i] * 3], P[I2[i] * 3 + 1], P[I2[i] * 3 + 2]); } I3[i] = j; }
  const cab = new Uint32Array([P2.length / 3, I3.length / 3]);
  writeFileSync(`piezas/${id}.bin`, Buffer.concat([Buffer.from(cab.buffer), Buffer.from(new Float32Array(P2).buffer), Buffer.from(I3.buffer)]));
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P2.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P2[i + k]); mx[k] = Math.max(mx[k], P2[i + k]); }
  info[id] = { g: sel.get(id).g, n: sel.get(id).n, t0: nt, t1: I3.length / 3, v1: P2.length / 3, mn, mx };
  unlinkSync(`${dir}/${f}`);
  hechas++;
  if (hechas % 25 === 0) writeFileSync('piezas/info.json', JSON.stringify(info));
}
writeFileSync('piezas/info.json', JSON.stringify(info));
const tot = Object.values(info).reduce((a, x) => [a[0] + x.t0, a[1] + x.t1], [0, 0]);
console.log('hechas ahora', hechas, 'total piezas', Object.keys(info).length, 'tri antes', tot[0], 'tri despues', tot[1]);
