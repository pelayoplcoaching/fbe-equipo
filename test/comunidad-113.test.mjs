// (113) La comunidad, a tu medida: bloquear, editar, seguir y dejar de seguir, pausar, los avisos a tu medida, las notas de voz,
// el vídeo del canal, la frase de las fotos, fijar en el perfil, las normas del equipo, quién ha visto los avisos del coach y la
// participación. La base, en un Postgres local (PGlite), con quién puede qué.
// Uso: node test/comunidad-113.test.mjs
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
const falla = async (sql, params = []) => { try { await db.query(sql, params); return false; } catch { return true; } };
const motivo = async (sql, params = []) => { try { await db.query(sql, params); return ''; } catch (e) { return e.message; } };
const usuario = async (email) => { await su(); return (await q('insert into auth.users (email) values ($1) returning id', [email]))[0].id; };
const VERSION = 'comunidad-2026-11-b', NORMAS = 'normas-2026-11';

// Pelayo y tres atletas, con los avisos del iPhone activados (si no, no se guarda ninguna notificación)
const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach', nombre = 'Pelayo' where id = $1`, [coach]);
const personas = {};
for (const [k, nombre, hex] of [['ana', 'Ana López', 'a1'], ['bea', 'Bea Ruiz', 'b2'], ['carla', 'Carla Gil', 'c3']]) {
  const u = await usuario(`${k}@x.test`);
  await su();
  const a = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ($1, $2, 'activo') returning id`, [nombre, u]))[0].id;
  personas[k] = { u, a };
  await como(u);
  await q('select public.registrar_iphone_push($1)', [hex.repeat(32)]);
}
await como(coach, 'aal2');
await q('select public.registrar_iphone_push($1)', ['d4'.repeat(32)]);
await q('update public.comunidad_ajustes set activa = true');
const { ana: A, bea: B, carla: C } = personas;
for (const [p, nombre] of [[A, 'Ana L.'], [B, 'Bea R.'], [C, 'Carla G.']]) {
  await como(p.u);
  await q('select public.comunidad_unirme($1, $2, $3)', [nombre, VERSION, NORMAS]);
}
// Las notificaciones de alguien desde un momento (como superusuario)
const avisos = async (uid, desde = '1970-01-01') => { await su(); return (await q(`select clave, titulo from public.notificaciones where usuario_id = $1 and creado_en >= $2 order by creado_en`, [uid, desde])).map((x) => x.clave); };
const ahora = async () => { await su(); return (await q('select clock_timestamp() t'))[0].t; };
const post = async (p, texto, extra = {}) => {
  await como(p.u);
  const cols = ['tipo', 'texto', ...Object.keys(extra)];
  const vals = ['post', texto, ...Object.values(extra)];
  return (await q(`insert into public.comunidad_posts (${cols.join(', ')}) values (${cols.map((_, i) => `$${i + 1}`).join(', ')}) returning id`, vals))[0].id;
};
const comentar = async (p, postId, texto, extra = {}) => {
  await como(p.u);
  const cols = ['post_id', 'texto', ...Object.keys(extra)];
  const vals = [postId, texto, ...Object.values(extra)];
  return (await q(`insert into public.comunidad_comentarios (${cols.join(', ')}) values (${cols.map((_, i) => `$${i + 1}`).join(', ')}) returning id`, vals))[0].id;
};
const ve = async (p, tabla, id) => { await como(p.u); return (await q(`select count(*)::int n from public.${tabla} where id = $1`, [id]))[0].n === 1; };

console.log('Bloquear');
const p1 = await post(A, 'Hoy sentadilla: 5x5 con 70 kg');
const p2 = await post(B, 'Mañana descanso, que toca');
const k1 = await comentar(B, p1, '¡Muy bien, Ana!');
await como(C.u);
await q(`select public.comunidad_reaccionar($1, 'fuego')`, [p1]);
await como(B.u);
await q(`select public.comunidad_reaccionar($1, 'fuerza')`, [p1]);
check(await ve(A, 'comunidad_posts', p2) && await ve(A, 'comunidad_comentarios', k1), 'antes de bloquear, Ana ve lo de Bea');
await como(A.u);
check(await falla('select public.comunidad_bloquear($1)', [A.u]) && await falla('select public.comunidad_bloquear($1)', [coach]), 'ni a uno mismo ni al coach');
check(await falla('insert into public.comunidad_bloqueos (quien, a_quien) values ($1, $2)', [A.u, B.u]), 'bloquear no se hace escribiendo en la tabla');
await q('select public.comunidad_bloquear($1)', [B.u]);
await q('select public.comunidad_bloquear($1)', [B.u]);
check(!(await ve(A, 'comunidad_posts', p2)) && !(await ve(A, 'comunidad_comentarios', k1)), 'Ana deja de ver las publicaciones y los comentarios de Bea');
await como(A.u);
const reaccionesAna = await q('select autor_id from public.comunidad_reacciones where post_id = $1', [p1]);
check(reaccionesAna.length === 1 && reaccionesAna[0].autor_id === C.u, 'y sus reacciones (la de Carla, sí)');
check(!(await ve(B, 'comunidad_posts', p1)), 'Bea tampoco ve lo de Ana');
check(await falla(`insert into public.comunidad_comentarios (post_id, texto) values ($1, 'Hola')`, [p1]), 'Bea no puede comentar lo de Ana');
await como(B.u);
check(await falla(`select public.comunidad_reaccionar($1, 'fuego')`, [p1]), 'ni reaccionar');
const p3 = await post(B, '¿Quién se viene el sábado, @Ana y @Carla?', { menciones: `{${A.u},${C.u}}` });
await su();
check((await q('select menciones from public.comunidad_posts where id = $1', [p3]))[0].menciones.join() === C.u, 'Bea no puede mencionar a Ana (a Carla, sí)');
await como(B.u);
check(/no se puede/.test(await motivo('select public.comunidad_animar($1)', [A.u])), 'ni mandarle ánimo («Con esta persona no se puede»)');
check(/no se puede/.test(await motivo('select public.comunidad_invitar_companero($1)', [A.u])), 'ni invitarla a ser su compañera de racha');
await como(C.u);
await q('select public.comunidad_animar($1)', [A.u]);
check(true, 'Carla sí le manda ánimo a Ana');
await como(B.u);
check((await q('select * from public.comunidad_bloqueos')).length === 0, 'Bea no sabe que Ana la ha bloqueado (no ve la fila)');
await como(A.u);
const mios = await q('select * from public.comunidad_mis_bloqueos()');
check(mios.length === 1 && mios[0].perfil_id === B.u && mios[0].nombre === 'Bea R.', 'Ana ve a quién ha bloqueado, con su nombre del equipo');
await como(coach, 'aal2');
check((await q('select count(*)::int n from public.comunidad_posts where id = any($1::uuid[])', [[p1, p2]]))[0].n === 2 && (await q('select count(*)::int n from public.comunidad_comentarios where id = $1', [k1]))[0].n === 1,
  'el coach lo sigue viendo todo');
await como(A.u);
await q('select public.comunidad_desbloquear($1)', [B.u]);
check(await ve(A, 'comunidad_posts', p2) && await ve(B, 'comunidad_posts', p1), 'al desbloquear, vuelven a verse');

console.log('Editar (los 15 minutos)');
await como(A.u);
await q(`select public.comunidad_editar_post($1, 'Hoy sentadilla: 5x5 con 72,5 kg')`, [p1]);
await su();
const ed = (await q('select texto, editado_en from public.comunidad_posts where id = $1', [p1]))[0];
check(ed.texto === 'Hoy sentadilla: 5x5 con 72,5 kg' && !!ed.editado_en, 'Ana corrige su publicación y queda la marca de editada');
await como(B.u);
check(await falla(`select public.comunidad_editar_post($1, 'Te la cambio')`, [p1]), 'Bea no puede editar lo de Ana');
await como(A.u);
check(/Escribe algo/.test(await motivo(`select public.comunidad_editar_post($1, '   ')`, [p1])), 'sin texto, no se queda vacía');
await su();
await q(`update public.comunidad_moderacion set palabras = '{feo}' where id`);
await como(A.u);
await q(`select public.comunidad_editar_post($1, 'Qué día más feo')`, [p1]);
await su();
check((await q('select retenida from public.comunidad_posts where id = $1', [p1]))[0].retenida === true, 'con una palabra del filtro, queda pendiente de revisión (como al publicar)');
await q(`update public.comunidad_moderacion set palabras = '{}' where id`);
await q(`update public.comunidad_posts set retenida = false, creado_en = now() - interval '16 minutes' where id = $1`, [p1]);
await como(A.u);
check(/15 minutos/.test(await motivo(`select public.comunidad_editar_post($1, 'Otra vez')`, [p1])), 'pasados los 15 minutos, ya no');
await como(coach, 'aal2');
const enc = (await q(`insert into public.comunidad_posts (tipo, texto, encuesta) values ('encuesta', '¿Sábado o domingo?', '{"opciones": ["Sábado", "Domingo"]}') returning id`))[0].id;
check(/no se puede editar/.test(await motivo(`select public.comunidad_editar_post($1, '¿Viernes?')`, [enc])), 'las encuestas no se editan (ya pueden tener votos)');

console.log('Seguir y dejar de seguir');
const p4 = await post(A, 'Primera semana con la app');
await como(C.u);
check(await r1('select public.comunidad_seguir($1, true) as r', [p4]) === true, 'Carla sigue la publicación de Ana');
let t = await ahora();
await comentar(B, p4, 'Ánimo con ella');
const aC = await avisos(C.u, t), aA = await avisos(A.u, t);
check(aC.some((x) => x.startsWith(`comunidad:${p4}:s`)), 'a Carla le llega «Bea ha comentado en una publicación que sigues»');
check(aA.some((x) => x.startsWith(`comunidad:${p4}:`)), 'a Ana, como siempre, «ha comentado tu publicación»');
await como(A.u);
await q('select public.comunidad_seguir($1, false)', [p4]);
await su();
await q(`delete from public.notificaciones where usuario_id = any($1::uuid[])`, [[A.u, C.u]]);
t = await ahora();
await comentar(C, p4, 'Yo también empecé así');
check(!(await avisos(A.u, t)).some((x) => x.startsWith(`comunidad:${p4}:`)), 'Ana deja de seguirla: ni un aviso más de ella, aunque sea suya');
await como(C.u);
check(await r1('select public.comunidad_seguir($1, null) as r', [p4]) === null, 'Carla la deja como al principio');

console.log('Pausar y los avisos a tu medida');
const p5 = await post(C, 'Hoy, piernas');
await como(C.u);
const hasta = await r1('select public.comunidad_pausar(7) as r');
check(!!hasta && new Date(hasta) - Date.now() > 6.9 * 864e5, 'Carla pausa la comunidad una semana');
t = await ahora();
await comentar(B, p5, '¡Vamos, @Carla!', { menciones: `{${C.u}}` });
check((await avisos(C.u, t)).length === 0, 'mientras dura la pausa, ni un aviso de la comunidad (ni la mención)');
await como(C.u);
await q('select public.comunidad_pausar(null)');
await q(`select public.comunidad_avisos_modo('menciones')`);
t = await ahora();
await comentar(A, p5, 'Qué bien');
await comentar(A, p5, 'Y tú, @Carla, ¿cuántas series?', { menciones: `{${C.u}}` });
let aC2 = await avisos(C.u, t);
check(aC2.length === 1 && aC2[0].startsWith('comunidad_mencion:'), 'con «Solo menciones y respuestas», la mención le llega y el comentario no');
await como(C.u);
await q(`select public.comunidad_avisos_modo('nada')`);
t = await ahora();
await comentar(B, p5, '@Carla, ¡enhorabuena!', { menciones: `{${C.u}}` });
check((await avisos(C.u, t)).length === 0, 'con «Nada», nada');
await como(C.u);
check(await falla(`select public.comunidad_avisos_modo('a veces')`), 'solo las tres opciones');
await q(`select public.comunidad_avisos_modo('todo')`);
await su();
check((await q('select avisos, pausa_hasta from public.comunidad_miembros where perfil_id = $1', [C.u]))[0].avisos === 'todo', 'y vuelve a «Todo»');

console.log('Notas de voz');
const ruta = `${A.a}/voz1234567.m4a`;
const kv = await comentar(A, p5, '', { audio_ruta: ruta, audio_seg: 30 });
await su();
check((await q('select texto from public.comunidad_comentarios where id = $1', [kv]))[0].texto === 'Nota de voz', 'un comentario solo de voz se guarda con «Nota de voz» como texto');
await como(A.u);
check(await falla(`insert into public.comunidad_comentarios (post_id, texto, audio_ruta, audio_seg) values ($1, 'x', $2, 61)`, [p5, `${A.a}/voz7654321.m4a`]), 'hasta un minuto');
check(await falla(`insert into public.comunidad_comentarios (post_id, texto, audio_ruta, audio_seg) values ($1, 'x', $2, 10)`, [p5, `${B.a}/voz7654321.m4a`]), 'y de su carpeta');
check(await falla(`insert into public.comunidad_comentarios (post_id, texto, audio_ruta) values ($1, 'x', $2)`, [p5, `${A.a}/voz7654322.m4a`]), 'con su duración');
await q(`insert into storage.objects (bucket_id, name) values ('comunidad', $1)`, [ruta]);
check(true, 'Ana sube su nota de voz justo después de comentar');
check(await falla(`insert into storage.objects (bucket_id, name) values ('comunidad', $1)`, [`${A.a}/sinregistrar1.m4a`]), 'una nota de voz sin su comentario no se sube');
await como(C.u);
check((await q(`select count(*)::int n from storage.objects where bucket_id = 'comunidad' and name = $1`, [ruta]))[0].n === 1, 'Carla la oye (ve el comentario)');
await como(C.u);
await q('select public.comunidad_bloquear($1)', [A.u]);
check((await q(`select count(*)::int n from storage.objects where bucket_id = 'comunidad' and name = $1`, [ruta]))[0].n === 0, 'si Carla bloquea a Ana, ya no');
await q('select public.comunidad_desbloquear($1)', [A.u]);
await como(A.u);
check(await falla(`insert into public.comunidad_posts (tipo, texto, audio_ruta, audio_seg) values ('post', 'x', $1, 20)`, [`${A.a}/voz0000001.m4a`]), 'en el muro, la voz va solo en las preguntas al coach');
const pq = (await q(`insert into public.comunidad_posts (tipo, texto, tema, audio_ruta, audio_seg) values ('post', '', 'pregunta', $1, 20) returning id`, [`${A.a}/voz0000002.m4a`]))[0].id;
await su();
check((await q('select texto, audio_seg from public.comunidad_posts where id = $1', [pq]))[0].texto === 'Pregunta en una nota de voz', 'una pregunta solo de voz, con su texto');
await como(A.u);
await q('delete from public.comunidad_comentarios where id = $1', [kv]);
await su();
check((await q(`select count(*)::int n from fbe_privado.storage_por_borrar where bucket = 'comunidad' and ruta = $1`, [ruta]))[0].n === 1, 'al borrar el comentario, su audio va a la cola de Storage');
check((await q(`select allowed_mime_types m from storage.buckets where id = 'comunidad'`))[0].m.includes('audio/mp4'), 'el bucket admite audio');

console.log('El vídeo del canal y la frase de las fotos');
await como(coach, 'aal2');
const av = (await q(`insert into public.comunidad_posts (tipo, texto, video_id, video_titulo) values ('aviso', 'Vídeo nuevo', 'dQw4w9WgXcQ', 'Cómo calentar') returning video_id, video_titulo`))[0];
check(av.video_id === 'dQw4w9WgXcQ' && av.video_titulo === 'Cómo calentar', 'el coach comparte un vídeo de su canal en un aviso');
check(await falla(`insert into public.comunidad_posts (tipo, texto, video_id, video_titulo) values ('aviso', 'Mal', 'corto', 'X')`), 'con un identificador de YouTube de verdad');
const pv = await post(A, 'Mira este vídeo', { video_id: 'dQw4w9WgXcQ', video_titulo: 'Otro' });
await su();
check((await q('select video_id from public.comunidad_posts where id = $1', [pv]))[0].video_id === null, 'en lo de un atleta no se guarda');
const pa = await post(A, 'Sin foto', { foto_alt: 'Una barra' });
await su();
check((await q('select foto_alt from public.comunidad_posts where id = $1', [pa]))[0].foto_alt === null, 'sin fotos, no hay frase de foto');
await como(A.u);
const pf = (await q(`insert into public.comunidad_posts (tipo, texto, foto_ruta, foto_alt) values ('post', 'Con foto', $1, '  Ana  levantando  la barra ') returning foto_alt`, [`${A.a}/fotoabcdefgh.jpg`]))[0];
check(pf.foto_alt === 'Ana levantando la barra', 'con foto, la frase se guarda (limpia)');

console.log('Fijar en el perfil (hasta 3)');
await como(A.u);
const pps = [];
for (let i = 0; i < 4; i++) pps.push(await post(A, `Publicación ${i + 1}`));
await como(A.u);
for (let i = 0; i < 3; i++) await q('select public.comunidad_fijar_en_perfil($1, true)', [pps[i]]);
check(/3 fijadas/.test(await motivo('select public.comunidad_fijar_en_perfil($1, true)', [pps[3]])), 'la cuarta, no: hay que quitar una antes');
await q('select public.comunidad_fijar_en_perfil($1, false)', [pps[0]]);
await q('select public.comunidad_fijar_en_perfil($1, true)', [pps[3]]);
await como(B.u);
check((await q('select count(*)::int n from public.comunidad_posts where autor_id = $1 and fijada_perfil_en is not null', [A.u]))[0].n === 3, 'Bea ve las 3 fijadas en el perfil de Ana');
check(await falla('select public.comunidad_fijar_en_perfil($1, true)', [pps[1]]), 'nadie fija lo de otro');

console.log('Las normas del equipo');
await como(A.u);
check(await falla(`select public.comunidad_normas_equipo_guardar('Mis normas')`), 'un atleta no las escribe');
await como(coach, 'aal2');
const en1 = await r1(`select public.comunidad_normas_equipo_guardar('Los domingos, sin avisos.') as r`);
const en2 = await r1(`select public.comunidad_normas_equipo_guardar('Los domingos, sin avisos.') as r`);
check(!!en1 && String(en1) === String(en2), 'el coach las escribe (guardarlas igual no obliga a aceptarlas otra vez)');
await como(B.u);
check((await q('select normas_equipo from public.comunidad_ajustes'))[0].normas_equipo === 'Los domingos, sin avisos.', 'los atletas las leen');
await q('select public.comunidad_normas_equipo_aceptar()');
check(!!(await q('select normas_equipo_leidas_en from public.comunidad_miembros'))[0].normas_equipo_leidas_en, 'y las aceptan');
await como(coach, 'aal2');
check(await r1(`select public.comunidad_normas_equipo_guardar('   ') as r`) === null, 'vacías: sin normas propias');

console.log('Quién ha visto los avisos y la participación');
await como(coach, 'aal2');
const aviso = (await q(`insert into public.comunidad_posts (tipo, texto) values ('aviso', 'Esta semana no hay revisión') returning id`))[0].id;
await como(A.u);
check(await r1('select public.comunidad_visto($1) as r', [[aviso, p2]]) === 1 && await r1('select public.comunidad_visto($1) as r', [[aviso]]) === 0, 'Ana lo ve (una vez cuenta, y lo de un atleta no)');
check(await falla('select public.comunidad_vistos($1)', [aviso]) && await falla('select * from public.comunidad_lecturas'), 'un atleta no sabe quién ha visto qué');
await como(coach, 'aal2');
const v = await r1('select public.comunidad_vistos($1) as r', [aviso]);
check(v.vistos === 1 && v.de === 3 && !('quienes' in v), 'el coach: 1 de 3 (solo el número, sin nombres)');
await su();
await q(`update public.comunidad_miembros set ultima_visita = now() - interval '20 days', entrado_en = now() - interval '30 days' where perfil_id = $1`, [C.u]);
await q(`delete from public.comunidad_posts where autor_id = $1`, [C.u]);
await q(`delete from public.comunidad_comentarios where autor_id = $1`, [C.u]);
await como(coach, 'aal2');
const part = await r1('select public.comunidad_participacion() as r');
check(part.miembros === 3 && part.publican === 2 && part.miran === 0 && part.ausentes === 1 && part.publicaciones > 0 && JSON.stringify(part).indexOf('Ana') < 0,
  `la participación, solo con números: 2 publican, 1 lleva dos semanas sin entrar (${JSON.stringify(part)})`);
await como(A.u);
check(await falla('select public.comunidad_participacion()'), 'solo para el coach');

console.log('Descargar mis datos y salir borrando lo mío');
await como(A.u);
await q('select public.comunidad_bloquear($1)', [B.u]);
await q('select public.comunidad_seguir($1, true)', [p4]);
const md = await r1('select public.comunidad_mis_datos_113() as r');
check(md.bloqueos.length === 1 && md.bloqueos[0].a === 'Bea R.' && md.seguimientos.length === 1 && md.avisos_del_coach_vistos.length === 1, 'en «Descargar mis datos», sus bloqueos, lo que sigue y los avisos que ha visto');
const kv2 = await comentar(A, p4, '', { audio_ruta: `${A.a}/voz9999999.m4a`, audio_seg: 12 });
await como(A.u);
const rutas = await r1('select public.comunidad_salir(true) as r');
await su();
check(rutas.includes(`${A.a}/voz9999999.m4a`) && rutas.includes(`${A.a}/fotoabcdefgh.jpg`), 'al salir borrando lo suyo, también sus notas de voz (para quitarlas de Storage)');
const quedan = (await q(`select (select count(*) from public.comunidad_bloqueos where quien = $1)::int b, (select count(*) from public.comunidad_seguimientos where perfil_id = $1)::int s,
  (select count(*) from public.comunidad_lecturas where perfil_id = $1)::int l, (select count(*) from public.comunidad_comentarios where id = $2)::int k`, [A.u, kv2]))[0];
check(quedan.b === 0 && quedan.s === 0 && quedan.l === 0 && quedan.k === 0, 'y no queda nada de lo suyo de la 113');
check(await r1('select public.comunidad_113() as r') === true, 'la app sabe que la base tiene la 113');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
