// (4/12/2026, capítulo de carga y repeticiones, puntos 11 a 14; aprobado por Pelayo el 3/12 a las 21:52) Para el coach: cómo
// quedan repartidas las series de la semana por repeticiones, el porcentaje del máximo estimado junto a los kilos (y si
// kilos, repeticiones y RPE no cuadran) y dos avisos de «Antes de publicar». Solo se enseña: la app no cambia nada.
// Lógica pura (test/reps-coach.test.mjs). Los porcentajes del reparto son recomendación, no un estudio: por eso son avisos.
import { num, tieneDetalle } from './calculos.js';
import { tipoDe } from './seleccion.js';

const n = (x) => (x === null || x === undefined || x === '' || Number.isNaN(Number(x)) ? null : Number(x));

// Las repeticiones pautadas de cada serie: las de su detalle si las lleva; si no, el centro de su rango (6-10 → 8)
export function repsDeSeries(p) {
  if (!p) return [];
  const centro = (a, b) => (a != null && b != null ? (a + b) / 2 : a ?? b);
  const base = centro(n(p.reps_min), n(p.reps_max));
  if (tieneDetalle(p)) return p.series_detalle.map((s) => n(s?.reps) ?? base).filter((r) => r != null && r > 0);
  const k = Math.max(0, Math.min(20, Number(p.series) || 0));
  return base != null && base > 0 ? Array.from({ length: k }, () => base) : [];
}

// pautas: [pauta]; ejercicios: { id: ejercicio } → { bajas (de 1 a 5), medias (de 6 a 15), altas (más de 15), total, pct } | null
// (lo que va por tiempo no cuenta)
export function repartoRepeticiones({ pautas = [], ejercicios = {} } = {}) {
  const r = { bajas: 0, medias: 0, altas: 0, total: 0 };
  for (const p of pautas || []) {
    if (ejercicios?.[p?.ejercicio_id]?.por_tiempo) continue;
    for (const x of repsDeSeries(p)) { r[x < 6 ? 'bajas' : x > 15 ? 'altas' : 'medias'] += 1; r.total += 1; }
  }
  if (!r.total) return null;
  const pc = (k) => Math.round((r[k] / r.total) * 100);
  return { ...r, pct: { bajas: pc('bajas'), medias: pc('medias'), altas: pc('altas') } };
}
export const textoRepartoReps = (r) => (r ? `Por repeticiones: ${r.pct.bajas} % de 1 a 5 · ${r.pct.medias} % de 6 a 15 · ${r.pct.altas} % de más de 15.` : '');

// Decisión E: aviso, nunca bloqueo, y con límites anchos. Músculo: más de un 20 % por debajo de 6 o por encima de 15. Fuerza
// (el perfil «Fuerza» de sus reglas): menos de la mitad por debajo de 6. Con pocas series, nada.
export const AVISO_REPS = {
  bajas: 'Para ganar músculo, más de un 20 % de las series por debajo de 6 repeticiones es mucho: cuesta acumular trabajo.',
  altas: 'Más de un 20 % de las series por encima de 15: cansan mucho y en ellas se calcula peor el esfuerzo.',
  fuerza: 'Perfil Fuerza con menos de la mitad de las series por debajo de 6.',
};
export const MIN_SERIES_REPARTO = 6;
export function avisosRepartoReps(r, { fuerza = false } = {}) {
  if (!r || r.total < MIN_SERIES_REPARTO) return [];
  if (fuerza) return r.bajas / r.total < 0.5 ? [{ clave: 'fuerza', texto: AVISO_REPS.fuerza }] : [];
  const out = [];
  if (r.bajas / r.total > 0.2) out.push({ clave: 'bajas', texto: AVISO_REPS.bajas });
  if (r.altas / r.total > 0.2) out.push({ clave: 'altas', texto: AVISO_REPS.altas });
  return out;
}

// ---------- Punto 13: el porcentaje del máximo estimado, junto a los kilos ----------
// Con la fórmula de toda la app (Epley más las repeticiones en reserva, la de e1rm): las repeticiones que corresponden a
// esos kilos a ese RPE. Por encima del máximo estimado, nada.
export function repsParaRpe(kg, mejor, rpe) {
  const k = n(kg), m = n(mejor), r = n(rpe);
  if (!(k > 0) || !(m > 0) || r == null || k >= m) return null;
  return Math.max(1, Math.round(30 * (m / k - 1) - (10 - r)));
}
const repsTxt = (x) => (x === 1 ? 'le corresponde 1 repetición' : `le corresponden unas ${x} repeticiones`);
// Lo pautado de un ejercicio para esta cuenta: los kilos más altos, su RPE (o el RIR pasado a RPE) y su rango
export function cargaDePauta(p) {
  if (!p) return null;
  const rpeDe = (o) => { const r = n(o?.rpe) ?? n(o?.rpe_objetivo); if (r != null) return r; const i = n(o?.rir) ?? n(o?.rir_objetivo); return i != null ? 10 - i : null; };
  if (tieneDetalle(p)) {
    const s = p.series_detalle.filter((x) => n(x?.kg) > 0).reduce((a, x) => (!a || n(x.kg) > n(a.kg) ? x : a), null);
    if (!s) return null;
    const reps = n(s.reps) ?? n(p.reps_max) ?? n(p.reps_min);
    return { kg: n(s.kg), rpe: rpeDe(s) ?? rpeDe(p), min: reps, max: reps };
  }
  const kg = n(p.carga_sugerida_kg);
  return kg > 0 ? { kg, rpe: rpeDe(p), min: n(p.reps_min) ?? n(p.reps_max), max: n(p.reps_max) ?? n(p.reps_min) } : null;
}
// → null | { pct, reps, texto: 'A RPE 8 le corresponden unas 6 repeticiones.', noCuadra: 'No cuadra: …' | null }
export function lecturaCarga({ kg, rpe, min = null, max = null }, mejor) {
  const k = n(kg), m = n(mejor);
  if (!(k > 0) || !(m > 0) || n(rpe) == null) return null;
  const reps = repsParaRpe(k, m, rpe);
  if (reps == null) return null;
  const pct = Math.round((k / m) * 100);
  const a = n(min), b = n(max) ?? a;
  const fuera = a != null && (reps < a - 2 || reps > b + 2);
  return {
    pct, reps, texto: `A RPE ${num(rpe)} ${repsTxt(reps)}.`,
    noCuadra: fuera ? `No cuadra: con ${num(k, 2)} kg (${pct} %) a RPE ${num(rpe)} ${repsTxt(reps).replace(' unas ', ' ')}, no ${a === b ? a : `de ${a} a ${b}`}.` : null,
  };
}

// ---------- Punto 14: dos avisos en «Antes de publicar» ----------
// Un rango por debajo de 3 repeticiones fuera de una semana de peaking (y de lo que va por tiempo) y un ejercicio de
// aislamiento por debajo de 6. (Por encima de 30, ya avisa «¿Son kilos?».)
export function avisosRepeticiones({ sesiones = [], pautas = {}, ejercicios = {}, foco = null } = {}) {
  const out = [];
  if (foco === 'peaking') return out;
  for (const s of sesiones || []) for (const p of pautas?.[s.id] || []) {
    const e = ejercicios?.[p?.ejercicio_id];
    if (!e || e.por_tiempo) continue;
    const reps = tieneDetalle(p) ? p.series_detalle.map((x) => n(x?.reps)).filter((x) => x != null && x > 0) : [n(p.reps_min), n(p.reps_max)].filter((x) => x != null && x > 0);
    if (!reps.length) continue;
    const lo = Math.min(...reps), hi = Math.max(...reps);
    const nombre = e.nombre || 'Un ejercicio';
    if (hi < 3) out.push({ sesion: s.nombre || '', pautaId: p.id, clave: 'reps-pocas', texto: `${nombre}: ${lo === hi ? `${lo} ${lo === 1 ? 'repetición' : 'repeticiones'}` : `de ${lo} a ${hi} repeticiones`} fuera de una semana de peaking.` });
    else if (hi < 6 && tipoDe(e) === 'aislamiento') out.push({ sesion: s.nombre || '', pautaId: p.id, clave: 'reps-aislamiento', texto: `${nombre} por debajo de 6 repeticiones: poco habitual en un ejercicio de aislamiento.` });
  }
  return out;
}
