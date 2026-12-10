// (10/12/2026, nutricion, suelta 10; migracion 129) Los recordatorios de nutricion que enciende cada atleta
// (logica/avisos-comida.js), contra la base: lo elegido vive en el arbol (123, clave 'comida:avisos') y los avisos los crea
// la base (129). Sin la 129 no se ofrecen (guardarlos no serviria de nada). Fuera del arranque.
import { CLAVE_AVISOS, limpiarAvisos, valorDeAvisos } from '../logica/avisos-comida.js';
import { tomasDe } from '../logica/comidas.js';

// ¿Tiene la base la 129? (se mira una vez por sesion, para cada base)
const hay = new WeakMap();
export function hay129(b) {
  if (!hay.has(b)) hay.set(b, b.rpc('nutricion_avisos_129', {}).then((r) => r === true).catch(() => false));
  return hay.get(b);
}

// Lo que hace falta para la pantalla: null sin la 129 (no se ofrece). Si no, { avisos, tomas, peso }
// (peso: si se le puede ofrecer el de pesarse; lo decide la base, con su cuestionario)
export async function misAvisosComida(b, atletaId) {
  if (!atletaId || !(await hay129(b))) return null;
  const A = await import('./api-arbol.js');
  const [arbol, fila, peso] = await Promise.all([
    A.estadosArbol(b, atletaId, 'comida').catch(() => ({})),
    b.select('comidas_atleta', { eq: { atleta_id: atletaId } }).then((x) => x[0] || null).catch(() => null),
    b.rpc('nutricion_aviso_peso', { p_atleta: atletaId }).then((r) => r === true).catch(() => false),
  ]);
  return { avisos: limpiarAvisos(arbol[CLAVE_AVISOS]), tomas: tomasDe(fila), peso };
}
// Guarda lo elegido (si no queda ninguno, quita la fila). -> true si quedo en la base
export async function guardarAvisosComida(b, atletaId, avisos) {
  if (!(await hay129(b))) return false;
  const A = await import('./api-arbol.js');
  return A.guardarArbol(b, atletaId, CLAVE_AVISOS, valorDeAvisos(avisos));
}
