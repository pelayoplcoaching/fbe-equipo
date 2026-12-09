// (9/12/2026, nutricion, tanda 4) Tus alimentos: lo elegido se guarda en el arbol (123, clave 'comida:alimentos', { si, no }) y,
// de reserva, en el movil. Si aun no ha elegido ahi, vale lo que contesto en el cuestionario de nutricion (105:
// nutricion_perfiles.alimentos_si / alimentos_no). Su forma de comer, del mismo perfil. Fuera del arranque.
import { CLAVE_ALIMENTOS, limpiarAlimentos } from '../logica/tus-alimentos.js';

const local = (atletaId) => `fbe-alimentos:${atletaId}`;
const leerLocal = (atletaId) => { try { const v = JSON.parse(localStorage.getItem(local(atletaId)) || 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; } };
const ponerLocal = (atletaId, x) => { try { if (x) localStorage.setItem(local(atletaId), JSON.stringify(x)); else localStorage.removeItem(local(atletaId)); } catch { /* sin almacenamiento */ } };

// { si, no, forma, elegido } (elegido: ya ha pasado por la lista, aqui o en el cuestionario)
export async function misAlimentos(b, atletaId) {
  const [A, N] = await Promise.all([import('./api-arbol.js'), import('./api-nutricion.js')]);
  const [arbol, perfil] = await Promise.all([A.estadosArbol(b, atletaId, 'comida').catch(() => ({})), N.perfil(b, atletaId).catch(() => null)]);
  const guardado = arbol[CLAVE_ALIMENTOS] || leerLocal(atletaId) || null;
  const delPerfil = perfil ? { si: perfil.alimentos_si || [], no: perfil.alimentos_no || [] } : null;
  const x = limpiarAlimentos(guardado || delPerfil || {});
  return { ...x, forma: perfil?.forma_comer || 'omnivora', elegido: !!guardado || x.si.length + x.no.length > 0 };
}
// Guarda lo elegido (vacio tambien: «no quito nada» es una eleccion). -> true si quedo en la base; false si solo en el movil
export async function guardarAlimentos(b, atletaId, x) {
  const limpio = limpiarAlimentos(x);
  ponerLocal(atletaId, limpio);
  const A = await import('./api-arbol.js');
  return A.guardarArbol(b, atletaId, CLAVE_ALIMENTOS, limpio).catch(() => false);
}
