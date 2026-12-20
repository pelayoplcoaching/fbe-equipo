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
//   · (iPhone 1.0.9, 144) Con AVISOS_FIRMA (un secreto largo, el mismo que tiene la función «animar-aviso»), el aviso de una
//     publicación lleva el botón «💪» (animarDe).
import { firmarAnimar, firmarMensaje } from './animar-firma.js';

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
  return { clave, id, equipo, tema: String(env.APNS_TEMA || TEMA_APNS).trim(), desarrollo: /^(desarrollo|sandbox|development)$/i.test(String(env.APNS_ENTORNO || '').trim()),
    // (iPhone 1.0.9, 144) el 💪 desde el aviso: con el secreto y la dirección del proyecto (sin ellos, el aviso va sin el botón)
    firma: String(env.AVISOS_FIRMA || '').trim() || null, base: String(env.SUPABASE_URL || '').trim().replace(/\/+$/, '') || null };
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
  mensaje: 'atletas', checkin_recibido: 'atletas', video_recibido: 'atletas', sesion_hecha: 'atletas', cuestionario_recibido: 'atletas', tarea_hecha: 'atletas', esencial_lunes: 'atletas',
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
  // (App Store, 15/12/2026) «Apuntes por repasar»: la extensión del iPhone pone la pregunta de uno que toca y, manteniéndolo
  // pulsado, su respuesta con «Lo sabía» y «No lo sabía» (nativa/ios/App/FBEAvisos y FBEAvisosContenido)
  if (n?.tipo === 'repaso') return 'fbe-repaso';
  return null;
}
// (nativas 8, 14/12/2026) Lo que cambia al momento en el widget «Por revisar» del coach, sin abrir la app: la extensión de
// los avisos (nativa/ios/App/FBEAvisos) suma uno a lo suyo y vuelve a pintar los widgets
export const WIDGET_APNS = { sesion_hecha: 'sesiones', checkin_recibido: 'checkin', video_recibido: 'videos' };
// (iPhone 1.0.9, 20/12/2026; migración 144) «💪» en el aviso de una publicación de alguien del equipo («Rubén M. ha publicado en el
// equipo», de «Mis personas») o de un aviso del coach: el botón (categoría «fbe-animar», nativa/ios/App/App/AvisosRouter.swift) y un
// vale firmado (animar-firma.js) que el iPhone manda a la función «animar-aviso». → el id de la publicación o null
export function postDeAnimar(n) {
  if (n?.tipo !== 'comunidad' || !/ ha publicado (un aviso )?en el equipo$/.test(String(n?.titulo || ''))) return null;
  const m = /^#equipo\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.exec(String(n?.url || ''));
  return m ? m[1] : null;
}
export async function animarDe(n, cfg, ahora = Date.now()) {
  const post = postDeAnimar(n);
  if (!post || !cfg?.firma || !/^https:\/\//.test(String(cfg.base || '')) || !n?.usuario_id) return null;
  const vale = await firmarAnimar(cfg.firma, n.usuario_id, post, ahora);
  return vale ? { u: `${cfg.base}/functions/v1/animar-aviso`, v: vale } : null;
}
// (mensajes con la app oficial, 153) El aviso de un mensaje del chat: qué mensaje es (m, si se sabe: los del coach al atleta,
// por su clave «comentario:<id>») y un vale firmado con el que el iPhone responde, reacciona, lo marca como leído o descarga lo
// que dice (si la persona lo ha encendido) en la función «animar-aviso». → { u, v, m } o null
export const MENSAJE_CLAVE = /^comentario:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;
export function datosMensaje(n) {
  const url = String(n?.url || '');
  if ((n?.tipo !== 'respuesta' && n?.tipo !== 'mensaje') || !/^#mensajes(\/[0-9a-f-]{36})?$/.test(url)) return null;
  const atleta = /^#mensajes\/([0-9a-f-]{36})$/.exec(url)?.[1] || null;
  const m = MENSAJE_CLAVE.exec(String(n?.clave || ''))?.[1] || null;
  return { atleta, m };
}
export async function mensajeDe(n, cfg, ahora = Date.now()) {
  const d = datosMensaje(n);
  if (!d || !cfg?.firma || !/^https:\/\//.test(String(cfg.base || '')) || !n?.usuario_id) return null;
  const vale = await firmarMensaje(cfg.firma, n.usuario_id, d.atleta, d.m, ahora);
  return vale ? { u: `${cfg.base}/functions/v1/animar-aviso`, v: vale, ...(d.m ? { m: d.m } : {}) } : null;
}
export function cuerpoApns(n, animar = null, mensaje = null) {
  const aps = { alert: { title: String(n.titulo || 'FBE Equipo'), body: String(n.cuerpo || '') }, sound: 'default', 'thread-id': GRUPO_APNS[n.tipo] || 'fbe' };
  // (153) un mensaje importante del coach pasa el modo Concentración
  if (n.urgente) aps['interruption-level'] = 'time-sensitive';
  const cat = categoriaApns(n) || (animar ? 'fbe-animar' : null);
  if (cat) aps.category = cat;
  const w = WIDGET_APNS[n.tipo] || null;
  const wh = hoyWidget(n);
  // (los mensajes pasan por la extensión del iPhone que pone la foto de quien escribe: nativa/ios/App/FBEAvisos; y los
  // del widget del coach y el Hoy del atleta, por la que los pone al día)
  if (cat === 'fbe-mensaje' || cat === 'fbe-repaso' || w || wh) aps['mutable-content'] = 1;
  return { aps, url: n.url || '#hoy', id: n.id, tipo: n.tipo || null, ...(w ? { w } : {}), ...(wh ? { wh } : {}), ...(cat === 'fbe-animar' ? { animar } : {}),
    ...(cat === 'fbe-mensaje' && mensaje ? { mensaje: { u: mensaje.u, v: mensaje.v }, ...(mensaje.m ? { m: mensaje.m } : {}) } : {}) };
}
// (Pelayo, 14/12/2026: «según tu criterio») El widget Hoy del atleta, al momento: con el aviso de la sesión de hoy o del
// plan, las sesiones que le quedan hoy según la base (notificaciones_por_enviar, 131). { f: 'AAAA-MM-DD', s: [nombres] } o null
export function hoyWidget(n) {
  const h = n?.hoy;
  if (!h || !/^\d{4}-\d{2}-\d{2}$/.test(String(h.f || '')) || !Array.isArray(h.s)) return null;
  const s = h.s.map((x) => String(x ?? '').trim().slice(0, 60)).filter(Boolean).slice(0, 6);
  return s.length ? { f: String(h.f), s } : null;
}

// (nativas 7, 14/12/2026) «La sesión de hoy en la pantalla bloqueada»: el recordatorio de la sesión de hoy pone, sin abrir la
// app, la tarjeta en vivo de la app (DescansoAtributos, modo «hoy»: el nombre de la sesión y «Empezar»), con el mismo aviso.
// Las fechas de la tarjeta van como las lee el iPhone: segundos desde el 1 de enero de 2001. Caduca a las 6 horas.
export const DESDE_2001 = 978307200;
export function cuerpoVivo(n, ahora = Date.now()) {
  const t = Math.floor(ahora / 1000);
  const titulo = String(n.titulo || 'FBE Equipo');
  const sesion = titulo.replace(/^Hoy toca /, '').slice(0, 40);
  return {
    aps: {
      timestamp: t, event: 'start', 'stale-date': t + 6 * 3600,
      'attributes-type': 'DescansoAtributos', attributes: { titulo: 'Hoy' },
      'content-state': { inicio: t - DESDE_2001, fin: t - DESDE_2001, modo: 'hoy', sesion },
      alert: { title: titulo, body: String(n.cuerpo || ''), sound: 'default' },
    },
    url: n.url || '#hoy', id: n.id, tipo: n.tipo || null,
  };
}
export const TOKEN_VIVO = /^[0-9a-f]{64,255}$/;
export const conVivo = (sub, n) => n?.tipo === 'sesion_hoy' && TOKEN_VIVO.test(String(sub?.vivo || ''));

const CADUCADA_400 = new Set(['BadDeviceToken', 'DeviceTokenNotForTopic']);
const NUESTRAS_400 = new Set(['BadTopic', 'MissingTopic', 'TopicDisallowed', 'InvalidPushType', 'BadExpirationDate', 'BadPriority', 'BadCollapseId', 'PayloadEmpty']);

// Envía un aviso a un iPhone. ttl: segundos que Apple lo guarda si el iPhone está apagado; colapso: uno nuevo con la misma
// clave sustituye al anterior (los recordatorios y el descanso, como en la web)
// vivo: (nativas 7) la tarjeta de la sesión de hoy (al token de la tarjeta, sub.vivo, con su tema y su tipo)
export async function enviarApns(sub, n, cfg, { ttl = 86400, urgente = true, colapso = null, fetch: f = globalThis.fetch, espera = 10000, ahora = Date.now(), vivo = false } = {}) {
  const m = vivo ? (TOKEN_VIVO.test(String(sub?.vivo || '')) ? [null, String(sub.vivo)] : null) : TOKEN_APNS.exec(String(sub?.endpoint || ''));
  if (!m) return { estado: 0, ok: false, texto: 'Token de iPhone no válido', esperar: 0, caducada: true, config: false };
  const cabeceras = {
    authorization: `bearer ${await jwtApns(cfg, ahora)}`,
    'apns-topic': vivo ? `${cfg.tema}.push-type.liveactivity` : cfg.tema,
    'apns-push-type': vivo ? 'liveactivity' : 'alert',
    'apns-priority': urgente ? '10' : '5',
    'apns-expiration': String(Math.floor(ahora / 1000) + Math.max(0, Math.round(Number(ttl) || 0))),
    'content-type': 'application/json',
  };
  if (colapso) cabeceras['apns-collapse-id'] = String(colapso).slice(0, 64);
  const host = cfg.desarrollo ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com';
  const animar = vivo ? null : await animarDe(n, cfg, ahora).catch(() => null);
  const mensaje = vivo ? null : await mensajeDe(n, cfg, ahora).catch(() => null);
  const r = await f(`${host}/3/device/${m[1]}`, { method: 'POST', headers: cabeceras, body: JSON.stringify(vivo ? cuerpoVivo(n, ahora) : cuerpoApns(n, animar, mensaje)), redirect: 'error', signal: AbortSignal.timeout(espera) });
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

// (153) El aviso silencioso que quita de la pantalla bloqueada los avisos de un chat ya leído en otro dispositivo: sin texto
// ni sonido; el iPhone lo recibe en segundo plano (si iOS lo deja: no es seguro que llegue) y quita los avisos con ese destino
export async function quitarApns(sub, url, cfg, { fetch: f = globalThis.fetch, espera = 10000, ahora = Date.now() } = {}) {
  const m = TOKEN_APNS.exec(String(sub?.endpoint || ''));
  if (!m || !/^#mensajes(\/[0-9a-f-]{36})?$/.test(String(url || ''))) return { ok: false, caducada: !m };
  const host = cfg.desarrollo ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com';
  const r = await f(`${host}/3/device/${m[1]}`, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(espera),
    headers: { authorization: `bearer ${await jwtApns(cfg, ahora)}`, 'apns-topic': cfg.tema, 'apns-push-type': 'background', 'apns-priority': '5',
      'apns-expiration': String(Math.floor(ahora / 1000) + 3600), 'apns-collapse-id': `quitar-${String(url).slice(10, 46) || 'coach'}`, 'content-type': 'application/json' },
    body: JSON.stringify({ aps: { 'content-available': 1 }, quitar: url }),
  });
  return { ok: r.status === 200, caducada: r.status === 410 };
}
