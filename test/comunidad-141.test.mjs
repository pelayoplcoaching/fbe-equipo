// (141) La comunidad, tanda del 19/12, primera parte con base: los retos entre amigos, las temporadas del ranking, la llama del
// equipo, «Mis personas», el gimnasio y el estado, las competiciones y «Me ha servido». La base, en un Postgres local (PGlite), con
// quién puede qué.
// Uso: node test/comunidad-141.test.mjs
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
for (const [p, nombre] of [[A, 'Ana L.'], [B, 'Bea R.'], [C, 'Carla G.']]) {
  await como(p.u);
  await q('select public.comunidad_unirme($1, $2, $3)', [nombre, VERSION, NORMAS]);
}
const notis = async (uid) => { await su(); return q(`select clave, titulo, cuerpo, url from public.notificaciones where usuario_id = $1 order by creado_en`, [uid]); };

// Las fechas (de Madrid): el lunes de esta semana, el trimestre y un lunes del trimestre anterior
await su();
const F = (await q(`with h as (select (now() at time zone 'Europe/Madrid')::date d), l as (select d - (extract(isodow from d)::integer - 1) lunes, d from h)
  select to_char(l.d, 'YYYY-MM-DD') hoy, to_char(l.lunes, 'YYYY-MM-DD') lunes, to_char(date_trunc('quarter', l.d::timestamp)::date, 'YYYY-MM-DD') trimestre,
         to_char((date_trunc('quarter', l.d::timestamp)::date - 30) - (extract(isodow from (date_trunc('quarter', l.d::timestamp)::date - 30))::integer - 1), 'YYYY-MM-DD') lunes_antes from l`))[0];
const mas = async (iso, n) => (await q(`select to_char($1::date + $2::integer, 'YYYY-MM-DD') r`, [iso, n]))[0].r;
// Una semana publicada de un atleta que empieza ese lunes, con n sesiones y las primeras «hechas» terminadas (una por día)
let nBloque = 0;
const semana = async (p, lunes, n, hechas) => {
  await su();
  const b = (await q(`insert into public.bloques (atleta_id, nombre, numero, fecha_inicio, estado) values ($1, 'Bloque', $2, $3, 'activo') returning id`, [p.a, ++nBloque, lunes]))[0].id;
  const w = (await q(`insert into public.semanas (bloque_id, numero, fecha_inicio, programacion) values ($1, 1, $2, 'programada') returning id`, [b, lunes]))[0].id;
  for (let i = 0; i < n; i++) {
    await q(`insert into public.sesiones (semana_id, orden, nombre, completada, fecha_realizada) values ($1, $2, $3, $4, case when $4 then $5::date + $2::integer else null end)`, [w, i, `Sesión ${i + 1}`, i < hechas, lunes]);
  }
};
const L1 = await mas(F.lunes, -7), L2 = await mas(F.lunes, -14);
// La semana pasada: Ana y Bea, completa; Carla, a medias. La anterior: solo Ana completa. Y una del trimestre anterior: Bea y Carla
await semana(A, L1, 2, 2); await semana(B, L1, 2, 2); await semana(C, L1, 2, 1);
await semana(A, L2, 2, 2); await semana(B, L2, 2, 1); await semana(C, L2, 2, 0);
await semana(B, F.lunes_antes, 2, 2); await semana(C, F.lunes_antes, 3, 3);
const enTrimestre = (l) => l >= F.trimestre;

console.log('Retos entre amigos');
await como(A.u);
const reto = await r1(`select public.comunidad_reto_amigos_crear('Entre los tres, 10 sesiones', 'meta', 'sesiones', 10, $1::date, $2::date) r`, [L2, await mas(F.lunes, 13)]);
check(/^[A-HJ-NP-Z2-9]{6}$/.test(reto.codigo) && !!reto.id, `Ana crea un reto de meta común: con su código de seis letras y números (${reto.codigo})`);
check(/entre 3 y 60/.test(await motivo(`select public.comunidad_reto_amigos_crear('x')`)) && /objetivo/.test(await motivo(`select public.comunidad_reto_amigos_crear('Sin objetivo', 'meta', 'sesiones', null)`))
  && /no existe/.test(await motivo(`select public.comunidad_reto_amigos_crear('Con kilos', 'ranking', 'kilos')`)) && /tres meses/.test(await motivo(`select public.comunidad_reto_amigos_crear('Muy largo', 'ranking', 'sesiones', null, $1::date, $1::date + 200)`, [F.hoy])),
  'ni sin título, ni de meta sin objetivo, ni de otra medida (nunca kilos), ni de más de tres meses');
await como(B.u);
check((await r1(`select public.comunidad_reto_amigos_unirme($1) r`, [` ${reto.codigo.toLowerCase()} `])) === reto.id, 'Bea entra con el código (da igual en minúsculas o con espacios)');
check((await r1(`select public.comunidad_reto_amigos_unirme($1) r`, [reto.codigo])) === reto.id && (await q(`select 1 from public.comunidad_retos_amigos_miembros`)).length === 1, 'entrar dos veces no la apunta dos veces (y solo ve su fila)');
check(/ningún reto en marcha/.test(await motivo(`select public.comunidad_reto_amigos_unirme('ZZZZZZ')`)), 'con un código que no existe, lo dice');
check((await notis(A.u)).some((n) => n.titulo === 'Bea R. se ha unido a tu reto' && n.cuerpo === 'Entre los tres, 10 sesiones'), 'a Ana le llega «Bea R. se ha unido a tu reto»');
await como(A.u);
let mios = await r1(`select public.comunidad_retos_amigos() r`);
const per = (r, nombre) => r.personas.find((x) => x.nombre === nombre);
check(mios.length === 1 && mios[0].mio === true && mios[0].personas.length === 2 && per(mios[0], 'Ana L.').valor === 4 && per(mios[0], 'Ana L.').yo === true && per(mios[0], 'Bea R.').valor === 3,
  `los míos: con lo que lleva cada uno entre sus fechas (Ana ${per(mios[0], 'Ana L.')?.valor}, Bea ${per(mios[0], 'Bea R.')?.valor})`);
await como(C.u);
check((await r1(`select public.comunidad_retos_amigos() r`)).length === 0, 'quien no está en el reto no lo ve');
await como(coach, 'aal2');
check(/comunidad/.test(await motivo(`select public.comunidad_reto_amigos_crear('Del coach', 'ranking')`)), 'el coach no crea retos entre amigos (son de los atletas)');
await como(D.u);
check(/comunidad/.test(await motivo(`select public.comunidad_reto_amigos_unirme($1)`, [reto.codigo])), 'ni entra quien no está en la comunidad');
await como(A.u);
const r2 = await r1(`select public.comunidad_reto_amigos_crear('Semanas completas', 'ranking', 'semanas', null, $1::date, $2::date) r`, [L2, await mas(F.lunes, 6)]);
await como(B.u); await q(`select public.comunidad_reto_amigos_unirme($1)`, [r2.codigo]);
const sem = (await r1(`select public.comunidad_retos_amigos() r`)).find((x) => x.id === r2.id);
check(sem.tipo === 'ranking' && sem.objetivo === null && per(sem, 'Ana L.').valor === 2 && per(sem, 'Bea R.').valor === 1, 'uno de clasificación por semanas completas: Ana 2, Bea 1');
await como(A.u);
await q(`select public.comunidad_reto_amigos_crear('Tercero', 'ranking')`);
check(/tres retos/.test(await motivo(`select public.comunidad_reto_amigos_crear('Cuarto', 'ranking')`)), 'hasta tres en marcha por persona');
await como(B.u);
await q(`select public.comunidad_reto_amigos_salir($1)`, [r2.id]);
check((await r1(`select public.comunidad_retos_amigos() r`)).every((x) => x.id !== r2.id), 'Bea sale de uno: deja de verlo');
await como(A.u);
await q(`select public.comunidad_reto_amigos_salir($1)`, [r2.id]);
await su();
check((await q(`select 1 from public.comunidad_retos_amigos where id = $1`, [r2.id])).length === 0, 'si sale quien lo creó, el reto se borra para todos');

console.log('\nTemporadas del ranking');
await como(A.u);
let t = await r1(`select public.comunidad_temporada() r`);
const fila = (n) => t.filas.find((x) => x.nombre === n);
const esperaAna = [L1, L2].filter(enTrimestre).length, esperaBea = [L1].filter(enTrimestre).length;
check(t.desde === F.trimestre && t.filas.length === 3 && fila('Ana L.').semanas === esperaAna && fila('Bea R.').semanas === esperaBea && fila('Carla G.').semanas === 0 && fila('Ana L.').yo === true,
  `el trimestre en curso: las semanas completas de cada uno (Ana ${fila('Ana L.')?.semanas}, Bea ${fila('Bea R.')?.semanas}, Carla ${fila('Carla G.')?.semanas})`);
check(t.filas[0].semanas >= t.filas[1].semanas && t.filas[1].semanas >= t.filas[2].semanas, 'ordenadas por semanas completas (luego, por sesiones)');
// (29/12/2026) los primeros días de un trimestre, las dos semanas pasadas aún son del anterior y suman allí
const antes = { 'Ana L.': 2 - esperaAna, 'Bea R.': 1 + (1 - esperaBea), 'Carla G.': 1 }, podio = t.anterior.podio;
check(podio.length === Object.values(antes).filter((n) => n > 0).length && podio.every((x, i) => x.semanas === antes[x.nombre] && (i === 0 || podio[i - 1].semanas >= x.semanas))
  && (!enTrimestre(L2) || podio.findIndex((x) => x.nombre === 'Carla G.') < podio.findIndex((x) => x.nombre === 'Bea R.')), 'el podio del trimestre anterior: quien completó semanas entonces (a igualdad, quien hizo más sesiones)');
await como(B.u);
await q(`select public.comunidad_ajustes_propios(null, true)`).catch(async () => { await su(); await q(`update public.comunidad_miembros set sin_ranking = true where perfil_id = $1`, [B.u]); });
await como(A.u);
t = await r1(`select public.comunidad_temporada() r`);
check(t.filas.every((x) => x.nombre !== 'Bea R.') && t.anterior.podio.every((x) => x.nombre !== 'Bea R.'), 'quien no sale en el ranking no sale en la temporada ni en su podio');
await como(B.u);
t = await r1(`select public.comunidad_temporada() r`);
check(t.filas.some((x) => x.yo && x.fuera === true), 'pero ella sí se ve (marcada como fuera)');
await su(); await q(`update public.comunidad_miembros set sin_ranking = false where perfil_id = $1`, [B.u]);
await como(D.u);
check((await r1(`select public.comunidad_temporada() r`)) === null, 'fuera de la comunidad, nada');

console.log('\nLa llama del equipo');
await como(A.u);
let ll = await r1(`select public.comunidad_llama() r`);
check(ll.pct === 60 && ll.semanas === 1, `con el 60 %: la semana pasada cumplieron 2 de 3 (encendida) y la anterior 1 de 3 (se corta): ${ll.semanas} semana`);
check(/Solo el coach/.test(await motivo(`select public.comunidad_llama_ajustar(40)`)), 'un atleta no cambia el porcentaje');
await como(coach, 'aal2');
check((await r1(`select public.comunidad_llama_ajustar(70) r`)) === 70 && /entre 30 y 100/.test(await motivo(`select public.comunidad_llama_ajustar(10)`)), 'el coach sí (entre 30 y 100)');
check((await r1(`select public.comunidad_llama() r`)).semanas === 0, 'con el 70 %, la semana pasada (66 %) ya no cuenta');
await q(`select public.comunidad_llama_ajustar(30)`);
check((await r1(`select public.comunidad_llama() r`)).semanas === 3, 'y con el 30 %, las dos y la del trimestre anterior (las semanas en que nadie tenía plan se saltan: ni suman ni rompen)');
await q(`select public.comunidad_llama_ajustar(60)`);

console.log('\n«Mis personas»');
await como(A.u);
check((await r1(`select public.comunidad_seguir_persona($1, true, true) r`, [B.u])) === true && /ya te sigues/.test(await motivo(`select public.comunidad_seguir_persona($1, true)`, [A.u]))
  && /ya no está/.test(await motivo(`select public.comunidad_seguir_persona($1, true)`, [D.u])), 'Ana sigue de cerca a Bea, con aviso (ni a sí misma, ni a quien no está)');
await como(B.u);
check((await q(`select 1 from public.comunidad_seguidos`)).length === 0, 'Bea no ve quién la sigue');
const pBea = (await q(`insert into public.comunidad_posts (tipo, texto) values ('post', 'Hoy he probado la pausa en la sentadilla') returning id`))[0].id;
const nA = (await notis(A.u)).find((n) => n.clave === `seguido-${pBea}-${A.u}`);
check(!!nA && nA.titulo === 'Bea R. ha publicado en el equipo' && nA.url === `#equipo/${pBea}` && /pausa en la sentadilla/.test(nA.cuerpo), 'al publicar Bea, a Ana le llega el aviso, que lleva a la publicación');
check((await notis(C.u)).every((n) => !String(n.clave).startsWith('seguido-')), 'a quien no la sigue, no');
await como(A.u);
await q(`select public.comunidad_seguir_persona($1, true, false)`, [B.u]);
await como(B.u);
const pBea2 = (await q(`insert into public.comunidad_posts (tipo, texto) values ('post', 'Otra') returning id`))[0].id;
check(!(await notis(A.u)).some((n) => n.clave === `seguido-${pBea2}-${A.u}`), 'sin el aviso encendido, la sigue pero no le llega nada');
await como(A.u);
check((await r1(`select public.comunidad_seguir_persona($1, false) r`, [B.u])) === false && (await q(`select 1 from public.comunidad_seguidos`)).length === 0, 'y deja de seguirla');

console.log('\nTu gimnasio y tu estado');
await como(A.u);
check((await r1(`select public.comunidad_mi_gimnasio('  Gimnasio   Central ') r`)) === 'Gimnasio Central' && /entre 2 y 60/.test(await motivo(`select public.comunidad_mi_gimnasio('x')`)), 'Ana dice su gimnasio (limpio de espacios; de 2 a 60 letras)');
check((await r1(`select public.comunidad_mi_estado('guardias', $1::date + 5) r`, [F.hoy])) === 'guardias' && /no existe/.test(await motivo(`select public.comunidad_mi_estado('lesionada')`))
  && /dos meses/.test(await motivo(`select public.comunidad_mi_estado('viaje', $1::date + 200)`, [F.hoy])), 'y su estado, de la lista (nada de salud) y hasta un día cercano');
await como(B.u);
let fichas = await q(`select * from public.comunidad_fichas()`);
check(fichas.length === 1 && fichas[0].perfil_id === A.u && fichas[0].gimnasio === 'Gimnasio Central' && fichas[0].estado === 'guardias', 'los demás del equipo lo ven');
await su(); await q(`update public.comunidad_miembros set estado_hasta = $2::date - 1 where perfil_id = $1`, [A.u, F.hoy]);
await como(B.u);
fichas = await q(`select * from public.comunidad_fichas()`);
check(fichas.length === 1 && fichas[0].estado === null && fichas[0].gimnasio === 'Gimnasio Central', 'el estado caducado ya no sale (el gimnasio, sí)');
await como(D.u);
check((await q(`select * from public.comunidad_fichas()`)).length === 0, 'fuera de la comunidad, nada');
await como(A.u);
check((await r1(`select public.comunidad_mi_gimnasio('') r`)) === null, 'y se quita');
await q(`select public.comunidad_mi_gimnasio('Gimnasio Central')`);

console.log('\nCompeticiones del equipo');
await como(B.u);
const comp = await r1(`select public.comunidad_competicion_guardar(null, 'Campeonato regional', 'powerlifting', $1::date + 20, 'Madrid') r`, [F.hoy]);
check(!!comp && /de hoy a dentro de un año/.test(await motivo(`select public.comunidad_competicion_guardar(null, 'Pasada', 'carrera', $1::date - 3)`, [F.hoy]))
  && /no está en la lista/.test(await motivo(`select public.comunidad_competicion_guardar(null, 'Rara', 'curling', $1::date + 3)`, [F.hoy])), 'Bea apunta su competición (con fecha por venir y un deporte de la lista)');
check(/ya ha sido/.test(await motivo(`select public.comunidad_competicion_resultado($1, 'Tercera')`, [comp])) && /Es tu competición/.test(await motivo(`select public.comunidad_competicion_suerte($1, true)`, [comp])),
  'el resultado, cuando haya sido; y a sí misma no se desea suerte');
await como(A.u);
check((await r1(`select public.comunidad_competicion_suerte($1, true) r`, [comp])) === 1 && (await r1(`select public.comunidad_competicion_suerte($1, true) r`, [comp])) === 1, 'Ana le desea suerte (una vez)');
check((await notis(B.u)).filter((n) => n.titulo === 'Ana L. te desea suerte 🍀').length === 1, 'a Bea le llega «Ana L. te desea suerte 🍀», una sola vez');
await como(A.u);
let comps = await r1(`select public.comunidad_competiciones() r`);
check(comps.length === 1 && comps[0].nombre === 'Bea R.' && comps[0].titulo === 'Campeonato regional' && comps[0].suerte === 1 && comps[0].yo_suerte === true && comps[0].mia === false, 'el equipo ve quién compite y cuándo, y cuántos le desean suerte');
check(/ya no está/.test(await motivo(`select public.comunidad_competicion_guardar($1, 'De otra', 'carrera', $2::date + 3)`, [comp, F.hoy])), 'nadie cambia la competición de otra persona');
await su(); await q(`update public.comunidad_competiciones set fecha = $2::date - 1 where id = $1`, [comp, F.hoy]);
await como(B.u);
await q(`select public.comunidad_competicion_resultado($1, 'Tercera de mi categoría')`, [comp]);
await como(C.u);
comps = await r1(`select public.comunidad_competiciones() r`);
check(comps[0].resultado === 'Tercera de mi categoría' && /ya ha sido/.test(await motivo(`select public.comunidad_competicion_suerte($1, true)`, [comp])), 'después, su resultado si lo comparte (y ya no se desea suerte)');
await q(`select public.comunidad_competicion_borrar($1)`, [comp]);
check((await r1(`select public.comunidad_competiciones() r`)).length === 1, 'otra atleta no la borra');
await como(B.u);
const comp2 = await r1(`select public.comunidad_competicion_guardar(null, 'Media maratón', 'carrera', $1::date + 40) r`, [F.hoy]);

console.log('\n«Me ha servido»');
await como(A.u);
const pAna = (await q(`insert into public.comunidad_posts (tipo, texto) values ('post', '¿Cómo calentáis antes de la sentadilla?') returning id`))[0].id;
await como(B.u);
const cBea = (await q(`insert into public.comunidad_comentarios (post_id, texto) values ($1, 'Dos series con la barra vacía y una al 50 %') returning id`, [pAna]))[0].id;
check(/Es tu comentario/.test(await motivo(`select public.comunidad_servido($1, true)`, [cBea])), 'en un comentario propio no se marca');
await como(A.u);
check((await r1(`select public.comunidad_servido($1, true) r`, [cBea])) === 1, 'Ana marca «Me ha servido» en el comentario de Bea');
await como(C.u);
check((await r1(`select public.comunidad_servido($1, true) r`, [cBea])) === 2, 'y Carla: ya son 2');
const cu = await q(`select * from public.comunidad_servido_cuentas($1::uuid[])`, [[cBea]]);
check(cu.length === 1 && cu[0].n === 2 && cu[0].mio === true && (await r1(`select public.comunidad_ayudados($1) r`, [B.u])) === 2, 'las cuentas de cada comentario, y a cuántas personas ha ayudado Bea (2)');
check((await r1(`select public.comunidad_servido($1, false) r`, [cBea])) === 1, 'y se quita');
await como(D.u);
check(/comunidad/.test(await motivo(`select public.comunidad_servido($1, true)`, [cBea])) && (await r1(`select public.comunidad_ayudados($1) r`, [B.u])) === 0, 'fuera de la comunidad, nada');

console.log('\nLos vídeos de técnica, en el muro');
await su();
await q(`insert into storage.buckets (id, name) values ('archivos', 'archivos') on conflict do nothing`);
const video = async (p2, n) => {
  await su();
  const ruta = `${p2.a}/video${n}.mp4`;
  const id = (await q(`insert into public.archivos (atleta_id, tipo, ruta) values ($1, 'video_tecnica', $2) returning id`, [p2.a, ruta]))[0].id;
  await q(`insert into storage.objects (bucket_id, name) values ('archivos', $1)`, [ruta]);
  return { id, ruta };
};
const veArchivo = async (uid, ruta) => { await como(uid); return (await q(`select 1 from storage.objects where bucket_id = 'archivos' and name = $1`, [ruta])).length === 1; };
const v1 = await video(B, 1), v2 = await video(B, 2), v3 = await video(B, 3);
await su();
await q(`insert into public.video_revisiones (archivo_id, atleta_id, puntuacion, checklist, corregido_en) values ($1, $2, 4, $3, now())`,
  [v1.id, B.a, JSON.stringify({ puntos: [{ t: 'Espalda neutra', e: 'bien', s: 3 }, { t: 'Rodillas hacia fuera', e: 'mal' }, { t: 'Agarre', e: 'na' }] })]);
check(!(await veArchivo(C.u, v1.ruta)) && !(await veArchivo(A.u, v1.ruta)), 'antes de compartirlo, el vídeo de Bea no lo ve nadie más del equipo');
await como(A.u);
check(/vídeo de técnica tuyo/.test(await motivo(`select public.comunidad_compartir_video($1)`, [v1.id]))
  && /vídeo de técnica tuyo/.test(await motivo(`insert into public.comunidad_posts (tipo, texto, video_archivo_id) values ('post', 'El de otra', $1)`, [v1.id])), 'nadie comparte el vídeo de otra persona (ni por su función ni publicando a mano)');
await como(B.u);
const pv = await r1(`select public.comunidad_compartir_video($1, 'Mi sentadilla de hoy') r`, [v1.id]);
await su();
const pfila = (await q(`select tema, tecnica, texto from public.comunidad_posts where id = $1`, [pv]))[0];
check(pfila.tema === 'tecnica' && pfila.tecnica.nota === 4 && pfila.tecnica.puntos.length === 2 && pfila.tecnica.puntos[0].t === 'Espalda neutra' && pfila.tecnica.puntos[0].e === 'bien' && pfila.tecnica.puntos[0].s === undefined && pfila.tecnica.corregido === true,
  'Bea comparte el suyo: la publicación lleva una copia de la corrección (la nota y los puntos bien y mal, sin los segundos)');
check(!/kg|kilo|tempo/i.test(JSON.stringify(pfila.tecnica)), 'sin kilos ni tempo');
check((await veArchivo(C.u, v1.ruta)) && (await veArchivo(A.u, v1.ruta)) && !(await veArchivo(D.u, v1.ruta)) && !(await veArchivo(C.u, v2.ruta)), 'ahora lo ven los del equipo (quien no está dentro, no; y sus otros vídeos, tampoco)');
await como(C.u);
check((await r1(`select public.comunidad_video_ruta($1) r`, [pv])) === v1.ruta, 'y la app puede pedir su enlace temporal');
await como(D.u);
check((await r1(`select public.comunidad_video_ruta($1) r`, [pv])) == null, 'fuera de la comunidad, no');
await como(B.u);
check(/ya está compartido/.test(await motivo(`select public.comunidad_compartir_video($1)`, [v1.id])) && (await motivo(`update public.comunidad_posts set video_archivo_id = $2 where id = $1`, [pBea2, v2.id])) !== '',
  'un vídeo se comparte una vez, y a una publicación ya hecha no se le pone un vídeo');
await como(coach, 'aal2');
await q(`select public.comunidad_moderar($1, null, true)`, [pv]);
check(!(await veArchivo(C.u, v1.ruta)), 'si el coach oculta la publicación, el vídeo deja de verse');
await como(coach, 'aal2');
await q(`select public.comunidad_moderar($1, null, false)`, [pv]);
await como(B.u);
await q(`delete from public.comunidad_posts where id = $1`, [pv]);
check(!(await veArchivo(C.u, v1.ruta)), 'y si Bea quita la publicación, también');
// El coach lo propone y ella decide
await como(A.u);
check(/Solo el coach/.test(await motivo(`select public.comunidad_video_proponer($1)`, [v2.id])), 'proponer compartir un vídeo es cosa del coach');
await como(coach, 'aal2');
await q(`select public.comunidad_video_proponer($1)`, [v2.id]);
await q(`select public.comunidad_video_proponer($1)`, [v3.id]);
const nB = (await notis(B.u)).filter((n) => n.titulo === 'Tu coach propone compartir un vídeo tuyo en el equipo');
check(nB.length === 2 && nB[0].url === `#videos/${v2.id}` && !(await veArchivo(C.u, v2.ruta)), 'el coach lo propone: a Bea le llega el aviso, y el vídeo sigue sin verse');
await como(A.u);
check(/ya no está/.test(await motivo(`select public.comunidad_video_responder($1, true)`, [v2.id])), 'por ella no contesta nadie');
await como(B.u);
const pv2 = await r1(`select public.comunidad_video_responder($1, true) r`, [v2.id]);
check(!!pv2 && (await veArchivo(C.u, v2.ruta)), 'Bea dice que sí: se comparte (y entonces sí se ve)');
await como(B.u);
check((await r1(`select public.comunidad_video_responder($1, false) r`, [v3.id])) === null && !(await veArchivo(C.u, v3.ruta)), 'y a la otra dice que no: se queda como estaba');
await su();
check((await q(`select estado from public.comunidad_video_propuestas where archivo_id = $1`, [v3.id]))[0].estado === 'rechazada' && (await q(`select estado from public.comunidad_video_propuestas where archivo_id = $1`, [v2.id]))[0].estado === 'aceptada', 'cada propuesta, con lo que contestó');

console.log('\nSalir y «Descargar mis datos»');
await como(B.u);
await q(`select public.comunidad_mi_gimnasio('Box del barrio')`);
await q(`select public.comunidad_seguir_persona($1, true, true)`, [A.u]);
const d = await r1(`select public.comunidad_mis_datos_141() r`);
check(d.gimnasio_y_estado.gimnasio === 'Box del barrio' && d.mis_personas.length === 1 && d.mis_personas[0].a === 'Ana L.' && d.retos_entre_amigos.length === 1 && d.competiciones.length === 2,
  'lo de la 141 de cada uno, para «Descargar mis datos»');
check(d.videos_compartidos.length >= 1 && d.videos_compartidos.every((x) => x.publicacion_id && !/kg|tempo/i.test(JSON.stringify(x.lo_que_se_ve || {}))) && d.propuestas_de_compartir_video.length >= 1
  && d.propuestas_de_compartir_video.every((x) => ['pendiente', 'aceptada', 'rechazada'].includes(x.estado)), `y los vídeos que ha compartido (${d.videos_compartidos.length}) y las propuestas de su coach (${d.propuestas_de_compartir_video.length})`);
const antesDeSalir = await veArchivo(C.u, v2.ruta);
await como(B.u);
await q(`select public.comunidad_salir(false)`);
check(antesDeSalir && !(await veArchivo(C.u, v2.ruta)) && (await r1(`select public.comunidad_video_ruta($1) r`, [pv2])) == null, 'al salir de la comunidad, su vídeo compartido deja de verse (el archivo sigue siendo solo suyo)');
await su();
check((await q(`select 1 from public.comunidad_retos_amigos_miembros where perfil_id = $1`, [B.u])).length === 0 && (await q(`select 1 from public.comunidad_seguidos where quien = $1 or a_quien = $1`, [B.u])).length === 0
  && (await q(`select gimnasio from public.comunidad_miembros where perfil_id = $1`, [B.u]))[0].gimnasio === null
  && (await q(`select 1 from public.comunidad_competiciones where id = $1`, [comp2])).length === 0 && (await q(`select 1 from public.comunidad_competiciones where id = $1`, [comp])).length === 1,
  'al salir: fuera de sus retos entre amigos, sin seguidos, sin gimnasio y sin sus competiciones por venir (las pasadas se quedan)');
await como(A.u);
check((await r1(`select public.comunidad_retos_amigos() r`)).find((x) => x.id === reto.id).personas.length === 1, 'y en el reto de Ana ya solo sale Ana');
await su();
check((await q(`select public.comunidad_141() r`))[0].r === true, 'comunidad_141(): la app sabe que la base ya lo tiene');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
