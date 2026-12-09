// (9/12/2026, nutricion, suelta 23: crear una receta pegando un texto) Del texto de una receta tal como se copia de un
// documento, un chat o una web (titulo, ingredientes, pasos y, si los trae, raciones, tiempo y macros) a los campos del
// formulario de «Nueva receta». No inventa nada: lo que no encuentra se queda vacio, y el coach lo repasa antes de
// guardar. Sin servicios de fuera. Funcion pura, probada en test/nutricion-coach.test.mjs.
const plano = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const sinVinieta = (l) => String(l || '').replace(/^\s*(?:[-*\u2022\u00b7\u2013\u2014]|\[\s?\]|\u2610)\s*/, '').trim();
const sinNumero = (l) => String(l || '').replace(/^\s*(?:paso\s*)?\d{1,2}\s*[.)\u00ba:-]\s+/i, '').trim();
const sinMarcas = (l) => String(l || '').replace(/^#{1,6}\s*/, '').replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim();
const numero = (x) => { const v = Number(String(x).replace(',', '.')); return Number.isFinite(v) ? v : null; };

const CABECERA = [
  ['ingredientes', /^(?:los\s+)?ingredientes?\b/],
  ['pasos', /^(?:preparacion|elaboracion|pasos|instrucciones|procedimiento|modo de (?:hacerlo|preparacion|elaboracion)|como se hace|como hacerl[oa])\b/],
  ['macros', /^(?:informacion nutricional|valor(?:es)? nutricional(?:es)?|macros|macronutrientes|nutricion|por racion)\b/],
  ['notas', /^(?:notas?|consejos?|trucos?|tips?|conservacion)\b/],
];
const cabeceraDe = (linea) => {
  const p = plano(sinMarcas(linea)).split(':')[0].replace(/\.\s*$/, '');
  const c = CABECERA.find(([, re]) => re.test(p));
  if (!c) return null;
  // «Ingredientes (para 4 personas):» es cabecera; «Ingredientes de calidad para un guiso» (frase larga), no
  return p.replace(/\([^)]*\)/g, '').trim().split(/\s+/).length <= 5 ? c[0] : null;
};

// Cifras que pueden ir en cualquier linea: { raciones, minutos, kcal, proteina_g, carbos_g, grasa_g }
export function cifrasDeTexto(texto) {
  const t = plano(texto);
  const uno = (...res) => { for (const re of res) { const m = t.match(re); if (m) return numero(m[1]); } return null; };
  const horas = uno(/(\d+(?:[.,]\d+)?)\s*(?:h|horas?)\b(?!\w)/);
  const min = uno(/(\d+)\s*(?:min|minutos?)\b/);
  return {
    raciones: uno(/(\d+)\s*(?:raciones|racion|porciones|porcion|personas|comensales)\b/, /\bpara\s+(\d+)\b(?!\s*(?:g|gr|ml|min|minutos|h|horas|kcal)\b)/, /\b(?:raciones|porciones|rinde|salen)\s*:?\s*(\d+)\b/),
    minutos: horas != null || min != null ? Math.round((horas || 0) * 60 + (min || 0)) : null,
    kcal: uno(/(\d+(?:[.,]\d+)?)\s*(?:kcal|calorias)\b/, /\b(?:kcal|calorias|energia)\s*:?\s*(\d+(?:[.,]\d+)?)/),
    proteina_g: uno(/\bproteinas?\s*:?\s*(\d+(?:[.,]\d+)?)\s*g?\b/, /(\d+(?:[.,]\d+)?)\s*g\s*(?:de\s+)?proteinas?\b/, /\bp\s*:?\s*(\d+(?:[.,]\d+)?)\s*g\b/),
    carbos_g: uno(/\b(?:hidratos(?: de carbono)?|carbohidratos|carbos|hc)\s*:?\s*(\d+(?:[.,]\d+)?)\s*g?\b/, /(\d+(?:[.,]\d+)?)\s*g\s*(?:de\s+)?(?:hidratos|carbohidratos)\b/, /\b(?:c|h)\s*:?\s*(\d+(?:[.,]\d+)?)\s*g\b/),
    grasa_g: uno(/\bgrasas?\s*:?\s*(\d+(?:[.,]\d+)?)\s*g?\b/, /(\d+(?:[.,]\d+)?)\s*g\s*(?:de\s+)?grasas?\b/, /\bg\s*:?\s*(\d+(?:[.,]\d+)?)\s*g\b/),
  };
}

const pareceIngrediente = (l) => /^\s*(?:[-*\u2022\u00b7\u2013]\s*)?(?:\d|un[ao]?\s|medi[oa]\s|\u00bd|\u00bc|\u00be)/i.test(l) && l.length <= 90 && !/[.!?]\s+\S+.*[.!?]$/.test(l);
// Una linea que solo da un dato («Tiempo: 1 h 10 min», «Raciones: 4»): no es ingrediente ni paso
const esDato = (l) => /^(?:tiempo|duracion|raciones|racion|porciones|rinde|salen|calorias|kcal|energia|macros|proteinas?|hidratos|carbohidratos|grasas?)\b\s*(?:\([^)]*\))?\s*:/.test(plano(sinMarcas(l)));
const soloCifras = (l) => { const p = plano(l); return /\b(kcal|calorias|proteinas?|hidratos|carbohidratos|grasas?|raciones|porciones|minutos|min)\b/.test(p) && p.replace(/[^a-z]/g, '').length < 60; };

// { nombre, raciones, minutos, kcal, proteina_g, carbos_g, grasa_g, ingredientes (una linea por ingrediente), preparacion
//   (un paso por linea), hallado: { ingredientes: n, pasos: n } } | null si no hay nada que leer
export function recetaDeTexto(texto) {
  const lineas = String(texto || '').replace(/\r/g, '').split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lineas.length) return null;
  const hayCabeceras = lineas.some((l) => ['ingredientes', 'pasos'].includes(cabeceraDe(l)));
  let nombre = '';
  let donde = 'antes';
  const ing = [], pasos = [], resto = [];
  for (const l of lineas) {
    const cab = cabeceraDe(l);
    if (cab) {
      donde = cab;
      // (lo que viene tras los dos puntos en la misma linea: «Ingredientes: 2 huevos, 60 g de pan»)
      const tras = sinMarcas(l).split(':').slice(1).join(':').trim();
      if (tras && cab === 'ingredientes') ing.push(...tras.split(/[;,]\s*/).map(sinVinieta).filter(Boolean));
      else if (tras && cab === 'pasos') pasos.push(sinNumero(tras));
      else if (tras && cab === 'macros') resto.push(tras);
      continue;
    }
    if (esDato(l)) { resto.push(l); continue; }
    if (donde === 'antes') {
      if (!nombre && !soloCifras(l) && !(pareceIngrediente(l) && !hayCabeceras)) { nombre = sinMarcas(l).replace(/^receta\s*(?:de|:)\s*/i, '').replace(/[:.]$/, '').slice(0, 80); continue; }
      if (hayCabeceras || soloCifras(l)) { resto.push(l); continue; }
      // (sin cabeceras: lo que empieza por una cantidad es ingrediente; lo demas, paso)
      if (pareceIngrediente(l) && !pasos.length) ing.push(sinVinieta(l)); else pasos.push(sinNumero(sinVinieta(l)));
      continue;
    }
    if (donde === 'ingredientes') { if (soloCifras(l) && !/\d\s*(?:g|gr|ml|kg|l)\b/.test(plano(l).replace(/\d+\s*g\s*(?:de\s+)?(?:proteinas?|hidratos|grasas?)/g, ''))) resto.push(l); else ing.push(sinVinieta(l)); continue; }
    if (donde === 'pasos') { pasos.push(sinNumero(sinVinieta(l))); continue; }
    resto.push(l);
  }
  const c = cifrasDeTexto([...lineas.filter((l) => cabeceraDe(l)).map((l) => l.split(':')[0]), ...resto, ...(hayCabeceras ? [] : lineas.filter(soloCifras))].join('\n'));
  if (!nombre && !ing.length && !pasos.length) return null;
  return {
    nombre, raciones: c.raciones && c.raciones >= 1 && c.raciones <= 20 ? c.raciones : null, minutos: c.minutos && c.minutos <= 600 ? c.minutos : null,
    kcal: c.kcal, proteina_g: c.proteina_g, carbos_g: c.carbos_g, grasa_g: c.grasa_g,
    ingredientes: ing.map((x) => x.replace(/\s+/g, ' ')).filter(Boolean).join('\n'),
    preparacion: pasos.filter(Boolean).join('\n'),
    hallado: { ingredientes: ing.length, pasos: pasos.length },
  };
}

// Lo que se pone en el formulario: solo lo hallado (lo demas se queda como estaba)
export function camposDeReceta(r) {
  if (!r) return {};
  const out = {};
  for (const k of ['nombre', 'ingredientes', 'preparacion']) if (r[k]) out[k] = r[k];
  for (const k of ['raciones', 'minutos', 'kcal', 'proteina_g', 'carbos_g', 'grasa_g']) if (r[k] != null) out[k] = r[k];
  return out;
}
// «Nombre, 6 ingredientes, 4 pasos y sus macros» / «No he sabido leer nada»
export function textoHallado(r) {
  if (!r) return 'No he sabido leer nada de ese texto';
  const partes = [r.nombre ? 'el nombre' : null, r.hallado.ingredientes ? (r.hallado.ingredientes === 1 ? '1 ingrediente' : `${r.hallado.ingredientes} ingredientes`) : null,
    r.hallado.pasos ? (r.hallado.pasos === 1 ? '1 paso' : `${r.hallado.pasos} pasos`) : null, r.raciones != null ? 'las raciones' : null, r.minutos != null ? 'el tiempo' : null,
    r.kcal != null || r.proteina_g != null ? 'sus macros' : null].filter(Boolean);
  if (!partes.length) return 'No he sabido leer nada de ese texto';
  const frase = partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}` : partes[0];
  return `He rellenado ${frase}. Rep\u00e1salo antes de guardar.`;
}
