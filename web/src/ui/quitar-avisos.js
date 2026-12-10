// (avisos 57) Los avisos que ya no hacen falta: al abrir la pantalla a la que llevan (Mensajes, la semana, el check-in,
// el equipo…), se quitan de la pantalla bloqueada. En la app de iPhone, los que tiene el iPhone (el aviso guarda su
// destino en «url»); en la web, los del navegador (se lo pide al service worker, que compara el mismo destino). Lo pide
// App.jsx al cambiar de pantalla, en su trozo. No falla nunca.
import { esApp, pluginNativo } from './nativo.js';
export { destinoQueLimpia } from '../logica/avisos-grupos.js';

export async function quitarAvisos(destino) {
  if (!destino) return 0;
  try {
    if (esApp()) {
      const P = pluginNativo('PushNotifications');
      const r = await P?.getDeliveredNotifications?.();
      const fuera = (r?.notifications || []).filter((n) => (n?.data?.url || n?.url) === destino);
      if (fuera.length) await P.removeDeliveredNotifications({ notifications: fuera });
      return fuera.length;
    }
    const reg = await navigator.serviceWorker?.getRegistration?.();
    reg?.active?.postMessage({ tipo: 'quitar-avisos', url: destino });
  } catch { /* sin avisos que quitar */ }
  return 0;
}
