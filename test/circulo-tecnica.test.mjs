// Los vídeos que cierran el círculo (2/1/2027, migración 165): logica/circulo-tecnica.js, datos/api-circulo.js y la base
// (permisos, lo que lee el atleta y que decir cómo va no avisa dos veces).   node test/circulo-tecnica.test.mjs
import { readFileSync } from 'node:fs';
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { AVISO_165, circuloDe, guardarEstado, hay165, paraSesion } from '../web/src/datos/api-circulo.js';
import { ESTADOS, MAX_CITA, NOMBRE_ESTADO, citaDe, esDeFabrica, estadosPara, grabarEnSesion, queGrabar, resumenCirculo, textoDe, vecesIgual } from '../web/src/logica/circulo-tecnica.js';
import { hoyISO, sumarDias } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lanza = async (fn) => { try { await fn(); return null; } catch (e) { return e.message || 'error'; } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('Las reglas');
check(ESTADOS.every((e) => NOMBRE_ESTADO[e]) && igual(estadosPara({ texto: 'Baja más', estado: null }), ['corregido', 'mejor', 'igual']) && igual(estadosPara({ texto: 'Baja más', estado: 'igual' }), ['corregido', 'mejor', 'igual']) && [null, { texto: 'Muy bien', estado: 'corregido' }, { texto: null, estado: null }].every((x) => igual(estadosPara(x), ['bien', 'corregir'])), 'cada estado tiene su nombre; si quedaba algo por corregir hay tres y, si no, dos');
check(citaDe('[0:12] Baja un poco más.\n0:15 Y la rodilla hacia fuera') === 'Baja un poco más. Y la rodilla hacia fuera', 'la cita va en una línea y sin los momentos del vídeo');
check(citaDe(textoDe('igual', 'Baja un poco más')) === 'Baja un poco más' && citaDe(textoDe('mejor', 'Baja un poco más')) === 'Baja un poco más', 'si la vez anterior ya era una cita, queda lo de dentro: no se encadenan');
check([...citaDe('a'.repeat(400))].length === MAX_CITA && citaDe(null) === '', 'una corrección larga se corta');
check(textoDe('igual') === 'Sigue igual que la última vez.' && textoDe('igual', 'Baja más').includes('«Baja más»') && textoDe('corregir', 'x') === '', 'las respuestas ya escritas; «Por corregir» no escribe nada: lo dice el coach');
check(esDeFabrica('') && esDeFabrica(textoDe('mejor', 'Baja más'), 'Baja más') && !esDeFabrica('Muy bien, sigue así', 'Baja más'), 'al cambiar de estado se cambia la respuesta ya escrita, nunca lo que haya escrito el coach');
check(vecesIgual('igual', [{ estado: 'igual' }, { estado: 'igual' }, { estado: 'mejor' }, { estado: 'igual' }]) === 3 && vecesIgual('igual', [{ estado: null }]) === 1 && vecesIgual('mejor', [{ estado: 'igual' }]) === 0, 'cuenta los vídeos seguidos sin cambio');

const H = '2027-02-20', hace = (n) => sumarDias(H, -n);
check(queGrabar({ ultimo: { fecha: hace(7), estado: 'igual' }, hoy: H }) === 'pendiente' && queGrabar({ ultimo: { fecha: hace(40), estado: 'mejor' }, hoy: H }) === 'pendiente' && queGrabar({ ultimo: { fecha: hace(7), estado: 'corregir' }, hoy: H }) === 'pendiente', 'lo que quedaba por corregir, se graba');
check(queGrabar({ ultimo: { fecha: hace(27), estado: 'corregido' }, hoy: H }) === 'bien' && queGrabar({ ultimo: { fecha: hace(28), estado: 'bien' }, hoy: H }) === 'repaso', 'lo que ya hace bien, una vez al mes');
check(queGrabar({ ultimo: { fecha: hace(7), estado: null }, graba: true, hoy: H }) === null, 'si el coach no ha dicho cómo va, la app no dice nada');
check(queGrabar({ nuevo: true, graba: true, hoy: H }) === 'nuevo' && queGrabar({ nuevo: true, graba: false, hoy: H }) === null && queGrabar({ nuevo: false, graba: true, hoy: H }) === null, 'un ejercicio nuevo, solo a quien ya manda vídeos');
{
  const de = { a: { fecha: hace(40), estado: 'bien' }, b: { fecha: hace(7), estado: 'igual' }, c: { fecha: hace(50), estado: 'corregido' }, d: { fecha: hace(3), estado: 'bien' }, e: { fecha: hace(60), estado: 'bien' } };
  const g = grabarEnSesion({ ejercicios: [...'abcdef'].map((id) => ({ id, nuevo: id === 'f' })).concat({ id: 'g', nuevo: true }), de, graba: true, hoy: H });
  check(g.b.que === 'pendiente' && g.a.que === 'repaso' && g.c.que === 'repaso' && !g.e && !g.f && g.d.que === 'bien' && !g.d.toca, 'en una sesión, como mucho tres que grabar: primero lo pendiente');
  const todo = grabarEnSesion({ ejercicios: [...'wxyz'].map((id) => ({ id })), de: Object.fromEntries([...'wxyz'].map((id) => [id, { fecha: hace(7), estado: 'igual' }])), hoy: H });
  check(Object.values(todo).filter((x) => x.toca).length === 4, 'lo pendiente sale siempre, aunque sean más');
  const nuevos = grabarEnSesion({ ejercicios: [{ id: 'f', nuevo: true }, { id: 'g', nuevo: true }], graba: true, hoy: H });
  check(nuevos.f?.que === 'nuevo' && !nuevos.g, 'y un ejercicio nuevo por sesión');
}
check(igual(resumenCirculo([{ nombre: 'A', videos: [{ revision: null }, { revision: { estado: 'bien' } }] }, { nombre: 'B', videos: [{ revision: { estado: 'igual' } }, { revision: { estado: 'bien' } }] }, { nombre: 'C', videos: [{}] }]), { bien: ['A'], abiertos: ['B'] }), '«Mi técnica»: lo que ya hace bien y lo que queda, por lo último que dijo el coach');

async function conBase(nombre, b, { ana, ej, entrarCoach, entrarAna, avisos }) {
  console.log(`\n${nombre}`);
  const api = crearApi(b), hoy = hoyISO();
  await entrarCoach();
  check(await hay165(b) === true, 'la app sabe que la base tiene la 165');
  const vids = (await b.select('archivos', { eq: { atleta_id: ana, ejercicio_id: ej, tipo: 'video_tecnica' }, order: [['fecha', 'asc']] }));
  const [v1, v2] = vids;
  const c0 = await circuloDe(api, b, v1);
  check(c0.estado === null && !c0.anteriores.length, 'el primero no tiene nada antes');
  await api.comentar({ atletaId: ana, archivoId: v1.id, texto: '[0:03] Baja un poco más', autor: 'coach' });
  const a0 = await avisos();
  await guardarEstado(b, v1, 'corregir');
  const c1 = await circuloDe(api, b, v2);
  check(c1.estado === null && c1.anteriores[0].id === v1.id && c1.anteriores[0].estado === 'corregir' && /Baja un poco/.test(c1.anteriores[0].texto), 'en el siguiente ve lo que le dijo y cómo iba');
  await guardarEstado(b, v2, 'igual');
  check((await circuloDe(api, b, v2)).estado === 'igual', 'dice cómo va y se guarda');
  const r2 = await api.revisionVideo(v2.id);
  check(!r2.corregido_el && await avisos() === a0, 'decirlo no cuenta como corregir ni avisa: avisa su respuesta');
  check(!!(await lanza(() => guardarEstado(b, v2, 'regular'))) && !!(await lanza(() => b.upsert('video_revisiones', [{ archivo_id: v2.id, atleta_id: ana, estado: 'regular' }], 'archivo_id'))), 'otro estado no vale, ni en la app ni en la base');
  await api.guardarRevision(v2, { puntuacion: 3 });
  check((await api.revisionVideo(v2.id)).estado === 'igual' && (await api.revisionVideo(v2.id)).puntuacion === 3, 'poner la nota después no lo borra');

  await entrarAna();
  let s = await paraSesion(api, b, ana, [{ id: ej }], hoy);
  check(s[ej]?.que === 'pendiente' && s[ej].toca, 'el atleta ve que hoy toca grabarlo');
  check(!!(await lanza(() => guardarEstado(b, v2, 'corregido'))) || (await api.revisionVideo(v2.id)).estado === 'igual', 'el atleta no puede cambiarlo');
  await entrarCoach();
  await guardarEstado(b, v2, 'corregido');
  await entrarAna();
  s = await paraSesion(api, b, ana, [{ id: ej }], hoy);
  check(s[ej]?.que === 'bien' && !s[ej].toca, 'y, cuando está corregido, que no hace falta');
  await entrarCoach();
  await guardarEstado(b, v2, null);
  check((await api.revisionVideo(v2.id)).estado == null, 'se puede quitar');
}

{
  const db = await crearPglite();
  const b = crearBackendPglite(db), api = crearApi(b);
  await b.auth.registrar('coach@fbe.test', 'contraseña-coach', 'Coach');
  await b.sql(`update perfiles set rol = 'coach' where id = $1`, [b.auth.sesion().user.id]);
  const a = await api.crearAtleta({ nombre: 'Ana', email: 'ana@test' });
  const ej = await api.crear('ejercicios', { nombre: 'Sentadilla', grupos_musculares: ['cuadriceps'] });
  const codigo = await api.crearInvitacion(a.id);
  await b.auth.registrar('ana@test', 'contraseña-ana-1', 'Ana');
  await api.canjearCodigo(codigo);
  await b.sql(`update atletas set estado = 'activo' where id = $1`, [a.id]);
  const hoy = hoyISO();
  for (const n of [14, 7]) await b.sql(`insert into archivos (atleta_id, tipo, ruta, fecha, ejercicio_id, subido_por, creado_en, mime) values ($1, 'video_tecnica', $2, $3, $4, 'atleta', $5, 'video/mp4')`, [a.id, `${a.id}/v${n}.mp4`, sumarDias(hoy, -n), ej.id, `${sumarDias(hoy, -n)}T10:00:00Z`]);
  await conBase('En la base de verdad', b, { ana: a.id, ej: ej.id, entrarCoach: () => b.auth.entrar('coach@fbe.test', 'contraseña-coach'), entrarAna: () => b.auth.entrar('ana@test', 'contraseña-ana-1'),
    avisos: async () => Number((await b.sql(`select count(*) n from notificaciones where tipo like 'video%'`))[0].n) });
  const M = readFileSync(new URL('../supabase/migraciones/165_circulo_tecnica.sql', import.meta.url), 'utf8');
  const acl = async () => (await db.query(`select proacl::text a, prosecdef d, proconfig::text c from pg_proc where proname = 'video_correcciones'`)).rows;
  const p = await acl();
  await db.exec('reset role'); await db.exec('delete from public.fbe_migraciones where numero > 165;'); await db.exec(M); await db.exec(M.replace(/\n/g, '\r\n'));
  check(p.length === 1 && igual(await acl(), p) && p[0].d && !/(^|[{,])=X/.test(p[0].a) && !/anon=/.test(p[0].a) && /authenticated=X/.test(p[0].a), 'repetir la 165 no cambia nada; la función sigue con sus permisos (sin anónimos)');
}
{
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  const api = crearApi(b);
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  const ana = (await api.atletas()).find((a) => /^Ana/.test(a.nombre));
  const ej = (await api.biblioteca())[3], hoy = hoyISO();
  await b.insert('archivos', [14, 7].map((n) => ({ atleta_id: ana.id, tipo: 'video_tecnica', ruta: `${ana.id}/v${n}.mp4`, fecha: sumarDias(hoy, -n), ejercicio_id: ej.id, creado_en: `${sumarDias(hoy, -n)}T10:00:00.000Z`, mime: 'video/mp4' })));
  await conBase('En la demo, igual', b, { ana: ana.id, ej: ej.id, entrarCoach: () => b.auth.entrar('pelayo@fbe.demo', 'demo'), entrarAna: () => b.auth.entrar('ana@fbe.demo', 'demo'), avisos: async () => 0 });
  // Una base que aún no tiene la 165: no sale nada y guardar lo dice
  const sin = Object.assign(Object.create(b), { select: async (t, f) => { if (t === 'video_revisiones' && /estado/.test(f?.cols || '')) { const e = new Error('column video_revisiones.estado does not exist'); e.code = '42703'; throw e; } return b.select(t, f); } });
  check(await hay165(sin) === false && await lanza(() => guardarEstado(sin, { id: 'x', atleta_id: 'y' }, 'mejor')) === AVISO_165, 'sin la migración 165 los botones no salen');
  let red = true;
  const sinRed = Object.assign(Object.create(b), { select: async (t, f) => { if (red) throw new Error('Failed to fetch'); return b.select(t, f); } });
  const r1 = await hay165(sinRed); red = false;
  check(r1 === null && await hay165(sinRed) === true, 'sin conexión no se da por hecho: se vuelve a mirar');
}
console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
