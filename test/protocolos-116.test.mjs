// (116) El recordatorio de antes de que anochezca (el segundo protocolo, «Luz de día por la tarde»): a la hora que elige
// el atleta, pero nunca más tarde de media hora antes de que se ponga el sol en Madrid; y la puesta de sol, la misma que
// calcula la app. En un Postgres local (PGlite).
// Uso: node test/protocolos-116.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';
import { solMadrid } from '../web/src/logica/protocolos.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

const db = new PGlite();
await aplicarEsquema(db);
const claims = (uid, aal = 'aal1') => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid, aal }) : ''}', false);`;
const su = async () => db.exec(`reset role; ${claims('')}`);
const como = async (uid) => db.exec(`reset role; ${claims(uid)} set role authenticated;`);
const q = async (sql, params = []) => (await db.query(sql, params)).rows;
const motivo = async (sql, params = []) => { try { await db.query(sql, params); return ''; } catch (e) { return e.message; } };
const min = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

await su();
const u = (await q(`insert into auth.users (email) values ('ana@x.test') returning id`))[0].id;
const a = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Ana López', $1, 'activo') returning id`, [u]))[0].id;
await como(u);
await q('select public.registrar_iphone_push($1)', ['a1'.repeat(32)]);

console.log('La migración');
await su();
check((await q('select max(numero) n from public.fbe_migraciones'))[0].n >= 116, 'la base tiene la 116');
await como(u);
check((await q('select public.protocolos_116() r'))[0].r === true, 'la app puede saber que está la 116');

console.log('\nLa puesta de sol en Madrid (la misma que en la app)');
{
  await su();
  for (const [d, real] of [['2026-12-21', '17:53'], ['2027-06-21', '21:48'], ['2027-03-20', '19:29'], ['2026-12-01', '17:50']]) {
    const t = (await q(`select fbe_privado.atardecer_madrid($1::date)::text t`, [d]))[0].t.slice(0, 5);
    check(Math.abs(min(t) - min(real)) <= 4 && Math.abs(min(t) - min(solMadrid(d, 'atardecer'))) <= 1, `${d}: ${t} (hacia las ${real}; en la app, ${solMadrid(d, 'atardecer')})`);
  }
  const am = (await q(`select fbe_privado.amanecer_madrid('2026-12-21'::date)::text t`))[0].t.slice(0, 5);
  check(Math.abs(min(am) - min(solMadrid('2026-12-21', 'amanecer'))) <= 1, `y el amanecer, igual en la base y en la app (${am})`);
}

console.log('\nActivarlo');
{
  await como(u);
  const r = (await q(`select public.protocolo_activar('luz-tarde', 'Luz de día por la tarde', '18:30', false, true) r`))[0].r;
  check(r.antes_atardecer === true && r.tras_amanecer === false && r.aviso_hora === '18:30', 'Ana activa la luz por la tarde a las 18:30, sin pasar de antes de la puesta de sol');
  check((await motivo(`select public.protocolo_activar('luz-tarde', 'Luz de día por la tarde', '18:30', true, true)`)).includes('no vale'), 'esperar al amanecer y no pasar del atardecer a la vez, no');
  const r2 = (await q(`select public.protocolo_activar('luz-manana', 'Luz natural por la mañana', '07:30', true) r`))[0].r;
  check(r2.tras_amanecer === true && r2.antes_atardecer === false, 'la de la mañana, como antes (con sus cuatro datos)');
  const de = (await q('select public.protocolos_de() r'))[0].r;
  check(de.protocolos.find((p) => p.protocolo === 'luz-tarde').antes_atardecer === true, 'y lo ve en lo suyo');
}

console.log('\nEl recordatorio');
{
  const pasa = async (t) => { await su(); return (await q(`select fbe_privado.recordatorios_protocolos($1::timestamptz) n`, [t]))[0].n; };
  const notis = async () => { await su(); return q(`select clave, titulo from public.notificaciones where usuario_id = $1 and tipo = 'protocolos' and clave like '%luz-tarde%' order by creado_en`, [u]); };
  // 21 de diciembre: el sol se pone hacia las 17:53, así que el de las 18:30 llega a las 17:23
  check(await pasa('2026-12-21 17:00:00 Europe/Madrid') === 0, 'en invierno, a las 17:00 aún no (lo tiene a las 18:30)');
  check(await pasa('2026-12-21 17:30:00 Europe/Madrid') === 1 && (await notis()).length === 1, 'llega antes, media hora antes de la puesta de sol (hacia las 17:23), cuando aún hay luz');
  check((await notis())[0].titulo === 'Te toca: Luz de día por la tarde' && (await notis())[0].clave === 'recordatorio_protocolo:luz-tarde:2026-12-21', 'con su título');
  check(await pasa('2026-12-21 18:35:00 Europe/Madrid') === 0, 'y a las 18:30 ya no llega otro');
  // 21 de junio: el sol se pone hacia las 21:48, así que llega a su hora
  check(await pasa('2027-06-21 18:00:00 Europe/Madrid') === 0 && await pasa('2027-06-21 18:40:00 Europe/Madrid') === 1, 'en verano, a su hora (18:30)');
  await como(u);
  await q(`select public.protocolo_hecho('luz-tarde')`);
  const d = (await q(`select (now() at time zone 'Europe/Madrid')::date::text d`))[0].d;
  check(await pasa(`${d} 23:00:00 Europe/Madrid`) === 0, 'hecho hoy: no hace falta recordárselo');
}

console.log('\nRepetir la migración');
{
  await su();
  const antes = (await q('select count(*)::int n from public.protocolos_atleta where antes_atardecer'))[0].n;
  const { readFileSync, readdirSync } = await import('node:fs');
  // (con las de después de la 116 ya puestas, como dice su aviso: se quitan de la lista, la 116 y después las siguientes)
  await db.exec('delete from public.fbe_migraciones where numero > 116;');
  await db.exec(readFileSync(new URL('../supabase/migraciones/116_protocolos_atardecer.sql', import.meta.url), 'utf8'));
  for (const n of readdirSync(new URL('../supabase/migraciones/', import.meta.url)).filter((f) => /^\d{3}_.*\.sql$/.test(f) && Number(f.slice(0, 3)) > 116).sort()) {
    await db.exec(readFileSync(new URL(`../supabase/migraciones/${n}`, import.meta.url), 'utf8'));
  }
  check(antes === 1 && (await q('select count(*)::int n from public.protocolos_atleta where antes_atardecer'))[0].n === 1, 'se puede repetir sin perder nada');
  await como(u);
  check((await q(`select public.protocolo_activar('luz-tarde', 'Luz de día por la tarde', '17:00', false, true) r`))[0].r.aviso_hora === '17:00', 'y activar sigue funcionando');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
