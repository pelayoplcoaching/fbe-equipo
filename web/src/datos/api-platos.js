// (10/12/2026, nutricion, suelta 9) Tus platos (logica/mis-platos.js), contra la base: una fila por plato en el arbol (123,
// clave 'plato:<id>'). Sin la 123 no hay platos (y no se ofrecen). Fuera del arranque.
import { clavePlato, nuevoIdPlato, valorDePlato, platosDe, limpiarPlato, errorDePlato } from '../logica/mis-platos.js';

// null: esta base no los tiene (sin la 123). Si no, sus platos por orden alfabetico
export async function misPlatos(b, atletaId) {
  if (!atletaId) return null;
  const A = await import('./api-arbol.js');
  if (!(await A.hay123(b))) return null;
  return platosDe(await A.estadosArbol(b, atletaId, 'plato'));
}
// Guarda uno nuevo o cambia el que ya estaba (con su id). -> el plato guardado
export async function guardarPlato(b, atletaId, plato) {
  const A = await import('./api-arbol.js');
  if (!(await A.hay123(b))) throw new Error('Aún no se pueden guardar platos.');
  const actuales = platosDe(await A.estadosArbol(b, atletaId, 'plato'));
  const error = errorDePlato(plato, actuales);
  if (error) throw new Error(error);
  const x = limpiarPlato(plato);
  const usados = new Set(actuales.map((p) => p.id));
  let id = x.id;
  while (!id || (!x.id && usados.has(id))) id = nuevoIdPlato();
  const ok = await A.guardarArbol(b, atletaId, clavePlato(id), valorDePlato(x));
  if (!ok) throw new Error('No se ha podido guardar el plato.');
  return { ...x, id };
}
export async function borrarPlato(b, atletaId, id) {
  const A = await import('./api-arbol.js');
  return A.guardarArbol(b, atletaId, clavePlato(id), null);
}
