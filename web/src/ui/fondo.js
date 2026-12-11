// (mejoras nativas, 11/12/2026) Mientras sube algo, si se bloquea el móvil, que iOS deje un rato más a la app para terminar
// (FbeApp.fondoEmpezar). Devuelve la función que lo suelta. En el navegador, o sin el plugin, no hace nada.
// Va aparte de ui/nativo.js (que está en el arranque): solo lo usan las subidas (datos/backend-supabase.js).
import { pluginNativo } from './nativo.js';

export function tareaEnFondo() {
  const P = pluginNativo('FbeApp');
  if (!P?.fondoEmpezar) return () => {};
  const id = Promise.resolve(P.fondoEmpezar()).then((r) => (r?.id ?? null)).catch(() => null);
  return () => { id.then((x) => { if (x != null) Promise.resolve(P.fondoTerminar({ id: x })).catch(() => {}); }).catch(() => {}); };
}
