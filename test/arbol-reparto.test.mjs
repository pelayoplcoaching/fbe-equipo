// (4/12/2026, capítulo de distribución y frecuencia, punto 12) Los retoques del árbol por el reparto.
import { seguidasDelMusculo, pasoSeparar, sesionParaSerie, siguienteEscalon, ESCALONES, textoSeparar, textoEscalon, textoTecho, claveSeparar, claveReparto, SEPARAR_DURA } from '../web/src/logica/arbol-reparto.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const CLAVE = /^[a-z_]{2,24}:[A-Za-z0-9_-]{1,64}$/;

console.log('Separar los días antes de quitar una serie');
{
  const S = [{ id: 'a', nombre: 'Cuerpo entero A', dia: '2026-12-07' }, { id: 'b', nombre: 'Cuerpo entero B', dia: '2026-12-08' }, { id: 'c', nombre: 'Cuerpo entero C', dia: '2026-12-10' }, { id: 'd', nombre: 'Cuerpo entero D', dia: null }];
  const D = { a: ['cuadriceps', 'pectoral'], b: ['cuadriceps'], c: ['pectoral', 'cuadriceps'], d: ['cuadriceps'] };
  const p = seguidasDelMusculo(S, D, 'cuadriceps');
  check(p && p.a === 'Cuerpo entero A' && p.b === 'Cuerpo entero B', 'dos sesiones en días seguidos con un ejercicio grande de ese músculo');
  check(seguidasDelMusculo(S, D, 'pectoral') === null && seguidasDelMusculo(S, D, 'espalda') === null && seguidasDelMusculo(S, D, null) === null && seguidasDelMusculo([], {}, 'cuadriceps') === null, 'con un día entre medias, o si el músculo no se repite, nada (las que no tienen día no cuentan)');
  const L = '2026-12-14';
  const uno = pasoSeparar({ hoy: L, toca: true });
  check(uno.accion === 'separar' && uno.estado.desde === L && pasoSeparar({ hoy: L, toca: false }).accion === null, 'si toca, la tarjeta esta semana');
  check(pasoSeparar({ estado: uno.estado, hoy: L, toca: false }).accion === 'separar' && pasoSeparar({ estado: uno.estado, hoy: '2026-12-21', toca: true }).accion === 'espera', 'al volver a calcular, igual; la segunda semana, espera');
  const tres = pasoSeparar({ estado: uno.estado, hoy: '2026-12-28', toca: true });
  check(SEPARAR_DURA === 2 && tres.accion === null && tres.estado?.desde === L && pasoSeparar({ estado: uno.estado, hoy: '2027-03-08', toca: false }).estado === null, 'a las dos semanas ya no se repite (lo siguiente es la serie de menos); a las doce se olvida');
  check(textoSeparar('Sentadilla', 'Cuerpo entero A', 'Cuerpo entero B') === 'Llevas tres semanas igual en sentadilla y tienes Cuerpo entero A y Cuerpo entero B en días seguidos. Estas dos semanas, deja un día entre medias: primero recuperar.', 'la frase aprobada');
}

console.log('A qué día va la serie de más');
check(sesionParaSerie([{ clave: 0, series: 8 }, { clave: 2, series: 5 }]) === 2 && sesionParaSerie([{ clave: 0, series: 6 }, { clave: 2, series: 6 }]) === 0, 'al día en que ese músculo tiene menos series (a igualdad, el primero)');
check(sesionParaSerie([{ clave: 0, series: 10 }, { clave: 1, series: 9 }]) === 1 && sesionParaSerie([{ clave: 0, series: 10 }, { clave: 1, series: 10 }]) === null && sesionParaSerie([]) === null, 'nunca a una sesión que con ella pase de 10; si no cabe en ninguna, a ninguna');

console.log('El escalón siguiente del reparto');
check(ESCALONES.map((e) => `${e.dias}${e.familia}`).join() === '2fullbody,3fullbody,4torso_pierna,5ppl_tp,6ppl2', 'cuerpo entero de 2 y de 3, torso y pierna de 4, 5 días y 6 días');
check(siguienteEscalon({ dias: 2, disponibles: 4, nivel: 1 })?.dias === 3 && siguienteEscalon({ dias: 3, disponibles: 4, nivel: 1 })?.familia === 'torso_pierna' && siguienteEscalon({ dias: 4, disponibles: 6, nivel: 3 })?.familia === 'ppl_tp' && siguienteEscalon({ dias: 5, disponibles: 6, nivel: 4 })?.dias === 6, 'un día más cada vez');
check(siguienteEscalon({ dias: 3, disponibles: 3, nivel: 3 }) === null && siguienteEscalon({ dias: 4, disponibles: 6, nivel: 1 }) === null && siguienteEscalon({ dias: 5, disponibles: 6, nivel: 2 }) === null && siguienteEscalon({ dias: 6, disponibles: 6, nivel: 4 }) === null,
  'nunca más días de los que tiene, ni por encima del tope de su experiencia');
check(textoEscalon('pectoral', 3, 'Torso y pierna, 4 días') === 'Ya no caben más series de pectoral en tus 3 días. El siguiente paso es repartirlas en uno más: Torso y pierna, 4 días.'
  && textoTecho('pectoral', 3) === 'Con tus 3 días, este es tu techo de series para pectoral. A partir de aquí, lo que más cuenta es no fallar semanas.', 'las dos frases aprobadas');
check(CLAVE.test(claveSeparar('3f2c1a9e-aaaa-bbbb-cccc-1234567890ab')) && CLAVE.test(claveReparto('isquiotibiales')), 'las claves caben en la tabla del árbol');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
