// (3/12/2026, capítulo de carga y repeticiones) Los rangos propios, el ajuste del peso de serie en serie fuera de lo que ya
// hacía la app (series largas, quedarse corto, más de 30) y la ficha 20. Decisiones de Pelayo del 3/12/2026 (21:52).
import { REGLAS_FBE } from '../web/src/logica/motor/reglas.js';
import { rangoDe } from '../web/src/logica/motor/modelos.js';
import { conceptoDe, FUENTES, SEMANAS_EQUIPO, ORDEN } from '../web/src/logica/conceptos.js';
import { ajusteEnVivo, ajusteLargo, ajusteCorto, ajusteLigero, ajusteCarga, textoAjuste, demasiadoLigera } from '../web/src/logica/ajuste-vivo.js';
import { cuentaSerie } from '../web/src/logica/volumen.js';
import { porQueRango } from '../web/src/logica/carga.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

console.log('Los rangos propios');
const rango = (nombre, tipo = 'multiarticular', prioridad = 'media') => rangoDe({ pauta: { prioridad }, ejercicio: { nombre, tipo: [tipo] }, reglas: REGLAS_FBE }).join('-');
check(rango('Face pull') === '10-15' && rango('Face pull con goma') === '10-15' && rango('Jalón al pecho prono') === '10-15' && rango('Jalon al pecho neutro') === '10-15' && rango('Jalón al pecho en máquina', 'multiarticular', 'alta') === '10-15',
  'face pull y jalón, de 10 a 15 (también con prioridad alta)');
check(rango('Abducciones en máquina', 'aislamiento') === '12-20' && rango('Abducción de cadera en polea de pie', 'aislamiento') === '12-20' && rango('Pájaros desde polea baja', 'aislamiento') === '12-20' && rango('Pajaros tumbado en banco inclinado con mancuernas', 'aislamiento') === '12-20',
  'abducciones de cadera y pájaros, de 12 a 20');
check(rango('Aducciones Copenhague', 'aislamiento') === '10-15' && rango('Remo en polea baja') === '8-12' && rango('Dominadas') === '8-12' && rango('Hip thrust') === '8-12' && rango('Gemelo sentado en máquina', 'aislamiento') === '10-20',
  'el resto, como estaba: aducciones 10-15, remo y dominadas 8-12, hip thrust 8-12, gemelo sentado 10-20');
check(rangoDe({ pauta: { prioridad: 'media' }, ejercicio: { nombre: 'Jalón al pecho', tipo: ['multiarticular'] }, reglas: { ...REGLAS_FBE, porSerie: { ...REGLAS_FBE.porSerie, rango: [6, 8] } } }).join('-') === '6-8',
  'la regla propia del ejercicio para un atleta sigue mandando');

console.log('\nEl peso, de serie en serie: lo que faltaba');
const polea = 'Curl en polea baja', maquina = 'Prensa en máquina', lat = 'Elevaciones laterales con mancuernas', banca = 'Press banca con barra';
const O8 = { rpe: 8 };
let a = ajusteLargo({ previa: { kg: 30, reps: 15, rpe: 9.5 }, objetivo: O8, nombre: polea });
check(a?.kg === 27.5 && a.sentido === 'bajar' && a.reps === 15 && textoAjuste(a) === 'Tu serie anterior fue RPE 9,5 (pautado RPE 8): baja a 27,5 kg',
  'serie larga que costó de más: un salto menos (30 → 27,5 kg), con la frase de siempre');
check(ajusteLargo({ previa: { kg: 30, reps: 15, rpe: 6.5 }, objetivo: O8, nombre: polea })?.kg === 32.5 && ajusteLargo({ previa: { kg: 30, reps: 15, rpe: 6.5 }, objetivo: O8, nombre: polea, subir: false }) === null
  && ajusteLargo({ previa: { kg: 100, reps: 20, rpe: 10 }, objetivo: { rir: 2 }, nombre: maquina })?.kg === 95 && ajusteLargo({ previa: { kg: 60, reps: 18, rpe: 9 }, objetivo: O8, nombre: maquina })?.kg === 55,
  'que sobró: un salto más (solo si se puede subir); en máquina, de 100 a 95 y de 60 a 55');
check(ajusteLargo({ previa: { kg: 30, reps: 12, rpe: 9.5 }, objetivo: O8, nombre: polea }) === null && ajusteEnVivo({ previa: { kg: 30, reps: 12, rpe: 10 }, objetivo: O8, nombre: polea })?.kg === 27.5
  && ajusteEnVivo({ previa: { kg: 30, reps: 13, rpe: 9.5 }, objetivo: O8, nombre: polea }) === null && ajusteLargo({ previa: { kg: 30, reps: 31, rpe: 9.5 }, objetivo: O8, nombre: polea }) === null,
  'de 13 a 30 repeticiones: hasta 12 sigue el ajuste de siempre');
check(ajusteLargo({ previa: { kg: 8, reps: 15, rpe: 10 }, objetivo: O8, nombre: lat }) === null && ajusteLargo({ previa: { kg: 30, reps: 15, rpe: 8.5 }, objetivo: O8, nombre: polea }) === null
  && ajusteLargo({ previa: { kg: 30, reps: 15, rpe: 9.5 }, objetivo: O8, nombre: polea, kgFijado: true }) === null && ajusteLargo({ previa: { kg: 30, reps: 15 }, objetivo: O8, nombre: polea }) === null
  && ajusteLargo({ previa: { kg: 30, reps: 15, rpe: 9.5 }, objetivo: {}, nombre: polea }) === null,
  'no toca nada con cargas ligeras (el salto pesa más de un 10 %), dentro de 1 punto, con kilos fijados o sin esfuerzo apuntado o pautado');

a = ajusteCorto({ previa: { kg: 60, reps: 4 }, minimo: 6, nombre: banca });
check(a?.kg === 55 && a.corto === 2 && a.reps === 6 && textoAjuste(a) === 'Te has quedado 2 por debajo de tu rango: baja a 55 kg en la siguiente y date entre 3 y 5 minutos',
  'se quedó 2 por debajo sin apuntar el esfuerzo: 60 → 55 kg y más descanso');
check(ajusteCorto({ previa: { kg: 100, reps: 5, rpe: 10 }, minimo: 8, objetivo: { rpe: 9.5 }, nombre: maquina })?.kg === 95 && ajusteCorto({ previa: { kg: 100, reps: 5, rpe: 10 }, minimo: 8, nombre: maquina }).corto === 3
  && ajusteCorto({ previa: { kg: 80, reps: 6, rpe: 9 }, minimo: 8, nombre: banca })?.kg === 75,
  'también a RPE 9 o más: entre un 5 y un 10 % menos, en saltos del ejercicio');
check(ajusteCorto({ previa: { kg: 60, reps: 4, rpe: 7 }, minimo: 6, nombre: banca }) === null && ajusteCorto({ previa: { kg: 60, reps: 5 }, minimo: 6, nombre: banca }) === null
  && ajusteCorto({ previa: { kg: 60, reps: 4 }, minimo: 6, nombre: banca, kgFijado: true }) === null && ajusteCorto({ previa: { kg: 20, reps: 4 }, minimo: 6, nombre: banca }) === null
  && ajusteCorto({ previa: { kg: 0, reps: 4 }, minimo: 6, nombre: 'Dominadas' }) === null && ajusteCorto({ previa: { kg: 10, reps: 20 }, minimo: 40, nombre: 'Plancha', porTiempo: true }) === null,
  'no si paró pronto (RPE por debajo de 9), por 1 repetición, con kilos fijados, con cargas ligeras, sin carga o por tiempo');

a = ajusteLigero({ previa: { kg: 10, reps: 32 }, reps: 15, nombre: polea });
check(a?.kg === 12.5 && a.ligero && a.reps === 15 && textoAjuste(a) === 'Más de 30 repeticiones: este peso se te ha quedado corto. Sube a 12,5 kg y vuelve a tu rango',
  'más de 30 repeticiones: sube (10 → 12,5 kg) y vuelve al rango');
check(ajusteLigero({ previa: { kg: 100, reps: 35 }, nombre: maquina })?.kg === 110 && ajusteLigero({ previa: { kg: 60, reps: 31 }, nombre: maquina })?.kg === 65 && ajusteLigero({ previa: { kg: 10, reps: 30 }, nombre: polea }) === null
  && ajusteLigero({ previa: { kg: 10, reps: 32 }, nombre: polea, subir: false }) === null && ajusteLigero({ previa: { kg: 10, reps: 45 }, nombre: 'Plancha', porTiempo: true }) === null
  && ajusteLigero({ previa: { kg: 10, reps: 32 }, nombre: polea, kgFijado: true }) === null,
  'un 10 % (al menos un salto); 30 aún vale; no si no se puede subir, por tiempo o con kilos fijados');
check(ajusteCarga({ previa: { kg: 10, reps: 32, rpe: 6 }, objetivo: O8, reps: 15, minimo: 10, nombre: polea }).ligero && ajusteCarga({ previa: { kg: 30, reps: 15, rpe: 9.5 }, objetivo: O8, minimo: 10, nombre: polea }).kg === 27.5
  && ajusteCarga({ previa: { kg: 60, reps: 4 }, objetivo: O8, minimo: 6, nombre: banca }).corto === 2 && ajusteCarga({ previa: { kg: 60, reps: 8, rpe: 8 }, objetivo: O8, minimo: 6, nombre: banca }) === null,
  'los tres juntos, en su orden; una serie normal, nada');
check(ajusteCarga({ previa: { kg: 60, reps: 4 }, minimo: 6, nombre: banca, kgFijado: true }) === null && ajusteCarga({ previa: { kg: 60, reps: 4 }, minimo: 6, nombre: banca, kgFijado: true, kgFijadoCoach: false })?.kg === 55
  && ajusteCarga({ previa: { kg: 10, reps: 32 }, reps: 15, nombre: polea, kgFijado: true, kgFijadoCoach: false })?.kg === 12.5 && ajusteCarga({ previa: { kg: 30, reps: 15, rpe: 9.5 }, objetivo: O8, minimo: 10, nombre: polea, kgFijado: true, kgFijadoCoach: false }) === null,
  'con kilos de un coach, nada; con los que pone la app en FBE Esencial, sí al quedarse corto o pasar de 30 (las series largas, como el ajuste de siempre)');
check(cuentaSerie({ reps: 31, rpe: 9 }) === false && cuentaSerie({ reps: 30, rpe: 9 }) === true && cuentaSerie({ reps: 45, rpe: 9 }, { porTiempo: true }) === true && demasiadoLigera({ reps: 31 }) && !demasiadoLigera({ reps: 60 }, { porTiempo: true }),
  'una serie de más de 30 repeticiones no cuenta para el volumen (las que van por tiempo, sí)');

console.log('\n«Por qué este rango»');
const pq = (nombre, tipo, reps_min, reps_max, extra = {}) => porQueRango({ ejercicio: { nombre, tipo: [tipo], ...extra.ej }, pauta: { reps_min, reps_max, prioridad: extra.prioridad || 'media' } });
check(pq('Sentadilla con barra', 'basico', 6, 10) === 'De 6 a 10: es un ejercicio grande, y aquí el peso es lo que más cuenta.'
  && pq('Remo en polea baja', 'multiarticular', 8, 12) === 'De 8 a 12: peso suficiente y repeticiones para notar bien el músculo.'
  && pq('Curl de bíceps con mancuernas', 'aislamiento', 10, 15) === 'De 10 a 15: en un ejercicio pequeño, el gesto se controla mejor con algo menos de peso y más repeticiones.'
  && pq('Abducciones en máquina', 'aislamiento', 12, 20) === 'De 12 a 20: un músculo pequeño que responde bien a series largas.'
  && pq('Gemelo sentado en máquina', 'aislamiento', 10, 20) === 'De 10 a 20: un músculo pequeño que responde bien a series largas.',
  'las cuatro frases aprobadas, cada una con su rango');
check(pq('Sentadilla con barra', 'basico', 3, 5) === null && pq('Remo en polea baja', 'multiarticular', 10, 12) === null && pq('Jalón al pecho prono', 'multiarticular', 10, 15) === 'De 10 a 15: aquí importa más notar el músculo que mover mucho peso.' && pq('Face pull', 'multiarticular', 10, 15) === 'De 10 a 15: aquí importa más notar el músculo que mover mucho peso.' && pq('Remo en polea baja', 'multiarticular', 10, 15, { prioridad: 'baja' }) === null
  && pq('Hip thrust', 'multiarticular', 8, 12) === 'De 8 a 12: peso suficiente y repeticiones para notar bien el músculo.' && pq('Plancha', 'aislamiento', 30, 45, { ej: { por_tiempo: true } }) === null
  && pq('Sentadilla con barra', 'basico', 8, 12, { prioridad: 'baja' }) === null && porQueRango({ ejercicio: { nombre: 'X' }, pauta: { reps_min: 8, reps_max: 12 } }) === null && porQueRango({}) === null,
  'el jalón y el face pull, con su frase; nada si la pauta lleva otras repeticiones, si el rango no tiene frase (un remo de prioridad baja), por tiempo o sin tipo');

console.log('\nLa ficha 20');
const f = conceptoDe('carga');
check(f?.numero === 20 && f.titulo === 'Qué peso y cuántas repeticiones' && f.pasos.length === 4 && f.fuentes.join() === 'morton2016,schoenfeld2017c,lasevicius2018,halperin2022' && f.fuentes.every((k) => /^\d{8}$/.test(FUENTES[k][1])),
  'cuatro pasos y sus cuatro fuentes, con su PMID');
check(/49 hombres entrenados/.test(f.porque.texto) && /21 estudios/.test(f.porque.texto) && /20 % del máximo/.test(f.porque.texto) && /entre un 5 y un 10 %/.test(f.pasos[2].texto) && /entre 6 y 15/.test(f.idea), 'los textos, los aprobados (con sus cifras)');
check(SEMANAS_EQUIPO[7].join() === 'carga,descarga' && SEMANAS_EQUIPO[6][0] === 'reparto' && ORDEN.indexOf('carga') === ORDEN.indexOf('reparto') + 1, 'en FBE Equipo, la semana siguiente a «Cómo repartir la semana»; en FBE Esencial, justo detrás');
check(![f.idea, f.porque.texto, f.pregunta.r, ...f.pasos.map((p) => p.texto)].some((t) => /libro|cap[ií]tulo/i.test(t)), 'sin nombrar el libro');

console.log(`\n${ok} bien${fallos ? `, ${fallos} mal` : ''}`);
if (fallos) process.exit(1);
