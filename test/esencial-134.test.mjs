// (1.0.5) Migración 134, partes 2 a 4, contra el esquema real (PGlite, con RLS): la pregunta del mes (publicar para votar,
// votar, contestar con vídeo), el grupo de salida (los del mismo lunes; con menos de tres, con los de antes) y la racha
// compartida (código, hasta cinco, la mitad de las sesiones, un toque por semana y sus avisos). La parte 1 (el permiso de
// Entrar con Apple) la prueba esencial-apple.test.mjs.
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import * as datos from '../web/src/datos/api-esencial.js';
import * as juntos from '../web/src/datos/api-juntos.js';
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

console.log('La 134 (partes 2 a 4)');
await db.exec(superusuario);
const fun = ['esencial_preguntas_votacion()', 'esencial_votar(uuid, boolean)', 'esencial_mi_grupo()', 'mis_rachas()', 'racha_crear()', 'racha_unirse(text)', 'racha_salir(uuid)', 'racha_silencio(uuid, boolean)', 'racha_toque(uuid, uuid)'];
const pr = (await db.query(`select ${fun.map((f, i) => `has_function_privilege('anon', 'public.${f}', 'execute') a${i}, has_function_privilege('authenticated', 'public.${f}', 'execute') u${i}`).join(', ')},
  has_function_privilege('authenticated', 'fbe_privado.racha_semana(uuid, date)', 'execute') priv, has_table_privilege('anon', 'public.rachas', 'select') ta,
  (select bool_and(relrowsecurity) from pg_class where oid in ('public.rachas'::regclass, 'public.rachas_miembros'::regclass, 'public.rachas_toques'::regclass, 'public.esencial_votos'::regclass)) rls,
  (select max(numero) from fbe_migraciones) n`)).rows[0];
check(fun.every((_, i) => pr[`a${i}`] === false && pr[`u${i}`] === true) && pr.priv === false && pr.ta === false && pr.rls === true && Number(pr.n) >= 134,
  'sin sesión no se llama a nada; con sesión, a las nueve; las de dentro (fbe_privado), a ninguna; las cuatro tablas, con seguridad por filas');

await b.auth.registrar('coach@fbe.test', 'contraseña-coach', 'Coach');
await q(`update perfiles set rol = 'coach' where id = $1`, [b.auth.sesion().user.id]);
const ESENCIAL = ['ana', 'berta', 'carla', 'dani', 'eva', 'fran', 'gema'];
const alta = {};
for (const n of ESENCIAL) alta[n] = await api.crearAtletaEsencial({ nombre: `${n} Prueba`, email: `${n}@test`, inicio: lunes });
const lucas = await api.crearAtleta({ nombre: 'Lucas Prueba', email: 'lucas@test', nivel: 'novato' });
const codLucas = await api.crearInvitacion(lucas.id);
const id = {}, perfil = {};
const entrar = async (n, codigo) => {
  await b.auth.registrar(`${n}@test`, `clave-${n}@test`, n);
  await api.canjearCodigo(codigo);
  await api.darConsentimientos();
  const [f] = await q('select id, perfil_id from atletas where email = $1', [`${n}@test`]);
  id[n] = f.id; perfil[n] = f.perfil_id;
};
const como = (n) => (n === 'coach' ? b.auth.entrar('coach@fbe.test', 'contraseña-coach') : b.auth.entrar(`${n}@test`, `clave-${n}@test`));
for (const n of ESENCIAL) await entrar(n, alta[n].codigo);
await entrar('lucas', codLucas);

// ---------------------------------------------------------------------
console.log('\nLa pregunta del mes');
await como('ana');
const pa = await datos.anotar(b, id.ana, 'pregunta_directo', { texto: 'En la sentadilla se me levantan los talones al bajar, ¿qué hago?' });
check(!!pa?.id && pa.en_votacion === false && pa.respuesta_video === null, 'Ana manda su pregunta: sin publicar para votar');
check(!!(await falla(() => b.insert('esencial_notas', [{ atleta_id: id.ana, tipo: 'pregunta_directo', texto: 'Me la pongo yo a votar', en_votacion: true }])))
  && !!(await falla(() => b.insert('esencial_notas', [{ atleta_id: id.ana, tipo: 'pregunta_directo', texto: 'Y con mi vídeo', respuesta_video: 'https://youtu.be/abc' }]))),
  'ni ponerla ella a votar ni ponerle vídeo: eso lo hace Pelayo');
await como('berta');
check((await juntos.preguntasVotacion(b)).length === 0, 'mientras Pelayo no la publica, no sale para votar');
check(/ya no se vota/.test((await falla(() => juntos.votar(b, pa.id)))?.message || ''), 'y no se puede votar');
check((await b.select('esencial_notas', { eq: { id: pa.id } })).length === 0, 'Berta no ve la pregunta de Ana en la tabla (sigue siendo suya)');
await como('coach');
check(!!(await falla(() => b.update('esencial_notas', { en_votacion: true }, { eq: { id: pa.id } }))), 'para votarla, Pelayo tiene que escribirla él (sin la pregunta para todos, no)');
await juntos.publicarParaVotar(b, pa.id, '¿Qué hago si se me levantan los talones en la sentadilla?');
await como('berta');
let lista = await juntos.preguntasVotacion(b);
check(lista.length === 1 && lista[0].pregunta.startsWith('¿Qué hago si') && lista[0].votos === 0 && lista[0].propia === false && lista[0].mia === false
  && Object.keys(lista[0]).sort().join() === 'id,mia,pregunta,propia,votos', 'publicada: Berta la ve como la escribió Pelayo, sin quién preguntó ni quién vota');
check(await juntos.votar(b, pa.id) === 1 && await juntos.votar(b, pa.id) === 1, 'Berta la vota (un voto, aunque toque dos veces)');
lista = await juntos.preguntasVotacion(b);
check(lista[0].mia === true && lista[0].votos === 1, 'y le sale como votada');
check(await juntos.votar(b, pa.id, false) === 0 && await juntos.votar(b, pa.id) === 1, 'puede quitar su voto y volver a ponerlo');
await como('carla');
check(await juntos.votar(b, pa.id) === 2, 'Carla también: 2 votos');
check((await b.select('esencial_votos', {})).length === 0, 'nadie ve los votos de los demás en la tabla (solo Pelayo)');
await como('ana');
lista = await juntos.preguntasVotacion(b);
check(lista[0].propia === true && /La tuya no se vota/.test((await falla(() => juntos.votar(b, pa.id)))?.message || ''), 'Ana la ve marcada como suya, y la suya no la vota');
await como('lucas');
check(await juntos.preguntasVotacion(b) === null && /Solo quien va por su cuenta/.test((await falla(() => juntos.votar(b, pa.id)))?.message || ''), 'Lucas (con seguimiento) ni la ve ni vota');
// una del mes pasado: ya no se vota
await como('dani');
const pd = await datos.anotar(b, id.dani, 'pregunta_directo', { texto: 'Una del mes pasado sobre el peso muerto, ¿la ves?' });
await db.exec(superusuario);
await db.query(`update esencial_notas set creada_en = date_trunc('month', now()) - interval '3 days', en_votacion = true, pregunta_publica = 'Una del mes pasado' where id = $1`, [pd.id]);
await como('berta');
check((await juntos.preguntasVotacion(b)).length === 1 && /ya no se vota/.test((await falla(() => juntos.votar(b, pd.id)))?.message || ''), 'las del mes pasado ya no salen ni se votan');
// el panel: las del mes y del anterior, con sus votos
await como('coach');
const mes = await juntos.preguntasMes(b, { desde: sumarDias(hoy, -62) });
const fa = mes.find((x) => x.id === pa.id);
check(fa?.votos === 2 && fa.nombre === 'ana Prueba' && mes.some((x) => x.id === pd.id), 'Pelayo ve las del mes y las del anterior, con quién preguntó y cuántos votos');
// contestarla con vídeo
check(!!(await falla(() => juntos.contestarPreguntaMes(b, pa.id, { respuesta: 'Mira el vídeo.', pregunta: '¿Qué hago con los talones?', video: 'https://ejemplo.com/video' }))), 'el vídeo, solo de YouTube');
await juntos.contestarPreguntaMes(b, pa.id, { respuesta: 'Suele ser el tobillo: pon un disco fino bajo los talones y trabaja la movilidad.', pregunta: '¿Qué hago si se me levantan los talones en la sentadilla?', video: 'https://www.youtube.com/watch?v=abc123' });
await como('berta');
const pub = await datos.respuestasPublicas(b);
check(pub.length === 1 && pub[0].video === 'https://www.youtube.com/watch?v=abc123' && pub[0].respuesta.startsWith('Suele ser') && !('atleta_id' in pub[0]), 'contestada: sale en «Respuestas» para todos, con el vídeo y sin quién preguntó');
check((await juntos.preguntasVotacion(b)).length === 0 && /ya no se vota/.test((await falla(() => juntos.votar(b, pa.id)))?.message || ''), 'y deja de votarse');

// ---------------------------------------------------------------------
console.log('\nEl grupo de salida');
await db.exec(superusuario);
// Ana, Berta y Carla empezaron hace dos semanas (un grupo de tres); Dani, hace una (solo); Eva, esta (sola): van las dos con el de hace dos
const l2 = sumarDias(lunes, -14), l1 = sumarDias(lunes, -7);
await db.query(`update atletas set esencial_inicio = $1 where id = any($2)`, [l2, [id.ana, id.berta, id.carla]]);
await db.query(`update atletas set esencial_inicio = $1 where id = $2`, [l1, id.dani]);
await db.query(`update atletas set esencial_inicio = $1 where id = $2`, [lunes, id.eva]);
// Fran y Gema empiezan dentro de dos semanas
await db.query(`update atletas set esencial_inicio = $1 where id = any($2)`, [sumarDias(lunes, 14), [id.fran, id.gema]]);
// sesiones de esta semana: Ana ha hecho una de dos; Berta, una de tres; Carla ninguna de dos
const semanaCon = async (n, total, hechas) => {
  const [bl] = (await db.query(`insert into bloques (atleta_id, nombre, estado, fecha_inicio) values ($1, 'Plan', 'activo', $2) returning id`, [id[n], lunes])).rows;
  const [se] = (await db.query(`insert into semanas (bloque_id, numero, fecha_inicio) values ($1, 1, $2) returning id`, [bl.id, lunes])).rows;
  for (let i = 1; i <= total; i++) await db.query(`insert into sesiones (semana_id, orden, nombre, completada) values ($1, $2, $3, $4)`, [se.id, i, `Día ${i}`, i <= hechas]);
};
await semanaCon('ana', 2, 1);
await semanaCon('berta', 3, 1);
await semanaCon('carla', 2, 0);
await como('dani');
let g = await juntos.miGrupo(b);
check(g?.lunes === l2 && g.personas === 5 && g.semana === 3 && g.entrenado === 2, `Dani (sola su semana) va con el grupo de hace dos semanas: semana 3, 5 personas, 2 han entrenado (${JSON.stringify(g && { ...g, autores: undefined })})`);
check(Array.isArray(g.autores) && g.autores.length === 0 && Object.keys(g).sort().join() === 'autores,entrenado,lunes,personas,semana', 'solo cifras (y quién del grupo está en la comunidad: de momento, nadie)');
await como('eva');
g = await juntos.miGrupo(b);
check(g?.lunes === l2 && g.semana === 3, 'Eva, que empezó este lunes sola, también');
await db.exec(superusuario);
await db.query(`insert into comunidad_miembros (atleta_id, perfil_id, nombre, version) values ($1, $2, 'Ana P.', 'v1')`, [id.ana, perfil.ana]);
await como('berta');
g = await juntos.miGrupo(b);
check(g.autores.length === 1 && g.autores[0] === perfil.ana, 'para el filtro «Mi grupo»: los del grupo que están en la comunidad (Ana)');
await como('fran');
check(await juntos.miGrupo(b) === null, 'quien aún no ha empezado, sin grupo');
await como('lucas');
check(await juntos.miGrupo(b) === null, 'quien lleva seguimiento, sin grupo');

// ---------------------------------------------------------------------
console.log('\nLa racha compartida');
await como('ana');
const r = await juntos.crearRacha(b);
check(/^[A-HJ-NP-Z2-9]{6}$/.test(r?.codigo || ''), `Ana crea una racha: su código (${r?.codigo})`);
await como('berta');
check(await juntos.unirseRacha(b, ` ${r.codigo.toLowerCase()} `) === 'ok' && await juntos.unirseRacha(b, r.codigo) === 'ya', 'Berta se une con el código (en minúsculas también); la segunda vez, «ya»');
check(await juntos.unirseRacha(b, 'ZZZZZZ') === 'no', 'con un código que no existe, «no»');
await como('lucas');
check(await juntos.unirseRacha(b, r.codigo) === 'ok', 'Lucas, de FBE Equipo, también puede');
for (const n of ['carla', 'dani']) { await como(n); await juntos.unirseRacha(b, r.codigo); }
await como('eva');
check(await juntos.unirseRacha(b, r.codigo) === 'llena', 'la sexta persona, no: como mucho cinco');
check((await b.select('rachas', {})).length === 0 && (await b.select('rachas_miembros', {})).length === 0, 'las tablas no se leen: solo con sus funciones');
await como('berta');
let mias = await juntos.misRachas(b);
let ra = mias[0];
const yoB = ra.miembros.find((m) => m.yo), anaM = ra.miembros.find((m) => m.id === id.ana);
check(mias.length === 1 && ra.miembros.length === 5 && anaM.nombre === 'ana' && Object.keys(anaM).sort().join() === 'cumplida,id,nombre,silencio,toque,yo' && anaM.silencio === null && yoB.silencio === false,
  'Berta ve a los cinco, de cada uno solo su nombre de pila y si ha cumplido (su «sin toques», solo el suyo)');
check(anaM.cumplida === true && yoB.cumplida === false && ra.miembros.find((m) => m.id === id.carla).cumplida === false, 'Ana ha hecho la mitad (1 de 2): cumplida; Berta, 1 de 3: aún no; Carla, 0 de 2: aún no');
check(ra.semanas === 0, 'esta semana aún no suma (les falta a dos), pero tampoco rompe: aún están a tiempo');
// toques (a Berta le llegan los avisos por correo; el domingo por la noche, con el silencio, ya no saldría: no se mira)
await db.exec(superusuario);
await db.query(`insert into preferencias_notificaciones (usuario_id, email) values ($1, true) on conflict (usuario_id) do update set email = true`, [perfil.berta]);
const [{ dw, hh }] = (await db.query(`select extract(isodow from now() at time zone 'Europe/Madrid')::int dw, extract(hour from now() at time zone 'Europe/Madrid')::int hh`)).rows;
const domingoNoche = dw === 7 && hh >= 22;
await como('ana');
check(await juntos.toqueRacha(b, ra.id, id.berta) === 'ok' && await juntos.toqueRacha(b, ra.id, id.berta) === 'ya', 'Ana le da un toque a Berta; el segundo de la semana, no');
await db.exec(superusuario);
const avisos = (await db.query(`select titulo, cuerpo, url from notificaciones where usuario_id = $1 and clave like 'racha:%'`, [perfil.berta])).rows;
check(domingoNoche || avisos.length === 1 && avisos[0].titulo === 'ana te anima' && avisos[0].cuerpo === 'Aún estás a tiempo esta semana.' && avisos[0].url === '#hoy', `a Berta le llega el aviso: «${avisos[0]?.titulo}: ${avisos[0]?.cuerpo}»`);
await como('berta');
check(await juntos.toqueRacha(b, ra.id, id.ana) === 'cumplida' && await juntos.toqueRacha(b, ra.id, id.berta) === 'no', 'a quien ya ha cumplido, no hace falta; a una misma, no');
check((await juntos.misRachas(b))[0].miembros.find((m) => m.id === id.ana).toque === false, 'Berta no le ha dado ningún toque a Ana');
await juntos.silencioRacha(b, ra.id, true);
await como('carla');
check(await juntos.toqueRacha(b, ra.id, id.berta) === 'silencio', 'Berta pone «sin toques»: el toque de Carla queda apuntado, pero no le llega aviso');
await db.exec(superusuario);
check(domingoNoche || Number((await db.query(`select count(*) n from notificaciones where usuario_id = $1 and clave like 'racha:%'`, [perfil.berta])).rows[0].n) === 1, '(sigue con un solo aviso)');
await como('eva');
check(await juntos.toqueRacha(b, ra.id, id.berta) === 'no', 'quien no está en la racha no da toques');
// la semana suma cuando todos cumplen (o están en pausa)
await db.exec(superusuario);
await db.query(`update sesiones set completada = true where semana_id in (select w.id from semanas w join bloques bl on bl.id = w.bloque_id where bl.atleta_id = any($1)) and orden <= 2`, [[id.berta, id.carla]]);
await como('berta');
ra = (await juntos.misRachas(b))[0];
check(ra.semanas === 1 && ra.miembros.every((m) => m.cumplida || m.id === id.lucas || m.id === id.dani), 'Berta (2 de 3) y Carla (2 de 2) cumplen; Lucas y Dani no tienen sesiones esta semana (no la rompen): 1 semana');
// salir; la última persona en salir la borra
await como('lucas');
check(await juntos.salirRacha(b, ra.id) === true && (await juntos.misRachas(b)).length === 0, 'Lucas sale');
for (const n of ['ana', 'berta', 'carla', 'dani']) { await como(n); await juntos.salirRacha(b, ra.id); }
await db.exec(superusuario);
check(Number((await db.query(`select count(*) n from rachas where id = $1`, [ra.id])).rows[0].n) === 0, 'al salir la última persona, la racha se borra (con sus toques)');
// como mucho tres rachas por persona
await como('ana');
for (let i = 0; i < 3; i++) await juntos.crearRacha(b);
check(/tres rachas/.test((await falla(() => juntos.crearRacha(b)))?.message || ''), 'como mucho tres rachas por persona');
await como('berta');
const otra = await juntos.crearRacha(b);
await como('ana');
check(await juntos.unirseRacha(b, otra.codigo) === 'tope', 'ni para unirse a una cuarta');
// borrar a alguien se lleva su sitio en la racha
await db.exec(superusuario);
await db.query(`delete from atletas where id = $1`, [id.ana]);
check(Number((await db.query(`select count(*) n from rachas_miembros where atleta_id = $1`, [id.ana])).rows[0].n) === 0, 'si se borra la cuenta, desaparece de sus rachas');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
