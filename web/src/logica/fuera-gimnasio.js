// (25/12/2026, encargo de Pelayo) Dónde entrenar fuera, sin gimnasio: los parques con barras, las zonas de ejercicio al aire libre y las
// pistas de atletismo de España, de OpenStreetMap (scripts/gimnasios/parques.mjs → web/gimnasios/fuera-<fecha>.json). Se busca por el
// pueblo, el parque o la calle, en el propio móvil, o por distancia (logica/cerca.js).
import { normal } from './busqueda.js';

const palabras = (t) => normal(t).split(/[^a-z0-9]+/).filter(Boolean);
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'en', 'y', 'a', 'les', 'els', 'l', 'd', 'calle', 'parque']);
export const CLASES_FUERA = { b: 'Con barras', e: 'Con aparatos', p: 'Pista de atletismo' };

// Del archivo → { fecha, sitios: [{ clase, nombre, calle, municipio, provincia, lat, lon, entera, tartan, cole, luz }] }
export function abrirFuera(x) {
  const sitios = x.s.map(([clase, m, nombre, calle, lat, lon, marcas = '']) => {
    const [municipio, pr] = x.municipios[m], provincia = x.provincias[pr];
    return { clase, nombre, calle, municipio, provincia, lat, lon, entera: marcas.includes('v'), tartan: marcas.includes('t'), cole: marcas.includes('c'), luz: marcas.includes('l'), _m: palabras(municipio), _s: palabras(`${nombre} ${calle}`), _p: palabras(provincia) };
  });
  return { fecha: x.fecha, sitios };
}
// clases: ['b', 'e'] o ['p']. Todas las palabras tienen que empezar alguna del sitio, la calle, el municipio o la provincia. Delante, los del
// municipio que ha escrito; después, los que tienen barras (o la vuelta entera) y los que tienen nombre → [sitios], con .total y .conBarras
export function buscarFuera(x, q, clases, { max = 40 } = {}) {
  const todas = palabras(q); let fichas = todas.filter((w) => !VACIAS.has(w)); if (!fichas.length) fichas = todas;
  const out = [];
  if (fichas.length) for (const s of x.sitios) {
    if (!clases.includes(s.clase)) continue;
    let nota = 0, bien = true;
    for (const f of fichas) {
      const en = (xs, exacta, empieza) => (xs.includes(f) ? exacta : f.length > 2 && xs.some((w) => w.startsWith(f)) ? empieza : 0), p = Math.max(en(s._m, 9, 6), en(s._s, 7, 5), en(s._p, 3, 2));
      if (!p) { bien = false; break; } nota += p;
    }
    if (!bien) continue;
    if (s._m.every((w) => VACIAS.has(w) || fichas.includes(w))) nota += 4;
    out.push([nota, (s.clase === 'b' || s.entera ? 2 : 0) + (s.nombre ? 1 : 0), s]);
  }
  const xs = out.sort((a, b) => b[0] - a[0] || a[2].municipio.localeCompare(b[2].municipio, 'es') || b[1] - a[1] || (a[2].nombre || a[2].calle).localeCompare(b[2].nombre || b[2].calle, 'es')).slice(0, max).map(([, , s]) => s);
  xs.total = out.length; xs.conBarras = out.filter(([, , s]) => s.clase === 'b').length;
  return xs;
}
const SIN_NOMBRE = { b: 'Barras al aire libre', e: 'Zona de ejercicio', p: 'Pista de atletismo' };
export const tituloFuera = (s) => s.nombre || (s.calle && s.clase !== 'p' ? s.calle : SIN_NOMBRE[s.clase]);
export const dondeFuera = (s) => [s.calle && s.calle !== tituloFuera(s) ? s.calle : '', normal(s.municipio) === normal(s.provincia) ? s.municipio : `${s.municipio} (${s.provincia})`].filter(Boolean).join(', ');
// Lo que se sabe de él (lo que no dice el mapa, no se dice)
export const queTiene = (s) => [s.clase === 'b' && 'Barras', s.entera && 'Vuelta de unos 400 m', s.tartan && 'Tartán', s.luz && 'Con luz', s.cole && 'De un centro de enseñanza'].filter(Boolean);
export const enMapaFuera = (s) => `https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lon}`;
