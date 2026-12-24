// (149) La comunidad, tanda B2 (séptima parte): compromisos públicos y «Sé de esto». La base, en un Postgres local (PGlite),
// con quién puede qué; y lo puro, la demo y la política.
// Uso: node test/comunidad-149.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';
import { readFileSync } from 'node:fs';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { comunidad1219 } from '../web/src/datos/api-comunidad1219.js';
import * as L from '../web/src/logica/comunidad-149.js';
import * as legal from '../web/src/legal-version.js';
import * as PN from '../web/src/logica/privacidad-novedades.js';
import { PRIVACIDAD } from '../web/src/legal.js';
import { NOVEDADES } from '../web/src/novedades.js';
import { fechaMadrid, sumarDias } from '../web/src/logica/fechas.js';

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

const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach', nombre = 'Pelayo' where id = $1`, [coach]);
const P = {};
for (const [k, nombre] of [['ana', 'Ana López'], ['bea', 'Bea Ruiz'], ['carla', 'Carla Gil'], ['dani', 'Dani Sanz']]) {
  const u = await usuario(`${k}@x.test`);
  await su();
  const a = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ($1, $2, 'activo') returning id`, [nombre, u]))[0].id;
  P[k] = { u, a };
  // (con avisos al móvil, para que le lleguen)
  await como(u);
  await q('select public.registrar_iphone_push($1)', [(k.charCodeAt(0) % 10).toString(16).repeat(64)]);
}
await como(coach, 'aal2');
await q('update public.comunidad_ajustes set activa = true');
const { ana: A, bea: B, carla: C, dani: D } = P;
for (const [p, nombre] of [[A, 'Ana L.'], [B, 'Bea R.'], [C, 'Carla G.']]) {
  await como(p.u);
  await q('select public.comunidad_unirme($1, $2, $3)', [nombre, VERSION, NORMAS]);
}
const HOY_M = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
const dentroDe = async (dias) => { const d = new Date(`${HOY_M}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const notis = async (u, patron) => { await su(); return (await q(`select titulo from public.notificaciones where usuario_id = $1 and titulo like $2`, [u, patron])).length; };

console.log('Compromisos públicos');
await como(A.u);
check(/una fecha de mañana a seis meses/i.test(await motivo('select public.comunidad_compromiso_poner($1, $2)', ['Mi primera dominada', await dentroDe(0)]))
  && /seis meses/.test(await motivo('select public.comunidad_compromiso_poner($1, $2)', ['Mi primera dominada', await dentroDe(200)])), 'la fecha, de mañana a seis meses');
check(/peso corporal/.test(await motivo('select public.comunidad_compromiso_poner($1, $2)', ['Perder 5 kilos antes del verano', await dentroDe(90)]))
  && /peso corporal/.test(await motivo('select public.comunidad_compromiso_poner($1, $2)', ['Comer 2000 calorías', await dentroDe(30)])), 'nada de peso corporal ni de calorías');
const c1 = await r1('select public.comunidad_compromiso_poner($1, $2) r', ['Sentadilla con 100 kg', await dentroDe(60)]);
check(!!c1, 'los kilos de una barra sí: «Sentadilla con 100 kg»');
await q('select public.comunidad_compromiso_poner($1, $2)', ['Mi primera dominada', await dentroDe(45)]);
check(/Como mucho dos/.test(await motivo('select public.comunidad_compromiso_poner($1, $2)', ['Correr 5 km', await dentroDe(30)])), 'dos a la vez, como mucho');
check(/tu propio compromiso/i.test(await motivo('select public.comunidad_compromiso_animar($1)', [c1])), 'el suyo no lo anima ella');
await como(B.u);
let lista = await q('select texto, nombre, animos, animado, mio from public.comunidad_compromisos() order by fecha desc');
check(lista.length === 2 && lista[0].texto === 'Sentadilla con 100 kg' && lista[0].nombre === 'Ana L.' && !lista[0].mio, 'Bea ve los dos compromisos de Ana');
await q('select public.comunidad_compromiso_animar($1)', [c1]);
await q('select public.comunidad_compromiso_animar($1)', [c1]);
lista = await q('select animos, animado from public.comunidad_compromisos() where id = $1', [c1]);
check(lista[0].animos === 1 && lista[0].animado, 'Bea la anima (una vez, aunque toque dos)');
check((await notis(A.u, 'Bea R. te anima con tu compromiso%')) === 1, 'y a Ana le llega un aviso');
await como(C.u); await q('select public.comunidad_compromiso_animar($1)', [c1]); await q('select public.comunidad_compromiso_animar($1, false)', [c1]);
await como(C.u);
check((await q('select animos from public.comunidad_compromisos() where id = $1', [c1]))[0].animos === 1, 'Carla anima y lo quita');
await como(B.u);
check(/no es tuyo/.test(await motivo('select public.comunidad_compromiso_cumplido($1)', [c1])) && /no es tuyo/.test(await motivo('select public.comunidad_compromiso_quitar($1)', [c1])), 'Bea no lo cumple ni lo quita');
await como(A.u);
await q('select public.comunidad_compromiso_cumplido($1)', [c1]);
check(!!(await q('select cumplido_en from public.comunidad_compromisos() where id = $1', [c1]))[0].cumplido_en, 'Ana lo cumple');
check((await notis(B.u, 'Ana L. ha cumplido su compromiso%')) === 1 && (await notis(C.u, 'Ana L. ha cumplido%')) === 0, 'avisa a quien la animaba (Bea), no a quien lo quitó');
await como(D.u);
check((await q('select * from public.comunidad_compromisos()')).length === 0 && /tienes que estar en la comunidad/.test(await motivo('select public.comunidad_compromiso_poner($1, $2)', ['Algo', await dentroDe(10)])), 'quien no está en la comunidad, nada');
await como(A.u);
check(/permission denied/.test(await motivo('select * from public.comunidad_compromisos')), 'la tabla, solo con sus funciones');
await como(coach, 'aal2');
check((await q('select * from public.comunidad_compromisos()')).length === 2, 'el coach los ve');

console.log('\n«Sé de esto»');
await como(B.u);
check(/Como mucho tres/.test(await motivo('select public.comunidad_se_de_poner($1)', [['dominadas', 'casa', 'viaje', 'correr']])) && /no está en la lista/.test(await motivo('select public.comunidad_se_de_poner($1)', [['dieta']])), 'tres, de la lista');
await q('select public.comunidad_se_de_poner($1)', [['tapers', 'dominadas', 'dominadas']]);
await como(C.u);
let sd = await q('select nombre, temas, yo from public.comunidad_se_de()');
check(sd.length === 1 && sd[0].nombre === 'Bea R.' && sd[0].temas.join() === 'dominadas,tapers' && !sd[0].yo, 'Carla ve de qué sabe Bea (sin repetir)');
await como(B.u); await q('select public.comunidad_se_de_poner($1)', [[]]);
await como(C.u);
check((await q('select * from public.comunidad_se_de()')).length === 0, 'Bea lo quita');

console.log('\nDescargar mis datos, salir y la sonda');
await como(A.u);
const datos = await r1('select public.comunidad_mis_datos_149() r');
check(datos.compromisos.length === 2 && datos.compromisos.some((x) => x.cumplido) && datos.compromisos_que_animas.length === 0, '«Descargar mis datos» lleva sus compromisos');
await como(B.u);
const datosB = await r1('select public.comunidad_mis_datos_149() r');
check(datosB.compromisos_que_animas.length === 1 && datosB.compromisos_que_animas[0].de === 'Ana L.', 'y a quién anima');
await q('select public.comunidad_se_de_poner($1)', [['casa']]);
await q('select public.comunidad_salir(true)');
await su();
check((await q('select * from public.comunidad_compromiso_animos where perfil_id = $1', [B.u])).length === 0 && (await q('select se_de from public.comunidad_miembros where perfil_id = $1', [B.u]))[0].se_de === null,
  'al salir borrando lo suyo, se van sus ánimos y su «Sé de esto»');
await como(A.u); await q('select public.comunidad_salir(false)');
await su();
check((await q('select * from public.comunidad_compromisos where perfil_id = $1', [A.u])).length === 0, 'y al salir, sus compromisos');
check((await r1('select public.comunidad_149() r')) === true, 'la sonda');

console.log('\nLo puro');
const h = '2026-12-21';
check(L.problemaCompromiso('Mi primera dominada', '2027-01-31', h) === '' && /entre 3 y 120/.test(L.problemaCompromiso('ok', '2027-01-31', h)) && /mañana a seis meses/.test(L.problemaCompromiso('Mi primera dominada', h, h))
  && /mañana a seis meses/.test(L.problemaCompromiso('Mi primera dominada', '2027-08-01', h)) && /peso corporal/.test(L.problemaCompromiso('Bajar 4 kilos', '2027-01-31', h)) && L.problemaCompromiso('Press de banca con 80 kg', '2027-01-31', h) === '',
  'un compromiso que vale (y los kilos de una barra sí)');
check(L.textoFecha({ fecha: '2027-01-31' }, h, (d) => d) === 'Para el 2027-01-31' && L.textoFecha({ fecha: h }, h) === 'Hoy es el día' && L.textoFecha({ fecha: '2026-12-20' }, h, (d) => d) === 'Era para el 2026-12-20'
  && L.textoFecha({ fecha: '2027-01-31', cumplido_en: 'x' }, h) === 'Cumplido', 'la fecha, dicha');
check(L.textoAnimos(0) === '' && L.textoAnimos(1) === '1 ánimo' && L.textoAnimos(3) === '3 ánimos' && L.abiertosMios([{ mio: true, fecha: '2027-01-01' }, { mio: true, fecha: '2026-12-01' }, { mio: true, fecha: '2027-01-01', cumplido_en: 'x' }, { mio: false, fecha: '2027-01-01' }], h) === 1, 'los ánimos y los abiertos míos');
check(L.TEMAS_SE_DE.length === 12 && L.textoSeDe(['tapers', 'turnos']) === 'Preparar táperes, Entrenar con turnos' && JSON.stringify(L.porTema([{ nombre: 'Bea R.', temas: ['casa'] }, { nombre: 'Ana L.', temas: ['casa', 'correr'], yo: true }]))
  === JSON.stringify([{ tema: 'casa', nombre: 'Entrenar en casa', personas: ['Bea R.', 'Tú'] }, { tema: 'correr', nombre: 'Empezar a correr', personas: ['Tú'] }]), '«Sé de esto»: la lista y quién sabe de qué');
const sql = readFileSync(new URL('../supabase/migraciones/149_comunidad_personas.sql', import.meta.url), 'utf8');
check(L.TEMAS_SE_DE.every(([k]) => sql.includes(`'${k}'`)), 'la lista de temas, la misma que la de la base');

console.log('\nEn la demo y la app');
const b9 = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
const api9 = crearApi(b9);
const c9 = comunidad1219(api9, b9);
const error = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };
const hoy9 = fechaMadrid();
await b9.auth.entrar('carlos@fbe.demo', 'demo');
check(await c9.con149() === true && await api9.versionLegal() === '2026-12.87', 'la demo tiene la 149 (y la política vigente)');
check(/peso corporal/.test(await error(() => c9.ponerCompromiso('Perder 3 kilos', sumarDias(hoy9, 30)))), 'nada de peso corporal');
const k9 = await c9.ponerCompromiso('Mi primera dominada', sumarDias(hoy9, 40));
await c9.ponerSeDe(['correr', 'casa']);
await b9.auth.salir?.();
await b9.auth.entrar('ruben@fbe.demo', 'demo');
let l9 = await c9.compromisos();
check(l9.length === 1 && l9[0].nombre === 'Carlos V.' && !l9[0].mio, 'Rubén ve el compromiso de Carlos');
await c9.animarCompromiso(k9, true);
l9 = await c9.compromisos();
check(l9[0].animos === 1 && l9[0].animado, 'y le anima');
const sd9 = await c9.seDe();
check(sd9.length === 1 && sd9[0].temas.join() === 'casa,correr', 'y ve de qué sabe');
await b9.auth.salir?.();
await b9.auth.entrar('carlos@fbe.demo', 'demo');
await c9.cumplirCompromiso(k9);
check(!!(await c9.compromisos())[0].cumplido_en, 'Carlos lo cumple');
const yo9 = await api9.miAtleta();
const exp9 = await api9.exportar(yo9.id);
check(exp9.comunidad?.compromisos?.length === 1 && exp9.comunidad?.se_de?.join() === 'casa,correr', '«Descargar mis datos» lo lleva');

console.log('\nLa política, las novedades y los estilos');
const med = PRIVACIDAD.find((x) => x[0] === 'La comunidad, a tu medida')?.[1] || '';
check(legal.VERSION_LEGAL >= '2026-12.75' && legal.VERSION_LEGAL_SIN_149 === '2026-12.74' && /Si haces un compromiso, el equipo lo ve con tu nombre/.test(med) && /«Sé de esto»/.test(med), 'la política: la 2026-12.75 (sin la 149, la 2026-12.74), con la frase nueva');
check(PN.NOVEDADES_PRIVACIDAD[11][3] === '2026-12.75' && PN.NOVEDADES_PRIVACIDAD[11][2].length <= 260 && PN.novedadesDesde('2026-12.74', '2026-12.75').length === 1, 'y su aviso corto');
check(NOVEDADES['0.350'].atleta.length <= 3 && [...NOVEDADES['0.350'].atleta, ...NOVEDADES['0.350'].coach].every((f) => f.length <= 140), 'las novedades de la 0.350, cortas');
const css = readFileSync(new URL('../web/src/comunidad-1219.css', import.meta.url), 'utf8').split('/* (149, 20/12/2026)')[1] || '';
const ui = readFileSync(new URL('../web/src/ui/Comunidad149.jsx', import.meta.url), 'utf8');
const c49 = [...new Set([...css.matchAll(/\.(c49-[a-z0-9-]+)/g)].map((m) => m[1]))];
check(c49.length >= 15 && c49.every((k) => ui.includes(k)) && !/[^\x00-\x7F]/.test(css), 'cada clase c49- se usa en su pantalla, y el CSS es solo ASCII');

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
