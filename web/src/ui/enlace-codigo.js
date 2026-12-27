// (alta, 1 y 2) El enlace de la invitación: «?codigo=FBE-…» (y «&plan=esencial» si es de FBE Esencial). Se lee una vez al
// abrir, se quita de la dirección (no se queda a la vista ni en el historial) y se recuerda en esta pestaña hasta usarlo.
const CLAVE_ENLACE = 'fbe-enlace-invitacion';
let enlaceLeido;
export function invitacionDelEnlace() {
  if (enlaceLeido !== undefined) return enlaceLeido;
  enlaceLeido = null;
  try {
    const u = new URL(location.href);
    const c = u.searchParams.get('codigo');
    if (c && /^[A-Za-z0-9 -]{6,24}$/.test(c.trim())) {
      enlaceLeido = { codigo: c.trim().toUpperCase(), esencial: u.searchParams.get('plan') === 'esencial' };
      try { sessionStorage.setItem(CLAVE_ENLACE, JSON.stringify(enlaceLeido)); } catch { /* sin almacenamiento: vale para esta vez */ }
      u.searchParams.delete('codigo'); u.searchParams.delete('plan');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } else enlaceLeido = JSON.parse(sessionStorage.getItem(CLAVE_ENLACE) || 'null');
  } catch { /* sin dirección ni almacenamiento: sin enlace */ }
  return enlaceLeido;
}
export function olvidarEnlace() { enlaceLeido = null; try { sessionStorage.removeItem(CLAVE_ENLACE); } catch { /* */ } }
