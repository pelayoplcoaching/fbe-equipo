// (23/12/2026) El cuestionario del bloque nuevo, contra la base: lo contestado y las marcas de cada músculo van en lo que la app
// recuerda de cada atleta (api-arbol.js, migración 123). Fuera del arranque: lo carga su tarjeta de Hoy.
import { estadosArbol, guardarArbol } from './api-arbol.js';
import { BLOQUE, claveBloque, claveEjercicios, limpiar, leerMarcas, paraGuardarMarcas } from '../logica/bloque-nuevo.js';
import { sumarDias } from '../logica/fechas.js';
import { CLAVE_CROMO, limpiarCromo } from '../logica/cromo.js';
import { CLAVE_GIMNASIO, limpiarGimnasio } from '../logica/gimnasios.js';

// → { datos: lo contestado | null, marcas: { idEjercicio: 'q' | 'n' | 's' }, cromo: su cromo | null, gimnasio: el suyo | null } (todo en una lectura)
export async function leerBloqueNuevo(b, atletaId) {
  const e = await estadosArbol(b, atletaId);
  const x = e[claveBloque()];
  return { datos: x ? limpiar(x) : null, marcas: leerMarcas(e), cromo: e[CLAVE_CROMO] ? limpiarCromo(e[CLAVE_CROMO]) : null, gimnasio: limpiarGimnasio(e[CLAVE_GIMNASIO]) };
}
export async function guardarBloqueNuevo(b, atletaId, datos) {
  const d = limpiar(datos);
  if (!(await guardarArbol(b, atletaId, claveBloque(), d))) throw new Error('No se ha podido guardar. Prueba otra vez en un momento.');
  return d;
}
// Las marcas de un músculo (las que quita también se guardan: sin ninguna, se borra su fila)
export async function guardarMarcas(b, atletaId, grupo, marcas, ids) {
  if (!(await guardarArbol(b, atletaId, claveEjercicios(grupo), paraGuardarMarcas(marcas, ids)))) throw new Error('No se ha podido guardar. Prueba otra vez en un momento.');
}

// Su bloque nuevo, ya publicado y aún sin empezar (o null) → { id, nombre, semana }
export async function bloqueListo(b, atletaId, hoy) {
  if (hoy >= BLOQUE.inicio) return null;
  const xs = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false, estado: 'planificado', fecha_inicio: BLOQUE.inicio }, cols: 'id,nombre' });
  if (!xs.length) return null;
  const [w] = await b.select('semanas', { in: { bloque_id: xs.map((x) => x.id) }, eq: { numero: 1, programacion: 'programada' }, cols: 'id,bloque_id,nota_coach' });
  return w ? { ...xs.find((x) => x.id === w.bloque_id), semana: w } : null;
}
// Sus sesiones, con los ejercicios: [{ id, nombre, ejercicios: [{ nombre, series, reps_min, reps_max, rpe }] }]
export async function sesionesDelNuevo(b, semanaId) {
  const ss = await b.select('sesiones', { eq: { semana_id: semanaId }, order: [['orden', 'asc']], cols: 'id,nombre,orden,dia_previsto' });
  const ps = ss.length ? await b.select('sesion_ejercicios', { in: { sesion_id: ss.map((s) => s.id) }, order: [['orden', 'asc']], cols: 'id,sesion_id,ejercicio_id,orden,series,reps_min,reps_max,rpe_objetivo' }) : [];
  const ids = [...new Set(ps.map((p) => p.ejercicio_id))];
  const E = Object.fromEntries((ids.length ? await b.select('ejercicios', { in: { id: ids }, cols: 'id,nombre' }) : []).map((e) => [e.id, e.nombre]));
  return ss.map((s) => ({ ...s, ejercicios: ps.filter((p) => p.sesion_id === s.id).map((p) => ({ ...p, nombre: E[p.ejercicio_id] || 'Ejercicio' })) }));
}

// Los ejercicios que hace ahora y cuántos días entrena: lo pautado en sus últimas semanas publicadas (seis semanas hacia atrás)
export async function loQueHaceAhora(b, atletaId, hoy) {
  const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id,estado' });
  const ids = (bloques || []).filter((x) => x.estado !== 'cancelado').map((x) => x.id);
  if (!ids.length) return { suyos: new Set(), dias: null };
  const semanas = (await b.select('semanas', { in: { bloque_id: ids }, eq: { programacion: 'programada' }, cols: 'id,fecha_inicio' }) || [])
    .filter((s) => s.fecha_inicio && s.fecha_inicio <= hoy && s.fecha_inicio >= sumarDias(hoy, -42)).sort((x, y) => y.fecha_inicio.localeCompare(x.fecha_inicio));
  if (!semanas.length) return { suyos: new Set(), dias: null };
  const sesiones = await b.select('sesiones', { in: { semana_id: semanas.map((s) => s.id) }, cols: 'id,semana_id' });
  const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((s) => s.id) }, cols: 'sesion_id,ejercicio_id' }) : [];
  // (los días, los de su última semana con ejercicios: las carreras sueltas no cuentan)
  const con = new Set(pautas.map((p) => p.sesion_id));
  const porSemana = semanas.map((s) => sesiones.filter((x) => x.semana_id === s.id && con.has(x.id)).length).filter(Boolean);
  return { suyos: new Set(pautas.map((p) => p.ejercicio_id).filter(Boolean)), dias: porSemana[0] || null };
}
export { BLOQUE };
