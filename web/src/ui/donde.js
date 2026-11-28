// (belleza 484, v0.295; con el sí de Pelayo del 28/11/2026) Volver donde estabas: si cierras la app y la abres antes de 15
// minutos, la misma pestaña y el mismo punto (antes siempre abría en Hoy, arriba). En el móvil solo se apunta la pestaña, la
// altura de la pantalla y la hora; se borra al cerrar sesión. Quien llega de un aviso, de un atajo o de un enlace va a lo
// que iba.
const CLAVE = 'fbe-donde';
export const MINUTOS_DONDE = 15;

// de: de quién es (el final de su identificador). Si después entra otra cuenta sin cerrar sesión (en la demo se cambia de
// persona así), lo apuntado no vale para ella: abre en Hoy.
const marca = (de) => String(de || '').slice(-8);
export function apuntarDonde(tab, y = 0, ahora = Date.now(), de = '') {
  try { localStorage.setItem(CLAVE, JSON.stringify({ t: ahora, tab: String(tab || ''), y: Math.max(0, Math.round(Number(y) || 0)), de: marca(de) })); } catch { /* sin almacenamiento: abre en Hoy */ }
}

// tabs: las pestañas que hay ahora. Devuelve { tab, y } o null (si ha pasado el tiempo, esa pestaña ya no está o lo dejó otra cuenta)
export function dondeEstabas(tabs, ahora = Date.now(), leido = undefined, de = '') {
  try {
    const d = leido === undefined ? JSON.parse(localStorage.getItem(CLAVE) || 'null') : leido;
    if (!d || typeof d.t !== 'number' || ahora < d.t || ahora - d.t > MINUTOS_DONDE * 60000 || !tabs.includes(d.tab) || (d.de || '') !== marca(de)) return null;
    return { tab: d.tab, y: Math.max(0, Math.round(Number(d.y) || 0)) };
  } catch { return null; }
}

export function olvidarDonde() { try { localStorage.removeItem(CLAVE); } catch { /* */ } }
