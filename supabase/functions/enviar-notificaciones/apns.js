// Avisos a la app de iPhone por APNs, el servicio de avisos de Apple (migración 112: el iPhone se apunta en
// suscripciones_push como «apns:<token>»). Lo usa envio.js; lo comprueba test/apns.test.mjs.
//   · Autenticación con la clave .p8 de la cuenta de desarrollador (un JWT ES256 firmado con ella, que Apple pide renovar
//     entre 20 y 60 minutos: se guarda 50).
//   · Secretos de la función (Supabase → Edge Functions → Secrets): APNS_CLAVE (el contenido del .p8, con sus líneas
//     BEGIN/END), APNS_CLAVE_ID (su identificador de 10 letras), APNS_EQUIPO (el Team ID) y, si hace falta, APNS_TEMA (de
//     serie, com.fuerzabasadaenevidencia.equipo) y APNS_ENTORNO=desarrollo (solo para una app compilada desde Xcode; las
//     de TestFlight y el App Store van por el de producción, el de serie). Sin los tres primeros no se manda nada a los
//     iPhone ni se borran sus tokens.
//   · Mismo resultado que enviarPush (webpush.js), más «caducada» (el iPhone ya no tiene la app o el token no vale: se
//     borra) y «config» (fallo de nuestras claves: no cuenta como fallo del iPhone).
export const TOKEN_APNS = /^apns:([0-9a-f]{64,200})$/;
export const esApns = (endpoint) => TOKEN_APNS.test(String(endpoint || ''));
export const TEMA_APNS = 'com.fuerzabasadaenevidencia.equipo';

const te = /* @__PURE__ */ new TextEncoder();
const b64url = (bytes) => {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

// La configuración, de los secretos: null si falta alguno de los tres
export function configApns(env = {}) {
  const clave = String(env.APNS_CLAVE || '').trim(), id = String(env.APNS_CLAVE_ID || '').trim(), equipo = String(env.APNS_EQUIPO || '').trim();
  if (!clave || !id || !equipo) return null;
  return { clave, id, equipo, tema: String(env.APNS_TEMA || TEMA_APNS).trim(), desarrollo: /^(desarrollo|sandbox|development)$/i.test(String(env.APNS_ENTORNO || '').trim()) };
}

// La clave .p8 (PKCS#8 en PEM; también con los saltos de línea escritos como «\n», como a veces se pega en los secretos)
async function importarClave(pem) {
  const cuerpo = String(pem).replace(/\\n/g, '\n').replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(cuerpo), (c) => c.charCodeAt(0));
  return globalThis.crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
}

// El JWT de proveedor. La firma de WebCrypto ya viene como la quiere JOSE (r y s seguidos, 64 bytes)
let guardado = null;
export async function jwtApns(cfg, ahora = Date.now()) {
  if (guardado && guardado.id === cfg.id && guardado.equipo === cfg.equipo && guardado.clave === cfg.clave && ahora >= guardado.en && ahora - guardado.en < 50 * 60000) return guardado.jwt;
  const clave = await importarClave(cfg.clave);
  const datos = `${b64url(te.encode(JSON.stringify({ alg: 'ES256', kid: cfg.id })))}.${b64url(te.encode(JSON.stringify({ iss: cfg.equipo, iat: Math.floor(ahora / 1000) })))}`;
  const firma = await globalThis.crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, clave, te.encode(datos));
  guardado = { id: cfg.id, equipo: cfg.equipo, clave: cfg.clave, en: ahora, jwt: `${datos}.${b64url(firma)}` };
  return guardado.jwt;
}
export const olvidarJwtApns = () => { guardado = null; };

// (avisos 59) Los hilos del iPhone: lo del coach junto, el entreno junto, los recordatorios juntos y el equipo junto (los
// mismos grupos que la hoja de Notificaciones, web/src/logica/avisos-grupos.js; la prueba comprueba que coinciden)
export const GRUPO_APNS = {
  respuesta: 'coach', semana: 'coach', aviso: 'coach', cuestionario: 'coach', tarea: 'coach',
  sesion_hoy: 'entreno', descanso: 'entreno',
  checkin: 'recordatorios', habitos: 'recordatorios', nutricion: 'recordatorios', suplementos: 'recordatorios', protocolos: 'recordatorios', repaso: 'recordatorios',
  comunidad: 'equipo',
  mensaje: 'atletas', checkin_recibido: 'atletas', video_recibido: 'atletas', sesion_hecha: 'atletas', cuestionario_recibido: 'atletas', tarea_hecha: 'atletas',
};
// Lo que lleva el aviso: el título y el texto, con sonido, en el hilo de su grupo; «url», la pantalla que abre al tocarlo
// (y la que, al abrirla, lo quita de la pantalla bloqueada); «tipo», el suyo
// (mejoras nativas, 11/12/2026) Los botones del aviso en el iPhone («category», nativa/ios/App/App/AvisosRouter.swift):
// «Responder» en los mensajes del chat, «Hecho» en los suplementos y los protocolos de su hora, «Me lo he comido» en la
// comida de su hora y «Empezar» en la sesión de hoy. Los demás, sin botones.
export function categoriaApns(n) {
  const url = String(n?.url || '');
  if ((n?.tipo === 'respuesta' || n?.tipo === 'mensaje') && /^#mensajes(\/[0-9a-f-]{36})?$/.test(url)) return 'fbe-mensaje';
  if (n?.tipo === 'suplementos' || n?.tipo === 'protocolos') return 'fbe-hecho';
  if (n?.tipo === 'nutricion' && /^Te toca: /.test(String(n?.titulo || ''))) return 'fbe-comida';
  if (n?.tipo === 'sesion_hoy') return 'fbe-sesion';
  return null;
}
export function cuerpoApns(n) {
  const aps = { alert: { title: String(n.titulo || 'FBE Equipo'), body: String(n.cuerpo || '') }, sound: 'default', 'thread-id': GRUPO_APNS[n.tipo] || 'fbe' };
  const cat = categoriaApns(n);
  if (cat) aps.category = cat;
  // (los mensajes pasan por la extensión del iPhone que pone la foto de quien escribe: nativa/ios/App/FBEAvisos)
  if (cat === 'fbe-mensaje') aps['mutable-content'] = 1;
  return { aps, url: n.url || '#hoy', id: n.id, tipo: n.tipo || null };
}

const CADUCADA_400 = new Set(['BadDeviceToken', 'DeviceTokenNotForTopic']);
const NUESTRAS_400 = new Set(['BadTopic', 'MissingTopic', 'TopicDisallowed', 'InvalidPushType', 'BadExpirationDate', 'BadPriority', 'BadCollapseId', 'PayloadEmpty']);

// Envía un aviso a un iPhone. ttl: segundos que Apple lo guarda si el iPhone está apagado; colapso: uno nuevo con la misma
// clave sustituye al anterior (los recordatorios y el descanso, como en la web)
export async function enviarApns(sub, n, cfg, { ttl = 86400, urgente = true, colapso = null, fetch: f = globalThis.fetch, espera = 10000, ahora = Date.now() } = {}) {
  const m = TOKEN_APNS.exec(String(sub?.endpoint || ''));
  if (!m) return { estado: 0, ok: false, texto: 'Token de iPhone no válido', esperar: 0, caducada: true, config: false };
  const cabeceras = {
    authorization: `bearer ${await jwtApns(cfg, ahora)}`,
    'apns-topic': cfg.tema,
    'apns-push-type': 'alert',
    'apns-priority': urgente ? '10' : '5',
    'apns-expiration': String(Math.floor(ahora / 1000) + Math.max(0, Math.round(Number(ttl) || 0))),
    'content-type': 'application/json',
  };
  if (colapso) cabeceras['apns-collapse-id'] = String(colapso).slice(0, 64);
  const host = cfg.desarrollo ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com';
  const r = await f(`${host}/3/device/${m[1]}`, { method: 'POST', headers: cabeceras, body: JSON.stringify(cuerpoApns(n)), redirect: 'error', signal: AbortSignal.timeout(espera) });
  let razon = '';
  if (r.status !== 200) { try { razon = String((await r.json())?.reason || '').slice(0, 80); } catch { razon = ''; } }
  if (r.status === 403 && /ProviderToken/.test(razon)) olvidarJwtApns();
  const ra = Number(r.headers?.get?.('retry-after'));
  return {
    estado: r.status,
    ok: r.status === 200,
    texto: razon,
    esperar: Number.isFinite(ra) && ra > 0 ? Math.min(ra, 3600) : 0,
    caducada: r.status === 410 || (r.status === 400 && CADUCADA_400.has(razon)),
    config: r.status === 403 || (r.status === 400 && NUESTRAS_400.has(razon)),
  };
}
