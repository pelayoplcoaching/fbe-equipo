// (4/12/2026, capítulo de descansos entre series, puntos 12 y 13, decisión D; frases aprobadas el 3/12/2026) FBE Esencial:
// «Quiero sesiones más cortas». Quien lo elige: cada semana, 15 segundos menos de descanso en máquinas y ejercicios pequeños,
// hasta un minuto; nunca en los grandes con barra. Si una semana pierde repeticiones con el mismo peso en un ejercicio, ese
// vuelve al descanso de la semana anterior y se queda ahí. Lo puede quitar cuando quiera: todo vuelve a lo de antes.
// Sale apagado (P: 'sesiones_cortas'). Se guarda en esencial_arbol (123): 'descanso:elegido' y, por ejercicio,
// 'descanso:<ejercicio>' = { seg, antes, fijo }. El descanso de la pauta no se toca: la sesión usa el de aquí.
// Se ofrece a quien marca poco tiempo tres veces en dos semanas (en este móvil), y en «Tu rutina». Lógica pura.
import { DESCANSO_TIPO, tipoDescanso } from './calculos.js';

export const CORTOS = { paso: 15, minimo: 60, veces: 3, dias: 14, pocoHasta: 30 };
export const CLAVE_ELEGIDO = 'descanso:elegido';
export const claveCorto = (ejercicioId) => `descanso:${ejercicioId}`;
export const OPCION_CORTOS = 'Quiero sesiones más cortas';
export const QUITAR_CORTOS = 'Quitar las sesiones más cortas';
export const TEXTO_ELEGIR_CORTOS = 'Cada semana te quito 15 segundos de descanso en máquinas y ejercicios pequeños, hasta un minuto. Si en alguno pierdes repeticiones, ahí lo dejo como estaba. Los grandes con barra no se tocan.';
export const NOTA_CORTOS = 'Esta semana, 15 segundos menos de descanso en máquinas y pequeños.';
export const textoVueltaCorto = (nombre) => `En ${String(nombre || 'un ejercicio').toLocaleLowerCase('es')} hiciste menos repeticiones con el mismo peso: vuelve a su descanso de antes y ahí se queda.`;
export const TEXTO_OFRECER_CORTOS = 'Llevas varias sesiones con poco tiempo. Hay dos formas de acortarlas sin perder resultados: la sesión corta de hoy o descansos algo más breves cada semana.';

const dias = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
// (13) Las veces que marcó poco tiempo (en este móvil): se apunta una por día y se guardan las del último mes
export function apuntarPocoTiempo(fechas = [], hoy) {
  const xs = [...new Set([...(Array.isArray(fechas) ? fechas : []), hoy].filter((f) => /^\d{4}-\d{2}-\d{2}$/.test(String(f))))].filter((f) => dias(f, hoy) >= 0 && dias(f, hoy) <= 30);
  return xs.sort();
}
export const tocaOfrecer = (fechas = [], hoy) => (Array.isArray(fechas) ? fechas : []).filter((f) => dias(f, hoy) >= 0 && dias(f, hoy) < CORTOS.dias).length >= CORTOS.veces;

// ¿Se acorta este ejercicio? Máquinas y pequeños: no los grandes con barra ni lo que va por tiempo
export const seAcorta = (ej) => !!ej && !ej.por_tiempo && tipoDescanso(ej) !== 'basico';
const n = (x) => (x === null || x === undefined || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
const marca = (ss) => {
  const xs = (ss || []).filter((s) => Number(s.reps) > 0 && !s.sustituto_id);
  if (!xs.length) return null;
  return { kg: Math.max(...xs.map((s) => Number(s.kg) || 0)), reps: xs.reduce((t, s) => t + Number(s.reps), 0), series: xs.length };
};
// Pierde repeticiones: mismo peso (el más alto), las mismas series o más, y menos repeticiones en total que la semana anterior
export function pierdeReps(ahora = [], antes = []) {
  const a = marca(ahora), b = marca(antes);
  return !!a && !!b && a.kg > 0 && a.kg === b.kg && a.series >= b.series && a.reps < b.reps;
}

// (12, el motor) Al preparar la semana siguiente. ejercicios: [{ id, ejercicio, descanso (el de su pauta, segundos | null),
// hechas (las de la semana hecha), antes (las de la anterior) }] (uno por ejercicio); estados: los 'descanso:' guardados;
// elegido: si lo tiene puesto → { cambios: { clave: valor | null }, baja: bool, vueltas: [nombre] }
export function cortosSemana({ ejercicios = [], estados = {}, elegido = false } = {}) {
  const cambios = {}, vueltas = [];
  let baja = false;
  if (!elegido) {
    // lo quitó: todo vuelve a lo de antes (se borra lo guardado; la sesión usa otra vez el de su pauta)
    for (const k of Object.keys(estados || {})) if (k.startsWith('descanso:') && k !== CLAVE_ELEGIDO) cambios[k] = null;
    return { cambios, baja, vueltas };
  }
  for (const x of ejercicios || []) {
    const ej = x.ejercicio;
    if (!seAcorta(ej)) continue;
    const k = claveCorto(ej.id);
    const est = estados?.[k] || null;
    const deSuPauta = n(x.descanso) ?? DESCANSO_TIPO[tipoDescanso(ej)];
    const actual = n(est?.seg) ?? deSuPauta;
    const antes = n(est?.antes) ?? deSuPauta;
    if (est?.fijo) continue;
    // la semana hecha ya iba acortada y perdió repeticiones con el mismo peso: vuelve al de la semana anterior y se queda
    if (est && actual < antes && pierdeReps(x.hechas, x.antes)) {
      cambios[k] = { seg: Math.min(antes, actual + CORTOS.paso), antes, fijo: true };
      vueltas.push(ej.nombre || '');
      continue;
    }
    if (actual > CORTOS.minimo) {
      cambios[k] = { seg: Math.max(CORTOS.minimo, actual - CORTOS.paso), antes, fijo: false };
      baja = true;
    }
  }
  return { cambios, baja, vueltas };
}

// (la sesión) Los ejercicios de hoy con su descanso acortado (solo con «sesiones más cortas» puesto)
export function conCortos(pautas = [], estados = {}, elegido = false) {
  if (!elegido || !estados) return pautas;
  return (pautas || []).map((p) => { const e = estados[claveCorto(p.ejercicio_id)]; return e && n(e.seg) ? { ...p, descanso_seg: n(e.seg) } : p; });
}
