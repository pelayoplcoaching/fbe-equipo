import { useEffect, useRef, useState } from 'preact/hooks';
import { hoyISO } from '../logica/fechas.js';
import { tocaBienvenida } from '../logica/bienvenida.js';
import { perezoso } from './perezoso.jsx';
import { leerAjustes } from './ajustes.js';
import { nombreDePila } from '../logica/bienvenida.js';

// v0.68: la bienvenida personalizada, una vez al día (la primera vez que se abre la app ese día, en este móvil y con esta
// cuenta). Sigue a la portada de arranque (el mismo fondo) y dice algo según cómo va: la primera vez, un récord reciente,
// días sin entrenar, lo que toca hoy, la racha… y «Empezar» cuando ya está todo cargado. Nunca con una sesión a medias.
const claveVista = (uid) => `fbe-bienvenida-${uid}`;
const claveRecord = (atletaId) => `fbe-ultimo-record-${atletaId}`;
const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
// (belleza 486, v0.295) el último día que se vio la bienvenida en este móvil (mientras se ve la de hoy, aún es el anterior)
export const ultimaVista = (uid) => (uid ? leer(claveVista(uid)) : null);
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento: sale una vez por visita */ } };

// El último récord (para la bienvenida de los dos días siguientes): solo en este móvil
export function apuntarRecord(atletaId, ejercicio) {
  if (atletaId && ejercicio) guardar(claveRecord(atletaId), JSON.stringify({ fecha: hoyISO(), ejercicio: String(ejercicio).slice(0, 80) }));
}
export const leerRecord = (atletaId) => { try { const x = JSON.parse(leer(claveRecord(atletaId)) || 'null'); return x && typeof x.ejercicio === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.fecha) ? x : null; } catch { return null; } };

// (se decide la primera vez que llega la cuenta: mientras uid es null, por ejemplo cargando, todavía no)
// (belleza 438 y 441, v0.293) Además: con «Bienvenida del día» en «Nunca», no sale; en «A veces», espera a que la pantalla
// diga si hay algo que contar (resolver); y quien llega de un aviso, de un atajo o de un enlace (data-de-fuera, lo pone
// web/arranque.js) no la ve: su saludo le espera en Hoy, en una franja que se recoge sola (franja). Devuelve
// [ver, cerrar, { franja, espera, resolver }].
export function useBienvenida(uid, { sesionEnCurso = false } = {}) {
  const decidida = useRef(null);
  const [cerrada, setCerrada] = useState(false);
  const [, repintar] = useState(0);
  // (en un navegador automático, las pruebas, solo si la prueba la pide: si no, taparía todas las demás)
  const automatico = typeof navigator !== 'undefined' && navigator.webdriver && !leer('fbe-probar-bienvenida');
  if (uid && decidida.current === null) {
    const toca = !automatico && tocaBienvenida({ vista: leer(claveVista(uid)), hoy: hoyISO(), sesionEnCurso });
    const modo = leerAjustes().bienvenida;
    const deFuera = typeof document !== 'undefined' && document.documentElement.hasAttribute('data-de-fuera');
    decidida.current = !toca || modo === 'nunca' ? false : deFuera ? 'franja' : modo === 'algo' ? 'espera' : true;
  }
  const cerrar = () => { if (uid) guardar(claveVista(uid), hoyISO()); setCerrada(true); };
  const resolver = (hayAlgo) => {
    if (decidida.current !== 'espera') return;
    decidida.current = !!hayAlgo;
    if (!hayAlgo && uid) guardar(claveVista(uid), hoyISO());
    repintar((n) => n + 1);
  };
  return [!!uid && decidida.current === true && !cerrada, cerrar, { franja: !!uid && decidida.current === 'franja' && !cerrada, espera: !!uid && decidida.current === 'espera', resolver }];
}

// (belleza 441) El saludo de quien no ha visto la bienvenida (llegó de un aviso o de un atajo): una línea arriba de Hoy que
// se recoge sola a los pocos segundos (y entonces queda vista por hoy)
export function FranjaSaludo({ nombre, alAcabar }) {
  const [fuera, setFuera] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setFuera(true), 4200), t2 = setTimeout(alAcabar, 4800);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  const h = new Date().getHours();
  return <p class={`ini-franja${fuera ? ' ini-franja-fuera' : ''}`} role="status"><span>{h >= 6 && h < 14 ? 'Buenos días' : h >= 14 && h < 21 ? 'Buenas tardes' : 'Buenas noches'}, {nombreDePila(nombre)}</span></p>;
}

// (v0.72) ¿Está abierta la bienvenida del día? Para que otra hoja (la de las medallas nuevas) espere a que se cierre y no se
// le ponga encima quitándole el foco
let abiertaAhora = false;
const oyentes = new Set();
export const avisarAbierta = (v) => { abiertaAhora = v; oyentes.forEach((f) => f(v)); };
export function useBienvenidaAbierta() {
  const [v, setV] = useState(abiertaAhora);
  useEffect(() => { oyentes.add(setV); setV(abiertaAhora); return () => oyentes.delete(setV); }, []);
  return v;
}


// (belleza 449, v0.291) La pantalla de la bienvenida va en su trozo (ui/BienvenidaDia.jsx), con sus estilos: no pesa en el
// arranque de quien hoy ya la ha visto. Se pide mientras se ve la portada (ui/adelanto.js). Mientras llega, la misma noche
// (con la marca de las siluetas, para que la portada de arranque la espere; al irse, la avisa como ellas).
function EsperaBienvenida() {
  useEffect(() => () => { try { window.dispatchEvent(new Event('fbe-siluetas-fuera')); } catch { /* sin ventana */ } }, []);
  return <div class="bdia-espera siluetas" aria-hidden="true" />;
}
export const Bienvenida = perezoso(() => import('./BienvenidaDia.jsx'), 'BienvenidaDia', { mientras: <EsperaBienvenida /> });
