// (4/12/2026, capítulo de esfuerzo, punto 19) El esfuerzo de la semana de un atleta, para la revisión de su coach. Fuera
// del arranque: lo carga la revisión semanal al abrir la semana de un atleta.
import { esfuerzoSemana } from '../logica/esfuerzo-revision.js';

// Se pide en dos pasos para no alargar la carga de la semana: `preparar` sale a por su calibración (migración 122; sin
// ella o sin series de referencia que valgan, nada) a la vez que el resto de consultas, y devuelve la función que, ya con
// su historial y su nombre, da { reparto, texto, senales, calibracion: { clave, texto } | null } | null
export async function preparar(b, atletaId) {
  const cal = await import('./api-referencia.js').then((m) => m.calibracion({ backend: b }, atletaId)).catch(() => null);
  return (series, lunes, nombre = '') => {
    const e = esfuerzoSemana(series, lunes, { atleta: nombre || '' });
    return e ? { ...e, calibracion: cal ? { clave: cal.clave, texto: cal.texto } : null } : null;
  };
}
// Todo de una vez (b: el backend; series: su historial; lunes: el de la semana; nombre: el del atleta)
export const deLaSemana = async (b, atletaId, series, lunes, nombre = '') => (await preparar(b, atletaId))(series, lunes, nombre);
