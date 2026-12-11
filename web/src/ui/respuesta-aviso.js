// (Mejoras nativas, 11/12/2026) «Responder» desde el aviso de un mensaje en el iPhone (nativa/ios/App/App/AvisosRouter.swift):
// lo escrito llega con la app ya abierta (datos/avisos-app.js) y lo manda el chat de esa conversación en cuanto se abre
// (ui/Chat.jsx), con su bandeja de salida, como si se hubiera escrito allí. Solo en memoria y durante diez minutos.
//   url: '#mensajes' (el atleta, a su coach) o '#mensajes/<id del atleta>' (el coach, a ese atleta)
let pendiente = null;
const DIEZ_MIN = 10 * 60000;

export function ponerRespuesta(texto, url, ahora = Date.now()) {
  const t = String(texto || '').trim().slice(0, 4000);
  const m = /^#mensajes(?:\/([0-9a-f-]{36}))?$/.exec(String(url || ''));
  if (!t || !m) return false;
  pendiente = { texto: t, atleta: m[1] || null, t: ahora };
  try { window.dispatchEvent(new Event('fbe-respuesta-aviso')); } catch { /* */ }
  return true;
}

// El chat que se abre la recoge si es la suya: la del atleta (sin id) o la de ese atleta en la app del coach
export function tomarRespuesta({ atletaId, yo }, ahora = Date.now()) {
  if (!pendiente) return null;
  if (ahora - pendiente.t > DIEZ_MIN) { pendiente = null; return null; }
  const suya = pendiente.atleta ? yo === 'coach' && pendiente.atleta === String(atletaId || '').toLowerCase() : yo === 'atleta';
  if (!suya) return null;
  const t = pendiente.texto;
  pendiente = null;
  return t;
}
