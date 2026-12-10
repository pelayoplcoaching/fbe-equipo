// (3/12/2026, migración 123) Lo que el árbol de FBE Esencial recuerda de cada atleta, contra la base: una fila por atleta y
// clave ('atasco:<id del ejercicio>', y las de volumen, reparto y molestias con su prefijo), con su valor en JSON. Fuera del
// arranque: lo carga quien lo usa (la semana de FBE Esencial y su revisión). Sin la 123, todo contesta vacío y no guarda
// nada: la app sigue como hasta ahora.
const falta123 = (e) => /esencial_arbol|PGRST202|PGRST204|PGRST205|42P01|42703/.test(`${e?.message || ''} ${e?.code || ''}`);

// ¿Está la 123? (se mira una vez por sesión, para cada base)
const hay = new WeakMap();
export async function hay123(b) {
  if (hay.has(b)) return hay.get(b);
  let si;
  try { await b.select('esencial_arbol', { cols: 'clave', limit: 1 }); si = true; } catch (e) { si = !falta123(e); }
  hay.set(b, si);
  return si;
}

export const claveAtasco = (ejercicioId) => `atasco:${ejercicioId}`;
const CLAVE = /^[a-z_]{2,24}:[A-Za-z0-9_-]{1,64}$/;

// Todo lo suyo: { clave: valor } (con prefijo, solo las de ese prefijo: 'atasco')
export async function estadosArbol(b, atletaId, prefijo = null) {
  if (!atletaId || !(await hay123(b))) return {};
  try {
    const xs = await b.select('esencial_arbol', { eq: { atleta_id: atletaId } });
    return Object.fromEntries((xs || []).filter((x) => !prefijo || String(x.clave).startsWith(`${prefijo}:`)).map((x) => [x.clave, x.valor || {}]));
  } catch (e) { if (falta123(e)) return {}; throw e; }
}
// Guarda (valor) o quita (null) una clave. → true si quedó guardado; false sin la 123 o con una clave que no vale
export async function guardarArbol(b, atletaId, clave, valor) {
  if (!atletaId || !CLAVE.test(String(clave || '')) || !(await hay123(b))) return false;
  try {
    if (valor == null) await b.delete('esencial_arbol', { eq: { atleta_id: atletaId, clave } });
    else await b.upsert('esencial_arbol', [{ atleta_id: atletaId, clave, valor }], 'atleta_id,clave');
    return true;
  } catch (e) { if (falta123(e)) return false; throw e; }
}
// Varias a la vez: { clave: valor | null }
export async function guardarVarios(b, atletaId, cambios = {}) {
  let n = 0;
  for (const [clave, valor] of Object.entries(cambios || {})) if (await guardarArbol(b, atletaId, clave, valor)) n += 1;
  return n;
}
