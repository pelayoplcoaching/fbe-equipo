// (1.0.4, 15/12/2026) «Compartir → FBE Equipo» desde Fotos, en la app de iPhone. La extensión FBECompartir guarda lo
// compartido en el iPhone (nativa/ios/App/FBECompartir y Compartido/CompartirDatos.swift); al abrir o volver a la app,
// Compartido.jsx (mirarNativos) ve que hay algo y lo coge de aquí: FbeApp.compartidosTomar lo pasa a la carpeta de la app y
// esto lo lee como archivos, con los mismos tipos y tamaños que lo compartido en Android (valeCompartido). Los vídeos llevan
// su ruta en el iPhone (rutaNativa): se recortan allí sin volver a comprimir y se suben por detrás, como los de la cámara.
// Va en su trozo: solo se carga en la app de iPhone que lo trae y cuando hay algo compartido.
import { pluginNativo } from './nativo.js';

export async function tomarNativos(vale) {
  const P = pluginNativo('FbeApp');
  if (!P?.compartidosTomar) return [];
  const r = await P.compartidosTomar().catch(() => null);
  const out = [];
  // (mensajes con la app oficial, 153) un enlace o un texto compartido desde otra app: sin archivo; va en out.textos y la app
  // lo deja escrito en el chat (no se envía solo)
  out.textos = [];
  // (1.0.10, F15) si se compartió tocando una conversación en la fila de arriba de «Compartir»: «coach» o el id del atleta
  out.para = null;
  for (const a of (r?.archivos || []).slice(0, 10)) {
    if (!out.para && /^(coach|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.test(String(a?.para || ''))) out.para = String(a.para);
    if (typeof a?.texto === 'string') { if (a.texto.trim()) out.textos.push(a.texto.trim().slice(0, 4000)); continue; }
    try {
      const u = globalThis.Capacitor?.convertFileSrc?.(a.ruta);
      if (!u) continue;
      const resp = await fetch(u);
      if (!resp.ok) continue;
      const b = await resp.blob();
      const tipo = String(a.tipo || '').toLowerCase();
      if (!vale(tipo, b.size)) continue;
      const f = new File([b], String(a.nombre || 'archivo').slice(0, 120), { type: tipo });
      if (tipo.startsWith('video/')) { try { Object.defineProperty(f, 'rutaNativa', { value: a.ruta }); } catch { /* */ } }
      out.push(f);
    } catch { /* */ }
  }
  return out;
}
