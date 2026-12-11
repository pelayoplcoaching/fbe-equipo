// La app de iPhone (Capacitor, carpeta nativa/): saber si la web va dentro de ella y llegar a sus piezas nativas. Sin
// @capacitor/core: la carcasa pone window.Capacitor con sus plugins (Capacitor.Plugins). En el navegador nada de esto
// existe: todo devuelve false o null y la web sigue como siempre.
import { useEffect } from 'preact/hooks';

export const esApp = () => { try { return !!globalThis.Capacitor?.isNativePlatform?.(); } catch { return false; } };
export const pluginNativo = (nombre) => { try { return esApp() ? globalThis.Capacitor?.Plugins?.[nombre] || null : null; } catch { return null; } };

// En la app, la web se porta como instalada: las comprobaciones de «instalada» miran el modo standalone o
// navigator.standalone, y dentro de la carcasa no hay ninguno de los dos. Así no salen los avisos de «Añadir a la pantalla
// de inicio» ni los pasos que son de la web en el navegador.
export function comoInstalada() {
  if (!esApp()) return false;
  try {
    if (navigator.standalone !== true) Object.defineProperty(Object.getPrototypeOf(navigator), 'standalone', { get: () => true, configurable: true });
    return navigator.standalone === true;
  } catch { return false; }
}
comoInstalada();

// (app) El permiso de avisos del iPhone (granted, denied o prompt), leído al abrir y al pedirlo (null: aún no se sabe).
// Lo usan las notificaciones (datos/push.js) y el aviso del final del descanso, que en la app es un aviso del propio
// móvil (datos/avisos-app.js): llega aunque la pantalla esté bloqueada y sin pasar por el servidor.
let permisoAvisosApp = null;
export const permisoAvisos = () => permisoAvisosApp;
export const ponerPermisoAvisos = (p) => { permisoAvisosApp = p || null; };
try { pluginNativo('LocalNotifications')?.checkPermissions?.().then((r) => { permisoAvisosApp ??= r?.display || null; }).catch(() => {}); } catch { /* */ }
// (app) Descargar y compartir con la hoja del iPhone, y la barra de arriba con el color de la web (ui/app-arranque.js,
// pedido aparte solo en la app)
if (esApp()) import('./app-arranque.js').then((m) => m.arrancar()).catch(() => {});
// ¿Se puede avisar al móvil del final del descanso? En la web, con el permiso de notificaciones; en la app, con el del iPhone
export const avisaAlMovil = () => (esApp() ? permisoAvisosApp === 'granted' : typeof Notification !== 'undefined' && Notification.permission === 'granted');

// (Widgets, 11/12/2026) Deja lo de esta pantalla para los widgets de la app de iPhone (ui/widgets-app.js, pedido aparte y
// solo en la app; en el navegador no hace nada). entradas: lo que ya tiene calculado la pantalla (null: nada que enseñar).
// Se manda solo cuando cambia. Va antes de cualquier «return» del componente (es un hook).
export function usePiezaWidget(nombre, entradas) {
  const k = esApp() ? JSON.stringify(entradas ?? null) : '';
  useEffect(() => {
    if (!k) return;
    import('./widgets-app.js').then((m) => m.ponerPieza(nombre, JSON.parse(k))).catch(() => {});
  }, [nombre, k]);
}

// (Widgets) Quién usa los widgets (al entrar en la app de atleta o en el panel del coach): sus datos, y no los de otro.
// Para atletas, además, apunta lo marcado desde los widgets al abrir la app y al volver a ella; y escucha lo que se toca
// en el descanso de la pantalla bloqueada.
// marcas: apuntar lo marcado desde los widgets (no en el modo atleta del coach, que no tiene suplementos ni protocolos)
export function useWidgetsDe({ uid, api = null, backend = null, marcas = false } = {}) {
  useEffect(() => {
    if (!esApp() || !uid) return undefined;
    let vivo = true;
    const mod = import('./widgets-app.js');
    const recoger = () => { if (marcas && api && document.visibilityState === 'visible') mod.then((m) => vivo && m.aplicarMarcas({ api, backend })).catch(() => {}); };
    mod.then((m) => { if (!vivo) return; m.widgetsDe(uid); m.oirDescanso(); m.oirEnlaces(); recoger(); }).catch(() => {});
    document.addEventListener('visibilitychange', recoger);
    // (mejoras nativas) «Hecho» o «Me lo he comido» en un aviso, con la app abierta
    window.addEventListener('fbe-marcas-widgets', recoger);
    return () => { vivo = false; document.removeEventListener('visibilitychange', recoger); window.removeEventListener('fbe-marcas-widgets', recoger); };
  }, [uid, marcas]);
}
export function olvidarWidgetsApp() {
  if (esApp()) import('./widgets-app.js').then((m) => m.olvidarWidgets()).catch(() => {});
}

// (mejoras nativas, 11/12/2026) Mientras sube algo, si se bloquea el móvil, que iOS deje un rato más a la app para terminar
// (FbeApp.fondoEmpezar). Devuelve la función que lo suelta. En el navegador, o sin el plugin, no hace nada.
export function tareaEnFondo() {
  const P = pluginNativo('FbeApp');
  if (!P?.fondoEmpezar) return () => {};
  const id = Promise.resolve(P.fondoEmpezar()).then((r) => (r?.id ?? null)).catch(() => null);
  return () => { id.then((x) => { if (x != null) Promise.resolve(P.fondoTerminar({ id: x })).catch(() => {}); }).catch(() => {}); };
}
