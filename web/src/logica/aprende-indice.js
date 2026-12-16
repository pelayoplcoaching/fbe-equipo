// (App Store, 15/12/2026) Lo de «Aprende» para el buscador del iPhone y el glosario en la búsqueda. Aparte de
// logica/aprende-ruta.js, que se carga al abrir la app (para los enlaces); esto solo lo pide la pantalla de Aprende.
import { CLAVE, rutaDe } from './aprende-ruta.js';

// Lo que va al buscador del iPhone desde «Aprende»: las guías, las fichas de técnica y las palabras del glosario (nada
// personal: lo mismo que ve cualquiera de su equipo). Como mucho 300: primero las guías, luego el glosario, luego las fichas
const llano = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function itemsAprende({ guias = [], fichas = [], glosario = [] } = {}) {
  const items = [], vistos = new Set();
  const poner = (x) => { if (items.length < 300 && !vistos.has(x.id)) { vistos.add(x.id); items.push(x); } };
  for (const g of guias) if (g?.clave && g?.titulo && CLAVE.test(g.clave)) poner({ id: `guia-${g.clave}`, titulo: String(g.titulo).slice(0, 80), texto: String(g.subtitulo || '').slice(0, 200), ruta: rutaDe('guia', g.clave), claves: ['Aprende', 'Guía'] });
  for (const t of glosario) {
    // (el glosario de los apuntes: [término, definición])
    const [nombre, def] = Array.isArray(t) ? [String(t[0] || '').trim(), t[1]] : [String(t?.termino || t?.titulo || '').trim(), t?.definicion || t?.x];
    if (nombre.length < 2) continue;
    poner({ id: `termino-${llano(nombre).replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`, titulo: nombre.slice(0, 60), texto: String(def || '').slice(0, 200), ruta: rutaDe('buscar', nombre), claves: ['Aprende', 'Glosario'] });
  }
  for (const f of fichas) if (f?.id && f?.nombre && /^[A-Za-z0-9-]{1,40}$/.test(String(f.id))) poner({ id: `ficha-${f.id}`, titulo: String(f.nombre).slice(0, 80), texto: 'Ficha de técnica', ruta: rutaDe('ficha', f.id), claves: ['Aprende', 'Técnica'] });
  return items.filter((x) => x.ruta.length < 120);
}

// Las palabras del glosario que casan con lo buscado (sin tildes; primero las que empiezan así), como mucho tres
export function glosarioBuscado(glosario = [], q = '') {
  const b = llano(q).trim();
  if (b.length < 2) return [];
  const casan = glosario.filter(([t, x]) => llano(t).includes(b) || (b.length >= 4 && llano(x).includes(b)));
  return casan.sort((a, c) => Number(!llano(a[0]).startsWith(b)) - Number(!llano(c[0]).startsWith(b))).slice(0, 3);
}
