// (23/12/2026) El cuestionario del bloque nuevo, contra la base: lo contestado y las marcas de cada músculo van en lo que la app
// recuerda de cada atleta (api-arbol.js, migración 123). Fuera del arranque: lo carga su tarjeta de Hoy.
import { estadosArbol, guardarArbol } from './api-arbol.js';
import { BLOQUE, claveBloque, claveEjercicios, limpiar, leerMarcas, paraGuardarMarcas } from '../logica/bloque-nuevo.js';
import { sumarDias } from '../logica/fechas.js';

// → { datos: lo contestado | null, marcas: { idEjercicio: 'q' | 'n' | 's' } }
export async function leerBloqueNuevo(b, atletaId) {
  const e = await estadosArbol(b, atletaId);
  const x = e[claveBloque()];
  return { datos: x ? limpiar(x) : null, marcas: leerMarcas(e) };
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
