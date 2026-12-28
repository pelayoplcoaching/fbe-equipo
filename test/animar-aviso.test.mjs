// (iPhone 1.0.9, 20/12/2026; migración 144) Animar desde el aviso: el vale firmado (animar-firma.js), el botón y el vale en el aviso
// del iPhone (apns.js), la función «animar-aviso» (animar.js) y, en la base (PGlite), comunidad_reaccion_desde_aviso().
// Uso: node test/animar-aviso.test.mjs
import { readFileSync } from 'node:fs';
import { firmarAnimar, comprobarAnimar, VALE_DIAS } from '../supabase/functions/enviar-notificaciones/animar-firma.js';
import { postDeAnimar, animarDe, cuerpoApns, configApns } from '../supabase/functions/enviar-notificaciones/apns.js';
import { atender } from '../supabase/functions/animar-aviso/animar.js';
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';
import { generarFuncionPanel } from '../scripts/funcion-panel.mjs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const SECRETO = 'un-secreto-largo-de-prueba-1234567890';
const P = '11111111-2222-4333-8444-555555555555', O = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

console.log('El vale');
check(leer('supabase/functions/enviar-notificaciones/animar-firma.js') === leer('supabase/functions/animar-aviso/animar-firma.js'), 'la firma es la misma en las dos funciones');
const ahora = Date.parse('2026-12-21T10:00:00Z');
const vale = await firmarAnimar(SECRETO, P, O, ahora);
check(/^[0-9a-f-]{36}\.[0-9a-f-]{36}\.\d{10}\.[A-Za-z0-9_-]{43}$/.test(vale), 'quién, qué publicación, hasta cuándo y la firma');
check(JSON.stringify(await comprobarAnimar(SECRETO, vale, ahora)) === JSON.stringify({ perfil: P, post: O }), 'con el mismo secreto, vale');
check(await comprobarAnimar('otro-secreto-largo-de-prueba-123456', vale, ahora) === null, 'con otro secreto, no');
check(await comprobarAnimar(SECRETO, vale.replace(O, '99999999-bbbb-4ccc-8ddd-eeeeeeeeeeee'), ahora) === null, 'si se cambia la publicación, no');
check(await comprobarAnimar(SECRETO, vale, ahora + (VALE_DIAS * 86400 + 60) * 1000) === null && (await comprobarAnimar(SECRETO, vale, ahora + (VALE_DIAS - 1) * 864e5)) !== null, `caduca a los ${VALE_DIAS} días`);
check(await firmarAnimar('corto', P, O) === null && await firmarAnimar(SECRETO, 'x', O) === null && await comprobarAnimar(SECRETO, 'basura') === null, 'sin secreto largo o con datos raros, nada');

console.log('El aviso del iPhone');
const nPost = { id: 'n1', usuario_id: P, tipo: 'comunidad', titulo: 'Rubén M. ha publicado en el equipo', cuerpo: 'Hoy pierna', url: `#equipo/${O}` };
const nAviso = { ...nPost, titulo: 'Pelayo ha publicado un aviso en el equipo' };
check(postDeAnimar(nPost) === O && postDeAnimar(nAviso) === O, 'lleva el botón lo que publica alguien de «Mis personas» y un aviso del coach');
check(postDeAnimar({ ...nPost, titulo: 'Rubén M. ha comentado tu publicación' }) === null && postDeAnimar({ ...nPost, url: '#equipo' }) === null && postDeAnimar({ ...nPost, tipo: 'mensaje' }) === null,
  'lo demás, sin botón (comentarios a lo tuyo, sin publicación, otros tipos)');
const env = { APNS_CLAVE: 'x', APNS_CLAVE_ID: 'ABCDEFGHIJ', APNS_EQUIPO: 'TEAM123456', AVISOS_FIRMA: SECRETO, SUPABASE_URL: 'https://radaoeiymuiiffmxbeaz.supabase.co/' };
const cfg = configApns(env);
const a = await animarDe(nPost, cfg, ahora);
check(a?.u === 'https://radaoeiymuiiffmxbeaz.supabase.co/functions/v1/animar-aviso' && (await comprobarAnimar(SECRETO, a.v, ahora))?.post === O, 'el vale y la dirección de la función');
check(await animarDe(nPost, configApns({ ...env, AVISOS_FIRMA: '' }), ahora) === null && await animarDe({ ...nPost, usuario_id: null }, cfg, ahora) === null, 'sin el secreto (o sin saber de quién es), sin botón');
const c1 = cuerpoApns(nPost, a), c0 = cuerpoApns(nPost);
check(c1.aps.category === 'fbe-animar' && c1.animar.v === a.v && !('category' in c0.aps) && !('animar' in c0), 'con el vale, la categoría «fbe-animar»; sin él, como siempre');
check(cuerpoApns({ ...nPost, tipo: 'sesion_hoy' }, a).aps.category === 'fbe-sesion' && !('animar' in cuerpoApns({ ...nPost, tipo: 'sesion_hoy' }, a)), 'no pisa los botones de otros avisos');

console.log('La función «animar-aviso»');
const llamadas = [];
const f = async (url, op) => { llamadas.push({ url, op }); return new Response(JSON.stringify('ok'), { status: 200 }); };
const pide = (cuerpo, metodo = 'POST') => new Request('https://x/functions/v1/animar-aviso', { method: metodo, ...(metodo === 'POST' ? { body: JSON.stringify(cuerpo) } : {}) });
const envF = { AVISOS_FIRMA: SECRETO, SUPABASE_URL: 'https://radaoeiymuiiffmxbeaz.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'a.b.c' };
let r = await atender(pide({ vale }), { env: envF, fetch: f, ahora: () => ahora });
check(r.status === 200 && llamadas.length === 1 && llamadas[0].url.endsWith('/rest/v1/rpc/comunidad_reaccion_desde_aviso')
  && JSON.parse(llamadas[0].op.body).p_perfil === P && JSON.parse(llamadas[0].op.body).p_post === O && llamadas[0].op.headers.Authorization === 'Bearer a.b.c', 'con un vale bueno, pone el 💪 con la clave de servicio');
r = await atender(pide({ vale: vale.slice(0, -2) + 'xx' }), { env: envF, fetch: f, ahora: () => ahora });
check(r.status === 403 && llamadas.length === 1, 'con un vale cambiado, nada');
check((await atender(pide(null, 'GET'), { env: envF, fetch: f })).status === 405 && (await atender(pide({ vale }), { env: { ...envF, AVISOS_FIRMA: '' }, fetch: f })).status === 500, 'solo POST, y sin secreto no hace nada');

{
  const panel = leer('supabase/animar-aviso-panel.ts');
  check(panel === await generarFuncionPanel('animar-aviso') && /desactiva «Verify JWT»/.test(panel) && /AVISOS_FIRMA/.test(panel) && /Deno\.serve/.test(panel) && !/\bimport\b/.test(panel.split('\n').filter((l) => !l.startsWith('//')).join('\n')), 'en un solo archivo para el panel de Supabase, al día y diciendo cómo desplegarla');
}

// (28/12/2026) La llave la pide la app desde su navegador interno, que pregunta antes (OPTIONS) si puede: la función contestaba
// 405 y ningún iPhone llegaba a tener su llave (45 intentos en un día, ninguno con respuesta)
console.log('La app puede llamarla desde su navegador (CORS)');
{
  const env = { AVISOS_FIRMA: 'una-frase-larga-de-prueba', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'a.b.c' };
  const u = 'https://x.supabase.co/functions/v1/animar-aviso';
  const pre = await atender(new Request(u, { method: 'OPTIONS', headers: { origin: 'https://localhost', 'access-control-request-method': 'POST', 'access-control-request-headers': 'authorization,apikey,content-type,x-client-info' } }), { env });
  const deja = (pre.headers.get('access-control-allow-headers') || '').toLowerCase();
  check(pre.status === 204 && pre.headers.get('access-control-allow-origin') === '*' && ['authorization', 'apikey', 'content-type', 'x-client-info'].every((h) => deja.includes(h)) && /POST/.test(pre.headers.get('access-control-allow-methods') || ''), 'la pregunta de antes (OPTIONS) se contesta que sí');
  const uid = '11111111-1111-4111-8111-111111111111';
  const r = await atender(new Request(u, { method: 'POST', headers: { authorization: 'Bearer a.b.c', 'content-type': 'application/json', origin: 'https://localhost' }, body: JSON.stringify({ accion: 'llave' }) }), { env, fetch: async () => new Response(JSON.stringify({ id: uid }), { status: 200 }) });
  const d = await r.json();
  check(r.status === 200 && String(d.llave).startsWith('m.') && r.headers.get('access-control-allow-origin') === '*', 'y la respuesta con la llave la puede leer la app');
  const mal = await atender(new Request(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ accion: 'llave' }) }), { env, fetch: async () => new Response('{}', { status: 401 }) });
  check(mal.status === 401 && mal.headers.get('access-control-allow-origin') === '*' && (await atender(new Request(u), { env })).status === 405, 'sin sesión sigue sin darla; y un GET, tampoco');
}

console.log('En la base (PGlite): comunidad_reaccion_desde_aviso()');
const db = new PGlite();
await aplicarEsquema(db);
const claims = (uid) => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid }) : ''}', false);`;
const su = async () => db.exec(`reset role; ${claims('')}`);
const como = async (uid) => db.exec(`reset role; ${claims(uid)} set role authenticated;`);
const q = async (sql, params = []) => (await db.query(sql, params)).rows;
const motivo = async (sql, params = []) => { try { await db.query(sql, params); return ''; } catch (e) { return e.message; } };
const usuario = async (email) => { await su(); return (await q('insert into auth.users (email) values ($1) returning id', [email]))[0].id; };
const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach' where id = $1`, [coach]);
const U = {};
for (const k of ['ana', 'bea', 'dani']) { const u = await usuario(`${k}@x.test`); await su(); await q(`insert into public.atletas (nombre, perfil_id, estado) values ($1, $2, 'activo')`, [k, u]); U[k] = u; }
await como(coach); await q('update public.comunidad_ajustes set activa = true');
for (const k of ['ana', 'bea']) { await como(U[k]); await q('select public.comunidad_unirme($1, $2, $3)', [k === 'ana' ? 'Ana L.' : 'Bea R.', 'comunidad-2026-11-b', 'normas-2026-11']); }
await como(U.ana);
const post = (await q(`insert into public.comunidad_posts (tipo, texto) values ('post', 'Hoy pierna') returning id`))[0].id;
await como(U.bea);
check(/permission denied|permiso/i.test(await motivo('select public.comunidad_reaccion_desde_aviso($1, $2)', [U.bea, post])), 'nadie con sesión la puede llamar');
await su(); await db.exec('set role service_role');
const desde = async (p) => (await q('select public.comunidad_reaccion_desde_aviso($1, $2) r', [p, post]))[0].r;
check(await desde(U.bea) === 'ok', 'el servidor pone el 💪 de Bea');
await su();
check((await q('select tipo from public.comunidad_reacciones where post_id = $1 and autor_id = $2', [post, U.bea]))[0]?.tipo === 'fuerza', 'queda como su reacción 💪');
await db.exec('set role service_role');
check(await desde(U.bea) === 'ya', 'si ya lo tenía, no lo quita');
check(await desde(U.ana) === 'propia' && await desde(U.dani) === 'no_visible', 'en lo suyo, nada; quien no está en la comunidad, nada');

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
