// (18/12/2026) La 140: «Tu lunes de FBE Esencial». Sobre el esquema real (PGlite): el lunes a las 9 (hora de Madrid), un aviso
// solo para el coach con cuántos de los que van por su cuenta entrenaron la semana pasada (de los activos), las altas, las
// bajas con su motivo y cuántos llevan 10 días o más sin entrenar; el día 1, lo más buscado sin respuesta el mes pasado.
// Solo a las 9 (en invierno y en verano), una vez, nunca a un atleta, y el coach lo puede apagar. Repetirla no hace nada.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e?.stack || e); process.exit(1); });

const raiz = new URL('../', import.meta.url);
const leer = (f) => readFileSync(new URL(f, raiz), 'utf8');
const migs = readdirSync(new URL('supabase/migraciones/', raiz)).filter((f) => f.endsWith('.sql')).sort();
const SQL_140 = leer('supabase/migraciones/140_esencial_lunes.sql');
const COACH = '00000000-0000-0000-0000-0000000000c1';
const COACH2 = '00000000-0000-0000-0000-0000000000c2';
const ATLETA_USR = '00000000-0000-0000-0000-0000000000a1';

const db = new PGlite();
await db.exec(leer('test/entorno-supabase.sql'));
await db.exec(leer('supabase/schema.sql'));
for (const m of migs.filter((m) => m.slice(0, 3) <= '139')) await db.exec(leer(`supabase/migraciones/${m}`));
const permisosAntes = (await db.query(`select p.oid::regprocedure::text f, has_function_privilege('authenticated', p.oid, 'execute') a, has_function_privilege('anon', p.oid, 'execute') n
  from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' order by 1`)).rows;
await db.exec(SQL_140);

// Dos coaches (el segundo ha apagado este aviso) y una atleta con cuenta, los tres con el móvil apuntado
const push = (u, n) => `insert into public.suscripciones_push (usuario_id, endpoint, p256dh, auth) values ('${u}', 'https://fcm.googleapis.com/fcm/send/prueba-140-${n}', 'B${'A'.repeat(86)}', '${'A'.repeat(22)}') on conflict do nothing;`;
await db.exec(`insert into auth.users (id, email) values ('${COACH}', 'c@x.es'), ('${COACH2}', 'c2@x.es'), ('${ATLETA_USR}', 'a@x.es') on conflict do nothing;
  update public.perfiles set rol = 'coach' where id in ('${COACH}', '${COACH2}');
  ${push(COACH, 1)} ${push(COACH2, 2)} ${push(ATLETA_USR, 3)}
  insert into public.preferencias_notificaciones (usuario_id, desactivados) values ('${COACH2}', array['sesion_hecha', 'esencial_lunes']);`);
// Los que van por su cuenta (y una de seguimiento, que no cuenta). Hoy: lunes 21/12/2026; la semana pasada, del 14 al 20
const atleta = (nombre, modalidad, estado, creado, perfil = null) => `insert into public.atletas (nombre, modalidad, estado, creado_en, perfil_id)
  values ('${nombre}', '${modalidad}', '${estado}', '${creado} 12:00+01', ${perfil ? `'${perfil}'` : 'null'}) returning id`;
await db.exec('alter table public.atletas disable trigger user;');
const ids = {};
for (const [n, m, e, c, p] of [
  ['Entrena', 'por_su_cuenta', 'activo', '2026-11-01', ATLETA_USR], // entrenó el 16: cuenta
  ['Parado', 'por_su_cuenta', 'activo', '2026-11-01'], // la última, el 5: lleva más de 10 días
  ['Nueva', 'por_su_cuenta', 'activo', '2026-12-15'], // alta de la semana; aún no lleva 10 días
  ['Sabado', 'por_su_cuenta', 'activo', '2026-11-01'], // entrenó el 12: ni esta semana ni parada
  ['Invitada', 'por_su_cuenta', 'invitado', '2026-11-20'], // sin activar: no cuenta como activa
  ['Baja1', 'por_su_cuenta', 'baja', '2026-10-01'],
  ['Baja2', 'por_su_cuenta', 'baja', '2026-10-01'],
  ['Baja3', 'por_su_cuenta', 'baja', '2026-10-01'],
  ['Seguimiento', 'seguimiento', 'activo', '2026-12-16'], // no es de FBE Esencial
]) ids[n] = (await db.query(atleta(n, m, e, c, p))).rows[0].id;
await db.exec('alter table public.atletas enable trigger user;');
const sesion = async (a, fecha, completada = true) => {
  const b = (await db.query(`insert into public.bloques (atleta_id, nombre) values ($1, 'B') returning id`, [a])).rows[0].id;
  const w = (await db.query(`insert into public.semanas (bloque_id, numero) values ($1, 1) returning id`, [b])).rows[0].id;
  await db.query(`insert into public.sesiones (semana_id, orden, nombre, fecha_realizada, completada) values ($1, 1, 'S', $2, $3)`, [w, fecha, completada]);
};
await sesion(ids.Entrena, '2026-12-16');
await sesion(ids.Parado, '2026-12-05');
await sesion(ids.Parado, '2026-12-17', false); // empezada y sin terminar: no cuenta
await sesion(ids.Sabado, '2026-12-12');
await sesion(ids.Seguimiento, '2026-12-16');
await db.query(`insert into public.esencial_bajas (atleta_id, motivo, creada_en) values
  ($1, 'precio', '2026-12-17 10:00+01'), ($2, 'precio', '2026-12-19 10:00+01'), ($3, 'app', '2026-12-20 23:30+01'),
  ($1, 'tiempo', '2026-12-10 10:00+01')`, [ids.Baja1, ids.Baja2, ids.Baja3]);

const lunes = async (cuando) => (await db.query('select fbe_privado.esencial_lunes($1::timestamptz) n', [cuando])).rows[0].n;
const avisos = async (u) => (await db.query(`select titulo, cuerpo, url, clave, tipo from public.notificaciones where usuario_id = $1 and tipo = 'esencial_lunes' order by clave`, [u])).rows;

console.log('El lunes a las 9: la semana pasada, solo al coach');
check((await lunes('2026-12-21 07:02+00')) === 0 && (await avisos(COACH)).length === 0, 'a las 8 de Madrid, nada');
check((await lunes('2026-12-21 08:02+00')) === 1, 'a las 9 de Madrid, un aviso');
const [a] = await avisos(COACH);
const esperado = 'La semana pasada entrenaron 1 de 4. Altas: 1. Bajas: 3 (precio 2, la app). Para mirar: 1 lleva 10 días o más sin entrenar.';
check(a?.titulo === 'Tu lunes de FBE Esencial' && a.cuerpo === esperado, `«${a?.titulo}»: «${a?.cuerpo}»`);
check(a?.url === '#atletas' && a.clave === 'esencial-lunes:2026-12-21', 'al tocarlo, Atletas (el panel); una clave por lunes');
check(a.cuerpo.length <= 160, `cabe en el aviso (${a.cuerpo.length} de 160 letras)`);
check((await avisos(COACH2)).length === 0, 'al coach que lo ha apagado, nada');
check((await db.query(`select count(*)::int n from public.notificaciones where usuario_id = $1`, [ATLETA_USR])).rows[0].n === 0, 'y a ningún atleta');
check((await lunes('2026-12-21 08:30+00')) === 0 && (await avisos(COACH)).length === 1, 'una sola vez aunque se llame otra vez');
check((await lunes('2026-12-22 08:02+00')) === 0, 'un martes a las 9, nada');

console.log('En verano, a las 7:02 del servidor (las 9 en Madrid)');
await db.exec(`delete from public.notificaciones where tipo = 'esencial_lunes'`);
check((await lunes('2027-06-07 08:02+00')) === 0 && (await lunes('2027-06-07 07:02+00')) === 1, 'a las 8:02 del servidor (las 10) nada; a las 7:02, el aviso');
const [v] = await avisos(COACH);
check(/^La semana pasada entrenaron 0 de 4\. Altas: 0\. Bajas: 0\. Para mirar: 4 llevan 10 días o más sin entrenar\.$/.test(v?.cuerpo || ''), `meses después: «${v?.cuerpo}»`);

console.log('El día 1: lo más buscado sin respuesta el mes pasado');
await db.exec(`delete from public.notificaciones where tipo = 'esencial_lunes';
  insert into public.esencial_consultas (clave, semana, n) values
    ('sin-dolor-de-rodilla', '2026-12-07', 3), ('sin-dolor-de-rodilla', '2026-12-14', 2), ('sin-creatina', '2026-12-21', 4),
    ('sin-ayuno', '2026-12-28', 1), ('sin-xx', '2026-12-14', 1), ('claro-rpe', '2026-12-14', 9), ('sin-noviembre', '2026-11-30', 8),
    ('fallo', '2026-12-14', 7)`);
check((await lunes('2027-01-01 08:02+00')) === 1, 'el 1 de enero a las 9, un aviso (sin el de los lunes: es viernes)');
const [m] = await avisos(COACH);
check(m?.titulo === 'Lo que buscan en FBE Esencial' && m.cuerpo === 'Lo más buscado sin respuesta en diciembre: «dolor de rodilla» (5), «creatina» (4), «ayuno» (1).',
  `«${m?.titulo}»: «${m?.cuerpo}»`);
check(m?.clave === 'esencial-mes:2026-12' && m.url === '#atletas', 'una clave por mes; al tocarlo, Atletas');
check((await lunes('2027-01-01 08:20+00')) === 0, 'una sola vez');
check((await lunes('2027-02-01 08:02+00')) === 1 && (await avisos(COACH)).length === 2, 'el 1 de febrero (lunes) sin búsquedas de enero: solo el de los lunes');

console.log('El aviso nuevo, la tarea, los permisos y repetirla');
check(await db.query(`insert into public.preferencias_notificaciones (usuario_id, desactivados) values ('${ATLETA_USR}', array['esencial_lunes']) on conflict (usuario_id) do update set desactivados = excluded.desactivados`).then(() => true, () => false),
  'se puede apagar en las preferencias');
check(await db.query(`insert into public.notificaciones (usuario_id, tipo, titulo, clave) values ('${COACH}', 'inventado', 'X', 'prueba-140')`).then(() => false, () => true),
  'y los tipos que no existen siguen sin entrar');
check(/cron\.schedule\('fbe-esencial-lunes', '2 7,8 \* \* \*', 'select fbe_privado\.esencial_lunes\(\)'\)/.test(SQL_140), 'con pg_cron, a las 7:02 y a las 8:02 del servidor');
const priv = (await db.query(`select has_function_privilege('authenticated', 'fbe_privado.esencial_lunes(timestamptz)', 'execute') a, has_function_privilege('anon', 'fbe_privado.esencial_lunes(timestamptz)', 'execute') n`)).rows[0];
check(!priv.a && !priv.n, 'nadie con o sin sesión puede llamarla (solo el programador)');
await db.exec(SQL_140);
const permisosDespues = (await db.query(`select p.oid::regprocedure::text f, has_function_privilege('authenticated', p.oid, 'execute') a, has_function_privilege('anon', p.oid, 'execute') n
  from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' order by 1`)).rows;
check(JSON.stringify(permisosDespues) === JSON.stringify(permisosAntes), `repetirla no falla (sin pg_cron) y los permisos de las ${permisosAntes.length} funciones, como antes`);
check((await db.query('select max(numero)::int n from public.fbe_migraciones')).rows[0].n === 140, 'la base apunta que tiene la 140');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
