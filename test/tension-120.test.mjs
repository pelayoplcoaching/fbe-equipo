// Migración 120, contra el esquema real (PGlite, con RLS): «Tengo la tensión alta» en las preguntas de salud. Lo que acepta la
// base en «otras» es lo mismo que pregunta la app (OTRAS) y que comprueba la base en memoria; con su consentimiento se guarda,
// el coach lo ve en sus avisos y la ficha de los ejercicios de aguantar el aire se lo recuerda. Sin la 120, la app no lo
// pregunta, lo que guarda no falla y la política es la de antes.
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { hoyISO } from '../web/src/logica/fechas.js';
import { OTRAS, otrasDe, tieneTensionAlta } from '../web/src/logica/cuestionario.js';
import { avisosFicha } from '../web/src/logica/cuestionario-ficha.js';
import { fichaParaLeer } from '../web/src/logica/guias.js';
import { VERSION_LEGAL, VERSION_LEGAL_SIN_120 } from '../web/src/legal.js';
import { NOVEDADES_PRIVACIDAD } from '../web/src/logica/privacidad-novedades.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });
const db = await crearPglite();
const b = crearBackendPglite(db);
const api = crearApi(b);
const q = (sql, p = []) => b.sql(sql, p);
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const superusuario = `reset role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claims', '', false);`;
const hoy = hoyISO();

console.log('La 120');
await db.exec(superusuario);
check(Number((await db.query('select count(*) n from fbe_migraciones where numero = 120')).rows[0].n) === 1, 'queda apuntada');
const casos = [null, [], ['tension_alta'], ['embarazo', 'tension_alta'], ['medicacion'], ['hipertension'], ['tension_alta', 'otra']];
const claves = OTRAS.map(([k]) => k);
let iguales = 0;
for (const c of casos) {
  const base = (await db.query('select public.cuestionario_otras_validas($1::text[]) v', [c])).rows[0].v;
  if (base === (c == null || c.every((o) => claves.includes(o)))) iguales++; else console.log('    distinto:', JSON.stringify(c));
}
check(iguales === casos.length, `«otras»: la base y la app dicen lo mismo en los ${casos.length} casos`);

console.log('\nUn atleta la marca');
await b.auth.registrar('coach@fbe.test', 'contraseña-coach', 'Coach');
await q(`update perfiles set rol = 'coach' where id = $1`, [b.auth.sesion().user.id]);
const lucas = await api.crearAtleta({ nombre: 'Lucas Prueba', email: 'lucas@test' });
const cod = await api.crearInvitacion(lucas.id);
await b.auth.registrar('lucas@test', 'clave-lucas@test', 'lucas');
await api.canjearCodigo(typeof cod === 'string' ? cod : cod?.codigo || cod);
await api.darConsentimientos();
check(await api.tension120() === true && otrasDe(true).some(([k]) => k === 'tension_alta') && !otrasDe(false).some(([k]) => k === 'tension_alta'), 'la app sabe que está la 120 y la pregunta (sin ella, no)');
await api.guardarCuestionario(lucas.id, { activo: true, enfermedad: false, sintomas: [], otras: ['tension_alta'] }, { completar: true });
let c = await api.cuestionario(lucas.id);
check(tieneTensionAlta(c) && c.otras.length === 1, 'se guarda con su consentimiento');
check(/violates|viola|cuestionarios_valido/i.test((await falla(() => b.update('cuestionarios', { otras: ['hipertension'] }, { eq: { atleta_id: lucas.id } })))?.message || ''), 'y lo que no vale, la base lo rechaza');
check((await api.borrarSaludCuestionario(lucas.id)).otras === null, '«Borrar mis respuestas de salud» la borra');
await api.guardarCuestionario(lucas.id, { activo: true, enfermedad: false, sintomas: [], otras: ['tension_alta'] }, { completar: true });

console.log('\nLo que ve el coach y lo que dice la ficha');
await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
c = await api.cuestionario(lucas.id);
check(avisosFicha(c, { hoy }).some((a) => /^Tensión alta: en los ejercicios grandes, que respire normal/.test(a.texto)),
  'el coach la ve en los avisos de su ficha inicial');
check(fichaParaLeer({ ficha: { respira: 'aguantar' } }).respira === 'aguantar' && !tieneTensionAlta({ otras: ['medicacion'] }) && !tieneTensionAlta(null), 'la ficha sabe si es de las de aguantar el aire; sin tensión alta, nada');

console.log('\nLa política');
check(VERSION_LEGAL === '2026-12.85' && VERSION_LEGAL_SIN_120 === '2026-12.51' && await api.versionLegal() === '2026-12.85' && NOVEDADES_PRIVACIDAD[33][3] === '2026-12.52' && NOVEDADES_PRIVACIDAD[33][2].length <= 260,
  'con la 120 (y la 128), la 2026-12.57 (y la novedad de la 120, corta)');

console.log('\nUna base sin la 120');
await db.exec(superusuario);
await db.exec(`update public.cuestionarios set otras = null; alter table public.cuestionarios drop constraint cuestionarios_valido;
  alter table public.cuestionarios add constraint cuestionarios_valido check (otras is null or otras <@ array['embarazo', 'posparto', 'cirugia', 'medicacion', 'limitacion_medica']::text[]);
  drop function public.cuestionario_otras_validas(text[]); delete from public.fbe_migraciones where numero = 120;`);
const sin = crearApi(b);
await b.auth.entrar('lucas@test', 'clave-lucas@test');
await sin.guardarCuestionario(lucas.id, { otras: [] });
check(await sin.tension120() === false && await sin.versionLegal() === '2026-12.51', 'la app ve que falta y la política es la 2026-12.51');
const g = await sin.guardarCuestionario(lucas.id, { activo: true, enfermedad: false, sintomas: [], otras: ['medicacion', 'tension_alta'], medicacion_detalle: 'Enalapril' });
check(g?.otras?.join() === 'medicacion' && g.medicacion_detalle === 'Enalapril', 'si llegara la respuesta, se guarda lo demás sin fallar');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
