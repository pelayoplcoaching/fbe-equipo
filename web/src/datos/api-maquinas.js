// (24/12/2026, encargo de Pelayo) El directorio de máquinas (web/maquinas/, lo hace scripts/maquinas/unir.mjs): se baja al abrirlo y se
// queda en el móvil. Fuera del arranque.
import VERSION from './maquinas-version.json';
import { listaAparte } from './lista-aparte.js';
import { abrirMaquinas } from '../logica/maquinas.js';

export const CUANTAS_MAQUINAS = VERSION.n;
const RAIZ = typeof __MAQUINAS__ === 'undefined' ? 'maquinas/' : __MAQUINAS__;
const LISTA = ['lista', VERSION.v].join('-');
const traer = listaAparte({ nombre: 'maquinas', raiz: RAIZ, version: VERSION.v, error: 'No se ha podido bajar la lista de máquinas. Comprueba la conexión.' });
let lista = null;
export function cargarMaquinas() {
  if (!lista) { lista = traer(`${LISTA}.json`).then(abrirMaquinas); lista.catch(() => { lista = null; }); }
  return lista;
}
export const fotoMaquina = (y, mini = false) => (y?.foto && RAIZ ? `${RAIZ}fotos/${mini ? 'mini/' : ''}${y.id}.webp?v=${VERSION.v}` : null);
