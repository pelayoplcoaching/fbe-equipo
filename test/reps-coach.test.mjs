// (4/12/2026, capítulo de carga y repeticiones, puntos 11 a 15) Para el coach: el reparto de la semana por repeticiones y
// sus avisos, las repeticiones que corresponden a los kilos y al RPE de un básico (y si no cuadran), los dos avisos de
// «Antes de publicar», la señal de las series largas y el reparto en el informe del catálogo.
import { readFileSync } from 'node:fs';
import { repsDeSeries, repartoRepeticiones, textoRepartoReps, avisosRepartoReps, AVISO_REPS, repsParaRpe, cargaDePauta, lecturaCarga, avisosRepeticiones } from '../web/src/logica/reps-coach.js';
import { revisarSemana } from '../web/src/logica/editor.js';
import { senalesCorto, textoSenal } from '../web/src/logica/calibracion.js';
import { informeCatalogo, seSalen } from '../web/src/logica/catalogo-volumen.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const EJ = {
  sent: { id: 'sent', nombre: 'Sentadilla', tipo: ['basico', 'multiarticular'] },
  curl: { id: 'curl', nombre: 'Curl de bíceps', tipo: ['aislamiento'] },
  lat: { id: 'lat', nombre: 'Elevaciones laterales', tipo: ['aislamiento'] },
  plancha: { id: 'plancha', nombre: 'Plancha', tipo: ['aislamiento'], por_tiempo: true },
};

console.log('Las repeticiones de cada serie');
check(repsDeSeries({ series: 3, reps_min: 6, reps_max: 10 }).join() === '8,8,8' && repsDeSeries({ series: 2, reps_min: 12 }).join() === '12,12', 'sin detalle, el centro de su rango (o el que haya) en cada serie');
check(repsDeSeries({ series: 3, reps_min: 6, reps_max: 10, series_detalle: [{ reps: 3 }, { kg: 50 }, { reps: 12 }] }).join() === '3,8,12' && repsDeSeries({ series: 3 }).length === 0, 'con detalle, las suyas (y el centro donde no hay); sin repeticiones, nada');

console.log('«Por repeticiones», en el editor');
{
  const r = repartoRepeticiones({ pautas: [
    { ejercicio_id: 'sent', series: 2, reps_min: 3, reps_max: 5 },
    { ejercicio_id: 'curl', series: 10, reps_min: 8, reps_max: 12 },
    { ejercicio_id: 'lat', series: 2, reps_min: 15, reps_max: 20 },
    { ejercicio_id: 'plancha', series: 3, reps_min: 30, reps_max: 60 },
  ], ejercicios: EJ });
  check(r.total === 14 && r.bajas === 2 && r.medias === 10 && r.altas === 2, 'cuenta las series: de 1 a 5, de 6 a 15 y de más de 15 (lo que va por tiempo, no)');
  check(textoRepartoReps(r) === 'Por repeticiones: 14 % de 1 a 5 · 71 % de 6 a 15 · 14 % de más de 15.' && textoRepartoReps(null) === '' && repartoRepeticiones({ pautas: [] }) === null, `en una línea (${textoRepartoReps(r)})`);
  check(avisosRepartoReps(r).length === 0 && avisosRepartoReps(r, { fuerza: true })[0]?.texto === AVISO_REPS.fuerza, 'para músculo encaja; con el perfil Fuerza, menos de la mitad por debajo de 6 avisa');
}
{
  const bajas = repartoRepeticiones({ pautas: [{ ejercicio_id: 'sent', series: 3, reps_min: 3, reps_max: 5 }, { ejercicio_id: 'curl', series: 6, reps_min: 8, reps_max: 12 }], ejercicios: EJ });
  const altas = repartoRepeticiones({ pautas: [{ ejercicio_id: 'lat', series: 3, reps_min: 15, reps_max: 20 }, { ejercicio_id: 'curl', series: 6, reps_min: 8, reps_max: 12 }], ejercicios: EJ });
  check(avisosRepartoReps(bajas).map((a) => a.texto).join() === 'Para ganar músculo, más de un 20 % de las series por debajo de 6 repeticiones es mucho: cuesta acumular trabajo.'
    && avisosRepartoReps(altas).map((a) => a.texto).join() === 'Más de un 20 % de las series por encima de 15: cansan mucho y en ellas se calcula peor el esfuerzo.', 'para músculo: más de un 20 % por debajo de 6, o por encima de 15, avisa (con sus frases)');
  const poco = repartoRepeticiones({ pautas: [{ ejercicio_id: 'sent', series: 3, reps_min: 3, reps_max: 5 }], ejercicios: EJ });
  check(avisosRepartoReps(poco).length === 0 && avisosRepartoReps(bajas, { fuerza: true }).length === 1 && avisosRepartoReps(repartoRepeticiones({ pautas: [{ ejercicio_id: 'sent', series: 6, reps_min: 3, reps_max: 5 }], ejercicios: EJ }), { fuerza: true }).length === 0,
    'con menos de seis series, nada; en fuerza, la mitad o más por debajo de 6 no avisa');
}

console.log('El porcentaje del máximo estimado, junto a los kilos');
check(repsParaRpe(82.5, 105, 8) === 6 && repsParaRpe(95, 105.6, 8) === 1 && repsParaRpe(105, 105, 8) === null && repsParaRpe(80, null, 8) === null && repsParaRpe(80, 100, null) === null, 'con la fórmula de la app: 82,5 kg de 105 a RPE 8, unas 6; al 90 %, 1; en su máximo o sin datos, nada');
{
  const l = lecturaCarga({ kg: 82.5, rpe: 8, min: 5, max: 7 }, 105);
  check(l.pct === 79 && l.texto === 'A RPE 8 le corresponden unas 6 repeticiones.' && l.noCuadra === null, `cuadra: ${l.texto}`);
  const m = lecturaCarga({ kg: 95, rpe: 8, min: 8, max: 8 }, 105.6);
  check(m.texto === 'A RPE 8 le corresponde 1 repetición.' && m.noCuadra === 'No cuadra: con 95 kg (90 %) a RPE 8 le corresponde 1 repetición, no 8.', `no cuadra: ${m.noCuadra}`);
  const q = lecturaCarga({ kg: 60, rpe: 7, min: 4, max: 6 }, 100);
  check(/^No cuadra: con 60 kg \(60 %\) a RPE 7 le corresponden 17 repeticiones, no de 4 a 6\.$/.test(q.noCuadra || '') && lecturaCarga({ kg: 60, rpe: null }, 100) === null, `y hacia arriba (${q.noCuadra}); sin RPE, nada`);
}
check(JSON.stringify(cargaDePauta({ carga_sugerida_kg: 80, rir_objetivo: 2, reps_min: 6, reps_max: 8 })) === JSON.stringify({ kg: 80, rpe: 8, min: 6, max: 8 })
  && JSON.stringify(cargaDePauta({ series_detalle: [{ reps: 8, kg: 70, rpe: 7 }, { reps: 5, kg: 80, rpe: 8.5 }] })) === JSON.stringify({ kg: 80, rpe: 8.5, min: 5, max: 5 }) && cargaDePauta({ series: 3 }) === null,
  'lo pautado: los kilos (en detalle, la serie más pesada), su RPE (o el RIR pasado a RPE) y sus repeticiones');

console.log('«Antes de publicar»: dos avisos más');
{
  const S = [{ id: 's1', nombre: 'Pierna' }];
  const a = avisosRepeticiones({ sesiones: S, pautas: { s1: [{ id: 1, ejercicio_id: 'sent', series: 3, reps_min: 1, reps_max: 2 }, { id: 2, ejercicio_id: 'curl', series: 3, reps_min: 4, reps_max: 5 }, { id: 3, ejercicio_id: 'plancha', series: 3, reps_min: 1, reps_max: 1 }] }, ejercicios: EJ });
  check(a.map((x) => x.texto).join(' | ') === 'Sentadilla: de 1 a 2 repeticiones fuera de una semana de peaking. | Curl de bíceps por debajo de 6 repeticiones: poco habitual en un ejercicio de aislamiento.' && a[0].pautaId === 1 && a[0].sesion === 'Pierna',
    'un rango por debajo de 3 y un aislamiento por debajo de 6 (lo que va por tiempo, no)');
  check(avisosRepeticiones({ sesiones: S, pautas: { s1: [{ id: 1, ejercicio_id: 'sent', series: 3, reps_min: 1, reps_max: 2 }] }, ejercicios: EJ, foco: 'peaking' }).length === 0
    && avisosRepeticiones({ sesiones: S, pautas: { s1: [{ id: 1, ejercicio_id: 'sent', series: 1, reps_min: 1, reps_max: 1 }] }, ejercicios: EJ })[0].texto === 'Sentadilla: 1 repetición fuera de una semana de peaking.'
    && avisosRepeticiones({ sesiones: S, pautas: { s1: [{ id: 2, ejercicio_id: 'curl', series: 3, reps_min: 6, reps_max: 8 }, { id: 4, ejercicio_id: 'sent', series: 3, reps_min: 3, reps_max: 5 }] }, ejercicios: EJ }).length === 0,
    'en peaking, nada; con una sola repetición lo dice así; un curl de 6 a 8 o una sentadilla de 3 a 5, nada');
  const r = revisarSemana({ sesiones: S, pautas: { s1: [{ id: 2, ejercicio_id: 'curl', series: 3, reps_min: 4, reps_max: 5 }] }, nombres: { curl: 'Curl de bíceps' }, ejercicios: EJ });
  check(r.some((x) => x.texto === 'Curl de bíceps por debajo de 6 repeticiones: poco habitual en un ejercicio de aislamiento.'), 'y salen en «Antes de publicar» con los demás');
}

console.log('La señal de las series largas');
{
  const sem = (kg, reps, rpe) => ({ ejercicios: { lat: { nombre: 'Elevaciones laterales', series: [{ kg, reps, rpe }, { kg, reps: reps - 1, rpe }, { kg, reps: reps - 2, rpe }] } } });   // (no calcadas: esa señal va antes)
  const s = senalesCorto([sem(8, 15, 8), sem(8, 15, 8), sem(8, 15, 8)]);
  check(s.length === 1 && s[0].clave === 'largas' && textoSenal('Ana', s[0]) === 'Ana puede estar quedándose corto en elevaciones laterales: series largas y siempre el mismo esfuerzo apuntado, sin avanzar. Pídele una serie de referencia.',
    `tres semanas con series de más de 12, el mismo esfuerzo y sin avanzar (${s[0] ? textoSenal('Ana', s[0]) : 'nada'})`);
  check(!senalesCorto([sem(9, 15, 8), sem(8, 15, 8), sem(8, 15, 8)]).some((x) => x.clave === 'largas') && !senalesCorto([sem(8, 16, 8), sem(8, 15, 8), sem(8, 15, 8)]).some((x) => x.clave === 'largas')
    && !senalesCorto([sem(8, 15, 8), sem(8, 15, 7), sem(8, 15, 8)]).some((x) => x.clave === 'largas') && !senalesCorto([sem(8, 14, 8), sem(8, 14, 8), sem(8, 14, 8)]).some((x) => x.clave === 'largas')
    && !senalesCorto([sem(8, 15, 8), sem(8, 15, 8)]).some((x) => x.clave === 'largas'), 'si avanza (kilos o repeticiones), si cambia el esfuerzo, con series de 12 o menos o con dos semanas, no');
}

console.log('El informe del catálogo, por repeticiones');
{
  const bib = [{ nombre: 'Sentadilla', grupos_musculares: ['cuadriceps'], tipo: ['basico'] }, { nombre: 'Curl de bíceps', grupos_musculares: ['biceps'], tipo: ['aislamiento'] }];
  const cat = [
    { nombre: 'Hipertrofia', sesiones: [{ ejercicios: [{ nombre: 'Sentadilla', series: 4, reps_min: 8, reps_max: 10 }, { nombre: 'Curl de bíceps', series: 4, reps_min: 10, reps_max: 12 }] }] },
    { nombre: 'Fuerza', sesiones: [{ ejercicios: [{ nombre: 'Sentadilla', series: 4, reps_min: 8, reps_max: 10 }, { nombre: 'Curl de bíceps', series: 4, reps_min: 10, reps_max: 12 }] }] },
  ];
  const f = informeCatalogo({ catalogo: cat, biblioteca: bib, rutinas: [{ nombre: 'Hipertrofia', nivel: 2, para: ['general'] }, { nombre: 'Fuerza', nivel: 2, para: ['fuerza'] }] });
  check(f[0].reps === 'Por repeticiones: 0 % de 1 a 5 · 100 % de 6 a 15 · 0 % de más de 15.' && f[0].avisosReps.length === 0 && !f[0].fuerza, 'cada rutina, con su reparto por repeticiones; una de músculo toda entre 6 y 15 no avisa');
  check(f[1].fuerza && f[1].avisosReps.join() === 'Rutina de fuerza con menos de la mitad de las series por debajo de 6.' && seSalen(f).some((x) => x.nombre === 'Fuerza'), 'una de fuerza (solo para fuerza en su ficha) con casi todo entre 6 y 15 avisa y sale entre las que mirar');
}

const ed = readFileSync(new URL('../web/src/ui/coach/Editor.jsx', import.meta.url), 'utf8');
check(ed.includes('<RepsSemana pautas={pautas} ejercicios={ejercicios} fuerza={fuerza} />') && ed.includes("perfil === 'intermedio_fuerza'") && ed.includes('data-reps-rpe') && ed.includes('data-no-cuadra') && ed.includes('lecturaCarga(cargaDePauta(p) || {}, rms[p.ejercicio_id])'),
  'en el editor: «Por repeticiones» con el perfil del atleta, y bajo los kilos de los básicos, las repeticiones que corresponden y si no cuadra');
const cv = readFileSync(new URL('../web/src/ui/coach/CatalogoVolumen.jsx', import.meta.url), 'utf8');
check(cv.includes('data-rutina-reps') && cv.includes('...(f.avisosReps || [])'), 'y en el informe del catálogo');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
