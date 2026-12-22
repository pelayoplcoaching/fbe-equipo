// (fluidez, 20/12/2026; app de iPhone 1.0.9, con el plugin Keyboard) El teclado, como en las apps del iPhone:
//   · Al abrirse, el sistema encoge la vista de la web hasta el teclado (modo «native» del plugin): lo fijo de abajo (la caja
//     del chat, el botón de guardar de una hoja) queda justo encima de él sin medir nada con visualViewport, que en el
//     iPhone a veces se quedaba desfasado al cerrarlo (pulido.js, --vv-ajuste).
//   · <html data-teclado-sistema> desde que empieza a abrirse hasta que empieza a cerrarse: con él, el menú de abajo se
//     esconde en toda la app (antes quedaba debajo del teclado; con la vista encogida saldría encima) y la caja del chat va
//     pegada abajo (estilos.css). No usa data-teclado ni --teclado, que son de lo que tapa el teclado cuando la vista no se
//     encoge (el chat en el navegador) y del teclado de números de la app (Teclado.jsx, con su alto).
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
      r.setAttribute('data-teclado-sistema', '');
      avisar();
    });
    K.addListener('keyboardWillHide', () => {
      estado.abierto = false;
      estado.alto = 0;
      r.removeAttribute('data-teclado-sistema');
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

// (21/12/2026) Un buscador: tampoco lleva flechas ni «OK» (la lupa del teclado ya busca). Se pide antes de poner el cursor; al
// cerrarlo, vuelve a lo que había (con un chat debajo, sigue sin ella)
export function sinBarraTeclado() {
  const antes = barraVisible;
  barraTeclado(false);
  return () => barraTeclado(antes);
}

// (para las pruebas)
export function _reiniciarTecladoNativo() { instalado = false; estado.activo = false; estado.abierto = false; estado.alto = 0; barraVisible = true; }
