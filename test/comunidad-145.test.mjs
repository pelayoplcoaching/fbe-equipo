// (145) La comunidad, tanda B2 (tercera parte): retos de un protocolo y de vídeos de técnica, mensajes por el camino y clubes de
// hitos. La base, en un Postgres local (PGlite), con quién puede qué.
// Uso: node test/comunidad-145.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { comunidad1219 } from '../web/src/datos/api-comunidad1219.js';
import * as L from '../web/src/logica/comunidad-145.js';
import * as legal from '../web/src/legal-version.js';
import * as PN from '../web/src/logica/privacidad-novedades.js';
import { PRIVACIDAD } from '../web/src/legal.js';
import { retoMaximo, unidadReto } from '../web/src/logica/comunidad.js';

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
}
await como(coach, 'aal2');
await q('update public.comunidad_ajustes set activa = true');
const { ana: A, bea: B, carla: C, dani: D } = P;
for (const [p, nombre] of [[A, 'Ana L.'], [B, 'Bea R.'], [C, 'Carla G.']]) {
  await como(p.u);
  await q('select public.comunidad_unirme($1, $2, $3)', [nombre, VERSION, NORMAS]);
}
await su();
const F = (await q(`with h as (select fbe_privado.comunidad_hoy() d) select to_char(d, 'YYYY-MM-DD') hoy, to_char(d - (extract(isodow from d)::integer - 1), 'YYYY-MM-DD') lunes from h`))[0];
const mas = async (iso, n) => (await q(`select to_char($1::date + $2::integer, 'YYYY-MM-DD') r`, [iso, n]))[0].r;
let nBloque = 0;
const semana = async (p, lunes, n, hechas) => {
  await su();
  const b = (await q(`insert into public.bloques (atleta_id, nombre, numero, fecha_inicio, estado) values ($1, 'Bloque', $2, $3, 'activo') returning id`, [p.a, ++nBloque, lunes]))[0].id;
  const w = (await q(`insert into public.semanas (bloque_id, numero, fecha_inicio, programacion) values ($1, 1, $2, 'programada') returning id`, [b, lunes]))[0].id;
  for (let i = 0; i < n; i++) {
    await q(`insert into public.sesiones (semana_id, orden, nombre, completada, fecha_realizada) values ($1, $2, $3, $4, case when $4 then $5::date + $2::integer else null end)`, [w, i, `Sesión ${i + 1}`, i < hechas, lunes]);
  }
};
const L1 = await mas(F.lunes, -7), L2 = await mas(F.lunes, -14);
await semana(A, L2, 2, 2); await semana(A, L1, 2, 2);   // Ana: 4 sesiones y 2 semanas completas
await semana(B, L1, 2, 1);                               // Bea: 1 sesión, ninguna semana completa
const reto = async (campos) => {
  await como(coach, 'aal2');
  const c = { titulo: 'Reto', desde: L2, hasta: await mas(F.hoy, 7), objetivo: 10, modo: 'individual', medida: 'sesiones', protocolo: null, ...campos };
  return (await q(`insert into public.comunidad_retos (titulo, desde, hasta, objetivo, modo, medida, protocolo) values ($1, $2, $3, $4, $5, $6, $7) returning id`,
    [c.titulo, c.desde, c.hasta, c.objetivo, c.modo, c.medida, c.protocolo]))[0].id;
};
const progreso = async (uid, id) => { await como(uid); return q('select perfil_id, hechas from public.comunidad_retos_progreso() where reto_id = $1 order by hechas desc', [id]); };

console.log('Retos de un protocolo y de vídeos de técnica');
await como(coach, 'aal2');
const insertar = (medida, protocolo, objetivo = 5) => motivo(`insert into public.comunidad_retos (titulo, desde, hasta, objetivo, modo, medida, protocolo) values ('X', $1, $2, $3, 'individual', $4, $5)`, [F.hoy, F.hoy, objetivo, medida, protocolo]);
check(/comunidad_retos_validos/.test(await insertar('protocolo', null)) && /comunidad_retos_validos/.test(await insertar('sesiones', 'caminar')), 'un reto de protocolo, siempre con su protocolo (y solo él)');
check(/comunidad_retos_validos/.test(await insertar('protocolo', 'alcohol-sueno')) && /comunidad_retos_validos/.test(await insertar('protocolo', 'proteina')), 'nada de alcohol ni de alimentación: solo los protocolos que se pueden compartir');
check(/comunidad_retos_validos/.test(await insertar('protocolo', 'caminar', 367)) && /comunidad_retos_validos/.test(await insertar('tecnica', null, 51)), 'como mucho 366 días de protocolo y 50 vídeos cada uno');
const rp = await reto({ titulo: '14 días caminando', medida: 'protocolo', protocolo: 'caminar', objetivo: 14, desde: await mas(F.hoy, -3), hasta: await mas(F.hoy, 10) });
await su();
for (const d of [-5, -3, -1, 0, 1]) await q('insert into public.protocolos_hechos (atleta_id, protocolo, fecha) values ($1, $2, $3::date + $4::integer)', [A.a, 'caminar', F.hoy, d]);
await q('insert into public.protocolos_hechos (atleta_id, protocolo, fecha) values ($1, $2, $3)', [A.a, 'movilidad', F.hoy]);
let pr = await progreso(C.u, rp);
check(pr.find((x) => x.perfil_id === A.u)?.hechas === 3, 'cuenta los días marcados de ese protocolo, dentro del reto y hasta hoy (ni otros protocolos ni mañana)');
const rt = await reto({ titulo: 'La semana de la técnica', medida: 'tecnica', objetivo: 1, desde: F.lunes, hasta: await mas(F.lunes, 6) });
await su();
const v1 = (await q(`insert into public.archivos (atleta_id, tipo, ruta, fecha) values ($1::uuid, 'video_tecnica', $1::text || '/1.mp4', $2) returning id`, [B.a, F.lunes]))[0].id;
await q(`insert into public.archivos (atleta_id, tipo, ruta, fecha, angulo_de) values ($1::uuid, 'video_tecnica', $1::text || '/2.mp4', $2, $3)`, [B.a, F.lunes, v1]);
await q(`insert into public.archivos (atleta_id, tipo, ruta, fecha) values ($1::uuid, 'video_tecnica', $1::text || '/3.mp4', $2)`, [B.a, await mas(F.lunes, -1)]);
await q(`insert into public.archivos (atleta_id, tipo, ruta, fecha) values ($1::uuid, 'foto_progreso', $1::text || '/4.jpg', $2)`, [B.a, F.lunes]);
pr = await progreso(A.u, rt);
check(pr.find((x) => x.perfil_id === B.u)?.hechas === 1 && pr.find((x) => x.perfil_id === A.u)?.hechas === 0, 'cuenta los vídeos de técnica de esa semana (el segundo ángulo y las fotos no)');
await como(A.u);
check(/permission denied|not allowed/.test(await motivo('select * from public.archivos')) || (await q('select * from public.archivos')).every((x) => x.atleta_id === A.a), 'los vídeos no se enseñan: cada uno ve solo los suyos');

console.log('\nMensajes por el camino');
const ri = await reto({ titulo: 'Seis sesiones', objetivo: 6 });
await como(A.u);
check(/Solo el coach/.test(await motivo('select public.comunidad_reto_mensaje_poner($1, 50, $2)', [ri, '¡Mitad!'])), 'un atleta no deja mensajes');
await como(coach, 'aal2');
check(/25, al 50 o al 75/.test(await motivo('select public.comunidad_reto_mensaje_poner($1, 30, $2)', [ri, 'Hola'])) && /entre 3 y 280/.test(await motivo('select public.comunidad_reto_mensaje_poner($1, 50, $2)', [ri, 'x'.repeat(281)])),
  'solo al 25, al 50 o al 75 %, y de 3 a 280 letras');
for (const [p, t] of [[25, 'Ya has empezado'], [50, '¡A mitad de camino!'], [75, 'Ya casi']]) await q('select public.comunidad_reto_mensaje_poner($1, $2, $3)', [ri, p, t]);
let ms = await q('select porcentaje, texto, abierto from public.comunidad_reto_mensajes() where reto_id = $1', [ri]);
check(ms.length === 3 && ms.every((m) => m.texto && m.abierto === null), 'el coach los ve todos, con su texto');
await como(A.u);
ms = await q('select porcentaje, texto, abierto from public.comunidad_reto_mensajes() where reto_id = $1 order by porcentaje', [ri]);
check(ms[0].abierto && ms[1].abierto && ms[1].texto === '¡A mitad de camino!' && !ms[2].abierto && ms[2].texto === null, 'Ana (4 de 6) abre los del 25 y el 50 %; el del 75 %, sin su texto');
await como(B.u);
ms = await q('select porcentaje, texto, abierto from public.comunidad_reto_mensajes() where reto_id = $1 order by porcentaje', [ri]);
check(ms.length === 3 && ms.every((m) => m.abierto === false && m.texto === null), 'Bea (1 de 6) aún no abre ninguno: sabe que hay tres esperando');
await como(D.u);
check((await q('select * from public.comunidad_reto_mensajes()')).length === 0, 'quien no está en la comunidad, nada');
const re = await reto({ titulo: 'Entre todos', modo: 'equipo', objetivo: 10 });
await como(coach, 'aal2');
await q('select public.comunidad_reto_mensaje_poner($1, 50, $2)', [re, 'Medio camino entre todos']);
await como(C.u);
ms = await q('select texto, abierto from public.comunidad_reto_mensajes() where reto_id = $1', [re]);
check(ms[0].abierto === true && ms[0].texto === 'Medio camino entre todos', 'entre todos cuenta el total (5 de 10): también lo abre Carla, que no lleva nada');
await como(coach, 'aal2');
await q('select public.comunidad_reto_mensaje_poner($1, 50, $2)', [re, '   ']);
check((await q('select * from public.comunidad_reto_mensajes() where reto_id = $1', [re])).length === 0, 'vacío, se quita');

console.log('\nClubes de hitos');
await como(A.u);
check(/Solo el coach/.test(await motivo(`select public.comunidad_club_crear('Mi club', 'propio')`)), 'un atleta no crea clubes');
await como(coach, 'aal2');
check(/de 1 a 5000 sesiones/.test(await motivo(`select public.comunidad_club_crear('Muchas', 'sesiones', 0)`)) && /no existe/.test(await motivo(`select public.comunidad_club_crear('Kilos', 'kilos', 100)`)), 'la cifra y el tipo, comprobados');
const cDom = await r1(`select public.comunidad_club_crear('Primera dominada', 'propio', 99) r`);
const cSes = await r1(`select public.comunidad_club_crear('Tres sesiones', 'sesiones', 3) r`);
const cSem = await r1(`select public.comunidad_club_crear('Una semana completa', 'semanas', 1) r`);
const cMes = await r1(`select public.comunidad_club_crear('Un año en el equipo', 'meses', 12) r`);
await su();
check((await q('select meta from public.comunidad_clubes where id = $1', [cDom]))[0].meta === null, 'en un club propio no hay cifra');
await q(`update public.atletas set fecha_alta = fbe_privado.comunidad_hoy() - interval '14 months' where id = $1`, [A.a]);
await q('update public.comunidad_miembros set sin_ranking = true where perfil_id = $1', [B.u]);
await semana(B, L2, 2, 2);   // Bea ya tiene 3 sesiones y una semana completa, pero no sale en el ranking
const clubes = async (uid) => { await como(uid, uid === coach ? 'aal2' : 'aal1'); return Object.fromEntries((await q('select * from public.comunidad_clubes()')).map((c) => [c.id, c])); };
let k = await clubes(C.u);
const nombres = (c) => c.personas.map((x) => x.nombre);
check(nombres(k[cSes]).join() === 'Ana L.' && nombres(k[cSem]).join() === 'Ana L.' && nombres(k[cMes]).join() === 'Ana L.', 'se llenan solos: Ana, con 4 sesiones, 2 semanas completas y 14 meses en el equipo');
check(k[cSes].mio === false && k[cSes].mi_valor === 0 && k[cDom].mi_valor === null && k[cDom].n === 0, 'Carla ve lo que lleva (0 sesiones); en el propio, nada que contar');
k = await clubes(B.u);
check(nombres(k[cSes]).includes('Bea R.') && k[cSes].mio === true && k[cSes].mi_valor === 3, 'Bea, que no sale en el ranking, se ve a sí misma');
k = await clubes(coach);
check(nombres(k[cSes]).join() === 'Ana L.,Bea R.' && k[cSes].mi_valor === null, 'y el coach la ve');
await como(A.u);
check(/se entra solo/.test(await motivo('select public.comunidad_club_entrar($1)', [cSes])), 'en los que se llenan solos no se entra a mano');
await q('select public.comunidad_club_entrar($1)', [cDom]);
await q('select public.comunidad_club_entrar($1)', [cDom]);
k = await clubes(C.u);
check(k[cDom].n === 1 && k[cDom].personas[0].nombre === 'Ana L.' && k[cDom].personas[0].desde, 'Ana entra en «Primera dominada» (con la fecha; dos veces cuenta una)');
await como(C.u);
check(/Solo el coach saca/.test(await motivo('select public.comunidad_club_salir($1, $2)', [cDom, A.u])), 'Carla no saca a nadie');
await como(coach, 'aal2');
await q('select public.comunidad_club_salir($1, $2)', [cDom, A.u]);
check((await clubes(A.u))[cDom].n === 0, 'el coach sí');
await como(A.u);
await q('select public.comunidad_club_entrar($1)', [cDom]);
const datos = await r1('select public.comunidad_mis_datos_145() r');
check(datos.clubes.length === 1 && datos.clubes[0].club === 'Primera dominada', '«Descargar mis datos» lleva sus clubes');
await q('select public.comunidad_salir(false)');
await su();
check((await q('select * from public.comunidad_club_miembros where perfil_id = $1', [A.u])).length === 0, 'al salir de la comunidad, sale de los clubes propios');
await como(D.u);
check((await q('select * from public.comunidad_clubes()')).length === 0 && /tienes que estar en la comunidad/.test(await motivo('select public.comunidad_club_entrar($1)', [cDom])), 'quien no está en la comunidad no ve ni entra');
await como(coach, 'aal2');
for (let i = 0; i < 8; i++) await q(`select public.comunidad_club_crear($1, 'propio')`, [`Club ${i}`]);
check(/Ya hay 12 clubes/.test(await motivo(`select public.comunidad_club_crear('Uno más', 'propio')`)), 'como mucho 12 clubes');
await q('select public.comunidad_club_borrar($1)', [cDom]);
await su();
check((await q('select * from public.comunidad_clubes where id = $1', [cDom])).length === 0, 'el coach borra un club');
check((await r1('select public.comunidad_145() r')) === true, 'la sonda');

console.log('\nLo puro (logica/comunidad-145.js)');
check(L.PROTOCOLOS_RETO.length === 6 && L.nombreProtocolo('caminar') === 'Caminar cada día' && !L.protocoloDeReto('alcohol-sueno'), 'los protocolos de un reto, con su nombre del catálogo');
check(retoMaximo('individual', 'protocolo') === 366 && retoMaximo('equipo', 'tecnica') === 1000 && unidadReto('protocolo', 1) === 'día' && unidadReto('tecnica', 3) === 'vídeos', 'el máximo y la unidad, como la base');
const pt = L.plantillaReto145('semana_tecnica', '2026-12-23');
check(pt.desde === '2026-12-21' && pt.hasta === '2026-12-27' && pt.medida === 'tecnica' && pt.objetivo === 1, '«La semana de la técnica», de lunes a domingo');
const pl = L.plantillaReto145('luz_14', '2026-12-23');
check(pl.protocolo === 'luz-manana' && pl.hasta === '2027-01-05' && pl.objetivo === 14, '«14 días de luz por la mañana», desde hoy');
check(L.textoPunto(50) === 'A mitad de camino' && L.textoPunto(75) === 'Al 75 %' && L.textoCerrado(25) === 'Al 25 %, un mensaje de tu coach', 'los puntos del camino');
check(L.comoSeEntra({ tipo: 'sesiones', meta: 100 }) === 'Entra solo quien llega a 100 sesiones.' && L.comoSeEntra({ tipo: 'meses', meta: 12 }) === 'Entra solo quien lleva un año en el equipo.'
  && L.comoSeEntra({ tipo: 'propio' }) === 'Entra quien dice que lo ha conseguido.', 'cómo se entra en cada club');
check(L.faltaClub({ tipo: 'sesiones', meta: 10, mi_valor: 9, mio: false }) === 'Te falta 1 sesión.' && L.faltaClub({ tipo: 'semanas', meta: 4, mi_valor: 1 }) === 'Te faltan 3 semanas completas.'
  && L.faltaClub({ tipo: 'meses', meta: 12, mi_valor: 14, mio: true }) === 'Ya estás dentro.' && L.faltaClub({ tipo: 'propio' }) === '', 'lo que te falta');
check(L.nombresClub([{ nombre: 'Ana L.' }]) === 'Ana L.' && L.nombresClub([{ nombre: 'A' }, { nombre: 'B' }]) === 'A y B' && L.nombresClub(['A', 'B', 'C', 'D', 'E', 'F'].map((nombre) => ({ nombre }))) === 'A, B, C, D y 2 más', 'los nombres, cortos');

console.log('\nEn la demo y la app');
const b5 = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
const api5 = crearApi(b5);
const c5 = comunidad1219(api5, b5);
const error = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };
await b5.auth.entrar('ruben@fbe.demo', 'demo');
check(await c5.con145() === true && await api5.versionLegal() === '2026-12.71', 'la demo tiene la 145 (y la política 2026-12.71)');
let retos5 = await api5.retosComunidad();
const tec = retos5.find((r) => r.titulo === 'La semana de la técnica');
check(tec?.medida === 'tecnica' && tec.progreso.length > 0, 'Rubén ve «La semana de la técnica»');
let msj = await c5.mensajesRetos();
check(msj.length === 3 && msj.some((m) => m.abierto && m.texto) && msj.every((m) => m.abierto || m.texto === null), 'los mensajes del reto de constancia: los abiertos, con texto; los otros, sin él');
check(/Solo el coach/.test(await error(() => c5.ponerMensajeReto(msj[0].reto_id, 50, 'Hola'))) && /Solo el coach/.test(await error(() => c5.crearClub({ titulo: 'Mío', tipo: 'propio' }))), 'un atleta no deja mensajes ni crea clubes');
let cl = await c5.clubes();
const dom = cl.find((c) => c.titulo === 'Primera dominada');
check(cl.length === 3 && dom.n === 1 && dom.personas[0].nombre === 'Carlos V.' && !dom.mio, 'tres clubes; en «Primera dominada», Carlos');
await c5.entrarClub(dom.id);
cl = await c5.clubes();
check(cl.find((c) => c.id === dom.id).mio && cl.find((c) => c.id === dom.id).n === 2, 'Rubén entra en «Primera dominada»');
check(/se entra solo/.test(await error(() => c5.entrarClub(cl.find((c) => c.tipo === 'sesiones').id))), 'en los que se llenan solos no se entra a mano');
const yo5 = (await b5.select('atletas', {})).find((a) => a.email === 'ruben@fbe.demo') || (await b5.select('atletas', {}))[0];
const datos5 = await api5.exportar(yo5.id);
check((datos5.comunidad?.clubes || []).some((x) => x.club === 'Primera dominada'), '«Descargar mis datos» lleva el club');
await c5.salirClub(dom.id);
check(!(await c5.clubes()).find((c) => c.id === dom.id).mio, 'y sale cuando quiere');
await b5.auth.entrar('pelayo@fbe.demo', 'demo');
check(await error(() => api5.guardarReto({ titulo: 'Sin protocolo', desde: '2026-12-21', hasta: '2026-12-27', objetivo: 5, medida: 'protocolo', protocolo: 'proteina' })) === 'Elige el protocolo del reto.', 'el coach: un protocolo que no vale, no');
const g5 = await api5.guardarReto({ titulo: '7 días caminando', desde: '2026-12-21', hasta: '2026-12-27', objetivo: 7, medida: 'protocolo', protocolo: 'caminar' });
check(g5?.protocolo === 'caminar' && g5.medida === 'protocolo', 'crea un reto de «Caminar cada día»');
await c5.ponerMensajeReto(g5.id, 50, '¡Mitad de la semana!');
msj = await c5.mensajesRetos();
check(msj.some((m) => m.reto_id === g5.id && m.texto === '¡Mitad de la semana!' && m.abierto === null), 'y le deja un mensaje a mitad de camino');
const id5 = await c5.crearClub({ titulo: 'Veinte sesiones', tipo: 'sesiones', meta: 20 });
check(!!id5 && (await c5.clubes()).some((c) => c.titulo === 'Veinte sesiones'), 'crea un club de 20 sesiones');
check(/de 1 a 120 meses/.test(await error(() => c5.crearClub({ titulo: 'Diez años', tipo: 'meses', meta: 121 }))), 'como mucho 120 meses');

console.log('\nLa política');
const med = (PRIVACIDAD.find((x) => /La comunidad, a tu medida/.test(x[0])) || [])[1] || '';
check(legal.VERSION_LEGAL === '2026-12.71' && legal.VERSION_LEGAL_SIN_145 === '2026-12.70' && /cuántos vídeos has mandado a tu coach/.test(med) && /En los clubes del equipo sales con tu nombre/.test(med)
  && med.indexOf('clubes del equipo') < med.indexOf('Todo esto va en «Descargar mis datos»') && PN.NOVEDADES_PRIVACIDAD[0][3] === '2026-12.71' && PN.NOVEDADES_PRIVACIDAD[0][2].length <= 260,
  'la política 2026-12.71, con su párrafo y su novedad corta');

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
