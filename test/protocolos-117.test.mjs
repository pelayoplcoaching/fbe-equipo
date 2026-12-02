// (117) Pausar un protocolo, qué días llega su recordatorio, una nota al marcarlo y la vista del equipo para el coach
// (las mejoras 36-40 de los protocolos, 2/12/2026). En un Postgres local (PGlite).
// Uso: node test/protocolos-117.test.mjs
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
const hoyMadrid = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const masDias = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

await su();
const u = (await q(`insert into auth.users (email) values ('ana@x.test') returning id`))[0].id;
const a = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Ana López', $1, 'activo') returning id`, [u]))[0].id;
const u2 = (await q(`insert into auth.users (email) values ('beto@x.test') returning id`))[0].id;
const b = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Beto Ruiz', $1, 'activo') returning id`, [u2]))[0].id;
const coach = (await q(`insert into auth.users (email) values ('coach@x.test') returning id`))[0].id;
await q(`update public.perfiles set rol = 'coach', nombre = 'Pelayo' where id = $1`, [coach]);
await como(u);
await q('select public.registrar_iphone_push($1)', ['a1'.repeat(32)]);
const hoy = hoyMadrid();

console.log('La migración');
await su();
check((await q('select max(numero) n from public.fbe_migraciones'))[0].n >= 117, 'la base tiene la 117');
await como(u);
check((await q('select public.protocolos_117() r'))[0].r === true, 'la app puede saber que está la 117');
await q(`select public.protocolo_activar('luz-baja', 'Luz baja por la noche', '21:30')`);
await q(`select public.protocolo_hecho('luz-baja', $1::date, true)`, [hoy]);

console.log('\n(36) Pausarlo');
{
  const r = (await q(`select public.protocolo_pausar('luz-baja', $1::date) r`, [masDias(hoy, 7)]))[0].r;
  check(r.pausa_desde === hoy && r.pausa_hasta === masDias(hoy, 7), 'Ana lo pausa una semana: desde hoy hasta dentro de 7 días');
  check((await motivo(`select public.protocolo_pausar('luz-baja', $1::date)`, [masDias(hoy, 61)])).includes('60 días'), 'como mucho, 60 días');
  check((await motivo(`select public.protocolo_pausar('luz-manana', $1::date)`, [masDias(hoy, 3)])).includes('no lo tienes activado'), 'solo uno que tenga activado');
  const de = (await q('select public.protocolos_de() r'))[0].r;
  check(de.protocolos[0].pausa_hasta === masDias(hoy, 7) && de.protocolos[0].aviso_dias === null, 'y lo ve en lo suyo (sin días elegidos: todos)');
  const r2 = (await q(`select public.protocolo_pausar('luz-baja', null) r`))[0].r;
  check(r2.pausa_desde === null && r2.pausa_hasta === null, 'reanudarlo el mismo día borra la pausa');
}

console.log('\n(37) Qué días le llega');
{
  const r = (await q(`select public.protocolo_dias('luz-baja', array[5,1,2,3,4,1]::smallint[]) r`))[0].r;
  check(JSON.stringify(r.aviso_dias) === '[1,2,3,4,5]', 'solo entre semana (ordenados y sin repetir)');
  check((await motivo(`select public.protocolo_dias('luz-baja', array[8]::smallint[])`)).includes('al menos un día'), 'un día que no existe, no');
  check((await q(`select public.protocolo_dias('luz-baja', array[1,2,3,4,5,6,7]::smallint[]) r`))[0].r.aviso_dias === null, 'los siete es lo mismo que todos');
  await q(`select public.protocolo_dias('luz-baja', array[1,2,3,4,5]::smallint[])`);
}

console.log('\nEl recordatorio');
{
  const pasa = async (t) => { await su(); await q(`delete from public.protocolos_hechos where atleta_id = $1`, [a]); await q(`delete from public.notificaciones where usuario_id = $1`, [u]); return (await q(`select fbe_privado.recordatorios_protocolos($1::timestamptz) n`, [t]))[0].n; };
  // 7 de diciembre de 2026 es lunes; el 12, sábado
  check(await pasa('2026-12-07 21:35:00 Europe/Madrid') === 1, 'un lunes, a su hora, llega');
  check(await pasa('2026-12-12 21:35:00 Europe/Madrid') === 0, 'un sábado (no lo eligió), no');
  await su();
  await q(`update public.protocolos_atleta set pausa_desde = '2026-12-06', pausa_hasta = '2026-12-09' where atleta_id = $1`, [a]);
  check(await pasa('2026-12-07 21:35:00 Europe/Madrid') === 0 && await pasa('2026-12-10 21:35:00 Europe/Madrid') === 1, 'durante la pausa no llega; al acabar, otra vez');
  await q(`update public.protocolos_atleta set pausa_desde = null, pausa_hasta = null, aviso_dias = null where atleta_id = $1`, [a]);
}

console.log('\n(38) La nota al marcarlo');
{
  await como(u);
  await q(`select public.protocolo_hecho('luz-baja', $1::date, true)`, [hoy]);
  await q(`select public.protocolo_nota('luz-baja', $1::date, $2)`, [hoy, '  Bien, aunque cené tarde ']);
  let de = (await q('select public.protocolos_de() r'))[0].r;
  check(de.hechos.find((h) => h.fecha === hoy).nota === 'Bien, aunque cené tarde', 'la nota se guarda limpia');
  check((await motivo(`select public.protocolo_nota('luz-baja', $1::date, 'x')`, [masDias(hoy, -1)])).includes('Márcalo primero'), 'solo en un día marcado');
  check((await motivo(`select public.protocolo_nota('luz-baja', $1::date, 'x')`, [masDias(hoy, -9)])).includes('última semana'), 'solo lo de la última semana');
  check((await motivo(`select public.protocolo_nota('luz-baja', $1::date, $2)`, [hoy, 'a'.repeat(281)])).includes('280'), 'como mucho 280 letras');
  await como(coach, 'aal2');
  de = (await q('select public.protocolos_de($1) r', [a]))[0].r;
  check(de.hechos.find((h) => h.fecha === hoy).nota === 'Bien, aunque cené tarde', 'el coach la ve en la ficha de Ana');
  await como(u);
  await q(`select public.protocolo_nota('luz-baja', $1::date, '   ')`, [hoy]);
  de = (await q('select public.protocolos_de() r'))[0].r;
  check(!('nota' in de.hechos.find((h) => h.fecha === hoy)), 'vacía, se borra');
  await como(u2);
  check((await motivo(`select public.protocolo_nota('luz-baja', $1::date, 'hola')`, [hoy])).includes('Márcalo primero'), 'Beto no toca la de Ana');
}

console.log('\n(39, 40) El equipo, para el coach');
{
  await como(u2);
  await q(`select public.protocolo_activar('luz-manana', 'Luz natural por la mañana', '07:30', true)`);
  await como(coach, 'aal2');
  const eq = (await q('select public.protocolos_equipo() r'))[0].r;
  check(eq.length === 2 && eq[0].nombre === 'Ana López' && eq[0].protocolos[0].protocolo === 'luz-baja' && eq[0].hechos.some((h) => h.fecha === hoy) && eq[1].protocolos[0].protocolo === 'luz-manana',
    'los dos con sus protocolos activados y lo marcado de las 5 últimas semanas');
  check(eq.every((x) => x.hechos.every((h) => !('nota' in h))), 'sin las notas (esas, en la ficha de cada uno)');
  await su();
  await q(`update public.atletas set estado = 'baja' where id = $1`, [b]);
  await como(coach, 'aal2');
  check((await q('select public.protocolos_equipo() r'))[0].r.length === 1, 'los que están de baja, no');
  await como(u);
  check((await motivo('select public.protocolos_equipo()')).includes('Solo el coach'), 'un atleta no puede verlo');
}

console.log('\nQuitarlo');
{
  await como(u);
  await q(`select public.protocolo_pausar('luz-baja', $1::date)`, [masDias(hoy, 2)]);
  await q(`select public.protocolo_dias('luz-baja', array[1]::smallint[])`);
  await q(`select public.protocolo_quitar('luz-baja')`);
  const r = (await q(`select public.protocolo_activar('luz-baja', 'Luz baja por la noche', '21:30') r`))[0].r;
  check(r.pausa_desde === null && r.aviso_dias === null, 'al quitarlo y volver a activarlo, empieza sin pausa ni días');
}

console.log('\nRepetir la migración');
{
  await su();
  const antes = (await q('select (select count(*) from public.protocolos_atleta)::int a, (select count(*) from public.protocolos_hechos)::int h'))[0];
  const { readFileSync, readdirSync } = await import('node:fs');
  await db.exec('delete from public.fbe_migraciones where numero > 117;');
  await db.exec(readFileSync(new URL('../supabase/migraciones/117_protocolos_pausa_dias_nota.sql', import.meta.url), 'utf8'));
  for (const n of readdirSync(new URL('../supabase/migraciones/', import.meta.url)).filter((f) => /^\d{3}_.*\.sql$/.test(f) && Number(f.slice(0, 3)) > 117).sort()) {
    await db.exec(readFileSync(new URL(`../supabase/migraciones/${n}`, import.meta.url), 'utf8'));
  }
  const despues = (await q('select (select count(*) from public.protocolos_atleta)::int a, (select count(*) from public.protocolos_hechos)::int h'))[0];
  check(JSON.stringify(antes) === JSON.stringify(despues), 'se puede repetir sin perder nada');
  await como(coach, 'aal2');
  const copia = (await q('select public.copia_privada() c'))[0].c;
  check(copia.protocolos_hechos.every((h) => 'nota' in h) && copia.protocolos_atleta.every((p) => 'pausa_hasta' in p && 'aviso_dias' in p), 'la copia completa del coach lleva las columnas nuevas');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
