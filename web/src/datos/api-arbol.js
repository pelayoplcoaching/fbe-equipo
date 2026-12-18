// (3/12/2026, migración 123) Lo que el árbol de FBE Esencial recuerda de cada atleta, contra la base: una fila por atleta y
// clave ('atasco:<id del ejercicio>', y las de volumen, reparto y molestias con su prefijo), con su valor en JSON. Fuera del
// arranque: lo carga quien lo usa (la semana de FBE Esencial y su revisión). Sin la 123, todo contesta vacío y no guarda
// nada: la app sigue como hasta ahora.
const falta123 = (e) => /esencial_arbol|PGRST202|PGRST204|PGRST205|42P01|42703/.test(`${e?.message || ''} ${e?.code || ''}`);

// ¿Está la 123? (se mira una vez por sesión, para cada base). (18/12/2026, rendimiento) Si se pregunta varias veces a la vez
// (al abrir Hoy lo hacen varias tarjetas), una sola consulta
// La base de verdad: la api usa una copia que hereda de ella (Object.create(backend), datos/api.js) y las pantallas, la base
// tal cual; lo recordado aquí es de la de verdad, para que lo que guarda una lo vea la otra
const raiz = (b) => {
  let x = b;
  for (let i = 0; i < 5 && x; i++) {
    const p = Object.getPrototypeOf(x);
    if (!p || !Object.prototype.hasOwnProperty.call(p, 'select')) break;
    x = p;
  }
  return x || b;
};
const hay = new WeakMap();
const mirando = new WeakMap();
export async function hay123(b) {
  const r = raiz(b);
  if (hay.has(r)) return hay.get(r);
  if (!mirando.has(r)) {
    mirando.set(r, (async () => {
      let si;
      try { await b.select('esencial_arbol', { cols: 'clave', limit: 1 }); si = true; } catch (e) { si = !falta123(e); }
      hay.set(r, si);
      mirando.delete(r);
      return si;
    })());
  }
  return mirando.get(r);
}

export const claveAtasco = (ejercicioId) => `atasco:${ejercicioId}`;
const CLAVE = /^[a-z_]{2,24}:[A-Za-z0-9_-]{1,64}$/;

// (18/12/2026, rendimiento: con la red de verdad, cada consulta son ~250 ms) Al abrir Hoy, varias tarjetas leen lo suyo del
// árbol a la vez (la pausa de dieta, los descansos cortos, los atascos…): una sola lectura para todas, sin preguntar antes
// si está la 123 (la propia lectura lo dice). Lo leído vale 3 s; guardar algo lo olvida.
const leyendo = new WeakMap();   // base → Map(atleta → { t, p })
const VALE_MS = 3000;
// (por quien pregunta y de qué atleta: con otra sesión, otra respuesta y otros permisos)
const quien = (b) => { try { return b.auth?.sesion?.()?.user?.id || ''; } catch { return ''; } };
function leerTodo(b, atletaId) {
  const r = raiz(b);
  let m = leyendo.get(r);
  if (!m) { m = new Map(); leyendo.set(r, m); }
  const k = `${quien(b)}:${atletaId}`;
  const ya = m.get(k);
  if (ya && Date.now() - ya.t < VALE_MS) return ya.p;
  const p = (async () => {
    if (hay.get(r) === false) return [];
    try {
      const xs = await b.select('esencial_arbol', { eq: { atleta_id: atletaId } });
      hay.set(r, true);
      return xs || [];
    } catch (e) { if (falta123(e)) { hay.set(r, false); return []; } throw e; }
  })();
  const entrada = { t: Date.now(), p };
  m.set(k, entrada);
  p.catch(() => { if (m.get(k) === entrada) m.delete(k); });
  return p;
}
// (lo de ese atleta, lo pregunte quien lo pregunte)
const olvidar = (b, atletaId) => { const m = leyendo.get(raiz(b)); if (m) for (const k of [...m.keys()]) if (k.endsWith(`:${atletaId}`)) m.delete(k); };

// Todo lo suyo: { clave: valor } (con prefijo, solo las de ese prefijo: 'atasco')
export async function estadosArbol(b, atletaId, prefijo = null) {
  if (!atletaId) return {};
  const xs = await leerTodo(b, atletaId);
  return Object.fromEntries(xs.filter((x) => !prefijo || String(x.clave).startsWith(`${prefijo}:`)).map((x) => [x.clave, JSON.parse(JSON.stringify(x.valor || {}))]));
}
// Guarda (valor) o quita (null) una clave. → true si quedó guardado; false sin la 123 o con una clave que no vale
export async function guardarArbol(b, atletaId, clave, valor) {
  if (!atletaId || !CLAVE.test(String(clave || '')) || !(await hay123(b))) return false;
  olvidar(b, atletaId);
  try {
    if (valor == null) await b.delete('esencial_arbol', { eq: { atleta_id: atletaId, clave } });
    else await b.upsert('esencial_arbol', [{ atleta_id: atletaId, clave, valor }], 'atleta_id,clave');
    return true;
  } catch (e) { if (falta123(e)) return false; throw e; } finally { olvidar(b, atletaId); }
}
// Varias a la vez: { clave: valor | null }
export async function guardarVarios(b, atletaId, cambios = {}) {
  let n = 0;
  for (const [clave, valor] of Object.entries(cambios || {})) if (await guardarArbol(b, atletaId, clave, valor)) n += 1;
  return n;
}
