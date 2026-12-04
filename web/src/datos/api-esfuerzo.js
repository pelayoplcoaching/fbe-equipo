// (4/12/2026, capítulo de esfuerzo, punto 19) El esfuerzo de la semana de un atleta, para la revisión de su coach. Fuera
// del arranque: lo carga la revisión semanal al abrir la semana de un atleta.
import { esfuerzoSemana } from '../logica/esfuerzo-revision.js';
import { calibracionDe } from '../logica/calibracion.js';
import { referenciasDeLaSemana } from '../logica/referencia-coach.js';
import { fechaMadrid, sumarDias } from '../logica/fechas.js';

// Se pide en dos pasos para no alargar la carga de la semana: `preparar` sale a por su calibración (migración 122; sin
// ella o sin series de referencia que valgan, nada) a la vez que el resto de consultas, y devuelve la función que, ya con
// su historial y su nombre, da { reparto, texto, senales, calibracion: { clave, texto } | null, referencias: [{ id, texto }] } | null
export async function preparar(b, atletaId) {
  // sus series de referencia que aún valen (y lo que vio su coach en un vídeo): de ahí salen su calibración y, las de esa
  // semana, lo que lee su coach (puntos 18 y 20)
  const refs = await import('./api-referencia.js').then((m) => m.referencias(b, atletaId)).catch(() => []);
  const cal = calibracionDe(refs, { hoy: fechaMadrid() });
  return (series, lunes, nombre = '') => {
    const e = esfuerzoSemana(series, lunes, { atleta: nombre || '' });
    const nombres = {};
    for (const s of series || []) if (s?.ejercicio_id && s.ejercicio && !nombres[s.ejercicio_id]) nombres[s.ejercicio_id] = s.ejercicio;
    const referencias = referenciasDeLaSemana(refs, lunes, sumarDias(lunes, 6), nombres);
    if (!e && !referencias.length) return null;
    return { reparto: null, texto: '', senales: [], ...(e || {}), calibracion: cal ? { clave: cal.clave, texto: cal.texto } : null, referencias };
  };
}
// Todo de una vez (b: el backend; series: su historial; lunes: el de la semana; nombre: el del atleta)
export const deLaSemana = async (b, atletaId, series, lunes, nombre = '') => (await preparar(b, atletaId))(series, lunes, nombre);
