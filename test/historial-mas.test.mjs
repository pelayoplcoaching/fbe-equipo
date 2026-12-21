// (21/12/2026) «Pregunta a tu historial», ampliada (logica/ia-historial-mas.js): qué entiende y qué contesta
import { leerPreguntaMas, responderHistorialMas, cambioDe, leerRespuestaMas, instruccionesMas, QUE_MAS } from '../web/src/logica/ia-historial-mas.js';
import { leerPregunta, periodoDe } from '../web/src/logica/ia-historial.js';
import { sumarDias, lunesDe } from '../web/src/logica/fechas.js';
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const HOY = '2026-12-16'; // miércoles
const EJ = [{ id: 'sq', nombre: 'Sentadilla trasera', veces: 40 }, { id: 'pb', nombre: 'Press banca', veces: 35 }, { id: 'pm', nombre: 'Peso muerto', veces: 30 }, { id: 'pmr', nombre: 'Peso muerto rumano', veces: 12 }, { id: 'dom', nombre: 'Dominadas pronas', veces: 20 }, { id: 'pmil', nombre: 'Press militar', veces: 15 }, { id: 'rem', nombre: 'Remo con barra', veces: 10 }];
// lo que hace la pantalla: primero el lector nuevo; si no es de las suyas, el de siempre
const lee = (q) => leerPreguntaMas(q, { ejercicios: EJ, hoy: HOY }) || leerPregunta(q, { ejercicios: EJ, hoy: HOY });
console.log('Qué entiende');
const BANCO = [
  ['¿He mejorado en sentadilla desde el verano?', 'mejora', 'sq', '2026-06-21'],
  ['¿Estoy progresando en press banca?', 'mejora', 'pb'],
  ['¿Cómo voy en peso muerto?', 'mejora', 'pm'],
  ['he subido en dominadas este año', 'mejora', 'dom', '2026-01-01'],
  ['¿Estoy estancado en banca?', 'mejora', 'pb'],
  ['¿he perdido fuerza en sentadilla desde octubre?', 'mejora', 'sq', '2026-10-01'],
  ['evolución del press militar', 'mejora', 'pmil'],
  ['¿En qué ejercicio he mejorado más?', 'mejora_top'],
  ['¿en qué he progresado más desde septiembre?', 'mejora_top', null, '2026-09-01'],
  ['¿Qué semana entrené más?', 'semana_top'],
  ['¿Cuál fue mi mejor semana?', 'semana_top'],
  ['¿en qué semana hice más series?', 'semana_top'],
  ['¿Qué mes entrené más este año?', 'mes_top', null, '2026-01-01'],
  ['mi mejor mes', 'mes_top'],
  ['¿en qué mes moví más kilos?', 'mes_top'],
  ['¿Qué ejercicio hago más?', 'mas_hago'],
  ['¿cuáles son los ejercicios que más he hecho este año?', 'mas_hago', null, '2026-01-01'],
  ['¿Cuántos días entreno a la semana?', 'media'],
  ['¿cuántas series hago por semana?', 'media'],
  ['¿cuánto entreno de media?', 'media'],
  ['¿Qué día de la semana entreno más?', 'dia_semana'],
  ['¿qué días suelo entrenar?', 'dia_semana'],
  ['¿Cuántas series de espalda hice este mes?', 'musculo', null, '2026-12-01'],
  ['¿cuánto he entrenado pecho esta semana?', 'musculo', null, '2026-12-14'],
  ['series de glúteo en noviembre', 'musculo', null, '2026-11-01'],
  ['¿cuántas series de hombro hago?', 'musculo'],
  ['¿Cuál es mi mejor serie de 5 en banca?', 'a_reps', 'pb'],
  ['mi récord a 3 repeticiones en sentadilla', 'a_reps', 'sq'],
  ['¿Cuánto tiempo he estado sin entrenar?', 'paron'],
  ['¿cuál fue mi parón más largo?', 'paron'],
  ['¿levanto más en sentadilla que hace tres meses?', 'comparar', 'sq'],
  ['sentadilla en octubre contra noviembre', 'comparar', 'sq', '2026-10-01'],
  ['¿entrené más este mes que el pasado?', 'comparar', null, '2026-12-01'],
  ['compara esta semana con la pasada', 'comparar', null, '2026-12-14'],
  ['¿he hecho más series este año que el anterior?', 'comparar', null, '2026-01-01'],
  // lo de siempre sigue igual
  ['¿Cuánto hice en peso muerto en octubre?', 'mejor', 'pm', '2026-10-01'],
  ['cuando hice sentadilla por ultima vez', 'ultima', 'sq'],
  ['cuantas veces entrene en noviembre', 'veces', null, '2026-11-01'],
  ['mi record en banca', 'mejor', 'pb'],
  ['¿cuántas series de sentadilla hice este mes?', 'series', 'sq', '2026-12-01'],
  ['volumen de peso muerto este año', 'volumen', 'pm', '2026-01-01'],
  // no son preguntas a su historial
  ['sentadilla', null], ['press', null], ['hombro', null], ['guía de descansos', null], ['tortilla con más proteína', null], ['ajustes', null], ['pecho', null], ['mejor hora para entrenar', null],
];
let bien = 0;
for (const [q, que, ej, desde] of BANCO) {
  const c = lee(q);
  const vale = que === null ? c === null : c?.que === que && (ej === undefined || (c.ejercicio?.id || null) === (ej || null)) && (desde === undefined || c.periodo?.desde === desde);
  if (vale) bien++; else console.log('    falla:', q, '→', c ? [c.que, c.ejercicio?.id, c.periodo?.desde, c.contra?.desde].join(' ') : 'null');
}
console.log(`    ${bien} de ${BANCO.length}`);
check(bien === BANCO.length, 'el banco de preguntas, entero');

console.log('Los periodos nuevos');
check(periodoDe('desde hace tres meses', HOY).desde === sumarDias(HOY, -90) && periodoDe('desde enero', HOY).desde === '2026-01-01' && periodoDe('desde 2025', HOY).desde === '2025-01-01', '«desde…», hasta hoy');
check(periodoDe('en verano', HOY).hasta === '2026-09-22' && periodoDe('en invierno', HOY).desde === '2025-12-21' && periodoDe('en invierno', HOY).hasta === '2026-03-20', 'las estaciones: la última que ha empezado');

console.log('Lo que contesta, siempre de las series');
const S = [];
const pon = (id, ejercicio, grupos, fecha, kg, reps, n = 1) => { for (let i = 0; i < n; i++) S.push({ ejercicio_id: id, ejercicio, grupos, fecha, sesion_id: `s${fecha}`, kg, reps, numero: i + 1 }); };
// sentadilla: de 100 × 5 en septiembre a 120 × 5 en diciembre
['2026-09-01', '2026-09-08', '2026-10-06', '2026-11-03', '2026-12-01', '2026-12-08'].forEach((f, i) => pon('sq', 'Sentadilla trasera', ['cuadriceps', 'gluteo'], f, [100, 102.5, 107.5, 112.5, 117.5, 120][i], 5, 3));
['2026-09-03', '2026-10-08', '2026-11-05', '2026-12-03'].forEach((f, i) => pon('pb', 'Press banca', ['pectoral', 'triceps', 'deltoides'], f, [80, 80, 82.5, 82.5][i], 5, 4));
['2026-12-01', '2026-12-08', '2026-12-10'].forEach((f, i) => pon('dom', 'Dominadas pronas', ['espalda', 'biceps'], f, 0, [6, 8, 9][i], 2));
const SES = [...new Set(S.map((s) => s.fecha))].map((fecha) => ({ fecha }));
const r = (q) => responderHistorialMas(lee(q), { series: S, sesiones: SES, hoy: HOY });
let x = r('¿He mejorado en sentadilla?');
check(x.lineas[0] === 'Tu 1RM estimado ha subido 20,4 kg (+17 %).' && x.grafica.tipo === 'linea' && x.grafica.puntos.length === 6, `mejora: ${x.lineas.join(' / ')}`);
check(/primeras 4 semanas: 119,6 kg \(102,5 kg × 5, 8 sep\)/.test(x.lineas[1]) && /Las 4 últimas: 140 kg \(120 kg × 5, 8 dic\)/.test(x.lineas[2]), 'lo mejor de sus primeras cuatro semanas contra lo mejor de las cuatro últimas');
x = r('¿estoy progresando en dominadas?');
check(x.lineas[0] === 'Tu mejor serie: de 6 repeticiones (1 dic) a 9 repeticiones (10 dic): +3.', `sin peso, por repeticiones: ${x.lineas[0]}`);
x = r('¿en qué he mejorado más?');
check(x.grafica.filas.length === 2 && x.grafica.filas[0].t === 'Sentadilla trasera' && x.grafica.filas[1].t === 'Press banca', 'en lo que más ha mejorado, por porcentaje; con pocos días no entra (dominadas)');
x = r('sentadilla en octubre contra noviembre');
check(/^En octubre: 1 día, 3 series y 1\.613 kg movidos; 1RM estimado, 125,4 kg\.$/.test(x.lineas[0]) && /Diferencia en el 1RM estimado: −5,9 kg/.test(x.lineas[2]), `comparar: ${x.lineas.join(' / ')}`);
x = r('¿entrené más este mes que el pasado?');
check(/^Este mes: 4 días/.test(x.lineas[0]) && /^El mes pasado: 2 días/.test(x.lineas[1]) && /aún no ha terminado/.test(x.lineas.at(-1)), `este mes contra el pasado, y avisa de que no ha terminado: ${x.lineas.join(' / ')}`);
x = r('¿Qué semana entrené más?');
check(/^La del 30 nov al 6 dic de 2026: 2 días, 9 series/.test(x.lineas[0]) && x.grafica.filas.some((f) => f.si), `su mejor semana: ${x.lineas.join(' / ')}`);
x = r('mi mejor mes');
check(/^Diciembre de 2026: 4 días/.test(x.lineas[0]), `su mejor mes: ${x.lineas[0]}`);
x = r('¿cuántos días entreno a la semana?');
const semanas = (Date.parse('2026-12-07') - Date.parse('2026-08-31')) / 6048e5 + 1;
check(new RegExp(`Cuenta ${semanas} semanas enteras, \\d+ sin entrenar`).test(x.lineas[1]) && /^0,7 días y 3 series por semana/.test(x.lineas[0]), `la media cuenta también las semanas sin entrenar (y no la de ahora): ${x.lineas.join(' / ')}`);
x = r('¿Qué día de la semana entreno más?');
check(x.lineas[0] === 'El martes: 6 veces, de 11 entrenos.' && x.grafica.filas.length === 7, `los días: ${x.lineas[0]}`);
x = r('¿cuántas series de tríceps he hecho este año?');
check(x.lineas[0] === '8 series en 4 días.', `un músculo que ayuda cuenta media serie: ${x.lineas[0]}`);
x = r('¿Cuál es mi mejor serie de 5 en banca?');
check(x.lineas[0] === '82,5 kg × 5 (5 nov).', `a N repeticiones, la primera vez que la hizo: ${x.lineas[0]}`);
x = r('¿cuál fue mi parón más largo?');
check(/^27 días sin entrenar, entre el 8 sep y el 6 oct de 2026\.$/.test(x.lineas[0]) && /^Llevas 6 días desde el último\.$/.test(x.lineas[1]), `el parón: ${x.lineas.join(' / ')}`);
x = r('¿Qué ejercicio hago más?');
check(x.grafica.filas[0].t === 'Sentadilla trasera' && x.grafica.filas[0].txt === '6 sesiones', 'los que más hace, por sesiones');
// sin datos no inventa nada
const nada = QUE_MAS.map((que) => responderHistorialMas({ que, ejercicio: ['mejora', 'a_reps'].includes(que) ? EJ[0] : null, otros: [], grupo: 'espalda', reps: 5, periodo: periodoDe('este mes', HOY), contra: periodoDe('el mes pasado', HOY), metrica: 'dias' }, { series: [], sesiones: [], hoy: HOY }));
check(nada.every((y) => y && y.vacio && y.lineas.length === 1 && !y.grafica && !/NaN|undefined|Infinity/.test(JSON.stringify(y))), 'sin nada apuntado lo dice, en las once');
const todo = BANCO.map(([q]) => q).map((q) => { const c = leerPreguntaMas(q, { ejercicios: EJ, hoy: HOY }); return c ? responderHistorialMas(c, { series: S, sesiones: SES, hoy: HOY }) : null; }).filter(Boolean);
check(todo.length >= 34 && !/NaN|undefined|Infinity|null kg/.test(JSON.stringify(todo.map((y) => [y.titulo, y.lineas, y.grafica]))), 'ninguna respuesta del banco lleva huecos ni cifras rotas');
check(cambioDe([]) === null && cambioDe([S[0]]) === null, 'con un solo día no hay cambio que contar');

console.log('Lo que dice el modelo (solo elige)');
const lm = (t) => leerRespuestaMas(t, { ejercicios: EJ, hoy: HOY });
check(lm('ejercicio: Sentadilla trasera\nmusculo: ninguno\nperiodo: desde 2026-06\nque: mejora')?.periodo.desde === '2026-06-01', 'una mejora desde un mes');
check(lm('ejercicio: ninguno\nmusculo: espalda\nperiodo: mes\nque: musculo (series)')?.grupo === 'espalda', 'un músculo');
check(lm('ejercicio: Curl araña\nmusculo: ninguno\nperiodo: siempre\nque: mejora') === null && lm('ejercicio: ninguno\nmusculo: ninguno\nperiodo: siempre\nque: mejora') === null && lm('ejercicio: ninguno\nmusculo: nalga\nperiodo: siempre\nque: musculo') === null && lm('ejercicio: ninguno\nmusculo: ninguno\nperiodo: 2031\nque: semana_top') === null && lm('Has mejorado 20 kg') === null, 'lo que no está en la lista (o una respuesta suya) no vale');
check(lm('ejercicio: Press banca\nmusculo: ninguno\nperiodo: siempre\nque: mejor') === null, 'lo de antes lo sigue leyendo el de antes');
check(instruccionesMas(EJ, HOY).length < 2600, 'las instrucciones caben de sobra en el modelo');
check(lunesDe(HOY) === '2026-12-14', '(la fecha de las pruebas es un miércoles)');
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
