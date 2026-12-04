// (3/12/2026, capítulo de carga y repeticiones; aprobado por Pelayo a las 21:52) «Por qué este rango»: una línea para la hoja
// de cada ejercicio. Solo cuando las repeticiones de la pauta son las del motor para ese ejercicio; si el coach escribió
// otras, no se dice nada. Lógica pura (test/carga.test.mjs). Va en su trozo: la sesión lo pide al abrir la hoja.
import { REGLAS_FBE } from './motor/reglas.js';
import { rangoDe } from './motor/modelos.js';

const tipos = (e) => (Array.isArray(e?.tipo) ? e.tipo : e?.tipo ? [e.tipo] : []);
// Las cuatro frases aprobadas: grande, multiarticular, pequeño y rango propio alto (hasta 20). Y la del jalón y el face pull
// (un multiarticular con su rango de 10 a 15), aprobada a las 22:02
export const POR_QUE_RANGO = {
  basico: 'es un ejercicio grande, y aquí el peso es lo que más cuenta.',
  multiarticular: 'peso suficiente y repeticiones para notar bien el músculo.',
  aislamiento: 'en un ejercicio pequeño, el gesto se controla mejor con algo menos de peso y más repeticiones.',
  largo: 'un músculo pequeño que responde bien a series largas.',
  notar: 'aquí importa más notar el músculo que mover mucho peso.',
};
const DE_SU_TIPO = { basico: [6, 10], multiarticular: [8, 12], aislamiento: [10, 15] };

// ejercicio: { nombre, tipo, por_tiempo }; pauta: { reps_min, reps_max, prioridad } → 'De 6 a 10: …' | null
export function porQueRango({ ejercicio = null, pauta = null, reglas = REGLAS_FBE } = {}) {
  if (!ejercicio || ejercicio.por_tiempo || !tipos(ejercicio).length) return null;
  const lo = Number(pauta?.reps_min), hi = Number(pauta?.reps_max);
  if (!(lo >= 1) || !(hi > lo)) return null;
  const [a, b] = rangoDe({ pauta: pauta || {}, ejercicio, reglas });
  if (a !== lo || b !== hi) return null;
  const t = tipos(ejercicio);
  const tipo = t.includes('basico') ? 'basico' : t[0] === 'aislamiento' ? 'aislamiento' : 'multiarticular';
  const propio = Object.keys(reglas.porSerie?.rangosEjercicio || {}).some((k) => String(ejercicio.nombre || '').toLowerCase().includes(k));
  const clave = hi >= 20 ? 'largo' : DE_SU_TIPO[tipo][0] === lo && DE_SU_TIPO[tipo][1] === hi ? tipo : propio && tipo === 'multiarticular' && lo === 10 && hi === 15 ? 'notar' : null;
  return clave ? `De ${lo} a ${hi}: ${POR_QUE_RANGO[clave]}` : null;
}
