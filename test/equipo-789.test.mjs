// (27/12/2026) Las tres de FBE Equipo, lo puro y contra la demo: la revisión por excepción (logica/revision-grupo.js), qué le ha
// funcionado a cada uno (logica/que-funciona.js) y preparar una fecha (logica/preparar-fecha.js).
//   node test/equipo-789.test.mjs
import * as G from '../web/src/logica/revision-grupo.js';
import * as F from '../web/src/logica/que-funciona.js';
import * as P from '../web/src/logica/preparar-fecha.js';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { fechaMadrid, hoyISO, lunesDe, sumarDias } from '../web/src/logica/fechas.js';
import { leerNorma, guardarNorma, extrasGrupo, borradoresDe, aprobarGrupo, deshacerGrupo, hay159 } from '../web/src/datos/api-revision-grupo.js';
import { funcionaDe, funcionaEquipo } from '../web/src/datos/api-que-funciona.js';
import { crearCamino, leerPrueba, guardarPrueba, basicosDe } from '../web/src/datos/api-prueba.js';
import { planDe } from '../web/src/datos/api-plan.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.stack); process.exit(1); });
const almacen = new Map();
globalThis.localStorage ||= { getItem: (k) => almacen.get(k) ?? null, setItem: (k, v) => almacen.set(k, String(v)), removeItem: (k) => almacen.delete(k) };

console.log('Revisión por excepción: qué es «sin novedad»');
const L = '2026-12-21';
const f = (id, x = {}) => ({ atleta_id: id, nombre: id, estado: 'activo', servicio: 'completo', sesiones: { completadas: 3, total: 3 }, checkin: true, molestia: 0, videos: 0, mensajes: 0, alertas: [], hecha: false, historial: [], notaAnterior: '', progreso: { rojos: 0, ambar: 0, semaforo: {} }, ...x });
const M = (x, norma = G.NORMAS.normal, extra = null) => G.motivos(f('A', x), norma, { lunes: L, extra }).map((m) => m.clave).join();
check(M({}) === '', 'quien lo cumple todo no tiene motivos');
check(M({ sesiones: { completadas: 2, total: 3 } }) === 'sesiones' && M({ sesiones: { completadas: 2, total: 3 } }, G.NORMAS.amplia) === '' && M({ sesiones: { completadas: 1, total: 3 } }, G.NORMAS.amplia) === 'sesiones', 'las sesiones: todas o, con la amplia, le puede faltar una');
check(M({ sesiones: { completadas: 0, total: 0 } }) === 'sesiones' && M({ sesiones: { completadas: 0, total: 0 }, servicio: 'nutricion' }) === '', 'sin sesiones esa semana es una novedad, salvo que solo lleve nutrición');
check(M({ checkin: false }) === 'checkin' && M({ checkin: false }, G.NORMAS.amplia) === '' && M({ checkin: false, servicio: 'nutricion' }) === '', 'sin check-in');
check(M({}, G.NORMAS.normal, { checkin: { energia: 2, recuperacion: 4, motivacion: 1 } }) === 'bajo' && /energía 2 de 5 y motivación 1 de 5/.test(G.motivos(f('A'), G.NORMAS.normal, { lunes: L, extra: { checkin: { energia: 2, motivacion: 1 } } })[0].texto) && M({}, G.NORMAS.normal, { checkin: { energia: 3 } }) === '', 'algo bajo en el check-in, y dice qué');
check(M({ molestia: 2 }) === 'molestia' && M({ molestia: 1 }) === '' && M({ mensajes: 1, videos: 2 }) === 'pendiente,pendiente', 'molestias, mensajes y vídeos');
check(M({ alertas: [{ tipo: 'sin_entrenar', nivel: 'aviso', texto: 'x' }] }) === 'avisos' && M({ alertas: [{ tipo: 'habitos', nivel: 'info', texto: 'x' }] }) === '' && M({ alertas: [{ tipo: 'cuestionario', nivel: 'info', texto: 'x' }] }) === 'avisos'
  && M({ alertas: [{ tipo: 'programar', nivel: 'aviso', texto: 'Programa la semana 5' }, { tipo: 'publicar', nivel: 'aviso', texto: 'x' }] }) === '', 'los avisos del panel cuentan; lo que es trabajo del coach (programar, publicar), no; lo de salud del cuestionario, siempre');
check(M({ notaAnterior: 'preguntar por el hombro' }) === 'nota' && M({ estadoRevision: 'esperando' }) === 'a_medias', 'una nota de la semana pasada o una revisión a medias');
check(M({ progreso: { rojos: 1, ambar: 0, semaforo: { peso: 'rojo' } } }) === 'progreso' && M({ progreso: { rojos: 0, ambar: 1, semaforo: { comida: 'ambar' } } }) === '' && M({ progreso: { rojos: 0, ambar: 1, semaforo: { comida: 'ambar' } } }, G.NORMAS.estricta) === 'progreso'
  && G.motivos(f('A', { progreso: { rojos: 2, ambar: 0, semaforo: { peso: 'rojo', descanso: 'rojo' } } }), G.NORMAS.normal, { lunes: L })[0].texto === 'En rojo: el peso y el descanso', 'el progreso: nada en rojo o, con la estricta, tampoco en amarillo');
check(M({}, G.NORMAS.normal, { semanasFecha: 3, que: 'el campeonato' }) === 'fecha' && M({}, G.NORMAS.normal, { semanasFecha: 4 }) === '' && M({}, G.NORMAS.normal, { semanasFecha: null }) === '', 'a tres semanas o menos de su fecha clave, uno a uno');
check(M({}, G.NORMAS.normal, { escrito: [{ donde: 'Check-in', texto: 'todo bien' }] }) === '' && M({}, G.NORMAS.estricta, { escrito: [{ donde: 'Check-in', texto: 'todo bien' }] }) === 'escrito', 'lo que escribe se ve en el grupo; con la estricta, va uno a uno');
const h = (l, enGrupo = true, hecha = true) => ({ lunes: l, hecha, enGrupo });
check(G.semanasEnGrupo([h('2026-12-14'), h('2026-12-07')], L) === 2 && G.semanasEnGrupo([h('2026-12-14', false), h('2026-12-07')], L) === 0 && G.semanasEnGrupo([h('2026-12-07')], L) === 0, 'cuántas semanas seguidas en el grupo (una uno a uno, o sin revisar, corta la cuenta)');
check(M({ historial: [h('2026-12-14'), h('2026-12-07')] }) === 'seguidas' && M({ historial: [h('2026-12-14')] }) === '' && M({ historial: [h('2026-12-14'), h('2026-12-07')] }, { ...G.NORMAS.normal, seguidas: 0 }) === '', 'dos semanas en el grupo; a la tercera, uno a uno');
{
  const n = G.normaLimpia({ sesiones: 'cualquiera', checkin: 'no', seguidas: 0, progreso: 'da_igual', siempre: ['A', 'A', { x: 1 }, 'b'.repeat(60)], raro: 1 });
  check(n.sesiones === 'todas' && n.checkin === true && n.seguidas === 0 && n.progreso === 'da_igual' && n.siempre.join() === 'A' && !('raro' in n) && G.normaLimpia(null).seguidas === 2, 'lo guardado se limpia: lo que no vale, como en la normal');
  check(G.cualNorma(G.NORMAS.estricta) === 'estricta' && G.cualNorma({ ...G.NORMAS.normal, seguidas: 3 }) === null && G.cualNorma(null) === 'normal', 'sabe si es una de las tres o va a su medida');
  const r = G.repartirGrupo([f('Zoe'), f('Ana'), f('Beto', { molestia: 3, mensajes: 1 }), f('Carla', { mensajes: 1 }), f('Dani', { hecha: true })], { ...G.NORMAS.normal, siempre: [] }, { lunes: L });
  check(r.grupo.map((x) => x.nombre).join() === 'Ana,Zoe' && r.resto.map((x) => x.f.nombre).join() === 'Carla,Beto', 'el reparto: el grupo por nombre; los demás, primero quien menos tiene; los revisados, fuera');
  check(G.repartirGrupo([f('Ana')], { ...G.NORMAS.normal, siempre: ['Ana'] }, { lunes: L }).grupo.length === 0, 'a quien quiere ver siempre, uno a uno aunque vaya perfecto');
}
{
  const p = (x = {}) => ({ ejercicio_id: 'e1', series: 3, reps_min: 6, reps_max: 8, carga_sugerida_kg: 60, ...x });
  check(G.estadoBorrador({ pautas: [p()] }, { pautas: [p()] }) === 'copia' && G.estadoBorrador({ pautas: [p()] }, { pautas: [p({ carga_sugerida_kg: 62.5 })] }) === 'lista' && G.estadoBorrador({ pautas: [p()] }, { pautas: [] }) === 'vacia', 'un borrador vacío o igual que la semana de ahora no se publica en grupo');
}

console.log('\nRevisión por excepción: contra la demo');
const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
const api = crearApi(b);
await b.auth.entrar('pelayo@fbe.demo', 'demo');
check((await hay159(b)) === true, 'la demo ya tiene la 159');
const rv = await api.revisionSemanal(fechaMadrid());
{
  const n = await guardarNorma(b, { ...G.NORMAS.amplia, siempre: [] });
  const otra = await leerNorma(b);
  check(G.cualNorma(otra) === 'amplia' && n.sesiones === 'una', 'la norma se guarda y se lee de la base');
  const ex = await extrasGrupo(api, b, rv.filas, rv.lunes);
  check(Object.keys(ex).length === rv.filas.length && Object.values(ex).some((x) => x.escrito.length) && Object.values(ex).some((x) => x.checkin), 'trae lo que ha escrito cada uno y su check-in');
  const bo = await borradoresDe(b, rv.filas, rv.lunes);
  const conBorrador = rv.filas.filter((x) => x.proxima === 'borrador');
  check(Object.keys(bo).length === conBorrador.length && Object.values(bo).every((x) => ['lista', 'vacia', 'copia'].includes(x.estado)), 'y cómo están los borradores de la semana que viene');
  const dos = rv.filas.slice(0, 2), conSemana = rv.filas.find((x) => bo[x.atleta_id]);
  const elegidos = [...new Set([...dos, conSemana].filter(Boolean))];
  const r = await aprobarGrupo(api, b, elegidos, { lunes: rv.lunes, semanas: conSemana ? { [conSemana.atleta_id]: bo[conSemana.atleta_id].semanaId } : {} });
  const v2 = await api.revisionSemanal(fechaMadrid());
  const de = (id) => v2.filas.find((x) => x.atleta_id === id);
  check(r.bien.length === elegidos.length && !r.mal.length && elegidos.every((x) => de(x.atleta_id).hecha && de(x.atleta_id).historial.find((y) => y.lunes === rv.lunes)?.enGrupo), 'quedan revisados y apuntados como «en grupo»');
  check(!conSemana || de(conSemana.atleta_id).proxima === 'publicada', 'la semana preparada se publica solo si se pide');
  const bj = await api.bandeja();
  check(!bj.sesiones.some((x) => elegidos.some((y) => y.atleta_id === (x.atleta?.id || x.atleta_id))) && !bj.checkins.some((x) => elegidos.some((y) => y.atleta_id === (x.atleta?.id || x.atleta_id))), 'y sus sesiones y su check-in salen de «Revisar»');
  await deshacerGrupo(api, b, r.bien, rv.lunes);
  const v3 = await api.revisionSemanal(fechaMadrid());
  check(elegidos.every((x) => { const y = v3.filas.find((z) => z.atleta_id === x.atleta_id); return !y.hecha && y.proxima === x.proxima; }) && (await api.bandeja()).sesiones.length >= bj.sesiones.length, '«Deshacer» lo devuelve todo, también la semana');
}

console.log('\nQué le ha funcionado');
{
  const sem = (n, foco = null) => ({ id: `w${n}`, numero: n, fecha_inicio: sumarDias('2026-09-07', 7 * (n - 1)), foco });
  const semanas = [1, 2, 3, 4, 5, 6].map((n) => sem(n, n === 5 ? 'descarga' : null));
  const sesiones = semanas.map((w) => ({ id: `s${w.numero}`, semana_id: w.id }));
  const serie = (n, id, kg, reps = 5, rpe = 8, grupos = ['pecho', 'triceps']) => ({ sesion_id: `s${n}`, ejercicio_id: id, ejercicio: id, grupos, kg, reps, rpe, fecha: sumarDias('2026-09-07', 7 * (n - 1)) });
  const series = [1, 2, 3, 4, 5, 6].flatMap((n) => [
    ...Array.from({ length: n === 5 ? 1 : 4 }, () => serie(n, 'banca', n === 5 ? 50 : 100 + 2 * n)),
    serie(n, 'remo', 80, 5, 8, ['espalda']), serie(n, 'remo', 80, 5, 8, ['espalda']),
    serie(n, 'curl', 20 - n, 8, 8, ['biceps']), ...(n < 4 ? [serie(n, 'prensa', 200, 8, 8, ['cuadriceps'])] : []),
    serie(n, 'dominadas', 0, 5 + n, 8, ['espalda']),
  ]);
  const r = F.queFunciona({ semanas, sesiones, series });
  const e = Object.fromEntries(r.ejercicios.map((x) => [x.nombre, x]));
  check(e.banca.clase === 'sube' && e.remo.clase === 'igual' && e.curl.clase === 'baja' && e.prensa.clase === null && e.prensa.cambio === null, 'sube, sigue parecido, baja y, con menos de cuatro semanas, no se dice nada');
  check(e.banca.series === 4 && e.banca.semanas === 5 && r.semanas === 5, 'la semana de descarga no cuenta: ni para las series ni para la marca');
  check(e.dominadas.cambio === null && e.dominadas.reps > 3 && e.dominadas.clase === null, 'sin kilos, se dicen las repeticiones que gana, sin juzgar');
  const m = Object.fromEntries(r.musculos.map((x) => [x.grupo, x]));
  check(m.pecho.series === 4 && m.triceps.series === 2 && m.triceps.cambio === null && m.pecho.cambio === e.banca.cambio, 'por músculo: el principal cuenta 1 y los demás, media; el cambio, de los ejercicios que lo llevan de principal');
  check(F.fraseFunciona(r) === 'De 3 ejercicios con datos, 1 sube, 1 sigue parecido y 1 baja.', 'la frase');
  check(F.claseDe(4) === 'sube' && F.claseDe(3.9) === 'igual' && F.claseDe(-4) === 'baja' && F.claseDe(null) === null && F.UMBRAL === 4, 'el corte está en el 4 %');
  check(F.queFunciona({ semanas, sesiones, series: [] }) === null && F.queFunciona({ semanas: semanas.slice(0, 2), sesiones, series }).ejercicios.every((x) => x.cambio === null), 'sin nada hecho, nada; con dos semanas, sin juicios');
  const pm = F.porMusculo([{ id: 'b2', numero: 2, r }, { id: 'b1', numero: 1, r: { musculos: [{ grupo: 'pecho', series: 9, cambio: 2, clase: 'igual' }] } }]);
  check(pm.find((x) => x.grupo === 'pecho').bloques.map((x) => x.series).join() === '4,9' && !pm.some((x) => x.grupo === 'triceps'), 'este bloque al lado de los de antes');
  const msj = F.mensajeFunciona(r, { nombre: 'Ana López', bloque: 2 });
  check(/^Hola, Ana\. He repasado el bloque 2\./.test(msj) && /banca/.test(msj) && !/curl/.test(msj) && /mantener también/.test(F.mensajeFunciona({ ejercicios: [{ clase: 'igual' }] }, {})) && /No ha sido el mejor/.test(F.mensajeFunciona({ ejercicios: [{ clase: 'baja' }] }, {})), 'el mensaje para el atleta: lo que sube, y si no sube nada, sin adornarlo');
  const eq = F.delEquipo(['A', 'B', 'C'].map((id, i) => ({ atleta_id: id, nombre: id, r: { ejercicios: [{ ejercicio_id: 'x', nombre: 'Banca', cambio: [6, 1, 8][i], series: [4, 2, 5][i], clase: F.claseDe([6, 1, 8][i]) }, ...(i ? [{ ejercicio_id: 'y', nombre: 'Otro', cambio: 5, series: 3, clase: 'sube' }] : [])] } })));
  check(eq.length === 1 && eq[0].suben === 2 && eq[0].n === 3 && eq[0].mediana === 6 && eq[0].seriesSuben === 4.5 && eq[0].seriesResto === 2, 'el equipo: solo lo que comparten tres o más, con la mediana y las series de quien sube y de quien no');
  const ana = (await api.atletas()).find((a) => a.nombre === 'Ana López');
  const bs = await funcionaDe(api, b, ana.id);
  check(bs.length >= 1 && bs[0].r.ejercicios.some((x) => x.cambio != null) && bs.every((x, i) => !i || x.inicio <= bs[i - 1].inicio), 'en la demo, los bloques de Ana con sus ejercicios, del más nuevo al más viejo');
  let pasos = 0;
  const te = await funcionaEquipo(api, b, { alAvanzar: () => { pasos += 1; } });
  check(te.length >= 1 && pasos >= te.length && te.every((x) => x.r.ejercicios.some((y) => y.cambio != null)), 'y el equipo entero, atleta a atleta');
}

console.log('\nPreparar una fecha');
{
  const hoy = '2026-12-27';
  const S = (c) => c.fases.map((x) => x.semanas).join();
  const dia = (d) => new Date(`${d}T12:00:00Z`).getUTCDay();
  const todas = Object.keys(P.CAMINOS).flatMap((t) => Array.from({ length: 400 }, (_, i) => [t, sumarDias(hoy, i + 1)]));
  check(todas.every(([t, d]) => { const c = P.caminoHasta(t, { fecha: d, hoy }); const xs = c.fases; return xs.at(-2).hasta === d && xs[0].desde >= hoy && xs.every((x, i) => x.desde <= x.hasta && (!i || x.desde === sumarDias(xs[i - 1].hasta, 1))); }), 'en cualquier día de los próximos 400, las fases van seguidas, empiezan de hoy en adelante y la de preparar acaba ese día');
  check(todas.every(([t, d]) => { const c = P.caminoHasta(t, { fecha: d, hoy }); return c.semanas < 1 || c.fases.slice(0, -1).every((x) => dia(x.desde) === 1); }), 'y empiezan en lunes');
  check(todas.every(([t, d]) => { const c = P.caminoHasta(t, { fecha: d, hoy }); const u = c.fases.at(-2); const n = (Date.parse(u.hasta) - Date.parse(u.desde)) / 864e5 + 1; return c.semanas < 2 || (n >= 11 && n <= 17); }), 'la última fase dura siempre entre 11 y 17 días, caiga el día que caiga');
  check(S(P.caminoHasta('fuerza', { fecha: '2027-06-19', hoy })) === '8,8,4,2,2' && P.caminoHasta('fuerza', { fecha: '2027-06-19', hoy }).sobra === 3 && P.caminoHasta('fuerza', { fecha: '2027-06-19', hoy }).fases[0].desde === '2027-01-18', 'con tiempo de sobra, las 22 semanas, y dice cuándo empieza');
  check(S(P.caminoHasta('hyrox', { fecha: '2027-05-02', hoy })) === '4,8,4,2,2' && S(P.caminoHasta('oposicion', { fecha: '2027-03-02', hoy })) === '3,4,2,1' && S(P.caminoHasta('fuerza', { fecha: '2027-01-17', hoy })) === '1,2,2', 'con menos, se acorta el principio y nunca el final');
  check(P.caminoHasta('fuerza', { fecha: hoy, hoy }) === null && P.caminoHasta('ajedrez', { fecha: '2027-05-02', hoy }) === null && P.caminoHasta('fuerza', { fecha: '2026-12-28', hoy }).fases.length === 2, 'para hoy o ayer, no; para mañana, solo descansar');
  check(/no da tiempo/.test(P.fraseCamino(P.caminoHasta('fuerza', { fecha: '2027-01-06', hoy }))) && /se acorta/.test(P.fraseCamino(P.caminoHasta('fuerza', { fecha: '2027-02-13', hoy }))) && /empieza el 18\/1/.test(P.fraseCamino(P.caminoHasta('fuerza', { fecha: '2027-06-19', hoy }))), 'y lo dice');
  const d = P.descargaFinal('fuerza', '2027-06-19');
  const de = (t) => d.find((x) => x.titulo.startsWith(t));
  check(de('Último día pesado de sentadilla').desde === '2027-06-09' && de('Último día pesado de sentadilla').hasta === '2027-06-12' && de('Último día pesado de banca').desde === '2027-06-13' && de('Sin entrenar').desde === '2027-06-17' && de('Sin entrenar').hasta === '2027-06-18' && d.every((x) => x.desde <= x.hasta && x.hasta < '2027-06-19'), 'la descarga de fuerza, con sus días: 7-10 antes la sentadilla y el peso muerto, menos de 7 la banca y dos sin entrenar');
  check(P.descargaFinal('hyrox', '2027-05-02').length === 2 && P.descargaFinal('oposicion', '2027-05-05').every((x) => x.desde <= x.hasta), 'la de Hyrox y la de oposición, por semanas');
  const c = P.choques([{ nombre: 'Vieja', desde: '2026-11-01', hasta: '2027-02-01' }, { nombre: 'Dentro', desde: '2027-02-02', hasta: '2027-03-01' }, { nombre: 'Lejos', desde: '2028-01-01', hasta: '2028-02-01' }], P.caminoHasta('fuerza', { fecha: '2027-06-19', hoy }).fases);
  check(c.acortar.length === 1 && c.acortar[0].hasta === '2027-01-17' && c.quitar.map((x) => x.nombre).join() === 'Dentro', 'las fases que ya tenía: la que empieza antes se acorta y la de dentro se cambia');

  check(P.intentosDe(120).join() === '110,115,120' && P.intentosDe(70).join() === '65,67.5,70' && P.intentosDe(182.5).join() === '167.5,175,182.5' && P.intentosDe(8) === null && P.intentosDe('') === null, 'los intentos: 92 %, 96 % y el objetivo, de 2,5 en 2,5');
  check(Array.from({ length: 160 }, (_, i) => 10 + 2.5 * i).every((x) => { const [a, bb, cc] = P.intentosDe(x); return a > 0 && a < bb && bb < cc && cc === x && [a, bb].every((y) => y % 2.5 === 0); }), 'siempre subiendo, con cualquier objetivo');
  check(P.avisosIntentos('sentadilla', [200, 225, 230], 'hombre').length === 1 && !P.avisosIntentos('sentadilla', [200, 220, 230], 'hombre').length && P.avisosIntentos('banca', [60, 65, 70], 'mujer').length === 2 && !P.avisosIntentos('banca', [60, 65, 70], 'hombre').length && !P.avisosIntentos('banca', [60, 90, 95], null).filter((x) => /falla/.test(x)).length, 'avisa de los saltos grandes según el levantamiento y la categoría; sin ella, no se inventa nada');
  check(P.avisosIntentos('muerto', [200, 190, 210], 'hombre').some((x) => /no se puede bajar/.test(x)) && P.avisosIntentos('muerto', [200, 205, 207.5], 'hombre').some((x) => /muy justo/.test(x)), 'y si baja o el primero va muy justo');
  const s = (ejercicio, kg, fecha = '2026-12-20') => ({ ejercicio, kg, reps: 3, rpe: 8, fecha });
  const mr = P.marcasRecientes([s('Sentadilla barra alta', 100), s('Sentadilla búlgara con mancuernas', 200), s('Hack squat', 220), s('Press banca', 80), s('Press inclinado en banca', 120), s('Peso muerto', 150, '2026-06-01'), s('Peso muerto rumano con barra RDL', 160)], hoy);
  check(mr.sentadilla.kg === 100 && mr.banca.kg === 80 && !mr.muerto, 'de su historial, solo los tres levantamientos de verdad y de las ocho últimas semanas');
  check(P.mensajeIntentos({ banca: { i: [65, 67.5, 70] } }, { nombre: 'Ana López', que: 'el campeonato' }).includes('Press banca: 65, 67,5 y 70 kg') && P.mensajeIntentos({}, {}) === '', 'el mensaje con los intentos');

  check(P.leerValor('3:45', 'tiempo') === 225 && P.leerValor('1:02:05', 'tiempo') === 3725 && P.leerValor('8,5', 'tiempo') === 8.5 && P.leerValor('3:75', 'tiempo') === null && P.leerValor('doce', 'reps') === null && P.leerValor('12', 'reps') === 12 && P.leerValor('3:45', 'reps') === null, 'lee los tiempos como 3:45 o en segundos');
  check(P.valorTxt(225, 'tiempo') === '3:45' && P.valorTxt(3725, 'tiempo') === '1:02:05' && P.valorTxt(8.5, 'tiempo') === '8,5 s' && P.valorTxt(12, 'reps') === '12 rep.', 'y los escribe igual');
  const m = (unidad, meta, ...v) => P.comoVa({ unidad, meta, registros: v.map((x, i) => ({ f: `2026-12-0${i + 1}`, v: x })) });
  check(m('tiempo', 210, 240, 225).texto === 'Le sobran 15 s' && m('tiempo', 210, 205).lograda && m('reps', 15, 9).texto === 'Le faltan 6 rep.' && m('reps', 15, 15).texto === 'La tiene, justa' && m('reps', 15).texto === 'Sin marca todavía', 'cuánto le falta, con el tiempo al revés');
  const pl = P.pruebaLimpia({ tipo: 'fuerza', sexo: 'x', lev: { banca: { objetivo: 70, i: [65, 67.5, 70] }, muerto: { i: [1, 2] } }, marcas: [{ id: 'a', nombre: ' Tiempo ', unidad: 'siglos', meta: -1, registros: [{ f: 'ayer', v: 1 }, { f: '2026-12-01', v: 2 }] }, { nombre: 'sin id' }], raro: 1 });
  check(!pl.sexo && !pl.lev.muerto && pl.lev.banca.i.length === 3 && pl.marcas.length === 1 && pl.marcas[0].unidad === 'reps' && pl.marcas[0].registros.length === 1 && !('raro' in pl) && P.pruebaLimpia({ tipo: 'ajedrez' }) === null, 'lo que se guarda se limpia');

  const ana = (await api.atletas()).find((a) => a.nombre === 'Ana López'), h2 = hoyISO(), fecha = sumarDias(h2, 84);
  const camino = P.caminoHasta('fuerza', { fecha, hoy: h2 });
  await crearCamino(b, ana.id, { tipo: 'fuerza', fecha, que: 'el campeonato', camino, fases: [] });
  let pa = await planDe(b, ana.id);
  check(pa.fases.length === camino.fases.length && pa.clave.fecha === fecha && (await leerPrueba(b, ana.id)).tipo === 'fuerza', 'en la demo: crea las fases, la fecha clave y de qué es');
  await guardarPrueba(b, ana.id, { tipo: 'fuerza', sexo: 'mujer', lev: { banca: { objetivo: 60, i: [55, 57.5, 60] } } });
  const otra = P.caminoHasta('fuerza', { fecha: sumarDias(fecha, 14), hoy: h2 });
  await crearCamino(b, ana.id, { tipo: 'fuerza', fecha: sumarDias(fecha, 14), que: 'el campeonato', camino: otra, fases: pa.fases, prueba: await leerPrueba(b, ana.id) });
  pa = await planDe(b, ana.id);
  check(pa.fases.length === otra.fases.length && pa.fases.every((x, i) => !i || String(x.desde).slice(0, 10) > String(pa.fases[i - 1].hasta).slice(0, 10)) && (await leerPrueba(b, ana.id)).lev.banca.i[0] === 55, 'si se mueve la fecha, las fases de antes se cambian sin pisarse y los intentos se conservan');
  check((await basicosDe(api, ana.id, h2)).sentadilla?.e1rm > 0, 'y encuentra su sentadilla');
  await b.auth.salir?.(); await b.auth.entrar('ana@fbe.demo', 'demo');
  const visto = await b.rpc('plan_anual_mio', {});
  check(visto.fases.length === otra.fases.length && !JSON.stringify(visto).includes('57.5') && !(await b.select('plan_pruebas', {}).catch(() => [])).length, 'Ana ve sus fases y la fecha; los intentos, no');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
