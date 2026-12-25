// (25/12/2026) Dónde está el móvil, una sola vez y solo cuando la persona toca un botón que lo pide → { lat, lon }. En la app de iPhone lo
// da el propio iPhone (Ubicacion, en FbeAppPlugin.swift): dentro de la app, el navegador no puede pedir el permiso. En Android y en la
// web, el navegador. Si no se puede, un error con «motivo»: 'permiso', 'app' (una app de iPhone de antes de la 1.0.13), 'no-hay' o 'sin-sitio'.
import { esApp, esAppAndroid, pluginNativo } from './nativo.js';

const mal = (motivo) => Object.assign(new Error(motivo), { motivo });
export async function pedirUbicacion() {
  const P = pluginNativo('FbeApp');
  if (P?.ubicacion) {
    try {
      const r = await P.ubicacion();
      if (Number.isFinite(r?.lat) && Number.isFinite(r?.lon)) return { lat: r.lat, lon: r.lon };
    } catch (e) { throw mal(e?.code === 'permiso' ? 'permiso' : 'sin-sitio'); }
    throw mal('sin-sitio');
  }
  if (esApp() && !esAppAndroid()) throw mal('app');
  if (typeof navigator === 'undefined' || !navigator.geolocation) throw mal('no-hay');
  return new Promise((ok, no) => navigator.geolocation.getCurrentPosition(
    (p) => ok({ lat: p.coords.latitude, lon: p.coords.longitude }),
    (e) => no(mal(e?.code === 1 ? 'permiso' : 'sin-sitio')),
    { enableHighAccuracy: false, maximumAge: 30 * 60 * 1000, timeout: 12000 },
  ));
}
