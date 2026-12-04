// (4/12/2026, capítulo de distribución y frecuencia, punto 6) La sesión que se saltó la semana pasada, la primera de esta.
import { sesionSaltada, textoSaltada, cambiosSaltada, BOTON_SALTADA, BOTON_LA_DE_HOY, MIN_SESIONES_SALTADA } from '../web/src/logica/saltada.js';
import { queToca } from '../web/src/logica/plan.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const W1 = { id: 'w1', bloque_id: 'b', numero: 3, fecha_inicio: '2026-11-23' };
const W2 = { id: 'w2', bloque_id: 'b', numero: 4, fecha_inicio: '2026-11-30' };
const HOY = '2026-12-01';   // martes de la semana 4
const ses = (sem, hechas, extra = {}) => ['Torso A', 'Pierna A', 'Torso B', 'Pierna B'].map((nombre, i) => ({ id: `${sem}-${i}`, nombre, orden: i + 1, completada: hechas.includes(i), ...(extra[i] || {}) }));
const con = (antes, estas, mas = {}) => sesionSaltada({ semanas: [W1, W2], sesiones: { w1: antes, w2: estas }, actual: W2, hoy: HOY, ...mas });

console.log('Cuándo se propone');
{
  const x = con(ses('a', [0, 1, 2]), ses('e', []));
  check(x && x.saltada.id === 'a-3' && x.esta.id === 'e-3' && x.primera.id === 'e-0', 'una sin hacer de cuatro: su igual de esta semana, por delante de la que tocaba');
  check(textoSaltada(x) === 'La semana pasada se te quedó Pierna B sin hacer. Hoy puedes empezar por ella.' && BOTON_SALTADA === 'Empezar por ella' && BOTON_LA_DE_HOY === 'Hacer la de hoy', 'con su frase y sus dos botones');
  check(con(ses('a', [0, 2, 3]), ses('e', []))?.esta.id === 'e-1', 'también si la que faltó fue una de en medio');
}
console.log('Cuándo no');
check(con(ses('a', [1, 2, 3]), ses('e', [])) === null, 'si la que faltó es la primera: ya es la que toca');
check(con(ses('a', [0, 1]), ses('e', [])) === null && con(ses('a', [0, 1, 2, 3]), ses('e', [])) === null, 'con dos sin hacer (manda la constancia) o con todas hechas');
check(con(ses('a', [0, 1, 2]), ses('e', [0])) === null, 'con la semana ya empezada');
check(con(ses('a', [0, 1, 2]).slice(2), ses('e', []).slice(2)) === null && MIN_SESIONES_SALTADA === 3, 'con menos de tres sesiones a la semana (una de dos es media semana)');
check(con(ses('a', [0, 1, 2]), ses('e', []), { microciclos: true }) === null, 'en quien va por microciclos');
check(sesionSaltada({ semanas: [{ ...W1, esencial_cierre: 'pausa' }, W2], sesiones: { w1: ses('a', [0, 1, 2]), w2: ses('e', []) }, actual: W2, hoy: HOY }) === null, 'tras una semana en pausa');
check(sesionSaltada({ semanas: [{ ...W1, bloque_id: 'otro' }, W2], sesiones: { w1: ses('a', [0, 1, 2]), w2: ses('e', []) }, actual: W2, hoy: HOY }) === null && sesionSaltada({ semanas: [W2], sesiones: { w2: ses('e', []) }, actual: W2, hoy: HOY }) === null, 'en la primera semana de un bloque (no hay semana anterior suya)');
check(con(ses('a', [0, 1, 2]), ses('e', []).map((s, i) => (i === 3 ? { ...s, nombre: 'Cuerpo entero' } : s))) === null, 'si esta semana no hay una sesión igual');
{
  const descanso = ses('e', [], { 0: { dia_previsto: '2026-12-02' }, 3: { dia_previsto: '2026-12-04' } });
  check(con(ses('a', [0, 1, 2]), descanso) === null, 'en un día de descanso de su plan (se propone el día que entrena)');
}
{
  const carreras = (l) => [...l, { id: 'c', nombre: 'Rodaje', orden: 9, completada: false, tipo: 'carrera' }];
  const x = sesionSaltada({ semanas: [W1, W2], sesiones: { w1: carreras(ses('a', [0, 1, 2])), w2: carreras(ses('e', [])) }, actual: W2, hoy: HOY, cuenta: (s) => s.tipo !== 'carrera' });
  check(x?.esta.id === 'e-3', 'las carreras no cuentan: van por su lado');
}

console.log('Empezar por ella');
{
  const estas = ses('e', []);
  const x = con(ses('a', [0, 1, 2]), estas);
  const c = cambiosSaltada(x, W2, HOY);
  check(c.length === 1 && c[0].id === 'e-3' && c[0].dia_previsto === HOY, 'sin plan: se le pone hoy');
  const despues = estas.map((s) => ({ ...s, ...(c.find((k) => k.id === s.id) || {}) }));
  check(queToca(despues, W2, HOY).siguiente.id === 'e-3' && con(ses('a', [0, 1, 2]), despues) === null, 'y pasa a ser la de hoy (la propuesta ya no sale)');
}
{
  const estas = ses('e', [], { 0: { dia_previsto: HOY }, 3: { dia_previsto: '2026-12-04' } });
  const x = con(ses('a', [0, 1, 2]), estas);
  const c = cambiosSaltada(x, W2, HOY);
  check(x?.primera.id === 'e-0' && c.length === 2 && c[0].dia_previsto === HOY && c[1].id === 'e-0' && c[1].dia_previsto === '2026-12-04', 'con plan: se cambian los días (la que tocaba hoy pasa al día de la otra)');
  const pasada = ses('e', [], { 0: { dia_previsto: HOY }, 3: { dia_previsto: '2026-11-30' } });
  check(con(ses('a', [0, 1, 2]), pasada)?.primera.id === 'e-0' && cambiosSaltada(con(ses('a', [0, 1, 2]), pasada), W2, HOY)[1].dia_previsto === null, 'y si el día de la otra ya pasó, la que tocaba se queda sin día');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
