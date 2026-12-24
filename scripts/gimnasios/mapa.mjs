// El mapa de España por provincias, en trazos pequeños para la app (web/src/datos/mapa-provincias.json). Canarias, en su recuadro.
//   GEO=<es-atlas/es> node scripts/gimnasios/mapa.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { PROVINCIAS } from './geo.mjs';
const t = JSON.parse(readFileSync(`${process.env.GEO}/provinces.json`, 'utf8')), { scale: [kx, ky], translate: [tx, ty] } = t.transform;
const arcos = t.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * kx + tx, (y += dy) * ky + ty]); });
const K = Math.cos((40 * Math.PI) / 180), ANCHO = 360;
const ES = 16.2, pasa = ([lon, lat]) => (lat < 30 ? [(lon + 18.3) * K * (ANCHO / ES) * 0.85, (29.45 - lat) * (ANCHO / ES) * 0.85 + 212] : [(lon + 9.4) * K * (ANCHO / ES) * 1.18, (43.85 - lat) * (ANCHO / ES) * 1.18 + 4]);
// Simplificar cada arco una sola vez: así las provincias vecinas siguen encajando
const recta = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; const u = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); };
const poda = (xs, e) => { if (xs.length < 3) return xs; let m = 0, k = 0; for (let i = 1; i < xs.length - 1; i++) { const d = recta(xs[i], xs[0], xs.at(-1)); if (d > m) { m = d; k = i; } } return m > e ? [...poda(xs.slice(0, k + 1), e).slice(0, -1), ...poda(xs.slice(k), e)] : [xs[0], xs.at(-1)]; };
const cerrado = (a) => a.length > 2 && a[0][0] === a.at(-1)[0] && a[0][1] === a.at(-1)[1];
const finos = arcos.map((a) => { const p = a.map(pasa); if (!cerrado(p)) return poda(p, 0.55); const m = Math.floor(p.length / 2); return [...poda(p.slice(0, m + 1), 0.55).slice(0, -1), ...poda(p.slice(m), 0.55)]; });
const anillo = (ids) => ids.flatMap((i, n) => { const a = i < 0 ? [...finos[~i]].reverse() : finos[i]; return n ? a.slice(1) : a; });
const area = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y; }, 0) / 2);
const n1 = (x) => String(Math.round(x * 10) / 10);
const out = {}; let ancho = 0, alto = 0;
for (const g of t.objects.provinces.geometries) {
  if (!PROVINCIAS[g.id]) continue;
  const rs = (g.type === 'Polygon' ? [g.arcs] : g.arcs).map((p) => anillo(p[0])), max = Math.max(...rs.map(area));
  const buenos = rs.filter((r) => area(r) > 1.2 || area(r) === max);
  for (const r of buenos) for (const [x, y] of r) { ancho = Math.max(ancho, x); alto = Math.max(alto, y); }
  let d = buenos.map((r) => `M${r.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L')}Z`).join('');
  // (Ceuta y Melilla no llegan a verse a este tamaño: un punto que se pueda tocar)
  if (max < 4) { const [x, y] = buenos[0][0]; d = `M${n1(x - 3.5)} ${n1(y)}a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0Z`; ancho = Math.max(ancho, x + 4); alto = Math.max(alto, y + 4); }
  out[PROVINCIAS[g.id]] = d;
}
const j = { ancho: Math.ceil(ancho + 2), alto: Math.ceil(alto + 3), provincias: out };
writeFileSync(new URL('../../web/src/datos/mapa-provincias.json', import.meta.url), `${JSON.stringify(j)}\n`);
console.log(j.ancho, j.alto, Object.keys(out).length, JSON.stringify(j).length);
