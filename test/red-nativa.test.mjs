// (2/1/2027, prueba) Lecturas de la base por la red del propio iPhone (datos/red-nativa.js): apagadas salvo en el iPhone
// que las enciende; solo lecturas; si por ahí no salen, por el navegador; y el cuerpo llega tal como lo mandó la base.
// Sin navegador ni móvil: la red del móvil es de mentira.
//   node test/red-nativa.test.mjs
import { readFileSync } from 'node:fs';
import { fetchConTope, lecturaDirecta } from '../web/src/datos/backend-supabase.js';
import { leerNativo, cuerpoDe, encendida, encender, contado, borrarContado, cuenta, compararRedes, CLAVE_RED } from '../web/src/datos/red-nativa.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const B = 'https://x.supabase.co';
const b64 = (t) => Buffer.from(t, 'utf8').toString('base64');
const guardado = new Map();
globalThis.localStorage = { getItem: (k) => (guardado.has(k) ? guardado.get(k) : null), setItem: (k, v) => guardado.set(k, String(v)), removeItem: (k) => guardado.delete(k) };
const enIphone = (Http, plataforma = 'ios') => { globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => plataforma, Plugins: { CapacitorHttp: Http } }; };
const original = globalThis.fetch;
let porNavegador = [];
globalThis.fetch = async (url, op = {}) => { porNavegador.push([String(url), op.method || 'GET']); return new Response('[{"id":"web"}]', { status: 200, headers: { 'content-type': 'application/json' } }); };

console.log('Apagadas salvo en el iPhone que las enciende');
{
  const pedidas = [];
  const Http = { request: async (o) => { pedidas.push(o); return { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' }, data: [{ id: 'movil' }] }; } };
  delete globalThis.Capacitor;
  encender(true);
  const enWeb = await (await fetchConTope(`${B}/rest/v1/atletas?select=id`, { method: 'GET' })).json();
  check(enWeb[0].id === 'web' && pedidas.length === 0 && !encendida(), 'en la web, aunque el móvil lo tuviera encendido: por el navegador');
  enIphone(Http);
  encender(false);
  const apagada = await (await fetchConTope(`${B}/rest/v1/atletas?select=id`, { method: 'GET' })).json();
  check(apagada[0].id === 'web' && pedidas.length === 0, 'en la app del iPhone, sin encenderlo (como están todos): por el navegador');
  enIphone(Http, 'android');
  encender(true);
  const android = await (await fetchConTope(`${B}/rest/v1/atletas?select=id`, { method: 'GET' })).json();
  check(android[0].id === 'web' && pedidas.length === 0 && !encendida(), 'en Android, aunque se encendiera: por el navegador');
  enIphone(Http);
  porNavegador = [];
  const r = await fetchConTope(`${B}/rest/v1/atletas?select=id&id=eq.1`, { method: 'GET', headers: { apikey: 'k', Authorization: 'Bearer t', 'Accept-Profile': 'public' } });
  const filas = await r.json();
  check(filas[0].id === 'movil' && r.status === 200 && r.ok && pedidas.length === 1 && porNavegador.length === 0, 'en el iPhone, encendido: la lectura va por la red del móvil y no por el navegador');
  const p = pedidas[0];
  check(p.url === `${B}/rest/v1/atletas?select=id&id=eq.1` && p.method === 'GET' && p.headers.apikey === 'k' && p.headers.authorization === 'Bearer t' && p.headers['accept-profile'] === 'public' && p.headers['cache-control'] === 'no-cache' && p.responseType === 'arraybuffer',
    'con la misma dirección y las mismas cabeceras (la clave y la sesión), y sin nada guardado de antes');
  for (const [dir, metodo] of [[`${B}/rest/v1/series`, 'POST'], [`${B}/rest/v1/series?id=eq.1`, 'PATCH'], [`${B}/rest/v1/series?id=eq.1`, 'DELETE'], [`${B}/rest/v1/rpc/guardar`, 'POST'], [`${B}/rest/v1/atletas`, 'HEAD'],
    [`${B}/auth/v1/token?grant_type=refresh_token`, 'POST'], [`${B}/storage/v1/object/fotos/x.jpg`, 'GET'], [`${B}/functions/v1/algo`, 'GET']]) await fetchConTope(dir, { method: metodo });
  check(pedidas.length === 1 && porNavegador.length === 8, 'lo que guarda, las funciones, contar, la sesión y los archivos siguen por el navegador, también encendido');
  check(typeof lecturaDirecta === 'function' && /fbe-red-nativa/.test(readFileSync(new URL('../web/src/datos/backend-supabase.js', import.meta.url), 'utf8')) && CLAVE_RED === 'fbe-red-nativa', 'la misma clave en los dos archivos');
}

console.log('\nEl cuerpo, tal como lo mandó la base');
{
  const lista = '[{"id":"a","nombre":"Sentadilla búlgara","kg":72.5,"nota":null}]';
  check(cuerpoDe(b64(lista), 'application/json; charset=utf-8') === lista, 'en base64 (los bytes tal cual): el mismo texto, con sus tildes');
  check(JSON.stringify(JSON.parse(cuerpoDe(JSON.parse(lista), 'application/json'))) === JSON.stringify(JSON.parse(lista)), 'ya leído por el móvil como lista: los mismos datos');
  check(cuerpoDe(b64('{"id":"a"}'), 'application/vnd.pgrst.object+json; charset=utf-8') === '{"id":"a"}' && cuerpoDe({ id: 'a' }, 'application/vnd.pgrst.object+json') === '{"id":"a"}', 'una sola fila (otro tipo de JSON): igual');
  check(cuerpoDe([], 'application/json') === '[]' && cuerpoDe(b64('[]'), 'application/json') === '[]', 'una lista vacía sigue siendo una lista vacía');
  check(cuerpoDe('', 'application/json') === null && cuerpoDe(null, '') === null && cuerpoDe(undefined, '') === null, 'sin cuerpo: sin cuerpo');
  check(cuerpoDe('hola', 'application/json') === '"hola"' && cuerpoDe('id,nombre\na,b', 'text/csv') === 'id,nombre\na,b' && cuerpoDe(b64('id,nombre\na,b'), 'text/csv') === 'id,nombre\na,b', 'un texto suelto y un CSV, cada uno como es');
  check(cuerpoDe('{"message":"permission denied"}', 'application/json') === '{"message":"permission denied"}', 'un JSON que llega como texto: tal cual, sin más comillas');
}

console.log('\nSi por el móvil no sale, por el navegador');
{
  borrarContado();
  const web = async () => 'por-web';
  check(await leerNativo(`${B}/rest/v1/x`, {}, web, null) === 'por-web' && await leerNativo(`${B}/rest/v1/x`, {}, web, {}) === 'por-web', 'sin la pieza del móvil: por el navegador');
  check(await leerNativo(`${B}/rest/v1/x`, {}, web, { request: async () => { throw new Error('The Internet connection appears to be offline.'); } }) === 'por-web' && cuenta.vueltas === 1 && /offline/.test(cuenta.motivo),
    'si la red del móvil falla: por el navegador (que dará su «sin conexión» de siempre), y queda apuntado con su motivo');
  check(await leerNativo(`${B}/rest/v1/x`, {}, web, { request: async () => ({ status: 0, data: '' }) }) === 'por-web' && await leerNativo(`${B}/rest/v1/x`, {}, web, { request: async () => null }) === 'por-web', 'una respuesta sin estado: por el navegador');
  check(await leerNativo(`${B}/rest/v1/x`, { method: 'POST' }, web, { request: async () => { throw new Error('no debe llamarse'); } }) === 'por-web' && await leerNativo('http://x/rest/v1/x', {}, web, { request: async () => { throw new Error('no'); } }) === 'por-web' && cuenta.vueltas === 3,
    'lo que no es una lectura, y lo que no va cifrado, ni se intenta');
  const error = await leerNativo(`${B}/rest/v1/x`, {}, web, { request: async () => ({ status: 401, headers: { 'content-type': 'application/json' }, data: { message: 'JWT expired', code: 'PGRST301' } }) });
  check(error.status === 401 && !error.ok && (await error.json()).code === 'PGRST301', 'un error de la base (la sesión caducada) llega como error de la base, no se repite');
  const vacia = await leerNativo(`${B}/rest/v1/x`, {}, web, { request: async () => ({ status: 204, headers: {}, data: '' }) });
  check(vacia.status === 204 && (await vacia.text()) === '', 'una respuesta sin contenido');
  const conRango = await leerNativo(`${B}/rest/v1/x`, {}, web, { request: async () => ({ status: 206, headers: { 'Content-Range': '0-0/57', 'Content-Encoding': 'gzip', 'Content-Length': '12', 'Content-Type': 'application/json' }, data: b64('[{"id":1}]') }) });
  check(conRango.status === 206 && conRango.headers.get('content-range') === '0-0/57' && !conRango.headers.get('content-encoding') && (await conRango.json())[0].id === 1, 'las cabeceras de la respuesta llegan (cuántas filas hay), sin las del cuerpo comprimido');
  // cortada por el tope: el mismo error de siempre, y no se repite por el navegador
  const c = new AbortController();
  let repetida = false;
  const colgada = leerNativo(`${B}/rest/v1/x`, { signal: c.signal }, async () => { repetida = true; return 'por-web'; }, { request: () => new Promise(() => {}) }).then(() => null, (e) => e);
  c.abort();
  const e = await colgada;
  check(e?.name === 'AbortError' && !repetida, 'una lectura colgada se corta con el mismo error de siempre (y sale lo guardado en el móvil)');
  const t0 = Date.now();
  const alTope = await fetchConTope(`${B}/rest/v1/series?select=*`, { method: 'GET' }, { tope: 60, hacer: (en, op) => leerNativo(en, op, async () => 'por-web', { request: () => new Promise(() => {}) }) }).then(() => null, (x) => x);
  check(alTope?.name === 'AbortError' && Date.now() - t0 < 1000, `y con el tope de las lecturas, igual (${Date.now() - t0} ms)`);
}

console.log('\nLa prueba de Cuenta: las mismas lecturas por los dos caminos');
{
  borrarContado();
  encender(false);
  const catalogo = Array.from({ length: 5 }, (_, i) => ({ id: `e${i}`, nombre: `Ejercicio ${i}` }));
  const caminos = [];
  let t = 0;
  // (de mentira: por el navegador cada consulta tarda 180; por el móvil, 70 y queda contada)
  const leer = async (tabla, f) => { const directa = encendida(); caminos.push(directa ? 'movil' : 'web'); t += directa ? 70 : 180; if (directa) cuenta.directas++; return f.eq ? [] : catalogo.map((x) => ({ ...x })); };
  const r = await compararRedes(leer, { veces: 4, reloj: () => t, uuid: () => `id-${caminos.length}` });
  check(r.web === 180 && r.directa === 70 && r.iguales && r.filas === 5 && r.directas === 6 && r.vueltas === 0, `mide lo que tarda cada camino y comprueba que dan lo mismo (${r.web} y ${r.directa} ms)`);
  check(caminos.join() === 'web,web,web,web,web,web,movil,movil,movil,movil,movil,movil' && !encendida(), 'primero por el navegador y luego por el móvil, y al acabar lo deja como estaba (apagado)');
  encender(true);
  const distinto = await compararRedes(async (tabla, f) => (f.eq ? [] : encendida() ? [{ id: 'e0', nombre: 'Otro' }] : catalogo), { veces: 1, reloj: () => 0, uuid: () => 'x' });
  check(!distinto.iguales && distinto.directas === 0 && encendida(), 'si no dan lo mismo o no ha ido por el móvil, lo dice; y si estaba encendido, encendido se queda');
  const roto = await compararRedes(async () => { throw new Error('sin red'); }, { veces: 1, reloj: () => 0, uuid: () => 'x' }).then(() => null, (e) => e);
  check(/sin red/.test(roto?.message || '') && encendida(), 'si la prueba falla a medias, también lo deja como estaba');
  encender(false);
}

console.log('\nLo contado, guardado en el móvil');
{
  borrarContado();
  await leerNativo(`${B}/rest/v1/x`, {}, async () => 'w', { request: async () => ({ status: 200, headers: { 'content-type': 'application/json' }, data: [] }) });
  await leerNativo(`${B}/rest/v1/x`, {}, async () => 'w', { request: async () => { throw new Error('fallo'); } });
  check(cuenta.directas === 1 && cuenta.vueltas === 1, 'cada lectura directa y cada vuelta al navegador se cuentan');
  await new Promise((r) => setTimeout(r, 3200));
  const g = contado();
  check(g.directas === 1 && g.vueltas === 1 && g.motivo === 'fallo' && cuenta.directas === 0, 'y a los pocos segundos quedan guardadas en el móvil, con el último motivo');
  borrarContado();
  check(contado().directas === 0 && contado().vueltas === 0, 'al encenderlo de nuevo, la cuenta empieza de cero');
}

globalThis.fetch = original;
delete globalThis.Capacitor;
console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
