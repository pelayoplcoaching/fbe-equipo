// (belleza 357 y 362, v0.288) Qué app es en este móvil: FBE Equipo o FBE Esencial. Se apunta al entrar («fbe-app», solo
// eso: ni el nombre ni nada de la cuenta) para que la próxima vez la portada de arranque, el nombre de la pestaña, el
// nombre y el icono al instalarla y su manifiesto sean los suyos desde el primer instante (lo lee web/arranque.js antes
// de pintar). Y se aplica en el momento, por si se instala justo después de entrar por primera vez.
const CLAVE = 'fbe-app';

export const appDe = (esencial) => (esencial ? 'esencial' : 'equipo');

export function aplicarApp(app) {
  if (typeof document === 'undefined') return;
  const es = app === 'esencial';
  const r = document.documentElement;
  if (es) r.setAttribute('data-app', 'esencial'); else r.removeAttribute('data-app');
  const poner = (sel, attr, v) => { const el = document.querySelector(sel); if (el && el.getAttribute(attr) !== v) el.setAttribute(attr, v); };
  poner('meta[name="apple-mobile-web-app-title"]', 'content', es ? 'FBE Esencial' : 'FBE Equipo');
  poner('link[rel="manifest"]', 'href', es ? 'manifest-esencial.webmanifest' : 'manifest.webmanifest');
  poner('link[rel="apple-touch-icon"]', 'href', es ? 'esencial-180.png' : 'icono-180.png');
  poner('link[rel="icon"]', 'href', es ? 'esencial.svg' : 'icono.svg');
}

// (en la demo no se apunta: la demo dice cuál es en su dirección)
export function apuntarApp(app, { recordar = true } = {}) {
  if (recordar) { try { localStorage.setItem(CLAVE, app === 'esencial' ? 'esencial' : 'equipo'); } catch { /* sin almacenamiento: la próxima vez, el nombre de siempre */ } }
  aplicarApp(app);
}

// (belleza 381, v0.290) El día señalado de la portada: el día y el mes del cumpleaños (nunca el año), para que la portada
// de ese día salga con su dorado antes de cargar nada. Lo apunta la bienvenida al conocerlo y se borra al cerrar sesión.
const CLAVE_CUMPLE = 'fbe-portada-cumple';
const dos = (n) => String(n).padStart(2, '0');
export function apuntarCumple(personal) {
  try {
    const m = Number(personal?.cumple_mes), d = Number(personal?.cumple_dia);
    if (Number.isInteger(m) && Number.isInteger(d) && m >= 1 && m <= 12 && d >= 1 && d <= 31) localStorage.setItem(CLAVE_CUMPLE, `${dos(m)}-${dos(d)}`);
    else localStorage.removeItem(CLAVE_CUMPLE);
  } catch { /* sin almacenamiento: la portada de siempre */ }
}
export function olvidarPortada() { try { localStorage.removeItem(CLAVE_CUMPLE); } catch { /* */ } }

// (belleza 465, v0.294) Cerrar sesión, con su gesto: la noche cae (un telón desde arriba) y debajo vuelve la puerta. Se
// retira cuando la puerta ya está pintada (como mucho, 5 s). Con «reducir movimiento» no se ve (lo decide la hoja de estilos).
export function caeLaNoche() {
  try {
    if (typeof document === 'undefined' || document.querySelector('.pta-cae')) return;
    const t = document.createElement('div');
    t.className = 'pta-cae';
    t.setAttribute('aria-hidden', 'true');
    document.body.appendChild(t);
    const t0 = Date.now();
    const mira = setInterval(() => {
      const pasado = Date.now() - t0;
      if ((pasado > 450 && document.querySelector('.acceso')) || pasado > 5000) { clearInterval(mira); t.classList.add('pta-cae-fuera'); setTimeout(() => t.remove(), 450); }
    }, 100);
  } catch { /* sin gesto: la puerta, como siempre */ }
}
