// «Entrenar con cabeza» (3/12/2026): las 19 fichas («Cómo levantar el peso», «Elegir tus ejercicios», «Cuánto apretar», «Cómo progresar» y «Cuánto entrenar», del 3/12/2026) con sus textos aprobados, sus 83 imágenes, sus fuentes, el plan de las 8
// primeras semanas de FBE Equipo, las de FBE Esencial tras sus lecciones y «Tu etapa».
import { readFileSync } from 'node:fs';
import { TODAS, FICHAS, MARCO, FUENTES, ETAPAS, etapaDe, SEMANAS_EQUIPO, ORDEN, conceptosDeSemana, semanaDesde, conceptoDe, NUEVOS_DESDE } from '../web/src/logica/conceptos.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lista = JSON.parse(readFileSync(new URL('../web/src/datos/imagenes-conceptos.json', import.meta.url), 'utf8'));

console.log('Las fichas');
check(TODAS.length === 26 && FICHAS.length === 25 && TODAS[0] === MARCO && FICHAS.every((f, i) => f.numero === i + 1), 'el marco y las 25 fichas, numeradas');
check(new Set(TODAS.map((c) => c.id)).size === 26 && TODAS.every((c) => /^[a-z0-9-]{1,40}$/.test(c.id)), 'cada una con su clave (la que acepta conceptos_leidos)');
check(TODAS.every((c) => c.titulo && c.idea && c.porque?.texto && c.pregunta?.p && c.pregunta?.r && c.fuentes?.length), 'todas con idea, por qué funciona, pregunta y fuentes');
check(FICHAS.every((c) => c.pasos.length >= 2 && c.pasos.length <= ({ seguro: 5, tecnica: 4, elegir: 4, esfuerzo: 4, progresar: 4, volumen: 4, reparto: 4, carga: 4, pausas: 4, avanzadas: 4, plan: 4, descarga: 5, comer: 4, cardio: 4 }[c.id] || 3) && c.pasos.every((p) => p.texto)), 'las 16, con 2 o 3 pasos («Seguro y sin miedo», 5; «Cómo levantar el peso», «Elegir tus ejercicios» y «Cuánto apretar», 4, desde el 3/12/2026)');
check(TODAS.flatMap((c) => [...c.fuentes, ...(c.etapaFuentes || [])]).every((k) => FUENTES[k] && /^\d{7,8}$/.test(FUENTES[k][1])), 'cada fuente, con su PMID');
check(Object.keys(FUENTES).length === 60 && Object.keys(FUENTES).every((k) => TODAS.some((c) => c.fuentes.includes(k) || (c.etapaFuentes || []).includes(k))), 'las 60 fuentes (con las 3 de «Comer para entrenar» y «Cardio y suplementos, en su sitio»; con las 2 de «El plan a meses vista» y «Cuándo bajar el ritmo»; con las 3 de «Técnicas avanzadas»; con las 5 de «Cuánto descansar entre series»; con la nueva de «Cuánto entrenar», la de «Cómo repartir la semana» y las 4 de «Qué peso y cuántas repeticiones»; 27, las 6 de «Cómo levantar el peso», las 3 de «Elegir tus ejercicios», las 4 de «Cuánto apretar» y la de «Cómo progresar»), todas usadas');
check(/sin pasarse/.test(MARCO.porque.texto) && /más del triple/.test(conceptoDe('compararte').porque.texto) && /1,6 g por kilo/.test(conceptoDe('recuperar').pasos[1].texto)
  && /320\/250 mmHg/.test(conceptoDe('tecnica').pregunta.r) && /ocho segundos/.test(conceptoDe('tecnica').porque.texto), 'los textos, los aprobados (con sus cifras)');

check(new RegExp(`const TOTAL_CONCEPTOS = ${TODAS.length};`).test(readFileSync(new URL('../web/src/ui/coach/CuestionarioCoach.jsx', import.meta.url), 'utf8')), `lo que ve el coach («ha leído N de ${TODAS.length}») cuenta las mismas`);

console.log('\nLas imágenes');
const usadas = TODAS.flatMap((c) => [c.imagen, ...(c.pasos || []).flatMap((p) => [p.imagen, ...(p.pareja || []).map(([id]) => id)]), c.porque.imagen, c.pregunta.imagen]).filter(Boolean)
  .concat(ETAPAS.map((e) => e.imagen));
check(usadas.length === 132 && new Set(usadas).size === 132, '132 imágenes (las 14 de las dos fichas de nutrición, cardio y suplementos; las 7 de «El plan a meses vista»; 46, las dos de la bajada y el recorrido y las 7 de cada una de las nueve fichas nuevas), cada una una vez');
// (capítulo de esfuerzo) y una más, la escala del esfuerzo: sale en la sesión, al tocar el esfuerzo de una serie
// (capítulo de periodización) y la del plan del año vacío, en la ficha del coach (ui/coach/PlanAnual.jsx)
check(usadas.every((id) => lista[id]) && Object.keys(lista).every((id) => usadas.includes(id) || id === 'concepto-esfuerzo-escala' || id === 'concepto-volumen-semana' || id === 'concepto-plan-fases') && lista['concepto-esfuerzo-escala']?.proporcion.join(':') === '16:9', 'todas en su lista (y ninguna de más, salvo la escala del esfuerzo de la sesión)');
check(TODAS.every((c) => lista[c.imagen]?.proporcion.join(':') === '16:9') && ETAPAS.every((e) => lista[e.imagen]?.proporcion.join(':') === '1:1'), 'las portadas, apaisadas; las etapas, cuadradas');

console.log('\nLas semanas');
check(SEMANAS_EQUIPO.length === 13 && SEMANAS_EQUIPO.flat().length === 26 && new Set(SEMANAS_EQUIPO.flat()).size === 26 && SEMANAS_EQUIPO.every((s) => s.length <= 2) && TODAS.every((c) => SEMANAS_EQUIPO.flat().includes(c.id)),
  'FBE Equipo: las 26 en 13 semanas, cada una una vez y como mucho dos por semana');
check(ORDEN.length === 26 && new Set(ORDEN).size === 26 && ORDEN[22] === 'avanzadas' && ORDEN[23] === 'plan' && ORDEN[24] === 'comer' && ORDEN[25] === 'cardio' && ORDEN.indexOf('carga') === ORDEN.indexOf('reparto') + 1 && ORDEN.indexOf('pausas') === ORDEN.indexOf('carga') + 1 && TODAS.every((c) => ORDEN.includes(c.id)) && ORDEN.indexOf('tecnica') === ORDEN.indexOf('seguro') + 1 && ORDEN.indexOf('esfuerzo') === ORDEN.indexOf('tecnica') + 1 && ORDEN.indexOf('progresar') === ORDEN.indexOf('esfuerzo') + 1 && ORDEN.indexOf('volumen') === ORDEN.indexOf('progresar') + 1 && ORDEN.indexOf('reparto') === ORDEN.indexOf('volumen') + 1 && ORDEN.indexOf('elegir') === ORDEN.indexOf('calentar') + 1, 'FBE Esencial: las 18, con «Cómo levantar el peso» justo tras «Seguro y sin miedo», «Cuánto apretar» y «Cómo progresar» detrás, y «Elegir tus ejercicios», tras «Calentar»');
check(conceptosDeSemana(2).map((c) => c.id).join() === 'calentar,tecnica' && conceptosDeSemana(5).map((c) => c.id).join() === 'recuperar,progresar', 'semana 2, «Calentar» y «Cómo levantar el peso»; «Cómo progresar», en la 5 con «Recuperarte»');
check(conceptosDeSemana(1).map((c) => c.id).join() === 'marco,seguro' && conceptosDeSemana(8).map((c) => c.id).join() === 'carga,descarga' && conceptosDeSemana(3).map((c) => c.id).join() === 'minimo,elegir' && conceptosDeSemana(4).map((c) => c.id).join() === 'avance,esfuerzo' && conceptosDeSemana(9).map((c) => c.id).join() === 'pausas,compararte' && conceptosDeSemana(6).map((c) => c.id).join() === 'volumen,objetivos' && conceptosDeSemana(7).map((c) => c.id).join() === 'reparto,dias-malos' && conceptosDeSemana(10).map((c) => c.id).join() === 'habitos,ritmo' && conceptosDeSemana(11).map((c) => c.id).join() === 'flexible,disfrutar' && conceptosDeSemana(12).map((c) => c.id).join() === 'avanzadas,plan' && conceptosDeSemana(13).map((c) => c.id).join() === 'comer,cardio' && !conceptosDeSemana(14).length && !conceptosDeSemana(0).length && !conceptosDeSemana(null).length,
  'semana 1, el marco y «Seguro y sin miedo»; semana 3, «Lo mínimo que funciona» y «Elegir tus ejercicios»; semana 8, «Qué peso y cuántas repeticiones» y «Cuándo bajar el ritmo»; la 11, «Flexible, no rígido»; la 13, las dos de nutrición, cardio y suplementos; después, nada');
check(!conceptosDeSemana(8, { esencial: true, conLecciones: true }).length && conceptosDeSemana(9, { esencial: true, conLecciones: true })[0].id === 'marco'
  && conceptosDeSemana(31, { esencial: true, conLecciones: true })[0].id === 'avanzadas' && conceptosDeSemana(32, { esencial: true, conLecciones: true })[0].id === 'plan' && conceptosDeSemana(34, { esencial: true, conLecciones: true })[0].id === 'cardio' && !conceptosDeSemana(35, { esencial: true, conLecciones: true }).length,
'FBE Esencial: una por semana desde la 9 (tras sus 8 lecciones) hasta la 34');
check(conceptosDeSemana(1, { esencial: true })[0].id === 'marco' && conceptosDeSemana(23, { esencial: true })[0].id === 'avanzadas', 'sin «Primeras 4 semanas» (sin lecciones), desde la 1');
check(semanaDesde([{ fecha_inicio: '2026-12-07' }, { fecha_inicio: '2026-12-21' }], '2026-12-07') === 1 && semanaDesde([{ fecha_inicio: '2026-12-07' }], '2026-12-20') === 2
  && semanaDesde([{ fecha_inicio: '2026-12-07' }], '2026-12-06') === null && semanaDesde([{ fecha_inicio: '2026-01-01', es_plantilla: true }], '2026-12-06') === null && semanaDesde([], '2026-12-06') === null,
'la semana, desde su primer bloque (sin plantillas)');
check(NUEVOS_DESDE === '2026-11-30', 'nuevos, quienes empiezan desde el lunes 30 de noviembre (los de antes ven el aviso de Aprende)');

console.log('\nTu etapa');
check(etapaDe('ninguna').titulo === 'Empezando' && etapaDe('menos_1').titulo === 'Primer año' && etapaDe('1_3').titulo === 'De 2 a 5 años' && etapaDe('3_5').titulo === 'De 2 a 5 años'
  && etapaDe('mas_5').titulo === 'Más de 5 años' && etapaDe(null) === null, 'por su experiencia del cuestionario');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
