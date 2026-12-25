// La app de iPhone (Capacitor, carpeta nativa/): saber si la web va dentro de ella y llegar a sus piezas nativas. Sin
// @capacitor/core: la carcasa pone window.Capacitor con sus plugins (Capacitor.Plugins). En el navegador nada de esto
// existe: todo devuelve false o null y la web sigue como siempre.
import { useEffect } from 'preact/hooks';

export const esApp = () => { try { return !!globalThis.Capacitor?.isNativePlatform?.(); } catch { return false; } };
// (Android, rama app-android) La app de Android es la misma carcasa: 'ios' o 'android' dentro de la app, null en la web
export const plataformaApp = () => { try { return esApp() ? globalThis.Capacitor?.getPlatform?.() || null : null; } catch { return null; } };
export const esAppAndroid = () => plataformaApp() === 'android';
// Lo que en Android aún no hay: los plugins propios del iPhone (FbeApp, FbeWidgets). Sin ellos, la web hace lo mismo que
// cuando faltan en una compilación vieja del iPhone: no los enseña. (Health, el plugin de Salud, en Android lee Health
// Connect; FbeSalud, el propio, apunta entrenos y atención plena en Health Connect: nativa/android/.../FbeSaludPlugin.kt.)
// (25/12/2026) CapacitorUpdater ya no está aquí: la app de Android también se pone al día sola (app-arranque.js). La web
// publicada es la misma para las dos desde la v0.332.0, y Google lo permite para lo que corre en el navegador de la app.
// (Los avisos del servidor, PushNotifications, no van en esta lista: el plugin solo entra en la compilación de Android
// cuando hay Firebase (google-services.json, .github/workflows/android.yml); sin él no está, y la app sigue sin ellos.)
const AUN_NO_EN_ANDROID = new Set(['FbeApp', 'FbeWidgets']);
export const pluginNativo = (nombre) => {
  try {
    if (!esApp() || (AUN_NO_EN_ANDROID.has(nombre) && esAppAndroid())) return null;
    return globalThis.Capacitor?.Plugins?.[nombre] || null;
  } catch { return null; }
};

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
// (18/12/2026) Solo vale lo último de cada pieza: si el «nada» del primer pintado y lo de después esperan a la vez a que se
// cargue widgets-app.js, pueden llegar al revés, y el «nada» pisaba lo bueno (al coach, «Por revisar» se quedaba vacío)
const ultimaPieza = new Map();
export function usePiezaWidget(nombre, entradas) {
  const k = esApp() ? JSON.stringify(entradas ?? null) : '';
  useEffect(() => {
    if (!k) return;
    ultimaPieza.set(nombre, k);
    import('./widgets-app.js').then((m) => { if (ultimaPieza.get(nombre) === k) m.ponerPieza(nombre, JSON.parse(k)); }).catch(() => {});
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
    // (13/12/2026) tocar un aviso lleva a su sitio siempre: se escucha en cuanto se entra (antes, solo si este iPhone tenía la
    // marca de los avisos de esta cuenta; si no, el aviso abría la app donde se había dejado)
    import('../datos/avisos-app.js').then((m) => { if (vivo) m.escucharAvisos(); }).catch(() => {});
    document.addEventListener('visibilitychange', recoger);
    return () => { vivo = false; document.removeEventListener('visibilitychange', recoger); };
  }, [uid, marcas]);
}
export function olvidarWidgetsApp() {
  if (esApp()) import('./widgets-app.js').then((m) => m.olvidarWidgets()).catch(() => {});
  // (153) al salir, fuera también la llave del móvil (la de escribir desde Siri o «Compartir») y su fecha
  if (esApp()) { try { localStorage.removeItem('fbe-llave-movil'); } catch { /* */ } Promise.resolve(pluginNativo('FbeApp')?.quitarLlave?.()).catch(() => {}); }
}
