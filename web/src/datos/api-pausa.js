// (9/12/2026, nutricion, tanda 4) La pausa de dieta (logica/pausa-dieta.js), contra la base: lo elegido vive en el arbol (123,
// clave 'comida:pausa'). Sin la 123, no hay pausa. Fuera del arranque.
import { CLAVE_PAUSA, conPausa, pausaDesde, esPausa } from '../logica/pausa-dieta.js';

// Lo guardado: { desde, hasta } | { no } | null
export async function estadoPausa(b, atletaId) {
  const A = await import('./api-arbol.js');
  // (18/12/2026, rendimiento) sin preguntar antes si está la 123: sin ella, estadosArbol contesta vacío
  return (await A.estadosArbol(b, atletaId, 'comida'))[CLAVE_PAUSA] || null;
}
// Los planes con su pausa (si la hay), para que cada dia sepa lo que toca
export async function planesConPausa(b, atletaId, planes = [], hoy) {
  if (!(planes || []).some((p) => p.fase === 'perder')) return planes;
  const e = await estadoPausa(b, atletaId).catch(() => null);
  return esPausa(e) ? conPausa(planes, e, hoy) : planes;
}
// Empezarla hoy, decir que ahora no o terminarla ya (ayer fue su ultimo dia) -> true | false
export async function empezarPausa(b, atletaId, hoy) {
  const A = await import('./api-arbol.js');
  return A.guardarArbol(b, atletaId, CLAVE_PAUSA, pausaDesde(hoy));
}
export async function rechazarPausa(b, atletaId, hoy) {
  const A = await import('./api-arbol.js');
  return A.guardarArbol(b, atletaId, CLAVE_PAUSA, { no: hoy });
}
export async function terminarPausa(b, atletaId, estado, ayer) {
  const A = await import('./api-arbol.js');
  if (!esPausa(estado)) return false;
  // (terminada el mismo dia que la empezo: no ha llegado a hacerla; queda como «Ahora no», y se vuelve a ofrecer a las 4 semanas)
  return A.guardarArbol(b, atletaId, CLAVE_PAUSA, ayer < estado.desde ? { no: estado.desde } : { desde: estado.desde, hasta: ayer });
}
