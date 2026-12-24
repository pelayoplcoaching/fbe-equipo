// (150) La comunidad, tanda B2 (octava parte): la pareja del mes y la cápsula del tiempo. La base, en un Postgres local
// (PGlite), con quién puede qué; y lo puro, la demo y la política.
// Uso: node test/comunidad-150.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';
import { readFileSync } from 'node:fs';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { comunidad1219 } from '../web/src/datos/api-comunidad1219.js';
import * as L from '../web/src/logica/comunidad-150.js';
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
// (el día de la comunidad, a mano: para probar enero, junio y diciembre)
const dia = async (d) => { await su(); await db.exec(`create or replace function fbe_privado.comunidad_hoy() returns date language sql stable set search_path = '' as $$ select date '${d}' $$;`); };

const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach', nombre = 'Pelayo' where id = $1`, [coach]);
const P = {};
for (const [k, nombre] of [['ana', 'Ana López'], ['bea', 'Bea Ruiz'], ['carla', 'Carla Gil'], ['dani', 'Dani Sanz'], ['eva', 'Eva Mora']]) {
  const u = await usuario(`${k}@x.test`);
  await su();
  const a = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ($1, $2, 'activo') returning id`, [nombre, u]))[0].id;
  P[k] = { u, a };
  await como(u);
  await q('select public.registrar_iphone_push($1)', [(k.charCodeAt(0) % 10).toString(16).repeat(64)]);
}
await como(coach, 'aal2');
await q('update public.comunidad_ajustes set activa = true');
const { ana: A, bea: B, carla: C, dani: D, eva: E } = P;
for (const [p, nombre] of [[A, 'Ana L.'], [B, 'Bea R.'], [C, 'Carla G.'], [E, 'Eva M.']]) {
  await como(p.u);
  await q('select public.comunidad_unirme($1, $2, $3)', [nombre, VERSION, NORMAS]);
}

console.log('La pareja del mes');
await dia('2027-01-01');
await como(A.u);
let pa = await r1('select public.comunidad_pareja() r');
check(pa.apuntado === false && pa.tengo === false && pa.pareja === null, 'sin apuntarse, nada');
for (const p of [A, B, C]) { await como(p.u); await q('select public.comunidad_pareja_apuntarme(true)'); }
// Ana ha bloqueado a Bea: no les puede tocar juntas
await como(A.u); await q('select public.comunidad_bloquear($1)', [B.u]).catch(async () => { await su(); await q('insert into public.comunidad_bloqueos (quien, a_quien) values ($1, $2)', [A.u, B.u]); });
await dia('2027-02-03');
await como(C.u);
pa = await r1('select public.comunidad_pareja() r');
check(pa.apuntado && pa.tengo && !!pa.pareja, 'Carla, apuntada: al mirar en febrero, ya tiene pareja');
await su();
const filas = await q(`select perfil_id, pareja_id from public.comunidad_parejas_mes where mes = '2027-02-01'`);
const de = (p) => filas.find((f) => f.perfil_id === p.u);
check(filas.length === 3 && filas.filter((f) => f.pareja_id).length === 2 && !(de(A).pareja_id === B.u), 'tres apuntadas: una pareja y una sin pareja, y nunca Ana con Bea (la bloqueó)');
const sola = filas.find((f) => !f.pareja_id).perfil_id;
check(sola === A.u || sola === B.u, 'la que se queda sola es Ana o Bea');
const conCarla = de(C).pareja_id;
await como(conCarla === A.u ? A.u : B.u);
pa = await r1('select public.comunidad_pareja() r');
check(pa.pareja?.nombre === 'Carla G.', 'su pareja la ve con su nombre');
const notCarla = (await (async () => { await su(); return q(`select titulo from public.notificaciones where usuario_id = $1 and clave like 'pareja-2027-02-01-%'`, [C.u]); })());
check(notCarla.length === 1 && notCarla[0].titulo === 'Ya tienes pareja del mes 👋', 'y a cada una le llega un aviso');
await como(C.u);
await q('select public.comunidad_pareja_saludar()');
await q('select public.comunidad_pareja_saludar()');
await su();
check((await q(`select titulo from public.notificaciones where usuario_id = $1 and clave like 'pareja-saludo-%'`, [conCarla])).length === 1, 'Carla la saluda (un aviso, aunque toque dos veces)');
await como(conCarla);
pa = await r1('select public.comunidad_pareja() r');
check(pa.me_saluda === true && pa.saludada === false, 'y ella ve que Carla la ha saludado');
await como(sola);
check(/no tienes pareja/.test(await motivo('select public.comunidad_pareja_saludar()')), 'la que está sola no saluda a nadie');
await como(E.u); await q('select public.comunidad_pareja_apuntarme(true)');
pa = await r1('select public.comunidad_pareja() r');
check(pa.apuntado && !pa.tengo, 'Eva se apunta a mitad de mes: entra en las del mes que viene');
await como(coach, 'aal2');
pa = await r1('select public.comunidad_pareja() r');
check(pa.coach && Number(pa.apuntados) === 4 && Number(pa.parejas) === 1 && !('pareja' in pa), 'el coach solo ve cuántos se han apuntado y cuántas parejas hay');
await como(D.u);
check((await r1('select public.comunidad_pareja() r')) === null && /tienes que estar en la comunidad/.test(await motivo('select public.comunidad_pareja_apuntarme(true)')), 'quien no está en la comunidad, nada');
await como(A.u);
check(/permission denied/.test(await motivo('select * from public.comunidad_parejas_mes')), 'las tablas, solo con sus funciones');

console.log('\nLa cápsula del tiempo');
await dia('2027-06-10');
await como(A.u);
check(/enero y febrero/.test(await motivo('select public.comunidad_capsula_poner($1)', ['Hola, yo de diciembre'])), 'en junio no se escribe');
await dia('2027-01-15');
await como(A.u);
check(/entre 3 y 1.000/.test(await motivo('select public.comunidad_capsula_poner($1)', ['Ok'])), 'el mensaje, de 3 a 1.000 letras');
await como(A.u);
await q('select public.comunidad_capsula_poner($1)', ['Hola, yo de diciembre: ¿has hecho ya tu primera dominada?']);
let cap = await r1('select public.comunidad_capsula() r');
check(cap.escribir && cap.hay && /primera dominada/.test(cap.texto) && cap.anio === 2027, 'en enero, Ana la escribe (y la ve mientras la escribe)');
await dia('2027-06-10');
await como(A.u);
cap = await r1('select public.comunidad_capsula() r');
check(cap.hay && cap.texto === null && !cap.abierta, 'en junio, cerrada: sabe que la tiene, pero no la lee');
await dia('2027-12-01');
await como(A.u);
cap = await r1('select public.comunidad_capsula() r');
check(cap.abierta && /primera dominada/.test(cap.texto), 'el 1 de diciembre se abre');
await como(B.u);
check((await r1('select public.comunidad_capsula() r')).hay === false, 'Bea no ve la de Ana (cada uno, la suya)');
await como(coach, 'aal2');
check((await r1('select public.comunidad_capsula() r')) === null && /permission denied/.test(await motivo('select * from public.comunidad_capsulas')), 'el coach tampoco');

console.log('\nDescargar mis datos, salir y la sonda');
await como(A.u);
const datos = await r1('select public.comunidad_mis_datos_150() r');
check(datos.pareja_del_mes_apuntado === true && datos.capsulas_del_tiempo.length === 1 && datos.parejas_del_mes.length === 1, '«Descargar mis datos» lleva la pareja del mes y la cápsula');
await q('select public.comunidad_salir(true)');
await su();
check((await q('select * from public.comunidad_pareja_apuntados where perfil_id = $1', [A.u])).length === 0 && (await q('select * from public.comunidad_capsulas where perfil_id = $1', [A.u])).length === 0
  && (await q('select * from public.comunidad_parejas_mes where pareja_id = $1 or perfil_id = $1', [A.u])).length === 0, 'al salir borrando lo suyo, se van su apuntado, sus parejas y su cápsula');
check((await r1('select public.comunidad_150() r')) === true, 'la sonda');

console.log('\nLo puro');
check(L.nombreMes('2027-02-01') === 'febrero' && L.nombreMes('x') === '', 'el nombre del mes');
check(/Solo entre quienes se apuntan/.test(L.estadoPareja({ apuntado: false, tengo: false, mes: '2027-01-01' }).texto) && /en el próximo/.test(L.estadoPareja({ apuntado: true, tengo: false, mes: '2027-01-01' }).texto)
  && /impares/.test(L.estadoPareja({ apuntado: true, tengo: true, pareja: null, mes: '2027-01-01' }).texto) && L.estadoPareja({ apuntado: true, tengo: true, pareja: { nombre: 'Lucía F.' }, me_saluda: true, mes: '2027-01-01' }).titulo === 'Tu pareja de enero'
  && L.estadoPareja({ apuntado: true, tengo: true, pareja: { nombre: 'Lucía F.' }, me_saluda: true, mes: '2027-01-01' }).texto === 'Lucía F. te ha saludado 👋', 'lo que dice la tarjeta de la pareja en cada caso');
check(L.textoParejasCoach({ coach: true, apuntados: 5, parejas: 2 }) === '5 apuntados · 2 parejas este mes' && L.textoParejasCoach({ coach: true, apuntados: 1, parejas: 0 }) === '1 apuntado · 0 parejas este mes', 'lo que ve el coach');
check(L.vistaCapsula({ escribir: true }) === 'escribir' && L.vistaCapsula({ hay: true, abierta: true }) === 'abierta' && L.vistaCapsula({ hay: true }) === 'cerrada' && L.vistaCapsula({ hay: false, abierta: true }) === null
  && L.capsulaValida('Hola') && !L.capsulaValida('ok') && !L.capsulaValida('x'.repeat(1001)), 'la cápsula: qué se enseña y cuándo vale');

console.log('\nEn la demo y la app');
const b0 = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
const api0 = crearApi(b0);
const c0 = comunidad1219(api0, b0);
const error = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };
await b0.auth.entrar('carlos@fbe.demo', 'demo');
check(await c0.con150() === true && await api0.versionLegal() === '2026-12.87', 'la demo tiene la 150 (y la política vigente)');
await c0.apuntarmePareja(true);
let p0 = await c0.pareja();
check(p0.apuntado && !p0.tengo, 'Carlos se apunta (solo: aún sin pareja)');
await b0.auth.salir?.();
await b0.auth.entrar('ruben@fbe.demo', 'demo');
await c0.apuntarmePareja(true);
p0 = await c0.pareja();
check(p0.tengo && p0.pareja?.nombre === 'Carlos V.', 'Rubén se apunta: le toca Carlos');
await c0.saludarPareja();
await b0.auth.salir?.();
await b0.auth.entrar('carlos@fbe.demo', 'demo');
p0 = await c0.pareja();
check(p0.pareja?.nombre === 'Rubén M.' && p0.me_saluda === true, 'Carlos ve que Rubén le ha saludado');
const cap0 = await c0.capsula();
const mes0 = Number(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date()).slice(5, 7));
check(cap0 && cap0.escribir === (mes0 <= 2) && (mes0 <= 2 || /enero y febrero/.test(await error(() => c0.ponerCapsula('Hola, yo de diciembre')))), 'la cápsula se escribe solo en enero y febrero');
const exp0 = await api0.exportar((await api0.miAtleta()).id);
check(exp0.comunidad?.pareja_del_mes_apuntado === true && exp0.comunidad?.parejas_del_mes?.length === 1, '«Descargar mis datos» lo lleva');

console.log('\nLa política, las novedades y los estilos');
const med = PRIVACIDAD.find((x) => x[0] === 'La comunidad, a tu medida')?.[1] || '';
check(legal.VERSION_LEGAL >= '2026-12.76' && legal.VERSION_LEGAL_SIN_150 === '2026-12.75' && /pareja del mes/.test(med) && /cápsula del tiempo que escribes en enero o febrero solo la lees tú/.test(med), 'la política: la 2026-12.76 (sin la 150, la 2026-12.75), con la frase nueva');
check(PN.NOVEDADES_PRIVACIDAD[10][3] === '2026-12.76' && PN.NOVEDADES_PRIVACIDAD[10][2].length <= 260 && PN.novedadesDesde('2026-12.75', '2026-12.76').length === 1, 'y su aviso corto');
check(NOVEDADES['0.351'].atleta.length <= 3 && [...NOVEDADES['0.351'].atleta, ...NOVEDADES['0.351'].coach].every((f) => f.length <= 140), 'las novedades de la 0.351, cortas');
const css = readFileSync(new URL('../web/src/comunidad-1219.css', import.meta.url), 'utf8').split('/* (150, 20/12/2026)')[1] || '';
const ui = readFileSync(new URL('../web/src/ui/Comunidad150.jsx', import.meta.url), 'utf8');
const c50 = [...new Set([...css.matchAll(/\.(c50-[a-z0-9-]+)/g)].map((m) => m[1]))];
check(c50.length >= 12 && c50.every((k) => ui.includes(k)) && !/[^\x00-\x7F]/.test(css), 'cada clase c50- se usa en su pantalla, y el CSS es solo ASCII');

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
