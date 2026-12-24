// En qué municipio y provincia cae un punto (límites del IGN, paquete es-atlas, MIT) y de qué municipio habla un nombre.
// GEO=<carpeta con municipalities.json de es-atlas> (npm pack es-atlas)
import { readFileSync } from 'node:fs';
const t = JSON.parse(readFileSync(`${process.env.GEO}/municipalities.json`, 'utf8'));
const { scale: [kx, ky], translate: [tx, ty] } = t.transform || { scale: [1, 1], translate: [0, 0] };
const arcos = t.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => (t.transform ? [(x += dx) * kx + tx, (y += dy) * ky + ty] : [dx, dy])); });
const anillo = (ids) => ids.flatMap((i, n) => { const a = i < 0 ? [...arcos[~i]].reverse() : arcos[i]; return n ? a.slice(1) : a; });
export const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const PROVINCIAS = { '01': 'Álava', '02': 'Albacete', '03': 'Alicante', '04': 'Almería', '05': 'Ávila', '06': 'Badajoz', '07': 'Baleares', '08': 'Barcelona', '09': 'Burgos', 10: 'Cáceres', 11: 'Cádiz', 12: 'Castellón', 13: 'Ciudad Real', 14: 'Córdoba', 15: 'A Coruña', 16: 'Cuenca', 17: 'Girona', 18: 'Granada', 19: 'Guadalajara', 20: 'Gipuzkoa', 21: 'Huelva', 22: 'Huesca', 23: 'Jaén', 24: 'León', 25: 'Lleida', 26: 'La Rioja', 27: 'Lugo', 28: 'Madrid', 29: 'Málaga', 30: 'Murcia', 31: 'Navarra', 32: 'Ourense', 33: 'Asturias', 34: 'Palencia', 35: 'Las Palmas', 36: 'Pontevedra', 37: 'Salamanca', 38: 'Santa Cruz de Tenerife', 39: 'Cantabria', 40: 'Segovia', 41: 'Sevilla', 42: 'Soria', 43: 'Tarragona', 44: 'Teruel', 45: 'Toledo', 46: 'Valencia', 47: 'Valladolid', 48: 'Bizkaia', 49: 'Zamora', 50: 'Zaragoza', 51: 'Ceuta', 52: 'Melilla' };
// El nombre de siempre de los que la lista oficial da en dos lenguas o con el artículo detrás
const CORTO = { '01059': 'Vitoria', '03014': 'Alicante', '03065': 'Elche', '12040': 'Castellón de la Plana', '20069': 'San Sebastián', '31201': 'Pamplona', '46250': 'Valencia', '03009': 'Alcoy', '46220': 'Sagunto', '48020': 'Bilbao', '07040': 'Palma', '12135': 'Vila-real', '03122': 'San Vicente del Raspeig', '46244': 'Torrent', '03082': 'Jávea', '03139': 'Villajoyosa', '46131': 'Gandia' };
const bonito = (id, n) => { if (CORTO[id]) return CORTO[id]; const p = n.split('/').at(id.startsWith('48') || id.startsWith('20') || id.startsWith('31') || id.startsWith('01') ? 0 : -1).trim(); const m = /^(.*),\s*(El|La|Los|Las|L'|Les|O|A|Os|As|Els|Sa|Ses|Es)$/i.exec(p); return m ? (m[2].endsWith("'") ? `${m[2]}${m[1]}` : `${m[2]} ${m[1]}`) : p; };
export const MUNICIPIOS = [];
for (const g of t.objects.municipalities.geometries) {
  if (!g.arcs?.length || !PROVINCIAS[g.id.slice(0, 2)]) continue;
  const pol = (g.type === 'Polygon' ? [g.arcs] : g.arcs).map((p) => p.map(anillo));
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pol) for (const [x, y] of p[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  MUNICIPIOS.push({ id: g.id, nombre: bonito(g.id, g.properties.name), oficial: g.properties.name, prov: g.id.slice(0, 2), caja: [x0, y0, x1, y1], pol });
}
const celdas = new Map(); const K = 0.25, celda = (x, y) => `${Math.floor(x / K)},${Math.floor(y / K)}`;
for (const m of MUNICIPIOS) for (let x = Math.floor(m.caja[0] / K); x <= Math.floor(m.caja[2] / K); x++) for (let y = Math.floor(m.caja[1] / K); y <= Math.floor(m.caja[3] / K); y++) { const c = `${x},${y}`; if (!celdas.has(c)) celdas.set(c, []); celdas.get(c).push(m); }
const dentro = (r, x, y) => { let s = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s = !s; } return s; };
export function municipioDe(lon, lat) {
  const cand = celdas.get(celda(lon, lat)) || [];
  for (const m of cand) if (lon >= m.caja[0] && lon <= m.caja[2] && lat >= m.caja[1] && lat <= m.caja[3] && m.pol.some((p) => dentro(p[0], lon, lat) && !p.slice(1).some((h) => dentro(h, lon, lat)))) return m;
  // (en la costa o en un puerto, el más cercano a menos de 2 km)
  let mejor = null, d0 = 0.0004;
  for (const m of cand) for (const p of m.pol) for (const [x, y] of p[0]) { const d = (x - lon) ** 2 * 0.6 + (y - lat) ** 2; if (d < d0) { d0 = d; mejor = m; } }
  return mejor;
}
const ALIAS = { '11015': ['chiclana'], '15030': ['la coruna', 'coruna'], '17079': ['gerona'], '25120': ['lerida'], '20069': ['san sebastian', 'donostia', 'donostia san sebastian'], '32054': ['orense'], '01059': ['vitoria', 'gasteiz', 'vitoria gasteiz'], '07040': ['palma de mallorca', 'mallorca'], '38023': ['la laguna'], '12040': ['castellon', 'castellon de la plana'], '08101': ['hospitalet', 'hospitalet de llobregat'], '11020': ['jerez'], '35016': ['las palmas', 'las palmas de g c'], '31201': ['pamplona', 'iruna', 'pamplona iruna'], '38038': ['santa cruz'], '07026': ['ibiza', 'eivissa'], '03065': ['elche', 'elx'], '03014': ['alicante', 'alacant'], '46250': ['valencia'], '11012': ['cadiz'], '03047': ['calpe', 'calp'], '02081': ['villarobledo', 'villarrobledo'], '48046': ['gernika', 'guernica'], '01036': ['llodio', 'laudio'], '20055': ['mondragon', 'arrasate'], '31097': ['estella', 'lizarra'], '46131': ['gandia'], '03063': ['denia'], '46220': ['sagunto', 'puerto de sagunto'] };
const porNombre = new Map();
for (const m of MUNICIPIOS) for (const n of new Set([norm(m.nombre), ...m.oficial.split('/').map(norm), norm(m.nombre).replace(/^(el|la|los|las|l|les|o|a|els|sa|es) /, ''), ...(ALIAS[m.id] || [])])) { if (!porNombre.has(n)) porNombre.set(n, []); porNombre.get(n).push(m); }
// Por nombre, dentro de la provincia si se sabe (dos primeras cifras del código postal)
export function municipioLlamado(nombre, prov = null) {
  const xs = (porNombre.get(norm(nombre)) || []).filter((m) => !prov || m.prov === prov);
  return xs.length === 1 || (xs.length && prov) ? xs[0] : null;
}
export const provinciaDeCP = (cp) => { const m = /^(\d{2})\d{3}$/.exec(String(cp || '').trim()); return m && PROVINCIAS[m[1]] ? m[1] : null; };
