// (19/12/2026, comunidad A2, mejora 8 de las 50) «#sentadilla» en el muro: al escribir «#» y el nombre de un ejercicio,
// la palabra enlaza a su ficha de técnica (las de las guías de Aprende). Aquí, lo que no pinta nada: reconocer las
// etiquetas, encontrar su ficha, proponer fichas mientras se escribe y ponerlas en el texto.
//   fichas: [{ id, nombre, … }] en el orden de las guías (datos/guias.js, todasLasFichas)

// Las palabras que no cuentan al comparar («Sentadilla con barra alta» = «#sentadilla-barra-alta»)
const VACIAS = new Set(['con', 'de', 'del', 'la', 'el', 'en', 'a', 'al', 'y', 'los', 'las', 'un', 'una']);
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const palabras = (s) => norm(s).split(/[^a-z0-9]+/).filter((w) => w && !VACIAS.has(w));

// La clave con la que se comparan: sin tildes, sin mayúsculas, sin espacios ni guiones y sin palabras vacías
export const claveEjercicio = (s) => palabras(s).join('');
// Cómo se escribe la etiqueta de una ficha: «Sentadilla con barra alta» → «#sentadilla-barra-alta»
export const etiquetaDe = (nombre) => `#${palabras(nombre).join('-')}`;

// Una etiqueta: «#» al principio o tras un espacio (o tras «(», «¡», «¿», comillas), y luego letras, cifras, «-» o «_».
// Tras otra cosa (dentro de un enlace: «web.com/#parte», «a#b»), no es etiqueta.
const RE_ETIQUETA = /(^|[\s(\u00a1\u00bf"\u00ab'])#([\p{L}\p{N}][\p{L}\p{N}_-]{1,39})/gu;
export const hayEtiqueta = (t) => /(^|[\s(\u00a1\u00bf"\u00ab'])#[\p{L}\p{N}]/u.test(String(t || ''));

// Las claves de una lista de fichas, calculadas una vez
const CLAVES = new WeakMap();
function conClaves(fichas) {
  if (!CLAVES.has(fichas)) CLAVES.set(fichas, fichas.map((f) => ({ f, k: claveEjercicio(f.nombre) })).filter((x) => x.k));
  return CLAVES.get(fichas);
}

// La ficha de una etiqueta (sin «#»): la que se llama igual; si no, la primera (en el orden de las guías) que empieza
// así («#sentadilla» → «Sentadilla con barra alta»); también en plural («#sentadillas»). Con menos de 3 letras, ninguna.
export function fichaDeEtiqueta(etiqueta, fichas = []) {
  const q = claveEjercicio(etiqueta);
  if (q.length < 3 || !fichas.length) return null;
  const xs = conClaves(fichas);
  const buscar = (k) => xs.find((x) => x.k === k) || xs.find((x) => x.k.startsWith(k));
  return (buscar(q) || (q.length > 3 && q.endsWith('s') ? buscar(q.slice(0, -1)) : null))?.f || null;
}

// El texto en trozos: [{ texto }] y [{ texto: '#sentadilla', ficha }] para las etiquetas que tienen ficha (las demás
// se quedan como texto). Lo que va pegado detrás de la etiqueta y no es parte de ella («.», «,», «-» final) queda fuera.
export function trozosConEtiquetas(texto, fichas = []) {
  const t = String(texto || '');
  if (!fichas.length || !hayEtiqueta(t)) return [{ texto: t }];
  const out = [];
  let desde = 0;
  for (const m of t.matchAll(RE_ETIQUETA)) {
    const nombre = m[2].replace(/[-_]+$/, '');
    const ficha = fichaDeEtiqueta(nombre, fichas);
    if (!ficha) continue;
    const ini = m.index + m[1].length;
    if (ini > desde) out.push({ texto: t.slice(desde, ini) });
    out.push({ texto: `#${nombre}`, ficha });
    desde = ini + 1 + nombre.length;
  }
  if (desde < t.length) out.push({ texto: t.slice(desde) });
  return out.length ? out : [{ texto: t }];
}

// Mientras se escribe: si justo antes del cursor hay «#algo», { inicio (donde está «#»), consulta }; si no, null
export function etiquetaEnCurso(texto, cursor = String(texto || '').length) {
  const antes = String(texto || '').slice(0, cursor);
  const m = antes.match(/(^|[\s(\u00a1\u00bf"\u00ab'])#([\p{L}\p{N}_-]{0,40})$/u);
  if (!m) return null;
  return { inicio: antes.length - m[2].length - 1, consulta: m[2] };
}

// Las fichas que encajan con lo escrito tras «#» (por el principio de su nombre o de una de sus palabras), como mucho
// max; las que empiezan así, primero. Con menos de 2 letras, ninguna (para no tapar el texto nada más escribir «#»).
export function sugerenciasEtiqueta(consulta, fichas = [], max = 5) {
  const q = claveEjercicio(consulta);
  if (q.length < 2) return [];
  const xs = conClaves(fichas);
  const vistas = new Set();
  const out = [];
  const meter = (f) => { if (!vistas.has(f.nombre) && out.length < max) { vistas.add(f.nombre); out.push(f); } };
  for (const x of xs) if (x.k.startsWith(q)) meter(x.f);
  for (const x of xs) if (palabras(x.f.nombre).some((w) => w.startsWith(q))) meter(x.f);
  return out;
}

// Poner la etiqueta de una ficha en lugar de lo que se estaba escribiendo: { texto, cursor }
export function insertarEtiqueta(texto, en, nombre) {
  const t = String(texto || '');
  const et = etiquetaDe(nombre);
  const fin = en.inicio + 1 + en.consulta.length;
  const nuevo = `${t.slice(0, en.inicio)}${et} ${t.slice(fin).replace(/^ /, '')}`;
  return { texto: nuevo, cursor: en.inicio + et.length + 1 };
}
