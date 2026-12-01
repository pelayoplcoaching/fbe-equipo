// Protocolos FBE: ¿se ve la pestaña? Aparte del catálogo (logica/protocolos.js) para que este no viaje con el arranque.
// Con algún protocolo aprobado (HAY_PROTOCOLOS: ponerlo a true con el primero; test/protocolos.test.mjs comprueba que va a
// la par con el catálogo), para todos; si no, solo en la demo y después de abrirla con #protocolos (lo recuerda este
// navegador), para que Pelayo la vea sin que cambie nada para nadie más.
export const HAY_PROTOCOLOS = false;
export const CLAVE_PREVIA = 'fbe-protocolos-previa';
export function verProtocolos({ demo = false, hash = '', guardar = null, leer = null, hay = HAY_PROTOCOLOS } = {}) {
  if (hay) return true;
  if (!demo) return false;
  if (hash === '#protocolos') { try { guardar?.(CLAVE_PREVIA, '1'); } catch { /* sin almacenamiento */ } return true; }
  try { return leer?.(CLAVE_PREVIA) === '1'; } catch { return false; }
}
