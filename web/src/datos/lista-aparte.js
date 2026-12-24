// (24/12/2026) Un archivo de datos que no va en la app: se baja la primera vez que se abre lo suyo y se queda en el móvil, con su versión
// (el directorio de gimnasios y el de máquinas). raiz: null en la demo de un solo archivo, que no lo lleva
export const listaAparte = ({ nombre, raiz, version, error }) => async (ruta) => {
  if (!raiz) throw new Error(error);
  const cache = `fbe-${nombre}-${version}`;
  let c = null, r = null;
  try { c = await caches.open(cache); r = await c.match(`${raiz}${ruta}`); } catch { c = null; }
  if (!r) {
    try { r = await fetch(`${raiz}${ruta}`); } catch { throw new Error(error); }
    if (!r.ok || !/json/.test(r.headers.get('content-type') || 'json')) throw new Error(error);
    // (la lista de antes, fuera)
    if (c) { try { await c.put(`${raiz}${ruta}`, r.clone()); for (const k of await caches.keys()) if (k.startsWith(`fbe-${nombre}-`) && k !== cache) await caches.delete(k); } catch { /* sin sitio: se vuelve a bajar */ } }
  }
  return r.json();
};
