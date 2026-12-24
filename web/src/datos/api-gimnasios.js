// (24/12/2026, encargo de Pelayo) El directorio de gimnasios. La lista (web/gimnasios/, la hace scripts/gimnasios/unir.mjs) se baja
// una vez, al buscar, y se queda en el móvil; la ficha de cada uno, con las de su provincia. El gimnasio de cada atleta va en lo que
// la app recuerda de él (api-arbol.js, migración 123), con su clave. Fuera del arranque.
import VERSION from './gimnasios-version.json';
import { estadosArbol, guardarArbol } from './api-arbol.js';
import { CLAVE_GIMNASIO, limpiarGimnasio, abrirIndice, conLoDeOtros } from '../logica/gimnasios.js';

export const CUANTOS_GIMNASIOS = VERSION.n;
const RAIZ = typeof __GIMNASIOS__ === 'undefined' ? 'gimnasios/' : __GIMNASIOS__;
const CACHE = `fbe-gimnasios-${VERSION.v}`;
// (junto con «join»: una plantilla «buscar-…» haría creer al reparto de estilos que cualquier clase que empiece así sale aquí)
const LISTA = ['buscar', VERSION.v].join('-');
const NO = 'No se ha podido bajar la lista de gimnasios. Comprueba la conexión.';
async function traer(ruta) {
  if (!RAIZ) throw new Error(NO);
  let c = null, r = null;
  try { c = await caches.open(CACHE); r = await c.match(`${RAIZ}${ruta}`); } catch { c = null; }
  if (!r) {
    try { r = await fetch(`${RAIZ}${ruta}`); } catch { throw new Error(NO); }
    if (!r.ok || !/json/.test(r.headers.get('content-type') || 'json')) throw new Error(NO);
    // (la lista de antes, fuera)
    if (c) { try { await c.put(`${RAIZ}${ruta}`, r.clone()); for (const k of await caches.keys()) if (k.startsWith('fbe-gimnasios-') && k !== CACHE) await caches.delete(k); } catch { /* sin sitio: se vuelve a bajar */ } }
  }
  return r.json();
}
let indice = null;
const provincias = new Map();
export function cargarGimnasios() {
  if (!indice) { indice = traer(`${LISTA}.json`).then(abrirIndice); indice.catch(() => { indice = null; }); }
  return indice;
}
// Lo demás de uno: { h: horario, w: web, t: tipo, m: lo que publica del material, deCadena: lo que dice su cadena de todos sus clubes }
export async function masDelGimnasio(g) {
  if (g?.prov == null) return {};
  if (!provincias.has(g.prov)) { const p = traer(`p/${g.prov}-${VERSION.v}.json`); provincias.set(g.prov, p); p.catch(() => provincias.delete(g.prov)); }
  const [p, x] = await Promise.all([provincias.get(g.prov), cargarGimnasios()]);
  return { ...p[g.id], deCadena: x.cadenas?.[g.cadena]?.[2] || null };
}
// La ficha entera de un gimnasio guardado, o null si no está en la lista
export async function gimnasioPorId(id) {
  if (!id) return null;
  const x = await cargarGimnasios(), g = x.g.find((y) => y.id === id);
  return g ? { ...g, ...(await masDelGimnasio(g).catch(() => ({}))) } : null;
}

export async function leerGimnasio(b, atletaId) { return limpiarGimnasio((await estadosArbol(b, atletaId))[CLAVE_GIMNASIO]); }
export async function guardarGimnasio(b, atletaId, datos) {
  const d = limpiarGimnasio(datos);
  if (!(await guardarArbol(b, atletaId, CLAVE_GIMNASIO, d))) throw new Error('No se ha podido guardar. Prueba otra vez en un momento.');
  return d;
}
// Para el coach, al programar: el suyo y, si no ha marcado qué hay, lo que haya marcado otro que entrena allí
export async function gimnasioParaCoach(b, atletaId) {
  const d = await leerGimnasio(b, atletaId);
  if (!d?.id || d.hay) return d;
  const filas = await b.select('esencial_arbol', { eq: { clave: CLAVE_GIMNASIO }, cols: 'atleta_id,valor' }).catch(() => []);
  return conLoDeOtros(d, (filas || []).filter((f) => f.atleta_id !== atletaId).map((f) => limpiarGimnasio(f.valor)));
}
// Para el coach: dónde entrena cada uno → [{ id, nombre, d }], por nombre (d: null si no lo ha dicho)
export async function gimnasiosDeTodos(b) {
  const yo = b.auth?.sesion?.()?.user?.id || null;
  const [atletas, filas] = await Promise.all([
    b.select('atletas', { eq: { estado: 'activo' }, cols: 'id,nombre,modalidad,servicio,perfil_id,estado' }), b.select('esencial_arbol', { eq: { clave: CLAVE_GIMNASIO }, cols: 'atleta_id,valor' }).catch(() => []),
  ]);
  const de = new Map((filas || []).map((f) => [f.atleta_id, f.valor]));
  return atletas.filter((a) => a.modalidad !== 'por_su_cuenta' && a.servicio !== 'nutricion' && (!a.perfil_id || a.perfil_id !== yo))
    .map((a) => ({ id: a.id, nombre: a.nombre, d: limpiarGimnasio(de.get(a.id)) })).sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));
}
