// (3/12/2026, capítulo de sobrecarga progresiva, entrega 2) El árbol al atascarse (logica/arbol.js).
//   node test/arbol.test.mjs
import { ARBOL, PELDANOS, semanaCuenta, atascado, marcaDe, supera, seSalta, pasoArbol, textoPaso, lineaRevision, TITULO_PASO, BOTONES_PASO, NOTA_LENTO } from '../web/src/logica/arbol.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const P = (kg, min = 8, max = 12, series = 3) => ({ carga_sugerida_kg: kg, reps_min: min, reps_max: max, series });
const L = (n) => new Date(Date.parse('2026-12-07T12:00:00Z') + n * 7 * 864e5).toISOString().slice(0, 10);   // lunes n

console.log('Cuándo es un atasco');
check(semanaCuenta({ tipo: 'normal' }) && !semanaCuenta({ tipo: 'descarga' }) && !semanaCuenta({ tipo: 'vuelta' }) && !semanaCuenta({ suave: true }) && !semanaCuenta({ mal: true }) && semanaCuenta(),
  'cuentan las semanas normales; no las de descarga, las de vuelta, las suaves ni las que llegó mal');
check(atascado([P(40), P(40), P(40)], P(40)) && !atascado([P(40), P(40), P(40)], P(42.5)) && !atascado([P(37.5), P(40), P(40)], P(40)) && !atascado([P(40), P(40)], P(40)),
  'tres semanas con la misma pauta y el motor repite');
check(!atascado([P(40), P(40), P(40)], P(40), [true, false, true]) && atascado([P(40), P(40), P(40), P(40)], P(40), [true, false, true, true]) && atascado([P(40), P(40), P(40)], P(40), [true, undefined, true]),
  'una semana que no cuenta no suma: hacen falta tres de las que cuentan');
const m = marcaDe([{ kg: 40, reps: 10 }, { kg: 40, reps: 9 }, { kg: 37.5, reps: 12 }]);
check(m.kg === 40 && m.reps === 19 && supera({ kg: 40, reps: 20 }, m) && supera({ kg: 42.5, reps: 6 }, m) && !supera({ kg: 40, reps: 19 }, m) && !supera({ kg: 37.5, reps: 40 }, m) && marcaDe([]) === null,
  'la marca: el peso más alto y las repeticiones con él; se supera con más peso o con más repeticiones al mismo peso');

console.log('\nQué se salta');
const todo = { series: 3, semanaDelPlan: 20, semanasConEl: 10, mesesEntrenando: 12 };
check(seSalta(1, todo) === null && seSalta(1, { ...todo, porTiempo: true }) === 'por_tiempo' && seSalta(1, { ...todo, lento: false }) === 'apagado', 'bajar más despacio: no en lo que va por tiempo (ni apagado)');
check(seSalta(2, todo) === null && seSalta(2, { ...todo, series: 4 }) === 'cuatro_series' && seSalta(2, { ...todo, otraEnSesion: true }) === 'otra_en_sesion' && seSalta(2, { ...todo, llegaMal: true }) === 'llega_mal'
  && seSalta(2, { ...todo, semanaDelPlan: 12 }) === 'primeras_semanas' && seSalta(2, { ...todo, semanaDelPlan: 13 }) === null && seSalta(2, { ...todo, serie: false }) === 'apagado',
  'una serie más: no con cuatro series, con otra añadida en la sesión, llegando mal, en sus primeras 12 semanas (ni apagada)');
check(seSalta(3, { porTiempo: true, series: 9, llegaMal: true }) === null, 'la bajada del 10 % no se salta nunca');
check(seSalta(4, todo) === null && seSalta(4, { ...todo, semanasConEl: 7 }) === 'pocas_semanas' && seSalta(4, { ...todo, basico: true, mesesEntrenando: 5 }) === 'basico_empezando' && seSalta(4, { ...todo, basico: true, mesesEntrenando: 6 }) === null,
  'cambiar: no antes de ocho semanas con él, ni un básico a quien lleva menos de seis meses');

console.log('\nLa escalera, semana a semana');
const marca = { kg: 40, reps: 30 };
let r = pasoArbol({ hoy: L(0), atascado: false, marcaAhora: marca, ctx: todo });
check(r.estado === null && r.accion === null, 'sin atasco, nada');
r = pasoArbol({ hoy: L(0), atascado: true, marcaAhora: marca, ctx: todo });
check(r.peldano === 1 && r.nombre === 'lento' && r.nuevo && r.accion === 'lento' && r.estado.desde === L(0) && r.estado.marca.reps === 30 && r.estado.series_antes === null, 'se atasca: primer peldaño, bajar más despacio, y guarda la marca');
const e1 = r.estado;
r = pasoArbol({ estado: e1, hoy: L(1), atascado: true, marcaAhora: marca, ctx: todo });
check(r.peldano === 1 && !r.nuevo && r.accion === 'lento' && r.estado.desde === L(0), 'la segunda semana sigue bajando despacio');
r = pasoArbol({ estado: e1, hoy: L(1), atascado: false, marcaAhora: { kg: 40, reps: 31 }, ctx: todo });
check(r.fin && r.estado === null && r.accion === null, 'si supera su marca (una repetición más), el atasco se acaba');
r = pasoArbol({ estado: e1, hoy: L(2), atascado: true, marcaAhora: marca, ctx: todo });
check(r.peldano === 2 && r.nombre === 'serie' && r.nuevo && r.accion === 'serie' && r.estado.series_antes === 3 && r.estado.marca.reps === 30 && r.estado.desde === L(2), 'a las dos semanas sin superarla: una serie más (y recuerda las que hacía)');
const e2 = r.estado;
r = pasoArbol({ estado: e2, hoy: L(3), atascado: true, marcaAhora: marca, ctx: { ...todo, series: 4 } });
check(r.peldano === 2 && r.accion === 'serie' && r.quitaSerie === null, 'la segunda semana sigue con su serie de más');
r = pasoArbol({ estado: e2, hoy: L(3), atascado: false, marcaAhora: { kg: 42.5, reps: 24 }, subeKilos: true, ctx: { ...todo, series: 4 } });
check(r.fin && r.quitaSerie === 3 && r.estado === null, 'si vuelve a subir de peso: se acabó, y vuelve a sus tres series');
r = pasoArbol({ estado: e2, hoy: L(3), atascado: true, marcaAhora: marca, ctx: { ...todo, series: 4, llegaMal: true } });
check(r.fin && r.quitaSerie === 3, 'si empieza a llegar mal, la serie de más se quita sola');
r = pasoArbol({ estado: e2, hoy: L(4), atascado: true, marcaAhora: marca, ctx: { ...todo, series: 4 } });
check(r.peldano === 3 && r.nombre === 'baja' && r.nuevo && r.accion === 'baja' && r.estado.series_antes === 3 && r.quitaSerie === null, 'dos semanas más sin superarla: baja un 10 % (la serie de más sigue hasta que vuelva a subir de peso)');
const e3 = r.estado;
r = pasoArbol({ estado: e3, hoy: L(5), atascado: false, marcaAhora: { kg: 37.5, reps: 36 }, subeKilos: true, ctx: { ...todo, series: 4 } });
check(r.peldano === 3 && r.accion === null && r.quitaSerie === 3 && r.estado.series_antes === null && !r.fin, 'al volver a subir de peso tras la bajada: vuelve a sus series de antes; el atasco sigue abierto hasta pasar su marca');
const e3b = r.estado;
r = pasoArbol({ estado: e3b, hoy: L(7), atascado: false, marcaAhora: { kg: 40, reps: 28 }, ctx: todo });
check(r.peldano === 3 && r.accion === null && !r.nuevo, 'mientras vuelve a subir, nada nuevo');
r = pasoArbol({ estado: e3b, hoy: L(9), atascado: true, marcaAhora: marca, ctx: todo });
check(r.peldano === 4 && r.nombre === 'cambiar' && r.nuevo && r.accion === 'cambiar', 'si se atasca otra vez sin pasar su marca: cambiar el ejercicio');
r = pasoArbol({ estado: e3b, hoy: L(9), atascado: true, marcaAhora: marca, ctx: { ...todo, semanasConEl: 6 } });
check(r.peldano === 3 && r.accion === null && !r.nuevo, 'con menos de ocho semanas con él, el cambio aún no se propone');
r = pasoArbol({ estado: e3b, hoy: L(9), atascado: false, marcaAhora: { kg: 40, reps: 31 }, ctx: todo });
check(r.fin && r.estado === null, 'y si pasa su marca, se acabó');

r = pasoArbol({ estado: e2, hoy: L(2), atascado: true, marcaAhora: marca, ctx: { ...todo, series: 4 } });
check(r.peldano === 2 && r.nuevo && r.accion === 'serie' && r.estado.series_antes === 3 && r.estado.desde === L(2), 'volver a calcular la misma semana da lo mismo (para enseñarlo en su revisión)');
r = pasoArbol({ estado: e3, hoy: L(4), atascado: true, marcaAhora: marca, ctx: { ...todo, series: 4 } });
check(r.peldano === 3 && r.nuevo && r.accion === 'baja', 'también la semana de la bajada');

console.log('\nCon peldaños que se saltan');
r = pasoArbol({ hoy: L(0), atascado: true, marcaAhora: marca, ctx: { ...todo, porTiempo: true } });
check(r.peldano === 3 && r.accion === 'baja', 'en lo que va por tiempo: directo a su bajada');
r = pasoArbol({ hoy: L(0), atascado: true, marcaAhora: marca, ctx: { ...todo, lento: false, serie: false } });
check(r.peldano === 3 && r.accion === 'baja', 'con las dos herramientas nuevas apagadas: como hoy, la bajada del 10 %');
r = pasoArbol({ estado: e1, hoy: L(2), atascado: true, marcaAhora: marca, ctx: { ...todo, semanaDelPlan: 9 } });
check(r.peldano === 3 && r.accion === 'baja' && r.estado.series_antes === null, 'en sus primeras 12 semanas no hay serie de más: de bajar despacio a la bajada');
r = pasoArbol({ hoy: L(0), atascado: true, marcaAhora: marca, dudas: true, ctx: todo });
check(r.estado === null && r.accion === 'referencia', 'con dudas sobre su esfuerzo no se cuenta: antes, una serie de referencia');
r = pasoArbol({ estado: { peldano: 4, desde: L(0), marca }, hoy: L(1), atascado: true, marcaAhora: marca, ctx: todo });
check(r.peldano === 4 && r.accion === null, 'el cambio se propone una vez; no se repite cada semana');

console.log('\nLas frases');
check(textoPaso('lento', 'Curl de bíceps') === 'Llevas tres semanas igual en curl de bíceps. Estas dos semanas, mismo peso y mismas repeticiones, pero baja en tres segundos las dos últimas de cada serie.'
  && textoPaso('serie', 'Curl de bíceps', { primero: false }) === 'Curl de bíceps sigue igual. Estas dos semanas, una serie más. Cuando vuelvas a subir de peso, vuelves a tus series de antes.'
  && textoPaso('serie', 'Curl de bíceps') === 'Llevas tres semanas igual en curl de bíceps. Estas dos semanas, una serie más. Cuando vuelvas a subir de peso, vuelves a tus series de antes.'
  && textoPaso('referencia', 'Curl de bíceps') === 'Antes de darlo por atascado, vamos a comprobar cuánto te sobra: hoy, serie de referencia en curl de bíceps.' && textoPaso('baja', 'X') === null,
  'las de cada peldaño, las aprobadas');
check(lineaRevision('lento', 'Curl') === 'Tercera semana igual en curl: esta semana, baja más despacio.' && lineaRevision('serie', 'Curl') === 'Tercera semana igual en curl: esta semana, una serie más.' && lineaRevision(null, 'Curl') === null
  && TITULO_PASO('Curl de bíceps') === 'El siguiente paso en curl de bíceps' && BOTONES_PASO.join() === 'Vale,Prefiero cambiarlo' && /tres segundos/.test(NOTA_LENTO) && PELDANOS.length === 4 && ARBOL.dura === 2,
  'la de la revisión de la semana, el título de la tarjeta y sus dos salidas');

console.log('\nEn su revisión y en la sesión');
const { pasosDeSemana, claveVale, enLento } = await import('../web/src/logica/arbol.js');
const { atascosDeSemana } = await import('../web/src/logica/seleccion.js');
const fl = (id, nombre, paso, mas = {}) => ({ ejercicio_id: id, nombre, ...(paso ? { paso } : {}), ...mas });
const filasA = [
  fl('a', 'Curl de bíceps', { nombre: 'lento', nuevo: true, texto: textoPaso('lento', 'Curl de bíceps') }),
  fl('a', 'Curl de bíceps', { nombre: 'lento', nuevo: true, texto: textoPaso('lento', 'Curl de bíceps') }),
  fl('b', 'Prensa', { nombre: 'serie', nuevo: true, texto: textoPaso('serie', 'Prensa') }),
  fl('c', 'Remo en máquina', { nombre: 'lento', nuevo: false, texto: textoPaso('lento', 'Remo en máquina') }),
  fl('d', 'Jalón al pecho', { nombre: 'baja', nuevo: true, texto: null }, { estancado: true }),
  fl('e', 'Press de pecho', { nombre: 'cambiar', nuevo: true, texto: null }),
  fl('f', 'Zancadas', null),
];
const ps = pasosDeSemana(filasA);
check(ps.length === 2 && ps[0].ejercicio_id === 'a' && ps[0].paso === 'lento' && ps[0].cambiable && ps[1].ejercicio_id === 'b' && ps[1].paso === 'serie' && /una serie más/.test(ps[1].texto),
  'tarjeta solo del paso que empieza esta semana (bajar despacio o una serie más), una por ejercicio');
check(pasosDeSemana([fl('r', 'Prensa', { nombre: 'referencia', nuevo: true, texto: textoPaso('referencia', 'Prensa') })])[0].cambiable === false && pasosDeSemana([]).length === 0 && pasosDeSemana(null).length === 0,
  'la de la serie de referencia no ofrece cambiarlo; sin filas, nada');
check(pasosDeSemana([fl('r', 'Prensa', { nombre: 'referencia', nuevo: false, texto: textoPaso('referencia', 'Prensa') })]).length === 0,
  'la tarjeta de la serie de referencia, solo la semana en que se propone (16/12/2026)');
let at = atascosDeSemana(filasA);
check(at.cambiar.length === 1 && at.cambiar[0].ejercicio_id === 'e' && !at.rutina, 'con el árbol, el cambio solo se propone en su último peldaño (la bajada ya no lo propone)');
at = atascosDeSemana(filasA, {}, [], ['a']);
check(at.cambiar.map((x) => x.ejercicio_id).join() === 'e,a', '«Prefiero cambiarlo»: ese también se le ofrece');
check(atascosDeSemana([fl('x', 'Curl', null, { estancado: true })]).cambiar.length === 1, 'sin el árbol (filas sin su paso), como siempre: el atascado se propone');
check(claveVale('u1', 'e1') === 'fbe-arbol-vale:u1:e1', 'la clave de «Vale»');
check(enLento({ peldano: 1, desde: '2026-11-30' }, '2026-11-30') && enLento({ peldano: 1, desde: '2026-11-30' }, '2026-12-13') && !enLento({ peldano: 1, desde: '2026-11-30' }, '2026-12-14')
  && !enLento({ peldano: 1, desde: '2026-11-30' }, '2026-11-29') && !enLento({ peldano: 2, desde: '2026-11-30' }, '2026-12-01') && !enLento(null, '2026-12-01'),
  'la nota de bajar despacio sale en la sesión sus dos semanas, desde su lunes (ni antes ni después, ni en otro peldaño)');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
