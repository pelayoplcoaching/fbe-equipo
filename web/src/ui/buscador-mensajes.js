// (iPhone 1.0.10, F14) Los mensajes en el buscador del iPhone (Spotlight). Apagado de serie; cada persona lo enciende en este
// iPhone (Notificaciones → Mensajes). Encendido, al abrir un chat se guardan en el índice del iPhone sus últimos mensajes con
// texto (logica/mensajes.js, itemsBuscadorMensajes) y tocar un resultado abre la app en ese mensaje. Nada sale del iPhone ni
// pasa por la base. Al apagarlo, se borran todos (FbeApp.borrarMensajes); al cerrar sesión, también (FbeApp.borrarIndice).
// Con la 1.0.9 o antes (sin indexarMensajes) o en Android, ni se ofrece.
import { esApp, esAppAndroid, pluginNativo } from './nativo.js';
import { itemsBuscadorMensajes } from '../logica/mensajes.js';

const clave = (uid) => `fbe-buscador-mensajes:${uid}`;
const F = () => (esApp() && !esAppAndroid() ? pluginNativo('FbeApp') : null);
export const puedeBuscadorMensajes = () => typeof F()?.indexarMensajes === 'function';
export function buscadorMensajesActivo(uid) {
  if (!uid || !puedeBuscadorMensajes()) return false;
  try { return localStorage.getItem(clave(uid)) === '1'; } catch { return false; }
}
export async function ponerBuscadorMensajes(uid, si) {
  if (!uid) return false;
  try { if (si) localStorage.setItem(clave(uid), '1'); else localStorage.removeItem(clave(uid)); } catch { return false; }
  if (!si) await Promise.resolve(F()?.borrarMensajes?.()).catch(() => {});
  return true;
}
// Lo de una conversación (el chat lo llama al cargarla, si está encendido). atletaId: de quién es la conversación
export async function indexarChat({ uid, atletaId, yo, nombreOtro, mensajes }) {
  if (!buscadorMensajesActivo(uid) || !/^[0-9a-f-]{36}$/.test(String(atletaId || ''))) return 0;
  const items = itemsBuscadorMensajes(mensajes, { yo, nombreOtro });
  const ruta = yo === 'coach' ? `#mensajes/${atletaId}` : '#mensajes';
  try { const r = await F().indexarMensajes({ conversacion: String(atletaId).toLowerCase(), ruta, items }); return r?.indexados ?? items.length; } catch { return 0; }
}
