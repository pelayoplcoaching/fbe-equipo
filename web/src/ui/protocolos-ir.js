// Protocolos FBE: desde la tarjeta de Hoy o un enlace directo (#protocolo/<id>), a qué protocolo ir al abrir la pestaña (se
// lee una vez). (24) Si la pantalla ya está abierta, se lo dice al momento
let destino = null;
const oyentes = new Set();
export const apuntarProtocolo = (id) => { destino = id || null; if (id && oyentes.size) { oyentes.forEach((f) => f(id)); destino = null; } };
export const tomarProtocolo = () => { const d = destino; destino = null; return d; };
export const alPedirProtocolo = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); };
