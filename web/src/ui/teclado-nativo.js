// (fluidez, 20/12/2026; app de iPhone 1.0.9, con el plugin Keyboard) El teclado, como en las apps del iPhone:
//   · Al abrirse, el sistema encoge la vista de la web hasta el teclado (modo «native» del plugin): lo fijo de abajo (la caja
//     del chat, el botón de guardar de una hoja) queda justo encima de él sin medir nada con visualViewport, que en el
//     iPhone a veces se quedaba desfasado al cerrarlo (pulido.js, --vv-ajuste).
//   · <html data-teclado> desde que empieza a abrirse hasta que empieza a cerrarse (sin el menú de abajo, como hasta
//     ahora), con --teclado a 0: con la vista encogida, el teclado ya no tapa nada de la página.
//   · En el chat, sin la barra de flechas y «OK» que el iPhone pone encima del teclado en las webs (barraTeclado).
// Sin el plugin (en el navegador, en la app 1.0.8 o en Android) no hace nada: sigue lo de siempre (Chat.jsx y pulido.js
// miden con visualViewport). El modo se pone desde aquí, al arrancar, y no en la configuración de la app: así una web
// anterior dentro de la app nueva sigue como estaba.
import { pluginNativo, esAppAndroid } from './nativo.js';

const estado = { activo: false, abierto: false, alto: 0 };
let instalado = false;
let barraVisible = true;   // lo último que se ha pedido (se aplica al instalar, si se pidió antes)

export const tecladoNativo = () => estado;

const aplicarBarra = () => {
  const K = estado.activo ? pluginNativo('Keyboard') : null;
  if (!K?.setAccessoryBarVisible) return;
  try { Promise.resolve(K.setAccessoryBarVisible({ isVisible: barraVisible })).catch(() => {}); } catch { /* */ }
};

export function instalarTecladoNativo({ doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null } = {}) {
  if (instalado) return estado.activo;
  instalado = true;
  const K = pluginNativo('Keyboard');
  if (!K?.addListener || !doc || !win || esAppAndroid()) return false;
  try {
    const r = doc.documentElement;
    const avisar = () => { try { win.dispatchEvent(new win.CustomEvent('fbe-teclado', { detail: { abierto: estado.abierto, alto: estado.alto } })); } catch { /* */ } };
    K.addListener('keyboardWillShow', (i) => {
      estado.abierto = true;
      estado.alto = Math.max(0, Math.round(Number(i?.keyboardHeight) || 0));
      r.style.setProperty('--teclado', '0px');
      r.setAttribute('data-teclado', '');
      avisar();
    });
    K.addListener('keyboardWillHide', () => {
      estado.abierto = false;
      estado.alto = 0;
      r.style.setProperty('--teclado', '0px');
      r.removeAttribute('data-teclado');
      avisar();
    });
    if (K.setResizeMode) Promise.resolve(K.setResizeMode({ mode: 'native' })).catch(() => {});
    estado.activo = true;
    aplicarBarra();
  } catch { estado.activo = false; }
  return estado.activo;
}

// La barra de flechas y «OK» de encima del teclado: fuera en el chat (como en Mensajes o WhatsApp); en los formularios, sí
export function barraTeclado(visible) {
  barraVisible = !!visible;
  aplicarBarra();
}

// (para las pruebas)
export function _reiniciarTecladoNativo() { instalado = false; estado.activo = false; estado.abierto = false; estado.alto = 0; barraVisible = true; }
