// (iPhone 1.0.10, F15) Tu coach (o, al coach, sus atletas) en la fila de arriba de «Compartir» del iPhone. Al enviar un
// mensaje, la app se lo cuenta al iPhone como cualquier app de mensajes (FbeApp.donarConversacion: con quién hablas, nunca el
// texto); el iPhone sugiere esa conversación al compartir una foto, un vídeo o un PDF desde otra app, y tocarla lo deja
// preparado en ese chat (FBECompartir y Compartido.jsx, «para»). Como mucho una vez cada 6 horas por conversación. Al cerrar
// sesión, se borra (FbeApp.borrarIndice). Con la 1.0.9 o antes, o en Android, nada.
import { esApp, esAppAndroid, pluginNativo } from './nativo.js';

const CLAVE = 'fbe-sugerir-conv';
const CADA = 6 * 3600 * 1000;
// conversacion: «coach» (el atleta escribe a su coach) o el id del atleta (el coach le escribe)
export const conversacionDe = (yo, atletaId) => (yo === 'coach' ? String(atletaId || '').toLowerCase() : 'coach');
export async function donarConversacion({ conversacion, nombre, ahora = Date.now() } = {}) {
  const F = esApp() && !esAppAndroid() ? pluginNativo('FbeApp') : null;
  if (typeof F?.donarConversacion !== 'function' || !conversacion || !String(nombre || '').trim()) return false;
  let m = {};
  try { m = JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch { m = {}; }
  if (ahora - (Number(m[conversacion]) || 0) < CADA) return false;
  m[conversacion] = ahora;
  try { localStorage.setItem(CLAVE, JSON.stringify(m)); } catch { /* sin almacenamiento: la próxima vez, otra vez */ }
  try { return !!(await F.donarConversacion({ conversacion, nombre: String(nombre).trim().slice(0, 40) }))?.ok; } catch { return false; }
}
export function olvidarSugerencias() { try { localStorage.removeItem(CLAVE); } catch { /* */ } }
