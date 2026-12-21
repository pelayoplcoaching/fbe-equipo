// (iPhone 1.0.10, F27) Los mensajes en el Apple Watch. Apagado de serie; cada atleta lo enciende en este iPhone (Notificaciones
// → Mensajes). Encendido, la app le pasa al reloj los 10 últimos mensajes del chat con su coach (solo el texto;
// logica/mensajes.js, mensajesReloj) al abrir la app, al llegar uno nuevo y al escribir en el chat; desde el reloj se contesta
// dictando, escribiendo o con una respuesta rápida, y lo manda el iPhone con la llave del móvil. Al apagarlo o al cerrar sesión,
// se borran del reloj (FbeWidgets.relojMensajes con la lista vacía; FbeWidgets.borrar). Con la 1.0.9 o antes, o en Android, nada.
import { esApp, esAppAndroid, pluginNativo } from './nativo.js';
import { mensajesReloj } from '../logica/mensajes.js';

const clave = (uid) => `fbe-reloj-mensajes:${uid}`;
const W = () => (esApp() && !esAppAndroid() ? pluginNativo('FbeWidgets') : null);
export const puedeRelojMensajes = () => typeof W()?.relojMensajes === 'function';
export function relojMensajesActivo(uid) {
  if (!uid || !puedeRelojMensajes()) return false;
  try { return localStorage.getItem(clave(uid)) === '1'; } catch { return false; }
}
let ultimo = '';
export async function ponerRelojMensajes(uid, si) {
  if (!uid) return false;
  try { if (si) localStorage.setItem(clave(uid), '1'); else localStorage.removeItem(clave(uid)); } catch { return false; }
  ultimo = '';
  if (!si) await Promise.resolve(W()?.relojMensajes?.({ mensajes: [] })).catch(() => {});
  // (al encenderlo, al momento: lo recoge ui/atleta/PiezaChat.jsx)
  else { try { window.dispatchEvent(new Event('fbe-reloj-mensajes')); } catch { /* */ } }
  return true;
}
// lista: comentarios del chat (los de la conversación o los últimos de la base); coach: su nombre de pila
export async function mandarAlReloj({ uid, lista, coach = null }) {
  if (!relojMensajesActivo(uid)) return 0;
  const mensajes = mensajesReloj(lista);
  const pila = String(coach || '').trim().split(/\s+/)[0] || null;
  const k = JSON.stringify([mensajes, pila]);
  if (k === ultimo) return mensajes.length;
  ultimo = k;
  try { await W().relojMensajes({ mensajes, ...(pila ? { coach: pila } : {}) }); return mensajes.length; } catch { ultimo = ''; return 0; }
}
