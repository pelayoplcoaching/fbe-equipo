// (App Store, 15/12/2026) Aparte de ui/apuntes.js (que se carga al abrir la app): lo usan la pantalla de los apuntes y,
// solo en la app de iPhone, la tarjeta de Hoy (pedido al vuelo).
import { tocaRepasar } from '../logica/apuntes.js';
import { tarjetaDeRepaso } from '../logica/apuntes-repaso.js';
import { hoyISO } from '../logica/fechas.js';
import { leerApuntes } from './apuntes.js';

// (App Store, 15/12/2026) Lo que dice cada apunte visto (su pregunta y su respuesta, cortas: logica/apuntes.js,
// tarjetaDeRepaso), en el móvil, para poder repasarlo desde el aviso del iPhone sin cargar las guías. Los 150 últimos.
const claveTarjetas = (atletaId) => `fbe-repaso-tarjetas-${atletaId}`;   // (no empieza por «fbe-apuntes-»: ese es el estado de los apuntes)
const leerTarjetas = (atletaId) => { try { const o = JSON.parse(localStorage.getItem(claveTarjetas(atletaId)) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
export function recordarTarjeta(atletaId, a) {
  const t = tarjetaDeRepaso(a);
  if (!atletaId || !t) return;
  const o = leerTarjetas(atletaId);
  delete o[t.id];
  const n = Object.fromEntries([[t.id, { q: t.q, r: t.r }], ...Object.entries(o)].slice(0, 150));
  try { localStorage.setItem(claveTarjetas(atletaId), JSON.stringify(n)); } catch { /* sin almacenamiento */ }
}
// El que antes toca repasar (y del que se sabe qué dice), con cuántos tocan: { id, q, r, n } o null
export function siguienteRepaso(atletaId, hoy = hoyISO()) {
  const e = leerApuntes(atletaId), t = leerTarjetas(atletaId);
  const tocan = Object.entries(e.vistos || {}).filter(([, v]) => tocaRepasar(v, hoy));
  const con = tocan.filter(([id]) => t[id]?.q && t[id]?.r).sort((a, b) => String(a[1].p || '').localeCompare(String(b[1].p || '')));
  if (!con.length) return null;
  const [id] = con[0];
  return { id, q: t[id].q, r: t[id].r, n: tocan.length };
}
