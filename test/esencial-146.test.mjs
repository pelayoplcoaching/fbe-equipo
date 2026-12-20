// (146) FBE Esencial, el grupo de salida: «Tus cuatro primeras semanas» y la orla, contra el esquema real (PGlite, con RLS).
// Uso: node test/esencial-146.test.mjs
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { hoyISO, sumarDias, lunesDe, fechaMadrid } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });
if (hoyISO() !== fechaMadrid()) { console.log('  (ahora mismo, el día de este ordenador no es el de Madrid: se salta)'); process.exit(0); }
const db = await crearPglite();
const b = crearBackendPglite(db);
const api = crearApi(b);
const q = (sql, p = []) => b.sql(sql, p);
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const superusuario = `reset role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claims', '', false);`;
const hoy = hoyISO(), lunes = lunesDe(hoy);
await db.exec('reset role;');

console.log('La 146');
await db.exec(superusuario);
const pr = (await db.query(`select has_function_privilege('anon', 'public.esencial_reto_inicio()', 'execute') a, has_function_privilege('authenticated', 'public.esencial_orla()', 'execute') u,
  has_function_privilege('authenticated', 'fbe_privado.esencial_del_grupo(date, boolean)', 'execute') priv, has_table_privilege('authenticated', 'public.esencial_orla', 'select') tabla,
  (select relrowsecurity from pg_class where oid = 'public.esencial_orla'::regclass) rls, (select max(numero) from fbe_migraciones) n`)).rows[0];
check(!pr.a && pr.u && !pr.priv && !pr.tabla && pr.rls && pr.n >= 146, 'sin sesión, nada; con sesión, las funciones; la tabla y lo de dentro, por funciones');

await b.auth.registrar('coach@fbe.test', 'contraseña-coach', 'Coach');
await q(`update perfiles set rol = 'coach' where id = $1`, [b.auth.sesion().user.id]);
const NOMBRES = ['ana', 'berta', 'carla', 'dani', 'eva', 'fran', 'gema', 'hugo'];
const alta = {};
for (const n of NOMBRES) alta[n] = await api.crearAtletaEsencial({ nombre: `${n[0].toUpperCase()}${n.slice(1)} Prueba`, email: `${n}@test`, inicio: lunes });
const lucas = await api.crearAtleta({ nombre: 'Lucas Prueba', email: 'lucas@test', nivel: 'novato' });
const codLucas = await api.crearInvitacion(lucas.id);
const id = {};
const entrar = async (n, codigo) => {
  await b.auth.registrar(`${n}@test`, `clave-${n}@test`, n);
  await api.canjearCodigo(codigo);
  await api.darConsentimientos();
  id[n] = (await q('select id from atletas where email = $1', [`${n}@test`]))[0].id;
};
const como = (n) => b.auth.entrar(`${n}@test`, `clave-${n}@test`);
for (const n of NOMBRES) await entrar(n, alta[n].codigo);
await entrar('lucas', codLucas);
const rpc = (f) => b.rpc(f, {});
// Una semana de n sesiones con «hechas» terminadas
const semana = async (n, l, total, hechas) => {
  const [bl] = (await db.query(`insert into bloques (atleta_id, nombre, estado, fecha_inicio) values ($1, 'Plan', 'activo', $2) returning id`, [id[n], l])).rows;
  const [se] = (await db.query(`insert into semanas (bloque_id, numero, fecha_inicio) values ($1, 1, $2) returning id`, [bl.id, l])).rows;
  for (let i = 1; i <= total; i++) await db.query(`insert into sesiones (semana_id, orden, nombre, completada) values ($1, $2, $3, $4)`, [se.id, i, `Día ${i}`, i <= hechas]);
};

console.log('\n«Tus cuatro primeras semanas»');
await db.exec(superusuario);
// Ana, Berta y Carla empezaron hace dos semanas (van por la 3)
const l2 = sumarDias(lunes, -14), l1 = sumarDias(lunes, -7);
await db.query(`update atletas set esencial_inicio = $1 where id = any($2)`, [l2, [id.ana, id.berta, id.carla]]);
// Ana: semana 1 cumplida (2 de 3), semana 2 cumplida, y esta ya cumplida (2 de 2). Berta: la 1 sin cumplir (0 de 2). Carla: la 2 en pausa (sin sesiones)
await semana('ana', l2, 3, 2); await semana('ana', l1, 2, 1); await semana('ana', lunes, 2, 2);
await semana('berta', l2, 2, 0); await semana('berta', l1, 2, 2);
await semana('carla', l2, 3, 3);
await como('ana');
let r = await rpc('esencial_reto_inicio');
check(r?.semana === 3 && r.lunes === l2 && JSON.stringify(r.mias) === JSON.stringify(['si', 'si', 'si', null]), `Ana, semana 3: las tres cumplidas (la de ahora ya lo está) y la cuarta por llegar (${JSON.stringify(r?.mias)})`);
check(r.personas === 3 && r.al_dia === 2 && Object.keys(r).sort().join() === 'al_dia,lunes,mias,personas,semana', 'del grupo, solo cifras: 3 personas, 2 van al día (Berta no cumplió la primera; la pausa de Carla no cuenta)');
await como('berta');
r = await rpc('esencial_reto_inicio');
check(JSON.stringify(r.mias) === JSON.stringify(['no', 'si', null, null]), 'Berta: la primera sin cumplir, la segunda sí; esta aún no (no ha hecho nada)');
await como('carla');
check(JSON.stringify((await rpc('esencial_reto_inicio')).mias) === JSON.stringify(['si', 'pausa', null, null]), 'Carla: una semana sin sesiones cuenta como pausa');
await como('lucas');
check(await rpc('esencial_reto_inicio') === null && await rpc('esencial_orla') === null, 'quien lleva seguimiento: nada');
await db.exec(superusuario);
await db.query(`update atletas set esencial_inicio = $1 where id = $2`, [sumarDias(lunes, -28), id.dani]);
await como('dani');
check(await rpc('esencial_reto_inicio') !== null, 'en la semana 5 aún sale (para ver cómo acabó)');
await db.exec(superusuario);
await db.query(`update atletas set esencial_inicio = $1 where id = $2`, [sumarDias(lunes, -35), id.dani]);
await como('dani');
check(await rpc('esencial_reto_inicio') === null && await rpc('esencial_orla') === null, 'en la 6, ya no (y la orla aún no)');
// (Dani, sola, iría con el grupo de antes: que empiece más adelante)
await db.exec(superusuario);
await db.query(`update atletas set esencial_inicio = $1 where id = $2`, [sumarDias(lunes, 14), id.dani]);

console.log('\nLa orla del grupo');
await db.exec(superusuario);
// Eva, Fran, Gema y Hugo empezaron hace 13 semanas (van por la 14): Hugo está de baja
const l13 = sumarDias(lunes, -91);
await db.query(`update atletas set esencial_inicio = $1 where id = any($2)`, [l13, [id.eva, id.fran, id.gema, id.hugo]]);
await semana('eva', l13, 2, 2); await semana('eva', sumarDias(l13, 70), 2, 1);    // Eva: llega entrenando a la 11
await semana('fran', l13, 2, 1); await semana('fran', sumarDias(l13, 77), 3, 3);   // Fran: llega entrenando a la 12
await semana('gema', l13, 2, 2);                                                  // Gema: no llegó
await semana('hugo', l13, 2, 2); await semana('hugo', sumarDias(l13, 77), 2, 2);   // Hugo: se dio de baja
await db.query(`update atletas set estado = 'baja' where id = $1`, [id.hugo]);
await como('eva');
let o = await rpc('esencial_orla');
check(o?.empezasteis === 4 && o.llegasteis === 2, `empezasteis 4 (también Hugo, que ya no está) y llegasteis entrenando 2 (${JSON.stringify(o)})`);
check(o.sesiones === 13 && o.semanas === 7 && o.con_nombre === false && o.nombres.length === 0, 'las sesiones (13) y las semanas cumplidas (7) de todos, también de quien ya no está; sin nombres de entrada');
await b.rpc('esencial_orla_nombre', { p_si: true });
await como('fran');
await b.rpc('esencial_orla_nombre', { p_si: true });
o = await rpc('esencial_orla');
check(JSON.stringify(o.nombres) === JSON.stringify(['Eva', 'Fran']) && o.con_nombre === true, 'los nombres (de pila), solo de quien elige salir');
await b.rpc('esencial_orla_nombre', { p_si: false });
o = await rpc('esencial_orla');
check(JSON.stringify(o.nombres) === JSON.stringify(['Eva']) && o.con_nombre === false, 'y se quita cuando quiere');
check((await rpc('esencial_mis_datos_146')).orla_con_nombre === false, '«Descargar mis datos» lo lleva');
await como('lucas');
check(/FBE Esencial/.test((await falla(() => b.rpc('esencial_orla_nombre', { p_si: true })))?.message || ''), 'quien lleva seguimiento no elige nada');
await db.exec(superusuario);
check((await db.query('select public.esencial_146() r')).rows[0].r === true, 'la sonda');

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
