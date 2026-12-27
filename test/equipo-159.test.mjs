// Migración 159 contra el esquema real (PGlite, con RLS): qué es «sin novedad» para el coach (revision_ajustes.excepcion), quién se
// revisó en grupo (revisiones_semanales.en_grupo) y de qué es la fecha clave con sus intentos y sus marcas (plan_pruebas): solo el coach.
//   node test/equipo-159.test.mjs
import { readFileSync } from 'node:fs';
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { hoyISO, sumarDias, lunesDe } from '../web/src/logica/fechas.js';
import { hay159, leerNorma, guardarNorma, aprobarGrupo, deshacerGrupo } from '../web/src/datos/api-revision-grupo.js';
import { crearCamino, leerPrueba, guardarPrueba } from '../web/src/datos/api-prueba.js';
import { caminoHasta } from '../web/src/logica/preparar-fecha.js';
import { planDe, miPlan } from '../web/src/datos/api-plan.js';
import { NORMAS, cualNorma } from '../web/src/logica/revision-grupo.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });
const almacen = new Map();
globalThis.localStorage ||= { getItem: (k) => almacen.get(k) ?? null, setItem: (k, v) => almacen.set(k, String(v)), removeItem: (k) => almacen.delete(k) };
const db = await crearPglite();
const b = crearBackendPglite(db);
const api = crearApi(b);
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const su = async (sql, p = []) => { await db.exec('reset role;'); return (await db.query(sql, p)).rows; };
const uno = async (sql, p) => (await su(sql, p))[0];
const CLAVE = 'clave-de-prueba', hoy = hoyISO(), lunes = lunesDe(hoy);

console.log('La 159');
await b.auth.registrar('coach159@test.com', CLAVE, 'Pelayo');
await su("update perfiles set rol = 'coach' where id = (select id from auth.users where email = 'coach159@test.com')");
await b.auth.entrar('coach159@test.com', CLAVE);
check((await hay159(b)) === true, 'la base dice que ya la tiene');
const ana = await api.crearAtleta({ nombre: 'Ana Prueba' }), beto = await api.crearAtleta({ nombre: 'Beto Prueba' });

console.log('\nRevisión por excepción');
await guardarNorma(b, { ...NORMAS.estricta, siempre: [beto.id] });
let n = await leerNorma(b);
check(cualNorma(n) === 'estricta' && n.siempre.join() === beto.id, 'la norma se guarda en la base y vuelve igual');
await api.guardarRevisionAjustes({ frases: ['Buen trabajo'], orden: [], modo: 'nombre', vista: 'lista' });
n = await leerNorma(b);
check(cualNorma(n) === 'estricta' && (await api.revisionAjustes()).frases.join() === 'Buen trabajo', 'y no se pisa con sus frases y su orden, ni al revés');
check(!!(await falla(() => b.upsert('revision_ajustes', [{ excepcion: [1] }], 'usuario_id'))), 'algo que no es una norma no entra');
const r = await aprobarGrupo(api, b, [{ atleta_id: ana.id, nombre: 'Ana' }], { lunes, revisar: false });
let fila = await uno('select hecha, en_grupo from revisiones_semanales where atleta_id = $1 and lunes = $2', [ana.id, lunes]);
check(r.bien.length === 1 && fila.hecha && fila.en_grupo, 'dar por revisado en grupo deja apuntado que fue en grupo');
await deshacerGrupo(api, b, r.bien, lunes);
fila = await uno('select hecha, en_grupo from revisiones_semanales where atleta_id = $1 and lunes = $2', [ana.id, lunes]);
check(!fila.hecha && !fila.en_grupo, '«Deshacer» lo quita');
await api.marcarRevision(beto.id, lunes, { hecha: true });
fila = await uno('select hecha, en_grupo from revisiones_semanales where atleta_id = $1 and lunes = $2', [beto.id, lunes]);
check(fila.hecha && !fila.en_grupo, 'uno a uno, como siempre: no cuenta como grupo');

console.log('\nPreparar una fecha');
const fecha = sumarDias(hoy, 100), camino = caminoHasta('fuerza', { fecha, hoy });
await crearCamino(b, ana.id, { tipo: 'fuerza', fecha, que: 'el campeonato', camino });
const p = await planDe(b, ana.id);
check(p.fases.length === camino.fases.length && p.clave.fecha === fecha && (await leerPrueba(b, ana.id))?.tipo === 'fuerza', 'crea sus fases, la fecha clave y de qué es');
await guardarPrueba(b, ana.id, { tipo: 'fuerza', sexo: 'mujer', lev: { banca: { objetivo: 60, i: [55, 57.5, 60] } } });
check((await leerPrueba(b, ana.id)).lev.banca.i.join() === '55,57.5,60', 'los intentos se guardan');
check(!!(await falla(() => b.upsert('plan_pruebas', [{ atleta_id: ana.id, prueba: { tipo: 'ajedrez' } }], 'atleta_id'))) && !!(await falla(() => b.upsert('plan_pruebas', [{ atleta_id: ana.id, prueba: [] }], 'atleta_id'))), 'de un tipo que no hay, no');

console.log('\nEl atleta');
const pr = await uno(`select has_table_privilege('anon', 'public.plan_pruebas', 'select') a, (select relrowsecurity from pg_class where oid = 'public.plan_pruebas'::regclass) rls,
  has_function_privilege('anon', 'public.equipo_159()', 'execute') f, has_function_privilege('authenticated', 'public.equipo_159()', 'execute') g`);
check(!pr.a && pr.rls && !pr.f && pr.g, 'sin sesión, nada; con seguridad por filas');
await b.auth.registrar('ana159@test.com', CLAVE, 'Ana');
await su("update atletas set perfil_id = (select id from auth.users where email = 'ana159@test.com'), estado = 'activo' where id = $1", [ana.id]);
await b.auth.entrar('ana159@test.com', CLAVE);
const visto = await miPlan(b);
check(visto?.fases.length === camino.fases.length && visto.clave.que === 'el campeonato' && !JSON.stringify(visto).includes('57.5'), 've sus fases y la fecha');
check(!((await b.select('plan_pruebas', {}).catch(() => [])) || []).length && !((await b.select('revisiones_semanales', {}).catch(() => [])) || []).length && !((await b.select('revision_ajustes', {}).catch(() => [])) || []).length, 'los intentos, las revisiones y la norma, no');
check(!!(await falla(() => b.insert('plan_pruebas', [{ atleta_id: ana.id, prueba: { tipo: 'hyrox' } }]))), 'ni puede escribirlos');

console.log('\nOtra vez');
await db.exec('reset role;');
await db.exec('delete from public.fbe_migraciones where numero > 159;');   // (como dice la propia migración si ya hay otras después)
await db.exec(readFileSync(new URL('../supabase/migraciones/159_revision_excepcion_y_fecha.sql', import.meta.url), 'utf8'));
check((await uno('select prueba from plan_pruebas where atleta_id = $1', [ana.id])).prueba.tipo === 'fuerza' && (await uno('select excepcion from revision_ajustes limit 1')).excepcion.sesiones === 'todas', 'repetir la migración no rompe ni borra nada');
await su('delete from atletas where id = $1', [ana.id]);
check((await su('select 1 from plan_pruebas where atleta_id = $1', [ana.id])).length === 0, 'al borrar al atleta, se va con él');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
