// (4/12/2026, capítulo de técnicas avanzadas, entrega 3: FBE Esencial; aprobado el 3/12/2026, decisión C) Quién puede usar
// una técnica avanzada (punto 11) y cuál le toca a un ejercicio atascado en el árbol (punto 12, P: 'arbol_tecnica', apagado).
// Lógica pura.
import { materialNecesario } from './material.js';
import { normal } from './busqueda.js';

// (11) Solo quien lleva más de un año entrenando (su cuestionario más el tiempo en el plan) y más de 24 semanas en FBE
// Esencial, sin molestias abiertas
export const PUEDE_TECNICA = { meses: 12, semanas: 24 };
export const puedeTecnicas = ({ mesesEntrenando = null, semanaDelPlan = null, molestia = false } = {}) =>
  !molestia && Number(mesesEntrenando) > PUEDE_TECNICA.meses && Number(semanaDelPlan) > PUEDE_TECNICA.semanas;

// (12) En un ejercicio pequeño o de máquina: parciales en estiramiento donde encajan (curl femoral, jalón y remos, curl de
// bíceps y elevaciones laterales) y serie descendente en el resto de máquinas y poleas. Nunca en un básico, en lo que va por
// tiempo ni en un ejercicio con barra libre o sin máquina → id de la técnica | null
const PARCIALES = /\bcurl femoral\b|\bleg curl\b|\bjalon\b|\bremo\b|\bcurl (de )?biceps\b|\bcurl\b.*\bbiceps\b|\belevacion(es)? lateral(es)?\b/;
export function tecnicaArbol(ej) {
  if (!ej || ej.por_tiempo) return null;
  const tipos = Array.isArray(ej.tipo) ? ej.tipo : ej.tipo ? [ej.tipo] : [];
  if (tipos.includes('basico')) return null;
  const mat = materialNecesario(ej.nombre) || [];
  const conBarra = mat.some((o) => o.includes('barra'));
  const maquina = mat.some((o) => o.includes('maquinas') || o.includes('poleas'));
  const n = normal(ej.nombre || '');
  if (PARCIALES.test(n) && !conBarra && (maquina || mat.some((o) => o.includes('mancuernas')))) return 'parciales';
  if (maquina && !conBarra) return 'serie-descendente';
  return null;
}

// (punto 13) «Especializar un músculo» (FBE Equipo, herramienta del coach): mientras dura, la app sugiere una técnica en la
// última serie del último ejercicio pequeño o de máquina de ese músculo (la pone el coach con su selector; la app no cambia
// nada). Si ya hay una técnica en ese músculo, nada. pautas: las de la semana (en su orden); ejercicios: { id: ejercicio }
// → { ejercicio, tecnica } | null
const TEC_NOTA = /T\u00e9cnica \(\u00faltima serie\)/;
export function tecnicaEspecial(grupo, pautas = [], ejercicios = {}) {
  const suyas = (pautas || []).filter((p) => (ejercicios[p.ejercicio_id]?.grupos_musculares || [])[0] === grupo);
  if (!suyas.length || suyas.some((p) => TEC_NOTA.test(String(p.notas_coach || '')))) return null;
  for (let i = suyas.length - 1; i >= 0; i--) {
    const ej = ejercicios[suyas[i].ejercicio_id];
    const t = tecnicaArbol(ej);
    if (t) return { ejercicio: ej.nombre || 'Ejercicio', tecnica: t };
  }
  return null;
}
const NOMBRE_TEC = { parciales: 'parciales en estiramiento', 'serie-descendente': 'serie descendente' };
export const textoTecnicaEspecial = (x) => `Mientras dure, si quieres, una técnica en la última serie de ${String(x.ejercicio).toLocaleLowerCase('es')}: ${NOMBRE_TEC[x.tecnica] || x.tecnica}. Se elige en su selector de técnica.`;
