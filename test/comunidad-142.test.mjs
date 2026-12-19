// (142) El amigo invisible de ánimos: el coach lo organiza, quien quiere se apunta, la base sortea el primer día (en un círculo,
// sin juntar a quien ha bloqueado a otro), cada uno anima en secreto a quien le toca (frases de una lista, hasta 3 al día) y al
// terminar se descubre. La base, en un Postgres local (PGlite), con quién puede qué.
// Uso: node test/comunidad-142.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

const db = new PGlite();
await aplicarEsquema(db);
const claims = (uid, aal = 'aal1') => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid, aal }) : ''}', false);`;
const su = async () => db.exec(`reset role; ${claims('')}`);
const como = async (uid, aal = 'aal1') => db.exec(`reset role; ${claims(uid, aal)} set role authenticated;`);
const q = async (sql, params = []) => (await db.query(sql, params)).rows;
const r1 = async (sql, params = []) => (await q(sql, params))[0]?.r;
const motivo = async (sql, params = []) => { try { await db.query(sql, params); return ''; } catch (e) { return e.message; } };
const usuario = async (email) => { await su(); return (await q('insert into auth.users (email) values ($1) returning id', [email]))[0].id; };
const VERSION = 'comunidad-2026-11-b', NORMAS = 'normas-2026-11';

const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach', nombre = 'Pelayo' where id = $1`, [coach]);
const P = {};
for (const [k, nombre, hex] of [['ana', 'Ana López', 'a1'], ['bea', 'Bea Ruiz', 'b2'], ['carla', 'Carla Gil', 'c3'], ['dani', 'Dani Sanz', 'd5']]) {
  const u = await usuario(`${k}@x.test`);
  await su();
  const a = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ($1, $2, 'activo') returning id`, [nombre, u]))[0].id;
  P[k] = { u, a };
  await como(u);
  await q('select public.registrar_iphone_push($1)', [hex.repeat(32)]);
}
await como(coach, 'aal2');
await q('select public.registrar_iphone_push($1)', ['e6'.repeat(32)]);
await q('update public.comunidad_ajustes set activa = true');
const { ana: A, bea: B, carla: C, dani: D } = P;
for (const [p, nombre] of [[A, 'Ana L.'], [B, 'Bea R.'], [C, 'Carla G.'], [D, 'Dani S.']]) {
  await como(p.u);
  await q('select public.comunidad_unirme($1, $2, $3)', [nombre, VERSION, NORMAS]);
}
const notis = async (uid) => { await su(); return q(`select clave, titulo, cuerpo, url from public.notificaciones where usuario_id = $1 order by creado_en`, [uid]); };


await su();
const hoy = (await q(`select to_char(fbe_privado.comunidad_hoy(), 'YYYY-MM-DD') r`))[0].r;
const mas = async (iso, n) => (await q(`select to_char($1::date + $2::integer, 'YYYY-MM-DD') r`, [iso, n]))[0].r;
const amigo = async (p) => { if (p === 'coach') await como(coach, 'aal2'); else await como(p.u); return r1('select public.comunidad_amigo() r'); };
// Mover la ronda en el tiempo (como si pasaran los días)
const mover = async (id, empieza) => { await su(); await q('update public.comunidad_amigo_rondas set empieza = $2::date, acaba = $2::date + 6 where id = $1', [id, empieza]); };
const nombres = { [A.u]: 'Ana L.', [B.u]: 'Bea R.', [C.u]: 'Carla G.', [D.u]: 'Dani S.' };

console.log('Organizar y apuntarse');
await como(A.u);
check(/Solo el coach/.test(await motivo(`select public.comunidad_amigo_organizar($1::date)`, [await mas(hoy, 3)])), 'un atleta no organiza el amigo invisible');
await como(coach, 'aal2');
check(/entre mañana y dentro de un mes/.test(await motivo(`select public.comunidad_amigo_organizar($1::date)`, [hoy])) && /entre mañana/.test(await motivo(`select public.comunidad_amigo_organizar($1::date)`, [await mas(hoy, 40)])),
  'que empiece entre mañana y dentro de un mes');
const r1d = await r1(`select public.comunidad_amigo_organizar($1::date) r`, [await mas(hoy, 2)]);
check(!!r1d && /Ya hay un amigo invisible/.test(await motivo(`select public.comunidad_amigo_organizar($1::date)`, [await mas(hoy, 5)])), 'el coach lo organiza (uno a la vez)');
for (const p of [A, B, C, D]) { await como(p.u); await q('select public.comunidad_amigo_apuntarme($1, true)', [r1d]); }
await como(D.u); await q('select public.comunidad_amigo_apuntarme($1, false)', [r1d]);
await como(D.u); await q('select public.comunidad_amigo_apuntarme($1, true)', [r1d]);
let a = await amigo(A);
check(a.estado === 'apuntarse' && a.apuntados === 4 && a.yo_apuntado === true && a.a_quien === null && a.participantes === 0, `antes de empezar: «apuntarse», con cuántos van (${a.apuntados}); nadie sabe aún a quién anima`);
const c0 = await amigo('coach');
check(c0.coach === true && c0.apuntados === 4 && c0.a_quien === null, 'el coach ve cuántos se han apuntado');
// Ana ha bloqueado a Bea: el sorteo no los junta (con cuatro se puede)
await como(A.u); await q('select public.comunidad_bloquear($1, true)', [B.u]).catch(async () => { await su(); await q('insert into public.comunidad_bloqueos (quien, a_quien) values ($1, $2)', [A.u, B.u]); });

console.log('El sorteo y los ánimos');
await mover(r1d, hoy);
check(/sorteo está hecho/.test(await (async () => { await como(C.u); return motivo('select public.comunidad_amigo_apuntarme($1, false)', [r1d]); })()), 'el primer día ya no se puede apuntar ni borrar');
a = await amigo(A);
check(a.estado === 'en_marcha' && a.participantes === 4 && !!a.a_quien && a.a_quien.perfil_id !== A.u && a.a_quien.nombre === nombres[a.a_quien.perfil_id] && a.era === null,
  `el primer día, al mirarlo, se sortea: a Ana le toca ${a.a_quien.nombre}; quién la anima a ella, no lo sabe`);
await su();
const parejas = await q('select de, para from public.comunidad_amigo_parejas where ronda_id = $1', [r1d]);
const sig = Object.fromEntries(parejas.map((x) => [x.de, x.para]));
let x = A.u, vuelta = 0; do { x = sig[x]; vuelta++; } while (x !== A.u && vuelta < 10);
check(parejas.length === 4 && new Set(parejas.map((p) => p.para)).size === 4 && vuelta === 4, 'un solo círculo: cada uno anima a uno y le anima otro, sin repetir');
check(!parejas.some((p) => (p.de === A.u && p.para === B.u) || (p.de === B.u && p.para === A.u)), 'y no junta a quien ha bloqueado a otro');
const n1 = await notis(A.u);
check(n1.some((n) => n.clave === `amigo-sorteo-${r1d}-${A.u}` && /Ya tienes amigo invisible/.test(n.titulo)), 'a cada uno le llega «Ya tienes amigo invisible 🎁»');
await amigo(B);
await su();
check((await q('select count(*)::int n from public.comunidad_amigo_parejas where ronda_id = $1', [r1d]))[0].n === 4, 'el sorteo se hace una sola vez');
const paraA = sig[A.u];
await como(A.u);
await q('select public.comunidad_amigo_animar(1::smallint)');
await q('select public.comunidad_amigo_animar(6::smallint)');
await q('select public.comunidad_amigo_animar(0::smallint)');
check(/tres ánimos/.test(await motivo('select public.comunidad_amigo_animar(2::smallint)')) && /no existe/.test(await motivo('select public.comunidad_amigo_animar(9::smallint)')), 'hasta tres ánimos al día, y solo de la lista');
const nP = (await notis(paraA)).filter((n) => /^amigo-animo-/.test(n.clave));
check(nP.length === 3 && nP[0].titulo === 'Tu amigo invisible te ha animado 🎁' && nP[0].cuerpo === 'Se nota tu constancia.' && !nP.some((n) => /Ana/.test(`${n.titulo} ${n.cuerpo}`)),
  'a quien le toca le llega el ánimo, sin el nombre de quien lo manda');
const quien = [A, B, C, D].find((p) => p.u === paraA);
const rp = await amigo(quien);
check(rp.recibidos.length === 3 && rp.recibidos[0].frase === 1 && !JSON.stringify(rp.recibidos).includes(A.u) && rp.era === null, 'lo ve en su tarjeta: las frases y cuándo, sin quién');
a = await amigo(A);
check(a.mandados === 3 && a.mandados_hoy === 3, 'y Ana, cuántos lleva');
const c1 = await amigo('coach');
check(c1.total_animos === 3 && c1.participantes === 4 && c1.a_quien === null && c1.era === null && !('recibidos' in c1 && c1.recibidos.length), 'el coach solo ve cuántos ánimos hay: nunca las parejas');
await como(A.u);
const directo = [await motivo('select * from public.comunidad_amigo_parejas'), await motivo('select * from public.comunidad_amigo_animos')];
check(directo.every((m) => /permission denied|permiso/i.test(m)), 'nadie lee las tablas directamente (todo va por las funciones)');
await como(coach, 'aal2');
check(/Para esto tienes que estar/.test(await motivo('select public.comunidad_amigo_animar(1::smallint)')), 'el coach no anima en el amigo invisible');

console.log('Al terminar');
await mover(r1d, await mas(hoy, -7));
const rf = await amigo(quien);
check(rf.estado === 'terminada' && rf.era?.perfil_id === A.u && rf.era?.nombre === 'Ana L.' && rf.a_quien?.perfil_id === sig[quien.u], `al terminar, se descubre: a ${nombres[quien.u]} la animaba Ana`);
await como(A.u);
check(/no está en marcha/.test(await motivo('select public.comunidad_amigo_animar(1::smallint)')), 'terminado, ya no se manda nada');
await como(quien.u);
const md = await r1('select public.comunidad_mis_datos_142() r');
check(md.amigo_invisible_animos_recibidos.length === 3 && md.amigo_invisible_animos_recibidos[0].de === 'Ana L.' && md.amigo_invisible_apuntado.length === 1 && md.amigo_invisible_animabas_a.length === 1,
  '«Descargar mis datos» lleva a qué se apuntó, a quién animaba y los ánimos (con quién, una vez descubierto)');

console.log('Cuando no sale');
await su(); await q('update public.comunidad_amigo_rondas set empieza = empieza - 30, acaba = acaba - 30 where id = $1', [r1d]);
await como(coach, 'aal2');
const r2 = await r1(`select public.comunidad_amigo_organizar($1::date) r`, [await mas(hoy, 1)]);
for (const p of [A, B]) { await como(p.u); await q('select public.comunidad_amigo_apuntarme($1, true)', [r2]); }
await mover(r2, hoy);
const pocos = await amigo(A);
check(pocos.estado === 'cancelada' && pocos.motivo === 'pocos' && (await notis(B.u)).some((n) => n.clave === `amigo-pocos-${r2}-${B.u}`), 'con menos de 3, no sale (y se lo dice a quien se apuntó)');
await su(); await q('delete from public.comunidad_amigo_rondas where id = $1', [r2]);
await como(coach, 'aal2');
const r3 = await r1(`select public.comunidad_amigo_organizar($1::date) r`, [await mas(hoy, 4)]);
await como(C.u); await q('select public.comunidad_amigo_apuntarme($1, true)', [r3]);
await como(coach, 'aal2'); await q('select public.comunidad_amigo_cancelar($1)', [r3]);
const canc = await amigo(C);
check(canc.estado === 'cancelada' && canc.motivo === 'coach' && (await notis(C.u)).some((n) => n.clave === `amigo-cancelado-${r3}-${C.u}`), 'el coach lo puede cancelar (y se lo dice a quien se apuntó)');

console.log('Al salir de la comunidad');
await su(); await q('delete from public.comunidad_amigo_rondas where id = $1', [r3]);
await como(coach, 'aal2');
const r4 = await r1(`select public.comunidad_amigo_organizar($1::date) r`, [await mas(hoy, 4)]);
await como(D.u); await q('select public.comunidad_amigo_apuntarme($1, true)', [r4]);
await q('select public.comunidad_salir(false)');
await su();
check((await q('select count(*)::int n from public.comunidad_amigo_apuntados where ronda_id = $1 and perfil_id = $2', [r4, D.u]))[0].n === 0, 'al salir, deja de estar apuntado a lo que aún no se ha sorteado');
await como(quien.u); await q('select public.comunidad_salir(true)');
await su();
check((await q('select count(*)::int n from public.comunidad_amigo_animos where para = $1 or de = $1', [quien.u]))[0].n === 0, 'y si borra lo suyo, se van sus ánimos (mandados y recibidos)');
await como(A.u);
check(await r1('select public.comunidad_142() r') === true, 'la sonda: la base tiene la 142');

console.log(`\n${ok} correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
