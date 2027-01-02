// El récord del año (2/1/2027, aprobado por Pelayo: «Ponte con 1,2,3 y 4»): la mejor marca de este año en un ejercicio cuando
// no es la de siempre. Para quien lleva tiempo o vuelve de un parón, el récord de siempre tarda en llegar. Las reglas:
// · Cuenta desde el 1 de febrero: en enero, con el año recién empezado, casi cualquier serie lo sería.
// · Hacen falta tres sesiones de ese ejercicio este año antes de la de hoy (con dos, la tercera lo sería casi siempre).
// · Si hoy ya hay récord de siempre en ese ejercicio, manda ese: el del año no se dice.
// · Lo mide lo mismo que el récord de siempre (recordDe): el 1RM estimado si la serie dice cuánto costó, los kilos a esas
//   repeticiones o, sin carga, las repeticiones.
// Todo puro: no pide nada.
import { mejoresMarcas, recordsDeSesion, e1rm } from './calculos.js';
import { hoyISO } from './fechas.js';

export const DESDE_RECORD_ANIO = '02-01';
export const MIN_SESIONES_ANIO = 3;
export const anioDe = (fecha) => String(fecha || '').slice(0, 4);
export const cuentaElAnio = (hoy = hoyISO()) => String(hoy).slice(5) >= DESDE_RECORD_ANIO;

const sesionDe = (s) => s.sesion_id || s.fecha;
const delAnio = (series, anio) => (series || []).filter((s) => anioDe(s.fecha) === anio && Number(s.reps) > 0);

// Los del año de una sesión. series: las de hoy, en orden ({ ejercicio_id, nombre, kg, reps, rpe|rir, sesion_ejercicio_id,
// numero }); historial: las suyas de siempre; conSiempre: ids de ejercicio con récord de siempre hoy.
// → [{ ejercicio_id, nombre, s, r }], uno por ejercicio (el de 1RM estimado si lo hay), en el orden de la sesión
export function recordsDelAnio(series, historial, { sesionId = null, conSiempre = [], hoy = hoyISO() } = {}) {
  if (!cuentaElAnio(hoy) || !series?.length || !Array.isArray(historial)) return [];
  const anio = anioDe(hoy);
  const antes = delAnio(historial, anio).filter((s) => s.fecha <= hoy && (!sesionId || s.sesion_id !== sesionId));
  const sesiones = {};
  for (const s of antes) (sesiones[s.ejercicio_id] ||= new Set()).add(sesionDe(s));
  const fuera = new Set(conSiempre);
  const valen = series.filter((s) => !fuera.has(s.ejercicio_id) && (sesiones[s.ejercicio_id]?.size || 0) >= MIN_SESIONES_ANIO);
  if (!valen.length) return [];
  const clave = (s) => `${s.sesion_ejercicio_id}-${s.numero}`;
  const rec = recordsDeSesion(valen, mejoresMarcas(antes), clave);
  const out = new Map();
  for (const s of valen) {
    const r = rec[clave(s)];
    if (!r) continue;
    const ya = out.get(s.ejercicio_id);
    if (!ya || (r.tipo === 'e1rm' && (ya.r.tipo !== 'e1rm' || r.valor > ya.r.valor))) out.set(s.ejercicio_id, { ejercicio_id: s.ejercicio_id, nombre: s.nombre, s, r });
  }
  return [...out.values()];
}

// La mejor marca de este año de un ejercicio, para ponerla al lado de la de siempre. null si aún no cuenta, si no hay
// sesiones bastantes o si la del año ya es la de siempre. → { anio, tipo: 'e1rm' | 'reps', valor, serie }
export function mejorDelAnio(series, ejercicioId, hoy = hoyISO()) {
  if (!cuentaElAnio(hoy)) return null;
  const anio = anioDe(hoy);
  const suyas = (series || []).filter((s) => s.ejercicio_id === ejercicioId && Number(s.reps) > 0 && s.fecha <= hoy);
  const este = delAnio(suyas, anio);
  if (new Set(este.map(sesionDe)).size < MIN_SESIONES_ANIO) return null;
  const mejor = (lista, v) => lista.reduce((m, s) => { const x = v(s); return x != null && x > 0 && (!m || x > m.valor) ? { valor: x, serie: s } : m; }, null);
  const conCarga = suyas.some((s) => Number(s.kg) > 0);
  const v = conCarga ? (s) => (Number(s.kg) > 0 ? e1rm(s) : null) : (s) => Number(s.reps);
  const a = mejor(este, v), siempre = mejor(suyas, v);
  if (!a || !siempre || a.valor >= siempre.valor) return null;
  return { anio, tipo: conCarga ? 'e1rm' : 'reps', ...a };
}
