// (4/12/2026, capítulo de esfuerzo, punto 20) «Pedir serie de referencia», en FBE Equipo.
import { MARCA_REFERENCIA, pideReferencia, ponerReferencia, lecturaConCoach, referenciasDeLaSemana, QUE_HARIA, BOTON_PEDIR_REFERENCIA } from '../web/src/logica/referencia-coach.js';
import { lecturaReferencia, textoReferencia } from '../web/src/logica/calibracion.js';
import { ponerTecnica, tecnicaDeNota } from '../web/src/logica/tecnicas.js';
import { readFileSync } from 'node:fs';
import { pedidaPorCoach, puedeHacerlas } from '../web/src/datos/api-referencia.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

console.log('La marca en la nota del ejercicio');
check(BOTON_PEDIR_REFERENCIA === 'Pedir serie de referencia' && MARCA_REFERENCIA === 'Serie de referencia en la última serie.' && pideReferencia(MARCA_REFERENCIA) && !pideReferencia('Codos pegados.') && !pideReferencia(null), 'el botón aprobado y la frase que deja en la nota');
check(ponerReferencia(null, true) === MARCA_REFERENCIA && ponerReferencia('Codos pegados.', true) === `Codos pegados. ${MARCA_REFERENCIA}` && ponerReferencia(`Codos pegados. ${MARCA_REFERENCIA}`, false) === 'Codos pegados.' && ponerReferencia(MARCA_REFERENCIA, false) === null, 'se pone y se quita sin tocar lo demás de la nota');
check(ponerReferencia(ponerReferencia('Lento.', true), true) === `Lento. ${MARCA_REFERENCIA}`, 'pedirla dos veces no la repite');
{
  const conTecnica = ponerTecnica(ponerReferencia('Lento.', true), 'myo-reps');
  check(pideReferencia(conTecnica) && tecnicaDeNota(conTecnica)?.id === 'myo-reps' && !pideReferencia(ponerReferencia(conTecnica, false)) && tecnicaDeNota(ponerReferencia(conTecnica, false))?.id === 'myo-reps', 'convive con la técnica de la última serie');
}
check(/^Tu coach te pide una serie de referencia\. /.test(textoReferencia({ ejercicio: 'Curl con mancuernas', reps: 12, coach: true })), 'al atleta, la tarjeta de siempre, que empieza por «Tu coach te pide una serie de referencia.»');

console.log('Lo que lee el atleta al acabarla');
{
  const algo = lecturaConCoach(lecturaReferencia({ real: 5, dicho: 2, ejercicio: 'Curl' }));
  check(algo.texto === 'Te quedas algo corto: te sobraban 5, no 2. Tu coach lo verá en su revisión.' && algo.accion === null && algo.titulo === 'Te quedas algo corto', 'se queda algo corto: se lo dice y no le propone subir (lo decide su coach)');
  check(lecturaConCoach(lecturaReferencia({ real: 7, dicho: 2 })).texto === 'Te sobraban muchas más: te sobraban 7, no 2. Tu coach lo verá en su revisión.'
    && lecturaConCoach(lecturaReferencia({ real: 0, dicho: 2 })).texto === 'Vas más justo de lo que apuntas. Tu coach lo verá en su revisión.'
    && lecturaConCoach(lecturaReferencia({ real: 2, dicho: 2 })).texto === 'Calculas bien: te sobraba lo que decías.' && lecturaConCoach(null) === null, 'y las otras tres lecturas, sin promesas de la app');
}

console.log('Lo que lee el coach en su revisión');
{
  const refs = [
    { id: 1, fecha: '2026-12-02', ejercicio_id: 'curl', dicho: 2, real: 5 },
    { id: 2, fecha: '2026-12-03', ejercicio_id: 'prensa', dicho: 2, real: 4, ojo: true },
    { id: 3, fecha: '2026-11-25', ejercicio_id: 'curl', dicho: 2, real: 2 },
    { id: 4, fecha: '2026-11-30', ejercicio_id: 'jalon', dicho: 2.5, real: 0 },
  ];
  const r = referenciasDeLaSemana(refs, '2026-11-30', '2026-12-06', { curl: 'Curl con mancuernas', prensa: 'Prensa de piernas' });
  check(r.length === 3 && r[0].id === 2 && r[1].id === 1 && r[2].id === 4, 'las de esa semana, de la más reciente a la más antigua');
  check(r[1].texto === 'Serie de referencia en curl con mancuernas: apuntaba que le sobraban 2 y le sobraban 5. El motor subiría un salto.' && r[1].clave === 'algo', 'una serie de referencia: lo que decía, lo que salió y lo que haría el motor');
  check(r[0].texto === 'Lo que viste en su vídeo en prensa de piernas: apuntaba que le sobraban 2 y viste 4 o más.' && r[0].ojo === true, 'lo que vio el coach en un vídeo, dicho como suyo');
  check(r[2].texto === 'Serie de referencia: apuntaba que le sobraban 2,5 y le sobraban 0. El motor no subiría esta semana.' && Object.keys(QUE_HARIA).join() === 'bien,algo,mucho,justo', 'sin nombre del ejercicio, sin él; va más justo: el motor no subiría');
  check(referenciasDeLaSemana([], '2026-11-30', '2026-12-06').length === 0 && referenciasDeLaSemana(null, '2026-11-30', '2026-12-06').length === 0, 'sin referencias, nada');
}

console.log('En la sesión del atleta');
{
  const curl = { id: 'curl', nombre: 'Curl con mancuernas', tipo: ['aislamiento'] }, banca = { id: 'banca', nombre: 'Press banca', tipo: ['basico'] };
  const sesion = (notaCurl, notaBanca = null) => ({ sesion: { id: 's1' }, ejercicios: [
    { id: 'p0', ejercicio_id: 'banca', ejercicio: banca, series: 3, reps_min: 5, reps_max: 6, rir_objetivo: 2, notas_coach: notaBanca },
    { id: 'p1', ejercicio_id: 'curl', ejercicio: curl, series: 3, reps_min: 10, reps_max: 12, rir_objetivo: 2, notas_coach: notaCurl }] });
  const base = (tablas = {}) => ({ select: async (tabla) => tablas[tabla] || [] });
  const api = (det, cuestionario = { otras: [], resultado: 'sin_valoracion' }, ultimas = {}) => ({ sesion: async () => det, cuestionario: async () => cuestionario, ultimasPorEjercicio: async () => ultimas });
  const atleta = { id: 'a1' };
  const r = await pedidaPorCoach({ api: api(sesion(MARCA_REFERENCIA), undefined, { curl: { series: [{ rpe: 8 }, { rpe: 9 }] } }), backend: base() }, atleta, 's1');
  check(r && r.pautaId === 'p1' && r.ejercicioId === 'curl' && r.nombre === 'Curl con mancuernas' && r.usuales === 12 && r.dicho === 1 && r.coach === true && r.por === 'coach', 'con la marca en la nota, le sale en ese ejercicio: sus repeticiones de siempre y lo que apuntó la última vez');
  check((await pedidaPorCoach({ api: api(sesion(MARCA_REFERENCIA)), backend: base() }, atleta, 's1')).dicho === 2, 'sin series anteriores, lo que venía diciendo es lo pautado');
  check(await pedidaPorCoach({ api: api(sesion('Codos pegados.')), backend: base() }, atleta, 's1') === null && await pedidaPorCoach({ api: api(sesion(null, MARCA_REFERENCIA)), backend: base() }, atleta, 's1') === null, 'sin la marca, nada; en un básico, tampoco');
  check(await pedidaPorCoach({ api: api(sesion(MARCA_REFERENCIA), { otras: ['tension_alta'], resultado: 'sin_valoracion' }), backend: base() }, atleta, 's1') === null
    && await pedidaPorCoach({ api: api(sesion(MARCA_REFERENCIA), null), backend: base() }, atleta, 's1') === null, 'no le sale a quien no debe hacerlas (tensión alta) ni sin cuestionario');
  check((await pedidaPorCoach({ api: api(sesion(MARCA_REFERENCIA), { otras: ['tension_alta'] }), backend: base({ referencia_permisos: [{ atleta_id: 'a1', permitido: true }] }) }, atleta, 's1'))?.pautaId === 'p1', 'salvo que su coach lo active a mano en su ficha');
  check(await pedidaPorCoach({ api: api(sesion(MARCA_REFERENCIA)), backend: base({ series_referencia: [{ id: 1, atleta_id: 'a1', sesion_ejercicio_id: 'p1', fecha: new Date().toISOString().slice(0, 10), dicho: 2, real: 4, origen: 'app' }] }) }, atleta, 's1') === null, 'una vez hecha en esa pauta, no vuelve a salir');
  const sin122 = { select: async (tabla) => { if (tabla === 'series_referencia' || tabla === 'referencia_permisos') { const e = new Error('no existe'); e.code = '42P01'; throw e; } return []; } };
  check(await pedidaPorCoach({ api: api(sesion(MARCA_REFERENCIA)), backend: sin122 }, atleta, 's1') === null && await puedeHacerlas({ api: api(null), backend: sin122 }, 'a1') === null, 'sin la migración 122, nada (y el editor no enseña el botón)');
  check(await puedeHacerlas({ api: api(null), backend: base() }, 'a1') === true && await puedeHacerlas({ api: api(null, { otras: ['embarazo'] }), backend: base() }, 'a1') === false, 'el editor sabe si puede hacerlas, para avisar al coach');
}

console.log('En las pantallas');
{
  const ed = readFileSync(new URL('../web/src/ui/coach/Editor.jsx', import.meta.url), 'utf8');
  const sr = readFileSync(new URL('../web/src/ui/atleta/SerieReferencia.jsx', import.meta.url), 'utf8');
  check(ed.includes('data-pedir-referencia') && ed.includes('ponerReferencia(p.notas_coach, !ya)') && ed.includes('pedirReferencia={puedeRef.datos != null ? pedirReferencia : null}') && ed.includes('valeParaReferencia(ejercicios[p.ejercicio_id])'),
    'el editor: el botón en los ejercicios que valen para una (solo con atleta y con la 122), que pone y quita la marca');
  check(sr.includes('R.pedidaPorCoach({ api, backend }, atleta, sesionId)') && sr.includes('coach: !!r.coach') && sr.includes('suCuenta ? lectura : lecturaConCoach(lectura)'), 'la sesión: la que pide su coach, con su tarjeta y su resultado sin promesas');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
