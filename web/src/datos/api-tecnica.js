// (4/12/2026, capítulo de técnicas avanzadas, puntos 7 y 15, migración 125) Lo que se hace de más con una técnica, contra
// la base: la técnica de la serie (series.tecnica) y cuántas de más (series.reps_extra). Fuera del arranque: lo carga la
// sesión al acabar la última serie de un ejercicio con técnica, y la revisión del coach. Sin la 125, no sale nada.
import { sumarDias } from '../logica/fechas.js';
import { SE_APUNTA, DE_MAS } from '../logica/tecnicas.js';

const falta125 = (e) => /tecnica|reps_extra|PGRST204|42703/.test(`${e?.message || ''} ${e?.code || ''}`);

// ¿Está la 125? (se mira una vez por sesión, para cada base)
const hay = new WeakMap();
export async function hay125(b) {
  if (hay.has(b)) return hay.get(b);
  let si;
  try { await b.select('series', { cols: 'tecnica,reps_extra', limit: 1 }); si = true; } catch (e) { si = !falta125(e); }
  hay.set(b, si);
  return si;
}

// Apunta (o quita, con tecnica null) la técnica de una serie ya guardada y lo que hizo de más → true si quedó guardado
export async function ponerDeMas(b, { sesion_ejercicio_id, numero, tecnica = null, reps_extra = null }) {
  if (!sesion_ejercicio_id || !numero || !(await hay125(b))) return false;
  const t = tecnica && SE_APUNTA.includes(tecnica) ? tecnica : null;
  const n = t && DE_MAS[t] && Number.isFinite(Number(reps_extra)) && reps_extra !== '' && reps_extra != null ? Math.max(0, Math.min(40, Math.round(Number(reps_extra)))) : null;
  try {
    await b.update('series', { tecnica: t, reps_extra: n }, { eq: { sesion_ejercicio_id, numero } });
    return true;
  } catch (e) { if (falta125(e)) return false; throw e; }
}

// (15) Para la revisión de su coach: lo que hizo de más esa semana y si, tras una técnica, la sesión siguiente de ese
// músculo cae en repeticiones → { lineas: [frase], senales: [frase] }
export async function tecnicaDeLaSemana(b, atletaId, lunes, nombre = '') {
  const vacio = { lineas: [], senales: [] };
  if (!atletaId || !lunes || !(await hay125(b))) return vacio;
  const series = await b.select('series', { eq: { atleta_id: atletaId }, gte: { registrada_en: `${sumarDias(lunes, -28)}T00:00:00` }, lte: { registrada_en: `${sumarDias(lunes, 6)}T23:59:59` },
    cols: 'sesion_ejercicio_id,registrada_en,reps,kg,numero,tecnica,reps_extra,sustituto_id' });
  if (!(series || []).some((s) => s.tecnica)) return vacio;
  const ids = [...new Set((series || []).map((x) => x.sesion_ejercicio_id).filter(Boolean))];
  const pautas = ids.length ? await b.select('sesion_ejercicios', { in: { id: ids }, cols: 'id,sesion_id,ejercicio_id' }) : [];
  const ejIds = [...new Set((pautas || []).map((x) => x.ejercicio_id).filter(Boolean))];
  const ejercicios = ejIds.length ? await b.select('ejercicios', { in: { id: ejIds }, cols: 'id,nombre,grupos_musculares' }) : [];
  const { deMasDeLaSemana, caidaTrasTecnica, textoCaida } = await import('../logica/tecnica-coach.js');
  const entrada = { series, pautas: Object.fromEntries((pautas || []).map((x) => [x.id, x])), ejercicios: Object.fromEntries((ejercicios || []).map((x) => [x.id, x])), lunes };
  const quien = String(nombre || '').trim().split(/\s+/)[0] || 'El atleta';
  return { lineas: deMasDeLaSemana(entrada), senales: caidaTrasTecnica(entrada).map((x) => textoCaida(quien, x)) };
}

// (14) Para la revisión de su coach (no pide la 125): los ejercicios pequeños o de máquina con tres semanas igual, si entrena
// desde hace más de un año → [frase]
export async function sugerenciasTecnica(b, atletaId, lunes, nombre = '') {
  if (!atletaId || !lunes) return [];
  const [cu] = await b.select('cuestionarios', { eq: { atleta_id: atletaId }, cols: 'experiencia' }).catch(() => []);
  if (!cu?.experiencia || ['ninguna', 'menos_1'].includes(cu.experiencia)) return [];
  const series = await b.select('series', { eq: { atleta_id: atletaId }, gte: { registrada_en: `${sumarDias(lunes, -14)}T00:00:00` }, lte: { registrada_en: `${sumarDias(lunes, 6)}T23:59:59` },
    cols: 'sesion_ejercicio_id,registrada_en,reps,kg,sustituto_id' });
  const ids = [...new Set((series || []).map((x) => x.sesion_ejercicio_id).filter(Boolean))];
  if (!ids.length) return [];
  const pautas = await b.select('sesion_ejercicios', { in: { id: ids }, cols: 'id,ejercicio_id,notas_coach' });
  const ejIds = [...new Set((pautas || []).map((x) => x.ejercicio_id).filter(Boolean))];
  const ejercicios = ejIds.length ? await b.select('ejercicios', { in: { id: ejIds }, cols: 'id,nombre,tipo,por_tiempo,grupos_musculares' }) : [];
  const { paraTecnica, textoParaTecnica } = await import('../logica/tecnica-coach.js');
  const quien = String(nombre || '').trim().split(/\s+/)[0] || 'El atleta';
  return paraTecnica({ series, pautas: Object.fromEntries((pautas || []).map((x) => [x.id, x])), ejercicios: Object.fromEntries((ejercicios || []).map((x) => [x.id, x])), lunes, experiencia: cu.experiencia })
    .map((x) => textoParaTecnica(quien, x));
}
