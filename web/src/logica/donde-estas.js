// (4/12/2026, capítulo de periodización, punto 3; frases aprobadas por Pelayo el 4/12/2026 a las 10:02) «Dónde estás», en
// una línea arriba de la semana (en la tarjeta del día). FBE Equipo: «Semana 5 de 8 · Volumen · descarga en la semana 8»
// (con el plan del año, la fase en vez del foco). FBE Esencial: «Semana 7 de 12 con esta rutina» y, pasadas las 12,
// «Semana 14 con esta rutina». Lógica pura.
import { NOMBRE_FOCO } from './calculos.js';

export const SEMANAS_RUTINA_ESENCIAL = 12;
const dias = (a, b) => Math.round((Date.parse(`${String(b).slice(0, 10)}T12:00:00Z`) - Date.parse(`${String(a).slice(0, 10)}T12:00:00Z`)) / 864e5);

// semana: la de ahora ({ numero, foco }); semanas: las del bloque que ve; bloque: { fecha_inicio, fecha_fin }; fase: el nombre
// de su fase del plan del año, si la hay → la línea | null
export function dondeEstas({ semana = null, semanas = [], bloque = null, esencial = false, primeras = false, fase = null } = {}) {
  const n = Number(semana?.numero);
  if (!(n >= 1)) return null;
  if (esencial) {
    if (primeras) return null;
    return n <= SEMANAS_RUTINA_ESENCIAL ? `Semana ${n} de ${SEMANAS_RUTINA_ESENCIAL} con esta rutina` : `Semana ${n} con esta rutina`;
  }
  const porFechas = bloque?.fecha_inicio && bloque?.fecha_fin ? Math.round((dias(bloque.fecha_inicio, bloque.fecha_fin) + 1) / 7) : 0;
  const total = Math.max(porFechas, ...(semanas || []).map((w) => Number(w?.numero) || 0));
  const partes = [total >= n && total > 1 ? `Semana ${n} de ${total}` : `Semana ${n}`];
  const que = fase || (semana.foco ? NOMBRE_FOCO[semana.foco] : null);
  if (que) partes.push(que);
  const desc = semana.foco === 'descarga' ? null : (semanas || []).filter((w) => w?.foco === 'descarga' && Number(w.numero) > n).sort((a, b) => a.numero - b.numero)[0];
  if (desc) partes.push(`descarga en la semana ${desc.numero}`);
  return partes.join(' · ');
}
