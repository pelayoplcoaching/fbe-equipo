// (143) La comunidad, tanda B2 (segunda parte): la pregunta del día y los rituales, las gracias, el bingo del mes, las quedadas
// que se repiten, el pulso (anónimo), publicar para un grupo y las horas del equipo. La base, en un Postgres local (PGlite),
// con quién puede qué.
// Uso: node test/comunidad-143.test.mjs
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
await q('update public.comunidad_ajustes set activa = true');
const { ana: A, bea: B, carla: C, dani: D } = P;
for (const [p, nombre] of [[A, 'Ana L.'], [B, 'Bea R.'], [C, 'Carla G.']]) {
  await como(p.u);
  await q('select public.comunidad_unirme($1, $2, $3)', [nombre, VERSION, NORMAS]);
}
const notis = async (uid) => { await su(); return q(`select clave, titulo, cuerpo from public.notificaciones where usuario_id = $1 order by creado_en`, [uid]); };
await su();
const hoy = (await q(`select to_char(fbe_privado.comunidad_hoy(), 'YYYY-MM-DD') r`))[0].r;
const mas = async (iso, n) => (await q(`select to_char($1::date + $2::integer, 'YYYY-MM-DD') r`, [iso, n]))[0].r;

console.log('La pregunta del día y los rituales');
await su();
const de = async (dia) => (await q('select pregunta, tipo from fbe_privado.comunidad_pregunta_de($1::date)', [dia]))[0];
let x = await de('2026-12-21');
check(x.tipo === 'lunes' && x.pregunta === '¿Cuál es tu objetivo de esta semana?', 'los lunes, «¿Cuál es tu objetivo de esta semana?» (rituales encendidos de entrada)');
x = await de('2026-12-25');
check(x.tipo === 'viernes' && x.pregunta === '¿Cuál ha sido tu victoria de la semana?', 'los viernes, «¿Cuál ha sido tu victoria de la semana?»');
x = await de('2026-12-22');
check(x.pregunta === null, 'el resto de días, nada (la pregunta ligera está apagada de entrada)');
await como(A.u);
check(/Solo el coach/.test(await motivo('select public.comunidad_ajustes_143(null, true, null)')), 'un atleta no cambia los ajustes');
await como(coach, 'aal2');
await q('select public.comunidad_ajustes_143(null, true, null)');
await su();
x = await de('2026-12-22');
const x2 = await de('2026-12-23');
check(x.tipo === 'ligera' && x.pregunta.startsWith('¿') && x2.pregunta !== x.pregunta, 'con la pregunta del día encendida, una ligera cada día (distinta al siguiente)');
await como(coach, 'aal2');
await q('select public.comunidad_ajustes_143(false, null, null)');
await su();
check((await de('2026-12-21')).tipo === 'ligera', 'con los rituales apagados, el lunes también va la ligera');
await como(coach, 'aal2');
await q('select public.comunidad_ajustes_143(true, false, null)');
check(/entre hoy y dentro de dos meses/.test(await motivo('select public.comunidad_pregunta_poner($1::date, $2)', [await mas(hoy, -1), '¿Qué tal?'])), 'el coach no pone pregunta para ayer');
await q('select public.comunidad_pregunta_poner($1::date, $2)', [hoy, '¿Qué entrenas hoy?']);
const rit = await r1('select public.comunidad_rituales() r');
check(rit.rituales === true && rit.pregunta_dia === false && rit.dias.length === 14 && rit.dias[0].tipo === 'coach' && rit.dias[0].pregunta === '¿Qué entrenas hoy?',
  'el coach ve los ajustes y las preguntas de los próximos 14 días (hoy, la suya)');
await como(A.u);
check(/Solo el coach/.test(await motivo('select public.comunidad_pregunta_poner($1::date, $2)', [hoy, '¿Y tú?'])) && (await r1('select public.comunidad_rituales() r')) === null,
  'un atleta no pone la pregunta ni ve lo del coach');
let pd = await r1('select public.comunidad_pregunta_dia() r');
check(pd.pregunta === '¿Qué entrenas hoy?' && pd.tipo === 'coach' && pd.respuestas.length === 0, 'el atleta ve la pregunta de hoy');
await q('select public.comunidad_pregunta_responder($1)', ['  Pierna,   como cada martes  ']);
check(/80 letras/.test(await motivo('select public.comunidad_pregunta_responder($1)', ['x'.repeat(81)])), 'la respuesta, como mucho 80 letras');
await como(B.u); await q('select public.comunidad_pregunta_responder($1)', ['Empuje']);
await como(C.u); await q('select public.comunidad_pregunta_responder($1)', ['Descanso']);
await como(B.u);
pd = await r1('select public.comunidad_pregunta_dia() r');
check(pd.respuestas.length === 3 && pd.respuestas[0].texto === 'Pierna, como cada martes' && pd.respuestas[1].yo === true, 'se ven las de todos, en una línea (espacios recogidos), la tuya marcada');
await como(A.u); await q('select public.comunidad_bloquear($1, true)', [C.u]).catch(async () => { await su(); await q('insert into public.comunidad_bloqueos (quien, a_quien) values ($1, $2)', [A.u, C.u]); });
await como(A.u);
pd = await r1('select public.comunidad_pregunta_dia() r');
check(pd.respuestas.length === 2 && !pd.respuestas.some((r) => r.perfil_id === C.u), 'quien ha bloqueado a alguien no ve su respuesta');
await como(coach, 'aal2');
check(/tienes que estar en la comunidad/.test(await motivo('select public.comunidad_pregunta_responder($1)', ['Yo'])), 'el coach no contesta (modera)');
await q('select public.comunidad_pregunta_quitar($1::date, $2)', [hoy, B.u]);
pd = await r1('select public.comunidad_pregunta_dia() r');
check(pd.respuestas.length === 2 && !pd.respuestas.some((r) => r.perfil_id === B.u), 'el coach quita una respuesta');
await como(A.u); await q('select public.comunidad_pregunta_responder($1)', ['']);
pd = await r1('select public.comunidad_pregunta_dia() r');
check(!pd.respuestas.some((r) => r.perfil_id === A.u), 'vacía, quita la tuya');
await q('select public.comunidad_pregunta_responder($1)', ['Pierna']);
await como(D.u);
check((await r1('select public.comunidad_pregunta_dia() r')) === null && /tienes que estar/.test(await motivo('select public.comunidad_pregunta_responder($1)', ['Hola'])),
  'quien no está en la comunidad no la ve ni contesta');

console.log('Gracias');
await como(A.u);
check(/Elige a quién/.test(await motivo('select public.comunidad_dar_gracias($1, $2)', [A.u, 'por todo'])), 'no te das las gracias a ti');
check(/no está en el equipo/.test(await motivo('select public.comunidad_dar_gracias($1, $2)', [D.u, 'por todo'])), 'solo a alguien del equipo');
check(/no está en el equipo/.test(await motivo('select public.comunidad_dar_gracias($1, $2)', [C.u, 'por todo'])), 'ni a quien has bloqueado');
check(/entre 3 y 140/.test(await motivo('select public.comunidad_dar_gracias($1, $2)', [B.u, 'ok'])), 'cuenta por qué (de 3 a 140 letras)');
const g1 = await r1('select public.comunidad_dar_gracias($1, $2) r', [B.u, 'por animarme el lunes']);
const g2 = await r1('select public.comunidad_dar_gracias($1, $2) r', [coach, 'por la sesión nueva']);
check(!!g1 && !!g2, 'Ana da las gracias a Bea y al coach');
const nb = (await notis(B.u)).filter((n) => n.clave === `gracias-${g1}`);
check(nb.length === 1 && nb[0].titulo === 'Ana L. te da las gracias 🙏' && nb[0].cuerpo === 'por animarme el lunes', 'a Bea le llega el aviso con el porqué');
for (let i = 0; i < 3; i++) await (async () => { await como(A.u); await q('select public.comunidad_dar_gracias($1, $2)', [B.u, `por todo ${i}`]); })();
await como(A.u);
check(/cinco veces/.test(await motivo('select public.comunidad_dar_gracias($1, $2)', [B.u, 'por todo otra vez'])), 'como mucho cinco al día');
await como(C.u);
let gl = await r1('select public.comunidad_gracias_lista() r');
check(Array.isArray(gl) && gl.length === 0, 'quien está bloqueado por Ana no ve las gracias de Ana');
await como(B.u);
gl = await r1('select public.comunidad_gracias_lista() r');
check(gl.length === 5 && gl.some((g) => g.id === g1 && g.para_mi && !g.mia) && gl.some((g) => g.para === coach), 'Bea ve las de esta semana (las suyas marcadas), también al coach');
check(/no es tuyo/.test(await motivo('select public.comunidad_gracias_borrar($1)', [g2])), 'nadie quita las gracias de otro');
await como(coach, 'aal2');
await q('select public.comunidad_gracias_borrar($1)', [g2]);
await como(A.u);
await q('select public.comunidad_gracias_borrar($1)', [g1]);
gl = await r1('select public.comunidad_gracias_lista() r');
check(gl.length === 3 && !gl.some((g) => g.id === g1 || g.id === g2), 'las quita quien las dio, o el coach');

console.log('El bingo del mes');
await su();
const orden = await r1(`select fbe_privado.comunidad_bingo_casillas($1::date) r`, [`${hoy.slice(0, 8)}01`]);
const otro = await r1(`select fbe_privado.comunidad_bingo_casillas('2026-01-01'::date) r`);
check(orden.length === 9 && new Set(orden).size === 9 && orden.join() !== otro.join(), 'nueve casillas distintas, en otro orden cada mes');
check(await r1(`select fbe_privado.comunidad_bingo_lineas($1, $2) r`, [orden, [orden[0], orden[4], orden[8]]]) === 1
  && await r1(`select fbe_privado.comunidad_bingo_lineas($1, $2) r`, [orden, [orden[0], orden[1]]]) === 0
  && await r1(`select fbe_privado.comunidad_bingo_lineas($1, $2) r`, [orden, orden]) === 8, 'las líneas: filas, columnas y diagonales');
await como(A.u);
await q(`insert into public.comunidad_posts (tipo, texto) values ('post', 'Hoy pierna')`);
let bg = await r1('select public.comunidad_bingo() r');
check(bg.orden.join() === orden.join() && ['pregunta', 'gracias', 'publicar'].every((k) => bg.hechas.includes(k)) && !bg.hechas.includes('animar'),
  `se marca solo lo que ya ha hecho (${bg.hechas.join(', ')})`);
check(bg.equipo.personas === 3 && bg.equipo.con_bingo === 0, 'del equipo, solo cuántos');
await como(coach, 'aal2');
bg = await r1('select public.comunidad_bingo() r');
check(bg.hechas === null && bg.equipo.personas === 3, 'el coach ve el cartón y los recuentos, sin casillas propias');

console.log('Quedadas que se repiten');
await como(coach, 'aal2');
const empieza = (await q(`select ((($1::date + 2)::timestamp + time '10:00') at time zone 'Europe/Madrid') as t`, [hoy]))[0].t;
const ev = (await q(`insert into public.comunidad_eventos (titulo, empieza_en, lugar) values ('Rodaje del sábado', $1, 'El Retiro') returning id`, [empieza]))[0].id;
await como(A.u);
check(/Solo el coach/.test(await motivo('select public.comunidad_evento_repetir($1, 3)', [ev])), 'un atleta no repite un evento');
await como(coach, 'aal2');
check(/Entre 1 y 12/.test(await motivo('select public.comunidad_evento_repetir($1, 20)', [ev])), 'de 1 a 12 semanas más');
check(await r1('select public.comunidad_evento_repetir($1, 3) r', [ev]) === 3, 'el coach lo repite tres semanas más');
check(/ya se repite/.test(await motivo('select public.comunidad_evento_repetir($1, 2)', [ev])), 'no se repite dos veces');
await su();
const serie = await q(`select id, serie_id, to_char(empieza_en at time zone 'Europe/Madrid', 'YYYY-MM-DD HH24:MI') l from public.comunidad_eventos order by empieza_en`);
check(serie.length === 4 && new Set(serie.map((s) => s.serie_id)).size === 1 && serie.every((s) => s.l.endsWith('10:00'))
  && serie[1].l.slice(0, 10) === await mas(serie[0].l.slice(0, 10), 7), 'cuatro eventos, la misma serie, cada semana a las 10:00 (hora de Madrid)');
await como(A.u);
check((await q('select serie_id from public.comunidad_eventos')).every((s) => s.serie_id), 'el atleta ve que se repiten');
await como(coach, 'aal2');
check(await r1('select public.comunidad_serie_cancelar($1) r', [serie[0].serie_id]) === 4, 'cancelar las que quedan de la serie');

console.log('El pulso (anónimo)');
await como(A.u);
check(/no está en marcha/.test(await motivo('select public.comunidad_pulso_votar(4)')), 'apagado de entrada');
check((await r1('select public.comunidad_pulso_estado() r')).activo === false, 'el atleta ve que no está en marcha');
await como(coach, 'aal2');
await q('select public.comunidad_ajustes_143(null, null, true)');
await como(A.u);
check(/Del 1 al 5/.test(await motivo('select public.comunidad_pulso_votar(6)')), 'del 1 al 5');
await q('select public.comunidad_pulso_votar(4)');
check(/ya has contestado/.test(await motivo('select public.comunidad_pulso_votar(5)')), 'una vez al mes');
check((await r1('select public.comunidad_pulso_estado() r')).hecho === true, 'el atleta ve que ya ha contestado');
await como(B.u); await q('select public.comunidad_pulso_votar(5)');
await como(coach, 'aal2');
let pu = await r1('select public.comunidad_pulso_estado() r');
check(pu.activo && pu.meses[0].n === 2 && pu.meses[0].media === null && pu.meses[0].reparto === null, 'con dos respuestas, el coach solo ve cuántas (sin media)');
await como(C.u); await q('select public.comunidad_pulso_votar(3)');
await como(coach, 'aal2');
pu = await r1('select public.comunidad_pulso_estado() r');
check(pu.meses[0].n === 3 && Number(pu.meses[0].media) === 4 && pu.meses[0].reparto.join() === '0,0,1,1,1', 'con tres, la media y el reparto');
await su();
const cols = (await q(`select column_name from information_schema.columns where table_schema = 'public' and table_name = 'comunidad_pulso'`)).map((c) => c.column_name).sort().join();
check(cols === 'mes,n', 'lo que se contesta no se guarda con el nombre: solo los recuentos del mes');
await como(A.u);
check(/permission denied/.test(await motivo('select * from public.comunidad_pulso')) || (await q('select * from public.comunidad_pulso')).length === 0, 'nadie lee la tabla directamente');

console.log('Publicar para un grupo');
await su();
await q('update public.atletas set carrera = true where id = $1', [A.a]);
await q(`update public.atletas set modalidad = 'por_su_cuenta' where id = $1`, [C.a]);
await q(`update public.comunidad_miembros set creado_en = now() - interval '60 days' where perfil_id in ($1, $2)`, [A.u, C.u]);
await como(coach, 'aal2');
const gr = await r1('select public.comunidad_grupos() r');
check(gr.corredores === 1 && gr.esencial === 1 && gr.nuevos === 1, `el coach ve cuántos hay en cada grupo (${JSON.stringify(gr)})`);
const pc = (await q(`insert into public.comunidad_posts (tipo, texto, para_grupo) values ('aviso', 'Domingo, rodaje largo', 'corredores') returning id`))[0].id;
await su();
check((await q('select para_grupo from public.comunidad_posts where id = $1', [pc]))[0].para_grupo === 'corredores', 'el aviso queda para los corredores');
await como(A.u);
check((await q('select id from public.comunidad_posts where id = $1', [pc])).length === 1, 'Ana (corredora) lo ve');
await como(B.u);
check((await q('select id from public.comunidad_posts where id = $1', [pc])).length === 0, 'Bea no lo ve');
check(!(await r1('select public.comunidad_post_visible($1) r', [pc])) && !!(await motivo(`insert into public.comunidad_comentarios (post_id, texto) values ($1, 'Voy')`, [pc])),
  'ni lo puede comentar');
const na = (await notis(A.u)).filter((n) => n.clave === `comunidad_aviso:${pc}`), nbb = (await notis(B.u)).filter((n) => n.clave === `comunidad_aviso:${pc}`);
check(na.length === 1 && nbb.length === 0, 'el aviso al móvil, solo a los del grupo');
const pn = await (async () => { await como(coach, 'aal2'); return (await q(`insert into public.comunidad_posts (tipo, texto, para_grupo) values ('aviso', 'Bienvenidos', 'nuevos') returning id`))[0].id; })();
await como(B.u);
const vB = (await q('select id from public.comunidad_posts where id = $1', [pn])).length;
await como(A.u);
check(vB === 1 && (await q('select id from public.comunidad_posts where id = $1', [pn])).length === 0, 'para los nuevos: lo ve Bea (entró hace poco) y no Ana');
const pp = (await q(`insert into public.comunidad_posts (tipo, texto, para_grupo) values ('post', 'Para los míos', 'corredores') returning id`))[0].id;
await su();
check((await q('select para_grupo from public.comunidad_posts where id = $1', [pp]))[0].para_grupo === null, 'un atleta no publica para un grupo (sale para todos)');
await como(coach, 'aal2');
await motivo(`update public.comunidad_posts set para_grupo = null where id = $1`, [pc]);
await su();
check((await q('select para_grupo from public.comunidad_posts where id = $1', [pc]))[0].para_grupo === 'corredores', 'después de publicarlo, el grupo no cambia');

console.log('Las horas del equipo');
await como(A.u);
check((await r1(`select public.comunidad_horas('muro') r`)) === null, 'cuándo está el equipo en el muro, solo para el coach');
let hs = await r1(`select public.comunidad_horas('entreno') r`);
check(hs.pocos === true && hs.personas === 0, 'con menos de 3 personas, nada de horas');
await su();
const ej = (await q(`insert into public.ejercicios (nombre) values ('Sentadilla') returning id`))[0].id;
let nb2 = 0;
const entreno = async (p, hora) => {
  const b = (await q(`insert into public.bloques (atleta_id, nombre, numero, fecha_inicio, estado) values ($1, 'Bloque', $2, $3, 'activo') returning id`, [p.a, ++nb2 + 10, hoy]))[0].id;
  const w = (await q(`insert into public.semanas (bloque_id, numero, fecha_inicio, programacion) values ($1, 1, $2, 'programada') returning id`, [b, hoy]))[0].id;
  const s = (await q(`insert into public.sesiones (semana_id, orden, nombre) values ($1, 0, 'Sesión') returning id`, [w]))[0].id;
  const se = (await q(`insert into public.sesion_ejercicios (sesion_id, ejercicio_id, orden, series, reps_min, reps_max) values ($1, $2, 1, 2, 5, 8) returning id`, [s, ej]))[0].id;
  await q(`insert into public.series (sesion_ejercicio_id, numero, kg, reps, registrada_en) values ($1, 1, 50, 5, (($2::date - 1)::timestamp + make_time($3, 15, 0)) at time zone 'Europe/Madrid'),
           ($1, 2, 50, 5, (($2::date - 1)::timestamp + make_time($3, 25, 0)) at time zone 'Europe/Madrid')`, [se, hoy, hora]);
};
await entreno(A, 7); await entreno(B, 7); await entreno(C, 19);
await como(B.u);
hs = await r1(`select public.comunidad_horas('entreno') r`);
check(hs.personas === 3 && hs.horas.length === 24 && hs.horas[7] === 2 && hs.horas[19] === 1 && hs.dias.reduce((a, b) => a + b, 0) === 3,
  'con 3, cuántas personas entrenan a cada hora (las 7, dos; las 19, una) y cada día');
await su(); await q('update public.comunidad_miembros set sin_ranking = true where perfil_id = $1', [C.u]);
await como(B.u);
hs = await r1(`select public.comunidad_horas('entreno') r`);
check(hs.pocos === true && hs.personas === 2, 'quien no sale en el ranking no cuenta');
await como(coach, 'aal2');
hs = await r1(`select public.comunidad_horas('muro') r`);
check(hs && typeof hs.personas === 'number', 'el coach ve cuándo está el equipo en el muro');

console.log('Salir y «Descargar mis datos»');
await como(B.u);
await q('select public.comunidad_pregunta_responder($1)', ['Empuje otra vez']);
const md = await r1('select public.comunidad_mis_datos_143() r');
check(md.pregunta_del_dia.length === 1 && md.pregunta_del_dia[0].pregunta === '¿Qué entrenas hoy?' && md.gracias_recibidas.length === 3 && md.pulso_contestado.length === 1,
  'en «Descargar mis datos»: sus respuestas (con la pregunta), las gracias y qué meses contestó el pulso (no qué contestó)');
await q('select public.comunidad_salir(true)');
await su();
check(Number((await q('select count(*) n from public.comunidad_dia_respuestas where perfil_id = $1', [B.u]))[0].n) === 0
  && Number((await q('select count(*) n from public.comunidad_gracias where de = $1 or para = $1', [B.u]))[0].n) === 0, 'al salir borrando lo suyo, se van sus respuestas y sus gracias');
await como(A.u);
check(await r1('select public.comunidad_143() r') === true, 'la sonda de la 143');

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
