// (27/12/2026) «Tu tensión y tus analíticas» (migración 160): lo que habla con la base. Perezoso: lo carga solo su pantalla. Sin la
// 160, nada de esto sale. Escribir, solo el atleta; el coach lo ve si el atleta lo ha encendido (la base lo impone).
import { VERSION_PERMISO } from '../logica/tension.js';

const falta160 = (e) => /tension_160|apuntes_permiso|tension_tomas|analiticas|schema cache|PGRST20[0-9]|42883|42P01/.test(`${e?.message || ''} ${e?.code || ''}`);
const hay = new WeakMap();
// true, false o null (no se sabe: sin conexión)
export async function hay160(b) {
  if (hay.has(b)) return hay.get(b);
  let si = null;
  try { si = (await b.rpc('tension_160', {})) === true; } catch (e) { si = falta160(e) ? false : null; }
  if (si != null) hay.set(b, si);
  return si;
}
// Todo lo suyo de una vez: { hay, permiso, tomas, analiticas }. Sin permiso (o, para el coach, sin que se lo enseñe), permiso null
export async function leerApuntes(b, atletaId) {
  const si = await hay160(b);
  if (!si) return { hay: si, permiso: null, tomas: [], analiticas: [] };
  const [permiso] = await b.select('apuntes_permiso', { eq: { atleta_id: atletaId } });
  if (!permiso) return { hay: true, permiso: null, tomas: [], analiticas: [] };
  const [tomas, analiticas] = await Promise.all(['tension_tomas', 'analiticas'].map((t) => b.select(t, { eq: { atleta_id: atletaId }, order: [['fecha', 'desc']], limit: 1000 })));
  return { hay: true, permiso, tomas: tomas || [], analiticas: analiticas || [] };
}
export const darPermiso = (b, atletaId, veCoach) => b.insert('apuntes_permiso', [{ atleta_id: atletaId, version: VERSION_PERMISO, ve_coach: !!veCoach }]);
export const ensenarAlCoach = (b, atletaId, si) => b.update('apuntes_permiso', { ve_coach: !!si, actualizado_en: new Date().toISOString() }, { eq: { atleta_id: atletaId } });
// Lo retira: se borran sus tomas y sus analíticas con él
export const retirarPermiso = (b, atletaId) => b.delete('apuntes_permiso', { eq: { atleta_id: atletaId } });
const TABLA = { toma: 'tension_tomas', analitica: 'analiticas' };
export async function guardarApunte(b, atletaId, que, fila, id = null) {
  if (id) await b.update(TABLA[que], fila, { eq: { id, atleta_id: atletaId } });
  else await b.insert(TABLA[que], [{ ...fila, atleta_id: atletaId }]);
}
export const borrarApunte = (b, atletaId, que, id) => b.delete(TABLA[que], { eq: { id, atleta_id: atletaId } });
// Sus sesiones hechas desde un día, solo con lo que hace falta aquí: cuándo y cuál ([{ fecha, nombre }])
export async function sesionesDesde(b, atletaId, desde) {
  const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' });
  const semanas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id' }) : [];
  if (!semanas.length) return [];
  const xs = await b.select('sesiones', { in: { semana_id: semanas.map((x) => x.id) }, eq: { completada: true }, gte: { fecha_realizada: desde }, cols: 'nombre,fecha_realizada' });
  return xs.filter((x) => x.fecha_realizada).map((x) => ({ fecha: String(x.fecha_realizada).slice(0, 10), nombre: x.nombre || '' }));
}
