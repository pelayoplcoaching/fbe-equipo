// El aullido del lobo en la portada (v0.305). Este archivo va en el arranque y es pequeño: decide si toca y deja a la
// portada esperando; lo demás (la escena con sus fotogramas y el sonido) va aparte y solo se pide si el lobo aúlla:
//   · ui/aullido-escena.js: lo que se ve (la cabeza de cada fotograma, de ui/aullido-fotogramas.js, en un trazado suyo al
//     que apuntan mientras tanto las capas de la portada, que salen solas con sus degradados de siempre);
//   · ui/aullido-voz.js: lo que suena.
// Cuándo toca y la línea de tiempo, en logica/aullido.js.
//   · Solo la primera vez que se abre la app cada día (la portada entera), con la app ya guardada en el móvil y si la app
//     llega a tiempo. Nada con «reducir movimiento», el modo ligero o un móvil lento. En un navegador de pruebas, solo si
//     la prueba lo pide («fbe-probar-aullido»: {} sin sonido, { "voz": true } con él).
//   · Mientras aúlla, la portada espera (esperarAullido, en ui/portada.js). Un toque lo corta y deja el emblema.
//   · Con «Aullido al abrir» (Ajustes, apagado de serie) suena, respetando el horario sin sonidos: solo donde el navegador
//     deja sonar sin un toque antes (Android, con la app instalada). En iPhone el audio no arranca hasta el primer toque:
//     allí aúlla sin sonido, como siempre.
import { debeAullar } from '../logica/aullido.js';
import { leerAjustes } from './ajustes.js';
import { esApp } from './nativo.js';

const TOPE_MS = 6000; // pase lo que pase, la portada no espera más que esto
const LLEGA_S = 1.9;  // la escena tiene que haber llegado a esto de abrirse la página (la primera vez tras actualizar viene
// de la red: si tarda más, ese día no aúlla y la portada no espera por ella)
let promesa = null;

// Lo que espera la portada antes de irse (nada, si el lobo no aúlla)
export const esperarAullido = () => promesa || Promise.resolve();

const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

// Si toca, el lobo aúlla en cuanto acaba de dibujarse
export function aullarSiToca() {
  if (promesa || typeof document === 'undefined') return;
  try {
    const r = document.documentElement;
    const portada = document.getElementById('portada');
    if (!portada || typeof portada.animate !== 'function' || typeof portada.getAnimations !== 'function' || r.hasAttribute('data-fallo')) return;
    const automatico = !!navigator.webdriver;
    let probar = null;
    if (automatico) { try { probar = JSON.parse(leer('fbe-probar-aullido') || 'null'); } catch { probar = null; } }
    const toca = debeAullar({
      corta: r.getAttribute('data-portada') === 'corta',
      quieto: !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
      ligero: r.hasAttribute('data-ligero'),
      oculta: document.visibilityState === 'hidden',
      automatico,
      probar: !!probar,
      // (dentro de la app de iPhone, todo va en la propia app: siempre está guardada)
      guardada: esApp() || !!navigator.serviceWorker?.controller,
      t: probar ? 0 : performance.now() / 1000,
    });
    if (!toca) return;
    const conVoz = probar ? probar.voz === true : leerAjustes().aullido === true;
    let tope = 0, plazo = 0;
    const escena = Promise.race([
      import('./aullido-escena.js'),
      new Promise((r) => { plazo = setTimeout(() => r(null), Math.max(250, LLEGA_S * 1000 - performance.now())); }),
    ]).finally(() => clearTimeout(plazo));
    promesa = Promise.race([
      escena.then((m) => (m ? m.aullar(portada, conVoz) : null)),
      new Promise((r) => { tope = setTimeout(r, TOPE_MS); }),
    ]).catch(() => {}).then(() => clearTimeout(tope));
  } catch { promesa = null; }
}
