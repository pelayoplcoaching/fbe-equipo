// (4/12/2026, capítulo de sobrecarga progresiva, FBE Equipo, punto 18) «El árbol, a un toque»: cuando un ejercicio lleva
// tres semanas sin mejorar, las herramientas para salir del atasco, en su orden y con la recomendada primero. En FBE
// Equipo la app no aplica ninguna: el coach elige una en «Programar según FBE» y se aplica como cualquier otra propuesta.
import { tipoDe } from './seleccion.js';
import { ponerReferencia, pideReferencia } from './referencia-coach.js';

const num = (v) => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const dos = (x) => Math.round(x * 100) / 100;
const conDetalle = (p) => Array.isArray(p?.series_detalle) && p.series_detalle.length > 0;

// Las del capítulo de sobrecarga progresiva (de la más barata a la más cara) y, del capítulo de volumen, las dos que van
// antes de la escalera: quitar una serie si no se recupera y comprobar su esfuerzo si puede estar quedándose corto
export const HERRAMIENTAS = { menos: 'Una serie menos', referencia: 'Serie de referencia', ensanchar: 'Ensanchar el rango', lento: 'Bajar más despacio', serie: 'Una serie más', bajar: 'Bajar un 10 %', cambiar: 'Cambiarlo' };
export const MIN_SERIES = 2;           // «una serie menos», nunca por debajo de dos
// En qué pregunta del árbol se ha parado (lo lee el coach, encima de las herramientas)
export const PARADA = {
  mal: 'Lleva tres semanas sin mejorar y no se está recuperando. Antes que añadir, quitar:',
  dudas: 'Lleva tres semanas sin mejorar, pero puede estar quedándose corto. Antes de nada, comprobarlo:',
  lejos: 'Lleva tres semanas sin mejorar y la mayoría de sus series se quedan lejos. Antes que añadir series, subir el esfuerzo:',
  atasco: 'Lleva tres semanas sin mejorar. Para salir del atasco:',
};
export const paradaDe = ({ mal = false, dudas = false, lejos = false } = {}) => (mal ? 'mal' : dudas ? 'dudas' : lejos ? 'lejos' : 'atasco');
export const NOTA_LENTO = 'Baja en tres segundos las dos últimas repeticiones de cada serie.';
export const COMO_CAMBIARLO = 'Para cambiarlo, cierra esta hoja y toca su nombre en el editor: te propone los del mismo movimiento.';
export const SALTO_GRANDE = 0.10;      // un salto de más de un 10 % del peso: mejor más repeticiones antes de saltar
export const TOPE_SERIES = 4;          // «una serie más», como mucho hasta cuatro
export const TOPE_RANGO = { aislamiento: 20, resto: 15 };

// Los kilos con los que trabaja la propuesta (los más altos, si va serie a serie); null si no lleva kilos
const kilosDe = (p) => (conDetalle(p) ? Math.max(0, ...p.series_detalle.map((x) => num(x.kg) || 0)) || null : num(p?.carga_sugerida_kg));

// propuesta: lo que el motor propone para la semana que se programa (los campos de la pauta); ejercicio: el de la biblioteca;
// salto: el de sus reglas en ese ejercicio (kg); nota: la nota que ya lleva la pauta de destino
// (capítulo de volumen) mal: no se está recuperando (llega mal, check-in bajo o molestia en la zona): primero, «Una serie
// menos»; dudas: puede estar quedándose corto: primero, «Serie de referencia» (solo si puedeReferencia: tiene la tabla y el
// ejercicio vale); lejos: la mayoría de sus series se quedan lejos: «Una serie más» pasa al final
// → [{ id, clave, etiqueta, propuesta | null, extra: { notas_coach } | null, recomendada }] (la recomendada, la primera)
export function herramientasArbol({ propuesta, ejercicio = null, salto = 2.5, nota = null, mal = false, dudas = false, lejos = false, puedeReferencia = false } = {}) {
  if (!propuesta) return [];
  const out = [];
  const tipo = tipoDe(ejercicio);
  const kg = kilosDe(propuesta);
  const pon = (clave, datos) => out.push({ id: `arbol-${clave}`, clave, etiqueta: HERRAMIENTAS[clave], propuesta: null, extra: null, ...datos });
  const series = conDetalle(propuesta) ? propuesta.series_detalle.length : Math.round(num(propuesta.series) || 0);
  // (antes de la escalera) una serie menos, nunca por debajo de dos; y la serie de referencia, como frase en su nota
  const menos = !ejercicio?.por_tiempo && series > MIN_SERIES
    ? { propuesta: conDetalle(propuesta) ? { ...propuesta, series: series - 1, series_detalle: propuesta.series_detalle.slice(0, series - 1).map((x) => ({ ...x })) } : { ...propuesta, series: series - 1 } } : null;
  const referencia = puedeReferencia && !pideReferencia(nota) ? { propuesta: { ...propuesta }, extra: { notas_coach: ponerReferencia(nota, true) } } : null;
  if (mal && menos) pon('menos', menos);
  if (dudas && referencia && !(mal && menos)) pon('referencia', referencia);
  // 1. Ensanchar el rango: dos repeticiones más de techo (hasta 15, o 20 en los pequeños). Va la primera si el salto es grande
  const max = num(propuesta.reps_max), tope = tipo === 'aislamiento' ? TOPE_RANGO.aislamiento : TOPE_RANGO.resto;
  const grande = kg != null && kg > 0 && num(salto) > 0 && num(salto) / kg > SALTO_GRANDE;
  const ensanchar = !conDetalle(propuesta) && max != null && max < tope ? { propuesta: { ...propuesta, reps_max: Math.min(tope, max + 2) } } : null;
  if (ensanchar && grande) pon('ensanchar', ensanchar);
  // 2. Bajar más despacio: mismo peso y repeticiones, con la frase en su nota (no en lo que va por tiempo ni si ya la lleva)
  if (!ejercicio?.por_tiempo && !String(nota || '').includes(NOTA_LENTO)) pon('lento', { propuesta: { ...propuesta }, extra: { notas_coach: [String(nota || '').trim(), NOTA_LENTO].filter(Boolean).join(' ') } });
  // 3. Una serie más (si hace menos de cuatro); si la mayoría de sus series se quedan lejos, al final: antes, apretar
  const mas = series >= 1 && series < TOPE_SERIES
    ? { propuesta: conDetalle(propuesta) ? { ...propuesta, series: series + 1, series_detalle: [...propuesta.series_detalle.map((x) => ({ ...x })), { ...propuesta.series_detalle[series - 1] }] } : { ...propuesta, series: series + 1 } } : null;
  if (mas && !lejos && !mal) pon('serie', mas);
  // 4. Bajar un 10 % (redondeado a su salto) y volver a subir
  if (kg != null && kg > 0) {
    const paso = num(salto) > 0 ? num(salto) : 2.5;
    const baja = (k) => { let t = Math.round((k * 0.9) / paso) * paso; if (t >= k) t = k - paso; return dos(Math.max(0, t)); };
    pon('bajar', { propuesta: conDetalle(propuesta) ? { ...propuesta, series_detalle: propuesta.series_detalle.map((x) => (num(x.kg) > 0 ? { ...x, kg: baja(num(x.kg)) } : { ...x })) } : { ...propuesta, carga_sugerida_kg: baja(kg) } });
  }
  if (ensanchar && !grande) pon('ensanchar', ensanchar);
  if (mas && (lejos || mal)) pon('serie', mas);
  if (menos && !out.some((x) => x.clave === 'menos')) pon('menos', menos);
  if (referencia && !out.some((x) => x.clave === 'referencia')) pon('referencia', referencia);
  // 5. Cambiarlo: lo último, y lo hace el coach en el editor
  pon('cambiar', {});
  return out.map((x, i) => ({ ...x, recomendada: i === 0 }));
}
