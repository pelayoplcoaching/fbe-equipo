// (28/12/2026) Garmin en la base (migración 161), con sus permisos de verdad (PGlite): qué sesiones hay que mandar, quién puede ver qué,
// la vuelta de un solo uso, no poner al día dos veces a la vez y a quién le toca. Hablar con Garmin lo hace la función «garmin», que no está aquí.
//   node test/garmin-161.test.mjs
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';
import { planFuerzaReloj } from '../web/src/logica/fuerza-reloj.js';
import { planReloj } from '../web/src/logica/carrera-reloj.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) ok++; else fallos++; console.log(c ? '  ✓' : '  ✗', t); };
const db = new PGlite();
await aplicarEsquema(db);
const claims = (uid) => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid }) : ''}', false);`;
const su = async () => db.exec(`reset role; ${claims('')}`);
const como = async (uid) => db.exec(`reset role; ${claims(uid)} set role authenticated;`);
const servidor = async () => db.exec(`reset role; select set_config('request.jwt.claims', '{"role":"service_role"}', false); set role service_role;`);
const q = async (sql, params = []) => (await db.query(sql, params)).rows;
const uno = async (sql, params = []) => Object.values((await q(sql, params))[0])[0];
const motivo = async (sql, params = []) => { try { await db.query(sql, params); return ''; } catch (e) { return e.message; } };
const usuario = async (email) => { await su(); return uno('insert into auth.users (email) values ($1) returning id', [email]); };
const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach' where id = $1`, [coach]);
const at = async (n) => { const u = await usuario(`${n}@x.test`); return { u, id: await uno(`insert into public.atletas (nombre, perfil_id, estado) values ($1, $2, 'activo') returning id`, [n, u]) }; };
const ana = await at('ana'), bea = await at('bea');
const hoy = await uno(`select (now() at time zone 'Europe/Madrid')::date::text`);
const mas = (n) => uno(`select ($1::date + $2::int)::text`, [hoy, n]);
const lunes = await uno(`select date_trunc('week', $1::date)::date::text`, [hoy]);
const press = await uno(`insert into public.ejercicios (nombre, grupos_musculares, tipo) values ('Press banca', '{pectoral}', '{basico,multiarticular}') returning id`);
const bloque = await uno(`insert into public.bloques (atleta_id, numero, nombre, estado) values ($1, 1, 'B', 'activo') returning id`, [ana.id]);
const semana = (n, inicio, p = 'programada') => uno(`insert into public.semanas (bloque_id, numero, fecha_inicio, programacion) values ($1, $2, $3, $4) returning id`, [bloque, n, inicio, p]);
const s1 = await semana(1, lunes), s2 = await semana(2, await uno(`select ($1::date + 7)::text`, [lunes])), s3 = await semana(3, await uno(`select ($1::date + 14)::text`, [lunes]), 'en_programacion');
const sesion = (sem, orden, nombre, x = {}) => uno(`insert into public.sesiones (semana_id, orden, nombre, tipo, dia_previsto, cardio, completada) values ($1, $2, $3, $4, $5, $6, $7) returning id`, [sem, orden, nombre, x.tipo || 'fuerza', x.dia || null, x.cardio ? JSON.stringify(x.cardio) : null, !!x.hecha]);
const lunes2 = await uno(`select ($1::date + 7)::text`, [lunes]);
const F = await sesion(s2, 1, 'Torso A', { dia: lunes2 });
await q(`insert into public.sesion_ejercicios (sesion_id, ejercicio_id, orden, series, reps_min, reps_max, carga_sugerida_kg, descanso_seg) values ($1, $2, 1, 4, 6, 8, 60, 180)`, [F, press]);
const C = await sesion(s2, 2, 'Series', { tipo: 'cardio', cardio: { modalidad: 'carrera', tipo: 'calidad', partes: [{ fase: 'calentar', seg: 600 }, { fase: 'bloque', reps: 4, seg: 240, zona: 4, rec_seg: 120 }] } });
await sesion(s2, 3, 'Bici', { tipo: 'cardio', cardio: { modalidad: 'bici', minutos: 40 } });
await sesion(s2, 4, 'Movilidad', { tipo: 'movilidad' });
await sesion(s2, 5, 'Ya hecha', { hecha: true });
await sesion(s3, 1, 'Sin publicar');
await sesion(s1, 1, 'La de esta semana, sin día');
await q(`insert into public.carrera_atleta (atleta_id, zonas) values ($1, '{150,160,170,180}')`, [ana.id]);

console.log('Quién puede qué');
await como(ana.u);
for (const [t, sql] of [['las llaves', 'select * from public.garmin_conexiones'], ['los envíos', 'select * from public.garmin_envios'], ['coger', `select public.garmin_coger('${ana.id}')`], ['conectar', `select public.garmin_conectar('${ana.id}', 'x', 'a', 1, 'r', 1, true)`],
  ['quitar', `select public.garmin_quitar('${bea.id}')`], ['los pendientes', 'select public.garmin_pendientes()'], ['los adioses', 'select public.garmin_adioses_ver()'], ['de quién es', `select public.garmin_de_usuario('g')`]]) check(/permission denied/.test(await motivo(sql)), `con sesión, nada de ${t}`);
check(/Solo el coach/.test(await motivo('select public.garmin_equipo()')), 'quién lo tiene conectado, solo el coach');

console.log('A quién le sale');
await como(ana.u); check(await uno('select public.garmin_mio()') === null, 'recién puesta la migración, a nadie');
await servidor(); check(await uno('select public.garmin_empezar($1, $2, $3)', [ana.id, 'z'.repeat(43), 'v'.repeat(64)]) === false, 'ni puede empezar a conectarlo');
await como(ana.u); check(/Solo el coach/.test(await q('select public.garmin_abrir($1)', [ana.id]).then(() => '', (e) => e.message)), 'solo lo abre el coach');
await como(coach); const ab = await uno('select public.garmin_abrir($1)', [ana.id]);
check(ab.para_todos === false && ab.prueba.join() === ana.id && JSON.stringify(ab.conectados) === '{}' && (await uno('select public.garmin_abrir($1)', [ana.id])).prueba.length === 1, 'a un atleta, para probarlo');
await como(ana.u); check((await uno('select public.garmin_mio()')).conectado === false, 'a Ana ya le sale');
await como(bea.u); check(await uno('select public.garmin_mio()') === null, 'a Bea, no');
await como(coach); check((await uno('select public.garmin_abrir($1, false)', [ana.id])).prueba.length === 0 && (await uno('select public.garmin_abrir()')).para_todos === true, 'se quita, o se abre a todos');
await como(bea.u); check((await uno('select public.garmin_mio()')).conectado === false, 'y entonces le sale a Bea');
await como(coach); await q('select public.garmin_abrir(null, false)'); await q('select public.garmin_abrir($1)', [ana.id]);

console.log('Conectar');
await servidor();
check(await uno('select public.garmin_atleta_de($1)', [ana.u]) === ana.id && await uno('select public.garmin_atleta_de($1)', [coach]) === null, 'quién conecta es un atleta');
await q('select public.garmin_empezar($1, $2, $3)', [ana.id, 'e'.repeat(43), 'v'.repeat(64)]);
const v = await uno('select public.garmin_volver($1)', ['e'.repeat(43)]);
check(v.atleta === ana.id && v.verificador === 'v'.repeat(64) && await uno('select public.garmin_volver($1)', ['e'.repeat(43)]) === null, 'la vuelta vale una sola vez');
await q('select public.garmin_empezar($1, $2, $3)', [ana.id, 'f'.repeat(43), 'v'.repeat(64)]);
await su(); await q(`update public.garmin_vueltas set creada_en = now() - interval '16 minutes'`); await servidor();
check(await uno('select public.garmin_volver($1)', ['f'.repeat(43)]) === null, 'y quince minutos');
check(await uno(`select public.garmin_conectar($1, 'G1', 'acceso', 86400, 'renovar', 7775998, true)`, [ana.id]) === true && await uno(`select public.garmin_conectar($1, 'G1', 'a', 86400, 'r', 7775998, true)`, [bea.id]) === false, 'una cuenta de Garmin, un atleta');

console.log('Lo que hay que mandar');
check((await uno('select public.garmin_pendientes()')).join() === ana.id, 'recién conectada, le toca');
const x = await uno('select public.garmin_coger($1)', [ana.id]);
const nombres = x.sesiones.map((s) => s.nombre);
check(nombres.join('|') === 'La de esta semana, sin día|Torso A|Series|Bici', 'lo publicado y sin hacer: ni la movilidad, ni lo hecho, ni la semana sin publicar');
check(x.acceso === 'acceso' && x.acceso_seg > 86000 && x.renovar_seg > 7775000 && x.envios.length === 0 && x.hoy === hoy, 'con sus llaves y lo que les queda');
check(await uno('select public.garmin_coger($1)', [ana.id]) === null && (await uno('select public.garmin_pendientes()')).length === 0, 'mientras la pone uno al día, nadie más');
const deF = x.sesiones.find((s) => s.id === F), deC = x.sesiones.find((s) => s.id === C);
const pf = planFuerzaReloj(deF, deF.ejercicios), pc = planReloj(deC.cardio, x.perfil, deC.nombre);
check(deF.dia === lunes2 && pf.bloques[0].reps === 4 && pf.bloques[0].pasos[0].kg === 60 && pf.bloques[0].pasos[0].nota === '6-8 reps' && pf.bloques[0].pasos[1].seg === 180, 'la de fuerza llega entera: sus series, sus kilos y su descanso');
check(pc.calentar.seg === 600 && pc.bloques[0].reps === 4 && pc.bloques[0].pasos[0].fc.join() === '170,179', 'y la de correr, con su pulso');
{
  // Si algo le cambia el pulso (089) y no hay un test de después, ni en la app ni en Garmin salen pulsaciones
  await su(); await q(`update public.carrera_atleta set farmaco_pulso = true, farmaco_cambio = '2026-12-01' where atleta_id = $1`, [ana.id]);
  const per = await uno('select fbe_privado.garmin_perfil($1)', [ana.id]), entera = (await q('select * from public.carrera_atleta where atleta_id = $1', [ana.id]))[0];
  check(!JSON.stringify(planReloj(deC.cardio, per, 'x')).includes('"fc"') && JSON.stringify(planReloj(deC.cardio, per, 'x')) === JSON.stringify(planReloj(deC.cardio, entera, 'x')), 'si algo le cambia el pulso, sin pulsaciones: lo mismo que ve en la app');
  await q('update public.carrera_atleta set farmaco_pulso = null, farmaco_cambio = null where atleta_id = $1', [ana.id]); await servidor();
}
check(x.sesiones.find((s) => s.nombre === 'Bici').cardio === null, 'la bici, sin pauta: no se manda');

console.log('Ya mandado');
await q(`select public.garmin_apuntar($1, $2, 'fuerza', '901', '77', '55', $3, 'h1')`, [ana.id, F, lunes2]);
await q('select public.garmin_soltar($1, $2)', [ana.id, x.huella]);
check((await uno('select public.garmin_pendientes()')).length === 0, 'al día, no le toca');
await como(ana.u);
const mio = await uno('select public.garmin_mio()');
check(mio.conectado && mio.estado === 'bien' && mio.enviados === 1 && mio.sin_dia === 0 && !JSON.stringify(mio).includes('acceso'), 'Ana ve que está conectada y cuántas tiene, nunca las llaves');
await como(coach);
check((await uno('select public.garmin_equipo()')).conectados[ana.id].estado === 'bien', 'y el coach, quién lo tiene');
await su(); await q('update public.sesion_ejercicios set carga_sugerida_kg = 62.5 where sesion_id = $1', [F]); await servidor();
check((await uno('select public.garmin_pendientes()')).join() === ana.id, 'si cambia un peso, le vuelve a tocar');
await q('select public.garmin_coger($1)', [ana.id]); await q('select public.garmin_soltar($1, null)', [ana.id]);
check((await uno('select public.garmin_pendientes()')).length === 0, 'si algo falla, se espera antes de volver a probar');
await su(); const espera = await q('select intentos, otra_vez > now() + interval \'4 minutes\' as luego from public.garmin_conexiones'); check(espera[0].intentos === 1 && espera[0].luego === true, 'cinco minutos la primera vez');
await q(`update public.garmin_conexiones set otra_vez = null`); await q(`update public.atletas set estado = 'pausado' where id = $1`, [ana.id]); await servidor();
const p = await uno('select public.garmin_coger($1)', [ana.id]);
check(p.sesiones.length === 0 && p.envios[0].entreno === '901' && p.envios[0].viejo === false, 'en pausa, no hay nada que mandar, y se sabe qué quitar');
await q('select public.garmin_soltar($1, $2)', [ana.id, p.huella]);

console.log('Irse');
await su(); await q('delete from public.sesiones where id = $1', [F]);
check(await uno('select count(*)::int from public.garmin_envios') === 1, 'si se borra la sesión, queda apuntado qué quitar en Garmin');
await servidor(); await q('select public.garmin_quitar($1)', [ana.id]);
await su(); check(await uno('select count(*)::int from public.garmin_conexiones') === 0 && await uno('select count(*)::int from public.garmin_envios') === 0 && await uno('select count(*)::int from public.garmin_adioses') === 0, 'al desconectar no queda nada');
await servidor(); await q(`select public.garmin_conectar($1, 'G2', 'a', 86400, 'renovar-de-bea', 7775998, false)`, [bea.id]);
await su(); check(await uno('select estado from public.garmin_conexiones') === 'sin_permiso', 'si no deja mandar entrenos, se sabe');
await q('delete from public.atletas where id = $1', [bea.id]); await servidor();
const ad = await uno('select public.garmin_adioses_ver()');
check(ad.length === 1 && ad[0].renovar === 'renovar-de-bea', 'quien borra su ficha sin desconectar: el servidor se lo dice a Garmin');
await q('select public.garmin_adios_hecho($1)', [ad[0].id]);
check((await uno('select public.garmin_adioses_ver()')).length === 0, 'y se olvida');
await su(); check(await uno('select fbe_privado.garmin_revisar()') === false, 'sin nada que hacer, no se llama a nadie');

await q(`insert into public.garmin_conexiones (atleta_id, usuario, acceso, acceso_hasta, renovar, renovar_hasta) values ($1, 'G9', 'a', now(), 'r', now())`, [ana.id]);
await q('update public.garmin_ajustes set para_todos = true');
await db.exec('delete from public.fbe_migraciones where numero > 161');
await db.exec(readFileSync(new URL('../supabase/migraciones/161_garmin.sql', import.meta.url), 'utf8')); await su();
check(await uno('select count(*)::int from public.garmin_conexiones') === 1 && await uno('select para_todos from public.garmin_ajustes') === true, 'repetir la migración no desconecta a nadie ni la cierra');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
