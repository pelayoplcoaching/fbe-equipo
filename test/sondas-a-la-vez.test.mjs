// (rendimiento, 18/12/2026) La versión de la política que admite la base (api.versionLegal): sus unas 45 preguntas («¿está la
// migración tal?») salen a la vez y no una detrás de otra (con 250 ms cada consulta eran unos 10 s al abrir la app, con el aviso
// de privacidad y las novedades esperando), y la respuesta es la misma de siempre: la de la primera que falte, por su orden.
//   node test/sondas-a-la-vez.test.mjs
import { crearApi } from '../web/src/datos/api.js';
import { VERSION_LEGAL, VERSION_LEGAL_SIN_043, VERSION_LEGAL_SIN_114, VERSION_LEGAL_SIN_135 } from '../web/src/legal-version.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e?.stack || e); process.exit(1); });

// Una base de mentira en la que cada consulta tarda 30 ms; `faltan`: las funciones que no tiene
function base(faltan = []) {
  const m = { vuelo: 0, max: 0, n: 0 };
  const lento = (r) => async (...a) => {
    m.vuelo++; m.n++; m.max = Math.max(m.max, m.vuelo);
    await new Promise((listo) => { setTimeout(listo, 30); });
    m.vuelo--;
    return typeof r === 'function' ? r(...a) : r;
  };
  const b = {
    modo: 'supabase', storage: {},
    auth: { sesion: () => ({ user: { id: 'u1' } }), alCambiar: () => () => {} },
    // (una función que la base no tiene contesta como PostgREST: «no está en la caché del esquema»)
    select: lento([]), rpc: lento((nombre) => { if (faltan.includes(nombre)) { const e = new Error(`Could not find the function public.${nombre} in the schema cache`); e.code = 'PGRST202'; throw e; } return true; }),
    insert: lento(null), update: lento(null), upsert: lento(null), delete: lento(null),
  };
  return { b, m };
}

console.log('A la vez');
{
  const { b, m } = base();
  const t0 = Date.now();
  const v = await crearApi(b).versionLegal();
  const ms = Date.now() - t0;
  check(v === VERSION_LEGAL, `con todo, la vigente (${v})`);
  check(m.n >= 40 && m.max >= m.n - 3, `las ${m.n} preguntas salen a la vez (${m.max} en vuelo a la vez)`);
  check(ms < 30 * 8, `y se sabe en lo que tarda una sola (${ms} ms; una detrás de otra serían más de ${m.n * 30})`);
}

console.log('La misma respuesta de siempre');
{
  const { b } = base(['comunidad_114']);
  check(await crearApi(b).versionLegal() === VERSION_LEGAL_SIN_114, 'sin la 114 (y con las demás), la de antes de la 114');
}
{
  const { b } = base(['comunidad_114', 'comunidad_buscar']);
  check(await crearApi(b).versionLegal() === VERSION_LEGAL_SIN_043, 'si faltan dos, vale la primera que falte por su orden (la 043)');
}
{
  const { b } = base(['android_135']);
  check(await crearApi(b).versionLegal() === VERSION_LEGAL_SIN_135, 'sin la última (la 135), la de antes');
}
{
  const { b } = base();
  b.rpc = async () => { throw new Error('Sin conexión.'); };
  b.select = async () => { throw new Error('Sin conexión.'); };
  check(typeof (await crearApi(b).versionLegal()) === 'string', 'sin conexión no se rompe: contesta la que admita lo que se sabe');
}

// (lo que dijo que sí se recuerda en el móvil, v0.208; el patrón solo cogía las 0XX y las de la 100 en adelante se volvían a
// preguntar en cada apertura)
console.log('Al volver a abrir la app');
{
  const guardado = new Map();
  globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => { guardado.set(k, String(v)); }, removeItem: (k) => { guardado.delete(k); } };
  const { b, m } = base();
  b.url = 'https://ejemplo.supabase.co';
  check(await crearApi(b).versionLegal() === VERSION_LEGAL, 'la primera vez pregunta y sale la vigente');
  await new Promise((listo) => { setTimeout(listo, 0); });
  const antes = m.n;
  const v = await crearApi(b).versionLegal();
  check(v === VERSION_LEGAL && m.n === antes, `la segunda, la misma sin ninguna consulta (${m.n - antes})`);
  const recordadas = Object.keys(JSON.parse(guardado.get('fbe-sondas:supabase:https://ejemplo.supabase.co') || '{}'));
  const cien = ['comunidad113', 'comunidad114', 'equipo119', 'tension120', 'android135'];
  check(cien.every((k) => recordadas.includes(k)), `entre lo recordado, también las de la 100 en adelante (${cien.filter((k) => !recordadas.includes(k)).join(', ') || 'todas'})`);
  check(!recordadas.some((k) => /^exigir/.test(k)), 'y nada de lo que no es una pregunta');
  delete globalThis.localStorage;
}
{
  const guardado = new Map();
  globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => { guardado.set(k, String(v)); }, removeItem: (k) => { guardado.delete(k); } };
  const { b } = base(['android_135']);
  b.url = 'https://ejemplo.supabase.co';
  check(await crearApi(b).versionLegal() === VERSION_LEGAL_SIN_135, 'lo que dice que no...');
  await new Promise((listo) => { setTimeout(listo, 0); });
  const { b: b2 } = base();
  b2.url = 'https://ejemplo.supabase.co';
  check(await crearApi(b2).versionLegal() === VERSION_LEGAL, '...se vuelve a mirar: en cuanto se ejecuta la migración, se nota');
  delete globalThis.localStorage;
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
