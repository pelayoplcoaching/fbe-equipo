// (113) Lo que este móvil recuerda de la comunidad a tu medida, aparte de comunidad-local.js (que la app lee al abrir): solo lo
// usan la pantalla Equipo y lo que va con ella, así no viaja en el arranque. Si el navegador no deja guardar, se recuerda
// mientras la app está abierta.
const enMemoria = new Map();
const leerLocal = (k) => { try { const v = localStorage.getItem(k); if (v != null) return v; } catch { /* */ } return enMemoria.get(k) ?? null; };
const guardarLocal = (k, v) => { enMemoria.set(k, v); try { localStorage.setItem(k, v); } catch { /* sin almacenamiento: queda en memoria */ } };

// Borradores: lo que se empieza a escribir y no se publica (el cuadro del muro, los comentarios de una publicación), por cuenta,
// como mucho 30 sitios y una semana. La clave empieza como las del chat («fbe-borrador-»): al cerrar la sesión se borran
// con ellas (borrarBorradores, en logica/mensajes.js)
const claveBorradores = (uid) => `fbe-borrador-equipo-${uid || ''}`;
const SEMANA_MS = 7 * 864e5;
function leerBorradores(uid) {
  try { const v = JSON.parse(leerLocal(claveBorradores(uid)) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
export function leerBorrador(uid, clave) {
  const b = leerBorradores(uid)[clave];
  return b && typeof b.t === 'string' && b.t.trim() && Date.now() - (Number(b.en) || 0) < SEMANA_MS ? b.t : null;
}
export function guardarBorrador(uid, clave, texto) {
  const todos = leerBorradores(uid);
  if (String(texto || '').trim()) todos[clave] = { t: String(texto).slice(0, 2000), en: Date.now() }; else delete todos[clave];
  const vivos = Object.entries(todos).filter(([, b]) => Date.now() - (Number(b?.en) || 0) < SEMANA_MS).sort((a, b) => b[1].en - a[1].en).slice(0, 30);
  if (vivos.length) guardarLocal(claveBorradores(uid), JSON.stringify(Object.fromEntries(vivos)));
  else { enMemoria.delete(claveBorradores(uid)); try { localStorage.removeItem(claveBorradores(uid)); } catch { /* */ } }
}
export function olvidarBorrador(uid, clave) { guardarBorrador(uid, clave, ''); }

// Volver a donde lo dejaste: la publicación que estaba arriba en la pantalla la última vez que se miró el muro
const claveUltimoMuro = (uid) => `fbe-equipo-ultima:${uid || ''}`;
export const leerUltimoMuro = (uid) => leerLocal(claveUltimoMuro(uid)) || null;
export const guardarUltimoMuro = (uid, id) => { if (id) guardarLocal(claveUltimoMuro(uid), String(id)); };
