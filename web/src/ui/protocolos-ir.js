// Protocolos FBE: desde la tarjeta de Hoy, a qué protocolo ir al abrir la pestaña (se lee una vez)
let destino = null;
export const apuntarProtocolo = (id) => { destino = id || null; };
export const tomarProtocolo = () => { const d = destino; destino = null; return d; };
