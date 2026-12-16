// (13/12/2026, remate de widgets) El filtro que pide el widget «Por revisar» al tocar un tipo (sesiones, check-ins o
// vídeos). CoachApp lo apunta al recibir #revisar/<filtro>; Revisar lo toma al abrirse o, si ya está abierta, al momento.
// Solo los filtros que existen en la bandeja.
const VALIDOS = new Set(['todo', 'mensajes', 'sesiones', 'checkins', 'videos', 'tareas', 'recetas', 'objetivos', 'comunidad']);
let pedido = null;
export function pedirFiltroRevisar(k) {
  const f = String(k || '').toLowerCase();
  if (!VALIDOS.has(f)) return;
  pedido = f;
  try { window.dispatchEvent(new CustomEvent('fbe-filtro-revisar')); } catch { /* */ }
}
export function tomarFiltroRevisar() { const f = pedido; pedido = null; return f; }
