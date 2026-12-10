// (128) El tipo y los minutos del cardio que se marca en su protocolo (protocolos 14-16 de Movimiento, 8/12/2026).
// En un Postgres local (PGlite).
// Uso: node test/protocolos-128.test.mjs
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
const a = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Atleta Uno', $1, 'activo') returning id`, [u]))[0].id;
const coach = (await q(`insert into auth.users (email) values ('coach@x.test') returning id`))[0].id;
await q(`update public.perfiles set rol = 'coach', nombre = 'Coach' where id = $1`, [coach]);
const hoy = hoyMadrid();

console.log('La migración');
check((await q('select max(numero) n from public.fbe_migraciones'))[0].n >= 128, 'la base tiene la 128');
await como(u);
check((await q('select public.protocolos_128() r'))[0].r === true, 'la app puede saber que está la 128');

console.log('\nEl cardio de un día');
check((await motivo(`select public.protocolo_cardio('cardio', $1::date, 'suave', 40)`, [hoy])).includes('no lo tienes activado'), 'sin activarlo, no');
await q(`select public.protocolo_activar('cardio', 'Cardio en tres tiempos', '19:00')`);
{
  const r = (await q(`select public.protocolo_cardio('cardio', $1::date, 'suave', 40) r`, [hoy]))[0].r;
  check(r.fecha === hoy && r.tipo === 'suave' && r.minutos === 40, 'lo marca hoy con su tipo y sus minutos');
  const de = (await q('select public.protocolos_de() r'))[0].r;
  const h = de.hechos.find((x) => x.protocolo === 'cardio' && x.fecha === hoy);
  check(h && h.tipo === 'suave' && h.minutos === 40, 'y lo ve en lo suyo');
  const r2 = (await q(`select public.protocolo_cardio('cardio', $1::date, 'intensa', 25) r`, [hoy]))[0].r;
  check(r2.tipo === 'intensa' && r2.minutos === 25, 'cambiarlo lo sobrescribe');
  await su();
  check((await q(`select count(*)::int n from public.protocolos_hechos where protocolo = 'cardio' and atleta_id = $1`, [a]))[0].n === 1, 'sigue habiendo una sola marca ese día');
  await como(u);
  const r3 = (await q(`select public.protocolo_cardio('cardio', $1::date, null, null) r`, [hoy]))[0].r;
  check(r3.tipo === undefined && r3.minutos === undefined && r3.fecha === hoy, 'sin tipo ni minutos, se los quita y sigue marcado');
  await q(`select public.protocolo_cardio('cardio', $1::date, 'media', 25)`, [masDias(hoy, -2)]);
  await q(`select public.protocolo_nota('cardio', $1::date, 'Con viento')`, [masDias(hoy, -2)]);
  const h2 = (await q('select public.protocolos_de() r'))[0].r.hechos.find((x) => x.fecha === masDias(hoy, -2));
  check(h2.tipo === 'media' && h2.minutos === 25 && h2.nota === 'Con viento', 'otro día de la semana, con su nota');
}

console.log('\nLo que no vale');
check((await motivo(`select public.protocolo_cardio('cardio', $1::date, 'suave', null)`, [hoy])).includes('el tipo y los minutos'), 'el tipo sin minutos, no');
check((await motivo(`select public.protocolo_cardio('cardio', $1::date, 'rapida', 30)`, [hoy])).includes('suave, media o intensa'), 'un tipo que no existe, no');
check((await motivo(`select public.protocolo_cardio('cardio', $1::date, 'suave', 0)`, [hoy])).includes('de 1 a 300'), 'cero minutos, no');
check((await motivo(`select public.protocolo_cardio('cardio', $1::date, 'suave', 301)`, [hoy])).includes('de 1 a 300'), 'más de 300, no');
check((await motivo(`select public.protocolo_cardio('cardio', $1::date, 'suave', 30)`, [masDias(hoy, -7)])).includes('última semana'), 'de hace más de una semana, no');
check((await motivo(`select public.protocolo_cardio('cardio', $1::date, 'suave', 30)`, [masDias(hoy, 1)])).includes('última semana'), 'de mañana, no');
await q(`select public.protocolo_activar('movilidad', 'Diez minutos de movilidad', '20:00')`);
check((await motivo(`select public.protocolo_cardio('movilidad', $1::date, 'suave', 10)`, [hoy])).includes('solo del cardio'), 'en otro protocolo, no');
await su();
check((await motivo(`update public.protocolos_hechos set tipo = 'suave', minutos = null where atleta_id = $1 and protocolo = 'cardio' and fecha = $2`, [a, hoy])).includes('protocolos_hechos_cardio_valido'), 'la base tampoco deja el tipo sin minutos');

console.log('\nDesmarcarlo y el coach');
await como(u);
await q(`select public.protocolo_hecho('cardio', $1::date, false)`, [masDias(hoy, -2)]);
check(!(await q('select public.protocolos_de() r'))[0].r.hechos.some((x) => x.fecha === masDias(hoy, -2)), 'desmarcarlo se lleva el tipo y los minutos');
await q(`select public.protocolo_cardio('cardio', $1::date, 'intensa', 30)`, [hoy]);
await como(coach);
const delCoach = (await q('select public.protocolos_de($1) r', [a]))[0].r;
check(delCoach.hechos.some((x) => x.protocolo === 'cardio' && x.tipo === 'intensa' && x.minutos === 30), 'su coach lo ve (solo para mirar)');
check((await motivo(`select public.protocolo_cardio('cardio', $1::date, 'suave', 30)`, [hoy])) !== '', 'y no lo puede marcar por él');
await su();
await q(`update public.atletas set estado = 'baja' where id = $1`, [a]);
await como(u);
check((await motivo(`select public.protocolo_cardio('cardio', $1::date, 'suave', 30)`, [hoy])).includes('de baja'), 'de baja, no se cambia nada');

console.log('\nRepetirla');
await su();
let repetida = '';
try { await db.exec(`delete from public.fbe_migraciones where numero > 128; ${(await import('node:fs')).readFileSync(new URL('../supabase/migraciones/128_protocolos_cardio.sql', import.meta.url), 'utf8')}`); } catch (e) { repetida = e.message; }
check(repetida === '', 'se puede repetir sin romper nada');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
