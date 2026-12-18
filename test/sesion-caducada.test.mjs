// (v0.207) «JWT expired»: con el móvil dormido más de una hora, la primera consulta podía salir antes de que Supabase
// renovara la sesión, y fallaba (4 veces en un mes, a 3 personas). Ahora se renueva la sesión y se repite una vez.
// Primero la regla suelta; luego el adaptador de Supabase de verdad, con una red de mentira.
import { sesionCaducada, repetirSiCaduca, crearBackendSupabase, fetchConTope } from '../web/src/datos/backend-supabase.js';
import { esTemporal } from '../web/src/datos/cola.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e?.stack || e); process.exit(1); });

console.log('Sesión caducada: la regla');
check(sesionCaducada({ code: 'PGRST301', message: 'JWT expired' }), 'el «JWT expired» de la base (PGRST301) es sesión caducada');
check(sesionCaducada({ statusCode: '400', error: 'InvalidJWT', message: 'jwt expired' }), 'y el de los archivos (Storage), también');
check(!sesionCaducada({ code: '42501', message: 'permission denied for table series' }) && !sesionCaducada({ message: 'Failed to fetch' }) && !sesionCaducada(null),
  'un permiso denegado, la falta de cobertura o nada no lo son');
{
  let n = 0, r = 0;
  const caduca = { error: { code: 'PGRST301', message: 'JWT expired' } };
  const res = await repetirSiCaduca(async () => (++n === 1 ? caduca : { data: [1] }), async () => { r++; return true; });
  check(n === 2 && r === 1 && res.data?.[0] === 1, 'si caduca, se renueva una vez y se repite una vez');
  n = 0; r = 0;
  const res2 = await repetirSiCaduca(async () => { n++; return caduca; }, async () => { r++; return true; });
  check(n === 2 && r === 1 && res2 === caduca, 'si vuelve a fallar, no se repite más (el error de la segunda vez)');
  n = 0;
  const res3 = await repetirSiCaduca(async () => { n++; return caduca; }, async () => false);
  const res4 = await repetirSiCaduca(async () => caduca, async () => { throw new Error('sin red'); });
  check(n === 1 && res3 === caduca && res4 === caduca, 'si no se puede renovar (o la renovación falla), no se repite: el error de siempre');
  n = 0; r = 0;
  await repetirSiCaduca(async () => { n++; return { error: { code: '42501', message: 'permission denied' } }; }, async () => { r++; return true; });
  await repetirSiCaduca(async () => { n++; return { data: [] }; }, async () => { r++; return true; });
  check(n === 2 && r === 0, 'con otro error o sin error, ni se renueva ni se repite');
}

// El adaptador de verdad: una base de mentira que da por caducado el primer permiso
console.log('\nSesión caducada: el adaptador de Supabase');
const URL_B = 'https://demo.supabase.co';
const usuario = { id: '11111111-1111-4111-8111-111111111111', email: 'atleta@fbe.demo', aud: 'authenticated', role: 'authenticated' };
const sesionNueva = (token) => ({ access_token: token, refresh_token: `r-${token}`, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: usuario });
const red = { tokens: [], renovaciones: 0, caducado: new Set(['t1']), lecturas: 0, escrituras: [] };
const json = (cuerpo, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(String(url));
  const auth = (op.headers instanceof Headers ? op.headers.get('authorization') : (op.headers?.Authorization || op.headers?.authorization)) || '';
  const token = auth.replace(/^Bearer\s+/i, '');
  if (u.pathname === '/auth/v1/token' && u.searchParams.get('grant_type') === 'password') return json(sesionNueva('t1'));
  if (u.pathname === '/auth/v1/token' && u.searchParams.get('grant_type') === 'refresh_token') { red.renovaciones++; await new Promise((r) => setTimeout(r, 20)); return json(sesionNueva(`t${1 + red.renovaciones}`)); }
  if (u.pathname.startsWith('/auth/v1/')) return json({});
  if (u.pathname.startsWith('/rest/v1/')) {
    red.tokens.push(token);
    if (red.caducado.has(token)) return json({ code: 'PGRST301', details: null, hint: null, message: 'JWT expired' }, 401);
    if ((op.method || 'GET') === 'GET') { red.lecturas++; return json([{ id: 'a', nombre: 'Ana' }]); }
    if (u.pathname.startsWith('/rest/v1/rpc/')) return json(42);
    red.escrituras.push(op.method);
    return json([{ id: 'b' }], 201);
  }
  return json({ message: 'no' }, 404);
};
{
  const b = crearBackendSupabase({ url: URL_B, anonKey: 'anon' });
  await b.auth.entrar('atleta@fbe.demo', 'demo');
  // Varias consultas a la vez con el permiso caducado (lo que hace Hoy al despertar el móvil): una sola renovación
  const [l1, l2, l3] = await Promise.all([b.select('atletas', {}), b.select('series', {}), b.rpc('mi_funcion', {})]);
  check(l1.length === 1 && l2.length === 1 && l3 === 42, 'tres consultas a la vez con la sesión caducada: se renueva y las tres salen bien');
  check(red.renovaciones === 1, `una sola renovación para las tres (${red.renovaciones})`);
  check(red.tokens.filter((t) => t === 't1').length === 3 && red.tokens.filter((t) => t === 't2').length === 3, 'cada una se repite una sola vez, ya con el permiso nuevo');
  // Una escritura rechazada por el permiso caducado no llegó a hacerse: se repite y se hace una vez
  red.caducado.add('t2');
  const ins = await b.insert('series', [{ x: 1 }]);
  check(ins[0]?.id === 'b' && red.escrituras.length === 1 && red.renovaciones === 2, 'una escritura con la sesión caducada se hace una sola vez, tras renovar');
  // Si la renovación no sirve (la base sigue rechazándola), el error se dice en claro, sin bucles
  red.caducado.add('t3').add('t4');
  const antes = red.tokens.length;
  const e = await b.select('atletas', {}).then(() => null, (x) => x);
  check(e?.sesionCaducada && /caducado/.test(e.message) && red.tokens.length - antes === 2, `si ni así vale, un aviso claro («${e?.message}») tras un solo reintento`);
}

// (v0.210) Cuando no contesta la base sino la pasarela de Supabase (502 con una página HTML, un aviso en inglés), no hay
// conexión con la base o hay demasiadas peticiones: no es un error de lo que se hizo. Antes se enseñaba tal cual (el HTML
// de la pasarela) y la cola daba la serie por rechazada; ahora es como la falta de cobertura (se reintenta luego).
console.log('\nEl servidor no puede ahora (v0.210)');
{
  const casos = {
    pasarela: () => new Response('<html><head><title>502 Bad Gateway</title></head><body><center>cloudflare</center></body></html>', { status: 502, headers: { 'content-type': 'text/html' } }),
    kong: () => json({ message: 'An invalid response was received from the upstream server' }, 502),
    sin_base: () => json({ code: 'PGRST003', details: null, hint: null, message: 'Timed out acquiring connection from connection pool.' }, 504),
    muchas: () => json({ message: 'Too Many Requests' }, 429),
    regla: () => json({ code: '23514', details: null, hint: null, message: 'new row for relation "series" violates check constraint "series_kg_check"' }, 400),
    tiempo: () => json({ code: '57014', details: null, hint: null, message: 'canceling statement due to statement timeout' }, 500),
    permiso: () => json({ code: '42501', details: null, hint: null, message: 'permission denied for table series' }, 403),
  };
  globalThis.fetch = async (url) => {
    const u = new URL(String(url));
    if (u.pathname === '/auth/v1/token') return json(sesionNueva('t9'));
    if (u.pathname.startsWith('/auth/v1/')) return json({});
    return (casos[u.pathname.split('/').pop()] || (() => json([])))();
  };
  const b = crearBackendSupabase({ url: URL_B, anonKey: 'anon' });
  await b.auth.entrar('atleta@fbe.demo', 'demo');
  const fallo = (t, escribir = false) => (escribir ? b.insert(t, [{ x: 1 }]) : b.select(t, {})).then(() => null, (e) => e);
  for (const t of ['pasarela', 'kong', 'sin_base', 'muchas']) {
    const e = await fallo(t);
    check(e?.sinConexion && e.servidor && !/html|upstream|Too Many|Timed out/i.test(e.message), `${t}: como sin cobertura, con un aviso claro («${e?.message}»)`);
  }
  const ei = await fallo('pasarela', true);
  check(ei?.sinConexion && esTemporal(ei), 'una serie apuntada con la pasarela caída se queda en la cola para luego');
  for (const [t, re] of [['regla', /fuera de rango/], ['tiempo', /statement timeout/], ['permiso', /permiso/]]) {
    const e = await fallo(t);
    check(e && !e.sinConexion && !e.servidor && !esTemporal(e) && re.test(e.message), `${t}: un error de la base sigue siendo un error («${e?.message}»)`);
  }
}

// (rendimiento, 18/12/2026) Una lectura que no contesta en el tope se da por perdida (sin conexión); lo demás, sin tope
console.log('\nUna lectura que no contesta (18/12/2026)');
{
  const colgada = (entrada, op) => new Promise((ok, ko) => { op?.signal?.addEventListener('abort', () => { const e = new Error('signal is aborted without reason'); e.name = 'AbortError'; ko(e); }, { once: true }); });
  const t0 = Date.now();
  const e = await fetchConTope(`${URL_B}/rest/v1/series?select=*`, { method: 'GET' }, { tope: 60, hacer: colgada }).then(() => null, (x) => x);
  check(e?.name === 'AbortError' && Date.now() - t0 < 1000, `una lectura de la base colgada se corta al tope (${Date.now() - t0} ms)`);
  let cortada = false;
  const sinTope = (entrada, op) => new Promise((ok) => { op?.signal?.addEventListener?.('abort', () => { cortada = true; }); setTimeout(() => ok('hecho'), 120); });
  const w = await fetchConTope(`${URL_B}/rest/v1/series`, { method: 'POST' }, { tope: 30, hacer: sinTope });
  const r = await fetchConTope(`${URL_B}/rest/v1/rpc/guardar`, { method: 'POST' }, { tope: 30, hacer: sinTope });
  const a = await fetchConTope(`${URL_B}/auth/v1/token?grant_type=refresh_token`, { method: 'POST' }, { tope: 30, hacer: sinTope });
  const st = await fetchConTope(`${URL_B}/storage/v1/object/fotos/x.jpg`, { method: 'GET' }, { tope: 30, hacer: sinTope });
  check(w === 'hecho' && r === 'hecho' && a === 'hecho' && st === 'hecho' && !cortada, 'lo que guarda, las funciones, la sesión y los archivos no se cortan nunca');
  const rapida = await fetchConTope(`${URL_B}/rest/v1/atletas`, {}, { tope: 200, hacer: async () => 'ok' });
  check(rapida === 'ok', 'y una lectura que contesta a tiempo, como siempre');
  // en el adaptador: «Sin conexión», para que salga lo guardado en el móvil
  const original = globalThis.fetch;
  globalThis.fetch = async (url, op = {}) => {
    const u = new URL(String(url));
    if (u.pathname === '/auth/v1/token') return json(sesionNueva('t20'));
    if (u.pathname.startsWith('/auth/v1/')) return json({});
    return new Promise((ok, ko) => { op.signal?.addEventListener('abort', () => { const x = new Error('signal is aborted without reason'); x.name = 'AbortError'; ko(x); }, { once: true }); setTimeout(() => ok(json([])), 30000); });
  };
  const b = crearBackendSupabase({ url: URL_B, anonKey: 'anon' });
  await b.auth.entrar('atleta@fbe.demo', 'demo');
  const reloj = globalThis.setTimeout;
  globalThis.setTimeout = (f, ms, ...x) => reloj(f, ms === 15000 ? 40 : ms, ...x);   // (el tope de 15 s, en 40 ms)
  const err = await b.select('atletas', {}).then(() => null, (x) => x);
  globalThis.setTimeout = reloj;
  globalThis.fetch = original;
  check(err?.sinConexion === true && err.message === 'Sin conexión.', `en la app, una lectura cortada es «${err?.message}» (sale lo guardado o «Reintentar»)`);
}

// (rendimiento, 18/12/2026) Al abrir con una sesión guardada, no se espera a renovarla: se entra con ella y se renueva sola
console.log('\nAbrir con la sesión guardada (18/12/2026)');
{
  const almacen = new Map();
  globalThis.localStorage = { getItem: (k) => (almacen.has(k) ? almacen.get(k) : null), setItem: (k, v) => almacen.set(k, String(v)), removeItem: (k) => almacen.delete(k), key: () => null, length: 0 };
  const vieja = { ...sesionNueva('t30'), expires_at: Math.floor(Date.now() / 1000) - 600 };   // (caducada hace 10 min)
  let renovar = 0, lecturasCon = [];
  globalThis.fetch = async (url, op = {}) => {
    const u = new URL(String(url));
    const auth = (op.headers instanceof Headers ? op.headers.get('authorization') : (op.headers?.Authorization || op.headers?.authorization)) || '';
    if (u.pathname === '/auth/v1/token' && u.searchParams.get('grant_type') === 'refresh_token') { renovar++; await new Promise((r) => setTimeout(r, 600)); return json(sesionNueva('t31')); }
    if (u.pathname.startsWith('/auth/v1/')) return json({});
    if (u.pathname.startsWith('/rest/v1/')) { lecturasCon.push(auth.replace(/^Bearer\s+/i, '')); return json([{ id: 'a' }]); }
    return json({}, 404);
  };
  globalThis.location ||= { hash: '', href: 'https://atletas.fuerzabasadaenevidencia.com/', search: '', pathname: '/', origin: 'https://atletas.fuerzabasadaenevidencia.com' };
  // (Supabase solo usa el almacenamiento del navegador si lo parece: ventana y documento de mentira)
  const ev = new EventTarget();
  globalThis.window = globalThis; globalThis.addEventListener = ev.addEventListener.bind(ev); globalThis.removeEventListener = ev.removeEventListener.bind(ev);
  globalThis.document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} };
  const b = crearBackendSupabase({ url: URL_B, anonKey: 'anon' });
  // (Supabase guarda la sesión con su clave; la de prueba es la de este proyecto)
  almacen.set('sb-demo-auth-token', JSON.stringify(vieja));
  const t0 = Date.now();
  await b.iniciar();
  const tarda = Date.now() - t0;
  check(tarda < 450 && b.auth.sesion()?.user.id === usuario.id, `con la sesión guardada caducada, la app entra en ${tarda} ms sin esperar a renovarla (renovar tarda 600)`);
  const filas = await b.select('atletas', {});
  check(filas.length === 1 && lecturasCon.every((t) => t === 't31') && renovar === 1, 'la primera consulta espera a la sesión renovada y sale con ella (nunca con la caducada)');
}

// (18/12/2026) Lo que Storage dice que no existe (la miniatura de un vídeo que no llegó a subirse) no se vuelve a pedir en un rato
console.log('\nStorage: lo que no existe, recordado un rato');
{
  const pedidas = [];
  globalThis.fetch = async (url, op = {}) => {
    const u = new URL(String(url));
    if (u.pathname === '/auth/v1/token') return json(sesionNueva('t50'));
    if (u.pathname.startsWith('/auth/v1/')) return json({});
    if (u.pathname.startsWith('/storage/v1/object/sign/')) {
      pedidas.push(u.pathname);
      if (/falta/.test(u.pathname)) return json({ statusCode: '404', error: 'not_found', message: 'Object not found' }, 400);
      return json({ signedURL: `/object/sign/archivos/ok.jpg?token=x` });
    }
    return json({ message: 'no' }, 404);
  };
  const b = crearBackendSupabase({ url: URL_B, anonKey: 'anon' });
  await b.auth.entrar('atleta@fbe.demo', 'demo');
  const fallo = async (ruta) => { try { await b.storage.url(ruta); return null; } catch (e) { return e; } };
  const e1 = await fallo('a/falta.mp4.jpg');
  const e2 = await fallo('a/falta.mp4.jpg');
  check(!!e1 && !!e2 && pedidas.filter((x) => /falta/.test(x)).length === 1, `una miniatura que no existe se pide una vez y la segunda falla sin pedirla (${pedidas.length} peticiones)`);
  check(e1?.message === e2?.message, 'y falla igual que la primera (quien llama hace lo de siempre: enseñar el vídeo)');
  const u1 = await b.storage.url('a/ok.jpg'), u2 = await b.storage.url('a/ok.jpg');
  check(/token=x/.test(u1) && /token=x/.test(u2) && pedidas.filter((x) => /ok\.jpg/.test(x)).length === 2, 'lo que sí existe se sigue pidiendo cada vez (cada dirección firmada es nueva)');
  check(await fallo('b/falta.mp4.jpg') && await fallo('b/falta.mp4.jpg') && pedidas.filter((x) => /b\/falta/.test(x)).length === 1 && pedidas.filter((x) => /falta/.test(x)).length === 2, 'cada ruta, la suya');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
process.exit(0);
