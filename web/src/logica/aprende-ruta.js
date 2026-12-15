// (App Store, 15/12/2026) Los enlaces de «Aprende»: los que abre el buscador del iPhone (Spotlight) y los que se comparten.
//   #aprende/guia/<clave>[/<sección>]  una guía (y, si viene, esa sección: su número, «sueltas» o «ideas»)
//   #aprende/ficha/<id>                la ficha de técnica de un ejercicio
//   #aprende/buscar/<texto>            «Aprende» con ese texto buscado (las palabras del glosario)
// Fuera de la app (en otro iPhone con la app, el enlace la abre: enlaces universales; si no, la web) se comparte con la
// dirección de la web de los atletas: en la app la dirección es capacitor://, que no vale para nadie más.
export const WEB_ATLETAS = 'https://atletas.fuerzabasadaenevidencia.com/';
const SECCION = /^(\d{1,3}|sueltas|ideas)$/;
const CLAVE = /^[a-z0-9][a-z0-9_-]{0,60}$/;
export function rutaAprende(h) {
  const m = /^#?aprende\/(guia|ficha|buscar)\/(.+)$/.exec(String(h || ''));
  if (!m) return null;
  let resto;
  try { resto = decodeURIComponent(m[2]); } catch { return null; }
  if (m[1] === 'guia') {
    const [clave, seccion] = resto.split('/');
    if (!CLAVE.test(clave)) return null;
    return { tipo: 'guia', valor: clave, seccion: seccion && SECCION.test(seccion) ? (/^\d+$/.test(seccion) ? Number(seccion) : seccion) : null };
  }
  if (m[1] === 'ficha') return /^[A-Za-z0-9-]{1,40}$/.test(resto) ? { tipo: 'ficha', valor: resto, seccion: null } : null;
  const t = resto.replace(/\s+/g, ' ').trim().slice(0, 60);
  return t.length >= 2 ? { tipo: 'buscar', valor: t, seccion: null } : null;
}
export function rutaDe(tipo, valor, seccion = null) {
  if (tipo === 'guia') return `#aprende/guia/${valor}${seccion != null ? `/${seccion}` : ''}`;
  if (tipo === 'ficha') return `#aprende/ficha/${valor}`;
  return `#aprende/buscar/${encodeURIComponent(String(valor || '').trim().slice(0, 60))}`;
}
export function enlaceAprende(tipo, valor, loc = typeof location !== 'undefined' ? location : null) {
  const web = loc && /^https?:$/.test(loc.protocol || '') ? `${loc.origin}${loc.pathname}` : WEB_ATLETAS;
  return `${web}${rutaDe(tipo, valor)}`;
}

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
