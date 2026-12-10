// (3/12/2026, capítulo de sobrecarga progresiva, entrega 1) «¿Estoy progresando?»: el estado de cada ejercicio, «una
// repetición más también cuenta» y las líneas de cómo hacer cada repetición. Y la ficha 17, «Cómo progresar».
import { marcasPorSemana, compara, estadoProgreso, subeDePesoHoy, unaMas, claveUnaMas, pideIntencion, piensaMovimiento, pistaEjecucion, clavePista, vistasDe, trasVerla,
  ESTADOS, LINEA_IMPULSO, LINEA_UNA_MAS, LINEA_INTENCION, LINEA_MOVIMIENTO, TITULO_ATENCION, SEMANAS_ATASCO, VECES_PISTA } from '../web/src/logica/progresar.js';
import { conceptoDe, FUENTES, SEMANAS_EQUIPO, ORDEN } from '../web/src/logica/conceptos.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

// lunes 2/11/2026 y siguientes
const L = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'];
const HOY = '2026-12-03';
// semana(i, kg, [reps…]) → las series de ese lunes
const sem = (i, kg, reps, dia = 0) => reps.map((r) => ({ fecha: new Date(Date.parse(`${L[i]}T12:00:00Z`) + dia * 864e5).toISOString().slice(0, 10), kg, reps: r }));
const E = (...ss) => estadoProgreso(ss.flat(), { antesDe: HOY, hoy: HOY })?.estado ?? null;

console.log('Las marcas de cada semana');
{
  const m = marcasPorSemana([...sem(0, 60, [8, 8, 7]), ...sem(0, 62.5, [6, 6], 3), ...sem(1, 62.5, [7, 6, 6]), { fecha: HOY, kg: 100, reps: 10 }, { fecha: L[1], kg: 20, reps: 0 }], { antesDe: HOY });
  check(m.length === 2 && m[0].semana === L[0] && m[0].kg === 62.5 && m[0].reps === 6 && m[0].total === 12 && m[0].series === 2 && m[1].total === 19,
    'por semana, su mejor día: el peso más alto, la mejor serie con él y lo que suman (lo de hoy y las series sin repeticiones no cuentan)');
  const sinKg = marcasPorSemana([{ fecha: L[0], kg: null, reps: 8 }, { fecha: L[0], kg: null, reps: 7 }]);
  check(sinKg[0].kg === 0 && sinKg[0].reps === 8 && sinKg[0].total === 15, 'sin kilos (peso corporal), por repeticiones');
}

console.log('\nUna marca frente a otra');
const M = (kg, reps, total = reps * 3, series = 3) => ({ kg, reps, total, series });
check(compara(M(62.5, 8), M(60, 8)) === 1 && compara(M(62.5, 6), M(60, 8)) === 'impulso', 'más peso con las mismas repeticiones, mejor; con menos, «tomando impulso»');
check(compara(M(60, 9, 25), M(60, 8, 24)) === 1 && compara(M(60, 8, 24), M(60, 8, 24)) === 0 && compara(M(60, 8, 22), M(60, 8, 24)) === -1, 'con el mismo peso, lo que suman las series: una repetición más en una sola serie ya es mejor');
check(compara(M(60, 8, 32, 4), M(60, 8, 24, 3)) === 0 && compara(M(60, 9, 33, 4), M(60, 8, 24, 3)) === 1, 'con una serie de más no se comparan las sumas: la mejor serie');
check(compara(M(55, 8), M(60, 8)) === -1 && compara(M(55, 15), M(60, 8)) === 1 && compara(null, M(60, 8)) === null, 'con menos peso solo es mejor si gana con claridad por repeticiones');

console.log('\nEl estado de un ejercicio');
check(E(sem(2, 60, [8, 8, 7]), sem(3, 60, [8, 8, 8])) === 'subiendo' && E(sem(2, 60, [8, 8, 8]), sem(3, 62.5, [8, 8, 8])) === 'subiendo', '«Subiendo»: una repetición más con el mismo peso, o más peso con las mismas');
check(E(sem(2, 60, [10, 10, 10]), sem(3, 62.5, [7, 7, 6])) === 'impulso', '«Tomando impulso»: acaba de subir de peso y hace menos repeticiones');
check(E(sem(1, 60, [10, 10, 10]), sem(2, 62.5, [7, 7, 6]), sem(3, 62.5, [8, 7, 6])) === 'subiendo', 'y a la semana siguiente, con una más, ya «Subiendo»');
check(E(sem(2, 60, [8, 8, 8]), sem(3, 60, [8, 8, 8])) === 'igual' && estadoProgreso([...sem(2, 60, [8, 8, 8]), ...sem(3, 60, [8, 8, 8])], { antesDe: HOY, hoy: HOY }).semanas === 2, '«Igual»: la misma marca que la semana pasada (dos semanas)');
check(E(sem(0, 60, [8, 8, 8]), sem(1, 60, [8, 8, 8]), sem(2, 60, [8, 8, 8]), sem(3, 60, [8, 8, 8])) === 'atascado' && SEMANAS_ATASCO === 3
  && E(sem(1, 60, [8, 8, 8]), sem(2, 60, [8, 8, 8]), sem(3, 60, [8, 8, 8])) === 'igual', '«Atascado»: tres semanas sin mejorar la marca que tenía (como el motor); con dos, «Igual»');
check(E(sem(0, 60, [8, 8, 8]), sem(1, 60, [8, 7, 7]), sem(2, 60, [8, 8, 8]), sem(3, 60, [8, 8, 7])) === 'atascado', 'también si entre medias hubo semanas peores');
check(E(sem(2, 60, [8, 8, 8]), sem(3, 60, [8, 7, 6])) === null, 'una semana peor no se dice (un día peor no es ir hacia atrás)');
check(E(sem(1, 60, [8, 8, 8]), sem(2, 54, [8, 8, 8]), sem(3, 60, [8, 8, 8])) === 'igual' && E(sem(1, 60, [8, 8, 8]), sem(2, 54, [8, 8, 8]), sem(3, 60, [9, 8, 8])) === 'subiendo',
  'al volver de una semana más ligera se compara con la de antes: volver a lo mismo es «Igual», no «Subiendo»');
check(E(sem(3, 60, [8, 8, 8])) === null && E(sem(0, 60, [8, 8, 8]), sem(4, 60, [8, 8, 8])) === null && estadoProgreso(sem(0, 60, [8]).concat(sem(1, 60, [9])), { antesDe: HOY, hoy: HOY })?.estado === 'subiendo' && estadoProgreso(sem(0, 60, [8]).concat(sem(1, 60, [9])), { antesDe: '2026-12-10', hoy: '2026-12-10' }) === null,
  'con una sola semana, con un hueco de más de dos semanas o si hace más de tres que no lo hace: nada');
check(E(sem(2, 0, [8, 8, 7]), sem(3, 0, [9, 8, 7])) === 'subiendo' && Object.keys(ESTADOS).join() === 'subiendo,impulso,igual,atascado' && ESTADOS.impulso === 'Tomando impulso', 'también sin kilos; y los cuatro nombres aprobados');

console.log('\nEn la sesión');
check(subeDePesoHoy({ kgHoy: 62.5, antes: [{ kg: 60, reps: 10 }, { kg: 60, reps: 9 }] }) && !subeDePesoHoy({ kgHoy: 60, antes: [{ kg: 60, reps: 10 }] }) && !subeDePesoHoy({ kgHoy: 62.5, antes: [] }) && !subeDePesoHoy({ kgHoy: null, antes: [{ kg: 60, reps: 10 }] }),
  'hoy le toca más peso que la última vez (y no sin última vez o sin peso propuesto)');
check(LINEA_IMPULSO === 'Has subido de peso: es normal hacer menos repeticiones. Estás tomando impulso.', 'con su frase');
check(unaMas({ ahora: { kg: 60, reps: 9 }, antes: { kg: 60, reps: 8 }, fechaAntes: '2026-11-26', hoy: HOY }) && !unaMas({ ahora: { kg: 60, reps: 8 }, antes: { kg: 60, reps: 8 }, fechaAntes: '2026-11-26', hoy: HOY })
  && !unaMas({ ahora: { kg: 62.5, reps: 9 }, antes: { kg: 60, reps: 8 }, fechaAntes: '2026-11-26', hoy: HOY }), 'una repetición más que la semana pasada en esa serie, con el mismo peso');
check(!unaMas({ ahora: { kg: 60, reps: 9 }, antes: { kg: 60, reps: 8 }, fechaAntes: '2026-11-30', hoy: HOY }) && !unaMas({ ahora: { kg: 60, reps: 9 }, antes: { kg: 60, reps: 8 }, fechaAntes: '2026-11-19', hoy: HOY })
  && unaMas({ ahora: { kg: null, reps: 9 }, antes: { kg: null, reps: 8 }, fechaAntes: '2026-11-23', hoy: HOY }), 'solo si la última vez fue la semana pasada (la frase tiene que ser verdad); también sin kilos');
check(LINEA_UNA_MAS === 'Una repetición más que la semana pasada: eso es progresar.' && claveUnaMas({ atletaId: 'a', sesionId: 's' }) === 'fbe-progresar-una-mas-a-s', 'con su frase, una vez por sesión');

console.log('\nCómo hacer cada repetición');
const banca = { nombre: 'Press banca', tipo: ['basico', 'multiarticular'] }, remo = { nombre: 'Remo con barra', tipo: ['basico', 'multiarticular'] }, dom = { nombre: 'Dominadas pronas', tipo: ['basico', 'multiarticular'] };
const pressMaq = { nombre: 'Press militar en máquina/inverso', tipo: ['multiarticular', 'aislamiento'] }, gironda = { nombre: 'Remo gironda', tipo: ['multiarticular', 'aislamiento'] };
const curl = { nombre: 'Curl de bíceps con mancuernas', tipo: ['aislamiento'] }, frances = { nombre: 'Press francés', tipo: ['aislamiento'] }, sentadilla = { nombre: 'Sentadilla trasera', tipo: ['basico', 'multiarticular'] };
const plancha = { nombre: 'Plancha', tipo: ['aislamiento'], por_tiempo: true }, jalon = { nombre: 'Jalón al pecho prono', tipo: ['multiarticular'] };
check(pideIntencion(banca) && pideIntencion(remo) && pideIntencion(dom) && pideIntencion({ nombre: 'Press inclinado con mancuernas', tipo: ['multiarticular'] }), 'subir con intención: press, dominadas y remos con peso libre');
check(!pideIntencion(pressMaq) && !pideIntencion(gironda) && !pideIntencion({ nombre: 'Dominadas asistidas', tipo: ['multiarticular'] }) && !pideIntencion(frances) && !pideIntencion(curl) && !pideIntencion(sentadilla) && !pideIntencion(plancha) && !pideIntencion(null),
  'no en máquinas, poleas ni ejercicios pequeños');
check(piensaMovimiento(banca, { reps_min: 5, reps_max: 6 }) && piensaMovimiento(sentadilla, { reps_min: 6, reps_max: 8 }) && !piensaMovimiento(banca, { reps_min: 8, reps_max: 10 }) && !piensaMovimiento(curl, { reps_max: 6 }) && !piensaMovimiento(banca, {}),
  'pensar en el movimiento: los grandes con ocho repeticiones o menos');
const P = (x) => { const r = pistaEjecucion(x); return r ? r.clave : null; };
check(P({ ejercicio: curl, atencion: 'Dobla el codo pensando en apretar el bíceps, no en mover la mano.' }) === 'atencion' && pistaEjecucion({ ejercicio: curl, atencion: ' Dobla el codo. ' }).texto === 'Dobla el codo.' && pistaEjecucion({ ejercicio: curl, atencion: 'x' }).titulo === TITULO_ATENCION
  && P({ ejercicio: jalon, atencion: 'x' }) === 'atencion' && P({ ejercicio: curl }) === null && P({ ejercicio: banca, atencion: 'x', pauta: { reps_max: 12 } }) === 'intencion',
  'la línea de un ejercicio: en los pequeños, la indicación de su ficha (si la tiene); en los grandes no');
check(P({ ejercicio: banca, pauta: { reps_max: 6 } }) === 'intencion' && P({ ejercicio: banca, pauta: { reps_max: 6 }, vistas: { intencion: 3 } }) === 'movimiento' && P({ ejercicio: banca, pauta: { reps_max: 6 }, vistas: { intencion: 3, movimiento: 3 } }) === null
  && P({ ejercicio: sentadilla, pauta: { reps_max: 6 } }) === 'movimiento' && P({ ejercicio: plancha, atencion: 'x' }) === null && VECES_PISTA === 3,
  'como mucho una; cada una, las tres primeras sesiones de ese ejercicio; después, la siguiente o nada');
check(LINEA_INTENCION === 'Sube con decisión, lo más rápido que puedas sin perder la técnica, y baja controlando.' && LINEA_MOVIMIENTO === 'Con este peso, piensa en el movimiento, no en el músculo.', 'con sus frases');
check(clavePista('intencion', { atletaId: 'a', ejercicioId: 'e' }) === 'fbe-progresar-intencion-a-e' && vistasDe(null, 's1') === 0 && vistasDe({ n: 2, s: 's0' }, 's1') === 2 && vistasDe({ n: 3, s: 's1' }, 's1') === 2
  && trasVerla(null, 's1').n === 1 && trasVerla({ n: 1, s: 's1' }, 's1').n === 1 && trasVerla({ n: 1, s: 's1' }, 's2').n === 2, 'las veces se cuentan por sesión (volver a abrir la misma no suma)');

console.log('\nLa ficha «Cómo progresar»');
const f = conceptoDe('progresar');
check(f?.numero === 17 && f.titulo === 'Cómo progresar' && f.pasos.length === 4 && f.fuentes.join() === 'plotkin2022' && FUENTES.plotkin2022[1] === '36199287', 'la 17: cuatro pasos y su fuente, con su PMID');
check(/43 personas entrenadas/.test(f.porque.texto) && /ocho semanas/.test(f.porque.texto) && /primero repeticiones/.test(f.idea) && /tomando impulso/.test(f.pregunta.r) && /de 7 a 9 kg/.test(f.pasos[1].texto), 'con sus cifras, las comprobadas');
check(SEMANAS_EQUIPO[4].join() === 'recuperar,progresar' && SEMANAS_EQUIPO[8].includes('compararte') && SEMANAS_EQUIPO.flat().includes('disfrutar') && ORDEN[ORDEN.indexOf('esfuerzo') + 1] === 'progresar', 'FBE Equipo, semana 5 con «Recuperarte» («Un plan que te guste» pasó a la 9 y, con el capítulo de descansos, a la 11); FBE Esencial, tras «Cuánto apretar»');
check(![f.idea, ...f.pasos.map((p) => p.texto), f.porque.texto, f.pregunta.r, LINEA_IMPULSO, LINEA_UNA_MAS, LINEA_INTENCION, LINEA_MOVIMIENTO].some((t) => /libro|sobrecarga|RIR\b|microdisco/i.test(t)), 'sin el libro (ni palabras que no se explican)');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
