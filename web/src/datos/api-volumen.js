// (3/12/2026, capítulo de volumen, entrega 1) Lo que hace falta para contar bien las series de un atleta: su nivel, su
// calibración (capítulo de esfuerzo) y la ficha de los ejercicios de estas dos semanas (cuáles son de los grandes y
// cuáles van por tiempo). Solo lee. Va en el trozo de Progreso (no al abrir la app).
import { lunesDe, sumarDias, hoyISO } from '../logica/fechas.js';
import { nivelVolumen, volumenSemana } from '../logica/volumen.js';
import { esPorSuCuenta } from '../logica/esencial.js';
import * as R from './api-referencia.js';

// → { nivel, calibracion, ejercicios, estaSemana, anterior } (cada semana: { [grupo]: { total, directas, indirectas, lejos, hechas } })
export async function volumenContado({ api, backend }, atletaId, { hoy = hoyISO() } = {}) {
  const lunes = lunesDe(hoy), antes = sumarDias(lunes, -7);
  const [series, fichas, cuestionario, calibracion] = await Promise.all([
    api.historial(atletaId),
    backend.select('atletas', { eq: { id: atletaId }, cols: 'nivel,modalidad' }).catch(() => []),
    api.cuestionario(atletaId).catch(() => null),
    R.calibracion({ backend }, atletaId, hoy).catch(() => null),
  ]);
  const ids = [...new Set(series.filter((s) => s.fecha >= antes && s.ejercicio_id).map((s) => s.ejercicio_id))];
  const ejercicios = Object.fromEntries((await api.ejerciciosPorIds(ids).catch(() => [])).map((e) => [e.id, e]));
  const ficha = fichas?.[0] || null;
  const nivel = nivelVolumen({ nivel: ficha?.nivel ?? null, experiencia: cuestionario?.experiencia ?? null, porSuCuenta: esPorSuCuenta(ficha) });
  const opciones = { ejercicios, calibracion };
  return { nivel, calibracion, ejercicios, estaSemana: volumenSemana(series, lunes, opciones), anterior: volumenSemana(series, antes, opciones) };
}
