// (3/12/2026, capítulo de esfuerzo, entrega 2) La serie de referencia y la calibración (logica/calibracion.js).
//   node test/calibracion.test.mjs
import { sobrabanDeVerdad, sobrabanDicho, lecturaReferencia, LECTURAS, calibracionDe, rpeCalibrado, TOPE_CALIBRACION, senalesCorto, textoSenal, puedeReferencia, valeParaReferencia,
  tocaReferencia, eligeReferencia, trasReferencia, REFERENCIA, seriesCalibradas, TITULO_REFERENCIA, textoReferencia, PARA_QUE_REFERENCIA } from '../web/src/logica/calibracion.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

console.log('Lo que le sobraba');
check(sobrabanDeVerdad({ hechas: 17, usuales: 12 }) === 5 && sobrabanDeVerdad({ hechas: 12, usuales: 12 }) === 0 && sobrabanDeVerdad({ hechas: 10, usuales: 12 }) === 0 && sobrabanDeVerdad({ hechas: null, usuales: 12 }) === null,
  'lo que hace de más sobre sus repeticiones de siempre (17 con 12 pautadas: le sobraban 5)');
check(sobrabanDicho({ rpes: [8, 8, 9] }) === 2 && sobrabanDicho({ rpes: [7] }) === 3 && sobrabanDicho({ rpes: [8.5, 8] }) === 2 && sobrabanDicho({ rpes: [], pauta: { rir_objetivo: 2 } }) === 2
  && sobrabanDicho({ rpes: [null], pauta: { rpe_objetivo: 9 } }) === 1 && sobrabanDicho({}) === null, 'lo que venía diciendo: la mediana de sus últimas series; sin apuntar, lo pautado');

console.log('\nLa lectura');
const L = (real, dicho) => lecturaReferencia({ real, dicho, ejercicio: 'Curl en máquina' });
check(L(2, 2).clave === 'bien' && L(3, 2).clave === 'bien' && L(1, 2).clave === 'bien' && L(4, 2).clave === 'algo' && L(5, 2).clave === 'algo' && L(6, 2).clave === 'mucho' && L(0, 2).clave === 'justo',
  'lo mismo o una arriba o abajo, bien; 2 o 3 más, algo corto; 4 o más, muy corto; 2 o más de menos, más justo');
check(L(2, 2).texto === 'Calculas bien: te sobraba lo que decías.' && L(4, 2).texto === 'Te quedas algo corto: te sobraban 4, no 2. ¿Subimos un salto en curl en máquina?'
  && L(7, 2).texto === 'Te sobraban muchas más: 7, no 2. Te ajusto el peso de curl en máquina para la semana que viene.' && L(0, 2).texto === 'Vas más justo de lo que apuntas. Esta semana no subimos en curl en máquina.',
  'con sus frases');
check(LECTURAS.bien.semanas === 8 && LECTURAS.algo.semanas === 4 && LECTURAS.mucho.semanas === 2 && LECTURAS.justo.semanas === 6 && L(4, 2).otro && L(7, 2).otro && !L(2, 2).otro && !L(0, 2).otro
  && L(4, 2).accion === 'salto' && L(7, 2).accion === 'recalcular' && L(0, 2).accion === 'no_subir' && L(2, 2).accion === null, 'lo que hace la app y cuándo toca la siguiente (8, 4, 2 y 6 semanas; tras quedarse corto, en otro ejercicio)');
check(lecturaReferencia({ real: null, dicho: 2 }) === null && lecturaReferencia({ real: 3, dicho: null }) === null, 'sin los dos datos, nada');

console.log('\nLa calibración');
const refs = [{ fecha: '2026-11-01', real: 2, dicho: 2 }, { fecha: '2026-11-20', real: 5, dicho: 2 }];
check(calibracionDe(refs, { hoy: '2026-12-03' }).clave === 'corto2' && calibracionDe(refs, { hoy: '2026-12-03' }).puntos === 2 && calibracionDe(refs, { hoy: '2026-12-03' }).texto === 'Se queda corto unas 2',
  'manda la más reciente: 3 de más, «Se queda corto unas 2»');
check(calibracionDe([{ fecha: '2026-11-20', real: 8, dicho: 2 }]).clave === 'corto4' && calibracionDe([{ fecha: '2026-11-20', real: 8, dicho: 2 }]).puntos === TOPE_CALIBRACION && TOPE_CALIBRACION === 2, 'con 4 o más, «Se queda corto 4 o más»; el tope, dos puntos');
check(calibracionDe([{ fecha: '2026-11-20', real: 3, dicho: 2 }]).clave === 'bien' && calibracionDe([{ fecha: '2026-11-20', real: 3, dicho: 2 }]).puntos === 0 && calibracionDe([{ fecha: '2026-11-20', real: 0, dicho: 2 }]).puntos === 0, 'calculando bien (o yendo más justo), no se corrige nada');
check(calibracionDe([]) === null && calibracionDe([{ fecha: '2026-06-01', real: 6, dicho: 2 }], { hoy: '2026-12-03' }) === null && calibracionDe([{ fecha: '2026-11-25', real: 4, dicho: 1, ojo: true }]).ojo === true,
  'sin referencias, o con la última de hace más de 16 semanas, no hay; la de su coach (su ojo en un vídeo) cuenta igual');
const cal = calibracionDe(refs, { hoy: '2026-12-03' });
check(rpeCalibrado(8, cal) === 6 && rpeCalibrado(9, cal) === 7 && rpeCalibrado(10, cal) === 10 && rpeCalibrado(6, cal) === 5 && rpeCalibrado(8, null) === 8 && rpeCalibrado(8, calibracionDe([{ fecha: '2026-11-20', real: 2, dicho: 2 }])) === 8 && rpeCalibrado('', cal) === null,
  'su RPE, leído con su calibración: 8 es 6; el 10 es 10; nunca por debajo de 5; sin calibración, igual');

console.log('\nSeñales de que se queda corto');
const s = (kg, reps, rpe) => ({ kg, reps, rpe });
const sem = (ej) => ({ ejercicios: ej });
const calc = { nombre: 'Curl en máquina', series: [s(20, 12, 8), s(20, 12, 8), s(20, 12, 8)] };
let se = senalesCorto([sem({ a: calc }), sem({ a: calc })]);
check(se.length === 1 && se[0].clave === 'calcadas' && se[0].ejercicio_id === 'a' && textoSenal('Ana', se[0]) === 'Ana puede estar quedándose corto en curl en máquina: series calcadas dos semanas seguidas.', 'series calcadas dos semanas seguidas (tres o más, mismo peso, repeticiones y esfuerzo)');
check(!senalesCorto([sem({ a: calc }), sem({ a: { ...calc, series: [s(20, 12, 8), s(20, 11, 8), s(20, 10, 9)] } })]).length && !senalesCorto([sem({ a: calc })]).length
  && !senalesCorto([sem({ a: { ...calc, series: calc.series.slice(0, 2) } }), sem({ a: { ...calc, series: calc.series.slice(0, 2) } })]).length
  && !senalesCorto([sem({ a: { ...calc, series: calc.series.map((x) => ({ ...x, rpe: 6 })) } }), sem({ a: { ...calc, series: calc.series.map((x) => ({ ...x, rpe: 6 })) } })]).length
  && !senalesCorto([sem({ a: { ...calc, por_tiempo: true } }), sem({ a: { ...calc, por_tiempo: true } })]).length,
  'no con una sola semana, ni con dos series, ni si la otra semana bajaban, ni con esfuerzo bajo, ni en lo que va por tiempo');
se = senalesCorto([sem({ b: { nombre: 'Jalón al pecho', series: [s(40, 15, 8), s(40, 13, 9)] } }), sem({ b: { nombre: 'Jalón al pecho', series: [s(40, 12, 8), s(40, 11, 9)] } })]);
check(se.length === 1 && se[0].clave === 'salto' && se[0].n === 3 && /3 repeticiones más que la semana pasada con el mismo peso/.test(textoSenal('Ana', se[0])), 'un salto de tres repeticiones con el mismo peso y diciendo lo mismo');
check(!senalesCorto([sem({ b: { nombre: 'x', series: [s(42.5, 15, 8)] } }), sem({ b: { nombre: 'x', series: [s(40, 12, 8)] } })]).length && !senalesCorto([sem({ b: { nombre: 'x', series: [s(40, 15, 9)] } }), sem({ b: { nombre: 'x', series: [s(40, 12, 8)] } })]).length
  && !senalesCorto([sem({ b: { nombre: 'x', series: [s(40, 14, 8)] } }), sem({ b: { nombre: 'x', series: [s(40, 12, 8)] } })]).length, 'no si cambió el peso, ni si dijo otro esfuerzo, ni con dos repeticiones más');
const plana = (r) => sem({ a: { nombre: 'A', series: [s(20, 12, r), s(20, 11, r)] }, b: { nombre: 'B', series: [s(30, 10, r), s(30, 9, r)] } });
se = senalesCorto([plana(8), plana(8), plana(8)]);
check(se.length === 1 && se[0].clave === 'plano' && textoSenal('Ana', se[0]) === 'Ana puede estar quedándose corto: el mismo esfuerzo en todo desde hace tres semanas.', 'el mismo esfuerzo en todo durante tres semanas (con doce series o más)');
check(!senalesCorto([plana(8), plana(8)]).length && !senalesCorto([plana(8), plana(8), plana(9)]).length, 'no con dos semanas, ni si alguna cambió');

console.log('\nQuién puede y en qué ejercicio');
check(puedeReferencia({}) && !puedeReferencia({ tensionAlta: true }) && !puedeReferencia({ embarazo: true }) && !puedeReferencia({ posparto: true }) && !puedeReferencia({ vistoBuenoMedico: true })
  && puedeReferencia({ tensionAlta: true, permiso: true }) && !puedeReferencia({ permiso: false }), 'nunca con la tensión alta, embarazo, posparto o visto bueno médico; su coach puede activarla o quitarla a mano');
const E = (nombre, tipo, mas = {}) => ({ id: nombre, nombre, tipo, ...mas });
check(valeParaReferencia(E('Curl en máquina', ['aislamiento'])) && valeParaReferencia(E('Jalón al pecho', ['multiarticular'])) && valeParaReferencia(E('Press de pecho en máquina', ['multiarticular']))
  && !valeParaReferencia(E('Sentadilla', ['basico', 'multiarticular'])) && !valeParaReferencia(E('Press banca', ['basico'])) && !valeParaReferencia(E('Peso muerto rumano con mancuernas', ['multiarticular']))
  && !valeParaReferencia(E('Plancha abdominal', ['aislamiento'], { por_tiempo: true })) && !valeParaReferencia(E('Dominadas', ['multiarticular'])) && !valeParaReferencia(E('Sin tipo', [])) && !valeParaReferencia(null),
  'máquinas, poleas y pequeños; nunca un básico, un peso muerto, dominadas ni lo que va por tiempo');

console.log('\nCuándo toca (FBE Esencial)');
const T = (x) => tocaReferencia({ semanaDelPlan: 8, hoy: '2026-12-03', ...x });
check(T({}).toca && T({}).por === 'primera' && !T({ semanaDelPlan: 5 }).toca && !T({ primeras: true }).toca && !T({ puede: false }).toca && T({ puede: false }).por === 'permiso', 'la primera, desde su semana 6; nunca en «Primeras 4 semanas» ni a quien no puede');
check(!T({ descarga: true }).toca && !T({ suave: true }).toca && !T({ enfermo: true }).toca && !T({ semanasDesdeParon: 1 }).toca && T({ semanasDesdeParon: 2 }).toca, 'no en descarga, semana suave, enfermo ni a la vuelta de un parón (hasta dos semanas después)');
check(!T({ hechaEnSesion: true }).toca && !T({ hechasEstaSemana: 2 }).toca && T({ hechasEstaSemana: 1 }).toca, 'como mucho una por sesión y dos por semana');
check(!T({ estado: { ultima: '2026-11-20', proxima: '2026-12-18' } }).toca && T({ estado: { ultima: '2026-11-01', proxima: '2026-12-01' } }).toca && !T({ estado: { ultima: '2026-11-01' } }).toca && T({ estado: { ultima: '2026-10-20' } }).toca,
  'después, cuando le toca (lo que dijo la última) o, sin fecha, cada seis semanas');
check(T({ estado: { ultima: '2026-11-20', proxima: '2026-12-18' }, senales: [{ clave: 'calcadas', ejercicio_id: 'a' }] }).por === 'senal' && !T({ estado: { ultima: '2026-12-01', proxima: '2026-12-15' }, senales: [{ clave: 'plano' }] }).toca,
  'con una señal de quedarse corto, se adelanta (no dos en la misma semana)');
check(!T({ estado: { pausa: '2026-12-10' } }).toca && T({ estado: { pausa: '2026-12-03' } }).toca, 'ni mientras dura la pausa de «Hoy no»');

console.log('\nEn qué ejercicio');
const C = (id, nombre, tipo, mas = {}) => ({ id, ejercicio: { id, nombre, tipo }, semanasHaciendolo: 6, ultimaReferencia: null, molestia: false, ...mas });
const lista = [C('s', 'Sentadilla', ['basico']), C('c', 'Curl en máquina', ['aislamiento'], { ultimaReferencia: '2026-11-01' }), C('j', 'Jalón al pecho', ['multiarticular']), C('e', 'Extensión de cuádriceps', ['aislamiento'], { molestia: true }), C('n', 'Elevaciones laterales', ['aislamiento'], { semanasHaciendolo: 2 })];
check(eligeReferencia(lista)?.id === 'j', 'el que lleva más tiempo sin referencia (nunca), de los que valen');
check(eligeReferencia(lista, { senales: [{ clave: 'calcadas', ejercicio_id: 'c' }] })?.id === 'c' && eligeReferencia(lista, { senales: [{ clave: 'calcadas', ejercicio_id: 's' }] })?.id === 'j', 'primero, el que tenga una señal (si vale)');
check(eligeReferencia([...lista, C('a', 'Abducciones en máquina', ['aislamiento'], { repsMax: 20 }), C('p', 'Pájaros desde polea baja', ['aislamiento'], { pauta: { reps_max: 15 } })])?.id === 'a'
  && eligeReferencia([C('a', 'Abducciones en máquina', ['aislamiento'], { repsMax: 20, ultimaReferencia: '2026-11-20' }), C('j', 'Jalón al pecho', ['multiarticular'], { repsMax: 15 })])?.id === 'j',
  '(capítulo de carga) entre los que llevan lo mismo sin referencia, el de rango más alto; antes, el que lleva más tiempo');
check(eligeReferencia(lista, { otro: 'j' })?.id === 'c' && eligeReferencia([lista[0], lista[3], lista[4]]) === null, 'no el de la última vez si toca en otro; sin ninguno que valga (básico, con molestia o con pocas semanas), nada');

console.log('\nTras contestar');
let e = trasReferencia({}, { respuesta: 'hecha', lectura: L(7, 2), ejercicioId: 'c', hoy: '2026-12-03' });
check(e.ultima === '2026-12-03' && e.proxima === '2026-12-17' && e.otro === 'c' && e.noes.length === 0, 'hecha, quedándose muy corto: la siguiente en 2 semanas y en otro ejercicio');
e = trasReferencia({}, { respuesta: 'hecha', lectura: L(2, 2), ejercicioId: 'c', hoy: '2026-12-03' });
check(e.proxima === '2026-01-28'.replace('2026', '2027') && e.otro === null, 'calculando bien: en 8 semanas');
e = trasReferencia({}, { respuesta: 'no', hoy: '2026-12-03' });
check(e.noes.length === 1 && e.pausa === '2026-12-10', '«Hoy no»: vuelve la semana siguiente');
e = trasReferencia(trasReferencia(e, { respuesta: 'no', hoy: '2026-12-10' }), { respuesta: 'no', hoy: '2026-12-17' });
check(e.noes.length === 0 && e.pausa === '2027-02-11' && REFERENCIA.pausaSemanas === 8, 'a la tercera, la app deja de insistir ocho semanas');

console.log('\nLa tarjeta');
check(TITULO_REFERENCIA === 'Tu serie de referencia' && textoReferencia({ ejercicio: 'Curl en máquina', reps: 12 }) === 'Hoy, en la última serie de curl en máquina: haz tus 12 repeticiones y, sin parar, sigue hasta que no te salga otra bien hecha. Suelta el aire en cada subida. Si la técnica se rompe o algo te molesta, para.'
  && /^Tu coach te pide una serie de referencia\. Hoy, en la última serie/.test(textoReferencia({ ejercicio: 'Curl', reps: 10, coach: true })) && PARA_QUE_REFERENCIA === 'Así la app sabe cuánto te sobraba de verdad y calcula mejor tus pesos.', 'con sus frases (y la de su coach, en FBE Equipo)');

console.log('\nPara el motor de FBE Esencial');
{
  const base = { p1: [{ numero: 1, kg: 20, reps: 12, rpe: 8 }, { numero: 2, kg: 20, reps: 12, rpe: 8 }, { numero: 3, kg: 20, reps: 17, rpe: 10 }], p2: [{ numero: 1, kg: 40, reps: 10, rpe: 9 }, { numero: 2, kg: 40, reps: 9, rpe: 10 }, { numero: 3, kg: null, reps: 30, rpe: null }] };
  const R = (mas) => ({ sesion_ejercicio_id: 'p1', numero: 3, usuales: 12, real: 5, dicho: 2, subir: null, ...mas });
  check(seriesCalibradas(base, {}) === base, 'sin referencias ni calibración, tal cual');
  let x = seriesCalibradas(base, { referencias: [R({ real: 6 })] });
  check(x.p1[2].reps === 12 && x.p1[2].rpe === 5 && x.p1[2].referencia === true && x.p1[0].rpe === 5 && x.p1[1].rpe === 5 && x.p2[0].rpe === 9 && base.p1[2].reps === 17 && base.p1[0].rpe === 8,
    'muy corto: la serie de referencia entra como sus 12 de siempre con lo que le sobraba de verdad (RPE 5, el suelo), y las de antes con el mismo peso, también; lo apuntado no se toca');
  x = seriesCalibradas(base, { referencias: [R({ real: 4 })] });
  check(x.p1[2].rpe === 8 && x.p1[0].rpe === 8 && seriesCalibradas(base, { referencias: [R({ real: 4, subir: true })] }).p1[2].rpe === 6 && seriesCalibradas(base, { referencias: [R({ real: 4, subir: true })] }).p1[0].rpe === 6, 'algo corto: como venía diciendo, salvo que toque «Subir»');
  check(seriesCalibradas(base, { referencias: [R({ real: 0 })] }).p1[2].rpe === 10 && seriesCalibradas(base, { referencias: [R({ real: 0 })] }).p1[0].rpe === 8 && seriesCalibradas(base, { referencias: [R({ real: 3 })] }).p1[2].rpe === 8, 'más justo: entra como un 10 (el motor frena solo) y las de antes no cambian; calculando bien (una arriba o abajo), como decía');
  x = seriesCalibradas(base, { referencias: [R({ real: 6 })], calibracion: calibracionDe([{ fecha: '2026-12-01', real: 6, dicho: 2 }]) });
  check(x.p1[0].rpe === 5 && x.p1[0].calibrada && x.p2[0].rpe === 7 && x.p2[1].rpe === 10 && x.p2[2].rpe === null && x.p1[2].rpe === 5, 'y las de los demás ejercicios, con su calibración: 9 es 7; el 10 es 10; sin RPE, nada');
}

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
