// El recetario del equipo (migración 055): las recetas que el coach deja a la vista de todos sus atletas. Lógica pura:
// ordenarlas por capítulos, buscar, filtrar y preparar lo que se enseña de cada una. Sin red ni pantalla.
import { textoIngrediente, ordenarTomas } from './comidas.js';

const normal = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const libroDe = (r) => (r?.libro && typeof r.libro === 'object' && !Array.isArray(r.libro) ? r.libro : {});

// Sin capítulo (una receta suelta que el coach deja para todos), el de su primera comida del día
const CAPITULO_DE_TOMA = { desayuno: 'Desayunos', media_manana: 'Entre horas', comida: 'Comidas', merienda: 'Entre horas', cena: 'Cenas', recena: 'Entre horas' };
export const SIN_CAPITULO = 'Otras recetas';
export function capituloDe(r) {
  const c = String(libroDe(r).capitulo || '').trim();
  if (c) return c;
  const t = ordenarTomas(r?.tomas || [])[0];
  return CAPITULO_DE_TOMA[t] || SIN_CAPITULO;
}
export const bloqueDe = (r) => String(libroDe(r).bloque || '').trim();

// El orden del recetario: por su código («03.01») si lo tiene; lo demás, detrás y por nombre
const claveOrden = (r) => { const c = String(libroDe(r).codigo || ''); return /^\d/.test(c) ? `0${c}` : `1${normal(capituloDe(r))}`; };
export function ordenarRecetas(recetas = []) {
  return [...recetas].sort((a, b) => claveOrden(a).localeCompare(claveOrden(b)) || normal(a.nombre).localeCompare(normal(b.nombre)));
}

// [{ capitulo, n, bloques: [{ bloque, recetas }] }] en el orden del recetario
// (orden 955, 22/12/2026) Con «Favoritas» vacío, tres recetas para empezar: la primera de cada uno de los tres primeros capítulos
// (o, si hay menos capítulos, las siguientes del primero), en el orden del recetario. Siempre las mismas para la misma lista.
export function tresParaEmpezar(recetas = []) {
  const caps = porCapitulos(recetas).map((c) => c.bloques.flatMap((b) => b.recetas));
  const out = caps.slice(0, 3).map((l) => l[0]);
  for (const r of caps.flat()) { if (out.length >= 3) break; if (!out.includes(r)) out.push(r); }
  return out.slice(0, 3);
}
export function porCapitulos(recetas = []) {
  const caps = [];
  for (const r of ordenarRecetas(recetas)) {
    const c = capituloDe(r), b = bloqueDe(r);
    let cap = caps.find((x) => x.capitulo === c);
    if (!cap) { cap = { capitulo: c, n: 0, bloques: [] }; caps.push(cap); }
    let blo = cap.bloques.find((x) => x.bloque === b);
    if (!blo) { blo = { bloque: b, recetas: [] }; cap.bloques.push(blo); }
    blo.recetas.push(r);
    cap.n += 1;
  }
  return caps;
}
export const capitulos = (recetas = []) => porCapitulos(recetas).map((c) => ({ capitulo: c.capitulo, n: c.n }));

// Buscar: todas las palabras, sin tildes, en el nombre, el capítulo, el bloque, las etiquetas o los ingredientes
export function buscarRecetas(recetas = [], texto = '') {
  const palabras = normal(texto).split(' ').filter(Boolean);
  if (!palabras.length) return recetas;
  return recetas.filter((r) => {
    const donde = normal([r.nombre, capituloDe(r), bloqueDe(r), ...(r.etiquetas || []), ...(r.ingredientes || []).map((i) => i.nombre)].join(' '));
    return palabras.every((p) => donde.includes(p));
  });
}

// Filtros de un toque. favoritas: Set (o lista) de ids
export const FILTROS = [['todas', 'Todas'], ['favoritas', 'Favoritas'], ['rapidas', '15 min o menos'], ['varios_dias', 'Para varios días']];
export const esRapida = (r) => r?.minutos != null && Number(r.minutos) <= 15;
export const esParaVariosDias = (r) => /^s[i\u00ed]/i.test(String(libroDe(r).batch || ''));
// (9/12/2026, nutrición: puesta a punto) Las dietas, de un toque: salen de las etiquetas de cada receta («Vegana», «sin gluten»…,
// sin tildes ni mayúsculas). Una receta vegana es también vegetariana, lleve o no esa etiqueta. Se pueden juntar varias: la
// receta tiene que cumplirlas todas. Solo se ofrecen las que tiene alguna receta del recetario.
export const DIETAS = [['vegetariana', 'Vegetariana'], ['vegana', 'Vegana'], ['sin_gluten', 'Sin gluten'], ['sin_lactosa', 'Sin lactosa']];
const ETIQUETA_DIETA = { vegetariana: ['vegetariana', 'vegetariano'], vegana: ['vegana', 'vegano'], sin_gluten: ['sin gluten'], sin_lactosa: ['sin lactosa'] };
const etiquetasDe = (r) => (Array.isArray(r?.etiquetas) ? r.etiquetas : []).map(normal);
export function esDeDieta(r, dieta) {
  const es = etiquetasDe(r);
  const tiene = (d) => (ETIQUETA_DIETA[d] || []).some((e) => es.includes(e));
  return dieta === 'vegetariana' ? tiene('vegetariana') || tiene('vegana') : tiene(dieta);
}
export const dietasDe = (recetas = []) => DIETAS.filter(([d]) => recetas.some((r) => esDeDieta(r, d))).map(([d, t]) => [d, t, recetas.filter((r) => esDeDieta(r, d)).length]);
export const limpiarDietas = (dietas) => (Array.isArray(dietas) ? DIETAS.map(([d]) => d).filter((d) => dietas.includes(d)) : []);

// (9/12/2026, nutrición: unir lo que hay) «No como…»: las palabras que el atleta escribe (champiñones, atún, picante) ocultan las
// recetas que las llevan en el nombre o en los ingredientes. Se busca la palabra entera, sin tildes, en singular y en plural
// («nuez» encuentra «nueces»; «gamba», «gambas»). Es un filtro de gustos, no un control de alergias: «frutos secos» no
// encuentra «almendras». Hasta 12 palabras, guardadas en el móvil.
export const MAX_NO_COMO = 12;
export function limpiarNoComo(x) {
  const lista = Array.isArray(x) ? x : String(x || '').split(/[,;\n]/);
  // (se guardan como se escriben, en minúsculas y con sus tildes; se comparan sin ellas)
  const out = [], vistas = new Set();
  for (const p of lista) { const t = String(p || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 30); const n = normal(t); if (n.length >= 3 && !vistas.has(n)) { vistas.add(n); out.push(t); } }
  return out.slice(0, MAX_NO_COMO);
}
const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// «nuez» -> nuez, nueces; «gambas» -> gambas, gamba; «pimiento rojo» -> tal cual y con su última palabra en plural o singular
export function variantesPalabra(palabra) {
  const w = normal(palabra);
  if (!w) return [];
  const v = new Set([w]);
  if (w.endsWith('ces')) v.add(`${w.slice(0, -3)}z`);
  else if (w.endsWith('z')) v.add(`${w.slice(0, -1)}ces`);
  if (w.endsWith('es') && w.length > 4) v.add(w.slice(0, -2));
  if (w.endsWith('s') && w.length > 3) v.add(w.slice(0, -1));
  else { v.add(`${w}s`); if (!/[aeiou]$/.test(w) && !w.endsWith('z')) v.add(`${w}es`); }
  return [...v];
}
const reNoComo = (palabras) => { const vs = limpiarNoComo(palabras).flatMap(variantesPalabra); return vs.length ? new RegExp(`(^|[^a-z0-9])(${vs.map(escapar).join('|')})($|[^a-z0-9])`) : null; };
const dondeIngredientes = (r) => normal([r?.nombre, ...(r?.ingredientes || []).map((i) => i?.nombre)].join(' | '));
export function llevaAlgo(r, palabras = []) { const re = reNoComo(palabras); return !!re && re.test(dondeIngredientes(r)); }
export function sinLoQueNoCome(recetas = [], palabras = []) {
  const re = reNoComo(palabras);
  return re ? recetas.filter((r) => !re.test(dondeIngredientes(r))) : recetas;
}

export function filtrarRecetas(recetas = [], { filtro = 'todas', capitulo = null, texto = '', favoritas = null, dietas = [], noComo = [] } = {}) {
  const favs = favoritas instanceof Set ? favoritas : new Set(favoritas || []);
  let xs = buscarRecetas(recetas, texto);
  if (capitulo) xs = xs.filter((r) => capituloDe(r) === capitulo);
  for (const d of limpiarDietas(dietas)) xs = xs.filter((r) => esDeDieta(r, d));
  xs = sinLoQueNoCome(xs, noComo);
  if (filtro === 'favoritas') xs = xs.filter((r) => favs.has(r.id));
  else if (filtro === 'rapidas') xs = xs.filter(esRapida);
  else if (filtro === 'varios_dias') xs = xs.filter(esParaVariosDias);
  return xs;
}

// (9/12/2026) «Recetas con tu ración» (protocolo «Proteína en cada comida»): las que llegan a `g` gramos de proteína por ración,
// de más a menos. protDe: la proteína de la ración que se ve (la ajustada, si la hay)
export function recetasConProteina(recetas = [], g = null, protDe = (r) => r?.proteina_g) {
  const min = Number(g);
  if (!(min > 0)) return recetas;
  const de = (r) => { const v = protDe(r); return v == null || v === '' ? null : Number(v); };
  return recetas.filter((r) => de(r) >= min).sort((a, b) => de(b) - de(a));
}

// «3 min», «1 h 30 min» o lo que diga el recetario («3 h (incl. reposo)»)
export function textoTiempo(r) {
  const t = String(libroDe(r).tiempo || '').trim();
  if (t) return t;
  const m = r?.minutos == null ? null : Number(r.minutos);
  if (m == null || !Number.isFinite(m)) return '';
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.floor(m / 60)} h`;
}

// Si se puede cocinar para varios días: «Para varios días», «Para varios días (8 porciones)», «Se adelanta en parte»; si no, nada
export function textoBatch(r) {
  const b = String(libroDe(r).batch || '').trim();
  const detalle = (b.match(/\(([^)]+)\)/) || [])[1];
  if (esParaVariosDias(r)) return `Para varios d\u00edas${detalle ? ` (${detalle})` : ''}`;
  if (/^parcial/i.test(b)) return `Se adelanta en parte${detalle ? ` (${detalle})` : ''}`;
  return '';
}

// Las líneas de ingredientes para «raciones» raciones. Cocinando justo lo que dice la receta, cada una lleva además su
// medida casera («200 g de yogur griego (1 envase)»); con otras cantidades no, porque ya no valdría.
// factor: el de la receta ajustada al atleta (ajusteParaTi); con él, las cantidades van ya a su medida.
export function lineasIngredientes(r, raciones = null, factor = 1) {
  const base = Number(r?.raciones || 1);
  const n = raciones == null ? base : Number(raciones);
  const escala = Number(factor || 1) * n / base;
  // (si alguien cambió los ingredientes después, las medidas ya no casan una a una y no se enseñan)
  const medidas = Array.isArray(libroDe(r).medidas) && libroDe(r).medidas.length === (r?.ingredientes || []).length ? libroDe(r).medidas : [];
  return (r?.ingredientes || []).map((i, k) => {
    const texto = textoIngrediente(i, escala);
    const medida = escala === 1 && typeof medidas[k] === 'string' && medidas[k].trim() ? medidas[k].trim() : null;
    return { texto, medida };
  });
}

// Los pasos de la preparación (uno por línea; si venían numerados, sin el número)
export const pasosDe = (r) => String(r?.preparacion || '').split('\n').map((l) => l.replace(/^\s*\d+[.)]\s+/, '').trim()).filter(Boolean);

// Para apuntarla en el menú: como una receta de su recetario, sin factor. La comida del día, la primera de la receta
// que el atleta haga; si ninguna encaja (una salsa), la primera de las suyas.
export function comoAsignacion(r, tomasAtleta = []) {
  const suyas = ordenarTomas(tomasAtleta || []);
  const toma = ordenarTomas(r?.tomas || []).find((t) => suyas.includes(t)) || suyas[0] || ordenarTomas(r?.tomas || [])[0] || 'comida';
  return { id: null, receta_id: r.id, receta: r, toma, factor: 1, favorita: false, variante: null, nota: null };
}

// ------------------------------------------------------------ ajustada a ti (Pelayo, 11/11)
// Para quien lleva la nutrición con su coach y tiene kcal en su plan: cada receta del equipo se escala hasta las kcal
// que le tocan en esa comida. Las kcal del día se reparten con un peso fijo por comida entre las que hace él
// (con desayuno, comida, merienda y cena: 25 %, 34 %, 12 % y 29 %). Se ajusta por kcal; la proteína sale la que salga.
export const PESO_TOMA = { desayuno: 25, media_manana: 10, comida: 35, merienda: 12, cena: 30, recena: 8 };
export const FACTOR_MIN = 0.5;
export const FACTOR_MAX = 2.5;
export function kcalDeLaToma(kcalDia, toma, tomas = []) {
  const suyas = ordenarTomas(tomas || []);
  if (!(Number(kcalDia) > 0) || !suyas.includes(toma)) return null;
  const total = suyas.reduce((s, t) => s + PESO_TOMA[t], 0);
  return Math.round(Number(kcalDia) * PESO_TOMA[toma] / total);
}
// Las salsas y básicos (acompañan) y el «20 %» (caprichos: su ración es la que es) no se ajustan
export const sinAjuste = (r) => /salsa|b[a\u00e1]sico|20\s*%/i.test(capituloDe(r));
// El factor de la ración (de 0,05 en 0,05, entre ×0,5 y ×2,5); null si no hay con qué o no toca
export function factorParaTi(r, kcalToma) {
  const k = Number(r?.kcal);
  if (!(Number(kcalToma) > 0) || !(k > 0) || sinAjuste(r)) return null;
  return Math.min(FACTOR_MAX, Math.max(FACTOR_MIN, Math.round((Number(kcalToma) / k) * 20) / 20));
}
// { factor, toma, kcalToma } o null. toma: la comida en la que la va a poner (si no, la suya por defecto)
export function ajusteParaTi(r, { tomas = [], kcalDia = null, toma = null } = {}) {
  const t = toma || comoAsignacion(r, tomas).toma;
  const kcalToma = kcalDeLaToma(kcalDia, t, tomas);
  const factor = factorParaTi(r, kcalToma);
  return factor == null ? null : { factor, toma: t, kcalToma };
}

// Lo que se dice arriba: «75 recetas en 6 capítulos»
export function resumenRecetario(recetas = []) {
  const n = recetas.length, c = capitulos(recetas).length;
  if (!n) return '';
  return `${n === 1 ? '1 receta' : `${n} recetas`}${c > 1 ? ` en ${c} capítulos` : ''}`;
}

// La fila que se guarda en «libro» desde un formulario: solo las claves conocidas, con texto. Devuelve null si no queda nada.
const CLAVES_LIBRO = ['capitulo', 'bloque', 'codigo', 'descripcion', 'nota', 'encaje', 'dificultad', 'batch', 'objetivo', 'rendimiento', 'porcion', 'tiempo'];
const LARGAS = ['descripcion', 'nota', 'encaje'];
export function limpiarLibro(libro) {
  const l = libroDe({ libro });
  const out = {};
  for (const k of CLAVES_LIBRO) {
    const v = String(l[k] ?? '').trim().slice(0, LARGAS.includes(k) ? 1200 : 80);
    if (v) out[k] = v;
  }
  if (Array.isArray(l.medidas) && l.medidas.some((m) => typeof m === 'string' && m.trim())) {
    out.medidas = l.medidas.slice(0, 40).map((m) => (typeof m === 'string' && m.trim() ? m.trim().slice(0, 60) : null));
  }
  return Object.keys(out).length ? out : null;
}
