// (App Store, 15/12/2026) «Abrir Tu travesía», pedido por el widget de la app de iPhone (#travesia): se apunta aquí y lo
// recoge la tarjeta del juego en Hoy (ui/atleta/TravesiaTarjeta.jsx), al montarse o, si ya está, con el aviso.
export const EVENTO_TRAVESIA = 'fbe-abrir-travesia';
let pedido = false;
export function pedirAbrirTravesia() { pedido = true; if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_TRAVESIA)); }
export function tomarAbrirTravesia() { const x = pedido; pedido = false; return x; }
