// (112) Los avisos de la app de iPhone por APNs: el JWT con la clave .p8, lo que se manda a Apple y qué se hace con cada
// respuesta (supabase/functions/enviar-notificaciones/apns.js), su paso por envio.js junto a los navegadores, y la
// migración 112 en un Postgres local (PGlite): registrar_iphone_push y las comprobaciones de suscripciones_push.
// Uso: node test/apns.test.mjs
import nodeCrypto from 'node:crypto';
import { configApns, jwtApns, olvidarJwtApns, enviarApns, cuerpoApns, esApns, TEMA_APNS } from '../supabase/functions/enviar-notificaciones/apns.js';
import { enviarPendientes } from '../supabase/functions/enviar-notificaciones/envio.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const deB64url = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

// Una clave .p8 de mentira (Apple da una P-256 en PKCS#8, en PEM)
const { privateKey, publicKey } = nodeCrypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const p8 = privateKey.export({ type: 'pkcs8', format: 'pem' });
const env = { APNS_CLAVE: p8, APNS_CLAVE_ID: 'ABC123DEFG', APNS_EQUIPO: 'TEAM123456' };
const token = 'a1'.repeat(32);

console.log('La configuración');
{
  const cfg = configApns(env);
  check(cfg && cfg.id === 'ABC123DEFG' && cfg.equipo === 'TEAM123456' && cfg.tema === TEMA_APNS && cfg.tema === 'com.fuerzabasadaenevidencia.equipo' && !cfg.desarrollo,
    'con los tres secretos: la app de FBE Equipo, por el servicio de producción (TestFlight y App Store)');
  check(configApns({ ...env, APNS_EQUIPO: '' }) === null && configApns({}) === null, 'sin alguno de los tres, no hay avisos al iPhone');
  check(configApns({ ...env, APNS_ENTORNO: 'desarrollo' }).desarrollo && configApns({ ...env, APNS_TEMA: 'com.otra.app' }).tema === 'com.otra.app', 'y se puede cambiar el entorno (Xcode) o la app');
  check(esApns(`apns:${token}`) && !esApns('apns:xyz') && !esApns('https://web.push.apple.com/abc'), 'reconoce los iPhone por su «apns:» y su token en hexadecimal');
}

console.log('El JWT de proveedor (ES256 con la clave .p8)');
{
  olvidarJwtApns();
  const cfg = configApns(env);
  const t0 = Date.UTC(2026, 10, 29, 12, 0, 0);
  const jwt = await jwtApns(cfg, t0);
  const [h, p, firma] = jwt.split('.');
  const cab = JSON.parse(deB64url(h)), datos = JSON.parse(deB64url(p));
  check(cab.alg === 'ES256' && cab.kid === 'ABC123DEFG' && datos.iss === 'TEAM123456' && datos.iat === t0 / 1000, 'cabecera con el id de la clave; dentro, el Team ID y la hora');
  const verifica = nodeCrypto.verify('sha256', Buffer.from(`${h}.${p}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, deB64url(firma));
  check(deB64url(firma).length === 64 && verifica, 'firmado con la clave .p8 (se comprueba con su clave pública)');
  check(await jwtApns(cfg, t0 + 49 * 60000) === jwt && await jwtApns(cfg, t0 + 51 * 60000) !== jwt, 'se reutiliza hasta los 50 minutos y luego se renueva (Apple pide entre 20 y 60)');
  const conBarras = configApns({ ...env, APNS_CLAVE: p8.replace(/\n/g, '\\n') });
  check(typeof (await jwtApns(conBarras, t0 + 2 * 3600000)) === 'string', 'vale también la clave pegada con «\\n» en vez de saltos de línea');
}

console.log('Lo que se manda a Apple y qué se hace con cada respuesta');
{
  olvidarJwtApns();
  const cfg = configApns(env);
  const peticiones = [];
  let respuesta = () => new Response('', { status: 200 });
  const f = async (url, op) => { peticiones.push({ url, op }); return respuesta(); };
  const n = { id: 'n1', tipo: 'respuesta', titulo: 'Pelayo te ha respondido', cuerpo: 'Sentadilla: bien la profundidad', url: '#mensajes' };
  const ahora = Date.UTC(2026, 10, 29, 12, 0, 0);
  const r = await enviarApns({ endpoint: `apns:${token}` }, n, cfg, { ttl: 3600, urgente: true, fetch: f, ahora });
  const { url, op } = peticiones[0];
  const cuerpo = JSON.parse(op.body);
  check(r.ok && r.estado === 200 && url === `https://api.push.apple.com/3/device/${token}` && op.method === 'POST', 'al servicio de producción de Apple, con el token del iPhone');
  check(op.headers.authorization.startsWith('bearer ') && op.headers['apns-topic'] === 'com.fuerzabasadaenevidencia.equipo' && op.headers['apns-push-type'] === 'alert' && op.headers['apns-priority'] === '10' && op.headers['apns-expiration'] === String(ahora / 1000 + 3600),
    'con el JWT, la app, tipo aviso, prioridad alta y hasta cuándo guardarlo');
  check(cuerpo.aps.alert.title === 'Pelayo te ha respondido' && cuerpo.aps.alert.body === 'Sentadilla: bien la profundidad' && cuerpo.aps.sound === 'default' && cuerpo.aps['thread-id'] === 'coach' && cuerpo.tipo === 'respuesta' && cuerpo.url === '#mensajes',
    'el aviso: título, texto, sonido, en el hilo de su grupo (avisos 59), su tipo y la pantalla que abre al tocarlo');
  check(JSON.stringify(cuerpoApns({ titulo: 'x' }).aps.alert) === '{"title":"x","body":""}' && !('apns-collapse-id' in op.headers), 'sin texto, solo el título; sin colapso si no se pide');
  await enviarApns({ endpoint: `apns:${token}` }, { ...n, tipo: 'checkin' }, cfg, { urgente: false, colapso: 'checkin', fetch: f, ahora });
  check(peticiones[1].op.headers['apns-collapse-id'] === 'checkin' && peticiones[1].op.headers['apns-priority'] === '5', 'un recordatorio sustituye al anterior del mismo tipo (y sin prioridad alta si no es urgente)');
  await enviarApns({ endpoint: `apns:${token}` }, n, configApns({ ...env, APNS_ENTORNO: 'desarrollo' }), { fetch: f, ahora });
  check(peticiones[2].url.startsWith('https://api.sandbox.push.apple.com/3/device/'), 'con APNS_ENTORNO=desarrollo, al servicio de pruebas');
  const conRazon = (estado, razon, extra = {}) => () => new Response(JSON.stringify({ reason: razon }), { status: estado, headers: extra });
  respuesta = conRazon(410, 'Unregistered');
  const r410 = await enviarApns({ endpoint: `apns:${token}` }, n, cfg, { fetch: f, ahora });
  respuesta = conRazon(400, 'BadDeviceToken');
  const r400 = await enviarApns({ endpoint: `apns:${token}` }, n, cfg, { fetch: f, ahora });
  check(r410.caducada && r400.caducada && !r410.ok && r400.texto === 'BadDeviceToken', 'si el iPhone ya no tiene la app (410) o el token no vale (BadDeviceToken), se da por caducado');
  respuesta = conRazon(403, 'InvalidProviderToken');
  const r403 = await enviarApns({ endpoint: `apns:${token}` }, n, cfg, { fetch: f, ahora });
  respuesta = conRazon(400, 'BadTopic');
  const rTema = await enviarApns({ endpoint: `apns:${token}` }, n, cfg, { fetch: f, ahora });
  check(r403.config && !r403.caducada && rTema.config && !rTema.caducada, 'si fallan nuestras claves (403) o la app (BadTopic), es un fallo nuestro: el iPhone no se borra');
  respuesta = conRazon(429, 'TooManyRequests', { 'retry-after': '120' });
  const r429 = await enviarApns({ endpoint: `apns:${token}` }, n, cfg, { fetch: f, ahora });
  check(r429.estado === 429 && r429.esperar === 120 && !r429.caducada && !r429.config, 'si Apple pide esperar, se reintenta luego');
  const malo = await enviarApns({ endpoint: 'apns:zz' }, n, cfg, { fetch: f, ahora });
  check(!malo.ok && malo.caducada && peticiones.length === 8, 'un token raro ni se intenta');
}

console.log('Con los navegadores, en la misma pasada (envio.js)');
{
  olvidarJwtApns();
  // Un navegador «de verdad» para que el envío web funcione (claves VAPID y de navegador de mentira, como en envio.test)
  const ecdh = nodeCrypto.createECDH('prime256v1'); ecdh.generateKeys();
  const b64 = (b) => Buffer.from(b).toString('base64url');
  const vapidPar = nodeCrypto.createECDH('prime256v1'); vapidPar.generateKeys();
  const vapid = { VAPID_PUBLICA: b64(vapidPar.getPublicKey()), VAPID_PRIVADA: b64(Buffer.concat([Buffer.alloc(32), vapidPar.getPrivateKey()]).subarray(-32)), AVISOS_CONTACTO: 'mailto:avisos@fbe.test' };
  const navegador = { id: 's-web', endpoint: 'https://fcm.googleapis.com/fcm/send/abc', p256dh: b64(ecdh.getPublicKey()), auth: b64(nodeCrypto.randomBytes(16)), vapid: null, fallos: 0 };
  const iphone = { id: 's-ios', endpoint: `apns:${token}`, p256dh: null, auth: null, vapid: null, fallos: 0 };
  const iphoneViejo = { id: 's-ios-viejo', endpoint: `apns:${'b2'.repeat(32)}`, p256dh: null, auth: null, vapid: null, fallos: 0 };
  const caduca = new Date(Date.now() + 864e5).toISOString();
  const lote = () => [
    { id: 'n1', usuario_id: 'u1', tipo: 'respuesta', titulo: 'Te han respondido', cuerpo: 'Hola', url: '#mensajes', caduca_en: caduca, email: null, suscripciones: [navegador, iphone, iphoneViejo] },
  ];
  const resultados = [];
  const db = { async rpc(nombre, args) { if (nombre === 'notificaciones_por_enviar') return lote(); if (nombre === 'notificaciones_resultado') resultados.push(args.p_resultado || args); return 0; } };
  const llamadas = [];
  const f = async (url, op) => {
    llamadas.push(url);
    if (url.includes('b2b2')) return new Response('{"reason":"Unregistered"}', { status: 410 });
    return new Response('', { status: url.startsWith('https://api.push.apple.com') ? 200 : 201 });
  };
  await enviarPendientes({ env: { ...vapid, ...env }, db, fetch: f, recordatorios: false });
  const res = resultados[0] || {};
  check(llamadas.some((u) => u.startsWith('https://fcm.googleapis.com/')) && llamadas.includes(`https://api.push.apple.com/3/device/${token}`), 'el mismo aviso va al navegador (Web Push) y al iPhone (APNs)');
  check((res.enviadas || []).some((x) => x.id === 'n1' && x.canal === 'push') && (res.suscripciones_ok || []).includes('s-ios'), 'y queda como enviado');
  check((res.suscripciones_caducadas || []).includes('s-ios-viejo') && !(res.suscripciones_caducadas || []).includes('s-ios'), 'el iPhone que ya no tiene la app se borra; el bueno, no');
  // Sin las claves de Apple: a los iPhone no se manda nada y no se borran
  resultados.length = 0; llamadas.length = 0;
  await enviarPendientes({ env: { ...vapid }, db, fetch: f, recordatorios: false });
  const sin = resultados[0] || {};
  check(!llamadas.some((u) => u.includes('push.apple.com/3/device')) && !(sin.suscripciones_caducadas || []).some((x) => x.startsWith('s-ios')), 'sin las claves de Apple, a los iPhone no se manda nada y sus tokens se quedan');
}

console.log('La migración 112 en la base (PGlite)');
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
  check(true, 'se aplica dos veces seguidas sin romper nada (sobre la 111)');
  await como(ua);
  await q('select public.registrar_iphone_push($1, null, null)', [token.toUpperCase()]);
  await su();
  const filas = await q('select usuario_id, endpoint, p256dh, auth, dispositivo from public.suscripciones_push');
  check(filas.length === 1 && filas[0].endpoint === `apns:${token}` && filas[0].p256dh === null && filas[0].usuario_id === ua && filas[0].dispositivo === 'iPhone · app', 'un iPhone se apunta con «apns:» y su token (en minúsculas), sin claves de navegador');
  await como(ub);
  await q('select public.registrar_iphone_push($1)', [token]);
  await su();
  check((await q('select usuario_id from public.suscripciones_push'))[0].usuario_id === ub && (await q('select count(*)::int as n from public.suscripciones_push'))[0].n === 1, 'si en ese iPhone entra otra cuenta, el token pasa a ella (nadie recibe lo de otro)');
  const nuevo = 'c3'.repeat(32);
  await como(ub);
  await q('select public.registrar_iphone_push($1, $2)', [nuevo, token]);
  await su();
  const deB = await q('select endpoint from public.suscripciones_push where usuario_id = $1', [ub]);
  check(deB.length === 1 && deB[0].endpoint === `apns:${nuevo}`, 'si Apple le cambia el token, el viejo se quita');
  await como(ua);
  check(await falla('select public.registrar_iphone_push($1)', ['no-es-un-token']) && await falla('select public.registrar_iphone_push($1)', ['ab'.repeat(10)]), 'un token raro no entra');
  await como(sinFicha);
  check(await falla('select public.registrar_iphone_push($1)', ['d4'.repeat(32)]), 'una cuenta sin ficha no puede activar avisos');
  await como(coach);
  check(!(await falla('select public.registrar_iphone_push($1)', ['e5'.repeat(32)])), 'el coach, sí');
  await su();
  check(await falla(`insert into public.suscripciones_push (usuario_id, endpoint, p256dh, auth) values ($1, 'https://evil.test/x', null, null)`, [ua])
    && await falla(`insert into public.suscripciones_push (usuario_id, endpoint, p256dh, auth) values ($1, 'apns:${'f6'.repeat(32)}', 'B${'a'.repeat(86)}', '${'a'.repeat(22)}')`, [ua])
    && await falla(`insert into public.suscripciones_push (usuario_id, endpoint, p256dh, auth) values ($1, 'https://fcm.googleapis.com/fcm/send/x', null, null)`, [ua]),
    'la base sigue sin aceptar otras direcciones, ni un iPhone con claves de navegador, ni un navegador sin ellas');
  // El aviso de prueba ya le llega al iPhone (la cola lo da con su token)
  await como(ub);
  check((await q('select public.probar_notificacion() as r'))[0].r === 'ok', '«Enviarme una de prueba» funciona con solo un iPhone');
  await su();
  await db.exec('set role service_role');
  const cola = await q('select * from public.notificaciones_por_enviar(10, false)');
  await su();
  const suya = cola.find((n) => n.usuario_id === ub);
  check(suya && suya.suscripciones.some((s) => s.endpoint === `apns:${nuevo}` && s.p256dh === null), 'y la cola se la da a la función con su token, para mandarla por Apple');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
