// (4/12/2026, capítulo de esfuerzo, punto 19) El esfuerzo de la semana de un atleta, para la revisión de su coach. Fuera
// del arranque: lo carga la revisión semanal al abrir la semana de un atleta.
import { esfuerzoSemana } from '../logica/esfuerzo-revision.js';

// b: el backend; series: su historial; lunes: el de la semana; nombre: el del atleta
// → { reparto, texto, senales, calibracion: { clave, texto } | null } | null (sin nada que decir esa semana)
export async function deLaSemana(b, atletaId, series, lunes, nombre = '') {
  const e = esfuerzoSemana(series, lunes, { atleta: nombre || '' });
  if (!e) return null;
  // su calibración, si tiene series de referencia que aún valgan (migración 122; sin ella, nada)
  const cal = await import('./api-referencia.js').then((m) => m.calibracion({ backend: b }, atletaId)).catch(() => null);
  return { ...e, calibracion: cal ? { clave: cal.clave, texto: cal.texto } : null };
}
