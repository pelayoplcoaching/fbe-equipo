// (3/12/2026, capítulo de distribución y frecuencia, entrega 1) El reparto de la semana: series de cada músculo por
// sesión, veces por semana, sesiones que cargan lo mismo en días seguidos, «Repartir por mí» y la hoja del músculo.
import { revisarSemana } from '../web/src/logica/editor.js';
import { lineasCambioDias, datoReparto } from '../web/src/logica/reparto.js';
import { TOPE_SESION, TOPE_SESION_FRECUENTE, topeSesion, MUSCULOS_GRANDES, repartoPautado, resumenReparto, textoReparto, tablaReparto, musculosDuros, chocan, avisosReparto,
  repartirConMusculos, seguidasQueChocan, diasDelMusculo, lineaDias, lineaMismoDia } from '../web/src/logica/reparto.js';
import { repartir } from '../web/src/logica/plan.js';
import { conceptoDe, FUENTES, SEMANAS_EQUIPO, ORDEN } from '../web/src/logica/conceptos.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const EJ = {
  sen: { id: 'sen', nombre: 'Sentadilla', tipo: ['basico'], grupos_musculares: ['cuadriceps', 'gluteo'] },
  pre: { id: 'pre', nombre: 'Prensa', tipo: ['basico'], grupos_musculares: ['cuadriceps', 'gluteo'] },
  ext: { id: 'ext', nombre: 'Extensión de cuádriceps', tipo: ['aislamiento'], grupos_musculares: ['cuadriceps'] },
  pm: { id: 'pm', nombre: 'Peso muerto rumano', tipo: ['basico'], grupos_musculares: ['isquiotibiales', 'gluteo'] },
  ban: { id: 'ban', nombre: 'Press de banca', tipo: ['basico'], grupos_musculares: ['pectoral', 'triceps'] },
  inc: { id: 'inc', nombre: 'Press inclinado con mancuernas', tipo: ['multiarticular'], grupos_musculares: ['pectoral', 'deltoides'] },
  cru: { id: 'cru', nombre: 'Cruce de poleas', tipo: ['aislamiento'], grupos_musculares: ['pectoral'] },
  rem: { id: 'rem', nombre: 'Remo con barra', tipo: ['basico'], grupos_musculares: ['espalda', 'biceps'] },
  jal: { id: 'jal', nombre: 'Jalón al pecho', tipo: ['multiarticular'], grupos_musculares: ['espalda', 'biceps'] },
  cur: { id: 'cur', nombre: 'Curl de bíceps', tipo: ['aislamiento'], grupos_musculares: ['biceps'] },
};
const P = (...xs) => xs.map(([ejercicio_id, series]) => ({ ejercicio_id, series }));
// torso y pierna, cuatro días
const TP = { sesiones: [{ id: 't1', nombre: 'Torso 1' }, { id: 'p1', nombre: 'Pierna 1' }, { id: 't2', nombre: 'Torso 2' }, { id: 'p2', nombre: 'Pierna 2' }], ejercicios: EJ,
  pautas: { t1: P(['ban', 4], ['rem', 4], ['cur', 2]), p1: P(['sen', 4], ['pm', 3]), t2: P(['inc', 4], ['jal', 4]), p2: P(['pre', 4], ['ext', 3], ['pm', 3]) } };
// un músculo por día
const UNO = { sesiones: [{ id: 'pe', nombre: 'Pecho' }, { id: 'es', nombre: 'Espalda' }, { id: 'pi', nombre: 'Pierna' }], ejercicios: EJ,
  pautas: { pe: P(['ban', 5], ['inc', 5], ['cru', 4]), es: P(['rem', 5], ['jal', 5]), pi: P(['sen', 4], ['pre', 4], ['ext', 0], ['no', 3]) } };

console.log('Las dos reglas');
check(TOPE_SESION === 10 && TOPE_SESION_FRECUENTE === 6 && topeSesion(1) === 10 && topeSesion(2) === 10 && topeSesion(3) === 6 && topeSesion(5) === 6 && topeSesion() === 10, 'hasta 10 series de un músculo en una sesión; hasta 6 si lo entrena tres días o más');
check(igual(MUSCULOS_GRANDES, ['pectoral', 'espalda', 'deltoides', 'cuadriceps', 'gluteo', 'isquiotibiales']), 'los músculos grandes, para contar las veces por semana');

console.log('\nEl reparto de una semana');
{
  const r = repartoPautado(TP);
  check(igual(r.musculos.pectoral, { total: 8, dias: 2, max: 4, sesionMax: 't1', porSesion: { t1: 4, t2: 4 } }) && igual(r.musculos.cuadriceps.porSesion, { p1: 4, p2: 7 }) && r.musculos.cuadriceps.max === 7 && r.musculos.cuadriceps.sesionMax === 'p2' && r.musculos.biceps.total === 2 && !r.musculos.gluteo,
    'series directas de cada músculo en cada sesión (el principal de cada ejercicio), los días que le toca y su día más cargado');
  const s = resumenReparto(r);
  check(igual(s, { veces: [2, 2], maxDia: 7, musculoMax: 'cuadriceps' }) && textoReparto(s) === 'Cada músculo, 2 veces por semana. Como mucho, 7 series de un músculo en un día.', 'torso y pierna: «Cada músculo, 2 veces por semana. Como mucho, 7 series de un músculo en un día.»');
  const u = resumenReparto(repartoPautado(UNO));
  check(igual(u.veces, [1, 1]) && u.maxDia === 14 && textoReparto(u) === 'Cada músculo, 1 vez por semana. Como mucho, 14 series de un músculo en un día.', 'un músculo por día: una vez por semana y 14 series el mismo día (sin las pautas a cero ni los ejercicios que no existen)');
  const mixto = resumenReparto(repartoPautado({ ...TP, pautas: { ...TP.pautas, t2: P(['jal', 4]) } }));
  check(igual(mixto.veces, [1, 2]) && /^Cada músculo, de 1 a 2 veces por semana\./.test(textoReparto(mixto)) && resumenReparto(repartoPautado({})) === null && textoReparto(null) === null, 'si no todos van igual, «de 1 a 2 veces»; sin nada, nada');
  const t = tablaReparto(r);
  check(t[0].grupo === 'cuadriceps' && t[0].total === 11 && t[0].veces === 2 && igual(t[0].celdas.map((c) => c.n), [0, 4, 0, 7]) && t.every((f) => f.celdas.length === 4 && f.celdas.every((c) => !c.pasa)) && t.at(-1).grupo === 'biceps',
    'la tabla del editor: una fila por músculo (de más series a menos) y una casilla por sesión');
  const tu = tablaReparto(repartoPautado(UNO));
  check(tu.find((f) => f.grupo === 'pectoral').celdas[0].pasa && tu.find((f) => f.grupo === 'pectoral').celdas[0].n === 14 && !tu.find((f) => f.grupo === 'espalda').celdas[1].pasa && !tu.find((f) => f.grupo === 'cuadriceps').celdas[2].pasa,
    'en ámbar, las casillas con más de 10 (14 de pectoral sí; 10 de espalda y 8 de cuádriceps, no)');
}

console.log('\nSesiones que cargan lo mismo');
{
  check(igual(musculosDuros(TP.pautas.p1, EJ), ['cuadriceps', 'isquiotibiales']) && igual(musculosDuros(TP.pautas.t2, EJ), []) && igual(musculosDuros(P(['ext', 3], ['sen', 0]), EJ), []) && igual(musculosDuros(null, EJ), []),
    'los músculos que una sesión trabaja con un ejercicio grande (los básicos con series)');
  check(chocan(['cuadriceps', 'isquiotibiales'], ['isquiotibiales']) === 'isquiotibiales' && chocan(['pectoral'], ['espalda']) === null && chocan([], ['espalda']) === null && chocan(undefined, undefined) === null, 'chocan si comparten alguno');
}

console.log('\nLos avisos de reparto (FBE Equipo)');
{
  check(avisosReparto(TP).length === 0, 'torso y pierna alternados: ningún aviso');
  const a = avisosReparto(UNO);
  check(a.length === 1 && a[0].clave === 'muchas' && a[0].sesion === 'Pecho' && a[0].texto === 'Pectoral: 14 series en «Pecho». Repartidas en dos días rinden más.', 'más de 10 de un músculo en una sesión: «Pectoral: 14 series en «Pecho». Repartidas en dos días rinden más.»');
  const fb = { sesiones: [1, 2, 3, 4].map((n) => ({ id: `c${n}`, nombre: `Cuerpo entero ${n}` })), ejercicios: EJ, pautas: { c1: P(['sen', 4], ['pre', 3], ['ban', 3]), c2: P(['ext', 3], ['inc', 3]), c3: P(['pre', 3], ['cru', 3]), c4: P(['sen', 3], ['jal', 3]) } };
  const f = avisosReparto(fb);
  check(f.some((x) => x.clave === 'muchas' && x.texto === 'Cuádriceps: 7 series en «Cuerpo entero 1» y lo entrena 4 días. Con tantos días, de 3 a 5 por sesión suele bastar.') && f.filter((x) => x.clave === 'muchas').length === 1,
    'si lo entrena tres días o más, avisa por encima de 6: «…de 3 a 5 por sesión suele bastar.»');
  check(f.some((x) => x.clave === 'seguidas' && x.sesion === 'Cuerpo entero 4' && x.texto === '«Cuerpo entero 3» y «Cuerpo entero 4» van seguidas y las dos llevan un ejercicio grande de cuádriceps.') && f.filter((x) => x.clave === 'seguidas').length === 1,
    'dos sesiones seguidas con un ejercicio grande del mismo músculo (la 1 y la 2 no: la extensión no es de los grandes)');
  const tres = { sesiones: [1, 2, 3].map((n) => ({ id: `c${n}`, nombre: `Cuerpo entero ${n}` })), ejercicios: EJ, pautas: { c1: P(['sen', 3], ['ban', 3]), c2: P(['sen', 3], ['ban', 3]), c3: P(['sen', 3], ['ban', 3]) } };
  check(avisosReparto(tres).filter((x) => x.clave === 'seguidas').length === 0, 'con tres sesiones por semana no avisa de seguidas: caben con un día entre medias');
}
{
  const a = revisarSemana({ sesiones: UNO.sesiones, pautas: UNO.pautas, nombres: {}, ejercicios: Object.fromEntries(Object.entries(EJ).map(([k, e]) => [k, { id: k, ...e }])) });
  check(a.some((x) => x.texto === 'Pectoral: 14 series en «Pecho». Repartidas en dos días rinden más.' && x.sesion === 'Pecho' && x.pautaId === null), 'salen en «Antes de publicar» con los demás');
  check(!revisarSemana({ sesiones: UNO.sesiones, pautas: UNO.pautas, nombres: {}, foco: 'descarga', ejercicios: Object.fromEntries(Object.entries(EJ).map(([k, e]) => [k, { id: k, ...e }])) }).some((x) => /rinden más/.test(x.texto)), 'en una semana de descarga, no');
}

console.log('\nJunto a un ejercicio atascado (FBE Equipo): el dato de reparto');
{
  check(datoReparto({ ...UNO, grupo: 'pectoral' }) === '14 series de pectoral el mismo día' && datoReparto({ ...TP, grupo: 'pectoral' }) === null && datoReparto({ ...UNO, grupo: null }) === null, 'muchas series de ese músculo el mismo día');
  const fb = { sesiones: [1, 2, 3, 4].map((n) => ({ id: `c${n}`, nombre: `Cuerpo entero ${n}` })), ejercicios: EJ, pautas: { c1: P(['sen', 3], ['ban', 3]), c2: P(['ext', 3], ['inc', 3]), c3: P(['sen', 3], ['cru', 3]), c4: P(['sen', 3], ['jal', 3]) } };
  check(datoReparto({ ...fb, grupo: 'cuadriceps' }) === 'cuádriceps, en dos sesiones seguidas' && datoReparto({ ...fb, grupo: 'pectoral' }) === null, 'o ese músculo, en dos sesiones seguidas');
}

console.log('\nCambiar de días sin empezar de cero');
{
  const R = (dias) => ({ sesiones: dias.map((_, i) => ({ id: `s${i}` })), musculos: {} });
  const tres = { ...R([1, 2, 3]), musculos: { cuadriceps: { total: 9, dias: 3 }, pectoral: { total: 8, dias: 3 }, espalda: { total: 9, dias: 3 }, biceps: { total: 3, dias: 1 } } };
  const cuatro = { ...R([1, 2, 3, 4]), musculos: { cuadriceps: { total: 10, dias: 2 }, pectoral: { total: 12, dias: 2 }, espalda: { total: 9, dias: 3 }, biceps: { total: 8, dias: 2 } } };
  const l = lineasCambioDias(tres, cuatro);
  check(l[0] === 'Pasas de 3 a 4 días.' && l.includes('Cuádriceps: las mismas series, en 2 días en vez de 3.') && l.includes('Pectoral pasa de 8 a 12 series a la semana. La primera semana, sin prisa.') && l.length === 3, `qué cambia músculo a músculo, y lo que sube más de un 20 % [${l.join(' | ')}]`);
  check(lineasCambioDias(tres, tres).length === 0 && lineasCambioDias(null, cuatro).length === 0 && lineasCambioDias(tres, { sesiones: [], musculos: {} }).length === 0, 'con los mismos días, o sin una de las dos, nada');
  check(lineasCambioDias(cuatro, tres)[0] === 'Pasas de 4 a 3 días.', 'también al bajar de días');
}

console.log('\n«Repartir por mí», mirando los músculos');
{
  const semana = { fecha_inicio: '2026-11-30' };
  const ses = (...xs) => xs.map(([id, nombre, extra = {}]) => ({ id, nombre, completada: false, dia_previsto: null, ...extra }));
  // cuatro días de cuerpo entero con hueco de sobra: como siempre (uno sí y otro no)
  const cuatro = ses(['a', 'A'], ['b', 'B'], ['c', 'C'], ['d', 'D']);
  const durosTP = { a: ['pectoral'], b: ['cuadriceps'], c: ['pectoral'], d: ['cuadriceps'] };
  check(igual(repartirConMusculos(cuatro, semana, '2026-11-30', durosTP), repartir(cuatro, semana, '2026-11-30')) && igual(repartirConMusculos(cuatro, semana, '2026-11-30'), repartir(cuatro, semana, '2026-11-30')),
    'si lo de siempre no junta nada, sale lo de siempre (y sin saber los músculos, también)');
  // dos sesiones de pierna y una de torso, desde el miércoles: lo de siempre las pondría seguidas (X, V… no cabe uno sí y otro no)
  const tres = ses(['p1', 'Pierna A'], ['p2', 'Pierna B'], ['t', 'Torso']);
  const duros3 = { p1: ['cuadriceps'], p2: ['cuadriceps'], t: ['pectoral'] };
  const base = repartir(tres, semana, '2026-12-03');           // jueves: quedan J, V, S, D
  const con = repartirConMusculos(tres, semana, '2026-12-03', duros3);
  const seguidos = (r) => Math.abs(new Date(r.p1) - new Date(r.p2)) === 864e5;
  check(seguidos(base) && !seguidos(con) && Object.keys(con).length === 3 && new Set(Object.values(con)).size === 3 && Object.values(con).every((d) => d >= '2026-12-03' && d <= '2026-12-06'),
    `con pocos días, lo de siempre pone las dos de pierna seguidas (${base.p1}, ${base.p2}); mirando los músculos, no (${con.p1}, ${con.p2}) y siguen cabiendo las tres`);
  // si no hay otra forma, seguidas (no se queda ninguna sin día)
  const dos = ses(['p1', 'Pierna A'], ['p2', 'Pierna B']);
  const sinSitio = repartirConMusculos(dos, semana, '2026-12-05', duros3);
  check(igual(sinSitio, { p1: '2026-12-05', p2: '2026-12-06' }), 'si no hay otra forma (quedan sábado y domingo), van seguidas: ninguna se queda sin día');
  // respeta lo ya puesto y lo ya hecho
  const mezcla = ses(['p1', 'Pierna A', { dia_previsto: '2026-12-01' }], ['p2', 'Pierna B'], ['t', 'Torso']);
  const m = repartirConMusculos(mezcla, semana, '2026-11-30', duros3);
  check(!m.p1 && m.p2 && m.p2 !== '2026-11-30' && m.p2 !== '2026-12-02' && m.t && m.t !== '2026-12-01', `no toca la que ya tiene día (martes) y la otra de pierna no cae ni el lunes ni el miércoles (${m.p2})`);
  const hecha = ses(['p1', 'Pierna A', { completada: true, fecha_realizada: '2026-12-01' }], ['p2', 'Pierna B']);
  const h = repartirConMusculos(hecha, semana, '2026-12-02', duros3);
  check(h.p2 && h.p2 !== '2026-12-02', `y si la de pierna ya está hecha (martes), la siguiente no cae al día siguiente (${h.p2})`);
  // el aviso al planificar a mano
  const aMano = ses(['p1', 'Pierna A', { dia_previsto: '2026-12-01' }], ['p2', 'Pierna B', { dia_previsto: '2026-12-02' }], ['t', 'Torso', { dia_previsto: '2026-12-04' }]);
  const s = seguidasQueChocan(aMano, semana, duros3);
  check(s && s.a === 'p1' && s.b === 'p2' && s.grupo === 'cuadriceps' && s.texto === 'Pierna A y Pierna B cargan cuádriceps: si puedes, deja un día entre medias.', 'si las pone seguidas a mano: «Pierna A y Pierna B cargan cuádriceps: si puedes, deja un día entre medias.»');
  check(seguidasQueChocan(ses(['p1', 'Pierna A', { dia_previsto: '2026-12-01' }], ['t', 'Torso', { dia_previsto: '2026-12-02' }], ['p2', 'Pierna B', { dia_previsto: '2026-12-03' }]), semana, duros3) === null
    && seguidasQueChocan(ses(['p1', 'A', { completada: true, fecha_realizada: '2026-12-01' }], ['p2', 'B', { completada: true, fecha_realizada: '2026-12-02' }]), semana, duros3) === null && seguidasQueChocan(cuatro, semana, durosTP) === null,
    'con un día entre medias, nada; con las dos ya hechas, tampoco (ya no tiene arreglo); sin días puestos, nada');
}

console.log('\nLa hoja del músculo: en cuántos días');
{
  const LUN = '2026-11-30';
  const s = (e, fecha, rpe, n = 1) => Array.from({ length: n }, () => ({ fecha, reps: 8, rpe, ejercicio_id: e.id, ejercicio: e.nombre, grupos: e.grupos_musculares }));
  const semana = [...s(EJ.ban, '2026-11-30', 8, 4), ...s(EJ.inc, '2026-11-30', 8, 4), ...s(EJ.cru, '2026-11-30', 9, 4), ...s(EJ.inc, '2026-12-03', 8, 3), ...s(EJ.cru, '2026-12-03', 5, 2), ...s(EJ.ban, '2026-12-08', 8, 3), ...s(EJ.rem, '2026-12-01', 8, 4)];
  const d = diasDelMusculo(semana, LUN, 'pectoral', { ejercicios: EJ });
  check(igual(d, { dias: 2, maxDia: 12, total: 15 }) && lineaDias(d.dias) === 'En 2 días.' && lineaMismoDia(d) === '12 de ellas, el mismo día: repartidas en dos días rinden más.', 'pectoral: 15 series que cuentan en 2 días, 12 el mismo día (las que se quedaron lejos y las de otra semana, fuera)');
  const b = diasDelMusculo(semana, LUN, 'biceps', { ejercicios: EJ });
  check(igual(b, { dias: 0, maxDia: 0, total: 0 }) && lineaDias(0) === null && lineaMismoDia(b) === null && lineaDias(1) === 'En 1 día.', 'solo las directas: el remo no cuenta como día de bíceps; sin días, sin línea');
  check(lineaMismoDia({ dias: 2, maxDia: 10 }) === null && lineaMismoDia({ dias: 3, maxDia: 7 }) === '7 de ellas, el mismo día: repartidas en dos días rinden más.' && lineaMismoDia({ dias: 3, maxDia: 6 }) === null && igual(diasDelMusculo(semana, null, 'pectoral'), { dias: 0, maxDia: 0, total: 0 }),
    'la línea del mismo día solo sale por encima del tope (10; 6 con tres días o más)');
}

console.log('\nLa ficha «Cómo repartir la semana»');
{
  const c = conceptoDe('reparto');
  check(c && c.numero === 19 && c.titulo === 'Cómo repartir la semana' && c.pasos.length === 4 && igual(c.fuentes, ['schoenfeld2019', 'ramoscampo2024']) && FUENTES.ramoscampo2024[1] === '38595233' && FUENTES.schoenfeld2019[1] === '30558493', 'la 19, con sus cuatro pasos y sus dos fuentes');
  const todo = [c.idea, ...c.pasos.map((p) => p.texto), c.porque.texto, c.pregunta.p, c.pregunta.r].join(' ');
  check(/25 estudios/.test(todo) && /14 estudios con 392 personas/.test(todo) && !/\b(RPE|RIR|volumen|hipertrofia|frecuencia|split|full ?body|PPL)\b/i.test(todo) && !/\d+ ?(h|horas)\b/.test(todo), 'con las cifras comprobadas, sin siglas ni palabras de entrenador y sin horas de recuperación');
  check(SEMANAS_EQUIPO[6].join() === 'reparto,dias-malos' && SEMANAS_EQUIPO[5][0] === 'volumen' && ORDEN.indexOf('reparto') === ORDEN.indexOf('volumen') + 1, 'en FBE Equipo, la semana siguiente a «Cuánto entrenar»; en FBE Esencial, justo detrás');
}

console.log(`\n${ok} bien${fallos ? `, ${fallos} MAL` : ''}`);
process.exit(fallos ? 1 : 0);
