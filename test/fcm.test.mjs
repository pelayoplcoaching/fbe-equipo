// (135, rama app-android; era la 131) Los avisos de la app de Android por FCM: el permiso de Google con la cuenta de servicio, lo que se
// manda y qué se hace con cada respuesta (supabase/functions/enviar-notificaciones/fcm.js), su paso por envio.js junto a
// los navegadores y los iPhone, y la migración 135 en un Postgres local (PGlite): registrar_android_push y las
// comprobaciones de suscripciones_push.
// Uso: node test/fcm.test.mjs
import nodeCrypto from 'node:crypto';
import { configFcm, jwtFcm, permisoFcm, olvidarPermisoFcm, enviarFcm, mensajeFcm, esFcm } from '../supabase/functions/enviar-notificaciones/fcm.js';
import { GRUPO_APNS } from '../supabase/functions/enviar-notificaciones/apns.js';
import { enviarPendientes } from '../supabase/functions/enviar-notificaciones/envio.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const deB64url = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

// Una cuenta de servicio de mentira (Firebase da una clave RSA en PKCS#8, en PEM, dentro de un JSON)
const { privateKey, publicKey } = nodeCrypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
const cuenta = { type: 'service_account', project_id: 'fbe-equipo-prueba', private_key_id: 'x', private_key: pem, client_email: 'avisos@fbe-equipo-prueba.iam.gserviceaccount.com' };
const env = { FCM_CUENTA: JSON.stringify(cuenta) };
const token = 'dQw4w9WgXcQ:APA91b' + 'Xy_z-0'.repeat(25);

console.log('La configuración');
{
  const cfg = configFcm(env);
  check(cfg && cfg.proyecto === 'fbe-equipo-prueba' && cfg.correo === cuenta.client_email && cfg.clave === pem.trim(), 'con el JSON de la cuenta de servicio: su proyecto, su correo y su clave');
  check(configFcm({}) === null && configFcm({ FCM_CUENTA: 'no es json' }) === null && configFcm({ FCM_CUENTA: JSON.stringify({ ...cuenta, private_key: '' }) }) === null, 'sin el secreto, o si no es una cuenta de servicio, no hay avisos a los Android');
  check(esFcm(`fcm:${token}`) && !esFcm('fcm:corto') && !esFcm(`fcm:${token} x`) && !esFcm(`apns:${'a1'.repeat(32)}`), 'reconoce los Android por su «fcm:» y su token');
}

console.log('El permiso de Google (JWT RS256 con la clave de la cuenta)');
{
  olvidarPermisoFcm();
  const cfg = configFcm(env);
  const t0 = Date.UTC(2026, 11, 12, 12, 0, 0);
  const jwt = await jwtFcm(cfg, t0);
  const [h, p, firma] = jwt.split('.');
  const cab = JSON.parse(deB64url(h)), datos = JSON.parse(deB64url(p));
  check(cab.alg === 'RS256' && datos.iss === cuenta.client_email && datos.scope === 'https://www.googleapis.com/auth/firebase.messaging' && datos.aud === 'https://oauth2.googleapis.com/token' && datos.iat === t0 / 1000 && datos.exp === t0 / 1000 + 3600,
    'el JWT: la cuenta, solo para mandar avisos, para el servicio de permisos de Google y una hora');
  check(nodeCrypto.verify('sha256', Buffer.from(`${h}.${p}`), publicKey, deB64url(firma)), 'firmado con la clave de la cuenta (se comprueba con su clave pública)');
  const pedidas = [];
  const f = async (url, op) => { pedidas.push({ url, op }); return new Response(JSON.stringify({ access_token: `permiso-${pedidas.length}`, expires_in: 3599 }), { status: 200 }); };
  const a = await permisoFcm(cfg, { fetch: f, ahora: t0 });
  const b = await permisoFcm(cfg, { fetch: f, ahora: t0 + 49 * 60000 });
  const c = await permisoFcm(cfg, { fetch: f, ahora: t0 + 51 * 60000 });
  const cuerpo = new URLSearchParams(pedidas[0].op.body);
  check(pedidas[0].url === 'https://oauth2.googleapis.com/token' && cuerpo.get('grant_type') === 'urn:ietf:params:oauth:grant-type:jwt-bearer' && cuerpo.get('assertion').split('.').length === 3,
    'se pide a Google con el JWT');
  check(a === 'permiso-1' && b === 'permiso-1' && c === 'permiso-2' && pedidas.length === 2, 'se reutiliza hasta los 50 minutos y luego se pide otro');
  olvidarPermisoFcm();
  let fallo = null;
  try { await permisoFcm(cfg, { fetch: async () => new Response('{"error":"invalid_grant"}', { status: 400 }), ahora: t0 }); } catch (e) { fallo = e; }
  check(fallo?.config && /invalid_grant/.test(fallo.message), 'si Google no da permiso (cuenta borrada o clave mala), es un fallo de nuestras claves');
}

console.log('Lo que se manda a Google y qué se hace con cada respuesta');
{
  olvidarPermisoFcm();
  const cfg = configFcm(env);
  const envios = [];
  let respuesta = () => new Response('{"name":"projects/fbe-equipo-prueba/messages/1"}', { status: 200 });
  let permisos = 0;
  const f = async (url, op) => {
    if (url.startsWith('https://oauth2.googleapis.com/')) { permisos++; return new Response(JSON.stringify({ access_token: `permiso-${permisos}` }), { status: 200 }); }
    envios.push({ url, op }); return respuesta();
  };
  // (un aviso sin botones: los que llevan botones van solo con «data», abajo)
  const n = { id: 'n1', tipo: 'aviso', titulo: 'Pelayo te ha respondido', cuerpo: 'Sentadilla: bien la profundidad', url: '#hoy' };
  const r = await enviarFcm({ endpoint: `fcm:${token}` }, n, cfg, { ttl: 3600, urgente: true, fetch: f });
  const { url, op } = envios[0];
  const m = JSON.parse(op.body).message;
  check(r.ok && url === 'https://fcm.googleapis.com/v1/projects/fbe-equipo-prueba/messages:send' && op.method === 'POST' && op.headers.authorization === 'Bearer permiso-1', 'a FCM v1 de su proyecto, con el permiso de Google');
  check(m.token === token && m.notification.title === 'Pelayo te ha respondido' && m.notification.body === 'Sentadilla: bien la profundidad', 'al token del móvil, con el título y el texto');
  check(m.data.url === '#hoy' && m.data.tipo === 'aviso' && m.data.id === 'n1' && Object.values(m.data).every((v) => typeof v === 'string'), 'y, aparte, la pantalla que abre al tocarlo, su tipo y su id (todo texto, como pide FCM)');
  check(m.android.priority === 'HIGH' && m.android.ttl === '3600s' && m.android.notification.channel_id === 'coach' && m.android.notification.sound === 'default' && !m.android.notification.tag && !m.android.collapse_key,
    'prioridad alta, hasta cuándo guardarlo, con sonido y en el canal de su grupo (el mismo que el hilo del iPhone)');
  const canalDe = (x) => x.message.android.notification?.channel_id ?? x.message.data.canal;
  check(Object.entries(GRUPO_APNS).every(([tipo, g]) => canalDe(mensajeFcm(token, { tipo })) === g) && canalDe(mensajeFcm(token, { tipo: 'raro' })) === 'fbe',
    'cada tipo, en el canal de su grupo (y los sueltos, en «fbe»)');
  // (Android, 17/12/2026) los que llevan botones, solo con «data»: los pinta la app (FbeAvisosService.kt) con sus botones
  {
    const conBotones = [
      [{ tipo: 'respuesta', titulo: 'Pelayo te ha respondido', cuerpo: 'Bien', url: '#mensajes', id: 'r1' }, 'fbe-mensaje'],
      [{ tipo: 'mensaje', titulo: 'Ana', cuerpo: 'Hola', url: '#mensajes/0b7c2f1e-1a2b-4c3d-8e9f-001122334455' }, 'fbe-mensaje'],
      [{ tipo: 'suplementos', titulo: 'Te toca: Creatina', url: '#hoy' }, 'fbe-hecho'],
      [{ tipo: 'protocolos', titulo: 'Te toca: Respiración', url: '#hoy' }, 'fbe-hecho'],
      [{ tipo: 'nutricion', titulo: 'Te toca: Avena con yogur', url: '#comidas' }, 'fbe-comida'],
      [{ tipo: 'sesion_hoy', titulo: 'Hoy toca: Día 1', url: '#hoy' }, 'fbe-sesion'],
    ];
    const ok = conBotones.every(([x, cat]) => {
      const mm = mensajeFcm(token, x, { ttl: 600, colapso: x.tipo === 'suplementos' ? 'suplementos' : null }).message;
      return !mm.notification && !mm.android.notification && mm.data.cat === cat && mm.data.titulo === x.titulo && mm.data.cuerpo === String(x.cuerpo || '')
        && mm.data.canal === GRUPO_APNS[x.tipo] && mm.data.url === x.url && mm.data.tipo === x.tipo && mm.android.priority === 'HIGH' && mm.android.ttl === '600s'
        && Object.values(mm.data).every((v) => typeof v === 'string');
    });
    check(ok, 'Android: los mensajes del chat, los suplementos y protocolos, la comida de su hora y la sesión de hoy van sin «notification», con título, texto, canal y sus botones («cat»), todo texto y con prioridad alta');
    const sup = mensajeFcm(token, conBotones[2][0], { colapso: 'suplementos' }).message;
    check(sup.data.etiqueta === 'suplementos' && sup.android.collapse_key === 'suplementos' && !('id' in sup.data), 'y un recordatorio con botones también sustituye al anterior (su etiqueta), sin id si no lo tiene');
    const sinBotones = [{ tipo: 'nutricion', titulo: 'Tu plan de comida', url: '#comidas' }, { tipo: 'repaso', titulo: 'Repasa', url: '#hoy' }, { tipo: 'respuesta', titulo: 'x', url: '#hoy' }, { tipo: 'checkin', titulo: 'x' }];
    check(sinBotones.every((x) => { const mm = mensajeFcm(token, x).message; return mm.notification && mm.android.notification && !mm.data.cat; }),
      'los demás (y el repaso, que en Android no tiene su pantalla de respuesta) siguen como siempre: los pinta Android, sin botones');
  }
  await enviarFcm({ endpoint: `fcm:${token}` }, { ...n, tipo: 'checkin' }, cfg, { urgente: false, colapso: 'checkin', fetch: f });
  const m2 = JSON.parse(envios[1].op.body).message;
  check(m2.android.notification.tag === 'checkin' && m2.android.collapse_key === 'checkin' && m2.android.priority === 'NORMAL', 'un recordatorio sustituye al anterior del mismo tipo (y sin prioridad alta si no es urgente)');
  check(JSON.stringify(mensajeFcm(token, { titulo: 'x' }).message.notification) === '{"title":"x","body":""}', 'sin texto, solo el título');
  const error = (estado, codigo, mensaje = '', extra = {}) => () => new Response(JSON.stringify({ error: { code: estado, message: mensaje, status: 'X', details: [{ '@type': 'type.googleapis.com/google.firebase.fcm.v1.FcmError', errorCode: codigo }] } }), { status: estado, headers: extra });
  respuesta = error(404, 'UNREGISTERED');
  const r404 = await enviarFcm({ endpoint: `fcm:${token}` }, n, cfg, { fetch: f });
  respuesta = error(403, 'SENDER_ID_MISMATCH');
  const rOtro = await enviarFcm({ endpoint: `fcm:${token}` }, n, cfg, { fetch: f });
  respuesta = error(400, 'INVALID_ARGUMENT', 'The registration token is not a valid FCM registration token');
  const rMalo = await enviarFcm({ endpoint: `fcm:${token}` }, n, cfg, { fetch: f });
  check(r404.caducada && rOtro.caducada && rMalo.caducada && !r404.config && !rOtro.config && r404.texto === 'UNREGISTERED', 'si el móvil ya no tiene la app, el token es de otro proyecto o no vale, se da por caducado');
  respuesta = error(400, 'INVALID_ARGUMENT', 'Invalid value at message.android.ttl');
  const rAviso = await enviarFcm({ endpoint: `fcm:${token}` }, n, cfg, { fetch: f });
  respuesta = error(401, 'THIRD_PARTY_AUTH_ERROR');
  const r401 = await enviarFcm({ endpoint: `fcm:${token}` }, n, cfg, { fetch: f });
  check(rAviso.config && !rAviso.caducada && r401.config && !r401.caducada, 'si falla el aviso que mandamos o nuestro permiso, es un fallo nuestro: el móvil no se borra');
  const antes = permisos;
  respuesta = () => new Response('{}', { status: 200 });
  await enviarFcm({ endpoint: `fcm:${token}` }, n, cfg, { fetch: f });
  check(permisos === antes + 1, 'tras un 401, se pide otro permiso a Google');
  respuesta = error(429, 'QUOTA_EXCEEDED', '', { 'retry-after': '90' });
  const r429 = await enviarFcm({ endpoint: `fcm:${token}` }, n, cfg, { fetch: f });
  respuesta = error(503, 'UNAVAILABLE');
  const r503 = await enviarFcm({ endpoint: `fcm:${token}` }, n, cfg, { fetch: f });
  check(r429.estado === 429 && r429.esperar === 90 && !r429.caducada && !r429.config && r503.estado === 503 && !r503.caducada, 'si Google pide esperar o no está, se reintenta luego');
  const total = envios.length;
  const malo = await enviarFcm({ endpoint: 'fcm:corto' }, n, cfg, { fetch: f });
  check(!malo.ok && malo.caducada && envios.length === total, 'un token raro ni se intenta');
  olvidarPermisoFcm();
  const sinPermiso = await enviarFcm({ endpoint: `fcm:${token}` }, n, cfg, { fetch: async () => new Response('{"error":"invalid_grant"}', { status: 400 }) });
  check(!sinPermiso.ok && sinPermiso.config && !sinPermiso.caducada && sinPermiso.estado === 400, 'si Google no da permiso, no se manda y el móvil no se borra');
}

console.log('Con los navegadores y los iPhone, en la misma pasada (envio.js)');
{
  olvidarPermisoFcm();
  const ecdh = nodeCrypto.createECDH('prime256v1'); ecdh.generateKeys();
  const b64 = (b) => Buffer.from(b).toString('base64url');
  const vapidPar = nodeCrypto.createECDH('prime256v1'); vapidPar.generateKeys();
  const vapid = { VAPID_PUBLICA: b64(vapidPar.getPublicKey()), VAPID_PRIVADA: b64(Buffer.concat([Buffer.alloc(32), vapidPar.getPrivateKey()]).subarray(-32)), AVISOS_CONTACTO: 'mailto:avisos@fbe.test' };
  const navegador = { id: 's-web', endpoint: 'https://fcm.googleapis.com/fcm/send/abc', p256dh: b64(ecdh.getPublicKey()), auth: b64(nodeCrypto.randomBytes(16)), vapid: null, fallos: 0 };
  const android = { id: 's-and', endpoint: `fcm:${token}`, p256dh: null, auth: null, vapid: null, fallos: 0 };
  const androidViejo = { id: 's-and-viejo', endpoint: `fcm:VIEJO${'x'.repeat(40)}`, p256dh: null, auth: null, vapid: null, fallos: 0 };
  const caduca = new Date(Date.now() + 864e5).toISOString();
  const lote = () => [{ id: 'n1', usuario_id: 'u1', tipo: 'respuesta', titulo: 'Te han respondido', cuerpo: 'Hola', url: '#mensajes', caduca_en: caduca, email: null, suscripciones: [navegador, android, androidViejo] }];
  const resultados = [];
  const db = { async rpc(nombre, args) { if (nombre === 'notificaciones_por_enviar') return lote(); if (nombre === 'notificaciones_resultado') resultados.push(args.p_resultado || args); return 0; } };
  const llamadas = [];
  const f = async (url, op) => {
    llamadas.push(url);
    if (url.startsWith('https://oauth2.googleapis.com/')) return new Response('{"access_token":"p"}', { status: 200 });
    if (url.includes('/messages:send')) {
      const t = JSON.parse(op.body).message.token;
      return t.startsWith('VIEJO') ? new Response('{"error":{"details":[{"errorCode":"UNREGISTERED"}]}}', { status: 404 }) : new Response('{}', { status: 200 });
    }
    return new Response('', { status: 201 });
  };
  await enviarPendientes({ env: { ...vapid, ...env }, db, fetch: f, recordatorios: false });
  const res = resultados[0] || {};
  check(llamadas.includes('https://fcm.googleapis.com/fcm/send/abc') && llamadas.includes('https://fcm.googleapis.com/v1/projects/fbe-equipo-prueba/messages:send'), 'el mismo aviso va al navegador (Web Push) y al Android (FCM v1)');
  check((res.enviadas || []).some((x) => x.id === 'n1' && x.canal === 'push') && (res.suscripciones_ok || []).includes('s-and'), 'y queda como enviado');
  check((res.suscripciones_caducadas || []).includes('s-and-viejo') && !(res.suscripciones_caducadas || []).includes('s-and'), 'el Android que ya no tiene la app se borra; el bueno, no');
  resultados.length = 0; llamadas.length = 0;
  await enviarPendientes({ env: { ...vapid }, db, fetch: f, recordatorios: false });
  const sin = resultados[0] || {};
  check(!llamadas.some((u) => u.includes('/messages:send') || u.includes('oauth2')) && !(sin.suscripciones_caducadas || []).some((x) => x.startsWith('s-and')), 'sin la cuenta de Firebase, a los Android no se manda nada y sus tokens se quedan');
}

console.log('La migración 135 en la base (PGlite)');
{
  const { PGlite } = await import('@electric-sql/pglite');
  const { aplicarEsquema } = await import('./esquema.mjs');
  const db = new PGlite();
  await aplicarEsquema(db, { repetirMigraciones: true });
  const claims = (uid) => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid, aal: 'aal1' }) : ''}', false);`;
  const su = async () => db.exec(`reset role; ${claims('')}`);
  const como = async (uid) => db.exec(`reset role; ${claims(uid)} set role authenticated;`);
  const q = async (sql, params = []) => (await db.query(sql, params)).rows;
  const falla = async (sql, params = []) => { try { await db.query(sql, params); return false; } catch { return true; } };
  const usuario = async (email) => { await su(); return (await q('insert into auth.users (email) values ($1) returning id', [email]))[0].id; };
  const coach = await usuario('coach@x.test');
  await q(`update public.perfiles set rol = 'coach', nombre = 'Coach' where id = $1`, [coach]);
  const ua = await usuario('a@x.test'), ub = await usuario('b@x.test'), sinFicha = await usuario('c@x.test');
  await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Ana', $1, 'activo'), ('Bea', $2, 'activo')`, [ua, ub]);
  check((await q('select max(numero)::int as n from public.fbe_migraciones'))[0].n >= 135 && (await q('select public.android_135() as x'))[0].x === true, 'se aplica dos veces seguidas sin romper nada (sobre la 134) y la app la reconoce');
  await como(ua);
  await q('select public.registrar_android_push($1, null, null)', [token]);
  await su();
  const filas = await q('select usuario_id, endpoint, p256dh, auth, dispositivo from public.suscripciones_push');
  check(filas.length === 1 && filas[0].endpoint === `fcm:${token}` && filas[0].p256dh === null && filas[0].usuario_id === ua && filas[0].dispositivo === 'Android · app', 'un Android se apunta con «fcm:» y su token tal cual (con sus mayúsculas), sin claves de navegador');
  await como(ub);
  await q('select public.registrar_android_push($1)', [token]);
  await su();
  check((await q('select usuario_id from public.suscripciones_push'))[0].usuario_id === ub && (await q('select count(*)::int as n from public.suscripciones_push'))[0].n === 1, 'si en ese móvil entra otra cuenta, el token pasa a ella (nadie recibe lo de otro)');
  const nuevo = 'nuevoToken_' + 'Ab-9:'.repeat(30);
  await como(ub);
  await q('select public.registrar_android_push($1, $2)', [nuevo, token]);
  await su();
  const deB = await q('select endpoint from public.suscripciones_push where usuario_id = $1', [ub]);
  check(deB.length === 1 && deB[0].endpoint === `fcm:${nuevo}`, 'si Google le cambia el token, el viejo se quita');
  await como(ua);
  check(await falla('select public.registrar_android_push($1)', ['corto']) && await falla('select public.registrar_android_push($1)', [`${token} ; drop`]) && await falla('select public.registrar_android_push($1)', ['x'.repeat(1001)]), 'un token raro no entra');
  await como(sinFicha);
  check(await falla('select public.registrar_android_push($1)', [`otro${token}`]), 'una cuenta sin ficha no puede activar avisos');
  await como(coach);
  check(!(await falla('select public.registrar_android_push($1)', [`coach${token}`])), 'el coach, sí');
  await como(ua);
  await q('select public.registrar_iphone_push($1)', ['a1'.repeat(32)]);
  await su();
  check((await q(`select count(*)::int as n from public.suscripciones_push where endpoint like 'apns:%'`))[0].n === 1, 'los iPhone se siguen apuntando igual');
  check(await falla(`insert into public.suscripciones_push (usuario_id, endpoint, p256dh, auth) values ($1, 'fcm:${'z'.repeat(40)}', 'B${'a'.repeat(86)}', '${'a'.repeat(22)}')`, [ua])
    && await falla(`insert into public.suscripciones_push (usuario_id, endpoint, p256dh, auth) values ($1, 'fcm:con espacio ${'z'.repeat(40)}', null, null)`, [ua])
    && await falla(`insert into public.suscripciones_push (usuario_id, endpoint, p256dh, auth) values ($1, 'https://evil.test/x', null, null)`, [ua]),
    'la base no acepta un Android con claves de navegador, ni un token con espacios, ni otras direcciones');
  await como(ub);
  check((await q('select public.probar_notificacion() as r'))[0].r === 'ok', '«Enviarme una de prueba» funciona con solo un Android');
  await su();
  await db.exec('set role service_role');
  const cola = await q('select * from public.notificaciones_por_enviar(10, false)');
  await su();
  const suya = cola.find((x) => x.usuario_id === ub);
  check(suya && suya.suscripciones.some((s) => s.endpoint === `fcm:${nuevo}` && s.p256dh === null), 'y la cola se la da a la función con su token, para mandarla por Google');
  await como(ua);
  check(await falla('select * from public.notificaciones_por_enviar(10, false)'), 'un atleta no puede leer la cola');
}

console.log('La política 2026-12.66 (aprobada el 12/12/2026 y, la frase de los entrenos, el 16/12/2026): avisos de las apps y «La app de Android»');
{
  const legal = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const notif = legal.PRIVACIDAD.find(([t]) => t === 'Notificaciones')?.[1] || '';
  const i = legal.PRIVACIDAD.findIndex(([t]) => t === 'La app de Android');
  const and = legal.PRIVACIDAD[i]?.[1] || '';
  check(legal.VERSION_LEGAL === '2026-12.77' && legal.VERSION_LEGAL_SIN_135 === '2026-12.65', 'la vigente, la 2026-12.66; sin la 135, la 2026-12.65');
  check(notif.includes('En las apps de iPhone y de Android, los avisos llegan a través del servicio de avisos de Apple o de Google; para eso guardamos el identificador de avisos de tu móvil. Llevan lo mismo que en el navegador, pero sin su cifrado añadido.'),
    '«Notificaciones», con la frase aprobada de las apps');
  check(legal.PRIVACIDAD[i - 1]?.[0] === 'La app de iPhone' && and.startsWith('Si conectas Health Connect, la app lee en tu móvil tus pasos, tu sueño, tu pulso en reposo y tu variabilidad (HRV)')
    && and.includes('apunta solo la modalidad y los minutos') && and.includes('se guarda también en Health Connect, una vez al día') && and.includes('puedes quitarle el permiso cuando quieras desde Health Connect.') && and.endsWith('la respiración y la meditación de tus protocolos, como atención plena (la duración).'),
    '«La app de Android», el párrafo aprobado, detrás de «La app de iPhone»');
  check(PN.NOVEDADES_PRIVACIDAD[11][3] === '2026-12.66' && PN.NOVEDADES_PRIVACIDAD[11][2].length <= 260 && PN.novedadesDesde('2026-12.65', '2026-12.66').length === 1
    && new Set(PN.NOVEDADES_PRIVACIDAD.map((x) => x[1])).size === PN.NOVEDADES_PRIVACIDAD.length, 'su novedad en el aviso, corta y con un título que no repite otro');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  await b.auth.entrar('ivan@fbe.demo', 'demo');
  const sin135 = crearApi({ ...b, rpc: (f, a) => (f === 'android_135' ? Promise.reject(new Error('Could not find the function public.android_135 in the schema cache')) : b.rpc(f, a)) });
  check(await crearApi(b).versionLegal() === '2026-12.77' && await sin135.versionLegal() === '2026-12.65', 'con la 135, la 2026-12.66; sin ella, la base se queda en la 2026-12.65 (lo que admite)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
