// (belleza 455 y 464, v0.294) Quién entró la última vez en este móvil: su email y su nombre de pila, y nada más. Sirve para
// tenerlos puestos en la puerta si la sesión se acaba sin «Cerrar sesión» (caduca, se cambia la contraseña): «Vuelve a
// entrar», con el cursor ya en la contraseña. Los apunta la app al entrar y se borran al cerrar sesión. En la demo no se
// apunta (su puerta enseña con quién entrar).
const CLAVE_EMAIL = 'fbe-ultimo-email', CLAVE_PILA = 'fbe-ultimo-nombre';

export function apuntarQuien(email, nombre) {
  try {
    if (email) localStorage.setItem(CLAVE_EMAIL, String(email).slice(0, 254));
    const pila = String(nombre || '').trim().split(/\s+/)[0];
    if (pila) localStorage.setItem(CLAVE_PILA, pila.slice(0, 40));
  } catch { /* sin almacenamiento: la puerta de siempre */ }
}

export function olvidarQuien() { try { localStorage.removeItem(CLAVE_EMAIL); localStorage.removeItem(CLAVE_PILA); } catch { /* */ } }

export function quienEntro() {
  try {
    const email = String(localStorage.getItem(CLAVE_EMAIL) || '').trim();
    if (!/^[^\s@]{1,64}@[^\s@]{1,190}$/.test(email)) return null;
    return { email, nombre: String(localStorage.getItem(CLAVE_PILA) || '').trim().slice(0, 40) };
  } catch { return null; }
}
