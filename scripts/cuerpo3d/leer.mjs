import { readFileSync, readdirSync } from 'node:fs';
export function piezas(selTsv = process.env.FBE_SEL || 'sel.tsv') {
  const sel = new Map(readFileSync(selTsv, 'utf8').trim().split('\n').map((l) => { const [id, g, n] = l.split('\t'); return [id, { g, n }]; }));
  const out = [];
  for (const f of readdirSync('piezas').filter((x) => x.endsWith('.bin'))) {
    const id = f.replace('.bin', ''); const b = readFileSync(`piezas/${f}`);
    const nv = b.readUInt32LE(0), nt = b.readUInt32LE(4);
    const P = new Float32Array(b.buffer.slice(b.byteOffset + 8, b.byteOffset + 8 + nv * 12));
    const I = new Uint32Array(b.buffer.slice(b.byteOffset + 8 + nv * 12, b.byteOffset + 8 + nv * 12 + nt * 12));
    if (id.startsWith('PIEL_')) out.push({ id, g: 'piel', n: id, P, I }); else if (!/platysma/i.test(sel.get(id).n)) out.push({ id, ...sel.get(id), P, I });
  }
  return out;
}
