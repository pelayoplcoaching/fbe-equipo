// La app de iPhone (Capacitor, carpeta nativa/): saber si la web va dentro de ella y llegar a sus piezas nativas. Sin
// @capacitor/core: la carcasa pone window.Capacitor con sus plugins (Capacitor.Plugins). En el navegador nada de esto
// existe: todo devuelve false o null y la web sigue como siempre.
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
