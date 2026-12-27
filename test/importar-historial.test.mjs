// (27/12/2026, las seis mejoras de FBE Esencial, 6) «Traer mis pesos de otra app»: leer el archivo de Hevy, Strong o FitNotes
// (o cualquier tabla parecida), sacar de ahí sus kilos para unas diez repeticiones y casarlos con los ejercicios de su
// rutina. Uso: node test/importar-historial.test.mjs
import { readFileSync } from 'node:fs';
import { leerTabla, columnasDe, origenDe, fechaDe, numeroDe, leerHistorial, redondeaAbajo, kilosPara, porEjercicio, queEs, casan, conDosMancuernas, emparejar, textoDe, ERRORES, SEMANAS_VALE } from '../web/src/logica/importar-historial.js';
import { APAGADO, encendido } from '../web/src/logica/esencial-respuestas.js';
import { REVISAR_POR } from '../web/src/logica/esencial-ajustes.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const HOY = '2026-12-27';

console.log('La tabla');
check(igual(leerTabla('\uFEFFa,b\r\n1,"dos, y ""tres"""\r\n\r\n4,"cinco\nseis"'), [['a', 'b'], ['1', 'dos, y "tres"'], ['4', 'cinco\nseis']]), 'BOM, comillas, comas y saltos dentro de las comillas, y las líneas vacías fuera');
check(igual(leerTabla('Date;Reps\n2026-01-01;5'), [['Date', 'Reps'], ['2026-01-01', '5']]) && leerTabla('a\tb\n1\t2')[1].length === 2, 'con punto y coma y con tabulador');
check(leerTabla('').length === 0 && leerTabla(null).length === 0, 'un archivo vacío no rompe nada');

console.log('Fechas y números');
check(fechaDe('2026-12-12 10:00:00') === '2026-12-12' && fechaDe('12 Dec 2026, 18:05') === '2026-12-12' && fechaDe('3 dic 2026, 18:05') === '2026-12-03' && fechaDe('Dec 5, 2026') === '2026-12-05'
  && fechaDe('15/01/2026') === '2026-01-15' && fechaDe('3 de enero de 2026') === '2026-01-03', 'las fechas de cada app, en inglés y en español');
check(fechaDe('') === null && fechaDe('ayer') === null && fechaDe('2026-02-31') === null && fechaDe('0001-01-01') === null, 'lo que no es una fecha, nada');
check(numeroDe('82,5') === 82.5 && numeroDe('82.5') === 82.5 && numeroDe('1,025.5') === 1025.5 && numeroDe('1.025,5') === 1025.5 && numeroDe('') === null && numeroDe('x') === null, 'los números, con coma o con punto');

const HEVY = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Torso","12 dic 2026, 18:05","12 dic 2026, 19:10","","Bench Press (Barbell)","","",0,"warmup",40,10,,,
"Torso","12 dic 2026, 18:05","12 dic 2026, 19:10","","Bench Press (Barbell)","","",1,"normal",80,8,,,8
"Torso","12 dic 2026, 18:05","12 dic 2026, 19:10","","Bench Press (Barbell)","","",2,"normal",77.5,9,,,9
"Torso","12 dic 2026, 18:05","12 dic 2026, 19:10","","Lat Pulldown (Cable)","","",0,"normal",62.5,12,,,
"Torso","12 dic 2026, 18:05","12 dic 2026, 19:10","","Plank","","",0,"normal",,,,60,
"Pierna","5 mar 2025, 18:05","5 mar 2025, 19:10","","Leg Press (Machine)","","",0,"normal",180,10,,,`;
const STRONG = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2026-12-10 07:00:00,"Pierna",1h,"Squat (Barbell)",W,60.0,8,0,0,"","",
2026-12-10 07:00:00,"Pierna",1h,"Squat (Barbell)",1,100.0,5,0,0,"","",8
2026-12-10 07:00:00,"Pierna",1h,"Squat (Barbell)",Rest Timer,0,0,0,120,"","",`;

console.log('El archivo de cada app');
const h = leerHistorial(HEVY);
check(!h.error && h.origen === 'Hevy' && h.series.length === 4 && !h.dudaUnidad && h.series[0].kg === 80 && h.series[0].fecha === '2026-12-12' && h.series[0].rpe === 8, 'Hevy: sus series de verdad (sin el calentamiento ni la plancha), con su fecha y su RPE');
const s = leerHistorial(STRONG);
check(!s.error && s.origen === 'Strong' && s.series.length === 1 && s.series[0].kg === 100 && s.dudaUnidad, 'Strong: sin el calentamiento ni el descanso, y avisa de que no dice si son kilos o libras');
check(Math.abs(leerHistorial(STRONG, { unidad: 'lb' }).series[0].kg - 45.36) < 0.01, 'y si son libras, a kilos');
const lbs = leerHistorial(HEVY.replace('weight_kg', 'weight_lbs').replace('distance_km', 'distance_miles'));
check(!lbs.dudaUnidad && Math.abs(lbs.series[0].kg - 36.29) < 0.01, 'Hevy en libras lo dice en la columna: a kilos sin preguntar');
const fn = leerHistorial('Date,Exercise,Category,Weight (kgs),Reps\n2026-12-01,Barbell Row,Back,70,8');
check(fn.origen === 'FitNotes' && fn.series[0].kg === 70, 'FitNotes');
check(leerHistorial('Fecha;Ejercicio;Peso (kg);Repeticiones\n01/12/2026;Remo con barra;70,5;8').series[0].kg === 70.5, 'una hoja propia en español, con punto y coma');
check(leerHistorial('').error === 'vacio' && leerHistorial('hola\nadios').error === 'columnas' && leerHistorial('date,exercise,weight,reps\n2026-01-01,Remo,0,0').error === 'sin_series', 'y si no es eso, dice qué pasa');
check(['vacio', 'columnas', 'sin_series', 'grande', 'leer'].every((k) => ERRORES[k]), 'cada error con su frase');
check(leerHistorial('date,exercise,weight,reps\n2026-01-01,=cmd(),5000,10\n2026-01-01,"<b>Remo</b>",70,10').series.length === 1, 'los pesos imposibles se tiran');

console.log('Los kilos de partida');
check(redondeaAbajo(82.4) === 80 && redondeaAbajo(82.5) === 82.5 && redondeaAbajo(7.9) === 7 && redondeaAbajo(10) === 10, 'siempre hacia abajo (de kilo en kilo por debajo de 10)');
check(kilosPara([{ kg: 80, reps: 8, fecha: '2026-12-12' }, { kg: 85, reps: 8, fecha: '2026-11-01' }, { kg: 100, reps: 3, fecha: '2026-12-12' }]).kg === 80, 'con series de 8 a 12, el peso del último día que las hizo');
const f = kilosPara([{ kg: 100, reps: 5, rpe: 8, fecha: '2026-12-10' }]);
check(f.kg === 87.5, `sin ellas, desde su mejor serie y dejando dos en reserva (100 × 5 con dos en reserva: ${f.kg} kg)`);
check(kilosPara([{ kg: 20, reps: 25, fecha: '2026-12-10' }]) === null && kilosPara([]) === null, 'solo con series muy largas, no se inventa nada');
// (como en una exportación real de Strong: la barra vacía de calentar, sin marcar)
const cal = kilosPara([{ kg: 20, reps: 10, fecha: '2026-12-10' }, { kg: 100, reps: 3, fecha: '2026-12-10' }, { kg: 105, reps: 2, fecha: '2026-12-03' }]);
check(cal.kg === 80 && cal.serie.kg === 105, `la barra vacía para diez no es su peso: sale de su mejor serie (${cal.kg} kg)`);
check(kilosPara([{ kg: 40, reps: 10, fecha: '2026-12-10' }, { kg: 80, reps: 8, fecha: '2026-12-10' }]).kg === 80 && kilosPara([{ kg: 70, reps: 12, fecha: '2026-12-10' }, { kg: 100, reps: 3, fecha: '2026-12-08' }]).kg === 70, 'y las de verdad cuentan igual que antes');
const pe = porEjercicio(h.series, HOY);
check(pe.length === 3 && pe[0].nombre === 'Bench Press (Barbell)' && pe[0].kg === 80 && !pe[0].viejo, 'por ejercicio, el que más hizo primero');
check(pe.find((x) => /Leg Press/.test(x.nombre)).viejo, `lo de hace más de ${SEMANAS_VALE} semanas queda marcado`);

console.log('Qué ejercicio es');
const es = (n, mov, mat) => { const q = queEs(n); return q?.mov === mov && (mat === undefined || q.materiales.join() === mat); };
check(es('Bench Press (Barbell)', 'pecho', 'barra') && es('Press de Banca (Barra)', 'pecho', 'barra') && es('Press banca', 'pecho', 'barra'), 'el press banca, en inglés, en español y como en la biblioteca');
check(es('Chest Press (Machine)', 'pecho', 'maquina') && es('Press de pecho en máquina', 'pecho', 'maquina') && es('Squat (Smith Machine)', 'sentadilla', 'multipower'), 'en máquina y en multipower');
check(es('Calf Press (Machine)', 'gemelo') && es('Leg Press (Machine)', 'prensa') && es('Prensa de piernas', 'prensa') && !queEs('Prensa de piernas').matices.includes('pie'), 'el gemelo en la prensa no es la prensa');
check(es('Hip Adduction (Machine)', 'aduccion') && es('Hip Abduction (Machine)', 'abduccion') && es('Romanian Deadlift (Dumbbell)', 'pm-rumano', 'mancuernas') && es('Deadlift (Barbell)', 'pm', 'barra'), 'aducción y abducción, y los dos pesos muertos');
check(es('Triceps Pushdown', 'ext-triceps', 'polea') && es('Extensiones desde polea alta con barra V1/2/3', 'ext-triceps', 'polea') && es('Jalón al pecho', 'jalon', 'polea'), 'en la polea, «barra» es el agarre');
check(queEs('Plank') === null && queEs('') === null && casan('Plank', 'Plancha') === 0, 'lo que no conoce, no lo adivina');

console.log('Cuándo es el mismo');
for (const [a, b, n, q] of [
  ['Press banca', 'Bench Press (Barbell)', 3, 'press banca con barra'], ['Press banca', 'Bench Press (Dumbbell)', 1, 'con mancuernas es otro'], ['Press banca', 'Incline Bench Press (Barbell)', 1, 'inclinado es otro'],
  ['Press inclinado con mancuernas', 'Incline Bench Press (Dumbbell)', 3, 'inclinado con mancuernas'], ['Jalón al pecho prono', 'Lat Pulldown (Cable)', 3, 'jalón'], ['Leg curl tumbado', 'Seated Leg Curl (Machine)', 1, 'el femoral sentado no es el tumbado'],
  ['Leg curl sentado', 'Seated Leg Curl (Machine)', 3, 'el femoral sentado'], ['Leg curl sentado', 'Leg Curl (Machine)', 2, 'sin decir cómo, hay que confirmarlo'], ['Remo con mancuerna a una mano', 'Dumbbell Row', 1, 'a una mano hay que elegirlo'],
  ['Elevaciones laterales con mancuernas de pie', 'Lateral Raise (Dumbbell)', 3, 'laterales'], ['Elevaciones laterales en polea baja unllateral/egipcias', 'Lateral Raise (Dumbbell)', 1, 'laterales en polea'],
  ['Hip thrust', 'Hip Thrust (Barbell)', 3, 'hip thrust'], ['Leg extensions', 'Leg Extension (Machine)', 3, 'extensiones de cuádriceps'], ['Prensa de piernas', 'Leg Press (Machine)', 3, 'prensa'],
  ['Remo gironda', 'Seated Cable Row - Bar Grip', 3, 'el remo sentado en polea es la gironda'], ['Remo gironda alto', 'Seated Cable Row - Bar Grip', 1, 'y la gironda alta, otro'], ['Sentadilla Safety bar', 'Squat (Barbell)', 1, 'la barra de seguridad pesa distinto'], ['Peso muerto convencional', 'Romanian Deadlift (Barbell)', 0, 'el rumano no es el convencional'],
]) { const v = casan(a, b); check(v === n, `${q} (${v})`); }

console.log('Con dos mancuernas');
check(['Incline Bench Press (Dumbbell)', 'Lateral Raise (Dumbbell)', 'Curl de bíceps con mancuernas', 'Bulgarian Split Squat (Dumbbell)', 'Romanian Deadlift (Dumbbell)'].every(conDosMancuernas), 'en las que se cogen dos, se pregunta cómo las apuntaba');
check(!['Goblet Squat (Dumbbell)', 'Dumbbell Row', 'Single Arm Row (Dumbbell)', 'Bench Press (Barbell)', 'Concentration Curl', 'Plank'].some(conDosMancuernas), 'con una sola, o sin mancuernas, no');
const mm = [{ fecha: '2026-12-10', ejercicio: 'Incline Bench Press (Dumbbell)', kg: 60, reps: 8 }, { fecha: '2026-12-10', ejercicio: 'Bench Press (Barbell)', kg: 80, reps: 8 }];
const [m1, m2] = [porEjercicio(mm, HOY), porEjercicio(mm, HOY, { mancuernas: 'dos' })];
const de = (l, n) => l.find((x) => x.nombre.includes(n));
check(de(m1, 'Incline').par && de(m1, 'Incline').kg === 60 && de(m2, 'Incline').kg === 30 && de(m2, 'Barbell').kg === 80, 'si sumaba las dos, la mitad; la barra no cambia');
check(textoDe(de(m2, 'Incline')) === 'Incline Bench Press (Dumbbell): 60 kg entre las dos × 8, el 10 dic 2026', 'y se ve lo que apuntó');

console.log('Con su rutina');
const rutina = [{ id: 'a', nombre: 'Press banca' }, { id: 'b', nombre: 'Jalón al pecho' }, { id: 'c', nombre: 'Prensa de piernas' }, { id: 'd', nombre: 'Curl de bíceps con mancuernas' }];
const e = emparejar(rutina, pe);
check(e[0].seguro && e[0].de.kg === 80 && e[1].seguro && e[1].de.kg === 62.5, 'lo mismo y reciente, puesto');
check(!e[2].seguro && e[2].de?.kg === 180, 'lo mismo pero de hace mucho: se enseña, sin ponerlo');
check(!e[3].de && !e[3].seguro && e[3].opciones.length === 0, 'lo que no hizo, en blanco');
const dos = emparejar([{ id: 'a', nombre: 'Press banca' }], porEjercicio([{ fecha: '2026-12-01', ejercicio: 'Bench Press (Barbell)', kg: 80, reps: 8 }, { fecha: '2026-12-01', ejercicio: 'Press plano con barra', kg: 60, reps: 8 }], HOY));
check(!dos[0].seguro && dos[0].opciones.length === 2, 'con dos que dicen cosas distintas, elige él');
check(textoDe(e[0].de) === 'Bench Press (Barbell): 80 kg × 8, el 12 dic 2026', 'y se ve de dónde sale cada peso');

console.log('Encendido, y sin salir del móvil');
check(!APAGADO.has('traer_pesos') && encendido('traer_pesos') && !!REVISAR_POR.traer_pesos, 'encendido para todos (15b, 27/12/2026), con su ficha en el panel');
const ui = readFileSync(new URL('../web/src/ui/atleta/EsencialTraerPesos.jsx', import.meta.url), 'utf8');
check(!/fetch\(|storage|\bsubir\(|upload|apuntarKilosPartida|backend/.test(ui.replace(/\/\/.*$/gm, '')), 'la hoja lee el archivo en el móvil: ni lo sube ni guarda nada por su cuenta');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
