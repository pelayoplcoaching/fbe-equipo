// (4/12/2026, capítulo de periodización, punto 10, decisión D; aprobado por Pelayo a las 10:02) «El bloque de un toque»: las
// progresiones del capítulo como botones en «Preparar las semanas siguientes» (FBE Equipo). No deciden por el coach: rellenan
// las semanas en borrador y él las revisa antes de publicar. Cada semana sale de la anterior (paso: 1, 2, 3, 4).
//   kilos      un salto de peso por semana, mismas series y repeticiones (lo de siempre)
//   rpe        mismas repeticiones y medio punto más de esfuerzo por semana (de 7-8 a 9-10 en cuatro semanas)
//   serie      una serie más por semana en los ejercicios que no son básicos, hasta 5
//   Para avanzados (solo FBE Equipo):
//   baja       cada semana menos repeticiones y más peso: 8, 6, 4, 3 (en ejercicios pequeños, 14, 12, 10, 8)
//   alza       dos repeticiones más cada semana, con el mismo esfuerzo
//   ondulante  alterna semanas de más y de menos repeticiones: 10-12, 6-8, 8-10, 4-6 (en pequeños, sin bajar de 6)
// En las tres de avanzados, los kilos se recalculan desde los de la semana anterior para las repeticiones nuevas (la
// fórmula de Epley, la misma de la marca estimada), al salto del ejercicio; sin kilos, la pauta va sin kilos. Las que
// van serie a serie (series_detalle) solo suben kilos o esfuerzo. Lógica pura.
import { progresarPauta } from './progresion.js';
import { incrementoCarga, tieneDetalle } from './calculos.js';

export const PROGRESIONES = [
  { id: 'kilos', nombre: 'Subir kilos', que: 'Mismas series y repeticiones, un salto más de peso cada semana.' },
  { id: 'rpe', nombre: 'RPE progresivo', que: 'Mismas repeticiones y medio punto más de esfuerzo cada semana.' },
  { id: 'serie', nombre: 'Una serie más', que: 'Una serie más cada semana en los ejercicios que no son básicos, hasta 5.' },
  { id: 'baja', nombre: 'Repeticiones a la baja', avanzados: true, que: 'Cada semana, menos repeticiones y más peso: 8, 6, 4 y 3 (en los pequeños, 14, 12, 10 y 8).' },
  { id: 'alza', nombre: 'Repeticiones al alza', avanzados: true, que: 'Dos repeticiones más cada semana, con el mismo esfuerzo.' },
  { id: 'ondulante', nombre: 'Ondulante por semanas', avanzados: true, que: 'Semanas de más y de menos repeticiones: 10-12, 6-8, 8-10 y 4-6 (en los pequeños, sin bajar de 6).' },
];
export const ROTULO_AVANZADOS = 'Para avanzados';
export const CASILLA_DESCARGA = 'Acabar en descarga';
export const progresionDe = (id) => PROGRESIONES.find((x) => x.id === id) || null;
// Lo que cada una pone en las opciones de siempre (las dos primeras usan las de progresion.js)
export const OPCIONES_DE = { kilos: { kg: 'salto', rpe: 0, rir: 0, reps: 0 }, rpe: { kg: 'igual', rpe: 0.5, rir: -0.5, reps: 0 } };

const BAJA = { grande: [8, 6, 4, 3], pequeno: [14, 12, 10, 8] };
const ONDA = { grande: [[10, 12], [6, 8], [8, 10], [4, 6]], pequeno: [[12, 15], [8, 10], [10, 12], [6, 8]] };
const n = (x) => (x === null || x === undefined || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
const pequeno = (ej) => { const t = Array.isArray(ej?.tipo) ? ej.tipo : ej?.tipo ? [ej.tipo] : []; return t.includes('aislamiento') && !t.includes('basico'); };
const basico = (ej) => (Array.isArray(ej?.tipo) ? ej.tipo : ej?.tipo ? [ej.tipo] : []).includes('basico');
const medio = (p) => { const a = n(p.reps_min), b = n(p.reps_max); return a != null && b != null ? (a + b) / 2 : a ?? b; };
// Los kilos para otras repeticiones con el mismo esfuerzo (Epley), al salto del ejercicio
export function kgParaReps(kg, repsAntes, repsAhora, nombre = '') {
  const k = n(kg), r0 = n(repsAntes), r1 = n(repsAhora);
  if (!(k > 0) || !(r0 > 0) || !(r1 > 0)) return k;
  const rm = k * (1 + r0 / 30);
  const paso = incrementoCarga(nombre, k);
  const t = Math.round((rm / (1 + r1 / 30)) / paso) * paso;
  return t > 0 ? Math.round(t * 100) / 100 : k;
}

// La pauta de la semana siguiente con esa progresión. tipo: un id de PROGRESIONES (o null: las opciones de siempre);
// opciones: las de progresion.js (para null); paso: qué semana es (1 a 4); ejercicio: { nombre, tipo }; descarga: esta
// semana es la de descarga (la de siempre, sobre la anterior)
export function pautaSiguiente(p, { tipo = null, opciones = undefined, paso = 1, ejercicio = {}, descarga = false } = {}) {
  const nombre = ejercicio?.nombre || '';
  if (descarga) return progresarPauta(p, OPCIONES_DE.kilos, { nombre, descarga: true });
  if (!tipo || tipo === 'kilos' || tipo === 'rpe') return progresarPauta(p, tipo ? OPCIONES_DE[tipo] : opciones, { nombre });
  if (tieneDetalle(p)) return progresarPauta(p, OPCIONES_DE.kilos, { nombre });
  const f = { ...p };
  const i = (Math.max(1, Number(paso) || 1) - 1) % 4;
  if (tipo === 'serie') {
    if (!basico(ejercicio) && n(f.series) != null && n(f.series) < 5) f.series = Math.max(2, n(f.series) + 1);
    return f;
  }
  const antes = medio(p);
  if (tipo === 'baja') { const r = BAJA[pequeno(ejercicio) ? 'pequeno' : 'grande'][i]; f.reps_min = r; f.reps_max = r; }
  else if (tipo === 'alza') { if (n(f.reps_min) != null) f.reps_min = n(f.reps_min) + 2; if (n(f.reps_max) != null) f.reps_max = n(f.reps_max) + 2; }
  else if (tipo === 'ondulante') { const [a, b] = ONDA[pequeno(ejercicio) ? 'pequeno' : 'grande'][i]; f.reps_min = a; f.reps_max = b; }
  else return f;
  if (n(f.carga_sugerida_kg) != null) f.carga_sugerida_kg = kgParaReps(f.carga_sugerida_kg, antes, medio(f), nombre);
  return f;
}
