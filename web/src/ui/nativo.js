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
