// Migración 123, contra el esquema real (PGlite, con RLS): lo que el árbol de FBE Esencial recuerda de cada atleta y el
// esfuerzo de partida según el ejercicio.   node test/arbol-123.test.mjs
import { readFileSync } from 'node:fs';
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { estadosArbol, guardarArbol, guardarVarios, claveAtasco, hay123 } from '../web/src/datos/api-arbol.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });
const db = await crearPglite();
const b = crearBackendPglite(db);
const api = crearApi(b);
const q = (sql, p = []) => b.sql(sql, p);
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const superusuario = `reset role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claims', '', false);`;

console.log('La 123');
await db.exec(superusuario);
check(Number((await db.query('select count(*) n from fbe_migraciones where numero = 123')).rows[0].n) === 1, 'queda apuntada');
// (con las de después de la 123 ya puestas, como dice su aviso: se quitan de la lista, la 123 y después las siguientes, en orden)
await db.exec('delete from public.fbe_migraciones where numero > 123;');
await db.exec(readFileSync(new URL('../supabase/migraciones/123_esencial_arbol.sql', import.meta.url), 'utf8'));
{
  const { readdirSync } = await import('node:fs');
  for (const n of readdirSync(new URL('../supabase/migraciones/', import.meta.url)).filter((f) => /^\d{3}_.*\.sql$/.test(f) && Number(f.slice(0, 3)) > 123).sort()) {
    await db.exec(readFileSync(new URL(`../supabase/migraciones/${n}`, import.meta.url), 'utf8'));
  }
}
check(Number((await db.query(`select count(*) n from pg_policies where tablename = 'esencial_arbol'`)).rows[0].n) === 5, 'repetirla no rompe nada (sus cinco permisos, una vez)');
const sobran = async (t) => Number((await db.query(`select fbe_privado.esencial_sobran_partida($1::text[]) v`, [t])).rows[0].v);
check(await sobran(['basico', 'multiarticular']) === 2.5 && await sobran(['multiarticular']) === 2 && await sobran(['aislamiento']) === 1.5 && await sobran(['multiarticular', 'aislamiento']) === 2 && await sobran(null) === 2 && await sobran([]) === 2,
  'el esfuerzo de partida: los grandes, 2-3; máquinas, poleas y demás multiarticulares, 2; los pequeños, 1-2');
check(/esencial_sobran_partida\(e\.tipo\)/.test((await db.query(`select pg_get_functiondef('fbe_privado.esencial_asignar(uuid, date)'::regprocedure) d`)).rows[0].d)
  && /esencial_sobran_partida\(\(select e\.tipo/.test((await db.query(`select pg_get_functiondef('public.esencial_semana_siguiente(jsonb, uuid)'::regprocedure) d`)).rows[0].d),
  'lo usan asignar una rutina y la semana siguiente al pasar a otra');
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

console.log('\nEl atleta y lo suyo');
await b.auth.entrar('lucas@test', 'clave-lucas@test');
check(await hay123(b) && Object.keys(await estadosArbol(b, lucas.id)).length === 0, 'empieza vacío');
const estado = { peldano: 1, desde: '2026-12-07', series_antes: null, marca: { kg: 40, reps: 30 } };
check(await guardarArbol(b, lucas.id, claveAtasco(ej), estado), 'guarda el peldaño de un ejercicio');
let mios = await estadosArbol(b, lucas.id, 'atasco');
check(mios[claveAtasco(ej)]?.peldano === 1 && mios[claveAtasco(ej)].marca.reps === 30, 'y lo lee');
const antes = (await q(`select actualizado_en t from esencial_arbol where atleta_id = $1`, [lucas.id]))[0].t;
await guardarArbol(b, lucas.id, claveAtasco(ej), { ...estado, peldano: 2, series_antes: 3 });
mios = await estadosArbol(b, lucas.id);
const fila = (await q(`select actualizado_en t from esencial_arbol where atleta_id = $1`, [lucas.id]));
check(mios[claveAtasco(ej)].peldano === 2 && Object.keys(mios).length === 1 && fila.length === 1 && String(fila[0].t) >= String(antes), 'al cambiarlo sigue siendo una fila (y la hora la pone la base)');
check(await guardarVarios(b, lucas.id, { 'volumen:pectoral': { menos: 1 }, 'reparto:dias': { dias: 4 } }) === 2 && Object.keys(await estadosArbol(b, lucas.id)).length === 3 && Object.keys(await estadosArbol(b, lucas.id, 'volumen')).length === 1,
  'las de volumen y reparto, con su prefijo');
check(!!(await falla(() => b.insert('esencial_arbol', [{ atleta_id: nora.id, clave: 'atasco:x', valor: {} }]))), 'no guarda nada a nombre de otra persona');
check(!!(await falla(() => b.insert('esencial_arbol', [{ atleta_id: lucas.id, clave: 'Atasco raro', valor: {} }]))) && !(await guardarArbol(b, lucas.id, 'sin prefijo', {}))
  && !!(await falla(() => b.insert('esencial_arbol', [{ atleta_id: lucas.id, clave: 'atasco:lista', valor: [1, 2] }])))
  && !!(await falla(() => b.insert('esencial_arbol', [{ atleta_id: lucas.id, clave: 'atasco:grande', valor: { t: 'x'.repeat(6000) } }]))), 'ni claves que no valen, ni un valor que no sea un objeto, ni uno enorme');

console.log('\nOtra atleta');
await b.auth.entrar('nora@test', 'clave-nora@test');
check(Object.keys(await estadosArbol(b, lucas.id)).length === 0 && (await b.select('esencial_arbol', {})).length === 0, 'no ve lo de Lucas');
check((await b.update('esencial_arbol', { valor: {} }, { eq: { atleta_id: lucas.id } })).length === 0, 'ni lo cambia');
await b.delete('esencial_arbol', { eq: { atleta_id: lucas.id } });

console.log('\nEl coach');
await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
check(Object.keys(await estadosArbol(b, lucas.id)).length === 3, 've lo de sus atletas (y nadie más lo ha borrado)');

console.log('\nAl acabarse el atasco');
await b.auth.entrar('lucas@test', 'clave-lucas@test');
check(await guardarArbol(b, lucas.id, claveAtasco(ej), null) && !(claveAtasco(ej) in (await estadosArbol(b, lucas.id))) && Object.keys(await estadosArbol(b, lucas.id)).length === 2, 'se quita su fila');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
