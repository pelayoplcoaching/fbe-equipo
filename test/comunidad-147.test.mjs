// (147) La comunidad, tanda B2 (quinta parte): quedadas de verdad (el código para confirmar que estuviste, «Fuisteis N» y las
// salidas de carrera por grupos de ritmo). La base, en un Postgres local (PGlite), con quién puede qué.
// Uso: node test/comunidad-147.test.mjs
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
for (const [k, nombre] of [['ana', 'Ana López'], ['bea', 'Bea Ruiz'], ['carla', 'Carla Gil'], ['dani', 'Dani Sanz']]) {
  const u = await usuario(`${k}@x.test`);
  await su();
  const a = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ($1, $2, 'activo') returning id`, [nombre, u]))[0].id;
  P[k] = { u, a };
}
await como(coach, 'aal2');
await q('update public.comunidad_ajustes set activa = true');
const { ana: A, bea: B, carla: C, dani: D } = P;
for (const [p, nombre] of [[A, 'Ana L.'], [B, 'Bea R.'], [C, 'Carla G.']]) {
  await como(p.u);
  await q('select public.comunidad_unirme($1, $2, $3)', [nombre, VERSION, NORMAS]);
}
const evento = async (minutos, titulo = 'Rodaje del sábado') => {
  await como(coach, 'aal2');
  return (await q(`insert into public.comunidad_eventos (titulo, empieza_en, lugar) values ($1, now() + make_interval(mins => $2), 'El Retiro') returning id`, [titulo, minutos]))[0].id;
};
const responder = async (p, ev, va = true) => { await como(p.u); await q('select public.comunidad_evento_responder($1, $2)', [ev, va]); };

console.log('Salidas de carrera en grupo');
const ev = await evento(60 * 24);
await como(A.u);
check(/Solo quien organiza/.test(await motivo('select public.comunidad_evento_carrera($1, 10, $2)', [ev, ['5:00']])), 'un atleta no la convierte en salida de carrera (no la organiza)');
await como(coach, 'aal2');
check(/de 1 a 50 km/.test(await motivo('select public.comunidad_evento_carrera($1, 60, $2)', [ev, ['5:00']])) && /de 1 a 4 ritmos/.test(await motivo('select public.comunidad_evento_carrera($1, 10, $2)', [ev, ['5:00', '5:00']]))
  && /de 1 a 4 ritmos/.test(await motivo('select public.comunidad_evento_carrera($1, 10, $2)', [ev, ['12:00']])), 'la distancia y los ritmos, comprobados (sin repetir y como «5:30»)');
await q('select public.comunidad_evento_carrera($1, 10.5, $2)', [ev, ['5:00', '5:30', '6:00']]);
await su();
check(JSON.stringify((await q('select carrera from public.comunidad_eventos where id = $1', [ev]))[0].carrera) === JSON.stringify({ km: 10.5, ritmos: ['5:00', '5:30', '6:00'] }), 'el coach pone 10,5 km y tres ritmos');
await como(A.u);
check(/Apúntate primero/.test(await motivo('select public.comunidad_evento_ritmo($1, $2)', [ev, '5:30'])), 'sin apuntarse, no elige grupo');
await responder(A, ev); await q('select public.comunidad_evento_ritmo($1, $2)', [ev, '5:30']);
check(/no está en la salida/.test(await motivo('select public.comunidad_evento_ritmo($1, $2)', [ev, '4:00'])), 'solo los ritmos de la salida');
await responder(B, ev); await q('select public.comunidad_evento_ritmo($1, $2)', [ev, '5:30']);
await responder(C, ev); await q('select public.comunidad_evento_ritmo($1, $2)', [ev, '6:00']);
await como(C.u);
let rit = await q('select ritmo, nombre from public.comunidad_eventos_ritmos() where evento_id = $1', [ev]);
check(rit.length === 3 && rit.filter((x) => x.ritmo === '5:30').map((x) => x.nombre).join() === 'Ana L.,Bea R.', 'los del equipo ven los grupos de ritmo');
await como(coach, 'aal2');
await q('select public.comunidad_evento_carrera($1, 10, $2)', [ev, ['5:30']]);
await como(A.u);
rit = await q('select ritmo, nombre from public.comunidad_eventos_ritmos() where evento_id = $1', [ev]);
check(rit.length === 2 && rit.every((x) => x.ritmo === '5:30'), 'si el coach quita un ritmo, quien lo había elegido se queda sin grupo');
await como(D.u);
check((await q('select * from public.comunidad_eventos_ritmos()')).length === 0, 'quien no está en la comunidad, nada');

console.log('\nAsistencia de verdad');
const hoyEv = await evento(10, 'Quedada en el parque');
const lejos = await evento(60 * 24 * 3, 'La de dentro de tres días');
await como(A.u);
check(/Solo quien organiza/.test(await motivo('select public.comunidad_evento_codigo($1)', [hoyEv])), 'un atleta no ve el código');
await su();
check(/permission denied/.test(await (async () => { await como(A.u); return motivo('select * from public.comunidad_evento_codigos'); })()), 'ni lo lee de la tabla');
await como(coach, 'aal2');
const cod = await r1('select public.comunidad_evento_codigo($1) r', [hoyEv]);
check(/^[0-9]{4}$/.test(cod) && (await r1('select public.comunidad_evento_codigo($1) r', [hoyEv])) === cod, 'el coach ve el código (cuatro cifras), siempre el mismo');
check((await r1('select public.comunidad_evento_codigo($1) r', [lejos])) === null, 'la de dentro de tres días aún no tiene código');
await como(A.u);
check((await r1('select public.comunidad_evento_estuve($1, $2) r', [lejos, cod])) === 'cerrado', 'fuera de hora, «cerrado»');
const otro = cod === '0000' ? '0001' : '0000';
check((await r1('select public.comunidad_evento_estuve($1, $2) r', [hoyEv, otro])) === 'mal', 'un código que no es: «mal»');
check((await r1('select public.comunidad_evento_estuve($1, $2) r', [hoyEv, ` ${cod} `])) === 'ok' && (await r1('select public.comunidad_evento_estuve($1, $2) r', [hoyEv, cod])) === 'ya', 'el bueno: «ok» (y la segunda vez, «ya»)');
await como(B.u);
for (let i = 0; i < 4; i++) await q('select public.comunidad_evento_estuve($1, $2)', [hoyEv, otro]);
check((await r1('select public.comunidad_evento_estuve($1, $2) r', [hoyEv, otro])) === 'tope' && (await r1('select public.comunidad_evento_estuve($1, $2) r', [hoyEv, cod])) === 'tope', 'a los cinco fallos, ya no vale ni el bueno');
await como(C.u);
let pres = await q('select nombre, yo from public.comunidad_eventos_presentes() where evento_id = $1', [hoyEv]);
check(pres.length === 1 && pres[0].nombre === 'Ana L.' && !pres[0].yo, '«Fuisteis 1»: Carla ve que Ana estuvo');
await como(coach, 'aal2');
check((await q('select * from public.comunidad_eventos_presentes() where evento_id = $1', [hoyEv])).length === 1, 'el coach también');
await como(D.u);
check(/tienes que estar en la comunidad/.test(await motivo('select public.comunidad_evento_estuve($1, $2)', [hoyEv, cod])), 'quien no está en la comunidad no confirma');

console.log('\nLa quedada de un atleta');
await como(A.u);
const deAna = (await q(`insert into public.comunidad_eventos (titulo, empieza_en, lugar, creado_por) values ('Pierna juntos', now() + interval '5 minutes', 'Gimnasio Central', $1) returning id`, [A.u]))[0].id;
const codAna = await r1('select public.comunidad_evento_codigo($1) r', [deAna]);
check(/^[0-9]{4}$/.test(codAna), 'Ana, que la propone, ve su código');
await como(B.u);
check(/Solo quien organiza/.test(await motivo('select public.comunidad_evento_codigo($1)', [deAna])) && (await r1('select public.comunidad_evento_estuve($1, $2) r', [deAna, codAna])) === 'ok', 'Bea no lo ve, pero lo pone y queda como que estuvo');

console.log('\nDescargar mis datos y salir');
await como(A.u);
const datos = await r1('select public.comunidad_mis_datos_147() r');
check(datos.quedadas_en_las_que_estuve.length === 1 && datos.quedadas_en_las_que_estuve[0].evento === 'Quedada en el parque' && datos.ritmos_elegidos[0].ritmo === '5:30', '«Descargar mis datos» lleva dónde estuvo y su ritmo');
await q('select public.comunidad_salir(true)');
await su();
check((await q('select * from public.comunidad_evento_presentes where perfil_id = $1', [A.u])).length === 0, 'al salir borrando lo suyo, se van sus presencias');
check((await r1('select public.comunidad_147() r')) === true, 'la sonda');

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
