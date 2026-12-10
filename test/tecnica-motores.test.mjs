// (3/12/2026, capítulo de técnica) Los motores 2 y 4: el «Si te molesta» de la ficha antes de cambiar un ejercicio por una
// molestia, y el siguiente paso de un ejercicio (la plancha que ya se aguanta, la goblet que no da para más, las dominadas
// con o sin ayuda y la elevación de piernas que no sale). Lógica pura.
import { progresionDe, progresionesDeSemana, destinoEntre, ahoraNoVigente, claveAhoraNo, PROGRESION } from '../web/src/logica/progresiones.js';
import { pasosSesion } from '../web/src/logica/revisar.js';
import { reglaDurante, rojoEnSesion } from '../web/src/logica/dolor-sesion.js';
import { siMolestaDe } from '../web/src/logica/ficha-extras.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const s = (...reps) => reps.map((r) => ({ reps: r }));

console.log('Motor 4: el siguiente paso');
check(progresionDe({ nombre: 'Plancha abdominal', hecho: s(35, 30) })?.clave === 'plancha-larga', 'plancha: dos series de 30 s o más → palanca larga');
check(progresionDe({ nombre: 'Plancha abdominal', hecho: s(62) })?.clave === 'plancha-larga', 'plancha: una de más de 60 s → palanca larga');
check(progresionDe({ nombre: 'Plancha abdominal', hecho: s(25, 30) }) === null && progresionDe({ nombre: 'Plancha abdominal', hecho: [] }) === null, 'con una sola de 30 o sin series, nada');
check(progresionDe({ nombre: 'Plancha lateral', hecho: s(60, 60) }) === null && progresionDe({ nombre: 'Plancha a palanca larga', hecho: s(60, 60) }) === null, 'la lateral y la de palanca larga no proponen nada');
const g45 = progresionDe({ nombre: 'Sentadilla goblet', hecho: [{ kg: 45, reps: 10 }, { kg: 45, reps: 9 }] });
check(g45?.clave === 'goblet-barra' && /45 kg/.test(g45.texto) && /sujetar la mancuerna/.test(g45.texto), 'goblet: a los 45 kg → barra o prensa (el criterio del libro)');
check(progresionDe({ nombre: 'Sentadilla goblet', hecho: [{ kg: 30, reps: 10 }] }) === null, 'goblet: a los 30 kg, todavía no');
check(/tres semanas/.test(progresionDe({ nombre: 'Sentadilla goblet', hecho: [{ kg: 24, reps: 12 }], estancado: true })?.texto || ''), 'goblet atascada tres semanas: también');
check(progresionDe({ nombre: 'Dominadas asistidas en máquina', hecho: [{ kg: 10, reps: 8 }, { kg: 10, reps: 9 }] })?.clave === 'dominadas-sin-ayuda', 'asistidas con 10 kg de ayuda y 8 o más → sin ayuda');
check(progresionDe({ nombre: 'Dominadas asistidas en máquina', hecho: [{ kg: 25, reps: 10 }] }) === null, 'con mucha ayuda, todavía no');
check(progresionDe({ nombre: 'Dominadas', hecho: s(2, 1) })?.clave === 'dominadas-con-ayuda' && progresionDe({ nombre: 'Dominadas', hecho: s(4, 3) }) === null, 'dominadas: menos de 3 por serie → con ayuda');
check(progresionDe({ nombre: 'Elevación de piernas colgado', hecho: s(4, 5) })?.clave === 'piernas-rodillas', 'elevación de piernas que no llega a 6 → la de rodillas');
check(progresionDe({ nombre: 'Press de banca', hecho: s(10) }) === null, 'lo demás, nada');
const semana = progresionesDeSemana([
  { ejercicio_id: 'p', nombre: 'Plancha abdominal', hecho: s(30) }, { ejercicio_id: 'p', nombre: 'Plancha abdominal', hecho: s(31) },
  { ejercicio_id: 'g', nombre: 'Sentadilla goblet', hecho: [{ kg: 20, reps: 12 }], estancado: false },
]);
check(semana.length === 1 && semana[0].ejercicio_id === 'p', 'en la semana: las series de sus sesiones cuentan juntas, una propuesta por ejercicio');
check(destinoEntre(semana[0], [{ id: 'a', nombre: 'Plancha lateral' }, { id: 'b', nombre: 'Plancha a palanca larga' }])?.id === 'b'
  && destinoEntre(g45, [{ id: 'c', nombre: 'Sentadilla trasera con barra' }])?.id === 'c' && destinoEntre(g45, [{ id: 'd', nombre: 'Zancadas' }]) === null,
  '«Cambiar» solo si el destino está entre sus alternativas');
check(destinoEntre(progresionDe({ nombre: 'Dominadas asistidas', hecho: [{ kg: 5, reps: 8 }] }), [{ id: 'x', nombre: 'Dominadas asistidas con goma' }, { id: 'y', nombre: 'Dominadas' }])?.id === 'y',
  'de las asistidas, a las dominadas de verdad (no a otras asistidas)');
check(ahoraNoVigente('2026-12-01', '2026-12-20') && !ahoraNoVigente('2026-11-01', '2026-12-01') && !ahoraNoVigente(null, '2026-12-01') && claveAhoraNo('a', 'e', 'k') === 'fbe-progresion-no:a:e:k',
  '«Ahora no» calla cuatro semanas');
check(PROGRESION.goblet.kg === 45 && PROGRESION.plancha.segundos === 30 && PROGRESION.plancha.una === 60, 'las cifras: 45 kg, 30 s y 60 s');

console.log('\nMotor 4 en FBE Equipo: el coach lo ve en Revisar');
const series = [
  { sesion_id: 's1', ejercicio_id: 'p', ejercicio: 'Plancha abdominal', reps: 40 }, { sesion_id: 's1', ejercicio_id: 'p', ejercicio: 'Plancha abdominal', reps: 35 },
  { sesion_id: 's1', ejercicio_id: 'b', ejercicio: 'Press de banca', kg: 60, reps: 8 },
  { sesion_id: 's0', ejercicio_id: 'g', ejercicio: 'Sentadilla goblet', kg: 50, reps: 8 },
];
const pasos = pasosSesion(series, { id: 's1' });
check(pasos.length === 1 && pasos[0].texto === 'Plancha abdominal: ya aguanta varias series de 30 segundos. Siguiente paso: plancha a palanca larga.', 'solo con las series de esa sesión, en tercera persona');
check(pasosSesion(series, null).length === 0, 'sin sesión, nada');

console.log('\nMotor 2: el «Si te molesta» antes de cambiar');
const ficha = { ficha: { si_molesta: [{ zona: 'hombro', texto: 'Acorta el recorrido: baja solo hasta donde no moleste.' }, { zona: 'codo', texto: 'Otra.' }] } };
check(siMolestaDe(ficha, 'hombro') === 'Acorta el recorrido: baja solo hasta donde no moleste.' && siMolestaDe(ficha, 'rodilla') === null && siMolestaDe(null, 'hombro') === null, 'la línea de esa zona en su ficha');
const r5 = reglaDurante({ valor: 5, zona: 'hombro', ajuste: siMolestaDe(ficha, 'hombro') });
check(r5.nivel === 'baja' && r5.ajuste && r5.titulo === 'Prueba esto antes de cambiarlo' && r5.texto.startsWith('Acorta el recorrido') && /baja la carga o cambia de ejercicio/.test(r5.texto), 'pasa de 4: primero lo de su ficha y, si aun así, bajar o cambiar');
check(reglaDurante({ valor: 5, zona: 'hombro' }).titulo === 'Baja la carga o cámbialo', 'sin línea en la ficha, como siempre');
check(reglaDurante({ valor: 3, inicio: 0, zona: 'hombro', ajuste: 'X' }).ajuste === true, 'si va a más desde el principio, también');
check(reglaDurante({ valor: 4, zona: 'hombro', ajuste: 'X' }).nivel === 'igual' && reglaDurante({ valor: 2, zona: 'hombro', ajuste: 'X' }).nivel === 'sigue', 'con 4 o menos, lo de siempre');
const rojo = rojoEnSesion({ pautas: [{ id: 'pa', ejercicio_id: 'e1' }], ejercicios: { e1: { id: 'e1', nombre: 'Press militar con barra', alternativas: [] } }, estado: [{ zona: 'hombro', abierta: true, valor: 7, semaforo: 'rojo' }] });
check(rojo.length === 1 && rojo[0].ejercicio_id === 'e1', 'en rojo, la fila sabe de qué ejercicio es (para su ficha)');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
