// (1.0.11, W13) «Mis pegatinas»: las que haces de una foto (el iPhone recorta lo que sale delante, Pegatinas.swift). Se
// guardan solo en este móvil (IndexedDB), por cuenta, 30 como mucho, y se mandan como una foto (PNG, con su fondo
// transparente). Al cerrar la sesión se borran.
const BASE = 'fbe-mis-pegatinas';
const ALMACEN = 'pegatinas';
export const MAX_MIAS = 30;

function abrir() {
  return new Promise((ok, mal) => {
    if (typeof indexedDB === 'undefined') { mal(new Error('Este navegador no guarda pegatinas')); return; }
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains(ALMACEN)) db.createObjectStore(ALMACEN, { keyPath: 'id' }).createIndex('uid', 'uid'); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}
const pedir = (req) => new Promise((ok, mal) => { req.onsuccess = () => ok(req.result); req.onerror = () => mal(req.error); });

export async function leerMias(uid) {
  if (!uid) return [];
  try {
    const db = await abrir();
    const todas = await pedir(db.transaction(ALMACEN).objectStore(ALMACEN).index('uid').getAll(uid));
    return todas.sort((a, b) => b.creada - a.creada);
  } catch { return []; }
}
// png: el PNG en base64 (sin «data:…,»). Devuelve la lista nueva
export async function guardarMia(uid, png) {
  if (!uid || !png) throw new Error('Falta la pegatina');
  const db = await abrir();
  const ya = await leerMias(uid);
  const tx = db.transaction(ALMACEN, 'readwrite');
  const st = tx.objectStore(ALMACEN);
  for (const v of ya.slice(MAX_MIAS - 1)) st.delete(v.id);
  st.put({ id: `${uid}:${Date.now()}`, uid, png, creada: Date.now() });
  await new Promise((ok, mal) => { tx.oncomplete = ok; tx.onerror = () => mal(tx.error); });
  return leerMias(uid);
}
export async function borrarMia(id) {
  const db = await abrir();
  const tx = db.transaction(ALMACEN, 'readwrite');
  tx.objectStore(ALMACEN).delete(id);
  await new Promise((ok) => { tx.oncomplete = ok; tx.onerror = ok; });
}
export async function borrarTodasMias() { try { indexedDB.deleteDatabase(BASE); } catch { /* */ } }
// Una pegatina tuya, como archivo para mandarla (PNG)
export function archivoDeMia(m) {
  const bin = atob(m.png);
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return new File([b], `pegatina-${m.creada}.png`, { type: 'image/png' });
}

// (al cerrar la sesión, App.jsx avisa con este evento: lo de cada cuenta no se queda en el móvil)
if (typeof window !== 'undefined') window.addEventListener('fbe-voz-olvidar', borrarTodasMias);
