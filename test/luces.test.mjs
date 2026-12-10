// (4/12/2026, capítulo de distribución y frecuencia, punto 7) Las cuatro luces de la semana (frases aprobadas el 3/12/2026).
import { lucesSemana, lineaLucesCoach, fraseCoach, TITULO_LUCES, ORDEN_LUCES, NOMBRE_LUZ } from '../web/src/logica/luces.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const BIEN = { hechas: 4, previstas: 4, llegaMal: false, checkin: { energia: 4, recuperacion: 4 }, lejos: 2, conEsfuerzo: 40, nivel: 'intermedio',
  volumen: { pectoral: { total: 10 }, espalda: { total: 12 }, deltoides: { total: 10 }, cuadriceps: { total: 11 }, gluteo: { total: 10 }, isquiotibiales: { total: 8 } } };
const estado = (r) => ORDEN_LUCES.map((k) => r.luces[k][0]).join('');

check(TITULO_LUCES === 'Tu semana, en cuatro luces' && ORDEN_LUCES.join() === 'constancia,recuperacion,esfuerzo,series' && NOMBRE_LUZ.recuperacion === 'Recuperación', 'cuatro luces, en su orden');
{
  const r = lucesSemana(BIEN);
  check(estado(r) === 'vvvv' && r.primera === null && r.frase === 'Las cuatro en verde. No toques nada: así se progresa.' && lineaLucesCoach('Ana', r) === null, 'las cuatro en verde');
  check(estado(lucesSemana({})) === 'vvvv' && estado(lucesSemana({ previstas: 0, conEsfuerzo: 3, lejos: 3 })) === 'vvvv', 'sin datos, verde: la app no castiga lo que no sabe');
}
{
  const r = lucesSemana({ ...BIEN, hechas: 3 });
  check(estado(r) === 'avvv' && r.frase === 'Lo primero, venir: esta semana hiciste 3 de tus 4 sesiones.', 'constancia: 3 de 4');
  check(estado(lucesSemana({ ...BIEN, hechas: 4, previstas: 5 })) === 'vvvv' && estado(lucesSemana({ ...BIEN, hechas: 2, previstas: 3 })) === 'avvv' && estado(lucesSemana({ ...BIEN, hechas: 0, previstas: 2 })) === 'avvv', 'con cuatro de cinco, verde; con dos de tres, ámbar');
}
{
  check(lucesSemana({ ...BIEN, llegaMal: true }).frase === 'Estás llegando justo a tus sesiones. Antes que añadir nada: dormir y comer bien.' && estado(lucesSemana({ ...BIEN, checkin: { energia: 2, recuperacion: 5 } })) === 'vavv' && estado(lucesSemana({ ...BIEN, checkin: null })) === 'vvvv', 'recuperación: llega mal o su check-in viene bajo');
  check(lucesSemana({ ...BIEN, lejos: 21 }).frase === 'Muchas de tus series se quedan lejos. Aprieta un poco más antes de añadir trabajo.' && estado(lucesSemana({ ...BIEN, lejos: 20 })) === 'vvvv' && estado(lucesSemana({ ...BIEN, lejos: 5, conEsfuerzo: 5 })) === 'vvvv', 'esfuerzo: más de la mitad de sus series, lejos (con seis o más apuntadas)');
  const s = lucesSemana({ ...BIEN, volumen: { ...BIEN.volumen, espalda: { total: 4 }, gluteo: { total: 8 } } });
  check(estado(s) === 'vvva' && s.musculo === 'espalda' && s.frase === 'Vas corto de series en espalda: es lo siguiente que mejorar.', 'series: el músculo grande que más corto va');
  check(estado(lucesSemana({ ...BIEN, volumen: { ...BIEN.volumen, espalda: { total: 4 } }, objetivo: { espalda: [4, 10] } })) === 'vvvv' && estado(lucesSemana({ ...BIEN, volumen: { ...BIEN.volumen, espalda: { total: 0 } }, pautados: ['pectoral', 'cuadriceps'] })) === 'vvvv',
    'manda el rango que le haya puesto su coach; y un músculo que su plan no lleva no cuenta');
  check(estado(lucesSemana({ ...BIEN, nivel: null, volumen: {} })) === 'vvvv' && estado(lucesSemana({ ...BIEN, volumen: null })) === 'vvvv', 'sin nivel o sin volumen, la de series no se enciende');
}
{
  const r = lucesSemana({ ...BIEN, hechas: 2, llegaMal: true, lejos: 30, volumen: { ...BIEN.volumen, pectoral: { total: 3 } } });
  check(estado(r) === 'aaaa' && r.primera === 'constancia' && /^Lo primero, venir/.test(r.frase) && r.ambar.length === 4, 'con varias en ámbar, una sola frase: la de la primera');
  check(lineaLucesCoach('Ana', r) === 'Ana: constancia, recuperación, esfuerzo y series en ámbar esta semana.' && lineaLucesCoach('Ana', lucesSemana({ ...BIEN, llegaMal: true, lejos: 30 })) === 'Ana: recuperación y esfuerzo en ámbar esta semana.' && lineaLucesCoach(null, lucesSemana({ ...BIEN, hechas: 1 })) === 'constancia en ámbar esta semana.', 'para el coach, cuáles');
  check(fraseCoach(r) === 'Lo primero, que venga: esta semana hizo 2 de sus 4 sesiones.' && fraseCoach(lucesSemana({ ...BIEN, volumen: { ...BIEN.volumen, espalda: { total: 4 } } })) === 'Va corto de series en espalda: es lo siguiente que mejorar.' && /^Está llegando justo/.test(fraseCoach(lucesSemana({ ...BIEN, llegaMal: true }))) && /^Las cuatro en verde/.test(fraseCoach(lucesSemana(BIEN))), 'y la frase, dicha de su atleta');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
