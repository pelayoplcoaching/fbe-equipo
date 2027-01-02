// Los vídeos que cierran el círculo (migración 165): cómo va cada corrección. Solo se carga al ver un vídeo (el coach) o al
// abrir una sesión (el atleta). Las reglas, en logica/circulo-tecnica.js.
import { estadoValido, grabarEnSesion } from '../logica/circulo-tecnica.js';
import { hoyISO, sumarDias } from '../logica/fechas.js';

export const AVISO_165 = 'Disponible tras la migración 165';
const sondas = new WeakMap();   // backend → ¿tiene la 165?
// true, false o null (no se sabe: sin conexión o un error que no es «falta la columna»; se vuelve a mirar la próxima vez)
export async function hay165(b) {
  if (sondas.get(b) != null) return sondas.get(b);
  try { await b.select('video_revisiones', { limit: 1, cols: 'estado' }); sondas.set(b, true); return true; }
  catch (e) {
    const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
    if (/\bestado\b/.test(m) && /schema cache|does not exist|no existe|could not find|column|columna|PGRST20[0-9]|42703/i.test(m)) { sondas.set(b, false); return false; }
    return null;
  }
}

// De un vídeo: el estado que ya tiene y los de otros días de ese ejercicio, del más nuevo al más antiguo, con lo que le dijo el
// coach en cada uno (las otras series de ese mismo día no cuentan como «la última vez»). → { estado, anteriores: [{ id, fecha, estado, texto }] } (como mucho, ocho)
export async function circuloDe(api, b, video) {
  const ej = video?.ejercicio_id || null;
  const previos = ej ? (await b.select('archivos', { eq: { atleta_id: video.atleta_id, ejercicio_id: ej, tipo: 'video_tecnica' }, order: [['fecha', 'desc'], ['creado_en', 'desc']], limit: 40, cols: 'id,fecha,creado_en' }))
    .filter((x) => x.fecha < video.fecha).slice(0, 8) : [];
  const ids = previos.map((x) => x.id);
  const [revs, coment] = await Promise.all([
    api.correccionesDe([video.id, ...ids]),
    ids.length ? b.select('comentarios', { in: { archivo_id: ids }, eq: { autor: 'coach' }, order: [['creado_en', 'desc']], limit: 60, cols: 'archivo_id,texto,creado_en,enviar_en,eliminado_en' }) : [],
  ]);
  const R = Object.fromEntries(revs.map((r) => [r.archivo_id, r.estado || null]));
  const ya = (c) => !c.eliminado_en && !(c.enviar_en && c.enviar_en > new Date().toISOString()) && String(c.texto || '').trim();
  const T = {};
  for (const c of coment) if (ya(c)) T[c.archivo_id] ??= c.texto.trim();   // (en orden: lo último que le dijo)
  return { estado: R[video.id] || null, anteriores: previos.map((x) => ({ id: x.id, fecha: x.fecha, estado: R[x.id] || null, texto: T[x.id] || null })) };
}

// El coach dice cómo va (null lo quita). No avisa a nadie: lo que le llega al atleta es su respuesta, si la escribe
export async function guardarEstado(b, video, estado) {
  if (estado != null && !estadoValido(estado)) throw new Error('Ese estado no existe');
  if ((await hay165(b)) === false) throw new Error(AVISO_165);
  await b.upsert('video_revisiones', [{ archivo_id: video.id, atleta_id: video.atleta_id, estado: estado ?? null }], 'archivo_id');
}

// Lo que toca grabar en una sesión: { ejercicio_id: { que, texto } } (grabarEnSesion). Mira el último día que mandó un vídeo de
// cada ejercicio y lo que dijo el coach de él; con dos series del mismo día, vale la que lleve estado.
// ejercicios: [{ id, nuevo }] en el orden de la sesión
export async function paraSesion(api, b, atletaId, ejercicios, hoy = hoyISO()) {
  const filas = await b.select('archivos', { eq: { atleta_id: atletaId, tipo: 'video_tecnica' }, gte: { fecha: sumarDias(hoy, -180) }, order: [['fecha', 'desc'], ['creado_en', 'desc']], limit: 400, cols: 'id,ejercicio_id,fecha,creado_en' });
  const suyos = {};
  for (const v of filas) if (v.ejercicio_id && ejercicios.some((e) => e.id === v.ejercicio_id)) { const g = (suyos[v.ejercicio_id] ||= []); if (!g.length || g[0].fecha === v.fecha) g.push(v); }
  const ids = Object.values(suyos).flat().map((x) => x.id);
  const R = ids.length ? Object.fromEntries((await api.correccionesDe(ids)).map((r) => [r.archivo_id, r.estado || null])) : {};
  const de = Object.fromEntries(Object.entries(suyos).map(([ej, g]) => [ej, { fecha: g[0].fecha, estado: g.map((v) => R[v.id]).find(estadoValido) || null }]));
  return grabarEnSesion({ ejercicios, de, graba: filas.some((v) => v.fecha >= sumarDias(hoy, -60)), hoy });
}
