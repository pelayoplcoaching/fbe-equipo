// Migración 126, contra el esquema real (PGlite, con RLS): el plan del año de FBE Equipo (capítulo de periodización, puntos
// 8, 9 y 16, decisión E): las fases y sus notas solo para el coach; el atleta ve sus fases sin notas y su fecha clave.
//   node test/plan-126.test.mjs
import { readFileSync } from 'node:fs';
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { hay126, planDe, miPlan, guardarFase, quitarFase, ponerClave, aplicarPlan, colgarBloque } from '../web/src/datos/api-plan.js';
import { planDe as planPorId } from '../web/src/logica/plan-anual.js';
import { MIGRACION_ULTIMA, migracionesQueFaltan } from '../web/src/datos/migracion.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });
const db = await crearPglite();
const b = crearBackendPglite(db);
const api = crearApi(b);
const q = (sql, p = []) => b.sql(sql, p);
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const superusuario = `reset role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claims', '', false);`;

console.log('La 126');
await db.exec(superusuario);
check(Number((await db.query('select count(*) n from fbe_migraciones where numero = 126')).rows[0].n) === 1, 'queda apuntada');
// (con las de después de la 126 ya puestas, como dice su aviso: se quitan de la lista, la 126 y después las siguientes, en orden)
await db.exec('delete from public.fbe_migraciones where numero > 126;');
await db.exec(readFileSync(new URL('../supabase/migraciones/126_plan_anual.sql', import.meta.url), 'utf8'));
{
  const { readdirSync } = await import('node:fs');
  for (const n of readdirSync(new URL('../supabase/migraciones/', import.meta.url)).filter((x) => /^\d{3}_.*\.sql$/.test(x) && Number(x.slice(0, 3)) > 126).sort()) {
    await db.exec(readFileSync(new URL(`../supabase/migraciones/${n}`, import.meta.url), 'utf8'));
  }
}
check(Number((await db.query(`select count(*) n from information_schema.tables where table_name in ('plan_fases', 'plan_fecha_clave')`)).rows[0].n) === 2
  && Number((await db.query(`select count(*) n from information_schema.columns where table_name = 'bloques' and column_name = 'fase_id'`)).rows[0].n) === 1, 'repetirla no rompe nada (sus dos tablas y la columna del bloque)');
check(MIGRACION_ULTIMA >= 126 && migracionesQueFaltan(125).faltan[0] === '126', 'la app la pide');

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

console.log('\nEl coach pone el plan');
await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
check(await hay126(b), 'la app ve la 126');
const creadas = await aplicarPlan(b, lucas.id, planPorId('fisico'), { clave: { fecha: '2027-06-13', que: 'el campeonato' } });
check(creadas.length === 4 && creadas[2].hasta === '2027-06-13' && creadas[3].desde === '2027-06-14', '«Físico, con una fecha»: cuatro fases, la tercera acaba en la fecha clave');
let p1 = await planDe(b, lucas.id);
check(p1.fases.length === 4 && p1.clave?.que === 'el campeonato' && p1.fases.every((f) => f.nota), 'su plan, con sus notas y su fecha clave');
const otra = await guardarFase(b, lucas.id, { tipo: 'otra', nombre: 'Vacaciones', desde: '2027-08-02', hasta: '2027-08-15', nota: null });
check(!!otra?.id, 'añade una fase a mano');
check(!!(await falla(() => guardarFase(b, lucas.id, { tipo: 'nada', nombre: 'X', desde: '2027-01-04', hasta: '2027-01-10' })))
  && !!(await falla(() => guardarFase(b, lucas.id, { tipo: 'fuerza', nombre: 'X', desde: '2027-01-10', hasta: '2027-01-04' })))
  && !!(await falla(() => guardarFase(b, lucas.id, { tipo: 'fuerza', nombre: 'X', desde: '2027-01-04', hasta: '2028-03-04' }))), 'la base no admite tipos raros, fechas al revés ni fases de más de un año');
await db.exec(superusuario);
const bl = (await db.query(`insert into bloques (atleta_id, nombre, fecha_inicio, estado) values ($1, 'Bloque', '2027-01-04', 'activo') returning id`, [lucas.id])).rows[0].id;
await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
await colgarBloque(b, bl, creadas[0].id);
check((await q(`select fase_id from bloques where id = $1`, [bl]))[0].fase_id === creadas[0].id, 'cuelga un bloque de su fase');

console.log('\nLo que ve el atleta');
await b.auth.entrar('lucas@test', 'clave-lucas@test');
check((await b.select('plan_fases', {})).length === 0, 'no lee la tabla de fases (ahí van las notas del coach)');
const mio = await miPlan(b);
check(mio?.fases.length === 5 && mio.fases.every((f) => !('nota' in f)) && mio.clave?.fecha === '2027-06-13', 'con plan_anual_mio(): sus cinco fases sin notas y su fecha clave');
check((await b.select('plan_fecha_clave', {})).length === 1, 'su fecha clave, también en su tabla');
check(!!(await falla(() => b.insert('plan_fases', [{ atleta_id: lucas.id, tipo: 'fuerza', nombre: 'Mía', desde: '2027-01-04', hasta: '2027-01-31' }]))), 'no puede escribir fases');
await ponerClave(b, lucas.id, { fecha: '2027-01-01', que: 'otra' }).catch(() => null);
await b.auth.entrar('nora@test', 'clave-nora@test');
check((await miPlan(b)) === null && (await b.select('plan_fecha_clave', {})).length === 0, 'otra atleta no ve nada de su plan');

console.log('\nBorrar');
await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
check((await planDe(b, lucas.id)).clave?.que === 'el campeonato', 'el atleta no ha podido cambiar su fecha clave');
await quitarFase(b, creadas[0].id);
check((await q(`select fase_id from bloques where id = $1`, [bl]))[0].fase_id === null, 'al quitar la fase, el bloque se queda sin ella');
await ponerClave(b, lucas.id, null);
p1 = await planDe(b, lucas.id);
check(p1.clave === null && p1.fases.length === 4, 'y quitar la fecha clave');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
