// (151) La comunidad, tanda B2 (novena parte): «Entrenamos a la vez». La base, en un Postgres local (PGlite), con quién
// puede qué; y lo puro, la demo y la política.
// Uso: node test/comunidad-151.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';
import { readFileSync } from 'node:fs';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { comunidad1219 } from '../web/src/datos/api-comunidad1219.js';
import * as L from '../web/src/logica/comunidad-151.js';
import * as legal from '../web/src/legal-version.js';
import * as PN from '../web/src/logica/privacidad-novedades.js';
import { PRIVACIDAD } from '../web/src/legal.js';
import { NOVEDADES } from '../web/src/novedades.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

const db = new PGlite();
await aplicarEsquema(db);
const claims = (uid, aal = 'aal1') => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid, aal }) : ''}', false);`;
const su = async () => db.exec(`reset role; ${claims('')}`);
const como = async (uid, aal = 'aal1') => db.exec(`reset role; ${claims(uid, aal)} set role authenticated;`);
const q = async (sql, params = []) => (await db.query(sql, params)).rows;
const r1 = async (sql, params = []) => (await q(sql, params))[0]?.r;
const motivo = async (sql, params = []) => { try { await db.query(sql, params); return ''; } catch (e) { return e.message; } };
const usuario = async (email) => { await su(); return (await q('insert into auth.users (email) values ($1) returning id', [email]))[0].id; };
const VERSION = 'comunidad-2026-11-b', NORMAS = 'normas-2026-11';
const en = (min) => new Date(Date.now() + min * 60000).toISOString();

const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach', nombre = 'Pelayo' where id = $1`, [coach]);
const P = {};
for (const [k, nombre] of [['ana', 'Ana López'], ['bea', 'Bea Ruiz'], ['carla', 'Carla Gil'], ['dani', 'Dani Sanz']]) {
  const u = await usuario(`${k}@x.test`);
  await su();
  const a = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ($1, $2, 'activo') returning id`, [nombre, u]))[0].id;
  P[k] = { u, a };
}
await como(coach, 'aal2');
await q('update public.comunidad_ajustes set activa = true');
const { ana: A, bea: B, carla: C, dani: D } = P;
for (const [p, nombre] of [[A, 'Ana L.'], [B, 'Bea R.'], [C, 'Carla G.']]) {
  await como(p.u);
  await q('select public.comunidad_unirme($1, $2, $3)', [nombre, VERSION, NORMAS]);
}
const lista = async () => q('select * from public.comunidad_juntos()');

console.log('Abrir uno y sumarse');
await como(D.u);
check(/tienes que estar en la comunidad/.test(await motivo('select public.comunidad_juntos_crear($1)', [en(60)])), 'quien no está en la comunidad no abre ninguno');
await como(coach, 'aal2');
check(/tienes que estar en la comunidad/.test(await motivo('select public.comunidad_juntos_crear($1)', [en(60)])), 'el coach tampoco (es de los atletas)');
await como(B.u);
check(/de ahora a dentro de doce horas/.test(await motivo('select public.comunidad_juntos_crear($1)', [en(13 * 60)])) && /de ahora a dentro de doce horas/.test(await motivo('select public.comunidad_juntos_crear($1)', [en(-60)])), 'la hora, de hace media hora a dentro de doce');
await como(A.u);
const sala = await r1('select public.comunidad_juntos_crear($1) r', [en(120)]);
check(!!sala && /Ya tienes uno abierto/.test(await motivo('select public.comunidad_juntos_crear($1)', [en(180)])), 'Ana abre uno para dentro de dos horas (y no otro a la vez)');
await como(B.u);
let l = await lista();
check(l.length === 1 && l[0].nombre === 'Ana L.' && !l[0].en_marcha && !l[0].mio && !l[0].dentro && l[0].miembros.length === 1 && l[0].miembros[0].series === null, 'Bea lo ve: de Ana, aún no en marcha, sin series');
check(/Ahora no está en marcha/.test(await motivo('select public.comunidad_juntos_chocar($1, $2)', [sala, A.u])), 'antes de empezar no se choca la mano');
await q('select public.comunidad_juntos_unirme($1)', [sala]);
l = await lista();
check(l[0].dentro && l[0].miembros.length === 2 && l[0].miembros.some((m) => m.yo && m.nombre === 'Bea R.'), 'Bea se suma');
await q('select public.comunidad_juntos_unirme($1, false)', [sala]);
check((await lista())[0].dentro === false, 'y se baja');
await q('select public.comunidad_juntos_unirme($1, true)', [sala]);
await como(A.u);
check(/Es tuyo/.test(await motivo('select public.comunidad_juntos_unirme($1, false)', [sala])), 'Ana no se baja del suyo (lo quita)');
// Ana ha bloqueado a Carla: Carla no lo ve ni se suma
await su(); await q('insert into public.comunidad_bloqueos (quien, a_quien) values ($1, $2)', [A.u, C.u]);
await como(C.u);
check((await lista()).length === 0 && /Ese ya no está/.test(await motivo('select public.comunidad_juntos_unirme($1)', [sala])), 'con un bloqueo de por medio, ni se ve ni se suma');
await su(); await q('delete from public.comunidad_bloqueos where quien = $1', [A.u]);
// hasta ocho dentro
const extra = [];
for (let i = 0; i < 6; i++) extra.push(await usuario(`x${i}@x.test`));
await su();
for (const u of extra) await q('insert into public.comunidad_juntos_miembros (sala_id, perfil_id) values ($1, $2)', [sala, u]);
await como(C.u);
check(/Ya son ocho/.test(await motivo('select public.comunidad_juntos_unirme($1)', [sala])), 'con ocho dentro, completo');
await su(); await q('delete from public.comunidad_juntos_miembros where perfil_id = any($1::uuid[])', [extra]);
await como(C.u);
await q('select public.comunidad_juntos_unirme($1)', [sala]);
check((await lista())[0].miembros.length === 3, 'con sitio, Carla se suma');

console.log('\nEn marcha: cuántas series y chocar la mano');
await su();
await q(`update public.comunidad_juntos set empieza_en = now() - interval '10 minutes' where id = $1`, [sala]);
const ej = (await q(`insert into public.ejercicios (nombre) values ('Sentadilla') returning id`))[0].id;
let nb = 0;
const series = async (p, minutos) => {
  const hoy = new Date().toISOString().slice(0, 10);
  const b = (await q(`insert into public.bloques (atleta_id, nombre, numero, fecha_inicio, estado) values ($1, 'Bloque', $2, $3, 'activo') returning id`, [p.a, ++nb + 10, hoy]))[0].id;
  const w = (await q(`insert into public.semanas (bloque_id, numero, fecha_inicio, programacion) values ($1, 1, $2, 'programada') returning id`, [b, hoy]))[0].id;
  const s = (await q(`insert into public.sesiones (semana_id, orden, nombre) values ($1, 0, 'Sesión') returning id`, [w]))[0].id;
  const se = (await q(`insert into public.sesion_ejercicios (sesion_id, ejercicio_id, orden, series, reps_min, reps_max) values ($1, $2, 1, 4, 5, 8) returning id`, [s, ej]))[0].id;
  let n = 0;
  for (const m of minutos) await q(`insert into public.series (sesion_ejercicio_id, numero, kg, reps, registrada_en) values ($1, $2, 60, 5, now() - make_interval(mins => $3))`, [se, ++n, m]);
};
await series(A, [8, 5, 2]);
await series(B, [40, 1]);   // la de hace 40 minutos, de antes de empezar: no cuenta
await como(B.u);
l = await lista();
const de = (p) => l[0].miembros.find((m) => m.perfil_id === p.u);
check(l[0].en_marcha && Number(de(A).series) === 3 && Number(de(B).series) === 1 && Number(de(C).series) === 0, 'en marcha: Ana lleva 3 series, Bea 1 (la de antes no cuenta) y Carla ninguna');
check(l[0].miembros.every((m) => Object.keys(m).sort().join() === 'nombre,perfil_id,series,yo'), 'de cada uno, solo su nombre y cuántas series: nada de kilos ni ejercicios');
await q('select public.comunidad_juntos_chocar($1, $2)', [sala, A.u]);
await q('select public.comunidad_juntos_chocar($1, $2)', [sala, A.u]);
check(/Solo con alguien que entrena contigo/.test(await motivo('select public.comunidad_juntos_chocar($1, $2)', [sala, D.u])) && /Solo con alguien que entrena contigo/.test(await motivo('select public.comunidad_juntos_chocar($1, $2)', [sala, B.u])), 'solo con quien está dentro (y no contigo)');
await como(A.u);
let ch = await q('select * from public.comunidad_juntos_choques_mios($1)', [en(-60)]);
check(ch.length === 1 && ch[0].nombre === 'Bea R.', 'a Ana le llega el choque de Bea (uno por minuto, aunque toque dos veces)');
ch = await q('select * from public.comunidad_juntos_choques_mios($1)', [en(1)]);
check(ch.length === 0, 'y desde ahora, ninguno más');
await como(D.u);
check((await lista()).length === 0, 'quien no está en la comunidad no ve nada');
await como(coach, 'aal2');
l = await lista();
check(l.length === 1 && l[0].miembros.length === 3 && Number(l[0].miembros.find((m) => m.perfil_id === A.u).series) === 3, 'el coach los ve (y cuántas series)');
await como(A.u);
check(/permission denied/.test(await motivo('select * from public.comunidad_juntos')) && /permission denied/.test(await motivo('select * from public.comunidad_juntos_choques')), 'las tablas, solo con sus funciones');

console.log('\nCuando termina, y los de hace días');
await su();
await q(`update public.comunidad_juntos set empieza_en = now() - interval '4 hours' where id = $1`, [sala]);
await como(B.u);
check((await lista()).length === 0, 'tres horas después, ya no sale');
await como(A.u);
const sala2 = await r1('select public.comunidad_juntos_crear($1) r', [en(30)]);
check(!!sala2, 'y Ana puede abrir otro');
await su();
await q(`update public.comunidad_juntos set empieza_en = now() - interval '3 days' where id = $1`, [sala]);
await como(C.u);
const sala3 = await r1('select public.comunidad_juntos_crear($1) r', [en(60)]);
await su();
check(!!sala3 && (await q('select * from public.comunidad_juntos where id = $1', [sala])).length === 0 && (await q('select * from public.comunidad_juntos_choques where sala_id = $1', [sala])).length === 0, 'los de hace más de dos días se borran (con sus choques)');
await como(B.u);
check(/no lo has abierto tú/.test(await motivo('select public.comunidad_juntos_quitar($1)', [sala3])), 'Bea no quita el de Carla');
await como(coach, 'aal2');
await q('select public.comunidad_juntos_quitar($1)', [sala3]);
check((await lista()).length === 1, 'el coach sí puede quitar uno');

console.log('\nDescargar mis datos, salir y la sonda');
await como(B.u);
await q('select public.comunidad_juntos_unirme($1)', [sala2]);
const datos = await r1('select public.comunidad_mis_datos_151() r');
check(datos.a_la_vez.length === 1 && datos.a_la_vez[0].lo_abriste === false && Number(datos.choques_dados) === 0, '«Descargar mis datos» lleva los «a la vez» en los que está');
await como(A.u);
const datosA = await r1('select public.comunidad_mis_datos_151() r');
check(datosA.a_la_vez.length === 1 && datosA.a_la_vez[0].lo_abriste === true, 'y el que abrió Ana, como suyo');
await q('select public.comunidad_salir(true)');
await su();
check((await q('select * from public.comunidad_juntos where creado_por = $1', [A.u])).length === 0 && (await q('select * from public.comunidad_juntos_miembros where perfil_id = $1 or sala_id = $2', [A.u, sala2])).length === 0, 'al salir, se van los que abrió (con quién estaba) y en los que estaba');
check((await r1('select public.comunidad_151() r')) === true, 'la sonda');

console.log('\nLo puro');
check(L.listaNombres(['Ana']) === 'Ana' && L.listaNombres(['Ana', 'Bea']) === 'Ana y Bea' && L.listaNombres(['Ana', 'Bea', 'Carla']) === 'Ana, Bea y Carla' && L.listaNombres([]) === '', 'la lista de nombres');
check(L.textoSeries(null) === '' && L.textoSeries(0) === 'aún sin series' && L.textoSeries(1) === '1 serie' && L.textoSeries(7) === '7 series', 'cuántas series');
const ahora = new Date('2027-01-05T15:10:00Z'); // 16:10 en Madrid
check(L.instanteHoy('18:30', ahora) === '2027-01-05T17:30:00.000Z' && L.instanteHoy('15:00', ahora) === null && L.instanteHoy('16:00', ahora) === '2027-01-05T15:00:00.000Z' && L.instanteHoy('x', ahora) === null, 'la hora de hoy en Madrid, de hace media hora a dentro de doce');
check(L.horaPropuesta(ahora) === '16:30' && L.horaCorta('2027-01-05T17:30:00Z') === '18:30', 'la hora que se propone y la hora corta');
const j = { creado_por: 'a', nombre: 'Ana L.', empieza_en: '2027-01-05T17:30:00Z', mio: false, miembros: [{ perfil_id: 'a', nombre: 'Ana L.', series: 3 }, { perfil_id: 'b', nombre: 'Bea R.', yo: true, series: 0 }, { perfil_id: 'c', nombre: 'Carla G.', series: 5 }] };
check(L.tituloJuntos(j) === 'Ana L. entrena a las 18:30' && L.tituloJuntos({ ...j, mio: true }) === 'Entrenas a las 18:30' && L.textoMiembros(j) === 'Se suman Carla G. y tú' && L.textoMiembros({ ...j, miembros: [j.miembros[0]] }) === 'De momento, nadie más', 'los textos de cada uno');
check(L.lineaSesion(j) === 'A la vez con Ana L. (3 series) y Carla G. (5 series)' && L.companeros(j).length === 2 && L.textoChoque({ nombre: 'Bea R.' }) === 'Bea R. te choca la mano 👋', 'la línea de la sesión y el aviso del choque');
check(L.enMarchaMio([{ en_marcha: true, dentro: false }, { id: 2, en_marcha: true, dentro: true }])?.id === 2 && L.enMarchaMio([{ en_marcha: false, dentro: true }]) === null && L.completo({ miembros: Array(8).fill({}) }), 'el que está en marcha y es mío, y cuándo está completo');

console.log('\nEn la demo y la app');
const b0 = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
const api0 = crearApi(b0);
const c0 = comunidad1219(api0, b0);
const error = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };
await b0.auth.entrar('carlos@fbe.demo', 'demo');
check(await c0.con151() === true && await api0.versionLegal() === '2026-12.88', 'la demo tiene la 151 (y la política vigente)');
let l0 = await c0.juntos();
check(l0.length === 1 && l0[0].nombre === 'Rubén M.' && l0[0].miembros.length === 2 && !l0[0].dentro, 'en la demo, Rubén entrena dentro de un rato y Lucía se ha sumado');
await c0.unirmeJuntos(l0[0].id, true);
const id0 = await c0.crearJuntos(en(5));
l0 = await c0.juntos();
check(!!id0 && l0.length === 2 && l0.find((x) => x.mio)?.en_marcha === true && l0.find((x) => !x.mio)?.dentro === true, 'Carlos se suma al de Rubén y abre el suyo, que ya está en marcha');
check(/Solo con alguien/.test(await error(() => c0.chocar(id0, (l0.find((x) => !x.mio)).creado_por))), 'en el suyo está solo: no choca con nadie');
const exp0 = await api0.exportar((await api0.miAtleta()).id);
check(exp0.comunidad?.a_la_vez?.length === 2, '«Descargar mis datos» lo lleva');

console.log('\nLa política, las novedades y los estilos');
const med = PRIVACIDAD.find((x) => x[0] === 'La comunidad, a tu medida')?.[1] || '';
check(legal.VERSION_LEGAL >= '2026-12.77' && legal.VERSION_LEGAL_SIN_151 === '2026-12.76' && /Entrenamos a la vez/.test(med) && /nunca los kilos ni los ejercicios/.test(med), 'la política: la 2026-12.77 (sin la 151, la 2026-12.76), con la frase nueva');
check(PN.NOVEDADES_PRIVACIDAD[11][3] === '2026-12.77' && PN.NOVEDADES_PRIVACIDAD[11][2].length <= 260 && PN.novedadesDesde('2026-12.76', '2026-12.77').length === 1, 'y su aviso corto');
check(NOVEDADES['0.352'].atleta.length <= 3 && [...NOVEDADES['0.352'].atleta, ...NOVEDADES['0.352'].coach].every((f) => f.length <= 140), 'las novedades de la 0.352, cortas');
const css = readFileSync(new URL('../web/src/comunidad-1219.css', import.meta.url), 'utf8').split('/* (151, 20/12/2026)')[1] || '';
const ui = readFileSync(new URL('../web/src/ui/Comunidad151.jsx', import.meta.url), 'utf8') + readFileSync(new URL('../web/src/ui/JuntosSesion151.jsx', import.meta.url), 'utf8');
const c51 = [...new Set([...css.matchAll(/\.(c51s?-[a-z0-9-]+|c51s)\b/g)].map((m) => m[1]))];
check(c51.length >= 20 && c51.every((k) => ui.includes(k)) && !/[^\x00-\x7F]/.test(css), 'cada clase c51- se usa en su pantalla, y el CSS es solo ASCII');
const ses = readFileSync(new URL('../web/src/ui/atleta/Sesion.jsx', import.meta.url), 'utf8');
check(/perezoso\(\(\) => import\('\.\.\/JuntosSesion151\.jsx'\)/.test(ses) && !/from '\.\.\/JuntosSesion151\.jsx'/.test(ses), 'la sesión carga la tira aparte (no pesa a quien no la usa)');

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
