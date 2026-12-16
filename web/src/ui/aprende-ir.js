// (App Store, 15/12/2026) Lo que un enlace de «Aprende» pide abrir (logica/aprende-ruta.js): se apunta aquí al llegar y lo
// recoge la pantalla «Aprende» (al montarse o, si ya está a la vista, con el aviso EVENTO_APRENDE).
export const EVENTO_APRENDE = 'fbe-aprende-ir';
let pedido = null;
export function apuntarAprende(ruta) {
  pedido = ruta;
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_APRENDE));
}
export function tomarAprende() { const r = pedido; pedido = null; return r; }
