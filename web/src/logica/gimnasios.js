// (24/12/2026, encargo de Pelayo) El directorio de gimnasios: buscar el tuyo, qué hay en él y qué pide cada ejercicio. Las fichas
// (nombre, dirección, horario) salen de datos abiertos y de lo que publica cada cadena (web/gimnasios/, que se baja al buscar);
// el material exacto no lo publica nadie: lo confirma quien entrena allí. Nada de esto cambia la programación: avisa.
import { normal } from './busqueda.js';
import { materialNecesario } from './material.js';

// ---------- Lo que cambia de un gimnasio a otro (lo demás se da por hecho en un gimnasio) ----------
// [clave, nombre, grupo]
export const EQUIPO = [
  ['rack', 'Racks o jaulas', 'libre'], ['trapbar', 'Barra hexagonal', 'libre'], ['safety', 'Safety bar', 'libre'], ['kettlebells', 'Kettlebells', 'libre'], ['banco45', 'Banco a 45 grados', 'libre'],
  ['poleas', 'Poleas', 'guiado'], ['multipower', 'Multipower', 'guiado'], ['prensa', 'Prensa', 'guiado'], ['hack', 'Hack squat', 'guiado'], ['pendulo', 'Péndulo', 'guiado'], ['belt', 'Belt squat', 'guiado'],
  ['legext', 'Leg extension', 'guiado'], ['curl_tumbado', 'Leg curl tumbado', 'guiado'], ['curl_sentado', 'Leg curl sentado', 'guiado'], ['abductora', 'Abductora', 'guiado'], ['aductora', 'Aductora', 'guiado'],
  ['hipthrust', 'Máquina de hip thrust', 'guiado'], ['gemelo', 'Máquina de gemelo', 'guiado'], ['ghd', 'GHD', 'guiado'],
  ['pecdeck', 'Contractora', 'guiado'], ['press', 'Máquina de press', 'guiado'], ['remo_apoyo', 'Remo con apoyo', 'guiado'], ['remo_t', 'Remo en T', 'guiado'], ['asistidas', 'Dominadas asistidas', 'guiado'],
];
export const NOMBRE_EQUIPO = Object.fromEntries(EQUIPO);
export const GRUPOS_EQUIPO = [['libre', 'Peso libre'], ['guiado', 'Máquinas y poleas']];
const CLAVES = new Set(EQUIPO.map(([k]) => k));

// Lo que reconoce cada uno en el nombre de un ejercicio (sin tildes ni mayúsculas)
const PIDE = [
  ['hack', /\bhack\b/], ['pendulo', /pendulum\b|\bpendulo\b/], ['belt', /\bbelt squat\b/], ['prensa', /\bprensa\b/],
  ['multipower', /\bmultipower\b|\bmp\b|\bsmith\b/], ['trapbar', /\btrap bar\b|\bbarra hexagonal\b/], ['safety', /\bsafety\b/],
  ['legext', /\bleg extensions?\b/], ['curl_tumbado', /\bleg curl tumbado\b/], ['curl_sentado', /\bleg curl sentado\b/],
  ['abductora', /\babduccion(es)?( de cadera)? en maquina\b/], ['aductora', /\baduct(or|ora|ores)( de cadera)? en maquina\b|\baduccion(es)? en maquina\b/],
  ['hipthrust', /\bhip thrust en maquina\b/], ['gemelo', /\bgemelos? en maquina\b|\ben maquina inclinada\b|\bsoleo sentado en maquina\b/], ['ghd', /\bglute-?ham\b|\bghd\b/],
  ['pecdeck', /\bpec-?(fly|deck)\b|\bcontractora\b/], ['press', /\bpress (plano|inclinado|declinado|militar)( sentado)? en maquina\b/],
  ['remo_apoyo', /\bremo (con apoyo|unilateral)?.*en maquina\b/], ['remo_t', /\bremo en t\b/], ['asistidas', /\basistid[ao]s en maquina\b/], ['banco45', /\bbanco inclinado 45/],
  ['kettlebells', /\bkettlebells?\b|\bpesas? rusas?\b|(?<!leg )\bswings?\b/],
  ['poleas', /\bpoleas?\b|\bcables?\b|\bjalon\b(?!.*\b(goma|maquina)\b)|\bface pull\b(?!.*\bgoma\b)|\bgironda\b|\bpallof\b|\bkatana\b|\bbayesian\b/],
];
// Lo que pide un ejercicio a un gimnasio → [] si nada que cambie de uno a otro; si no, opciones: vale con tener una
// («Platz sq en Multipower/hack»: [['multipower'], ['hack']])
export function pideAlGimnasio(nombre) {
  const n = normal(nombre || ''); if (!n || (/\bcon gomas?\b/.test(n) && !n.includes('/'))) return [];
  const hay = PIDE.filter(([, re]) => re.test(n)).map(([k]) => k);
  // Si el nombre da a elegir y una de las opciones la hay en cualquier gimnasio («…/con barra/en polea baja»), no pide nada
  const trozos = n.split('/');
  if (hay.length && trozos.length > 1 && trozos.some((t) => /\bbarra\b(?! hexagonal)|\bmancuernas?\b|\bhatfield\b/.test(t) && !PIDE.some(([, re]) => re.test(t)))) return [];
  if (hay.length > 1 && (trozos.length > 1 || /squatp/.test(n))) return hay.map((k) => [k]);
  if (hay.length) return [hay];
  // Una sentadilla con barra pide un rack, y nada más que cambie
  const m = materialNecesario(nombre);
  if (m?.length && m.every((op) => op.includes('rack'))) return [['rack']];
  return [];
}

// ---------- Lo que guarda cada atleta de su gimnasio ----------
export const CLAVE_GIMNASIO = 'gimnasio:mio';
export const LARGO_GIMNASIO = { nombre: 80, ciudad: 60, nota: 200 };
export const KG_MANCUERNAS = [20, 24, 30, 36, 40, 50, 60];
const texto = (x, n) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
export function limpiarGimnasio(x) {
  const g = x && typeof x === 'object' ? x : {};
  const id = /^[a-z0-9][a-z0-9_-]{1,40}$/.test(g.id || '') ? g.id : null;
  const nombre = texto(g.nombre, LARGO_GIMNASIO.nombre);
  if (!nombre) return null;
  const hay = Array.isArray(g.hay) ? EQUIPO.map(([k]) => k).filter((k) => g.hay.includes(k)) : null;
  const kg = Number(g.mancuernas_kg);
  // (el directorio de máquinas) de lo que hay, cuál es: { prensa: 'hammer-linear-leg-press' }
  const maquinas = Object.fromEntries((hay || []).filter((k) => /^[a-z0-9][a-z0-9-]{2,60}$/.test(g.maquinas?.[k] || '')).map((k) => [k, g.maquinas[k]]));
  return { id, nombre, ciudad: texto(g.ciudad, LARGO_GIMNASIO.ciudad), hay, mancuernas_kg: hay && Number.isFinite(kg) && kg > 0 && kg <= 100 ? Math.round(kg * 2) / 2 : null,
    ...(Object.keys(maquinas).length ? { maquinas } : {}), nota: texto(g.nota, LARGO_GIMNASIO.nota), mirado: hay && /^\d{4}-\d{2}-\d{2}$/.test(g.mirado || '') ? g.mirado : null };
}
// ¿Se puede hacer allí? Solo se dice que no cuando lo ha mirado: sin mirar, se da por hecho que sí
export function sePuedeAlli(nombre, g) {
  if (!Array.isArray(g?.hay)) return true;
  const pide = pideAlGimnasio(nombre);
  return !pide.length || pide.some((op) => op.every((k) => g.hay.includes(k)));
}
// Lo que falta allí para ese ejercicio → «hack squat», «péndulo o belt squat», '' si no falta nada
export function faltaAlli(nombre, g) { return Array.isArray(g?.hay) ? faltaDe(pideAlGimnasio(nombre), g.hay) : ''; }
// (lo mismo, con lo que pide ya sabido: logica/alli.js lo mira en la lista de material)
export function faltaDe(pide, hay) {
  if (!pide.length || pide.some((op) => op.every((k) => hay.includes(k)))) return '';
  const xs = [...new Set(pide.flatMap((op) => op.filter((k) => !hay.includes(k))))].map((k) => (k === 'ghd' ? 'GHD' : NOMBRE_EQUIPO[k].toLowerCase()));
  return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} o ${xs.at(-1)}`;
}
// (24/12/2026) Los de máquinas que casi ningún gimnasio tiene y que no están entre las casillas de «Tu gimnasio»: no se sabe si las hay,
// así que nada los propone solo (el bloque de enero no los estrena). Quien ya los hace o los pide, sigue con ellos
const POCO_COMUN = /\bzancadas en maquina\b|\bpress declinado en maquina\b|\bviking press\b|\bencogimientos en maquina\b|\bpeso muerto en maquina\b|\btibial en maquina\b|\brotacion de tronco en maquina\b|\bcuello en maquina\b|\bagarre en maquina\b|\bjammer\b/;
export const esPocoComun = (nombre) => POCO_COMUN.test(normal(nombre || ''));
// Si él no ha marcado qué hay y otro atleta que entrena allí sí, vale lo del otro (el último que lo miró): solo lo ve el coach.
// otros: los gimnasios de los demás → el suyo, con { deOtro: true } si lo que hay lo ha marcado otro
export function conLoDeOtros(g, otros = []) {
  if (!g?.id || Array.isArray(g.hay)) return g || null;
  const o = otros.filter((x) => x?.id === g.id && Array.isArray(x.hay)).sort((a, b) => String(b.mirado || '').localeCompare(String(a.mirado || '')))[0];
  return o ? { ...g, hay: o.hay, ...(o.maquinas ? { maquinas: o.maquinas } : {}), mancuernas_kg: o.mancuernas_kg, mirado: o.mirado, deOtro: true } : g;
}
// Para el coach, al programar: la primera alternativa suya que allí sí se puede hacer (alternativas: ids de la biblioteca) → nombre | null
// pide(ejercicio): lo que pide a un gimnasio (de serie, por su nombre; el editor le pasa la lista de material, logica/alli.js: pideAlli)
const porNombre = (e) => pideAlGimnasio(e?.nombre);
export function alternativaAlli(e, porId = {}, g, pide = porNombre) {
  return (e?.alternativas || []).map((id) => porId[id]).find((a) => a && a.activo !== false && !(Array.isArray(g?.hay) && faltaDe(pide(a), g.hay)))?.nombre || null;
}
// «En su gimnasio no hay péndulo.» («…: puede hacer Hack squat.»), o '' si se puede
export function avisoAlli(e, porId, g, pide = porNombre) {
  const f = Array.isArray(g?.hay) ? faltaDe(pide(e), g.hay) : ''; if (!f) return '';
  const a = porId ? alternativaAlli(e, porId, g, pide) : null;
  return `${g.deOtro ? `En su gimnasio no hay ${f}, según otro atleta` : `En su gimnasio no ha marcado ${f}`}${a ? `. Allí sí puede: ${a}` : ''}.`;
}

// ---------- El buscador ----------
// El archivo de buscar: { v, cadenas: { k: [nombre, …] }, provincias: ['…'], municipios: ['…'], g: [[id, nombre, cadena, direccion, cp, municipio, provincia, lat, lon]] }
export const CAMPOS = ['id', 'nombre', 'cadena', 'direccion', 'cp', 'mun', 'prov', 'lat', 'lon'];
const palabras = (t) => normal(t).split(/[^a-z0-9]+/).filter(Boolean);
// Otros nombres con los que se busca lo mismo: la marca de antes y la ciudad en la otra lengua
const ANTES_ERA = { basicfit: ['mcfit'], vivagym: ['altafit', 'smartfit', 'sparta', 'formasport'] };
const OTRO_NOMBRE = { lleida: 'lerida', girona: 'gerona', donostia: 'san sebastian', 'san sebastian': 'donostia', vitoria: 'gasteiz', palma: 'mallorca', baleares: 'mallorca menorca ibiza eivissa', pamplona: 'iruna', elche: 'elx', ourense: 'orense', bizkaia: 'vizcaya', gipuzkoa: 'guipuzcoa', 'a coruna': 'la', alicante: 'alacant', valencia: 'comunitat', 'castellon de la plana': 'castello', asturias: 'principado', 'las palmas': 'gran canaria', 'santa cruz de tenerife': 'canarias' };
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'en', 'y', 'gimnasio', 'gym', 'calle', 'c', 'avenida', 'avda', 'av']);
export function abrirIndice(x) {
  const g = (x?.g || []).map((f) => {
    const o = Object.fromEntries(CAMPOS.map((k, i) => [k, k === 'mun' || k === 'prov' ? f[i] : f[i] || null]));
    o.municipio = x.municipios?.[o.mun] || ''; o.provincia = x.provincias?.[o.prov] || ''; o.marca = x.cadenas?.[o.cadena]?.[0] || '';
    const suyas = palabras(o.nombre), marca = palabras(o.marca);
    // (también junto: «basicfit», «gofit», «vivagym»)
    const nombre = new Set([...suyas, ...marca, marca.join(''), suyas.slice(0, 2).join(''), ...(ANTES_ERA[o.cadena] || [])].filter(Boolean));
    const sitio = new Set([...palabras(o.municipio), ...palabras(o.provincia), ...[o.municipio, o.provincia].flatMap((s) => palabras(OTRO_NOMBRE[normal(s)] || ''))]);
    return { ...o, _n: [...nombre], _c: palabras(o.municipio), _s: [...sitio], _d: [...palabras(o.direccion), String(o.cp || '')] };
  });
  return { ...x, g };
}
// Cada palabra tiene que empezar alguna del nombre, del sitio o de la dirección; cuenta más el nombre y luego la ciudad
export function buscarGimnasios(indice, q, { max = 30, cadena = null, provincia = null } = {}) {
  const todas = palabras(q); let fichas = todas.filter((w) => !VACIAS.has(w)); if (!fichas.length) fichas = todas;
  if (!fichas.length && !cadena && provincia == null) return [];
  const out = [];
  for (const g of indice?.g || []) {
    if (cadena && g.cadena !== cadena) continue;
    if (provincia != null && g.prov !== provincia) continue;
    let nota = 0, bien = true;
    for (const f of fichas) {
      const en = (xs, exacta, empieza) => (xs.includes(f) ? exacta : xs.some((w) => w.startsWith(f)) ? empieza : 0);
      const p = Math.max(en(g._n, 10, 7), en(g._c, 9, 6), en(g._s, 6, 4), en(g._d, 3, 2));
      if (!p) { bien = false; break; } nota += p;
    }
    // (la ciudad entera antes que un pueblo que la lleva en el nombre: «Madrid» y luego «Humanes de Madrid»)
    if (bien && g._c.length && g._c.every((w) => VACIAS.has(w) || fichas.includes(w))) nota += 3;
    if (bien) out.push([nota, g]);
  }
  const xs = out.sort((a, b) => b[0] - a[0] || a[1].municipio.localeCompare(b[1].municipio, 'es') || a[1].nombre.localeCompare(b[1].nombre, 'es')).slice(0, max).map(([, g]) => g);
  xs.total = out.length;
  return xs;
}
export const dondeEsta = (g) => [g.direccion, [g.cp, g.municipio].filter(Boolean).join(' '), g.provincia && normal(g.provincia) !== normal(g.municipio) ? g.provincia : ''].filter(Boolean).join(', ');
export const enMapas = (g) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([g.nombre, g.direccion, g.municipio].filter(Boolean).join(', '))}`;

// ---------- El horario ----------
// Como lo guarda OpenStreetMap («Mo-Fr 06:00-24:00; Sa,Su 08:00-21:00») → [['Lunes a viernes', '6:00 a 24:00'], …]; lo que no
// se entiende entero no se enseña a medias: null
const DIA = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], NOMBRE_DIA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export function horarioLegible(h) {
  const t = String(h || '').trim(); if (!t) return null;
  if (/^24\/7$/.test(t)) return [['Todos los días', 'Las 24 horas']];
  const dias = Array(7).fill(null); let festivos = null;
  for (const regla of t.split(/\s*;\s*/).filter(Boolean)) {
    const m = /^((?:Mo|Tu|We|Th|Fr|Sa|Su|PH)(?:\s*[-,]\s*(?:Mo|Tu|We|Th|Fr|Sa|Su|PH))*)?\s*(off|closed|\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}(?:\s*,\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})*)$/i.exec(regla);
    if (!m) return null;
    const horas = /off|closed/i.test(m[2]) ? 'Cerrado' : m[2].split(/\s*,\s*/).map((r) => { const [a, b] = r.split(/\s*-\s*/).map((z) => z.replace(/^0(\d)/, '$1')); return /^0:00$/.test(a) && /^(24:00|23:59|0:00)$/.test(b) ? 'Las 24 horas' : `${a} a ${/^(23:59|0:00)$/.test(b) ? '24:00' : b}`; }).join(' y ');
    for (const trozo of (m[1] || 'Mo-Su').split(/\s*,\s*/)) {
      const [a, b] = trozo.split(/\s*-\s*/);
      if (/^PH$/i.test(a)) { festivos = horas; continue; }
      const i = DIA.indexOf(a), j = b ? DIA.indexOf(b) : i; if (i < 0 || j < 0) return null;
      for (let d = i; ; d = (d + 1) % 7) { dias[d] = horas; if (d === j) break; }
    }
  }
  if (!dias.some(Boolean)) return null;
  const out = [];
  for (let i = 0; i < 7;) {
    let j = i; while (j < 6 && dias[j + 1] === dias[i]) j += 1;
    if (dias[i]) { const n = i === 0 && j === 6 ? 'Todos los días' : i === j ? NOMBRE_DIA[i] : j === i + 1 ? `${NOMBRE_DIA[i]} y ${NOMBRE_DIA[j]}` : `${NOMBRE_DIA[i]} a ${NOMBRE_DIA[j]}`; out.push([n[0].toUpperCase() + n.slice(1), dias[i]]); }
    i = j + 1;
  }
  if (festivos) out.push(['Festivos', festivos]);
  return out;
}

// ---------- Lo que publica su web ----------
// { hay: [claves], kg, marcas, m2 } → ['Racks o jaulas', 'Mancuernas hasta 50 kg', …]
const PUBLICADO = { ...NOMBRE_EQUIPO, peso_libre: 'Zona de peso libre', plataforma: 'Plataformas', powerlifting: 'Zona de powerlifting' };
export const textoMetros = (n) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} m²`;
export function loPublicado(m) {
  if (!m) return [];
  return [...(m.hay || []).map((k) => PUBLICADO[k]).filter(Boolean), m.kg ? `Mancuernas hasta ${m.kg} kg` : '', m.m2 ? textoMetros(m.m2) : ''].filter(Boolean);
}
export const TIPO_GIMNASIO = { b: 'Box', p: 'Polideportivo', e: 'Estudio de entrenamiento' };

// ---------- Quién entrena dónde (el coach) ----------
// lista: [{ id, nombre, d }] → [{ clave, nombre, ciudad, id, quienes: [nombre], hay: { k: cuántos lo confirman }, mirado }], los de más gente antes
export function porGimnasio(lista = []) {
  const de = new Map();
  for (const { nombre, d } of lista) {
    if (!d?.nombre) continue;
    const clave = d.id || `${normal(d.nombre)}|${normal(d.ciudad)}`;
    const g = de.get(clave) || { clave, id: d.id, nombre: d.nombre, ciudad: d.ciudad, quienes: [], hay: {}, mirado: 0 };
    g.quienes.push(nombre);
    if (Array.isArray(d.hay)) { g.mirado += 1; for (const k of d.hay) if (CLAVES.has(k)) g.hay[k] = (g.hay[k] || 0) + 1; }
    de.set(clave, g);
  }
  return [...de.values()].sort((a, b) => b.quienes.length - a.quienes.length || a.nombre.localeCompare(b.nombre, 'es'));
}
