// (4/12/2026, capítulo de nutrición, cardio y suplementos, punto 5) Los días de más: lo elegido se guarda en el árbol (123,
// clave 'comida:dias_mas'); el sexo, de su perfil de nutrición (105), para el suelo. Fuera del arranque.
import { CLAVE_DIAS_MAS, conDiasMas, planConDiasMas } from '../logica/dias-mas.js';

// Lo elegido: { dias } | null (sin la 123, o sin elegir)
export async function eleccionDiasMas(b, atletaId) {
  const A = await import('./api-arbol.js');
  // (18/12/2026, rendimiento) sin preguntar antes si está la 123: sin ella, estadosArbol contesta vacío
  const v = (await A.estadosArbol(b, atletaId, 'comida'))[CLAVE_DIAS_MAS] || null;
  return v?.dias?.length ? { dias: v.dias } : null;
}
export async function sexoDe(b, atletaId) {
  const N = await import('./api-nutricion.js');
  const p = await N.perfil(b, atletaId).catch(() => null);
  return p?.sexo || null;
}
// Los planes con el reparto de cada día, si eligió días de más (si no, los mismos)
export async function planesConDiasMas(b, atletaId, planes = []) {
  if (!(planes || []).some(planConDiasMas)) return planes;
  const e = await eleccionDiasMas(b, atletaId).catch(() => null);
  if (!e) return planes;
  return conDiasMas(planes, e, await sexoDe(b, atletaId));
}
// Elegir (dias: [1-7], uno o dos) o quitarlos (null) → true | false
export async function ponerDiasMas(b, atletaId, dias) {
  const A = await import('./api-arbol.js');
  return A.guardarArbol(b, atletaId, CLAVE_DIAS_MAS, dias?.length ? { dias } : null);
}
