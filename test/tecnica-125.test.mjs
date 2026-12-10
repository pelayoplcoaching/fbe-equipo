// Migración 125, contra el esquema real (PGlite, con RLS): la técnica de la serie y lo que se hizo de más (capítulo de
// técnicas avanzadas, decisión D).   node test/tecnica-125.test.mjs
import { readFileSync } from 'node:fs';
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { hay125, ponerDeMas, tecnicaDeLaSemana } from '../web/src/datos/api-tecnica.js';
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

console.log('La 125');
await db.exec(superusuario);
check(Number((await db.query('select count(*) n from fbe_migraciones where numero = 125')).rows[0].n) === 1, 'queda apuntada');
// (con las de después de la 125 ya puestas, como dice su aviso: se quitan de la lista, la 125 y después las siguientes, en orden)
await db.exec('delete from public.fbe_migraciones where numero > 125;');
await db.exec(readFileSync(new URL('../supabase/migraciones/125_tecnica_series.sql', import.meta.url), 'utf8'));
{
  const { readdirSync } = await import('node:fs');
  for (const n of readdirSync(new URL('../supabase/migraciones/', import.meta.url)).filter((x) => /^\d{3}_.*\.sql$/.test(x) && Number(x.slice(0, 3)) > 125).sort()) {
    await db.exec(readFileSync(new URL(`../supabase/migraciones/${n}`, import.meta.url), 'utf8'));
  }
}
check(Number((await db.query(`select count(*) n from information_schema.columns where table_name = 'series' and column_name in ('tecnica', 'reps_extra')`)).rows[0].n) === 2, 'repetirla no rompe nada (sus dos columnas)');
check(MIGRACION_ULTIMA >= 125 && migracionesQueFaltan(123).faltan[0] === '125', 'la app la pide, y a quien va por la 123 le falta desde la 125 (no hay 124)');

await db.query(`insert into ejercicios (nombre, grupos_musculares, tipo) values ('Curl femoral', '{isquiotibiales}', '{aislamiento}')`);
const ej = (await db.query(`select id from ejercicios where nombre = 'Curl femoral'`)).rows[0].id;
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

// Una semana publicada con un ejercicio que lleva técnica (la crea el coach)
await db.exec(superusuario);
const lunes = '2026-11-30';
const bl = (await db.query(`insert into bloques (atleta_id, nombre, fecha_inicio, estado) values ($1, 'Bloque', $2, 'activo') returning id`, [lucas.id, lunes])).rows[0].id;
const w = (await db.query(`insert into semanas (bloque_id, numero, fecha_inicio, programacion) values ($1, 1, $2, 'programada') returning id`, [bl, lunes])).rows[0].id;
const s = (await db.query(`insert into sesiones (semana_id, nombre, orden) values ($1, 'Pierna', 1) returning id`, [w])).rows[0].id;
const p = (await db.query(`insert into sesion_ejercicios (sesion_id, ejercicio_id, orden, series, reps_min, reps_max, notas_coach) values ($1, $2, 1, 2, 10, 12, 'Técnica (última serie): parciales en estiramiento.') returning id`, [s, ej])).rows[0].id;

console.log('\nEl atleta apunta lo de más');
await b.auth.entrar('lucas@test', 'clave-lucas@test');
check(await hay125(b), 'la app ve la 125');
await api.guardarSerie({ sesion_ejercicio_id: p, numero: 1, kg: 40, reps: 12, registrada_en: `${lunes}T18:00:00Z` }, lucas.id);
await api.guardarSerie({ sesion_ejercicio_id: p, numero: 2, kg: 40, reps: 10, rpe: 10, registrada_en: `${lunes}T18:03:00Z` }, lucas.id);
check(await ponerDeMas(b, { sesion_ejercicio_id: p, numero: 2, tecnica: 'parciales', reps_extra: 5 }), 'apunta «+5 parciales» en su última serie');
let fila = (await q(`select reps, tecnica, reps_extra from series where sesion_ejercicio_id = $1 and numero = 2`, [p]))[0];
check(fila.tecnica === 'parciales' && fila.reps_extra === 5 && fila.reps === 10, 'queda en la serie, sin sumarse a sus repeticiones');
await api.guardarSerie({ sesion_ejercicio_id: p, numero: 2, kg: 40, reps: 11, rpe: 10, registrada_en: `${lunes}T18:03:00Z` }, lucas.id);
fila = (await q(`select reps, tecnica, reps_extra from series where sesion_ejercicio_id = $1 and numero = 2`, [p]))[0];
check(fila.reps === 11 && fila.tecnica === 'parciales' && fila.reps_extra === 5, 'corregir la serie después no lo borra');
check(await ponerDeMas(b, { sesion_ejercicio_id: p, numero: 2, tecnica: 'parciales', reps_extra: 99 }) && (await q(`select reps_extra from series where sesion_ejercicio_id = $1 and numero = 2`, [p]))[0].reps_extra === 40, 'más de 40, se queda en 40');
check(await ponerDeMas(b, { sesion_ejercicio_id: p, numero: 2, tecnica: 'estiramiento-carga', reps_extra: 3 }) && (await q(`select tecnica, reps_extra from series where sesion_ejercicio_id = $1 and numero = 2`, [p]))[0].reps_extra === null, 'el estiramiento con carga no lleva «cuántas de más»');
await ponerDeMas(b, { sesion_ejercicio_id: p, numero: 2, tecnica: 'parciales', reps_extra: 5 });
check(!!(await falla(() => b.update('series', { tecnica: 'forzadas' }, { eq: { sesion_ejercicio_id: p, numero: 2 } }))), 'la base no admite otras técnicas');
check(!!(await falla(() => b.update('series', { tecnica: null, reps_extra: 4 }, { eq: { sesion_ejercicio_id: p, numero: 1 } }))), 'ni repeticiones de más sin técnica');

console.log('\nNadie más');
await b.auth.entrar('nora@test', 'clave-nora@test');
await ponerDeMas(b, { sesion_ejercicio_id: p, numero: 1, tecnica: 'myo-reps', reps_extra: 8 }).catch(() => false);
await db.exec(superusuario);
check((await db.query(`select tecnica from series where sesion_ejercicio_id = $1 and numero = 1`, [p])).rows[0].tecnica === null, 'otra atleta no puede apuntar nada en sus series');

console.log('\nSu coach lo ve en Revisar');
await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
const r = await tecnicaDeLaSemana(b, lucas.id, lunes, 'Lucas Prueba');
check(r.lineas.length === 1 && r.lineas[0] === 'Curl femoral: +5 parciales.', `lo que hizo de más (${r.lineas.join(' / ')})`);
check(Array.isArray(r.senales) && r.senales.length === 0, 'sin sesión siguiente, sin señal');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
