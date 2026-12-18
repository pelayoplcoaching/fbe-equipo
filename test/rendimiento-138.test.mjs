// (18/12/2026) La 138: las reglas de permisos calculan «quién eres» una vez por consulta (no en cada fila), las claves que
// apuntan a otra tabla tienen su índice y 13 funciones tienen el «search_path» fijo. Sobre el esquema real (PGlite):
// cómo quedan las reglas, que lo que deja ver cada una no cambia, que repetirla no hace nada y cuánto se nota.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e?.stack || e); process.exit(1); });

const raiz = new URL('../', import.meta.url);
const leer = (f) => readFileSync(new URL(f, raiz), 'utf8');
const migs = readdirSync(new URL('supabase/migraciones/', raiz)).filter((f) => f.endsWith('.sql')).sort();
const SQL_138 = leer('supabase/migraciones/138_rendimiento_base.sql');
const COACH = '00000000-0000-0000-0000-0000000000c1';
const ATLETA_USR = '00000000-0000-0000-0000-0000000000a1';

async function base(hasta) {
  const db = new PGlite();
  await db.exec(leer('test/entorno-supabase.sql'));
  await db.exec(leer('supabase/schema.sql'));
  for (const m of migs.filter((m) => m.slice(0, 3) <= hasta)) await db.exec(leer(`supabase/migraciones/${m}`));
  // un coach, una atleta con cuenta y 199 más; 100 pesos de cada una
  await db.exec(`insert into auth.users (id, email) values ('${COACH}', 'c@x.es'), ('${ATLETA_USR}', 'a@x.es') on conflict do nothing;
    update public.perfiles set rol = 'coach' where id = '${COACH}';
    alter table public.atletas disable trigger user; alter table public.pesos disable trigger user;
    insert into public.atletas (id, nombre, perfil_id) values ('00000000-0000-0000-0000-00000000aa01', 'Ana', '${ATLETA_USR}');
    insert into public.atletas (id, nombre) select gen_random_uuid(), 'A' || g from generate_series(1, 199) g;
    insert into public.pesos (atleta_id, fecha, kg) select a.id, current_date - d, 70 from public.atletas a, generate_series(1, 100) d;
    alter table public.atletas enable trigger user; alter table public.pesos enable trigger user; analyze;`);
  return db;
}
async function como(db, sub, q) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${sub}', false); select set_config('request.jwt.claims', '{"sub":"${sub}","aal":"aal1"}', false); set role authenticated;`);
  try { return (await db.query(q)).rows; } finally { await db.exec('reset role;'); }
}
async function ms(db, sub, q, veces = 4) {
  await como(db, sub, q);
  const t = performance.now();
  for (let i = 0; i < veces; i++) await como(db, sub, q);
  return (performance.now() - t) / veces;
}
const reglas = async (db) => (await db.query(`select tablename, policyname, cmd, qual, with_check from pg_policies where schemaname = 'public' order by 1, 2`)).rows;
const SIN_ENVOLVER = /(?<!SELECT )(?<![A-Za-z0-9_.])(public\.)?(auth\.uid|es_coach|mi_atleta_id|comunidad_soy_miembro|tiene_consentimiento_salud|esta_de_baja|comunidad_activa|portada_hueco)\(\)/;

console.log('Las reglas de permisos, una vez por consulta');
const antes = await base('137');
const rAntes = await reglas(antes);
const verCoachAntes = await como(antes, COACH, 'select count(*)::int n from public.pesos');
const verAtletaAntes = await como(antes, ATLETA_USR, 'select count(*)::int n from public.pesos');
const tAntes = await ms(antes, COACH, 'select id, atleta_id, fecha, kg from public.pesos');
await antes.exec(SQL_138);
const rDespues = await reglas(antes);
check(rDespues.length === rAntes.length && rDespues.every((r, i) => r.policyname === rAntes[i].policyname && r.cmd === rAntes[i].cmd),
  `las mismas ${rAntes.length} reglas, con sus mismas acciones`);
const cambiadas = rDespues.filter((r, i) => r.qual !== rAntes[i].qual || r.with_check !== rAntes[i].with_check);
check(cambiadas.length > 300, `${cambiadas.length} reglas reescritas (las demás no preguntan quién eres)`);
const sin = rDespues.filter((r) => SIN_ENVOLVER.test(String(r.qual)) || SIN_ENVOLVER.test(String(r.with_check)));
check(sin.length === 0, `ninguna pregunta «quién eres» fila a fila${sin.length ? ` (quedan: ${sin.slice(0, 3).map((r) => `${r.tablename}.${r.policyname}`).join(', ')})` : ''}`);
const serie = rDespues.find((r) => r.tablename === 'series' && r.policyname === 'atleta_ver');
check(/\( SELECT mi_atleta_id\(\) AS mi_atleta_id\)/.test(serie?.qual || ''), `p. ej., las series de la atleta: ${serie?.qual}`);
// Lo que se reescribe es solo el «cuándo»: quitando el envoltorio, cada regla dice lo mismo que antes
const desenvolver = (t) => String(t).replace(/\( SELECT (auth\.uid|[a-z_]+)\(\) AS [a-z_]+\)/g, '$1()');
const distintas = rDespues.filter((r, i) => desenvolver(r.qual) !== desenvolver(rAntes[i].qual) || desenvolver(r.with_check) !== desenvolver(rAntes[i].with_check));
check(distintas.length === 0, `sin el «(select …)», cada regla es exactamente la de antes${distintas.length ? ` (distintas: ${distintas.slice(0, 2).map((r) => `${r.tablename}.${r.policyname}: ${desenvolver(r.qual)} | ${rAntes[rDespues.indexOf(r)].qual}`).join(' ;; ')})` : ''}`);
check((await como(antes, COACH, 'select count(*)::int n from public.pesos'))[0].n === verCoachAntes[0].n && verCoachAntes[0].n === 20000
  && (await como(antes, ATLETA_USR, 'select count(*)::int n from public.pesos'))[0].n === verAtletaAntes[0].n && verAtletaAntes[0].n === 100,
  'el coach sigue viendo los 20.000 pesos y la atleta, solo sus 100');
const tDespues = await ms(antes, COACH, 'select id, atleta_id, fecha, kg from public.pesos');
console.log(`    (el coach leyendo 20.000 pesos: ${Math.round(tAntes)} ms antes, ${Math.round(tDespues)} ms con la 138)`);
check(tDespues < tAntes, 'y la lectura grande del coach va más rápida');
const plan = (await como(antes, COACH, 'explain select * from public.pesos')).map((r) => r['QUERY PLAN']).join('\n');
check(/InitPlan/.test(plan), 'la base calcula la pregunta una vez (InitPlan) y la usa para todas las filas');

console.log('Los índices y el search_path');
const sinIndice = (await antes.query(`select count(*)::int n from pg_constraint c join pg_class t on t.oid = c.conrelid join pg_namespace s on s.oid = t.relnamespace
  where c.contype = 'f' and s.nspname = 'public' and not exists (select 1 from pg_index i where i.indrelid = c.conrelid
    and (string_to_array(i.indkey::text, ' ')::int2[])[1:array_length(c.conkey, 1)] = c.conkey)`)).rows[0].n;
check(sinIndice === 0, 'todas las claves que apuntan a otra tabla tienen su índice');
const sp = (await antes.query(`select p.proname, p.proconfig from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
  and p.proname in ('android_135', 'protocolos_117', 'carrera_136', 'borrado_112', 'protocolos_128', 'canon_codigo', 'version_consentimiento',
  'protocolos_115', 'nutricion_avisos_129', 'comunidad_113', 'comunidad_114', 'protocolos_116', 'stripe_137')`)).rows;
check(sp.length === 13 && sp.every((f) => (f.proconfig || []).some((x) => /^search_path=/.test(x))), 'las 13 funciones, con su search_path fijo');
check((await antes.query(`select public.canon_codigo('ab-12 c') c, public.version_consentimiento() v, public.rendimiento_138() r`)).rows[0].c === 'AB12C',
  'y siguen funcionando igual (canon_codigo, version_consentimiento); rendimiento_138 dice que la base la tiene');
const priv = (await antes.query(`select has_function_privilege('anon', 'public.rendimiento_138()', 'execute') a, has_function_privilege('authenticated', 'public.rendimiento_138()', 'execute') u,
  (select max(numero) from public.fbe_migraciones) n`)).rows[0];
check(!priv.a && priv.u && Number(priv.n) === 138, 'los permisos de siempre (sin sesión, nada) y la 138 apuntada');

console.log('Se puede repetir');
await antes.exec('delete from public.fbe_migraciones where numero > 138');
let e = null;
try { await antes.exec(SQL_138); } catch (x) { e = x; }
const rOtra = await reglas(antes);
check(!e && rOtra.every((r, i) => r.qual === rDespues[i].qual && r.with_check === rDespues[i].with_check), 'repetirla no cambia nada');
await antes.exec(`insert into public.fbe_migraciones (numero) values (139) on conflict do nothing`);
e = null;
try { await antes.exec(SQL_138); } catch (x) { e = x; }
check(!!e && /ya tiene la migración 139: repetir la 138/.test(e.message || ''), 'con una posterior ya puesta, no se deja repetir (su seguro)');
await antes.close?.();

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
