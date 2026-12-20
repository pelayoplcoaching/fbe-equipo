// Vibración al tocar (v0.49): un toque corto al marcar una serie, al batir un récord y al enviar el check-in. Con su
// propio interruptor en los ajustes del móvil (de serie, encendido) y solo donde el navegador sabe vibrar (en iPhone,
// Safari no deja; ver más abajo lo que se intenta). No depende de «reducir movimiento»: es otra cosa.
// Pulido 6: también al cambiar un interruptor, marcar una casilla, sumar o restar con «+» y «−», elegir en un grupo de
// opciones y cuando algo falla (se reparte desde pulido.js, sin tocar cada pantalla).
import { leerAjustes } from './ajustes.js';
import { sonarFBE } from './sonido.js';
import { esApp } from './nativo.js';

// toque (v0.55): el más suave, al deslizar una burbuja hasta responder y al mantener pulsado un mensaje
// error (pulido 6): dos golpes secos, cuando algo no se ha podido hacer
export const PATRONES = { toque: 8, serie: 14, record: [18, 50, 18, 50, 70], checkin: [16, 70, 32], anillo: [22, 60, 22, 60, 48], error: [28, 60, 28] };
// (diseño, tanda 20) El vocabulario de cuatro palabras, por encima de los patrones: cada cosa que responde al dedo usa
// una y solo una, para que la mano aprenda qué significa cada toque.
//   elegir   un toque mínimo (cambiar de pestaña o de opción, desplegar)
//   hecho    un poco más, al marcar algo como hecho
//   aviso    dos golpes secos, cuando algo no se ha podido hacer
//   celebrar la secuencia larga, al batir un récord o cerrar la semana
Object.assign(PATRONES, { elegir: PATRONES.toque, hecho: PATRONES.serie, aviso: PATRONES.error, celebrar: PATRONES.record });
// (tanda 22) y «no»: dos roces muy cortos, al tocar algo que aún no se puede usar
PATRONES.no = [6, 50, 6];
// (belleza 514) y el cierre de un ejercicio: su última serie da dos toques (uno y, enseguida, otro algo más largo).
// En el iPhone, donde solo hay un toque, se queda en uno.
PATRONES.cierre = [14, 70, 24];
// (La travesía, remate) un patrón para cada cosa del juego: corto y suave lo de siempre; marcado lo que importa
Object.assign(PATRONES, { 'tv-salto': 6, 'tv-doble': [6, 30, 6], 'tv-roce': [10, 40, 24], 'tv-estrella': 4, 'tv-combo': [12, 40, 12, 40, 30], 'tv-tropiezo': 38, 'tv-prepara': [30, 90, 30, 90, 70], 'tv-meta': [20, 50, 20, 50, 20, 50, 90] });
// (mensajes con la app oficial, B57-B59 y B66) el chat, con un toque para cada cosa: enviar (seco), llegar (dos suaves),
// reaccionar (con rebote), borrar (grave), el tic de los últimos diez segundos de una nota de voz y el final de escucharla.
// En la app de iPhone, con el motor de vibración (hapticos-nativo.js, RICOS)
Object.assign(PATRONES, { 'chat-enviar': 10, 'chat-llega': [6, 70, 8], 'chat-reaccion': [8, 40, 14], 'chat-borrar': 24, 'chat-tic': 5, 'chat-fin-nota': 6 });
// (belleza 610 ◆, v0.301) «Intensidad del tacto»: suave, normal o marcado (un ajuste; de serie, normal). Escala lo que dura
// cada golpe, no las pausas entre golpes: suave, un 60 %; marcado, un 160 % (como mucho, 400 ms por golpe; como poco, 4).
// En el iPhone no hay intensidades: su único toque es el del sistema.
export const INTENSIDADES_TACTO = ['suave', 'normal', 'marcado'];
const FACTOR_TACTO = { suave: 0.6, normal: 1, marcado: 1.6 };
export function conIntensidad(patron, intensidad = 'normal') {
  const f = FACTOR_TACTO[intensidad] ?? 1;
  if (f === 1) return patron;
  const golpe = (ms) => Math.max(4, Math.min(400, Math.round((Number(ms) || 0) * f)));
  return Array.isArray(patron) ? patron.map((ms, i) => (i % 2 === 0 ? golpe(ms) : ms)) : golpe(patron);
}
// (app de iPhone) dentro de la app vibra de verdad, con el plugin nativo (ui/hapticos-nativo.js, que va aparte)
export const puedeVibrar = () => esApp() || (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function');

// (pulido 6) En iPhone, Safari no deja vibrar a las webs (no hay navigator.vibrate). Desde iOS 17.4 hay un resquicio
// no oficial: un interruptor del sistema (<input type="checkbox" switch>) da un toque háptico al cambiar, también si
// lo cambia su etiqueta por código dentro de un toque de la persona. Se usa uno suelto, que no se ve ni se lee, solo
// para eso: un único toque (no hay patrones) y solo donde el navegador conoce ese interruptor. Si Apple lo cierra,
// no pasa nada: no vibra y ya está.
const esIphone = () => {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/.test(navigator.userAgent || '') || (/Macintosh/.test(navigator.userAgent || '') && (navigator.maxTouchPoints || 0) > 1);
};
let conInterruptor = null;
export const puedeTocarIphone = () => {
  if (conInterruptor == null) {
    try { conInterruptor = esIphone() && typeof document !== 'undefined' && 'switch' in document.createElement('input'); } catch { conInterruptor = false; }
  }
  return conInterruptor;
};
// ¿Puede dar un toque al tocar? (con vibración de verdad o con el resquicio del iPhone)
export const puedeTocar = () => puedeVibrar() || puedeTocarIphone();

function toqueIphone() {
  try {
    const etiqueta = document.createElement('label');
    etiqueta.setAttribute('aria-hidden', 'true');
    etiqueta.style.display = 'none';
    const interruptor = document.createElement('input');
    interruptor.type = 'checkbox';
    interruptor.setAttribute('switch', '');
    etiqueta.appendChild(interruptor);
    // (su clic no sale de aquí: nada de la app tiene que enterarse)
    etiqueta.addEventListener('click', (e) => e.stopPropagation());
    document.head.appendChild(etiqueta);
    etiqueta.click();
    etiqueta.remove();
    return true;
  } catch { return false; }
}

// (belleza 318) Lo que suena y vibra con algo que se ve, en el mismo fotograma en que empieza a moverse: después de pintar
// lo que cambia (lo que cambia se pinta antes de ese fotograma), no antes. Con la app oculta (o si no llega el fotograma),
// al momento. La vibración de verdad (Android) espera con el sonido; el truco del iPhone necesita el toque en curso y va al
// tocar, como un botón de verdad.
// fotogramas: 2 para lo que pesa en pintarse (la escena del final): suena con el primer fotograma ya en pantalla
export function alPintar(fn, fotogramas = 1) {
  const ya = () => { try { fn(); } catch { /* */ } };
  if (typeof requestAnimationFrame !== 'function' || typeof document === 'undefined' || document.visibilityState === 'hidden') { ya(); return; }
  let hecho = false;
  const una = () => { if (!hecho) { hecho = true; ya(); } };
  requestAnimationFrame(fotogramas > 1 ? () => requestAnimationFrame(una) : una);
  setTimeout(una, 100 + 60 * fotogramas);
}
export function vibrarAlPintar(que, opts) { if (puedeVibrar()) alPintar(() => vibrar(que, opts)); else vibrar(que, opts); }

// (sonido, tanda 1) y, con «Sonidos de la interfaz» puesto, un toque casi imperceptible al marcar algo como hecho (un
// hábito, el check-in, una tarea, el peso): opts.sonido = false para no sonar (el juego tiene sus sonidos)
export function vibrar(que, { sonido = true } = {}) {
  if (sonido && (que === 'hecho' || que === 'checkin')) sonarFBE('ui');
  // (sonido 2, tanda 4) y cuando algo no se puede («aviso» o «no»), su sonido suave (con los sonidos de la interfaz)
  else if (sonido && (que === 'aviso' || que === 'no' || que === 'error')) sonarFBE('no');
  const aj = leerAjustes();
  if (aj.hapticos === false) return false;
  // (App Store, 15/12/2026) en la app, con su nombre: los del juego suenan con el motor de vibración del iPhone
  if (esApp()) { const p = PATRONES[que] ?? que; import('./hapticos-nativo.js').then((m) => m.vibrarNativo(p, aj.tacto, undefined, typeof que === 'string' ? que : null)).catch(() => {}); return true; }
  // (los que solo existen con ese motor, como el de caer, fuera de la app no vibran)
  if (typeof que === 'string' && PATRONES[que] == null) return false;
  if (puedeVibrar()) { try { return navigator.vibrate(conIntensidad(PATRONES[que] ?? que, aj.tacto)); } catch { return false; } }
  if (puedeTocarIphone()) return toqueIphone();
  return false;
}
