// (app de iPhone) Los avisos en la app, con las piezas del propio iPhone (Capacitor: LocalNotifications). Se pide aparte
// (import()), solo en la app: en la web siguen datos/push.js y el aviso del descanso desde el servidor.
//   · El final del descanso: un aviso del propio móvil a la hora en que acaba (el mismo texto que manda el servidor en la
//     web: «¡Vamos! Descanso terminado» y «Ahora: …»). Llega con la pantalla bloqueada y sin conexión. Respeta el tipo
//     «Descanso» de Notificaciones si se ha quitado.
//   · Activar las notificaciones en este iPhone (datos/push.js, en la app): el permiso de avisos del sistema y, para los
//     que manda el servidor (mensajes, recordatorios…), el iPhone se apunta en APNs y la base guarda su token (migración
//     112: registrar_iphone_push; la función enviar-notificaciones los manda a Apple). Al abrir la app se pone al día (Apple
//     puede cambiar el token). Sin la 112 o sin APNs, siguen los avisos del propio móvil.
//   · Al tocar un aviso del servidor, la app abre su pantalla (la misma regla que en la web, main.jsx); si llega con la app
//     delante, la app se pone al día («fbe-notificacion»).
// (Android, rama app-android) En Android, lo mismo con FCM, el servicio de Google: el token va con «fcm:» (migración 131:
// registrar_android_push) y, antes de pedirlo, la app crea los canales de avisos (los grupos de la hoja de Notificaciones),
// que cada uno puede silenciar en los Ajustes del móvil.
import { pluginNativo, ponerPermisoAvisos, permisoAvisos, esAppAndroid } from '../ui/nativo.js';
import { GRUPOS_ATLETA, GRUPOS_COACH } from '../logica/avisos-grupos.js';

const ID_DESCANSO = 4101;   // uno solo: el de un descanso nuevo sustituye al anterior
const CLAVE_LOCAL = 'fbe-push-v1';   // la misma marca que en la web ({ uid, endpoint }): de quién son los avisos de este móvil
const avisos = () => pluginNativo('LocalNotifications');
const remotos = () => pluginNativo('PushNotifications');
// El prefijo de los avisos del servidor en este móvil: «apns:» en el iPhone y «fcm:» en Android
const prefijo = () => (esAppAndroid() ? 'fcm:' : 'apns:');
const tokenDe = (m) => (typeof m?.endpoint === 'string' && m.endpoint.startsWith(prefijo()) ? m.endpoint.slice(prefijo().length) : null);
// Lo que vale como token: el de Apple, en hexadecimal; el de Google, letras, cifras, «_», «-» y «:»
export const tokenValido = (v, android = esAppAndroid()) => (typeof v !== 'string' ? null
  : android ? (/^[A-Za-z0-9_:-]{32,1000}$/.test(v) ? v : null)
  : (/^[0-9a-fA-F]{64,200}$/.test(v) ? v.toLowerCase() : null));
const registrar = (api, token, anterior, alAbrir = false) => (esAppAndroid() ? api.registrarAndroid(token, anterior, alAbrir) : api.registrarIphone(token, anterior, alAbrir));

// (Android) Los canales de avisos, uno por grupo (los nombres, los de la hoja de Notificaciones) y uno para lo suelto. Crear
// uno que ya existe solo le cambia el nombre; lo que cada uno haya silenciado en Ajustes se respeta.
export const CANALES_ANDROID = [...new Map([...GRUPOS_ATLETA, ...GRUPOS_COACH].map(([id, nombre]) => [id, nombre])).entries()]
  .map(([id, nombre]) => ({ id, name: nombre, importance: 4, visibility: 0, sound: 'default', vibration: true }))
  .concat([{ id: 'fbe', name: 'Otros', importance: 3, visibility: 0, vibration: true }]);
async function crearCanales() {
  const P = remotos();
  if (!esAppAndroid() || !P?.createChannel) return;
  for (const c of CANALES_ANDROID) { try { await P.createChannel(c); } catch { /* */ } }
}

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

// (mejoras nativas, 11/12/2026) El final del descanso como una alarma (iOS 26, AlarmKit: nativa/ios/App/App/Alarma.swift):
// suena aunque el iPhone esté en silencio. Lo enciende cada uno en este iPhone (Notificaciones); con ella, no sale además el
// aviso de siempre. Sin permiso de alarmas, o en un iPhone de antes, sigue el aviso.
const CLAVE_ALARMA = 'fbe-descanso-alarma';
export const alarmaEncendida = () => { try { return localStorage.getItem(CLAVE_ALARMA) === '1'; } catch { return false; } };
export function ponerAlarma(si) { try { if (si) localStorage.setItem(CLAVE_ALARMA, '1'); else localStorage.removeItem(CLAVE_ALARMA); } catch { /* */ } }
const alarmas = () => pluginNativo('FbeApp');
// 'no' (no se puede en este iPhone), 'pendiente', 'si' o 'denegado'
export async function estadoAlarma() { try { return (await alarmas()?.alarmaEstado?.())?.estado || 'no'; } catch { return 'no'; } }
export async function pedirAlarma() { try { return (await alarmas()?.alarmaPedir?.())?.estado || 'no'; } catch { return 'no'; } }

// Lo mismo que api.programarDescanso en la web: 'ok', 'desactivado' o 'sin_canal' (sin permiso de avisos)
export async function programarDescanso(api, fin, despues = '') {
  const L = avisos();
  const t = Number(new Date(fin));
  if (!Number.isFinite(t) || t < Date.now() - 10000 || t > Date.now() + 30 * 60000) return null;
  if (alarmaEncendida() && alarmas()?.alarmaProgramar) {
    if (await descansoQuitado(api)) { await cancelarDescanso(); return 'desactivado'; }
    const r = await Promise.resolve(alarmas().alarmaProgramar({ fin: t + 1000, titulo: '¡Vamos! Descanso terminado' })).catch(() => null);
    if (r?.ok) { try { await L?.cancel({ notifications: [{ id: ID_DESCANSO }] }); } catch { /* */ } return 'ok'; }
  }
  if (!L || permisoAvisos() !== 'granted') return 'sin_canal';
  if (await descansoQuitado(api)) { await cancelarDescanso(); return 'desactivado'; }
  try { await L.schedule({ notifications: [avisoDescanso(t, despues)] }); return 'ok'; } catch { return null; }
}
export async function cancelarDescanso() {
  try { await avisos()?.cancel({ notifications: [{ id: ID_DESCANSO }] }); } catch { /* sin aviso que anular */ }
  try { await alarmas()?.alarmaCancelar?.(); } catch { /* */ }
}

// ---------------------------------------------------------------- los del servidor (APNs)
// El token del iPhone (lo da Apple al apuntarse; null si no llega en 10 s: sin conexión, o una app sin el permiso de avisos
// remotos, como la del simulador)
export function tokenApns(espera = 10000) {
  const P = remotos();
  if (!P) return Promise.resolve(null);
  return new Promise((listo) => {
    let hecho = false;
    const oidos = [];
    const fin = (v) => {
      if (hecho) return;
      hecho = true;
      for (const o of oidos) Promise.resolve(o).then((h) => h?.remove?.()).catch(() => {});
      listo(tokenValido(v));
    };
    try {
      crearCanales().catch(() => {});
      oidos.push(P.addListener('registration', (t) => fin(t?.value)));
      oidos.push(P.addListener('registrationError', () => fin(null)));
      Promise.resolve(P.register()).catch(() => fin(null));
    } catch { fin(null); }
    setTimeout(() => fin(null), espera);
  });
}

// Tocar un aviso abre su pantalla; si llega con la app delante, que se ponga al día. Una sola vez por visita.
const PANTALLA = (h) => /^#[a-z]+(\/[0-9a-f-]{36})?$/.test(h) || /^#hoy\/[a-z_]{2,20}$/.test(h) || /^#videos\/[0-9a-f-]{36}(@[0-9]{1,4}(\.[0-9])?)?$/.test(h);
// (13/12/2026) Cada aviso, a su sitio exacto y no solo a su pantalla, con lo que trae el propio aviso (su tipo y su
// título), sin cambiar nada en el servidor: los suplementos y los protocolos, a su tarjeta de Hoy; «Te toca: …» (la comida
// de su hora), a esa comida en Comidas; la sesión de hoy, a la sesión; tus hábitos, a su fila de «Tu día»; y al coach, la
// sesión hecha y el check-in recibido, a la bandeja con su filtro. Lo demás, a la pantalla que diga el aviso.
export function destinoDeAviso(url, tipo = '', titulo = '') {
  const h = String(url || '#hoy');
  const aHoy = h === '#hoy';
  if (tipo === 'suplementos' && aHoy) return { h, sel: '[data-widget~="suplementos"]' };
  if (tipo === 'protocolos' && aHoy) return { h, sel: '[data-widget~="protocolos"]' };
  if (tipo === 'habitos' && aHoy) return { h, sel: '.tu-dia li[data-id="habitos"]' };
  if (tipo === 'nutricion' && /^Te toca: /.test(String(titulo || ''))) return { h: '#comidas', sel: 'li[data-widget^="toma-"]:has(.kd-ahora)' };
  if (tipo === 'sesion_hoy' && aHoy) return { h: '#sesion', sel: null };
  if (tipo === 'sesion_hecha' && h === '#revisar') return { h: '#revisar/sesiones', sel: null };
  if (tipo === 'checkin_recibido' && h === '#revisar') return { h: '#revisar/checkins', sel: null };
  return { h, sel: null };
}
let escuchando = false;
export function escucharAvisos() {
  const P = remotos();
  if (escuchando || !P) return;
  escuchando = true;
  try {
    P.addListener('pushNotificationActionPerformed', (a) => {
      const datos = a?.notification?.data || {};
      const h = String(datos.url || '');
      // (mejoras nativas, 11/12/2026) los botones del aviso (nativa/ios/App/App/AvisosRouter.swift): «Hecho» y «Me lo he
      // comido» ya los ha apuntado el iPhone (como los widgets): aquí solo se pasan a la base; «Responder» lo manda el
      // chat al abrirse (ui/respuesta-aviso.js); «Empezar», a la sesión que toca
      // (Android, 17/12/2026) en Android los botones abren la app (nativa/android/.../FbeAvisosService.kt): llegan como un
      // toque con el botón en «fbe_accion» y lo escrito en «fbe_texto»; el título, en «titulo» (el aviso no lo trae)
      const accion = a?.actionId === 'tap' && datos.fbe_accion ? String(datos.fbe_accion) : a?.actionId;
      const titulo = a?.notification?.title || datos.titulo || '';
      if ((accion === 'fbe-hecho' || accion === 'fbe-comido') && esAppAndroid()) {
        // (lo apunta la app en cuanto la pantalla ha dejado lo suyo; mientras, a su sitio, donde se ve marcado)
        const d = destinoDeAviso(h, datos.tipo, titulo);
        if (PANTALLA(d.h)) { if (d.h !== location.hash) location.hash = d.h; if (d.sel) import('../ui/widgets-app.js').then((m) => m.irASelector(d.sel)).catch(() => {}); }
        import('../ui/widgets-app.js').then((m) => m.marcarDesdeAviso({ tipo: datos.tipo, titulo })).catch(() => {});
        return;
      }
      if (accion === 'fbe-hecho' || accion === 'fbe-comido') { if (document.visibilityState === 'visible') import('../ui/widgets-app.js').then((m) => m.aplicarMarcasOtraVez()).catch(() => {}); return; }
      if (accion === 'fbe-responder') import('../ui/respuesta-aviso.js').then((m) => m.ponerRespuesta(a?.inputValue ?? datos.fbe_texto, h)).catch(() => {});
      // (mensajes con la app oficial, F32) si el aviso dice qué mensaje es («m»), el chat va a ese mensaje
      if (/^[0-9a-f-]{36}$/.test(String(datos.m || '')) && /^#mensajes/.test(h)) { try { sessionStorage.setItem('fbe-ir-mensaje', String(datos.m)); } catch { /* */ } }
      // (#empezar: a Hoy y a la sesión que toca, ui/atleta/AtletaApp.jsx)
      if (accion === 'fbe-empezar') { location.hash = '#empezar'; return; }
      // (13/12/2026) a su sitio exacto (destinoDeAviso); si ya se estaba en esa pantalla, se le avisa igual (hashchange), y la
      // tarjeta o la fila, a la vista en cuanto esté pintada (la app puede estar arrancando)
      const d = destinoDeAviso(h, datos.tipo, titulo);
      if (PANTALLA(d.h) || /^#revisar\/[a-z]+$/.test(d.h)) {
        if (d.h !== location.hash || d.h === '#sesion') location.hash = d.h;
        else window.dispatchEvent(new HashChangeEvent('hashchange'));
        if (d.sel) import('../ui/widgets-app.js').then((m) => m.irASelector(d.sel)).catch(() => {});
      } else window.dispatchEvent(new Event('fbe-notificacion'));
    });
    P.addListener('pushNotificationReceived', () => window.dispatchEvent(new Event('fbe-notificacion')));
    // (mensajes con la app oficial, F31) el aviso de «Recuérdamelo» (uno del propio móvil): a su chat y a su mensaje
    try {
      avisos()?.addListener?.('localNotificationActionPerformed', (a) => {
        const x = a?.notification?.extra || {};
        if (x.recordar && /^#mensajes/.test(String(x.url || ''))) import('../ui/recordar-chat.js').then((m) => m.irAlMensaje(String(x.url), x.m)).catch(() => {});
        // (153, iPhone) una respuesta desde el aviso que no salió (sin cobertura): al tocar su aviso, la manda el chat al abrirse
        else if (x.borrador && /^#mensajes(\/[0-9a-f-]{36})?$/.test(String(x.url || ''))) {
          import('../ui/respuesta-aviso.js').then((m) => {
            if (!m.ponerRespuesta(String(x.borrador), String(x.url))) return;
            if (location.hash !== String(x.url)) location.hash = String(x.url);
          }).catch(() => {});
        }
      });
    } catch { /* sin avisos del móvil */ }
  } catch { escuchando = false; }
}

// ---------------------------------------------------------------- activar y desactivar en este iPhone (datos/push.js)
// Lo que pide la hoja de Notificaciones: 'activadas', 'bloqueado' o 'cancelado'
export async function activarApp(api) {
  const L = avisos();
  if (!L) return 'cancelado';
  const r = await L.requestPermissions().catch(() => null);
  ponerPermisoAvisos(r?.display);
  if (r?.display !== 'granted') return r?.display === 'denied' ? 'bloqueado' : 'cancelado';
  escucharAvisos();
  // (sin la 112, o si Apple no da el token, quedan los avisos del propio móvil: el final del descanso)
  let endpoint = 'app';
  const token = await tokenApns();
  if (token) { try { await registrar(api, token, tokenDe(leerMarca())); endpoint = `${prefijo()}${token}`; } catch { /* sin la 112 (o la 135 en Android) */ } }
  guardarMarca({ uid: api.uid(), endpoint });
  return 'activadas';
}

// Al abrir la app con la sesión dentro: si este iPhone tiene los avisos de esta cuenta, la base se queda con su token al día
export async function sincronizarApp(api) {
  const m = leerMarca();
  if (!m || m.uid !== api.uid()) return false;
  const r = await avisos()?.checkPermissions?.().catch(() => null);
  if (r?.display) ponerPermisoAvisos(r.display);
  if (permisoAvisos() !== 'granted') return false;
  escucharAvisos();
  const token = await tokenApns();
  if (!token) return false;
  try { await registrar(api, token, tokenDe(m), true); } catch { return false; }
  guardarMarca({ uid: m.uid, endpoint: `${prefijo()}${token}` });
  return true;
}

// Quitarlos de este iPhone (con api: también de la base; sin sesión, solo aquí)
export async function desactivarApp(api = null) {
  await cancelarDescanso();
  const m = leerMarca();
  if (api && tokenDe(m)) await Promise.resolve(api.borrarSuscripcion(m.endpoint)).catch(() => {});
  try { await remotos()?.unregister?.(); } catch { /* */ }
  guardarMarca(null);
}
// Activadas en este iPhone, para esta cuenta: con el permiso del sistema y la marca de quien las activó
export async function suscripcionApp(uid = null) {
  const L = avisos();
  if (L) { const r = await L.checkPermissions().catch(() => null); if (r?.display) ponerPermisoAvisos(r.display); }
  const m = leerMarca();
  return permisoAvisos() === 'granted' && (m?.endpoint === 'app' || tokenDe(m)) && (!uid || m.uid === uid) ? { endpoint: m.endpoint } : null;
}
