// (1.0.5, punto 7) Los vídeos de técnica que quien va por su cuenta guarda para compararse: en este móvil (IndexedDB),
// nunca se suben. Qué se borra al guardar uno nuevo y con cuál se compara, en logica/tecnica-propia.js. Sin IndexedDB (o si
// el navegador no deja), no guarda nada y lo dice quien llama.
import { quePodar } from '../logica/tecnica-propia.js';

const BD = 'fbe-tecnica-propia', ALMACEN = 'videos';
let bdP = null;
function abrir() {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('sin almacenamiento'));
  return (bdP ||= new Promise((ok, mal) => {
    const r = indexedDB.open(BD, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(ALMACEN)) r.result.createObjectStore(ALMACEN, { keyPath: 'id' }).createIndex('ej', 'ej'); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { bdP = null; mal(r.error); };
  }));
}
const pedir = (r) => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
async function almacen(modo = 'readonly') { return (await abrir()).transaction(ALMACEN, modo).objectStore(ALMACEN); }

// Los de un ejercicio, sin el vídeo: [{ id, ej, fecha, tamano }], del más antiguo al último
export async function videosDe(ej) {
  const xs = await pedir((await almacen()).index('ej').getAll(ej));
  return xs.map(({ blob, ...x }) => x).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
}
// El vídeo de uno (Blob) | null
export async function videoGuardado(id) { return (await pedir((await almacen()).get(id)))?.blob || null; }
// Guardar uno nuevo (y quitar los que sobran) → su id
export async function guardarVideo({ ej, blob, fecha }) {
  const id = `${ej}:${Date.now().toString(36)}`;
  await pedir((await almacen('readwrite')).put({ id, ej, fecha, tamano: blob?.size || 0, blob }));
  const todos = (await pedir((await almacen()).getAll())).map(({ blob: _b, ...x }) => x);
  const fuera = quePodar(todos);
  if (fuera.length) { const s = await almacen('readwrite'); await Promise.all(fuera.map((x) => pedir(s.delete(x)))); }
  return id;
}
export async function borrarVideo(id) { await pedir((await almacen('readwrite')).delete(id)); }
