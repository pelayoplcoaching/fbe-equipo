// (18/12/2026) La 139: la base trabaja menos por detrás. Sobre el esquema real (PGlite): la lista de chats del coach
// (conversaciones_resumen) da lo mismo que antes, a quien sea, sin recorrer todos los mensajes; la cola de notificaciones
// limpia las viejas una vez por hora (el minuto 7) y no en cada pasada; sin pg_cron no falla; repetirla no hace nada; y
// los permisos quedan como antes.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e?.stack || e); process.exit(1); });

const raiz = new URL('../', import.meta.url);
const leer = (f) => readFileSync(new URL(f, raiz), 'utf8');
const migs = readdirSync(new URL('supabase/migraciones/', raiz)).filter((f) => f.endsWith('.sql')).sort();
const SQL_139 = leer('supabase/migraciones/139_base_tranquila.sql');
const COACH = '00000000-0000-0000-0000-0000000000c1';
const ATLETA_USR = '00000000-0000-0000-0000-0000000000a1';
const ANA = '00000000-0000-0000-0000-00000000aa01';

const db = new PGlite();
await db.exec(leer('test/entorno-supabase.sql'));
await db.exec(leer('supabase/schema.sql'));
for (const m of migs.filter((m) => m.slice(0, 3) <= '138')) await db.exec(leer(`supabase/migraciones/${m}`));
// Un coach, Ana (con cuenta) y 199 atletas más; 60 de ellas con 40 mensajes: del atleta y del coach, leídos y sin leer,
// alguno borrado y alguno programado para más tarde
await db.exec(`insert into auth.users (id, email) values ('${COACH}', 'c@x.es'), ('${ATLETA_USR}', 'a@x.es') on conflict do nothing;
  update public.perfiles set rol = 'coach' where id = '${COACH}';
  alter table public.atletas disable trigger user; alter table public.comentarios disable trigger user;
  insert into public.atletas (id, nombre, perfil_id) values ('${ANA}', 'Ana', '${ATLETA_USR}');
  insert into public.atletas (id, nombre) select gen_random_uuid(), 'A' || g from generate_series(1, 199) g;
  insert into public.comentarios (atleta_id, autor, texto, creado_en, leido_en, eliminado_en, enviar_en)
    select a.id, case when g % 3 = 0 then 'coach' else 'atleta' end, 'Mensaje ' || g || repeat(' largo', g % 90),
      now() - (g || ' hours')::interval,
      case when g % 4 = 0 then null else now() - (g || ' minutes')::interval end,
      case when g % 17 = 0 then now() else null end,
      case when g % 13 = 0 then now() + interval '2 days' when g % 11 = 0 then now() - interval '1 day' else null end
    from (select id from public.atletas order by nombre limit 60) a, generate_series(1, 40) g;
  alter table public.atletas enable trigger user; alter table public.comentarios enable trigger user; analyze;`);

async function como(sub, q) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${sub}', false); select set_config('request.jwt.claims', '${sub ? JSON.stringify({ sub, aal: 'aal1' }) : ''}', false); set role ${sub ? 'authenticated' : 'service_role'};`);
  try { return (await db.query(q)).rows; } finally { await db.exec('reset role;'); }
}
const resumen = async (sub) => JSON.stringify((await como(sub, 'select * from public.conversaciones_resumen()')).sort((a, b) => (a.atleta_id < b.atleta_id ? -1 : 1)));
const ms = async (sub, q, veces = 4) => { await como(sub, q); const t = performance.now(); for (let i = 0; i < veces; i++) await como(sub, q); return (performance.now() - t) / veces; };

console.log('La lista de chats del coach, sin recorrer todos los mensajes');
const coachAntes = await resumen(COACH);
const anaAntes = await resumen(ATLETA_USR);
const tAntes = await ms(COACH, 'select * from public.conversaciones_resumen()');
const permisosAntes = (await db.query(`select p.oid::regprocedure::text f, has_function_privilege('authenticated', p.oid, 'execute') a, has_function_privilege('anon', p.oid, 'execute') n
  from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' order by 1`)).rows;
await db.exec(SQL_139);
const coachDespues = await resumen(COACH);
check(JSON.parse(coachAntes).length === 60 && coachDespues === coachAntes, `el coach ve lo mismo que antes (${JSON.parse(coachDespues).length} chats: último mensaje, sin leer y programados)`);
check((await resumen(ATLETA_USR)) === anaAntes, 'y una atleta, solo lo suyo, igual que antes');
const tDespues = await ms(COACH, 'select * from public.conversaciones_resumen()');
console.log(`    (con 2.400 mensajes, aquí: ${Math.round(tAntes)} ms antes y ${Math.round(tDespues)} ms después)`);
check(tDespues < tAntes * 1.5, 'y no tarda más que antes');
const idx = (await db.query(`select indexdef from pg_indexes where schemaname = 'public' and indexname = 'comentarios_sin_leer_idx'`)).rows[0]?.indexdef || '';
check(/\(atleta_id, autor\)/.test(idx) && /leido_en IS NULL/i.test(idx), 'con un índice de solo los mensajes sin leer (por atleta y de quién)');
const plan = (await db.query(`explain select count(*) from public.comentarios where atleta_id = '${ANA}' and autor = 'coach' and leido_en is null`)).rows.map((r) => r['QUERY PLAN']).join(' ');
check(/comentarios_sin_leer_idx/.test(plan), 'que usa también el número de no leídos del atleta');

console.log('La cola de notificaciones: las viejas, una vez por hora');
const fn = (await db.query(`select pg_get_functiondef('public.notificaciones_por_enviar(integer, boolean)'::regprocedure) d`)).rows[0].d;
check(/extract\(minute from now\(\)\)::integer = 7/.test(fn) && /interval '30 days'/.test(fn), 'la limpieza de las de hace más de 30 días va dentro de «el minuto 7»');
const [vieja] = (await db.query(`insert into public.notificaciones (usuario_id, tipo, titulo, clave, creado_en, enviar_desde, caduca_en, estado)
  values ('${ATLETA_USR}', 'aviso', 'Vieja', 'prueba-139-vieja', now() - interval '40 days', now() - interval '40 days', now() - interval '39 days', 'enviada') returning id`)).rows;
const minuto = new Date().getUTCMinutes();
await como('', 'select * from public.notificaciones_por_enviar(10)');
const queda = (await db.query(`select count(*)::int n from public.notificaciones where id = $1`, [vieja.id])).rows[0].n;
if (minuto !== 7 && new Date().getUTCMinutes() !== 7) check(queda === 1, 'una pasada fuera del minuto 7 no recorre la tabla para limpiar (la vieja sigue)');
else check(queda === 0, 'en el minuto 7, la limpieza de siempre');
const [pend] = (await db.query(`insert into public.notificaciones (usuario_id, tipo, titulo, clave, enviar_desde, caduca_en)
  values ('${ATLETA_USR}', 'aviso', 'Ya', 'prueba-139-ya', now() - interval '1 minute', now() + interval '1 hour') returning id`)).rows;
await db.exec(`insert into public.suscripciones_push (usuario_id, endpoint, p256dh, auth) values ('${ATLETA_USR}', 'https://fcm.googleapis.com/fcm/send/prueba-139', 'B${'A'.repeat(86)}', '${'A'.repeat(22)}') on conflict do nothing`);
const tomadas = await como('', 'select id from public.notificaciones_por_enviar(10)');
check(tomadas.some((t) => t.id === pend.id), 'y la cola se sigue tomando igual que antes');

console.log('Repetirla, sin pg_cron y los permisos');
await db.exec(SQL_139);
check((await resumen(COACH)) === coachAntes, 'repetirla no cambia nada (y sin pg_cron no falla: aquí no lo hay)');
const permisosDespues = (await db.query(`select p.oid::regprocedure::text f, has_function_privilege('authenticated', p.oid, 'execute') a, has_function_privilege('anon', p.oid, 'execute') n
  from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' order by 1`)).rows;
check(JSON.stringify(permisosDespues) === JSON.stringify(permisosAntes), `los permisos de las ${permisosAntes.length} funciones, como antes`);
check(!permisosDespues.find((p) => p.f.startsWith('notificaciones_por_enviar(')).a && permisosDespues.find((p) => p.f === 'conversaciones_resumen()').a,
  'la cola, solo el servidor; la lista de chats, quien tenga sesión (con sus permisos)');
check((await db.query('select max(numero)::int n from public.fbe_migraciones')).rows[0].n === 139, 'la base apunta que tiene la 139');
check(/cron\.schedule\('fbe-limpiar-cron', '17 4 \* \* \*'/.test(SQL_139) && /delete from cron\.job_run_details where end_time < now\(\) - interval '7 days'/.test(SQL_139),
  'con pg_cron, el registro del programador se queda en la última semana (cada noche a las 4:17)');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
