// (IA del iPhone, segunda tanda, 14/12/2026) «¿Qué ceno?» (o «¿Qué como?»): tres recetas del recetario del equipo que
// encajan con lo que le queda del día (si su plan cuenta kcal) y con lo que pide («rápida», «con pescado», «sin horno»).
// Elige entre las recetas que ya hay: no inventa ninguna, y las cifras son las de cada receta (ajustada a su plan, si lo
// está). En el iPhone con Apple Intelligence, lo que pide con sus palabras lo puede entender el modelo, que solo elige
// nombres de la lista.
import { capituloDe, esRapida, esParaVariosDias, esDeDieta, llevaAlgo, variantesPalabra } from './recetario-equipo.js';

const llano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// La comida que toca a esta hora: de las 17:00 a las 4:00, la cena; si no, la comida
export const tomaDeLaHora = (hora) => (hora >= 17 || hora < 4 ? 'cena' : 'comida');

// Lo que no es una comida ni una cena (los desayunos, los caprichos del 20 % y las salsas) no se propone
const FUERA = /desayuno|20 ?%|salsa|basico|entre horas|merienda|para entrenar/;

// Las recetas de esa comida: las que llevan esa toma o están en su capítulo
export function recetasDeLaToma(recetas = [], toma = 'cena') {
  const re = toma === 'cena' ? /cena/ : /comida/;
  return recetas.filter((r) => {
    const cap = llano(capituloDe(r));
    if (FUERA.test(cap)) return false;
    return (Array.isArray(r.tomas) && r.tomas.includes(toma)) || re.test(cap);
  });
}

// ---------------------------------------------------------------- lo que pide
const VACIAS = new Set(['algo', 'alguna', 'algun', 'una', 'un', 'que', 'sea', 'con', 'de', 'del', 'el', 'la', 'los', 'las', 'y', 'o', 'a', 'me', 'apetece', 'quiero', 'hoy', 'cena', 'cenar', 'comida', 'comer', 'receta', 'plato', 'para', 'por', 'favor', 'muy', 'mas', 'poco', 'tengo', 'hay', 'en', 'casa', 'esta', 'noche']);
const SIN_TILDE = (w) => w.replace(/[^a-z0-9 ]/g, '');

// { rapida, variosDias, dietas: [], sin: [palabras], con: [palabras], raras: [palabras que no se entienden] }
export function leerDeseo(texto = '') {
  let t = ` ${llano(texto)} `;
  const d = { rapida: false, variosDias: false, dietas: [], sin: [], con: [], raras: [] };
  if (!t.trim()) return d;
  const quita = (re) => { const hay = re.test(t); if (hay) t = t.replace(re, ' '); return hay; };
  d.rapida = quita(/\b(rapid[ao]s?|en poco tiempo|sin tiempo|que no tarde|pocos minutos|en (diez|10|quince|15) minutos)\b/g);
  d.variosDias = quita(/\b(para (varios|dos|tres) dias|tupper|taper|tuper|batch|cocinar para (dos|varios) dias)\b/g);
  if (quita(/\bvegan[ao]s?\b/g)) d.dietas.push('vegana');
  if (quita(/\bvegetarian[ao]s?\b|\bsin carne ni pescado\b/g)) d.dietas.push('vegetariana');
  if (quita(/\bsin gluten\b/g)) d.dietas.push('sin_gluten');
  if (quita(/\bsin lactosa\b/g)) d.dietas.push('sin_lactosa');
  // «sin horno» no es un ingrediente: se busca en la receta igual que «sin cebolla». «sin cebolla ni ajo»: las dos
  t = t.replace(/\bsin ([a-z]+)((?: (?:ni|y|o) [a-z]+)*)/g, (_, w, mas) => {
    for (const x of [w, ...String(mas || '').split(/ (?:ni|y|o) /).map((s) => s.trim())]) if (x && !VACIAS.has(x)) d.sin.push(x);
    return ' ';
  });
  for (const w of SIN_TILDE(t).split(' ')) if (w.length >= 3 && !VACIAS.has(w)) d.con.push(w);
  return d;
}
export const hayDeseo = (d) => !!d && (d.rapida || d.variosDias || d.dietas.length > 0 || d.sin.length > 0 || d.con.length > 0);

// Palabras que nombran un grupo de alimentos («pescado», «carne»): valen las recetas que llevan alguno
const GRUPOS = {
  pescado: ['salmon', 'merluza', 'atun', 'bacalao', 'dorada', 'lubina', 'sardina', 'caballa', 'trucha', 'rape', 'pescado', 'emperador', 'boqueron', 'anchoa', 'gallo', 'lenguado'],
  marisco: ['gamba', 'langostino', 'mejillon', 'calamar', 'sepia', 'pulpo', 'almeja', 'marisco'],
  carne: ['pollo', 'pavo', 'ternera', 'cerdo', 'lomo', 'jamon', 'conejo', 'cordero', 'carne', 'solomillo', 'hamburguesa', 'pechuga', 'muslo', 'chorizo', 'secreto'],
  legumbre: ['lenteja', 'garbanzo', 'alubia', 'judia', 'soja', 'edamame', 'guisante', 'legumbre', 'hummus'],
  huevo: ['huevo', 'clara', 'tortilla'],
};
const GRUPO_DE = { pescados: 'pescado', mariscos: 'marisco', carnes: 'carne', legumbres: 'legumbre', huevos: 'huevo' };
const grupoDe = (w) => GRUPOS[w] ? w : GRUPO_DE[w] || null;

const dondeBuscar = (r) => llano([r.nombre, capituloDe(r), r.libro?.bloque, ...(r.etiquetas || []), ...(r.ingredientes || []).map((i) => i?.nombre), r.preparacion].join(' | '));
const contieneUna = (donde, palabra) => variantesPalabra(palabra).some((v) => new RegExp(`(^|[^a-z0-9])${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(donde));
const contiene = (r, palabra) => { const donde = dondeBuscar(r); const g = grupoDe(palabra); return g ? GRUPOS[g].some((x) => contieneUna(donde, x)) : contieneUna(donde, palabra); };

// Las que cumplen lo que pide (todas las condiciones). Las palabras que ninguna receta lleva se apartan en d.raras
export function aplicarDeseo(recetas = [], d) {
  if (!hayDeseo(d)) return recetas;
  let xs = recetas;
  if (d.rapida) xs = xs.filter(esRapida);
  if (d.variosDias) xs = xs.filter(esParaVariosDias);
  for (const di of d.dietas) xs = xs.filter((r) => esDeDieta(r, di));
  for (const s of d.sin) xs = xs.filter((r) => (grupoDe(s) ? !contiene(r, s) : !llevaAlgo(r, [s]) && !contiene(r, s)));
  const conocidas = d.con.filter((w) => recetas.some((r) => contiene(r, w)));
  d.raras = d.con.filter((w) => !conocidas.includes(w));
  for (const w of conocidas) xs = xs.filter((r) => contiene(r, w));
  return xs;
}

// Lo que le queda hoy: { kcal, proteina } (las mismas cuentas que el dial de Hoy, dialComida de tablero.js; aquí aparte para
// que este trozo no saque tablero.js del código de arranque) o null si su plan no cuenta kcal
export function quedanDelDia(objetivo, registro = null) {
  const meta = Number(objetivo?.kcal);
  if (!(meta > 0)) return null;
  const comido = Math.max(0, Number(registro?.kcal) || 0);
  const proteina = Number(objetivo?.proteina) > 0 ? Math.max(0, Math.round(Number(objetivo.proteina) - (Number(registro?.proteina_g) || 0))) : null;
  return { kcal: Math.round(meta - comido), proteina };
}

// ---------------------------------------------------------------- el orden
// macros(r) → { kcal, proteina_g } (de la ración que ve: la ajustada a su plan, si la hay); quedan: { kcal, proteina } de
// hoy (dialComida) o null; favoritas: Set de ids. Devuelve las recetas de más a menos encaje.
export function ordenarCenas(recetas = [], { macros = (r) => r, quedan = null, favoritas = new Set(), recientes = new Set() } = {}) {
  const puntos = (r) => {
    const m = macros(r) || {};
    const kcal = Number(m.kcal), prot = Number(m.proteina_g);
    let p = 0;
    if (quedan && Number(quedan.kcal) > 0 && kcal > 0) {
      const meta = Number(quedan.kcal);
      // pasarse cuenta el doble que quedarse corto; la proteína que acerca a la del día, a favor (4 kcal por gramo)
      p += kcal > meta ? (kcal - meta) * 2 : (meta - kcal) * 0.5;
      if (Number(quedan.proteina) > 0 && prot > 0) p -= Math.min(prot, Number(quedan.proteina)) * 4;
    } else if (kcal > 0 && prot > 0) p -= (prot / kcal) * 1000;
    else if (prot > 0) p -= prot * 4;
    if (favoritas.has(r.id)) p -= 60;
    if (recientes.has(r.id)) p += 120;
    return p;
  };
  return recetas.map((r, k) => ({ r, k, p: puntos(r) })).sort((a, b) => a.p - b.p || a.k - b.k).map((x) => x.r);
}

// ---------------------------------------------------------------- el modelo (solo elige nombres de la lista)
export function instruccionesCena(nombres = [], toma = 'cena') {
  return [
    `Ayudas a elegir ${toma === 'cena' ? 'la cena' : 'la comida'} entre las recetas de una app. No inventas recetas ni das cifras.`,
    'Lee lo que pide el atleta y elige hasta tres recetas de la lista que encajen.',
    'Contesta solo con los nombres, uno por línea, copiados tal cual de la lista. Si ninguna encaja, contesta: ninguna',
    `Recetas: ${nombres.slice(0, 60).join('; ')}.`,
  ].join('\n');
}
// Lo que dice el modelo → las recetas elegidas (solo las que están en la lista, sin repetir, hasta 3)
export function leerElegidas(texto, recetas = []) {
  const porNombre = new Map(recetas.map((r) => [llano(r.nombre), r]));
  const out = [];
  for (const l of String(texto || '').split('\n')) {
    const n = llano(l.replace(/^\s*[-*\u2022\d.)]+\s*/, '').replace(/^["\u00ab]|["\u00bb.]$/g, ''));
    const r = porNombre.get(n);
    if (r && !out.includes(r)) out.push(r);
    if (out.length >= 3) break;
  }
  return out;
}
