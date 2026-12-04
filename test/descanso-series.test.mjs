// (3/12/2026, capítulo de descansos entre series, entrega 1) El descanso según el ejercicio cuando nadie lo ha puesto, el de
// entre vueltas de una superserie, el suelo de lo que la app aprende, la duración de la sesión y lo que dice en la sesión
// cuando descansar poco le quita repeticiones. Lógica pura.
//   node test/descanso-series.test.mjs
import { DESCANSO_TIPO, SUELO_DESCANSO, tipoDescanso, descansoTipo, descansoVuelta, descansoEfectivo, resolverDescanso, descansoGrupo, trasSerie, duracionEstimada, DESCANSO_DEFECTO } from '../web/src/logica/calculos.js';
import { DESCANSO_TIPO as DEL_EDITOR, basePauta } from '../web/src/logica/editor.js';
import { propuestaDescanso, textoSuelo } from '../web/src/logica/conocerte.js';
import { porQueDescanso, avisoDescanso, descansosHechos, LINEA_PRISA, LINEA_HUNDIDA, claveDescanso } from '../web/src/logica/descansos.js';
import { normalizarAjustes } from '../web/src/ui/ajustes.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const curl = { id: 'c', nombre: 'Curl de bíceps', tipo: ['aislamiento'] }, lat = { id: 'l', nombre: 'Elevaciones laterales', tipo: ['aislamiento'] };
const prensa = { id: 'p', nombre: 'Prensa', tipo: ['multiarticular'] }, remo = { id: 'r', nombre: 'Remo en máquina', tipo: ['multiarticular'] };
const senta = { id: 's', nombre: 'Sentadilla', tipo: ['basico', 'multiarticular'] }, plancha = { id: 'k', nombre: 'Plancha', tipo: ['aislamiento'], por_tiempo: true };

console.log('Según el ejercicio, cuando nadie lo ha puesto');
check(descansoTipo(curl) === 90 && descansoTipo(prensa) === 120 && descansoTipo(senta) === 180 && descansoTipo({}) === 120 && tipoDescanso(null) === 'multiarticular',
  '1:30 en los pequeños, 2:00 en los de varios músculos y 3:00 en los grandes con barra (sin tipo, 2:00)');
check(DEL_EDITOR === DESCANSO_TIPO && basePauta(senta).descanso_seg === 180 && basePauta(curl).descanso_seg === 90, 'el mismo criterio que ya usa el editor al añadir un ejercicio');
const pauta = (id, ej, mas = {}) => ({ id, ejercicio_id: ej.id, ejercicio: ej, series: 3, descanso_seg: null, superserie: null, ...mas });
const ejDe = { c: curl, l: lat, p: prensa, r: remo, s: senta };
const porTipo = resolverDescanso({ propios: { p: 150 }, defecto: (x) => descansoTipo(ejDe[x.ejercicio_id]) });
check(porTipo(pauta(1, curl)) === 90 && porTipo(pauta(2, senta)) === 180 && porTipo(pauta(3, prensa)) === 150 && porTipo(pauta(4, senta, { descanso_seg: 240 })) === 240 && porTipo(pauta(5, curl, { descanso_seg: 0 })) === null,
  'manda lo pautado (también su «sin descanso»); después, lo que eligió el atleta para ese ejercicio; si no, el de su tipo');
check(resolverDescanso({ defecto: 150 })(pauta(1, senta)) === 150 && descansoEfectivo(pauta(1, curl), { defecto: 90 }).origen === 'defecto', 'con un descanso fijo elegido en sus ajustes, ese para todos');
check(normalizarAjustes({}).descansoTipo === true && normalizarAjustes({ descansoDefecto: DESCANSO_DEFECTO }).descansoTipo === true && normalizarAjustes({ descansoDefecto: 90 }).descansoTipo === false
  && normalizarAjustes({ descansoDefecto: 90, descansoTipo: true }).descansoTipo === true && normalizarAjustes({ descansoDefecto: 120, descansoTipo: false }).descansoTipo === false,
  'en sus ajustes: «Según el ejercicio» de serie y para quien nunca cambió el 2:00; quien eligió otro, sigue con el suyo');

console.log('\nEntre vueltas de una superserie');
check(descansoVuelta([curl, lat]) === 45 && descansoVuelta([prensa, remo]) === 90 && descansoVuelta([curl, prensa]) === 90, '0:45 con dos pequeños; 1:30 si alguno es de varios músculos');
const ss = [pauta(1, curl, { superserie: 'A' }), pauta(2, lat, { superserie: 'A' }), pauta(3, prensa)];
const g = { letra: 'A', items: ss.slice(0, 2) };
const conVuelta = resolverDescanso({ defecto: (x) => descansoTipo(ejDe[x.ejercicio_id]), vuelta: (gr) => (gr.items.every((x) => x.descanso_seg == null) ? descansoVuelta(gr.items.map((x) => x.ejercicio)) : null) });
check(descansoGrupo(g, conVuelta) === 45 && descansoGrupo(g, porTipo) === 90 && descansoGrupo(g) === null, 'sin descanso pautado, el de entre vueltas (antes, el mayor de los dos)');
check(descansoGrupo({ letra: 'A', items: [pauta(1, curl, { superserie: 'A', descanso_seg: 60 }), pauta(2, lat, { superserie: 'A' })] }, conVuelta) === 90, 'si el coach puso descanso en alguno, como siempre: el mayor de los dos');
let t = trasSerie(ss, { 1: 1, 2: 0, 3: 0 }, 1, conVuelta);
check(t.descanso === 0 && t.enRonda && t.siguiente.id === 2, 'dentro de la vuelta, al otro ejercicio sin descanso');
t = trasSerie(ss, { 1: 1, 2: 1, 3: 0 }, 2, conVuelta);
check(t.descanso === 45 && !t.enRonda && t.siguiente.id === 1, 'al acabar la vuelta, 0:45');

console.log('\nLa duración de la sesión');
const sinTipo = [{ id: 1, series: 3, descanso_seg: null }, { id: 2, series: 3, descanso_seg: 120 }];
check(duracionEstimada(sinTipo) === Math.round(((3 * (40 + 90)) + (3 * (40 + 120))) / 60 / 5) * 5, 'sin saber el tipo de ejercicio, como hasta ahora (90 s donde no hay descanso)');
check(duracionEstimada([pauta(1, senta, { series: 4 }), pauta(2, senta, { series: 4 }), pauta(3, curl, { series: 4 })]) === Math.round((4 * 220 + 4 * 220 + 4 * 130) / 60 / 5) * 5
  && duracionEstimada([pauta(1, senta, { series: 6 })]) > duracionEstimada([{ id: 1, series: 6, descanso_seg: null }]), 'sabiéndolo, con el descanso de su tipo (una sesión de básicos dura más de lo que decía)');
check(duracionEstimada(ss.slice(0, 2).map((x) => ({ ...x, series: 6 }))) === Math.round((12 * 40 + 6 * 45) / 60 / 5) * 5, 'y en una superserie sin descanso pautado, el de entre vueltas');

console.log('\nEl suelo de lo que la app aprende');
const cada = (seg, n = 4) => Array.from({ length: n }, (_, i) => ({ numero: i + 1, registrada_en: new Date(Date.parse('2026-12-01T18:00:00Z') + i * seg * 1000).toISOString() }));
check(SUELO_DESCANSO.aislamiento === 60 && SUELO_DESCANSO.multiarticular === 90 && SUELO_DESCANSO.basico === 120, '1:00, 1:30 y 2:00');
check(propuestaDescanso({ series: cada(75), actual: 180 }) === 45 && propuestaDescanso({ series: cada(75), actual: 180, suelo: 120 }) === 120, 'descansa 0:45 en un grande con barra: antes se le proponía 0:45; ahora, 2:00');
check(propuestaDescanso({ series: cada(75), actual: 120, suelo: 120 }) === null && propuestaDescanso({ series: cada(75), actual: 90, suelo: 60 }) === 60,
  'si ya tiene el suelo, no se le propone nada; en un pequeño, hasta 1:00');
check(propuestaDescanso({ series: cada(270), actual: 120, suelo: 120 }) === 240 && propuestaDescanso({ series: cada(75), actual: 180, suelo: 120, delCoach: true }) === null, 'hacia arriba, sin límite; y lo del coach sigue mandando');
check(textoSuelo('Sentadilla', '2:00') === 'Sueles descansar menos de lo que tienes puesto en sentadilla. ¿Lo dejamos en 2:00? Por debajo, la siguiente serie suele salir peor.', 'su frase, la aprobada');

console.log('\nPor qué este descanso');
check(porQueDescanso(curl, 90) === '1:30. Trabaja un músculo con poco peso: se recupera pronto.'
  && porQueDescanso(prensa, 120) === '2:00. Trabajan varios músculos a la vez: necesitan algo más para que la siguiente serie salga igual.'
  && porQueDescanso(senta, 180) === '3:00. Mucho músculo, mucho peso y técnica: aquí el descanso es parte del ejercicio.', 'las tres frases aprobadas');
check(porQueDescanso(senta, 120) === null && porQueDescanso(curl, null) === null && porQueDescanso(plancha, 90) === null, 'solo si lleva el descanso de su tipo (y no en lo que va por tiempo)');

console.log('\nEn la sesión: descansar poco se nota');
const S = (numero, kg, reps, seg) => ({ numero, kg, reps, registrada_en: new Date(Date.parse('2026-12-01T18:00:00Z') + seg * 1000).toISOString() });
check(descansosHechos([S(1, 40, 10, 0), S(2, 40, 9, 150)])[1].descanso === 120 && descansosHechos([S(1, 40, 10, 0)])[0].descanso === null, 'el descanso de verdad: lo que pasa entre dos series menos lo que dura la serie');
let a = avisoDescanso({ series: [S(1, 40, 10, 0), S(2, 40, 7, 80)], ejercicio: prensa, descanso: 120 });
check(a?.clave === 'hundida' && a.texto === LINEA_HUNDIDA && LINEA_HUNDIDA === 'Tres repeticiones menos que en la serie anterior, y entre las dos no llegó a pasar un minuto. Espera al reloj en la siguiente.',
  'tres repeticiones menos con el mismo peso y menos de un minuto entre las dos: se lo dice');
check(avisoDescanso({ series: [S(1, 40, 10, 0), S(2, 40, 7, 200)], ejercicio: prensa, descanso: 120 }) === null && avisoDescanso({ series: [S(1, 40, 10, 0), S(2, 40, 8, 80)], ejercicio: prensa, descanso: 120 }) === null
  && avisoDescanso({ series: [S(1, 40, 10, 0), S(2, 45, 7, 80)], ejercicio: prensa, descanso: 120 }) === null && avisoDescanso({ series: [S(1, null, 40, 0), S(2, null, 30, 60)], ejercicio: plancha, descanso: 90 }) === null,
  'no si descansó, si pierde menos de tres, si cambió el peso o si va por tiempo');
a = avisoDescanso({ series: [S(1, 80, 6, 0), S(2, 80, 6, 100), S(3, 80, 5, 200)], ejercicio: senta, descanso: 180 });
check(a?.clave === 'prisa' && a.texto === LINEA_PRISA && LINEA_PRISA === 'Descansar no es perder el tiempo: con menos de un minuto, la siguiente serie sale peor.', 'en un grande con barra, dos series empezadas con menos de la mitad de su descanso');
check(avisoDescanso({ series: [S(1, 80, 6, 0), S(2, 80, 6, 100)], ejercicio: senta, descanso: 180 }) === null && avisoDescanso({ series: [S(1, 40, 10, 0), S(2, 40, 10, 60), S(3, 40, 10, 120)], ejercicio: prensa, descanso: 120 }) === null
  && avisoDescanso({ series: [S(1, 80, 6, 0), S(2, 80, 6, 100), S(3, 80, 6, 200)], ejercicio: senta, descanso: null }) === null && avisoDescanso({ series: [S(1, 80, 6, 0), S(2, 80, 6, 100), S(3, 80, 6, 400)], ejercicio: senta, descanso: 180 }) === null,
  'no a la primera, ni en una máquina, ni sin descanso puesto, ni si esta vez sí esperó');
check(claveDescanso({ clave: 'prisa', atletaId: 'a', sesionId: 's' }) === 'fbe-descanso-prisa-a-s', 'cada cosa, una vez por sesión');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
