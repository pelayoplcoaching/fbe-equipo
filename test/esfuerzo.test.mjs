// (3/12/2026, capítulo de esfuerzo) La escala del esfuerzo y las tres líneas de la sesión (logica/esfuerzo.js).
//   node test/esfuerzo.test.mjs
import { ESCALA, ESCALA_MEDIOS, ESCALA_PISTA, TITULO_ESCALA, IMAGEN_ESCALA, LINEA_ULTIMA_CUESTA, LINEA_LIMITE_ULTIMA, LINEA_GRANDES_MARGEN, lineaEsfuerzo, objetivoDe, claveLinea } from '../web/src/logica/esfuerzo.js';
import { conceptoDe, FUENTES, SEMANAS_EQUIPO, ORDEN } from '../web/src/logica/conceptos.js';
import { readFileSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const banca = { nombre: 'Press banca', tipo: ['basico', 'multiarticular'] };
const curl = { nombre: 'Curl de bíceps con mancuernas', tipo: ['aislamiento'] };
const plancha = { nombre: 'Plancha abdominal', tipo: ['aislamiento'], por_tiempo: true };
const p8 = { series: 3, rpe_objetivo: 8 }, rir2 = { series: 3, rir_objetivo: 2 };
const L = (x) => lineaEsfuerzo(x)?.clave ?? null;

console.log('La escala');
check(ESCALA.map(([r]) => r).join() === '10,9,8,7' && ESCALA[0][1] === 'No salía otra.' && /9,5 es «otra no, pero cabía algo más de peso»/.test(ESCALA_MEDIOS) && /8,5, «una seguro, quizá dos»/.test(ESCALA_MEDIOS)
  && /es un 7 o menos/.test(ESCALA_PISTA) && TITULO_ESCALA === 'La escala del esfuerzo', 'del 10 al 7, los medios puntos y la pista de la velocidad');
const lista = JSON.parse(readFileSync(new URL('../web/src/datos/imagenes-conceptos.json', import.meta.url), 'utf8'));
check(!!lista[IMAGEN_ESCALA] && Object.keys(lista[IMAGEN_ESCALA].archivos).join() === '240,720,1080', 'con su imagen, en tres tamaños');

console.log('\nEl esfuerzo pautado');
check(objetivoDe(p8) === 8 && objetivoDe(rir2) === 8 && objetivoDe({ series: 3 }) === null && objetivoDe(null) === null, 'el RPE, o 10 − RIR; sin él, nada');

console.log('\n«Es normal que la última serie cueste más»');
check(L({ pauta: p8, ejercicio: curl, numero: 1, rpe: 7 }) === 'ultima' && L({ pauta: rir2, ejercicio: banca, numero: 1, rpe: 7.5 }) === 'ultima' && L({ pauta: p8, ejercicio: curl, numero: 1, rpe: 6.5 }) === 'ultima',
  'la primera de varias, de medio punto a punto y medio por debajo de lo pautado');
check(L({ pauta: p8, ejercicio: curl, numero: 1, rpe: 8 }) === null && L({ pauta: p8, ejercicio: curl, numero: 1, rpe: 6 }) === null && L({ pauta: p8, ejercicio: curl, numero: 2, rpe: 7 }) === null
  && L({ pauta: { series: 1, rpe_objetivo: 8 }, ejercicio: curl, numero: 1, rpe: 7 }) === null && L({ pauta: { series: 3 }, ejercicio: curl, numero: 1, rpe: 7 }) === null,
  'no en lo pautado, ni muy lejos, ni en otra serie, ni con una sola serie, ni sin esfuerzo pautado');
check(L({ pauta: p8, ejercicio: curl, numero: 1, rpe: 7, sube: true }) === null && L({ pauta: p8, ejercicio: curl, numero: 1, rpe: 7, corregida: true }) === null && L({ pauta: p8, ejercicio: plancha, numero: 1, rpe: 7 }) === null,
  'ni si la app va a proponerle más peso, ni al corregir una serie hecha, ni en lo que va por tiempo');
check(lineaEsfuerzo({ pauta: p8, ejercicio: curl, numero: 1, rpe: 7 }).texto === LINEA_ULTIMA_CUESTA && LINEA_ULTIMA_CUESTA === 'Es normal que la última serie cueste más que la primera: con el mismo peso, el margen se acorta.', 'con su frase');

console.log('\n«El límite, mejor en la última serie»');
check(L({ pauta: p8, ejercicio: curl, numero: 1, rpe: 10 }) === 'limite' && L({ pauta: p8, ejercicio: curl, numero: 2, rpe: 10 }) === 'limite' && L({ pauta: p8, ejercicio: curl, numero: 3, rpe: 10 }) === null,
  'un 10 antes de la última serie; en la última, nada');
check(L({ pauta: p8, ejercicio: curl, numero: 3, total: 4, rpe: 10 }) === 'limite' && L({ pauta: p8, ejercicio: curl, numero: 2, rpe: 9.5 }) === null && L({ pauta: p8, ejercicio: curl, numero: 1, rpe: 10, corregida: true }) === null,
  'cuenta las series añadidas; con 9,5 no; al corregir, tampoco');
check(LINEA_LIMITE_ULTIMA === 'El límite, mejor en la última serie: si llegas antes, las siguientes salen peor.', 'con su frase');

check(L({ pauta: { ...p8, backoff_pct: 10 }, ejercicio: curl, numero: 1, rpe: 10 }) === null && L({ pauta: { ...p8, backoff_pct: 10 }, ejercicio: curl, numero: 1, rpe: 7 }) === null
  && L({ pauta: { ...p8, series_detalle: [{ reps: 5 }, { reps: 8 }, { reps: 12 }] }, ejercicio: curl, numero: 1, rpe: 7 }) === null && L({ pauta: { ...p8, backoff_pct: 10 }, ejercicio: banca, numero: 1, rpe: 10 }) === 'grandes',
  'con una serie tope y las demás con menos peso (o cada serie distinta) no se comparan las series: ni una ni otra; la de los grandes, sí');

console.log('\n«En los ejercicios grandes, deja margen»');
check(L({ pauta: p8, ejercicio: banca, numero: 3, rpe: 10 }) === 'grandes' && L({ pauta: p8, ejercicio: banca, numero: 1, rpe: 10 }) === 'grandes' && L({ pauta: rir2, ejercicio: banca, numero: 3, rpe: 10 }) === 'grandes',
  'un 10 en un básico que tenía pautado menos (manda sobre la del límite)');
check(L({ pauta: { series: 3, rpe_objetivo: 10 }, ejercicio: banca, numero: 3, rpe: 10 }) === null && L({ pauta: { series: 3 }, ejercicio: banca, numero: 3, rpe: 10 }) === null && L({ pauta: p8, ejercicio: banca, numero: 3, rpe: 9.5 }) === null,
  'no si su coach le pautó un 10, ni sin esfuerzo pautado, ni con 9,5');
check(LINEA_GRANDES_MARGEN === 'En los ejercicios grandes, deja margen: llegar aquí al límite cansa mucho y no da más.', 'con su frase');

console.log('\nCada cuánto');
check(claveLinea('ultima', { atletaId: 'a', sesionId: 's' }) === 'fbe-esfuerzo-ultima-a-s' && claveLinea('limite', { atletaId: 'a', sesionId: 's' }) === 'fbe-esfuerzo-limite-a-s', 'las dos primeras, una vez por sesión');
check(claveLinea('grandes', { atletaId: 'a', ejercicioId: 'e', hoy: '2026-12-03' }) === 'fbe-esfuerzo-grandes-a-e-2026-12' && claveLinea('grandes', { atletaId: 'a', ejercicioId: 'e', hoy: '2027-01-02' }) !== claveLinea('grandes', { atletaId: 'a', ejercicioId: 'e', hoy: '2026-12-03' }),
  'la de los grandes, una vez por ejercicio y mes');

console.log('\nLa ficha «Cuánto apretar»');
const f = conceptoDe('esfuerzo');
check(f?.numero === 16 && f.titulo === 'Cuánto apretar' && f.pasos.length === 4 && f.fuentes.join() === 'barbosa2021,refalo2024,moran2017,damas2018' && f.fuentes.every((k) => /^\d{8}$/.test(FUENTES[k][1])), 'la 16: cuatro pasos y sus cuatro fuentes, con su PMID');
check(/160 hombres/.test(f.porque.texto) && /16 de media/.test(f.porque.texto) && /una o dos de margen/.test(f.porque.texto) && /No hace falta llegar al fallo/.test(f.idea) && /agujetas/.test(f.pregunta.p), 'con sus cifras y su pregunta');
check(SEMANAS_EQUIPO[3].join() === 'avance,esfuerzo' && SEMANAS_EQUIPO[8].join() === 'compararte' && ORDEN[ORDEN.indexOf('tecnica') + 1] === 'esfuerzo', 'FBE Equipo, semana 4 con «Cómo saber si avanzas» («Compárate contigo» pasa a la 9); FBE Esencial, tras «Cómo levantar el peso»');
check(![f.idea, ...f.pasos.map((p) => p.texto), f.porque.texto, f.pregunta.r, ESCALA_MEDIOS, ESCALA_PISTA].some((t) => /escalera|libro|RIR\b/i.test(t)), 'sin el libro (ni siglas que no se explican)');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
