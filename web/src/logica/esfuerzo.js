// (3/12/2026, capítulo de esfuerzo) Cuánto apretar, en la sesión: la escala del esfuerzo a mano y tres líneas que salen al
// apuntar una serie. Funciones puras, probadas en test/esfuerzo.test.mjs. Textos aprobados por Pelayo el 3/12/2026 (15:03).
// En la app no sale el libro del que sale el capítulo ni su autor. Las dos apps: en FBE Esencial el esfuerzo se lee «te
// sobran», pero se guarda igual (RPE), así que las reglas son las mismas.
import { rpeObjetivo } from './ajuste-vivo.js';
import { tipoDe } from './seleccion.js';
import { esTopBackoff } from './calculos.js';

// ---------- La escala, para la ayuda del teclado del esfuerzo ----------
export const TITULO_ESCALA = 'La escala del esfuerzo';
export const IMAGEN_ESCALA = 'concepto-esfuerzo-escala';
// [RPE, lo que significa]
export const ESCALA = [[10, 'No salía otra.'], [9, 'Te sobraba una.'], [8, 'Dos.'], [7, 'Tres.']];
export const ESCALA_MEDIOS = 'Con duda, medio punto: 9,5 es «otra no, pero cabía algo más de peso»; 8,5, «una seguro, quizá dos».';
export const ESCALA_PISTA = 'Pista: si la última sube tan rápido como la primera, es un 7 o menos.';

// ---------- Las tres líneas ----------
export const LINEA_ULTIMA_CUESTA = 'Es normal que la última serie cueste más que la primera: con el mismo peso, el margen se acorta.';
export const LINEA_LIMITE_ULTIMA = 'El límite, mejor en la última serie: si llegas antes, las siguientes salen peor.';
export const LINEA_GRANDES_MARGEN = 'En los ejercicios grandes, deja margen: llegar aquí al límite cansa mucho y no da más.';

const num = (v) => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
// El esfuerzo pautado de un ejercicio (RPE, o 10 − RIR; null sin él)
export const objetivoDe = (pauta) => rpeObjetivo({ rpe: pauta?.rpe_objetivo, rir: pauta?.rir_objetivo });

// Qué línea toca al apuntar una serie (como mucho una): { clave: 'grandes' | 'limite' | 'ultima', texto } | null
//   pauta: la del ejercicio ({ series, rpe_objetivo, rir_objetivo }); ejercicio: el que hace (con su tipo y por_tiempo);
//   numero: la serie apuntada; total: las series que tiene delante (pautadas y añadidas); rpe: el que apunta;
//   corregida: es una serie ya hecha que corrige (no se dice nada); sube: la app le va a proponer más peso para la
//   siguiente (ajuste en vivo: entonces no se le dice que es normal quedarse lejos).
export function lineaEsfuerzo({ pauta = null, ejercicio = null, numero = 1, total = null, rpe = null, corregida = false, sube = false } = {}) {
  const r = num(rpe);
  if (corregida || r == null || !ejercicio || ejercicio.por_tiempo) return null;
  const n = Number(total ?? pauta?.series) || 0;
  const obj = objetivoDe(pauta);
  // con una serie tope y las demás con menos peso, o con cada serie pautada distinta, las series no se comparan entre sí:
  // ni «la última cuesta más» ni «el límite, en la última»
  const iguales = !esTopBackoff(pauta) && !(Array.isArray(pauta?.series_detalle) && pauta.series_detalle.length);
  if (r >= 10) {
    // (5) al límite en un ejercicio grande que tenía pautado menos
    if (tipoDe(ejercicio) === 'basico' && obj != null && obj < 10) return { clave: 'grandes', texto: LINEA_GRANDES_MARGEN };
    // (4) al límite antes de la última serie
    if (iguales && numero < n) return { clave: 'limite', texto: LINEA_LIMITE_ULTIMA };
    return null;
  }
  // (3) la primera de varias, algo por debajo de lo pautado: es lo normal
  if (iguales && numero === 1 && n >= 2 && obj != null && !sube && r >= 5 && obj - r >= 0.5 && obj - r <= 1.5) return { clave: 'ultima', texto: LINEA_ULTIMA_CUESTA };
  return null;
}

// Cada cuánto: «ultima» y «limite», una vez por sesión; «grandes», una vez por ejercicio y mes. Lo ya dicho se apunta en
// este móvil. → la clave de almacenamiento
export function claveLinea(clave, { atletaId, sesionId = null, ejercicioId = null, hoy = '' } = {}) {
  if (clave === 'grandes') return `fbe-esfuerzo-grandes-${atletaId}-${ejercicioId}-${String(hoy).slice(0, 7)}`;
  return `fbe-esfuerzo-${clave}-${atletaId}-${sesionId}`;
}
