// (app de iPhone) Los avisos en la app, con las piezas del propio iPhone (Capacitor: LocalNotifications). Se pide aparte
// (import()), solo en la app: en la web siguen datos/push.js y el aviso del descanso desde el servidor.
//   · El final del descanso: un aviso del propio móvil a la hora en que acaba (el mismo texto que manda el servidor en la
//     web: «¡Vamos! Descanso terminado» y «Ahora: …»). Llega con la pantalla bloqueada y sin conexión. Respeta el tipo
//     «Descanso» de Notificaciones si se ha quitado.
//   · Activar las notificaciones en este iPhone: el permiso de avisos del sistema (datos/push.js, en la app).
//     Pendiente (fase 2, con la clave de Apple): registrar el iPhone en APNs y apuntar su token en la base, para los
//     avisos que manda el servidor (mensajes del coach, recordatorios…).
import { pluginNativo, ponerPermisoAvisos, permisoAvisos } from '../ui/nativo.js';

const ID_DESCANSO = 4101;   // uno solo: el de un descanso nuevo sustituye al anterior
const CLAVE_LOCAL = 'fbe-push-v1';   // la misma marca que en la web ({ uid, endpoint }): de quién son los avisos de este móvil
const avisos = () => pluginNativo('LocalNotifications');

const leerMarca = () => { try { return JSON.parse(localStorage.getItem(CLAVE_LOCAL) || 'null'); } catch { return null; } };
const guardarMarca = (m) => { try { if (m) localStorage.setItem(CLAVE_LOCAL, JSON.stringify(m)); else localStorage.removeItem(CLAVE_LOCAL); } catch { /* */ } };

// El tipo «Descanso» de Notificaciones, guardado en la base (se lee una vez cada 10 minutos como mucho)
let prefs = null, prefsEn = 0, prefsDe = null;
async function descansoQuitado(api) {
  if (!prefs || prefsDe !== api || Date.now() - prefsEn > 600000) {
    prefs = await Promise.resolve(api?.preferenciasNotificaciones?.()).catch(() => null);
    prefsEn = Date.now(); prefsDe = api;
  }
  return !!prefs?.desactivados?.includes?.('descanso');
}

// El texto del aviso, el mismo que el del servidor (programar_descanso)
export function avisoDescanso(fin, despues = '') {
  const ahora = String(despues || '').trim().slice(0, 150);
  return { id: ID_DESCANSO, title: '¡Vamos! Descanso terminado', body: ahora ? `Ahora: ${ahora}` : '', schedule: { at: new Date(Number(new Date(fin)) + 1000), allowWhileIdle: true }, extra: { url: '#hoy' } };
}

// Lo mismo que api.programarDescanso en la web: 'ok', 'desactivado' o 'sin_canal' (sin permiso de avisos)
export async function programarDescanso(api, fin, despues = '') {
  const L = avisos();
  if (!L || permisoAvisos() !== 'granted') return 'sin_canal';
  const t = Number(new Date(fin));
  if (!Number.isFinite(t) || t < Date.now() - 10000 || t > Date.now() + 30 * 60000) return null;
  if (await descansoQuitado(api)) { await cancelarDescanso(); return 'desactivado'; }
  try { await L.schedule({ notifications: [avisoDescanso(t, despues)] }); return 'ok'; } catch { return null; }
}
export async function cancelarDescanso() {
  try { await avisos()?.cancel({ notifications: [{ id: ID_DESCANSO }] }); } catch { /* sin aviso que anular */ }
}

// ---------------------------------------------------------------- activar y desactivar en este iPhone (datos/push.js)
// Lo que pide la hoja de Notificaciones: 'activadas', 'bloqueado' o 'cancelado'
export async function activarApp(api) {
  const L = avisos();
  if (!L) return 'cancelado';
  const r = await L.requestPermissions().catch(() => null);
  ponerPermisoAvisos(r?.display);
  if (r?.display !== 'granted') return r?.display === 'denied' ? 'bloqueado' : 'cancelado';
  guardarMarca({ uid: api.uid(), endpoint: 'app' });
  return 'activadas';
}
export async function desactivarApp() {
  await cancelarDescanso();
  guardarMarca(null);
}
// Activadas en este iPhone, para esta cuenta: con el permiso del sistema y la marca de quien las activó
export async function suscripcionApp(uid = null) {
  const L = avisos();
  if (L) { const r = await L.checkPermissions().catch(() => null); if (r?.display) ponerPermisoAvisos(r.display); }
  const m = leerMarca();
  return permisoAvisos() === 'granted' && m?.endpoint === 'app' && (!uid || m.uid === uid) ? { endpoint: 'app' } : null;
}
