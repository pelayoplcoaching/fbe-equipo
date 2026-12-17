// (1.0.5, punto 9) Migración 136 contra el esquema real (PGlite, con RLS): la carrera de quien va por su cuenta (empezar,
// apuntar una salida, dejarlo) y la petición de un plan de carrera en FBE Equipo (pedir, anular, aceptar o no).
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import * as CE from '../web/src/datos/api-carrera-esencial.js';
import { planEsencial, paraGuardar, limpiarSalida, salidasDeLaSemana, salidasHechas, limpiarPeticion, tituloSalida } from '../web/src/logica/carrera-esencial.js';
import { hoyISO, sumarDias, lunesDe, fechaMadrid } from '../web/src/logica/fechas.js';
import { readFileSync } from 'node:fs';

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

console.log('La 136');
await db.exec(superusuario);
const fun = ['carrera_pedir_plan(jsonb)', 'carrera_peticion_anular(uuid)', 'carrera_peticion_resolver(uuid, text, text)', 'carrera_esencial_empezar(jsonb)', 'carrera_esencial_dejar()', 'carrera_esencial_apuntar(integer, jsonb)', 'carrera_136()'];
const pr = (await db.query(`select ${fun.map((f, i) => `has_function_privilege('anon', 'public.${f}', 'execute') a${i}, has_function_privilege('authenticated', 'public.${f}', 'execute') u${i}`).join(', ')},
  has_function_privilege('authenticated', 'fbe_privado.carrera_esencial_atleta()', 'execute') priv, has_table_privilege('anon', 'public.carrera_peticiones', 'select') ta,
  (select relrowsecurity from pg_class where oid = 'public.carrera_peticiones'::regclass) rls, (select max(numero) from fbe_migraciones) n`)).rows[0];
check(fun.every((_, i) => pr[`a${i}`] === false && pr[`u${i}`] === true) && pr.priv === false && pr.ta === false && pr.rls === true && Number(pr.n) >= 136,
  'sin sesión no se llama a nada; con sesión, a las siete; la de dentro (fbe_privado), a ninguna; la tabla, con seguridad por filas');

await b.auth.registrar('coach@fbe.test', 'contraseña-coach', 'Coach');
await q(`update perfiles set rol = 'coach' where id = $1`, [b.auth.sesion().user.id]);
check(await CE.con136(b) === true, 'la app sabe que está la 136');
const alta = {};
for (const n of ['ana', 'berta']) alta[n] = await api.crearAtletaEsencial({ nombre: `${n} Prueba`, email: `${n}@test`, inicio: lunes });
const cod = {};
for (const n of ['lucas', 'marta']) { const a = await api.crearAtleta({ nombre: `${n} Prueba`, email: `${n}@test`, nivel: 'novato' }); cod[n] = await api.crearInvitacion(a.id); }
const id = {};
const entrar = async (n, codigo) => {
  await b.auth.registrar(`${n}@test`, `clave-${n}@test`, n);
  await api.canjearCodigo(codigo);
  await api.darConsentimientos();
  id[n] = (await q('select id from atletas where email = $1', [`${n}@test`]))[0].id;
};
const como = (n) => (n === 'coach' ? b.auth.entrar('coach@fbe.test', 'contraseña-coach') : b.auth.entrar(`${n}@test`, `clave-${n}@test`));
for (const n of ['ana', 'berta']) await entrar(n, alta[n].codigo);
for (const n of ['lucas', 'marta']) await entrar(n, cod[n]);

// ---------------------------------------------------------------------
console.log('\nFBE Esencial: empezar su plan');
// (un plan que empieza este lunes: como si lo preparara hoy lunes)
const fecha = sumarDias(lunes, 7 * 7 + 6);
const plan = planEsencial({ km: 10, fecha, hoy: lunes, nivel: 'intermedio', kmAhora: 15, largaAhora: 8, dias: [2, 6] });
const g = paraGuardar(plan, { prudente: false });
check(!plan.error && g.inicio === lunes && g.semanas.length === 8, `la app propone 8 semanas desde este lunes (${g?.semanas?.length})`);
await como('lucas');
check(/por su cuenta/.test((await falla(() => CE.empezarPlan(b, g)))?.message || ''), 'quien lleva seguimiento no se hace el plan él');
await como('ana');
const malo = (cambio) => falla(() => CE.empezarPlan(b, cambio(JSON.parse(JSON.stringify(g)))));
check(/5 o 10/.test((await malo((x) => ({ ...x, km: 21.1 })))?.message || ''), 'solo 5 o 10 km');
check(/desde esta semana/.test((await malo((x) => ({ ...x, inicio: sumarDias(lunes, -7) })))?.message || ''), 'no empieza en una semana pasada');
check(/semanas seguidas/.test((await malo((x) => ({ ...x, semanas: x.semanas.slice(1) })))?.message || ''), 'las semanas, hasta la de la carrera');
check(/como mucho 2 salidas/.test((await malo((x) => { x.semanas[1].sesiones.push({ tipo: 'facil', titulo: 'Otro rodaje', dia: 4, km: 5, zona: 2 }); return x; }))?.message || ''),
  'como mucho 2 salidas por semana');
check(/como mucho 2 salidas/.test((await malo((x) => { x.semanas[1].km_max = 80; return x; }))?.message || ''), 'como mucho 60 km por semana');
check(/no vale/.test((await malo((x) => { x.semanas[2].sesiones[0] = { tipo: 'facil', titulo: 'Rodaje', dia: 9, km: 5 }; return x; }))?.message || ''), 'cada salida, como las del plan del coach');
const r1 = await CE.empezarPlan(b, g);
check(r1?.semanas === 8 && r1.inicio === lunes && r1.fecha === fecha, 'empieza: 8 semanas');
await db.exec(superusuario);
const [at] = (await db.query('select carrera from atletas where id = $1', [id.ana])).rows;
const sem = (await db.query(`select to_char(lunes, 'YYYY-MM-DD') l, sesiones from carrera_semanas where atleta_id = $1 order by lunes`, [id.ana])).rows;
const ev = (await db.query(`select nombre, to_char(fecha, 'YYYY-MM-DD') f, distancia_km d, prioridad from carrera_eventos where atleta_id = $1`, [id.ana])).rows;
const pf = (await db.query(`select plan_nombre, to_char(plan_inicio, 'YYYY-MM-DD') i, ventanas from carrera_atleta where atleta_id = $1`, [id.ana])).rows[0];
check(at.carrera === true && sem.length === 8 && sem[0].l === lunes && ev.length === 1 && ev[0].f === fecha && ev[0].d === 10 && ev[0].prioridad === 'A'
  && pf.plan_nombre === 'Tu 10 km' && pf.i === lunes && pf.ventanas === 2, 'en la base: su carrera encendida, sus semanas, su carrera (A) y su plan');
check(sem.every((s) => s.sesiones.filter((x) => x.tipo !== 'descanso').length <= 2) && sem.slice(0, -1).every((s) => s.sesiones.every((x) => [2, 6].includes(x.dia))),
  'dos salidas por semana, los días que eligió (martes y sábado)');
await como('ana');
const mia = await api.carrera(id.ana);
check(mia.semanas.length === 8 && mia.eventos.length === 1, 'las ve en «Tu carrera»');
check((await api.miCarreraAlDia())?.motivo === 'no-aplica', 'a quien va por su cuenta no le toca la carrera por calendario (no le mete nada en su semana)');
// otra vez (cambia de idea): lo de antes desde esta semana se sustituye
const g5 = paraGuardar(planEsencial({ km: 5, fecha: sumarDias(lunes, 7 * 5 + 6), hoy: lunes, nivel: 'intermedio', kmAhora: 15, largaAhora: 8 }));
await CE.empezarPlan(b, g5);
await db.exec(superusuario);
check(Number((await db.query('select count(*) n from carrera_semanas where atleta_id = $1', [id.ana])).rows[0].n) === 6
  && (await db.query('select distancia_km d from carrera_eventos where atleta_id = $1', [id.ana])).rows.map((x) => x.d).join() === '5',
  'si lo vuelve a preparar, el de antes (desde esta semana) se sustituye');

// ---------------------------------------------------------------------
console.log('\nFBE Esencial: apuntar una salida');
await como('ana');
const esta = salidasDeLaSemana(mia.semanas, hoy).length ? salidasDeLaSemana((await api.carrera(id.ana)).semanas, hoy) : salidasDeLaSemana((await api.carrera(id.ana)).semanas, hoy);
check(esta.length === 2, `esta semana, sus dos salidas (${esta.length})`);
const { hecho } = limpiarSalida({ minutos: '32', seg: '10', km: '5,4', fc_media: '148', dolor: '2', semaforo: 'verde' });
check(/plan de fuerza/.test((await falla(() => CE.apuntarSalida(b, esta[0].i, hecho)))?.message || ''), 'sin su semana de fuerza en marcha, no se apunta');
// (su plan de fuerza, en marcha esta semana)
await db.exec(superusuario);
const bl = (await db.query(`insert into bloques (atleta_id, es_plantilla, nombre, estado, fecha_inicio, numero) values ($1, false, 'Primeras 4 semanas', 'activo', $2, 1) returning id`, [id.ana, lunes])).rows[0].id;
const w = (await db.query(`insert into semanas (bloque_id, numero, programacion, fecha_inicio) values ($1, 1, 'programada', $2) returning id`, [bl, lunes])).rows[0].id;
await db.query(`insert into sesiones (semana_id, orden, nombre, tipo) values ($1, 1, 'Full body A', 'fuerza'), ($1, 2, 'Full body B', 'fuerza')`, [w]);
await como('ana');
check(/no está en tu plan/.test((await falla(() => CE.apuntarSalida(b, 7, hecho)))?.message || ''), 'solo las de su plan de esta semana');
check(/no es válido/.test((await falla(() => CE.apuntarSalida(b, esta[0].i, { modalidad: 'carrera', minutos: 0 })))?.message || ''), 'lo corrido, válido (como en la sesión de carrera)');
const sid = await CE.apuntarSalida(b, esta[0].i, hecho);
await db.exec(superusuario);
const s = (await db.query(`select nombre, tipo, completada, to_char(fecha_realizada, 'YYYY-MM-DD') f, cardio, cardio_hecho, semana_id, dia_previsto, duracion_min from sesiones where id = $1`, [sid])).rows[0];
check(!!s && s.completada && s.f === hoy && s.tipo === 'cardio' && s.semana_id === w && s.dia_previsto === null && s.nombre === tituloSalida(esta[0].s)
  && s.cardio?.modalidad === 'carrera' && s.cardio_hecho.km === 5.4 && s.cardio_hecho.dolor === 2 && s.cardio_hecho.semaforo === 'verde' && s.duracion_min === 32,
  'apuntada: ya hecha, hoy, en su semana de fuerza, con su pauta y lo que corrió (con su consentimiento, también el pulso, el dolor y el semáforo)');
check(Number((await db.query('select count(*) n from sesiones where semana_id = $1 and not completada', [w])).rows[0].n) === 2,
  'en su semana no queda nada sin hacer de más: lo que le falta sigue siendo su fuerza');
await como('ana');
check(/ya está apuntada/.test((await falla(() => CE.apuntarSalida(b, esta[0].i, hecho)))?.message || ''), 'una vez por salida y semana');
// (dos salidas con el mismo nombre, como en las primeras semanas de «Empezar a correr»: se apuntan las dos, y no una tercera)
await db.exec(superusuario);
const igual = 'Correr 1 y andar 1, × 10';
const planW = (await db.query(`select sesiones from carrera_semanas where atleta_id = $1 and lunes = $2`, [id.ana, lunes])).rows[0].sesiones;
await db.query(`update carrera_semanas set sesiones = $3::jsonb where atleta_id = $1 and lunes = $2`, [id.ana, lunes, JSON.stringify(planW.map((x) => (x.tipo === 'descanso' ? x : { ...x, titulo: igual })))]);
await como('ana');
const conIgual = salidasDeLaSemana((await api.carrera(id.ana)).semanas, hoy);
const a1 = await CE.apuntarSalida(b, conIgual[0].i, hecho);
const d1 = await api.carrera(id.ana);
const a2 = await CE.apuntarSalida(b, conIgual[1].i, hecho).catch((e) => e);
const d2 = await api.carrera(id.ana);
check(conIgual.length === 2 && !!a1 && typeof a2 === 'string' && salidasHechas(conIgual, d1.hechas, hoy).size === 1 && salidasHechas(conIgual, d2.hechas, hoy).size === 2
  && /ya está apuntada/.test((await falla(() => CE.apuntarSalida(b, conIgual[0].i, hecho)))?.message || ''),
  'dos salidas que se llaman igual: se apuntan las dos (una sola no tacha las dos) y una tercera, no');
const tras = await api.carrera(id.ana);
check(tras.hechas.some((x) => x.id === sid), 'cuenta en «Tu carrera» (los km de la semana) como cualquier salida');
await como('lucas');
check(/por su cuenta/.test((await falla(() => CE.apuntarSalida(b, 0, hecho)))?.message || ''), 'quien lleva seguimiento apunta sus carreras en su sesión, no aquí');

// ---------------------------------------------------------------------
console.log('\nFBE Esencial: dejar el plan');
await como('ana');
await CE.dejarPlan(b);
await db.exec(superusuario);
check((await db.query('select carrera from atletas where id = $1', [id.ana])).rows[0].carrera === false
  && Number((await db.query('select count(*) n from carrera_semanas where atleta_id = $1', [id.ana])).rows[0].n) === 0
  && Number((await db.query('select count(*) n from carrera_eventos where atleta_id = $1', [id.ana])).rows[0].n) === 0
  && Number((await db.query('select count(*) n from sesiones where id = $1', [sid])).rows[0].n) === 1, 'se apaga su carrera y se quitan las semanas y la carrera; lo corrido se queda');
await como('ana');
check(/plan de carrera/.test((await falla(() => CE.apuntarSalida(b, 0, hecho)))?.message || ''), 'sin plan, no se apunta nada');

// ---------------------------------------------------------------------
console.log('\nFBE Equipo: pedir un plan');
const p1 = limpiarPeticion({ km: 10, fecha: sumarDias(hoy, 70), dias: 2, kmAhora: '12', larga: '6', nivel: 'empieza', nota: 'Quiero hacer la de mi barrio' }, hoy).peticion;
await como('ana');
check(/seguimiento/.test((await falla(() => CE.pedirPlan(b, p1)))?.message || ''), 'quien va por su cuenta no pide: se lo prepara él');
await como('lucas');
check(!!(await falla(() => b.insert('carrera_peticiones', [{ atleta_id: id.lucas, distancia_km: 10 }]))), 'a mano no puede escribir en la tabla');
check(/como pronto/.test((await falla(() => CE.pedirPlan(b, { ...p1, fecha: sumarDias(hoy, 3) })))?.message || ''), 'la carrera, como pronto dentro de una semana');
const pe = await CE.pedirPlan(b, p1);
check(pe?.estado === 'pendiente' && pe.distancia_km === 10 && pe.dias === 2 && pe.nivel === 'empieza' && pe.nota === 'Quiero hacer la de mi barrio', 'pedida: pendiente, con lo que contó');
check(/pendiente/.test((await falla(() => CE.pedirPlan(b, p1)))?.message || ''), 'una pendiente como mucho');
check((await CE.misPeticiones(b, id.lucas)).length === 1, 'la ve');
check(await CE.anularPeticion(b, pe.id) === true && (await CE.misPeticiones(b, id.lucas))[0].estado === 'anulada', 'la puede anular');
const pe2 = await CE.pedirPlan(b, { ...p1, fecha: null, nota: null });
check(pe2?.estado === 'pendiente' && pe2.fecha === null, 'y volver a pedirla (sin fecha: la propone Pelayo)');
await como('marta');
const pm = await CE.pedirPlan(b, limpiarPeticion({ km: 5, dias: 3, nivel: 'intermedio' }, hoy).peticion);
check((await CE.misPeticiones(b, id.marta)).length === 1 && (await CE.misPeticiones(b, id.marta))[0].id === pm.id, 'cada uno ve solo las suyas');
check(/Solo el coach/.test((await falla(() => CE.resolverPeticion(b, pm.id, 'aceptada')))?.message || ''), 'el atleta no se la acepta');
await como('coach');
const pend = await CE.peticionesPendientes(b);
check(pend.length === 2 && pend.map((x) => x.nombre).sort().join() === 'lucas Prueba,marta Prueba' && (await CE.peticionDe(b, id.lucas))?.id === pe2.id, 'el coach ve las pendientes, con su nombre');
const ac = await CE.resolverPeticion(b, pe2.id, 'aceptada');
await db.exec(superusuario);
check(ac?.estado === 'aceptada' && !!ac.resuelta_en && (await db.query('select carrera from atletas where id = $1', [id.lucas])).rows[0].carrera === true, 'aceptada: le enciende la carrera');
await como('coach');
check(/ya no está pendiente/.test((await falla(() => CE.resolverPeticion(b, pe2.id, 'rechazada')))?.message || ''), 'una ya resuelta no se vuelve a resolver');
const re = await CE.resolverPeticion(b, pm.id, 'rechazada', 'Mejor después de tu operación de rodilla');
check(re?.estado === 'rechazada' && re.respuesta === 'Mejor después de tu operación de rodilla', 'o no aceptada, con lo que le dice');
await db.exec(superusuario);
check((await db.query('select carrera from atletas where id = $1', [id.marta])).rows[0].carrera !== true, 'sin aceptar, su carrera sigue apagada');
await como('lucas');
check(/Ya tienes plan de carrera/.test((await falla(() => CE.pedirPlan(b, p1)))?.message || ''), 'con la carrera ya encendida, se habla con el coach');

console.log('\nSe puede repetir');
await db.exec(superusuario);
// (17/12/2026) con una posterior ya puesta (la 137), la 136 se niega a repetirse: es su seguro de siempre. Para probar que
// repetirla no rompe nada, se apartan un momento las posteriores (como en test/esfuerzo-122.test.mjs)
const SQL_136 = readFileSync(new URL('../supabase/migraciones/136_carrera_esencial.sql', import.meta.url), 'utf8');
const despues = (await db.query('select numero from fbe_migraciones where numero > 136 order by numero')).rows.map((x) => Number(x.numero));
if (despues.length) {
  const e = await falla(() => db.exec(SQL_136));
  check(!!e && /ya tiene la migración \d+: repetir la 136 desharía sus cambios/.test(e.message || ''), 'con una posterior ya puesta, no se deja repetir (su seguro)');
  await db.exec(superusuario);
  await db.exec('delete from fbe_migraciones where numero > 136');
}
let otraVez = null;
try { await db.exec(SQL_136); } catch (e) { otraVez = e; }
check(!otraVez && Number((await db.query(`select count(*) n from carrera_peticiones`)).rows[0].n) === 3, 'la 136 se puede repetir sin romper nada (las peticiones se quedan)');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
