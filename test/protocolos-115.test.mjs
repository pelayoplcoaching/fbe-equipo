// (115) Los protocolos FBE en la base: activarlos (como mucho 3), marcarlos, quitarlos, quién ve qué y el recordatorio a su
// hora (el de la luz por la mañana, no antes del amanecer de Madrid), en un Postgres local (PGlite).
// Uso: node test/protocolos-115.test.mjs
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
const motivo = async (sql, params = []) => { try { await db.query(sql, params); return ''; } catch (e) { return e.message; } };
const usuario = async (email) => { await su(); return (await q('insert into auth.users (email) values ($1) returning id', [email]))[0].id; };

const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach', nombre = 'Pelayo' where id = $1`, [coach]);
const personas = {};
for (const [k, nombre, hex] of [['ana', 'Ana López', 'a1'], ['bea', 'Bea Ruiz', 'b2']]) {
  const u = await usuario(`${k}@x.test`);
  await su();
  const a = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ($1, $2, 'activo') returning id`, [nombre, u]))[0].id;
  personas[k] = { u, a };
  await como(u);
  await q('select public.registrar_iphone_push($1)', [hex.repeat(32)]);
}
const { ana: A, bea: B } = personas;
const LUZ = ['luz-manana', 'Luz natural por la mañana'];
const hoy = async () => { await su(); return (await q(`select (now() at time zone 'Europe/Madrid')::date::text d`))[0].d; };

console.log('La migración');
await su();
check((await q(`select max(numero) n from public.fbe_migraciones`))[0].n >= 115, 'la base tiene la 115');
await como(A.u);
check((await q('select public.protocolos_115() r'))[0].r === true, 'la app puede saber que está la 115');
check(await motivo('select * from public.protocolos_atleta') !== '' && await motivo('select * from public.protocolos_hechos') !== '', 'las tablas no se leen directamente (solo por funciones)');

console.log('\nActivar, marcar y quitar');
{
  await como(A.u);
  const r = (await q(`select public.protocolo_activar($1, $2, '07:30', true) r`, LUZ))[0].r;
  check(r.protocolo === 'luz-manana' && r.aviso_hora === '07:30' && r.tras_amanecer === true && r.activo === true, 'Ana activa la luz por la mañana con su recordatorio a las 7:30');
  const de = (await q('select public.protocolos_de() r'))[0].r;
  check(de.protocolos.length === 1 && de.hechos.length === 0, 'y lo ve en lo suyo');
  await q(`select public.protocolo_hecho('luz-manana')`);
  await q(`select public.protocolo_hecho('luz-manana')`);
  const d = await hoy();
  await como(A.u);
  check((await q('select public.protocolos_de() r'))[0].r.hechos.map((h) => h.fecha).join(',') === d, 'marcado hoy (una vez, aunque toque dos veces)');
  check((await motivo(`select public.protocolo_hecho('luz-manana', (now() at time zone 'Europe/Madrid')::date - 7)`)).includes('última semana')
    && (await motivo(`select public.protocolo_hecho('luz-manana', (now() at time zone 'Europe/Madrid')::date + 1)`)).includes('última semana'), 'solo se marca lo de la última semana (ni antes ni mañana)');
  await q(`select public.protocolo_hecho('luz-manana', (now() at time zone 'Europe/Madrid')::date - 6)`);
  await q(`select public.protocolo_hecho('luz-manana', null, false)`);
  check((await q('select public.protocolos_de() r'))[0].r.hechos.length === 1, 'se desmarca, y lo de hace 6 días se puede marcar');
  check((await motivo(`select public.protocolo_hecho('otro-protocolo')`)).includes('no lo tienes activado'), 'no se marca uno que no tiene activado');
  check((await motivo(`select public.protocolo_activar('x', 'Uno')`)).includes('no existe') && (await motivo(`select public.protocolo_activar('Mal Nombre', 'Uno')`)).includes('no existe'), 'un protocolo con un nombre raro, no');
  check((await motivo(`select public.protocolo_activar('a-b', 'Uno', '04:00')`)).includes('entre las 5:00 y las 23:30') && (await motivo(`select public.protocolo_activar('a-b', 'Uno', '7:5')`)).includes('no vale'), 'la hora, entre las 5:00 y las 23:30 y bien escrita');
  await q(`select public.protocolo_activar('sueno-horario', 'Hora fija para dormir', null)`);
  await q(`select public.protocolo_activar('respirar', 'Respirar un minuto', null)`);
  check((await motivo(`select public.protocolo_activar('cuarto', 'Uno más', null)`)).includes('Como mucho, 3'), 'como mucho 3 a la vez');
  await q(`select public.protocolo_activar('luz-manana', 'Luz natural por la mañana', '08:00', true)`);
  check((await q('select public.protocolos_de() r'))[0].r.protocolos.find((p) => p.protocolo === 'luz-manana').aviso_hora === '08:00', 'volver a activar uno activo cambia su hora (y no cuenta como otro)');
  await q(`select public.protocolo_quitar('respirar')`);
  const tras = (await q('select public.protocolos_de(null, null, true) r'))[0].r.protocolos;
  check(tras.length === 3 && tras.find((p) => p.protocolo === 'respirar').activo === false && (await q('select public.protocolos_de() r'))[0].r.protocolos.length === 2, 'quitar uno lo deja guardado, sin recordatorio');
  await q(`select public.protocolo_activar('cuarto', 'Uno más', null)`);
  check((await q('select public.protocolos_de() r'))[0].r.protocolos.length === 3, 'y deja sitio para otro');
}

console.log('\nQuién ve qué');
{
  await como(B.u);
  check((await q('select public.protocolos_de() r'))[0].r.protocolos.length === 0, 'Bea no ve los de Ana');
  check((await motivo(`select public.protocolos_de($1)`, [A.a])) === '' && (await q(`select public.protocolos_de($1) r`, [A.a]))[0].r.protocolos.length === 0, 'aunque pida los de Ana, le salen los suyos');
  await como(coach, 'aal2');
  check((await q(`select public.protocolos_de($1) r`, [A.a]))[0].r.protocolos.length === 3, 'el coach ve los de Ana');
  check((await motivo(`select public.protocolo_activar('luz-manana', 'Luz', null)`)).includes('cada atleta'), 'el coach no activa por nadie');
  await su();
  await q(`update public.atletas set estado = 'baja' where id = $1`, [B.a]);
  await como(B.u);
  check((await motivo(`select public.protocolo_activar('luz-manana', 'Luz', null)`)).includes('de baja'), 'de baja, no se activa nada');
  await su();
  await q(`update public.atletas set estado = 'activo' where id = $1`, [B.a]);
}

console.log('\nEl amanecer de Madrid');
{
  await su();
  const am = async (d) => (await q(`select fbe_privado.amanecer_madrid($1::date)::text t`, [d]))[0].t.slice(0, 5);
  const [dic, jun, mar] = [await am('2026-12-21'), await am('2027-06-21'), await am('2027-03-20')];
  const min = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  check(Math.abs(min(dic) - min('08:33')) <= 4, `21 de diciembre: ${dic} (en Madrid, hacia las 8:33)`);
  check(Math.abs(min(jun) - min('06:45')) <= 4, `21 de junio: ${jun} (hacia las 6:45, con el horario de verano)`);
  check(Math.abs(min(mar) - min('07:17')) <= 5, `20 de marzo: ${mar} (hacia las 7:17)`);
}

console.log('\nEl recordatorio');
{
  await su();
  // Bea: la luz a las 7:30 en invierno (aún es de noche: llega al amanecer) y la hora fija para dormir a las 22:30 sin esperar al sol
  await como(B.u);
  await q(`select public.protocolo_activar('luz-manana', 'Luz natural por la mañana', '07:30', true)`);
  await q(`select public.protocolo_activar('sueno-horario', 'Hora fija para dormir', '22:30', false)`);
  await su();
  const pasa = async (t) => { await su(); return (await q(`select fbe_privado.recordatorios_protocolos($1::timestamptz) n`, [t]))[0].n; };
  const notis = async () => { await su(); return q(`select clave, titulo, cuerpo, url from public.notificaciones where usuario_id = $1 and tipo = 'protocolos' order by creado_en`, [B.u]); };
  // (27/12/2026) El del año que viene: arriba Ana marca «hace 6 días», y el 27 de diciembre eso era este mismo día (ya hecho: no se le recuerda)
  const ANO = Number((await hoy()).slice(0, 4)) + 1, D = `${ANO}-12-21`;
  check(await pasa(`${D} 07:40:00 Europe/Madrid`) === 0, 'a las 7:40 de un 21 de diciembre todavía es de noche: no llega');
  check(await pasa(`${D} 08:40:00 Europe/Madrid`) === 2 && (await notis()).length === 1, 'llega pasado el amanecer (8:40; a Ana también, que lo tiene a las 8:00)');
  const n1 = await notis();
  check(n1.length === 1 && n1[0].titulo === 'Te toca: Luz natural por la mañana' && n1[0].cuerpo === 'Márcalo en Hoy cuando lo hagas.' && n1[0].url === '#hoy' && n1[0].clave === `recordatorio_protocolo:luz-manana:${D}`,
    'con su título, su frase y a Hoy');
  check(await pasa(`${D} 09:10:00 Europe/Madrid`) === 0 && (await notis()).length === 1, 'una vez al día');
  check(await pasa(`${D} 22:40:00 Europe/Madrid`) === 1, 'el que no espera al sol, a su hora (22:30)');
  check(await pasa(`${ANO}-06-21 07:40:00 Europe/Madrid`) === 1, 'en junio, ya de día, a su hora (7:30)');
  // Si ya lo ha marcado hoy, no; con el aviso apagado, tampoco
  await como(B.u);
  await q(`select public.protocolo_hecho('luz-manana')`);
  const d = await hoy();
  check(await pasa(`${d} 12:00:00 Europe/Madrid`) === 0, 'hecho hoy: no hace falta recordárselo');
  await como(B.u);
  await q(`insert into public.preferencias_notificaciones (usuario_id, desactivados) values ($1, '{protocolos}') on conflict (usuario_id) do update set desactivados = '{protocolos}'`, [B.u]);
  check(await pasa(`${D} 22:40:00 Europe/Madrid`) === 0, 'con «Protocolos» apagado en Ajustes → Avisos, no llega');
  await su();
  await q(`select public.crear_recordatorios_apuntes(now())`);
  check(true, 'la pasada de siempre (crear_recordatorios_apuntes) los incluye sin fallar');
}

console.log('\nRepetir la migración');
{
  await su();
  const antes = (await q('select (select count(*) from public.protocolos_atleta)::int a, (select count(*) from public.protocolos_hechos)::int h'))[0];
  const { readFileSync, readdirSync } = await import('node:fs');
  // (con las de después de la 115 ya puestas, como dice su aviso: se quitan de la lista, la 115 y después las siguientes)
  await db.exec('delete from public.fbe_migraciones where numero > 115;');
  await db.exec(readFileSync(new URL('../supabase/migraciones/115_protocolos.sql', import.meta.url), 'utf8'));
  for (const n of readdirSync(new URL('../supabase/migraciones/', import.meta.url)).filter((f) => /^\d{3}_.*\.sql$/.test(f) && Number(f.slice(0, 3)) > 115).sort()) {
    await db.exec(readFileSync(new URL(`../supabase/migraciones/${n}`, import.meta.url), 'utf8'));
  }
  const despues = (await q('select (select count(*) from public.protocolos_atleta)::int a, (select count(*) from public.protocolos_hechos)::int h'))[0];
  check(antes.a > 0 && JSON.stringify(antes) === JSON.stringify(despues) && (await q('select count(*)::int n from public.fbe_migraciones where numero = 115'))[0].n === 1, 'se puede repetir sin perder nada de lo guardado');
  await como(coach, 'aal2');
  const copia = (await q('select public.copia_privada() c'))[0].c;
  check(copia.protocolos_atleta.length === antes.a && copia.protocolos_hechos.length === antes.h && Array.isArray(copia.pausas), 'la copia completa del coach las lleva (con todo lo de antes)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
