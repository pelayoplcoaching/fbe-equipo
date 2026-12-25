// (25/12/2026, encargo de Pelayo: «puedes buscar parques cerca de mi o buscar gimnasios cerca de mi») Los sitios de una lista ordenados
// por lo lejos que quedan, en línea recta. Se calcula en el móvil: dónde está la persona no sale de él ni se guarda.
const LEJOS = 50000;   // (a más de 50 km no es «cerca»: las listas son de España)
export const metrosEntre = (a, b) => { const k = Math.PI / 180, x = (b.lon - a.lon) * k * Math.cos(((a.lat + b.lat) / 2) * k), y = (b.lat - a.lat) * k; return Math.hypot(x, y) * 6371000; };
// → [sitio con su «m»], el más cercano primero; .total, cuántos hay a menos de 50 km
export function cercaDe(donde, sitios, { max = 40, vale = null } = {}) {
  const out = [];
  for (const s of sitios) { if (!s.lat || !s.lon || (vale && !vale(s))) continue; const m = metrosEntre(donde, s); if (m <= LEJOS) out.push([m, s]); }
  const xs = out.sort((a, b) => a[0] - b[0]).slice(0, max).map(([m, s]) => ({ ...s, m }));
  xs.total = out.length;
  return xs;
}
// Los gimnasios con un punto del mapa de fiar. En la lista hay algo más de cien con el punto en otro sitio (el de su cadena, o el centro de
// Madrid para uno de Valdemoro): se nota porque su código postal es de otra parte. Esos salen al buscarlos por su nombre, pero no aquí.
//   con tres o más del mismo código, a más de 6 km del punto del medio; con menos, a más de 17 km de todos los de códigos parecidos (2834…)
export function conPuntoFiable(gimnasios) {
  const de = (n) => { const m = new Map(); for (const g of gimnasios) if (g.cp && g.lat) { const k = String(g.cp).slice(0, n); if (!m.has(k)) m.set(k, []); m.get(k).push(g); } return m; };
  const medio = (xs, k) => { const v = xs.map((x) => x[k]).sort((a, b) => a - b); return (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2; };
  const suyos = de(5), parecidos = de(4), raros = new Set();
  for (const [cp, xs] of suyos) {
    if (xs.length >= 3) { const c = { lat: medio(xs, 'lat'), lon: medio(xs, 'lon') }; for (const g of xs) if (metrosEntre(c, g) > 6000) raros.add(g); continue; }
    for (const g of xs) { const otros = parecidos.get(cp.slice(0, 4)).filter((o) => o !== g); if (otros.length >= 3 && otros.every((o) => metrosEntre(o, g) > 17000)) raros.add(g); }
  }
  return gimnasios.filter((g) => g.lat && !raros.has(g));
}
export const aCuanto = (m) => (m < 1000 ? `a ${Math.max(50, Math.round(m / 50) * 50)} m` : `a ${(m < 9950 ? (Math.round(m / 100) / 10).toFixed(1).replace(/\.0$/, '') : String(Math.round(m / 1000))).replace('.', ',')} km`).replace('a 1000 m', 'a 1 km');
