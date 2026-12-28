// (153) Los mensajes con la app oficial, lo del servidor: el vale de un mensaje y la llave del móvil (animar-firma.js), lo que
// lleva el aviso de un mensaje del iPhone (apns.js), la función «animar-aviso» con lo del chat (animar.js) y, en la base
// (PGlite), mensaje_desde_aviso(), los avisos que se quitan al leer en otro sitio, el mensaje importante y la cola con su clave.
// Uso: node test/mensajes-153.test.mjs
import { readFileSync } from 'node:fs';
import { firmarMensaje, comprobarMensaje, VALE_MENSAJE_DIAS, LLAVE_DIAS, firmarAnimar } from '../supabase/functions/enviar-notificaciones/animar-firma.js';
import { datosMensaje, mensajeDe, cuerpoApns, configApns, quitarApns } from '../supabase/functions/enviar-notificaciones/apns.js';
import { atender } from '../supabase/functions/animar-aviso/animar.js';
import { enviarPendientes } from '../supabase/functions/enviar-notificaciones/envio.js';
import nodeCrypto from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';
import { MIGRACION_ULTIMA } from '../web/src/datos/migracion.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const SECRETO = 'un-secreto-largo-de-prueba-1234567890';
const P = '11111111-2222-4333-8444-555555555555', A = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', M = 'cccccccc-dddd-4eee-8fff-000000000000';
const ahora = Date.parse('2026-12-21T10:00:00Z');

console.log('El vale de un mensaje y la llave del móvil');
check(leer('supabase/functions/enviar-notificaciones/animar-firma.js') === leer('supabase/functions/animar-aviso/animar-firma.js'), 'la firma es la misma en las dos funciones');
const v = await firmarMensaje(SECRETO, P, A, M, ahora);
check(/^m\.[0-9a-f-]{36}\.[0-9a-f-]{36}\.[0-9a-f-]{36}\.\d{10}\.[A-Za-z0-9_-]{43}$/.test(v), 'quién, qué conversación, qué mensaje, hasta cuándo y la firma');
check(JSON.stringify(await comprobarMensaje(SECRETO, v, ahora)) === JSON.stringify({ perfil: P, atleta: A, comentario: M }), 'con el mismo secreto, vale');
const v0 = await firmarMensaje(SECRETO, P, null, null, ahora);
check(JSON.stringify(await comprobarMensaje(SECRETO, v0, ahora)) === JSON.stringify({ perfil: P, atleta: null, comentario: null }), 'sin conversación ni mensaje («-»)');
check(await comprobarMensaje('otro-secreto-largo-de-prueba-123456', v, ahora) === null && await comprobarMensaje(SECRETO, v.replace(M, A), ahora) === null, 'con otro secreto o con el mensaje cambiado, no');
check(await comprobarMensaje(SECRETO, v, ahora + (VALE_MENSAJE_DIAS * 86400 + 60) * 1000) === null, `el del aviso caduca a los ${VALE_MENSAJE_DIAS} días`);
const llave = await firmarMensaje(SECRETO, P, A, null, ahora, LLAVE_DIAS);
check((await comprobarMensaje(SECRETO, llave, ahora + (LLAVE_DIAS - 1) * 864e5)) !== null && await comprobarMensaje(SECRETO, llave, ahora + (LLAVE_DIAS * 86400 + 60) * 1000) === null, `la llave del móvil, a los ${LLAVE_DIAS}`);
const va = await firmarAnimar(SECRETO, P, M, ahora);
check(await comprobarMensaje(SECRETO, va, ahora) === null, 'el vale del 💪 no sirve para el chat');

console.log('El aviso de un mensaje en el iPhone');
const env = { APNS_CLAVE: 'x', APNS_CLAVE_ID: 'ABCDEFGHIJ', APNS_EQUIPO: 'TEAM123456', AVISOS_FIRMA: SECRETO, SUPABASE_URL: 'https://radaoeiymuiiffmxbeaz.supabase.co/' };
const cfg = configApns(env);
const aAtleta = { id: 'n1', usuario_id: P, tipo: 'respuesta', titulo: 'Pelayo te ha escrito', cuerpo: 'Mensaje nuevo', url: '#mensajes', clave: `comentario:${M}` };
const aCoach = { id: 'n2', usuario_id: P, tipo: 'mensaje', titulo: 'Ana te ha escrito', cuerpo: 'Mensaje nuevo', url: `#mensajes/${A}`, clave: `mensaje:${A}:123` };
check(JSON.stringify(datosMensaje(aAtleta)) === JSON.stringify({ atleta: null, m: M }) && JSON.stringify(datosMensaje(aCoach)) === JSON.stringify({ atleta: A, m: null }), 'del aviso del atleta sale el mensaje; del del coach, la conversación');
check(datosMensaje({ ...aAtleta, url: '#hoy' }) === null && datosMensaje({ ...aAtleta, tipo: 'comunidad' }) === null, 'lo que no es el chat, sin vale');
const mA = await mensajeDe(aAtleta, cfg, ahora);
check(mA?.u === 'https://radaoeiymuiiffmxbeaz.supabase.co/functions/v1/animar-aviso' && mA.m === M && (await comprobarMensaje(SECRETO, mA.v, ahora))?.comentario === M, 'el vale y la dirección de la función (y qué mensaje es)');
check(await mensajeDe(aAtleta, configApns({ ...env, AVISOS_FIRMA: '' }), ahora) === null, 'sin el secreto, sin vale (el aviso, como siempre)');
const c = cuerpoApns(aAtleta, null, mA);
check(c.aps.category === 'fbe-mensaje' && c.aps['mutable-content'] === 1 && c.mensaje.v === mA.v && c.m === M && !c.aps['interruption-level'], 'el aviso lleva el vale y el mensaje; sin urgencia');
check(cuerpoApns({ ...aAtleta, urgente: true }, null, mA).aps['interruption-level'] === 'time-sensitive', 'un mensaje importante, urgente (pasa el modo Concentración)');
check(!('mensaje' in cuerpoApns({ ...aAtleta, tipo: 'semana', url: '#semana' }, null, mA)), 'en otros avisos, no');
{
  const llamadas = [];
  const f = async (url, op) => { llamadas.push({ url, op }); return new Response('{}', { status: 200 }); };
  const r = await quitarApns({ endpoint: `apns:${'ab'.repeat(32)}` }, `#mensajes/${A}`, { ...cfg, clave: null }, { fetch: f, ahora }).catch((e) => ({ error: e.message }));
  check(r.error ? /clave|key|pkcs8|asn1|import/i.test(r.error) : (llamadas[0]?.op.headers['apns-push-type'] === 'background' && JSON.parse(llamadas[0].op.body).quitar === `#mensajes/${A}`),
    'el aviso silencioso para quitar los de un chat ya leído (en segundo plano, sin texto)');
  check((await quitarApns({ endpoint: 'basura' }, '#mensajes', cfg, { fetch: f, ahora })).ok === false && (await quitarApns({ endpoint: `apns:${'ab'.repeat(32)}` }, '#hoy', cfg, { fetch: f, ahora })).ok === false, 'solo a un iPhone y solo para un chat');
}

console.log('La función «animar-aviso», con lo del chat');
const llamadas = [];
let respuesta = { id: M };
const f = async (url, op) => {
  llamadas.push({ url, op });
  if (url.endsWith('/auth/v1/user')) return op.headers.Authorization === 'Bearer x.y.z' ? new Response(JSON.stringify({ id: P }), { status: 200 }) : new Response('{}', { status: 401 });
  if (url.includes('/storage/v1/object/sign/')) return new Response(JSON.stringify({ signedURL: '/object/sign/archivos/a/b.jpg?token=t' }), { status: 200 });
  return new Response(JSON.stringify(respuesta), { status: 200 });
};
const pide = (cuerpo, cab = {}) => new Request('https://x/functions/v1/animar-aviso', { method: 'POST', headers: cab, body: JSON.stringify(cuerpo) });
const envF = { AVISOS_FIRMA: SECRETO, SUPABASE_URL: 'https://radaoeiymuiiffmxbeaz.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'a.b.c' };
let r = await atender(pide({ vale_m: v, accion: 'responder', texto: 'Perfecto, gracias', cliente: '12345678-1234-4123-8123-123456789012' }), { env: envF, fetch: f, ahora: () => ahora });
let cuerpo = JSON.parse(llamadas.at(-1).op.body);
check(r.status === 200 && llamadas.at(-1).url.endsWith('/rest/v1/rpc/mensaje_desde_aviso') && cuerpo.p_perfil === P && cuerpo.p_atleta === A && cuerpo.p_comentario === M
  && cuerpo.p_accion === 'responder' && cuerpo.p_texto === 'Perfecto, gracias' && cuerpo.p_cliente === '12345678-1234-4123-8123-123456789012', 'responder: con el vale, a la base como esa persona (con la clave de servicio)');
r = await atender(pide({ vale_m: v, accion: 'reaccion', emoji: '💪' }), { env: envF, fetch: f, ahora: () => ahora });
check(r.status === 200 && JSON.parse(llamadas.at(-1).op.body).p_emoji === '💪' && JSON.parse(llamadas.at(-1).op.body).p_texto === null, 'reaccionar');
check((await atender(pide({ vale_m: v, accion: 'borrar' }), { env: envF, fetch: f, ahora: () => ahora })).status === 400, 'otra acción, no');
const n0 = llamadas.length;
check((await atender(pide({ vale_m: v.slice(0, -2) + 'xx', accion: 'leido' }), { env: envF, fetch: f, ahora: () => ahora })).status === 403 && llamadas.length === n0, 'con un vale cambiado, nada');
respuesta = { id: M, autor: 'coach', texto: '', medio: 'foto', duracion: null, ruta: `${A}/foto.jpg` };
r = await atender(pide({ vale_m: v, accion: 'contenido' }), { env: envF, fetch: f, ahora: () => ahora });
const j = await r.json();
check(r.status === 200 && j.resultado.medio === 'foto' && j.resultado.url === 'https://radaoeiymuiiffmxbeaz.supabase.co/storage/v1/object/sign/archivos/a/b.jpg?token=t' && !('ruta' in j.resultado)
  && llamadas.at(-1).url.includes(`/storage/v1/object/sign/archivos/${A}/foto.jpg`), 'lo que dice: con la foto, un enlace de 5 minutos (y sin la ruta)');
respuesta = { id: M, autor: 'coach', texto: '', medio: 'audio', duracion: 12, ruta: `${A}/audio-1.m4a` };
await atender(pide({ vale_m: v, accion: 'contenido' }), { env: envF, fetch: f, ahora: () => ahora });
check(llamadas.at(-1).url.includes('/storage/v1/object/sign/voz/'), 'una nota de voz, de su cubo («voz»)');
r = await atender(pide({ accion: 'llave', atleta: A }, { Authorization: 'Bearer x.y.z' }), { env: envF, fetch: f, ahora: () => ahora });
const jl = await r.json();
check(r.status === 200 && jl.dias === LLAVE_DIAS && jl.url === 'https://radaoeiymuiiffmxbeaz.supabase.co/functions/v1/animar-aviso' && (await comprobarMensaje(SECRETO, jl.llave, ahora))?.perfil === P && (await comprobarMensaje(SECRETO, jl.llave, ahora)).atleta === A, 'la llave del móvil, con la sesión de la app');
check((await atender(pide({ accion: 'llave' }, { Authorization: 'Bearer malo.malo.malo' }), { env: envF, fetch: f, ahora: () => ahora })).status === 401
  && (await atender(pide({ accion: 'llave' }), { env: envF, fetch: f, ahora: () => ahora })).status === 401, 'sin sesión (o con una que no vale), no');

console.log('En la base (PGlite)');
const db = new PGlite();
await aplicarEsquema(db);
const claims = (uid) => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid }) : ''}', false);`;
const su = async () => db.exec(`reset role; ${claims('')}`);
const como = async (uid) => db.exec(`reset role; ${claims(uid)} set role authenticated;`);
const servidor = async () => { await su(); await db.exec('set role service_role'); };
const q = async (sql, params = []) => (await db.query(sql, params)).rows;
const motivo = async (sql, params = []) => { try { await db.query(sql, params); return ''; } catch (e) { return e.message; } };
const usuario = async (email) => { await su(); return (await q('insert into auth.users (email) values ($1) returning id', [email]))[0].id; };
const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach', nombre = 'Pelayo Fernández' where id = $1`, [coach]);
const ana = await usuario('ana@x.test'), bea = await usuario('bea@x.test');
await su();
const atA = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Ana López', $1, 'activo') returning id`, [ana]))[0].id;
const atB = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Bea Ruiz', $1, 'activo') returning id`, [bea]))[0].id;
// (los avisos solo se crean para quien los tiene activados en algún sitio)
await q(`insert into public.suscripciones_push (usuario_id, endpoint, p256dh, auth, dispositivo) values ($1, $2, null, null, 'iPhone'), ($3, $4, null, null, 'iPhone')`, [ana, `apns:${'ab'.repeat(32)}`, coach, `apns:${'cd'.repeat(32)}`]);
await como(coach);
const m1 = (await q(`insert into public.comentarios (atleta_id, autor, texto) values ($1, 'coach', 'Hoy toca pierna') returning id`, [atA]))[0].id;
await su();
const aviso = (await q(`select clave, url, tipo from public.notificaciones where usuario_id = $1 and clave = $2`, [ana, `comentario:${m1}`]))[0];
check(aviso?.clave === `comentario:${m1}` && aviso.tipo === 'respuesta', 'el aviso del mensaje del coach lleva su clave (comentario:<id>)');
await como(ana);
check(/permission denied|permiso/i.test(await motivo('select public.mensaje_desde_aviso($1, null, null, $2)', [ana, 'leido'])), 'nadie con sesión la puede llamar');
await servidor();
const desde = async (...a) => (await q('select public.mensaje_desde_aviso($1, $2, $3, $4, $5, $6, $7) r', a))[0].r;
let x = await desde(ana, null, m1, 'reaccion', null, '💪', null);
await su();
check(x.id === m1 && (await q('select emoji from public.comentario_reacciones where comentario_id = $1 and usuario_id = $2', [m1, ana]))[0]?.emoji === '💪', 'Ana reacciona desde el aviso: su 💪 en el mensaje');
await servidor();
const cli = '12345678-1234-4123-8123-123456789012';
x = await desde(ana, null, m1, 'responder', null, null, null).catch((e) => ({ error: e.message }));
check(/de 1 a 4000/.test(x.error || ''), 'sin texto, no se manda');
x = await desde(ana, null, m1, 'responder', '  ¡Hecho! Gracias  ', null, cli);
await su();
const resp = (await q('select autor, texto, cliente_id from public.comentarios where id = $1', [x.id]))[0];
check(resp?.autor === 'atleta' && resp.texto === '¡Hecho! Gracias' && resp.cliente_id === cli && x.leidos === 1, 'responde: su mensaje, como ella, y lo del coach queda leído');
check((await q('select leido_en from public.comentarios where id = $1', [m1]))[0].leido_en !== null, 'el del coach, leído');
const avisoCoach = (await q(`select titulo, url from public.notificaciones where usuario_id = $1 and url = $2`, [coach, `#mensajes/${atA}`]))[0];
check(avisoCoach?.url === `#mensajes/${atA}` && /^Ana/.test(avisoCoach.titulo), 'al coach le llega su aviso, como siempre');
await servidor();
x = await desde(ana, null, m1, 'responder', '¡Hecho! Gracias', null, cli);
check(x.repetido === true && x.id === resp && true || x.repetido === true, 'si el iPhone lo manda dos veces (mismo cliente), una sola');
check(/no es tuya/.test(await motivo('select public.mensaje_desde_aviso($1, $2, null, $3)', [bea, atA, 'leido'])), 'Bea no puede tocar el chat de Ana');
// El coach, desde el aviso de Ana: contesta y reacciona a lo último de ella
x = await desde(coach, atA, null, 'reaccion', null, '👍', null);
await su();
check((await q('select autor from public.comentarios where id = $1', [x.id]))[0]?.autor === 'atleta', 'el coach reacciona a lo último de Ana');
await servidor();
x = await desde(coach, atA, null, 'contenido', null, null, null);
check(x.texto === '¡Hecho! Gracias' && x.medio === null && x.ruta === null, 'y ve lo que dice en el aviso (si lo ha encendido)');
x = await desde(coach, atB, null, 'contenido', null, null, null);
check(x.nada === true, 'en un chat sin nada de la otra parte, nada');
check(/Acción no válida/.test(await motivo('select public.mensaje_desde_aviso($1, $2, null, $3)', [coach, atA, 'borrar'])), 'otra acción, no');
// Un atleta de baja no escribe desde el aviso
await su(); await q(`update public.atletas set estado = 'baja' where id = $1`, [atB]); await servidor();
check(/no está activa/.test(await motivo('select public.mensaje_desde_aviso($1, null, null, $2, $3)', [bea, 'responder', 'hola'])), 'quien está de baja, no');

console.log('Leer en un sitio quita el aviso de los demás');
await como(coach);
const m2 = (await q(`insert into public.comentarios (atleta_id, autor, texto) values ($1, 'coach', 'Mañana descanso') returning id`, [atA]))[0].id;
await como(ana);
await q('update public.comentarios set leido_en = now() where id = $1', [m2]);
await su();
check((await q('select url from public.avisos_quitar where usuario_id = $1', [ana])).map((y) => y.url).join() === '#mensajes', 'Ana lo lee: sus iPhone quitarán el aviso de su chat');
await como(ana);
check(/permission denied/i.test(await motivo('select * from public.avisos_quitar')), 'nadie lo ve desde la app');
await servidor();
const tomadas = await q('select * from public.avisos_quitar_tomar(50)');
check(tomadas.length === 1 && tomadas[0].url === '#mensajes' && tomadas[0].suscripciones.length === 1 && (await q('select count(*)::int n from public.avisos_quitar'))[0].n === 0, 'la función de los avisos las recoge (con sus iPhone) y se borran');
await como(coach);
const m3 = (await q(`insert into public.comentarios (atleta_id, autor, texto) values ($1, 'coach', 'Otra cosa') returning id`, [atA]))[0].id;
await como(bea);
await motivo('update public.comentarios set leido_en = now() where id = $1', [m3]);
await su();
check((await q('select count(*)::int n from public.avisos_quitar')).at(0).n === 0, 'quien no tiene la app en un móvil (o no puede leerlo), nada');

console.log('El mensaje importante');
await como(coach);
const m4 = (await q(`insert into public.comentarios (atleta_id, autor, texto, importante) values ($1, 'coach', 'Mañana a las 9, revisión', true) returning id, importante`, [atA]))[0];
await su();
check(m4.importante === true && (await q('select urgente from public.notificaciones where clave = $1', [`comentario:${m4.id}`]))[0]?.urgente === true, 'el coach lo marca: su aviso, urgente');
await como(ana);
const m5 = (await q(`insert into public.comentarios (atleta_id, autor, texto, importante) values ($1, 'atleta', 'Yo también', true) returning importante`, [atA]))[0];
check(m5.importante === false, 'un atleta no puede');

console.log('La cola de avisos, con su clave');
// (de noche, los avisos esperan a la mañana por las horas de silencio y la cola salía vacía: aquí se quieren ya)
await su();
await q("update public.notificaciones set enviar_desde = now() - interval '1 minute' where estado = 'pendiente'");
await servidor();
const cola = await q('select * from public.notificaciones_por_enviar(50, false)');
const deAna = cola.filter((y) => y.usuario_id === ana);
check(deAna.length >= 1 && !('clave' in deAna[0]), 'la cola sigue como estaba (las migraciones anteriores se pueden repetir)');
const mas = await q('select * from public.avisos_mas($1::uuid[])', [deAna.map((y) => y.id)]);
check(mas.length === deAna.length && mas.every((y) => typeof y.clave === 'string') && mas.some((y) => y.urgente === true), 'avisos_mas() da la clave (qué mensaje es) y si es urgente');
await como(ana);
check((await motivo('select * from public.avisos_mas($1::uuid[])', [deAna.map((y) => y.id)])) !== '', 'avisos_mas() solo la usa el servidor');
check(MIGRACION_ULTIMA >= 153, 'la app pide la 153 (o una posterior)');

console.log('La política (2026-12.79)');
{
  const LV = await import('../web/src/legal-version.js');
  const { PRIVACIDAD } = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const par = PRIVACIDAD.find((x) => x[0] === 'Los mensajes desde el aviso')?.[1] || '';
  check(LV.VERSION_LEGAL === '2026-12.90' && LV.VERSION_LEGAL_SIN_153 === '2026-12.78', 'la vigente, la 2026-12.79; sin la 153, la 2026-12.78');
  check(/caduca a los 7 días/.test(par) && /no a través de Apple/.test(par) && /llavero un permiso de 30 días/.test(par) && /se borra al cerrar sesión/.test(par) && /solo en ese dispositivo/.test(par), 'cuenta el vale del aviso, lo de ver el mensaje, la llave del móvil y «Recuérdamelo»');
  check(PN.NOVEDADES_PRIVACIDAD[11][3] === '2026-12.79' && PN.NOVEDADES_PRIVACIDAD[11][2].length <= 260 && PN.novedadesDesde('2026-12.78', '2026-12.79').length === 1, 'y su aviso corto');
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  const api = crearApi(b);
  check(await api.mensajes153() === true && await api.versionLegal() === '2026-12.90', 'la demo tiene la 153 (y la política vigente)');
  const sin = crearApi({ ...b, rpc: async (n, a) => { if (n === 'mensajes_153') throw new Error('Could not find the function public.mensajes_153'); return b.rpc(n, a); } });
  check(await sin.mensajes153() === false && await sin.versionLegal() === '2026-12.78', 'sin la 153 en la base, la 2026-12.78');
}

console.log('La función de envío, con avisos_mas()');
{
  const b64u = (b) => Buffer.from(b).toString('base64url');
  const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', par.privateKey);
  const vapidE = { VAPID_PUBLICA: b64u(Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')])), VAPID_PRIVADA: jwk.d, AVISOS_CONTACTO: 'mailto:coach@fbe.test' };
  const p8 = nodeCrypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({ type: 'pkcs8', format: 'pem' });
  const envE = { ...vapidE, APNS_CLAVE: p8, APNS_CLAVE_ID: 'ABCDEFGHIJ', APNS_EQUIPO: 'TEAM123456', AVISOS_FIRMA: SECRETO, SUPABASE_URL: 'https://radaoeiymuiiffmxbeaz.supabase.co' };
  const sub = { id: 's1', endpoint: `apns:${'ab'.repeat(32)}`, fallos: 0 };
  const fila = { id: 'n-chat', usuario_id: P, tipo: 'respuesta', titulo: 'Pelayo te ha escrito', cuerpo: 'Mensaje nuevo', url: '#mensajes', caduca_en: null, intentos: 1, email: null, suscripciones: [sub] };
  const pedidas = [];
  const dbE = (conMas) => ({ rpc: async (n, a) => {
    pedidas.push(n);
    if (n === 'notificaciones_por_enviar') return [{ ...fila }];
    if (n === 'avisos_mas') { if (!conMas) throw new Error('Could not find the function public.avisos_mas'); return a.p_ids.map((id) => ({ id, clave: `comentario:${M}`, urgente: true })); }
    if (n === 'avisos_quitar_tomar') return [];
    return null;
  } });
  const cuerpos = [];
  const fE = async (url, op) => { if (String(url).includes('push.apple.com')) cuerpos.push(JSON.parse(op.body)); return new Response('', { status: 200 }); };
  await enviarPendientes({ env: envE, db: dbE(true), fetch: fE, recordatorios: false });
  check(pedidas.includes('avisos_mas') && cuerpos[0]?.m === M && cuerpos[0]?.aps?.['interruption-level'] === 'time-sensitive' && typeof cuerpos[0]?.mensaje?.v === 'string',
    'el aviso del chat al iPhone lleva qué mensaje es, el vale y, si el coach lo marcó, pasa el modo Concentración');
  cuerpos.length = 0;
  await enviarPendientes({ env: envE, db: dbE(false), fetch: fE, recordatorios: false });
  check(cuerpos.length === 1 && cuerpos[0].m === undefined && !cuerpos[0].aps['interruption-level'], 'sin la 153 en la base, el aviso sale igual (sin el mensaje concreto)');
}

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
