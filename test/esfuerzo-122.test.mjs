// Migración 122, contra el esquema real (PGlite, con RLS): las series de referencia, quién puede hacerlas y la petición
// del coach en un ejercicio.   node test/esfuerzo-122.test.mjs
import { readFileSync } from 'node:fs';
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });
const db = await crearPglite();
const b = crearBackendPglite(db);
const api = crearApi(b);
const q = (sql, p = []) => b.sql(sql, p);
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const superusuario = `reset role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claims', '', false);`;

console.log('La 122');
await db.exec(superusuario);
check(Number((await db.query('select count(*) n from fbe_migraciones where numero = 122')).rows[0].n) === 1, 'queda apuntada');
// (3/12/2026) con una migración posterior ya puesta (la 123), la 122 se niega a repetirse: es su seguro de siempre. Para
// probar que repetirla no rompe nada, se apartan un momento las posteriores (la 122 no define funciones que otra cambie)
const SQL_122 = readFileSync(new URL('../supabase/migraciones/122_serie_referencia.sql', import.meta.url), 'utf8');
const despues = (await db.query('select numero from fbe_migraciones where numero > 122 order by numero')).rows.map((x) => Number(x.numero));
if (despues.length) {
  const e = await falla(() => db.exec(SQL_122));
  check(!!e && /ya tiene la migración \d+: repetir la 122 desharía sus cambios/.test(e.message || ''), 'con una posterior ya puesta, no se deja repetir (su seguro)');
  await db.exec(superusuario);
  await db.exec('delete from fbe_migraciones where numero > 122');
}
await db.exec(SQL_122);
if (despues.length) await db.exec(`insert into fbe_migraciones (numero) values ${despues.map((n) => `(${n})`).join(', ')} on conflict do nothing`);
check(Number((await db.query(`select count(*) n from pg_policies where tablename in ('series_referencia', 'referencia_permisos')`)).rows[0].n) === 7, 'repetirla no rompe nada (sus siete permisos, una vez)');
check((await db.query(`select column_default d from information_schema.columns where table_name = 'sesion_ejercicios' and column_name = 'referencia'`)).rows[0]?.d === 'false', 'los ejercicios del plan, sin serie de referencia pedida mientras el coach no la pida');
await db.query(`insert into ejercicios (nombre, grupos_musculares, tipo) values ('Curl en máquina', '{biceps}', '{aislamiento}')`);
const ej = (await db.query(`select id from ejercicios where nombre = 'Curl en máquina'`)).rows[0].id;

const alta = async (nombre, email) => {
  await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
  const a = await api.crearAtleta({ nombre, email });
  const cod = await api.crearInvitacion(a.id);
  await b.auth.registrar(email, `clave-${email}`, nombre);
  await api.canjearCodigo(typeof cod === 'string' ? cod : cod?.codigo || cod);
  await api.darConsentimientos();
  return a;
};
await b.auth.registrar('coach@fbe.test', 'contraseña-coach', 'Coach');
await q(`update perfiles set rol = 'coach' where id = $1`, [b.auth.sesion().user.id]);
const lucas = await alta('Lucas Prueba', 'lucas@test');
const nora = await alta('Nora Prueba', 'nora@test');

console.log('\nEl atleta y sus series de referencia');
await b.auth.entrar('lucas@test', 'clave-lucas@test');
const fila = { atleta_id: lucas.id, ejercicio_id: ej, usuales: 12, hechas: 17, dicho: 2, real: 5 };
const [r1] = await b.insert('series_referencia', [fila]);
check(r1?.id && r1.origen === 'app' && r1.subir === null && Number(r1.dicho) === 2 && /^\d{4}-\d{2}-\d{2}$/.test(String(r1.fecha).slice(0, 10)), 'apunta la suya (con la fecha de hoy)');
check(!!(await falla(() => b.insert('series_referencia', [{ ...fila, atleta_id: nora.id }]))), 'no la de otra persona');
check(!!(await falla(() => b.insert('series_referencia', [{ ...fila, origen: 'coach' }]))), 'ni una como si fuera de su coach');
check(!!(await falla(() => b.insert('series_referencia', [{ ...fila, hechas: 0 }]))) && !!(await falla(() => b.insert('series_referencia', [{ ...fila, dicho: 11 }]))), 'ni con números que no valen');
const [r2] = await b.update('series_referencia', { subir: true }, { eq: { id: r1.id } });
check(r2?.subir === true, 'y contesta «Subir»');
check((await b.select('series_referencia', {})).length === 1, 've las suyas');
check(!!(await falla(() => b.insert('referencia_permisos', [{ atleta_id: lucas.id, permitido: true }]))), 'el permiso no se lo pone él');

console.log('\nOtra atleta');
await b.auth.entrar('nora@test', 'clave-nora@test');
check((await b.select('series_referencia', {})).length === 0, 'no ve las de Lucas');
check((await b.update('series_referencia', { subir: false }, { eq: { id: r1.id } })).length === 0, 'ni las cambia');

console.log('\nEl coach');
await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
check((await b.select('series_referencia', { eq: { atleta_id: lucas.id } })).length === 1, 've las de sus atletas');
const [ojo] = await b.insert('series_referencia', [{ atleta_id: lucas.id, ejercicio_id: ej, usuales: 10, hechas: 14, dicho: 2, real: 4, origen: 'coach' }]);
check(ojo?.origen === 'coach', 'y apunta lo que vio en un vídeo');
await b.upsert('referencia_permisos', [{ atleta_id: lucas.id, permitido: false }], 'atleta_id');
await b.auth.entrar('lucas@test', 'clave-lucas@test');
check((await b.select('referencia_permisos', {}))[0]?.permitido === false && (await b.select('series_referencia', {})).length === 2, 'le quita el permiso a mano, y Lucas lo ve (y lo que apuntó su coach)');
check((await b.update('series_referencia', { real: 0 }, { eq: { id: ojo.id } })).length === 0, 'lo de su coach no lo cambia el atleta');
await b.delete('series_referencia', { eq: { id: r1.id } });
check((await b.select('series_referencia', {})).length === 1, 'si quita su serie, se va la suya (la de su coach se queda)');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
