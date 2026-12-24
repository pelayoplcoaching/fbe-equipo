// (24/12/2026) «Tu cromo», contra la base: va en lo que la app recuerda de cada atleta (api-arbol.js, migración 123), con su clave.
// Lo lee y lo cambia él; el coach lo lee. Fuera del arranque.
import { estadosArbol, guardarArbol } from './api-arbol.js';
import { CLAVE_CROMO, limpiarCromo } from '../logica/cromo.js';

// (los suyos, también quien solo lleva la nutrición; no quien va por su cuenta ni la ficha del propio coach)
const suyo = (a, yo) => a.modalidad !== 'por_su_cuenta' && (!a.perfil_id || a.perfil_id !== yo);

export async function leerCromo(b, atletaId) {
  const x = (await estadosArbol(b, atletaId))[CLAVE_CROMO];
  return x ? limpiarCromo(x) : null;
}
export async function guardarCromo(b, atletaId, datos) {
  const d = limpiarCromo(datos);
  if (!(await guardarArbol(b, atletaId, CLAVE_CROMO, d))) throw new Error('No se ha podido guardar. Prueba otra vez en un momento.');
  return d;
}
// Para el coach: lo que han contado sus atletas → [{ id, nombre, d }], por nombre
export async function cromosDeTodos(b) {
  const yo = b.auth?.sesion?.()?.user?.id || null;
  const [atletas, filas] = await Promise.all([
    b.select('atletas', { eq: { estado: 'activo' }, cols: 'id,nombre,modalidad,perfil_id,estado' }), b.select('esencial_arbol', { eq: { clave: CLAVE_CROMO }, cols: 'atleta_id,valor' }).catch(() => []),
  ]);
  const de = new Map((filas || []).map((f) => [f.atleta_id, f.valor]));
  return atletas.filter((a) => suyo(a, yo) && de.has(a.id)).map((a) => ({ id: a.id, nombre: a.nombre, d: limpiarCromo(de.get(a.id)) })).sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));
}
