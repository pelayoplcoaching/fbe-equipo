// (Nativas, 14/12/2026: 7) «La sesión de hoy en la pantalla bloqueada»: el iPhone da un token (FbeWidgets.vivoToken, iOS
// 17.2) con el que el servidor puede poner la tarjeta en vivo de la app a la hora del recordatorio de la sesión de hoy,
// sin abrirla. Se guarda junto al token de avisos de este iPhone (migración 131: registrar_vivo_push); quitarlo lo borra.
// Se activa en Ajustes → «Tu iPhone y tu reloj» (de esta cuenta, en este móvil). Al abrir la app, si está puesto, el token
// se pone al día (Apple puede cambiarlo). Solo en la app; se pide aparte.
import { pluginNativo } from './nativo.js';

const CLAVE = 'fbe-vivo-hoy';
// el token de avisos de este iPhone (el que guardó datos/avisos-app.js al activar las notificaciones)
const iphone = () => {
  try { const m = JSON.parse(localStorage.getItem('fbe-push-v1') || 'null'); return typeof m?.endpoint === 'string' && m.endpoint.startsWith('apns:') ? m.endpoint.slice(5) : null; } catch { return null; }
};
export const hayVivoHoy = () => !!pluginNativo('FbeWidgets')?.vivoToken;
export const vivoHoyPuesto = (uid) => { try { return !!uid && localStorage.getItem(CLAVE) === String(uid); } catch { return false; } };

let oyendo = null;
function oirToken(api) {
  if (oyendo) return;
  oyendo = Promise.resolve(pluginNativo('FbeWidgets')?.addListener?.('vivoToken', (e) => {
    const ip = iphone();
    if (e?.token && ip) Promise.resolve(api.registrarVivo(ip, e.token)).catch(() => {});
  })).catch(() => { oyendo = null; });
}

// { ok } o { ok: false, motivo: 'version' | 'avisos' | 'base' }
export async function ponerVivoHoy(api, uid, si) {
  const ip = iphone();
  if (!si) {
    try { localStorage.removeItem(CLAVE); } catch { /* */ }
    if (ip) await Promise.resolve(api.registrarVivo(ip, null)).catch(() => {});
    return { ok: true };
  }
  const W = pluginNativo('FbeWidgets');
  if (!W?.vivoToken) return { ok: false, motivo: 'version' };
  if (!ip) return { ok: false, motivo: 'avisos' };
  oirToken(api);
  const r = await Promise.resolve(W.vivoToken()).catch(() => null);
  if (r?.token) {
    try { await api.registrarVivo(ip, r.token); } catch { return { ok: false, motivo: 'base' }; }
  }
  try { localStorage.setItem(CLAVE, String(uid)); } catch { /* */ }
  return { ok: true };
}

export function alAbrirVivo(api, uid) {
  if (!vivoHoyPuesto(uid)) return;
  oirToken(api);
  Promise.resolve(pluginNativo('FbeWidgets')?.vivoToken?.()).then((r) => {
    const ip = iphone();
    if (r?.token && ip) return api.registrarVivo(ip, r.token);
    return null;
  }).catch(() => {});
}
