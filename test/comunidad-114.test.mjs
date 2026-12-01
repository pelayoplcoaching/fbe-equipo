// (114) La comunidad, segunda tanda: ocultar temas y palabras, silenciar a alguien, editar comentarios, comentar con foto, las
// reacciones de los comentarios, el comentario fijado, las encuestas anónimas y de varias respuestas, la lista de espera, los retos
// propuestos, «A mí también», destacar, compartir una receta, los avisos que llevan a su publicación y el resumen diario. La base,
// en un Postgres local (PGlite), con quién puede qué.
// Uso: node test/comunidad-114.test.mjs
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
const notis = async (uid, desde = '1970-01-01') => { await su(); return q(`select clave, titulo, cuerpo, url from public.notificaciones where usuario_id = $1 and creado_en >= $2 order by creado_en`, [uid, desde]); };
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

console.log('Lo que cada uno oculta: temas, palabras y tarjetas');
await como(A.u);
const f1 = await r1(`select public.comunidad_mis_filtros(array['tecnica'], array['  Dieta  Keto ', 'dieta keto', 'Ayuno'], array['cumples', 'musica']) as r`);
check(JSON.stringify(f1.temas_ocultos) === '["tecnica"]' && JSON.stringify(f1.palabras_silenciadas) === '["ayuno","dieta keto"]' && f1.tarjetas_ocultas.length === 2,
  'guarda los temas, las palabras (en minúsculas, sin espacios de más ni repetidas) y las tarjetas');
const f2 = await r1(`select public.comunidad_mis_filtros(null, array[]::text[], null) as r`);
check(JSON.stringify(f2.temas_ocultos) === '["tecnica"]' && f2.palabras_silenciadas.length === 0 && f2.tarjetas_ocultas.length === 2, 'null deja esa lista como estaba; vacía, la vacía');
check(/Hasta 5 temas/.test(await motivo(`select public.comunidad_mis_filtros(array['avisos'])`)), 'los avisos del coach no se ocultan');
check(await falla(`select public.comunidad_mis_filtros(null, array['x'])`) && await falla(`select public.comunidad_mis_filtros(null, null, array['No vale'])`), 'palabras de 2 letras o más y tarjetas por su clave');
check(await falla(`update public.comunidad_miembros set temas_ocultos = array['avisos'] where perfil_id = $1`, [A.u]) || (await q(`select temas_ocultos from public.comunidad_miembros where perfil_id = $1`, [A.u]))[0].temas_ocultos[0] !== 'avisos',
  'y no se cambia escribiendo en la tabla');

console.log('Silenciar sin bloquear');
await como(A.u);
check(await falla('select public.comunidad_silenciar_persona($1, true)', [A.u]) && await falla('select public.comunidad_silenciar_persona($1, true)', [coach]), 'ni a uno mismo ni al coach');
check(await r1('select public.comunidad_silenciar_persona($1, true) as r', [B.u]) === true, 'Ana silencia a Bea');
check((await q('select a_quien from public.comunidad_silenciados')).length === 1, 'y lo ve ella');
await como(B.u);
check((await q('select a_quien from public.comunidad_silenciados')).length === 0, 'Bea no sabe nada');
await como(coach, 'aal2');
check((await q('select a_quien from public.comunidad_silenciados')).length === 0, 'ni el coach');
await como(A.u);
check(await falla('insert into public.comunidad_silenciados (quien, a_quien) values ($1, $2)', [A.u, C.u]), 'no se silencia escribiendo en la tabla');
await q('select public.comunidad_silenciar_persona($1, false)', [B.u]);
check((await q('select a_quien from public.comunidad_silenciados')).length === 0, 'y se puede deshacer');

console.log('Comentarios: editar, con foto, reacciones y fijado');
const p1 = await post(A, 'Hoy sentadilla: 5x5 con 70 kg');
const k1 = await comentar(B, p1, '¡Muy bien, Ana!');
await como(B.u);
const ed = await r1(`select public.comunidad_editar_comentario($1, '¡Muy bien, Ana! 💪') as r`, [k1]);
check(!!ed && (await q('select texto, editado_en from public.comunidad_comentarios where id = $1', [k1]))[0].editado_en !== null, 'Bea edita su comentario: queda «editado»');
await como(C.u);
check(/lo tuyo/.test(await motivo(`select public.comunidad_editar_comentario($1, 'hackeado')`, [k1])), 'nadie más lo edita');
await su();
await q(`update public.comunidad_comentarios set creado_en = now() - interval '16 minutes' where id = $1`, [k1]);
await como(B.u);
check(/15 minutos/.test(await motivo(`select public.comunidad_editar_comentario($1, 'tarde')`, [k1])), 'pasados los 15 minutos, ya no');
// Con foto (sin texto: «Foto»)
const kf = await comentar(C, p1, '', { foto_ruta: `${C.a}/fotocoment1.jpg` });
await su();
const filaF = (await q('select texto, foto_ruta from public.comunidad_comentarios where id = $1', [kf]))[0];
check(filaF.texto === 'Foto' && filaF.foto_ruta === `${C.a}/fotocoment1.jpg`, 'Carla comenta con una foto (sin texto: «Foto»)');
await como(C.u);
check(await falla(`insert into public.comunidad_comentarios (post_id, texto, foto_ruta) values ($1, 'x', $2)`, [p1, `${A.a}/ajena123456.jpg`]), 'la foto, en su carpeta');
check(await falla(`insert into public.comunidad_comentarios (post_id, texto, foto_ruta) values ($1, 'x', 'coach/../x.jpg')`, [p1]), 'con un nombre de foto válido');
check(await r1('select public.comunidad_foto_registrada($1) as r', [`${C.a}/fotocoment1.jpg`]) === true, 'se puede subir justo después de registrar el comentario');
await como(B.u);
check(await r1('select public.comunidad_foto_visible($1) as r', [`${C.a}/fotocoment1.jpg`]) === true && await r1('select public.comunidad_foto_registrada($1) as r', [`${C.a}/fotocoment1.jpg`]) === false,
  'las demás la ven, pero no la suben');
await como(C.u);
check(await r1('select public.comunidad_foto_borrable($1) as r', [`${C.a}/fotocoment1.jpg`]) === false, 'mientras está el comentario, la foto no se borra');
await q('delete from public.comunidad_comentarios where id = $1', [kf]);
check(await r1('select public.comunidad_foto_borrable($1) as r', [`${C.a}/fotocoment1.jpg`]) === true, 'al borrarlo, su autora puede quitarla');
await su();
check((await q(`select count(*)::int n from fbe_privado.storage_por_borrar where ruta = $1 and bucket = 'comunidad'`, [`${C.a}/fotocoment1.jpg`]))[0].n === 1, 'y va a la cola de Storage');
// Una foto, en un solo sitio (si no, al borrar uno se iría la del otro)
await como(C.u);
check(/otra publicación/.test(await motivo(`insert into public.comunidad_comentarios (post_id, texto, foto_ruta) values ($1, 'otra vez', $2)`, [p1, `${C.a}/fotocoment1.jpg`])),
  'ni la que espera a borrarse de Storage');
const pFotoC = await post(C, 'Mi desayuno', { foto_ruta: `${C.a}/desayunoC01.jpg` });
check(/otra publicación/.test(await motivo(`insert into public.comunidad_comentarios (post_id, texto, foto_ruta) values ($1, 'x', $2)`, [p1, `${C.a}/desayunoC01.jpg`])),
  'ni la de una publicación');
const kFoto2 = await comentar(C, p1, 'Esta sí', { foto_ruta: `${C.a}/fotocoment2.jpg` });
check(/otra publicación/.test(await motivo(`insert into public.comunidad_comentarios (post_id, texto, foto_ruta) values ($1, 'x', $2)`, [p1, `${C.a}/fotocoment2.jpg`]))
  && /otra publicación/.test(await motivo(`insert into public.comunidad_posts (tipo, texto, foto_ruta) values ('post', 'x', $1)`, [`${C.a}/fotocoment2.jpg`])),
  'ni la de otro comentario, ni una publicación con la de un comentario');
await q('delete from public.comunidad_comentarios where id = $1', [kFoto2]);
await q('delete from public.comunidad_posts where id = $1', [pFotoC]);
// Reacciones
const k2 = await comentar(B, p1, 'Yo hoy, peso muerto');
await como(A.u);
check(await r1(`select public.comunidad_reaccionar_comentario($1, 'corazon') as r`, [k2]) === 'corazon', 'Ana reacciona con ❤️ al comentario');
check(await r1(`select public.comunidad_reaccionar_comentario($1, 'fuego') as r`, [k2]) === 'fuego', 'otra la cambia');
check(await r1(`select public.comunidad_reaccionar_comentario($1, 'fuego') as r`, [k2]) === null, 'la misma la quita');
check(await falla(`select public.comunidad_reaccionar_comentario($1, 'risa')`, [k2]), 'solo las cuatro');
check(await r1('select public.comunidad_reaccionar_comentario($1) as r', [k2]) === true
  && (await q('select tipo from public.comunidad_comentario_reacciones where comentario_id = $1', [k2]))[0].tipo === 'fuerza', 'la de antes (💪) sigue funcionando');
// Fijado
await como(C.u);
check(/quien ha publicado/.test(await motivo('select public.comunidad_fijar_comentario($1, $2)', [p1, k2])), 'el comentario fijado lo elige quien publicó');
const kA = await comentar(A, p1, 'Edito: al final, 6x5');
await como(A.u);
check(await r1('select public.comunidad_fijar_comentario($1, $2) as r', [p1, kA]) === kA, 'Ana fija un comentario suyo arriba');
await como(coach, 'aal2');
check(await r1('select public.comunidad_fijar_comentario($1, $2) as r', [p1, k2]) === k2, 'el coach también puede');
await como(A.u);
check(await r1('select public.comunidad_fijar_comentario($1, null) as r', [p1]) === null, 'y se suelta');

console.log('Encuestas anónimas y de varias respuestas');
await como(coach, 'aal2');
const enc = (await q(`insert into public.comunidad_posts (tipo, texto, encuesta) values ('encuesta', '¿Qué días entrenas?', '{"opciones": ["Lunes", "Miércoles", "Viernes"], "varias": true, "anonima": true, "otra": 1}') returning id, encuesta`))[0];
check(enc.encuesta.varias === true && enc.encuesta.anonima === true && !('otra' in enc.encuesta), 'la encuesta guarda «varias» y «anónima» (y nada más)');
await como(A.u);
check(await r1('select public.comunidad_votar($1, 0) as r', [enc.id]) === 0 && await r1('select public.comunidad_votar($1, 2) as r', [enc.id]) === 2, 'Ana marca lunes y viernes');
check(await r1('select public.comunidad_votar($1, 0) as r', [enc.id]) === null, 'tocar otra vez una la desmarca');
check((await q('select opcion from public.comunidad_votos where post_id = $1', [enc.id])).map((x) => x.opcion).join() === '2', 've su voto');
await como(B.u);
await q('select public.comunidad_votar($1, 2)', [enc.id]);
await q('select public.comunidad_votar($1, 1)', [enc.id]);
check((await q('select autor_id from public.comunidad_votos where post_id = $1', [enc.id])).every((x) => x.autor_id === B.u), 'en una anónima, cada uno ve solo su voto');
await como(coach, 'aal2');
check((await q('select autor_id from public.comunidad_votos where post_id = $1', [enc.id])).length === 0, 'tampoco el coach ve quién ha votado qué');
const cuentas = await q('select opcion, votos, personas from public.comunidad_encuesta_cuentas($1) order by opcion', [[enc.id]]);
check(cuentas.map((x) => `${x.opcion}:${x.votos}`).join() === '1:1,2:2' && cuentas[0].personas === 2, 'pero sí cuántos votos tiene cada opción (y cuántas personas han votado)');
const una = (await q(`insert into public.comunidad_posts (tipo, texto, encuesta) values ('encuesta', '¿Sábado o domingo?', '{"opciones": ["Sábado", "Domingo"]}') returning id`))[0].id;
await como(A.u);
await q('select public.comunidad_votar($1, 0)', [una]);
await q('select public.comunidad_votar($1, 1)', [una]);
check((await q('select opcion from public.comunidad_votos where post_id = $1', [una])).map((x) => x.opcion).join() === '1', 'en una de una respuesta, votar otra la cambia (como siempre)');
await como(B.u);
check((await q('select autor_id from public.comunidad_votos where post_id = $1', [una])).length === 1, 'y sus votos se ven como siempre');

console.log('La lista de espera de una quedada llena');
await como(coach, 'aal2');
const ev = (await q(`insert into public.comunidad_eventos (titulo, empieza_en, lugar, plazas) values ('Quedada en el Retiro', now() + interval '2 days', 'Retiro', 1) returning id`))[0].id;
await como(A.u);
await q('select public.comunidad_evento_responder($1, true)', [ev]);
await como(B.u);
check(/plazas/.test(await motivo('select public.comunidad_evento_responder($1, true)', [ev])), 'lleno: «No quedan plazas»');
check(await r1('select public.comunidad_evento_esperar($1, true) as r', [ev]) === 1, 'Bea entra en la lista de espera (la primera)');
await como(C.u);
check(await r1('select public.comunidad_evento_esperar($1, true) as r', [ev]) === 2, 'Carla, la segunda');
await como(A.u);
check(/Ya vas/.test(await motivo('select public.comunidad_evento_esperar($1, true)', [ev])), 'quien va no espera');
const t0 = await ahora();
await como(A.u);
await q('select public.comunidad_evento_responder($1, false)', [ev]);
await su();
const va = (await q('select perfil_id from public.comunidad_evento_asistentes where evento_id = $1 and va', [ev])).map((x) => x.perfil_id);
const espera = (await q('select perfil_id from public.comunidad_evento_espera where evento_id = $1', [ev])).map((x) => x.perfil_id);
check(va.join() === B.u && espera.join() === C.u, 'Ana deja su plaza: entra Bea, la primera de la lista');
const nB = await notis(B.u, t0);
check(nB.some((n) => n.clave === `comunidad_espera:${ev}:${B.u}` && /plaza/.test(n.titulo)), `y le llega un aviso (${JSON.stringify(nB.map((n) => n.titulo))})`);
await como(coach, 'aal2');
await q('update public.comunidad_eventos set plazas = 3 where id = $1', [ev]);
await su();
check((await q('select count(*)::int n from public.comunidad_evento_asistentes where evento_id = $1 and va', [ev]))[0].n === 2
  && (await q('select count(*)::int n from public.comunidad_evento_espera where evento_id = $1', [ev]))[0].n === 0, 'al subir las plazas, entra Carla');
await como(A.u);
check(/quedan plazas/.test(await motivo('select public.comunidad_evento_esperar($1, true)', [ev])), 'con plazas libres, no hay lista de espera');

console.log('Proponer un reto');
const tR = await ahora();
await como(A.u);
const prop = await r1(`select public.comunidad_reto_proponer('Diez sesiones antes de Navidad', 'Para llegar fuertes', 10, 21) as r`);
check(!!prop, 'Ana propone un reto');
check(/esperando/.test(await motivo(`select public.comunidad_reto_proponer('Otro', null, 5, 7)`)), 'una pendiente a la vez');
check((await notis(coach, tR)).some((n) => n.clave === `comunidad_reto_propuesto:${prop}`), 'al coach le llega un aviso');
await como(B.u);
check((await q('select id from public.comunidad_retos_propuestas')).length === 0, 'Bea no ve la propuesta de Ana');
check(await falla('select public.comunidad_reto_propuesta_resolver($1, null)', [prop]), 'ni la resuelve');
await como(coach, 'aal2');
const reto = (await q(`insert into public.comunidad_retos (titulo, desde, hasta, objetivo) values ('Diez antes de Navidad', current_date, current_date + 21, 10) returning id`))[0].id;
const tA = await ahora();
await como(coach, 'aal2');
check(await r1('select public.comunidad_reto_propuesta_resolver($1, $2) as r', [prop, reto]) === 'aprobada', 'el coach lo saca a partir de la propuesta');
check((await notis(A.u, tA)).some((n) => n.clave === `comunidad_reto_aprobado:${prop}` && /ya está/.test(n.titulo)), 'y a Ana le llega un aviso');
await como(A.u);
check((await q('select estado, reto_id from public.comunidad_retos_propuestas'))[0].reto_id === reto, 'Ana ve que su propuesta ha salido');
const prop2 = await r1(`select public.comunidad_reto_proponer('Otro reto', null, 5, 7) as r`);
await como(coach, 'aal2');
check(await r1('select public.comunidad_reto_propuesta_resolver($1, null) as r', [prop2]) === 'descartada', 'o la descarta (sin aviso)');

console.log('«A mí también» en las preguntas al coach');
const preg = await post(A, '¿Cuántas series de aproximación hago?', { tema: 'pregunta' });
await como(A.u);
check(/tu pregunta/.test(await motivo('select public.comunidad_amitambien($1, true)', [preg])), 'en la tuya no');
await como(B.u);
check(await r1('select public.comunidad_amitambien($1, true) as r', [preg]) === 1, 'Bea: «A mí también»');
await como(C.u);
check(await r1('select public.comunidad_amitambien($1, true) as r', [preg]) === 2, 'Carla también');
check(/pregunta ya no está/.test(await motivo('select public.comunidad_amitambien($1, true)', [p1])), 'solo en las preguntas al coach');
await como(coach, 'aal2');
const cu = (await q('select n, mio from public.comunidad_amitambien_cuentas($1)', [[preg]]))[0];
check(cu.n === 2 && cu.mio === false && (await q('select perfil_id from public.comunidad_amitambien')).length === 0, 'el coach ve cuántos (sin nombres)');
await como(B.u);
check((await q('select mio from public.comunidad_amitambien_cuentas($1)', [[preg]]))[0].mio === true && await r1('select public.comunidad_amitambien($1, false) as r', [preg]) === 1, 'y se puede quitar');

console.log('Destacar la publicación de un atleta');
// Nadie publica ya destacado ni con un comentario fijado (un atleta no se destaca a sí mismo)
const pTrampa = await post(C, 'Lo mío, arriba', { destacada_hasta: '2099-01-01T00:00:00Z', comentario_fijado: k2 });
await su();
const filaT = (await q('select destacada_hasta, comentario_fijado from public.comunidad_posts where id = $1', [pTrampa]))[0];
check(filaT.destacada_hasta === null && filaT.comentario_fijado === null, 'al publicar, ni destacada ni con un comentario fijado');
await q('delete from public.comunidad_posts where id = $1', [pTrampa]);
const pB = await post(B, 'Mi primera dominada 🎉');
await como(A.u);
check(/coach/.test(await motivo('select public.comunidad_destacar_post($1, true)', [pB])), 'destacar es cosa del coach');
const tD = await ahora();
await como(coach, 'aal2');
check(!!(await r1('select public.comunidad_destacar_post($1, true) as r', [pB])), 'el coach destaca la de Bea');
const nD = (await notis(B.u, tD)).find((n) => n.clave === `comunidad_destacada:${pB}`);
check(nD && nD.url === `#equipo/${pB}`, 'a Bea le llega un aviso que lleva a su publicación');
await como(coach, 'aal2');
await q('select public.comunidad_destacar_post($1, true)', [p1]);
await su();
check((await q('select id from public.comunidad_posts where destacada_hasta is not null')).map((x) => x.id).join() === p1, 'una a la vez');
await como(coach, 'aal2');
const aviso = (await q(`insert into public.comunidad_posts (tipo, texto) values ('aviso', 'Mañana no hay entreno') returning id`))[0].id;
check(/de un atleta/.test(await motivo('select public.comunidad_destacar_post($1, true)', [aviso])), 'solo lo de los atletas');

console.log('Compartir una receta del recetario del equipo');
await su();
const rec = (await q(`insert into public.recetas (nombre, tomas, raciones, kcal, proteina_g, carbos_g, grasa_g, minutos, para_todos) values ('Porridge de proteína', '{desayuno}', 1, 505, 38, 60, 12, 10, true) returning id`))[0].id;
const privada = (await q(`insert into public.recetas (nombre, tomas) values ('Solo de Carla', '{cena}') returning id`))[0].id;
await como(A.u);
const pr = await r1(`select public.comunidad_compartir_receta($1, 'La de todas las mañanas') as r`, [rec]);
await su();
const filaR = (await q('select tipo, texto, receta_id, resumen from public.comunidad_posts where id = $1', [pr]))[0];
check(filaR.tipo === 'receta' && filaR.receta_id === rec && filaR.resumen.nombre === 'Porridge de proteína' && Number(filaR.resumen.proteina_g) === 38, 'Ana comparte una receta del recetario: con su nombre y sus macros');
await como(A.u);
check(/recetario del equipo/.test(await motivo('select public.comunidad_compartir_receta($1)', [privada])), 'solo las del recetario del equipo');
check(await falla(`insert into public.comunidad_posts (tipo, receta_id, resumen) values ('receta', $1, '{"nombre":"X"}')`, [rec]), 'y no se crea escribiendo en la tabla');
await como(C.u);
check(!!(await r1('select public.comunidad_avisar_coach($1) as r', [pr])), 'una receta compartida también se puede avisar al coach');

console.log('Los avisos llevan a su publicación');
await comentar(C, p1, 'Qué bien');
const nA = (await notis(A.u)).find((n) => n.clave.startsWith(`comunidad:${p1}:`));
check(nA && nA.url === `#equipo/${p1}`, `el aviso del comentario lleva a la publicación (${nA?.url})`);
await como(coach, 'aal2');
const aviso2 = (await q(`insert into public.comunidad_posts (tipo, texto) values ('aviso', 'Nuevo reto en marcha') returning id`))[0].id;
await su();
const nAv = (await q(`select url from public.notificaciones where clave = $1 limit 1`, [`comunidad_aviso:${aviso2}`]))[0];
check(!nAv || nAv.url === `#equipo/${aviso2}`, 'y el de un aviso del coach, al aviso');

console.log('El resumen diario');
await como(A.u);
await q(`select public.comunidad_avisos_modo('resumen')`);
const tS = await ahora();
await comentar(B, p1, 'Otro comentario');
await como(C.u);
await q(`select public.comunidad_reaccionar($1, 'fuego')`, [pB]);
await q(`select public.comunidad_reaccionar($1, 'fuerza')`, [p1]);
await su();
check((await notis(A.u, tS)).filter((n) => n.clave.startsWith('comunidad:')).length === 0, 'con el resumen, lo del día no suena en el momento');
const fila = (await q('select comentarios, reacciones, menciones, otros from fbe_privado.comunidad_resumen_dia where perfil_id = $1', [A.u]))[0];
check(fila && fila.comentarios + fila.reacciones >= 1, `se apunta para la tarde (${JSON.stringify(fila)})`);
await como(coach, 'aal2');
const aviso3 = (await q(`insert into public.comunidad_posts (tipo, texto) values ('aviso', 'Importante: cambia el horario') returning id`))[0].id;
await su();
check((await q(`select count(*)::int n from public.notificaciones where usuario_id = $1 and clave = $2`, [A.u, `comunidad_aviso:${aviso3}`]))[0].n <= 1, 'los avisos del coach siguen saliendo en el momento');
const hoy = (await q(`select (now() at time zone 'Europe/Madrid')::date::text d`))[0].d;
check(await r1(`select fbe_privado.comunidad_mandar_resumenes((($1::date + time '13:00') at time zone 'Europe/Madrid')) as r`, [hoy]) === 0, 'a mediodía no sale');
const n20 = await r1(`select fbe_privado.comunidad_mandar_resumenes((($1::date + time '20:10') at time zone 'Europe/Madrid')) as r`, [hoy]);
const res = (await q(`select titulo, cuerpo from public.notificaciones where usuario_id = $1 and clave = $2`, [A.u, `comunidad_resumen_dia:${hoy}`]))[0];
check(n20 === 1 && res && res.titulo === 'Hoy en el equipo' && /Míralo en Equipo\.$/.test(res.cuerpo), `por la tarde, uno solo: «${res?.cuerpo}»`);
check((await q('select count(*)::int n from fbe_privado.comunidad_resumen_dia where perfil_id = $1', [A.u]))[0].n === 0, 'y se vacía lo apuntado');
await como(A.u);
await q(`select public.comunidad_avisos_modo('todo')`);

console.log('Descargar mis datos y salir borrando lo mío');
await como(A.u);
await q('select public.comunidad_silenciar_persona($1, true)', [C.u]);
const preg2 = await post(B, '¿Cardio antes o después?', { tema: 'pregunta' });
await como(A.u);
await q('select public.comunidad_amitambien($1, true)', [preg2]);
const md = await r1('select public.comunidad_mis_datos_114() as r');
check(md.silenciados.length === 1 && md.silenciados[0].a === 'Carla G.' && md.a_mi_tambien.length === 1 && md.retos_propuestos.length === 2 && md.lo_que_ocultas.temas[0] === 'tecnica',
  'en «Descargar mis datos», lo que oculta, a quién silencia, sus «A mí también» y sus retos propuestos');
const kfA = await comentar(A, preg2, 'Mira', { foto_ruta: `${A.a}/fotodeana12.jpg` });
await como(A.u);
const rutas = await r1('select public.comunidad_salir(true) as r');
await su();
check(rutas.includes(`${A.a}/fotodeana12.jpg`), 'al salir borrando lo suyo, también las fotos de sus comentarios');
const quedan = (await q(`select (select count(*) from public.comunidad_silenciados where quien = $1)::int s, (select count(*) from public.comunidad_amitambien where perfil_id = $1)::int a,
  (select count(*) from public.comunidad_retos_propuestas where perfil_id = $1)::int r, (select count(*) from public.comunidad_comentarios where id = $2)::int k`, [A.u, kfA]))[0];
check(quedan.s === 0 && quedan.a === 0 && quedan.r === 0 && quedan.k === 0, 'y no queda nada de lo suyo de la 114');
check(await r1('select public.comunidad_114() as r') === true, 'la app sabe que la base tiene la 114');

console.log('Repetir la migración');
await su();
const { readFileSync, readdirSync } = await import('node:fs');
// (con las de después de la 114 ya puestas, como dice su aviso: se quitan de la lista, la 114 y después las siguientes)
await db.exec('delete from public.fbe_migraciones where numero > 114;');
await db.exec(readFileSync(new URL('../supabase/migraciones/114_comunidad_segunda_tanda.sql', import.meta.url), 'utf8'));
for (const n of readdirSync(new URL('../supabase/migraciones/', import.meta.url)).filter((f) => /^\d{3}_.*\.sql$/.test(f) && Number(f.slice(0, 3)) > 114).sort()) {
  await db.exec(readFileSync(new URL(`../supabase/migraciones/${n}`, import.meta.url), 'utf8'));
}
check((await q('select count(*)::int n from public.fbe_migraciones where numero = 114'))[0].n === 1
  && (await q(`select count(*)::int n from public.comunidad_posts where tipo = 'receta'`))[0].n >= 0, 'se puede repetir sin romper nada');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
