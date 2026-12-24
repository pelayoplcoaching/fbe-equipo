// (24/12/2026, encargo de Pelayo) Lo que hace falta para unir cada ejercicio al sitio donde entrena: qué material pide (la lista escrita a
// mano), «Tu gimnasio» y los ajustes de cada máquina. Lo del atleta sale de una sola lectura de lo que la app recuerda de él
// (api-arbol.js, migración 123). Fuera del arranque: lo piden la sesión, la ficha del ejercicio y el editor.
import LISTA from './material-ejercicios.json';
import { estadosArbol, guardarArbol } from './api-arbol.js';
import { gimnasioParaCoach } from './api-gimnasios.js';
import { CLAVE_GIMNASIO, limpiarGimnasio } from '../logica/gimnasios.js';
import { PREFIJO_AJUSTES, claveAjustes, conAjuste } from '../logica/ajustes-maquina.js';

export const LISTA_MATERIAL = LISTA;
// En el gimnasio no siempre hay cobertura: lo suyo se guarda también en el móvil, con la copia de su semana (datos/copia.js), y si la red
// tarda o falla sale lo guardado; lo que apunta sin conexión espera en la cola de las series (datos/cola.js) y se ve ya.
const ESPERA_MS = 2500;
// cola y movil (datos/copia.js; lo pasa la pantalla, para no partir el arranque en más trozos): solo para lo suyo → { lista, gim: «Tu gimnasio» o null, ajustes: { <ejercicio>: valor } }
export async function alliDe(b, atletaId, { cola = null, movil = null } = {}) {
  const n = PREFIJO_AJUSTES.length + 1, uid = movil && cola?.atleta?.() === atletaId ? b.auth?.sesion?.()?.user?.id || null : null, clave = ['alli', atletaId].join(':');
  const red = estadosArbol(b, atletaId).then((t) => ({ gim: limpiarGimnasio(t[CLAVE_GIMNASIO]), ajustes: Object.fromEntries(Object.entries(t).filter(([k]) => k.startsWith(`${PREFIJO_AJUSTES}:`)).map(([k, v]) => [k.slice(n), v])) }));
  if (!uid) return { lista: LISTA, ...(await red) };
  red.then((d) => movil.guardar(uid, clave, d), () => {});
  const guardada = await movil.leer(uid, clave);
  const x = guardada ? (await Promise.race([red, new Promise((r) => { setTimeout(() => r(null), ESPERA_MS); })]).catch(() => null)) || guardada.datos : await red;
  const ajustes = { ...x.ajustes };
  for (const o of cola.operaciones()) if (o.tipo === 'ajustes') ajustes[o.datos.ejercicio_id] = conAjuste(ajustes[o.datos.ejercicio_id], o.datos.sitio, o.datos.d);
  return { lista: LISTA, gim: x.gim, ajustes };
}
// Lo que esperaba en la cola, al volver la cobertura (main.jsx)
export async function deLaCola(b, op) {
  if (op.tipo !== 'ajustes') throw new Error('Operación desconocida');
  return guardarAjustes(b, op.atletaId, op.datos.ejercicio_id, op.datos.sitio, op.datos.d);
}
// Lo que hace el atleta en la pantalla: por la cola si es lo suyo (sin conexión, se queda esperando)
export function apuntarAjustes({ backend, cola }, atletaId, ejercicioId, sitio, d) {
  return cola?.atleta?.() === atletaId ? cola.enviar({ tipo: 'ajustes', datos: { ejercicio_id: ejercicioId, sitio, d }, atletaId }) : guardarAjustes(backend, atletaId, ejercicioId, sitio, d);
}
// Para el coach, al programar: lo mismo y, si no ha marcado qué hay en su gimnasio, lo que diga otro que entrena allí
export async function alliParaCoach(b, atletaId) {
  const [x, gim] = await Promise.all([alliDe(b, atletaId), gimnasioParaCoach(b, atletaId).catch(() => null)]);
  return { ...x, gim: gim || x.gim };
}
// Guarda los de un ejercicio en ese sitio (d vacío: los quita) → el valor nuevo, o null si no queda nada
export async function guardarAjustes(b, atletaId, ejercicioId, sitio, d) {
  const antes = (await estadosArbol(b, atletaId))[claveAjustes(ejercicioId)] || null, valor = conAjuste(antes, sitio, d);
  if (!(await guardarArbol(b, atletaId, claveAjustes(ejercicioId), valor))) throw new Error('No se ha podido guardar. Prueba otra vez en un momento.');
  return valor;
}
