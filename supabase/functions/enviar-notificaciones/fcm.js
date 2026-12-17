// (Android, rama app-android; migración 131) Avisos a la app de Android por FCM, el servicio de avisos de Google (Firebase
// Cloud Messaging, API HTTP v1). El móvil se apunta en suscripciones_push como «fcm:<token>». Lo usa envio.js; lo comprueba
// test/fcm.test.mjs.
//   · Autenticación con una cuenta de servicio del proyecto de Firebase: un JWT RS256 firmado con su clave privada se
//     cambia en Google por un permiso de una hora (se guarda 50 minutos).
//   · Secreto de la función (Supabase → Edge Functions → Secrets): FCM_CUENTA, el archivo JSON de la cuenta de servicio
//     entero, tal cual lo descarga Firebase (Configuración del proyecto → Cuentas de servicio → Generar nueva clave
//     privada). Lo pega Pelayo. Sin él no se manda nada a los Android ni se borran sus tokens.
//   · Mismo resultado que enviarApns: «caducada» (el móvil ya no tiene la app o el token no vale: se borra) y «config»
//     (fallo de nuestras claves o del aviso: no cuenta como fallo del móvil).
import { GRUPO_APNS, categoriaApns } from './apns.js';

export const TOKEN_FCM = /^fcm:([A-Za-z0-9_:-]{32,1000})$/;
export const esFcm = (endpoint) => TOKEN_FCM.test(String(endpoint || ''));
const AMBITO = 'https://www.googleapis.com/auth/firebase.messaging';
const URL_TOKEN = 'https://oauth2.googleapis.com/token';

const te = /* @__PURE__ */ new TextEncoder();
const b64url = (bytes) => {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

// La configuración, del secreto: null si falta o no es una cuenta de servicio (con su correo, su clave y su proyecto)
export function configFcm(env = {}) {
  const crudo = String(env.FCM_CUENTA || '').trim();
  if (!crudo) return null;
  let c;
  try { c = JSON.parse(crudo); } catch { return null; }
  const correo = String(c?.client_email || '').trim(), clave = String(c?.private_key || '').trim(), proyecto = String(c?.project_id || '').trim();
  if (!correo || !clave || !/^[a-z0-9-]{4,40}$/.test(proyecto)) return null;
  return { correo, clave, proyecto };
}

// La clave privada de la cuenta (PKCS#8 en PEM; también con los saltos de línea escritos como «\n»)
async function importarClave(pem) {
  const cuerpo = String(pem).replace(/\\n/g, '\n').replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(cuerpo), (c) => c.charCodeAt(0));
  return globalThis.crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
}

// El JWT que se cambia por el permiso (una hora como mucho, que es lo que admite Google)
export async function jwtFcm(cfg, ahora = Date.now()) {
  const iat = Math.floor(ahora / 1000);
  const datos = `${b64url(te.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })))}.${b64url(te.encode(JSON.stringify({ iss: cfg.correo, scope: AMBITO, aud: URL_TOKEN, iat, exp: iat + 3600 })))}`;
  const firma = await globalThis.crypto.subtle.sign('RSASSA-PKCS1-v1_5', await importarClave(cfg.clave), te.encode(datos));
  return `${datos}.${b64url(firma)}`;
}

// El permiso de Google (se guarda 50 minutos; si Google dice que no vale, se olvida y se pide otro en la siguiente)
let guardado = null;
export async function permisoFcm(cfg, { fetch: f = globalThis.fetch, ahora = Date.now(), espera = 10000 } = {}) {
  if (guardado && guardado.correo === cfg.correo && guardado.clave === cfg.clave && ahora >= guardado.en && ahora - guardado.en < 50 * 60000) return guardado.token;
  const r = await f(URL_TOKEN, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${await jwtFcm(cfg, ahora)}`,
    redirect: 'error',
    signal: AbortSignal.timeout(espera),
  });
  let d = null;
  try { d = await r.json(); } catch { d = null; }
  if (!r.ok || typeof d?.access_token !== 'string') {
    const e = new Error(`Google no da permiso para FCM (HTTP ${r.status}${d?.error ? ` ${String(d.error).slice(0, 40)}` : ''})`);
    e.config = true; e.estado = r.status;
    throw e;
  }
  guardado = { correo: cfg.correo, clave: cfg.clave, en: ahora, token: d.access_token };
  return guardado.token;
}
export const olvidarPermisoFcm = () => { guardado = null; };

// Lo que lleva el aviso: el título y el texto, con sonido, en el canal de su grupo (los mismos grupos que el iPhone y la hoja
// de Notificaciones; la app crea esos canales al activar los avisos: datos/avisos-app.js) y, en «data», la pantalla que
// abre al tocarlo, su id y su tipo (en FCM, todo texto). Un recordatorio sustituye al anterior del mismo tipo (tag).
// (Android, 17/12/2026) Los que llevan botones (los mismos que en el iPhone: «Responder» en los mensajes del chat, «Hecho»
// en los suplementos y los protocolos de su hora, «Me lo he comido» en la comida de su hora y «Empezar» en la sesión de hoy)
// van sin «notification», solo con «data»: así los pinta la app (nativa/android/.../FbeAvisosService.kt), que es quien puede
// ponerles los botones. Con el título, el texto, el canal, la etiqueta y qué botones («cat»). Los demás, como siempre.
// Ojo: una app de Android anterior a esos botones no enseña los que van solo con «data»; esta función se vuelve a desplegar
// cuando los probadores ya tienen la compilación nueva.
export const CATEGORIAS_ANDROID = new Set(['fbe-mensaje', 'fbe-hecho', 'fbe-comida', 'fbe-sesion']);
export function mensajeFcm(token, n, { ttl = 86400, urgente = true, colapso = null } = {}) {
  const grupo = GRUPO_APNS[n?.tipo] || 'fbe';
  const cat = categoriaApns(n);
  if (CATEGORIAS_ANDROID.has(cat)) {
    const data = { url: String(n?.url || '#hoy'), tipo: String(n?.tipo || ''), titulo: String(n?.titulo || 'FBE Equipo'), cuerpo: String(n?.cuerpo || ''), canal: grupo, cat };
    if (n?.id != null) data.id = String(n.id);
    if (colapso) data.etiqueta = String(colapso).slice(0, 64);
    const android = { priority: 'HIGH', ttl: `${Math.max(0, Math.round(Number(ttl) || 0))}s` };
    if (colapso) android.collapse_key = String(colapso).slice(0, 64);
    return { message: { token, data, android } };
  }
  const notificacion = { channel_id: grupo, sound: 'default' };
  if (colapso) notificacion.tag = String(colapso).slice(0, 64);
  const android = { priority: urgente ? 'HIGH' : 'NORMAL', ttl: `${Math.max(0, Math.round(Number(ttl) || 0))}s`, notification: notificacion };
  if (colapso) android.collapse_key = String(colapso).slice(0, 64);
  const data = { url: String(n?.url || '#hoy'), tipo: String(n?.tipo || '') };
  if (n?.id != null) data.id = String(n.id);
  return { message: { token, notification: { title: String(n?.titulo || 'FBE Equipo'), body: String(n?.cuerpo || '') }, data, android } };
}

// El código de error de FCM (en los detalles de la respuesta) o, si no viene, el estado de Google
function codigoFcm(d) {
  for (const x of d?.error?.details || []) if (x?.errorCode) return String(x.errorCode);
  return String(d?.error?.status || '');
}

// Envía un aviso a un Android. ttl: segundos que Google lo guarda si el móvil está apagado; colapso: uno nuevo con la misma
// clave sustituye al anterior (los recordatorios y el descanso, como en la web y en el iPhone)
export async function enviarFcm(sub, n, cfg, { ttl = 86400, urgente = true, colapso = null, fetch: f = globalThis.fetch, espera = 10000, ahora = Date.now() } = {}) {
  const m = TOKEN_FCM.exec(String(sub?.endpoint || ''));
  if (!m) return { estado: 0, ok: false, texto: 'Token de Android no válido', esperar: 0, caducada: true, config: false };
  let permiso;
  try { permiso = await permisoFcm(cfg, { fetch: f, ahora, espera }); } catch (e) {
    return { estado: Number(e.estado) || 0, ok: false, texto: String(e.message || e).slice(0, 120), esperar: 0, caducada: false, config: true };
  }
  const r = await f(`https://fcm.googleapis.com/v1/projects/${cfg.proyecto}/messages:send`, {
    method: 'POST',
    headers: { authorization: `Bearer ${permiso}`, 'content-type': 'application/json' },
    body: JSON.stringify(mensajeFcm(m[1], n, { ttl, urgente, colapso })),
    redirect: 'error',
    signal: AbortSignal.timeout(espera),
  });
  let d = null;
  if (r.status !== 200) { try { d = await r.json(); } catch { d = null; } }
  const codigo = r.status === 200 ? '' : codigoFcm(d);
  const mensaje = String(d?.error?.message || '');
  // Si Google no reconoce nuestro permiso, se pide otro la próxima vez
  if (r.status === 401) olvidarPermisoFcm();
  const ra = Number(r.headers?.get?.('retry-after'));
  // El móvil ya no tiene la app (UNREGISTERED), el token es de otro proyecto (SENDER_ID_MISMATCH) o el token no vale
  // (INVALID_ARGUMENT que habla del token): se borra. Otro INVALID_ARGUMENT es del aviso que mandamos: fallo nuestro.
  const tokenMalo = codigo === 'INVALID_ARGUMENT' && /registration token|token is not a valid/i.test(mensaje);
  return {
    estado: r.status,
    ok: r.status === 200,
    texto: codigo.slice(0, 80),
    esperar: Number.isFinite(ra) && ra > 0 ? Math.min(ra, 3600) : 0,
    caducada: codigo === 'UNREGISTERED' || codigo === 'SENDER_ID_MISMATCH' || tokenMalo || (r.status === 404 && !codigo),
    config: r.status === 401 || codigo === 'THIRD_PARTY_AUTH_ERROR' || (r.status === 403 && codigo !== 'SENDER_ID_MISMATCH') || (codigo === 'INVALID_ARGUMENT' && !tokenMalo),
  };
}
