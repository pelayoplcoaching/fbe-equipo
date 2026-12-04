// (4/12/2026, capítulo de esfuerzo, entrega de FBE Equipo) El esfuerzo en el editor del coach: los cuatro avisos de «Antes
// de publicar», la escalera de esfuerzo y el esfuerzo de partida de un ejercicio nuevo (frases aprobadas el 3/12/2026).
import { readFileSync } from 'node:fs';
import { rpesPautados, comoSeCarga, avisosEsfuerzo, escalera, escaleraDe, textoEscalera, ESCALERA, rpePartida } from '../web/src/logica/esfuerzo-editor.js';
import { revisarSemana } from '../web/src/logica/editor.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const EJ = {
  banca: { id: 'banca', nombre: 'Press banca', tipo: ['basico', 'multiarticular'] },
  prensa: { id: 'prensa', nombre: 'Prensa de piernas', tipo: ['multiarticular'] },
  curl: { id: 'curl', nombre: 'Curl con mancuernas', tipo: ['aislamiento'] },
  jalon: { id: 'jalon', nombre: 'Jalón al pecho', tipo: ['multiarticular'] },
  remo: { id: 'remo', nombre: 'Remo con mancuerna', tipo: ['multiarticular'] },
  plancha: { id: 'plancha', nombre: 'Plancha', tipo: ['aislamiento'], por_tiempo: true },
};
const S = [{ id: 's1', nombre: 'Torso A' }];
const con = (lista, extra = {}) => avisosEsfuerzo({ sesiones: S, pautas: { s1: lista }, ejercicios: EJ, ...extra });
const claves = (a) => a.map((x) => x.clave).join(',');

console.log('El esfuerzo pautado, serie a serie');
check(rpesPautados({ series: 3, rpe_objetivo: 8 }).join() === '8,8,8' && rpesPautados({ series: 2, rir_objetivo: 2 }).join() === '8,8', 'el mismo en todas: en RPE, o en RIR pasado a RPE');
check(rpesPautados({ series: 3, series_detalle: [{ rpe: 6 }, { rir: 3 }, { rpe: 8 }] }).join() === '6,7,8' && rpesPautados({ series: 2 }).every((r) => r === null) && rpesPautados({}).length === 0, 'serie a serie si las lleva; sin esfuerzo, nada');

console.log('Peso libre o guiado, por el nombre');
check(comoSeCarga('Press banca') === 'libre' && comoSeCarga('Curl con mancuernas') === 'libre' && comoSeCarga('Prensa de piernas') === 'guiado' && comoSeCarga('Jalón al pecho') === 'guiado', 'barra y mancuernas, libre; máquina y polea, guiado');
check(comoSeCarga('Plancha') === null && comoSeCarga('') === null && comoSeCarga('Curl con barra/en polea baja') === null, 'sin material, sin nombre o si da a elegir, no se sabe (y no se avisa)');

console.log('«Antes de publicar»: los cuatro avisos');
{
  const a = con([{ id: 1, ejercicio_id: 'banca', series: 3, rpe_objetivo: 9 }]);
  check(claves(a) === 'basico-alto' && a[0].texto === 'Press banca: todas las series a RPE 9 o más en un básico.' && a[0].sesion === 'Torso A' && a[0].pautaId === 1, 'un básico con todas las series a 9 o más');
  check(con([{ id: 1, ejercicio_id: 'banca', series: 3, rpe_objetivo: 9 }], { foco: 'evaluacion' }).length === 0 && con([{ id: 1, ejercicio_id: 'banca', series: 3, rir_objetivo: 1 }], { foco: 'peaking' }).length === 0, 'no en una semana de evaluación ni de peaking');
  check(con([{ id: 1, ejercicio_id: 'banca', series: 3, series_detalle: [{ rpe: 7 }, { rpe: 8 }, { rpe: 9 }] }]).length === 0 && con([{ id: 1, ejercicio_id: 'prensa', series: 3, rpe_objetivo: 9 }]).length === 0, 'ni si alguna va más baja, ni en lo que no es un básico');
}
{
  const a = con([{ id: 2, ejercicio_id: 'curl', series: 3, rpe_objetivo: 6 }, { id: 3, ejercicio_id: 'prensa', series: 3, rir_objetivo: 4 }]);
  check(claves(a) === 'pequeno-bajo,pequeno-bajo' && a[0].texto === 'Curl con mancuernas: a RPE 6 o menos, un ejercicio pequeño se queda corto.' && /^Prensa de piernas: /.test(a[1].texto), 'un pequeño o uno de máquina a 6 o menos');
  check(con([{ id: 2, ejercicio_id: 'curl', series: 3, rpe_objetivo: 6 }], { foco: 'descarga' }).length === 0 && con([{ id: 2, ejercicio_id: 'curl', series: 3, rpe_objetivo: 6 }], { foco: 'tecnica' }).length === 0, 'no en descarga ni en una semana de técnica');
  check(con([{ id: 4, ejercicio_id: 'remo', series: 3, rpe_objetivo: 6 }, { id: 5, ejercicio_id: 'banca', series: 3, rpe_objetivo: 6 }, { id: 6, ejercicio_id: 'curl', series: 3, rpe_objetivo: 7 }]).length === 0, 'ni en un multiarticular con peso libre, ni en un básico, ni a 7');
}
{
  const a = con([{ id: 7, ejercicio_id: 'curl', series: 3, series_detalle: [{ rpe: 9 }, { rpe: 10 }, { rpe: 10 }] }]);
  check(claves(a) === 'diez-antes' && a[0].texto === 'Curl con mancuernas: un 10 antes de la última serie.', 'un 10 en una serie que no es la última');
  check(con([{ id: 7, ejercicio_id: 'curl', series: 3, series_detalle: [{ rpe: 9 }, { rpe: 9 }, { rpe: 10 }] }]).length === 0 && con([{ id: 7, ejercicio_id: 'curl', series: 1, rpe_objetivo: 10 }]).length === 0, 'el 10 en la última (o en la única), no');
  check(claves(con([{ id: 7, ejercicio_id: 'curl', series: 3, rir_objetivo: 0 }])) === 'diez-antes', 'todas a 10 (RIR 0) también avisa');
}
{
  const lista = [{ id: 8, ejercicio_id: 'remo', series: 3, rpe_objetivo: 9 }, { id: 9, ejercicio_id: 'curl', series: 2, rpe_objetivo: 9.5 }, { id: 10, ejercicio_id: 'jalon', series: 3, rpe_objetivo: 9 }];
  const a = con(lista, { experiencia: 'menos_1', atleta: 'Ana' });
  check(claves(a) === 'empezando' && a[0].texto === 'Ana está empezando: RPE 9 o más con peso libre.' && a[0].pautaId === 8, 'quien está empezando, a 9 o más con peso libre: una vez por sesión, en el primero');
  check(con(lista, { experiencia: 'ninguna' })[0]?.texto === 'Está empezando: RPE 9 o más con peso libre.' && con(lista, { experiencia: '1_3' }).length === 0 && con(lista).length === 0, 'sin nombre, lo dice igual; con más de un año o sin saberlo, no');
  check(con([{ id: 10, ejercicio_id: 'jalon', series: 3, rpe_objetivo: 9 }], { experiencia: 'ninguna' }).length === 0, 'en máquina o polea, no');
}
check(con([{ id: 11, ejercicio_id: 'plancha', series: 3, rpe_objetivo: 6 }, { id: 12, ejercicio_id: 'curl', series: 3 }, { id: 13, ejercicio_id: 'nada', series: 3, rpe_objetivo: 10 }]).length === 0, 'lo que va por tiempo, lo que no lleva esfuerzo y lo que no está en la biblioteca, sin avisos');
{
  const a = revisarSemana({ sesiones: S, pautas: { s1: [{ id: 1, ejercicio_id: 'banca', series: 3, reps_min: 5, reps_max: 6, rpe_objetivo: 9 }] }, nombres: { banca: 'Press banca' }, ejercicios: EJ, experiencia: 'menos_1', atleta: 'Ana' });
  check(a.some((x) => x.texto === 'Press banca: todas las series a RPE 9 o más en un básico.') && a.some((x) => x.texto === 'Ana está empezando: RPE 9 o más con peso libre.'), 'y salen en «Antes de publicar» con los demás');
}

console.log('«Esfuerzo en escalera»');
check(textoEscalera(escalera('basico', 3)) === '6-7-8' && textoEscalera(escalera('multiarticular', 3)) === '8-8,5-9' && textoEscalera(escalera('aislamiento', 3)) === '9-9-9', 'con tres series, la del capítulo según el tipo');
check(textoEscalera(escalera('aislamiento', 3, { limite: true })) === '9-9-10' && textoEscalera(escalera('basico', 3, { limite: true })) === '6-7-8', 'con la última al límite, solo en los pequeños');
check(textoEscalera(escalera('basico', 1)) === '8' && textoEscalera(escalera('basico', 2)) === '7-8' && textoEscalera(escalera('basico', 4)) === '6-7-7-8' && textoEscalera(escalera('multiarticular', 5)) === '8-8,5-8,5-8,5-9', 'con otras series: la primera abajo, la última arriba y las de en medio, en el escalón intermedio');
check(escalera(null, 3) === null && escalera('basico', 0) === null && Object.keys(ESCALERA).join() === 'basico,multiarticular,aislamiento', 'sin tipo o sin series, nada');

check(textoEscalera(escaleraDe(EJ.banca, 3)) === '6-7-8' && textoEscalera(escaleraDe(EJ.curl, 3, { limite: true })) === '9-9-10' && escaleraDe(EJ.plancha, 3) === null && escaleraDe({ nombre: 'Raro', tipo: [] }, 3) === null, 'la de un ejercicio de la biblioteca; por tiempo o sin tipo, ninguna');

console.log('El esfuerzo de partida de un ejercicio nuevo');
check(rpePartida(EJ.banca) === 8 && rpePartida(EJ.prensa) === 8.5 && rpePartida(EJ.curl) === 9 && rpePartida(EJ.plancha) === null && rpePartida({ nombre: 'Raro', tipo: [] }) === null && rpePartida(null) === null, 'básico 8, multiarticular 8,5, aislamiento 9; por tiempo o sin tipo, ninguno');

const ed = readFileSync(new URL('../web/src/ui/coach/Editor.jsx', import.meta.url), 'utf8');
check(/data-escalera=""[^>]*onClick=\{\(\) => ponerEsfuerzo\(esc\)\}/.test(ed) && /data-escalera="limite"/.test(ed) && /<DetalleSeries [^>]*ejercicio=\{ejercicios\[p\.ejercicio_id\] \|\| null\}/.test(ed), 'en el editor, «Esfuerzo en escalera» en las series una a una (y «Con la última a 10» donde cambia algo)');
const ficha = readFileSync(new URL('../web/src/ui/coach/Ficha.jsx', import.meta.url), 'utf8');
const revTodo = readFileSync(new URL('../web/src/ui/coach/RevisionTodo.jsx', import.meta.url), 'utf8');
check(/atleta: bloque\.es_plantilla \? null : String\(nombreAtleta/.test(ed) && /nombreAtleta=\{atleta\.nombre \|\| null\}/.test(ficha) && /nombreAtleta=\{a\?\.nombre \|\| f\.nombre \|\| null\}/.test(revTodo),
  'el editor recibe el nombre del atleta (de su ficha y de Revisar) y lo pasa a «Antes de publicar»; en una plantilla, no');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
