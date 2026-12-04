// (4/12/2026, capítulo de esfuerzo, punto 19) El esfuerzo de la semana de un atleta, para la revisión de su coach. Fuera
// del arranque: lo carga la revisión semanal al abrir la semana de un atleta.
import { esfuerzoSemana } from '../logica/esfuerzo-revision.js';
import { calibracionDe } from '../logica/calibracion.js';
import { referenciasDeLaSemana } from '../logica/referencia-coach.js';
import { fechaMadrid, sumarDias } from '../logica/fechas.js';

// Se pide en dos pasos para no alargar la carga de la semana: `preparar` sale a por su calibración (migración 122; sin
// ella o sin series de referencia que valgan, nada) a la vez que el resto de consultas, y devuelve la función que, ya con
// su historial y su nombre, da { reparto, texto, senales, calibracion: { clave, texto } | null, referencias: [{ id, texto }],
// deMas: [frase] } | null
export async function preparar(b, atletaId) {
  // sus series de referencia que aún valen (y lo que vio su coach en un vídeo): de ahí salen su calibración y, las de esa
  // semana, lo que lee su coach (puntos 18 y 20)
  const refs = await import('./api-referencia.js').then((m) => m.referencias(b, atletaId)).catch(() => []);
  const cal = calibracionDe(refs, { hoy: fechaMadrid() });
  return async (series, lunes, nombre = '') => {
    const e = esfuerzoSemana(series, lunes, { atleta: nombre || '' });
    // (4/12/2026, capítulo de descansos, punto 14) en los grandes con barra, si descansa la mitad de lo pautado
    // (4/12/2026, capítulo de técnicas avanzadas, punto 15, migración 125) lo que hizo de más y si la sesión siguiente cae
    const [poco, tec, sug] = await Promise.all([
      descansoDeLaSemana(b, atletaId, lunes, nombre).catch(() => []),
      import('./api-tecnica.js').then((m) => m.tecnicaDeLaSemana(b, atletaId, lunes, nombre)).catch(() => ({ lineas: [], senales: [] })),
      // (capítulo de técnicas avanzadas, punto 14) tres semanas igual en una máquina: puede ser el momento de una técnica
      import('./api-tecnica.js').then((m) => m.sugerenciasTecnica(b, atletaId, lunes, nombre)).catch(() => []),
    ]);
    const otras = [...poco, ...tec.senales, ...sug];
    if (otras.length && e) e.senales = [...(e.senales || []), ...otras];
    const nombres = {};
    for (const s of series || []) if (s?.ejercicio_id && s.ejercicio && !nombres[s.ejercicio_id]) nombres[s.ejercicio_id] = s.ejercicio;
    const referencias = referenciasDeLaSemana(refs, lunes, sumarDias(lunes, 6), nombres);
    if (!e && !referencias.length && !otras.length && !tec.lineas.length) return null;
    return { reparto: null, texto: '', senales: e ? [] : otras, ...(e || {}), calibracion: cal ? { clave: cal.clave, texto: cal.texto } : null, referencias, deMas: tec.lineas };
  };
}
// (capítulo de descansos, punto 14) las series de esa semana con su hora, sus pautas (descanso y superserie) y sus
// ejercicios: «{Atleta} descansa la mitad de lo pautado en {ejercicio}.» → [frase]
async function descansoDeLaSemana(b, atletaId, lunes, nombre) {
  if (!atletaId || !lunes) return [];
  const series = await b.select('series', { eq: { atleta_id: atletaId }, gte: { registrada_en: `${lunes}T00:00:00` }, lte: { registrada_en: `${sumarDias(lunes, 6)}T23:59:59` }, cols: 'sesion_ejercicio_id,registrada_en,reps,numero' });
  const ids = [...new Set((series || []).map((x) => x.sesion_ejercicio_id).filter(Boolean))];
  if (!ids.length) return [];
  const pautas = await b.select('sesion_ejercicios', { in: { id: ids }, cols: 'id,ejercicio_id,descanso_seg,superserie' });
  const ejIds = [...new Set((pautas || []).map((x) => x.ejercicio_id).filter(Boolean))];
  const ejercicios = ejIds.length ? await b.select('ejercicios', { in: { id: ejIds }, cols: 'id,nombre,tipo,por_tiempo' }) : [];
  const { descansaPoco, textoDescansaPoco } = await import('../logica/descansos.js');
  const quien = String(nombre || '').trim().split(/\s+/)[0] || 'El atleta';
  return descansaPoco({ series, pautas: Object.fromEntries((pautas || []).map((x) => [x.id, x])), ejercicios: Object.fromEntries((ejercicios || []).map((x) => [x.id, x])) }).map((x) => textoDescansaPoco(quien, x));
}
// Todo de una vez (b: el backend; series: su historial; lunes: el de la semana; nombre: el del atleta)
export const deLaSemana = async (b, atletaId, series, lunes, nombre = '') => (await preparar(b, atletaId))(series, lunes, nombre);
