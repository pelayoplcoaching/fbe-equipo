// (mensajes con la app oficial, F31) «Recuérdamelo» en un mensaje del chat: a la hora elegida, un aviso que lleva a ese mensaje.
// En la app (iPhone y Android), un aviso del propio móvil (LocalNotifications): suena aunque la app esté cerrada. En la web, se
// guarda en este navegador y avisa dentro de la app en cuanto está abierta a esa hora o después (revisarRecordatorios, que
// llama App.jsx). Nada va a la base: es de este dispositivo.
import { pluginNativo, esApp } from './nativo.js';
import { ponerRecordatorio, vencidos, pendientes, idAviso, textoRecordar } from '../logica/chat-mas.js';

const CLAVE = 'fbe-recordar-chat';
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '[]') || []; } catch { return []; } };
const guardar = (l) => { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch { /* sin almacenamiento */ } };
// El destino del chat: el del coach lleva a esa conversación; el del atleta, a la suya
export const destinoRecordar = (yo, atletaId) => (yo === 'coach' && atletaId ? `#mensajes/${atletaId}` : '#mensajes');

// → 'movil' (lo avisa el móvil), 'app' (avisa la app al abrirla) o null si no se ha podido
export async function recordar({ c, yo, atletaId, en }) {
  const r = { id: String(c.id), m: String(c.id), url: destinoRecordar(yo, atletaId), en: Number(new Date(en)), texto: textoRecordar(c) };
  guardar(ponerRecordatorio(pendientes(leer()), r));
  const L = esApp() ? pluginNativo('LocalNotifications') : null;
  if (!L?.schedule) return 'app';
  try {
    const p = await L.checkPermissions?.().catch(() => null);
    if (p && p.display !== 'granted') { const q = await L.requestPermissions?.().catch(() => null); if (q && q.display !== 'granted') return 'app'; }
    // (el aviso del móvil no lleva el texto del mensaje, como los demás avisos: se ve en la pantalla bloqueada)
    await L.schedule({ notifications: [{ id: idAviso(r.id), title: 'FBE Equipo', body: 'Recuerda el mensaje que marcaste en el chat', schedule: { at: new Date(r.en), allowWhileIdle: true }, extra: { url: r.url, m: r.m, recordar: r.id } }] });
    return 'movil';
  } catch { return 'app'; }
}

export function quitarRecordatorio(id) {
  guardar(leer().filter((x) => x.id !== String(id)));
  const L = esApp() ? pluginNativo('LocalNotifications') : null;
  try { L?.cancel?.({ notifications: [{ id: idAviso(id) }] }); } catch { /* */ }
}
export const recordatorioDe = (id) => leer().find((x) => x.id === String(id) && x.en > Date.now()) || null;

// Los que ya han llegado: los quita de la lista y los devuelve (la app los enseña en un aviso con «Ver el mensaje»). En la app,
// los avisa el móvil: aquí solo se limpian.
export function recordatoriosVencidos(ahora = Date.now()) {
  const l = leer();
  const v = vencidos(l, ahora);
  if (!v.length) return [];
  guardar(pendientes(l, ahora));
  return esApp() ? [] : v;
}

// Ir al mensaje: la conversación y, en cuanto el chat lo tenga pintado, el mensaje (lo recoge Chat.jsx: irAMensajePendiente)
export function irAlMensaje(url, m) {
  try { if (m) sessionStorage.setItem('fbe-ir-mensaje', String(m)); } catch { /* */ }
  if (url && location.hash !== url) location.hash = url;
  else window.dispatchEvent(new Event('fbe-ir-mensaje'));
}
export function mensajePendiente() {
  try { const m = sessionStorage.getItem('fbe-ir-mensaje'); if (m) sessionStorage.removeItem('fbe-ir-mensaje'); return m || null; } catch { return null; }
}
