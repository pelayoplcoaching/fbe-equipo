// (3/12/2026, capítulo de selección de ejercicios) Los seis movimientos básicos y lo que sale de ellos: «Qué trabaja», los
// avisos al coach antes de publicar, lo que les falta a las plantillas, el orden de las alternativas, los ejercicios a una
// pierna, el básico detrás de los pequeños, el orden por prioridad, el atasco de un ejercicio y «No lo noto». Lógica pura.
import { readFileSync } from 'node:fs';
import { movimientoDe, queTrabaja, esUnilateral, faltanMovimientos, faltanEnSemana, textoLeFalta, textoTeFalta, avisosSeleccion, mismoMovimiento, porMovimiento,
  basicoTrasPequenos, ordenPorPrioridad, atascosDeSemana, alternativaAtasco, textoAtasco, tipoDe, LINEA_UNILATERAL, LINEA_ORDEN, LINEA_NO_NOTO_BASICO, textoQueTal, ATASCADOS_PARA_RUTINA } from '../web/src/logica/seleccion.js';
import { revisarSemana } from '../web/src/logica/editor.js';
import { atascosSesion } from '../web/src/logica/revisar.js';
import { buenMomento, consejoCambio, recomendar, ESTANCADOS_PARA_CAMBIAR } from '../web/src/logica/esencial-catalogo.js';
import { rangoDe } from '../web/src/logica/motor/modelos.js';
import { REGLAS_FBE } from '../web/src/logica/motor/reglas.js';
import { ejerciciosCambiables } from '../web/src/logica/esencial-vida.js';
import { alternativaMenos } from '../web/src/logica/dolor-sesion.js';
import { conceptoDe, SEMANAS_EQUIPO, ORDEN, FUENTES, FICHAS } from '../web/src/logica/conceptos.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const E = (nombre, tipo = ['multiarticular'], grupos = []) => ({ id: nombre, nombre, tipo, grupos_musculares: grupos });
const BIB = [...JSON.parse(readFileSync(new URL('../web/src/datos/biblioteca-generica.json', import.meta.url))), ...JSON.parse(readFileSync(new URL('../web/src/datos/biblioteca-ampliacion.json', import.meta.url)))];
const mov = (n, t, g) => movimientoDe(E(n, t, g));

console.log('Los seis movimientos');
check(mov('Sentadilla barra alta') === 'sentadilla' && mov('Prensa de piernas') === 'sentadilla' && mov('Zancadas hacia atrás con mancuernas') === 'sentadilla' && mov('Sentadilla goblet') === 'sentadilla', 'tipo sentadilla: sentadilla, prensa, zancada, goblet');
check(mov('Peso muerto rumano con mancuernas') === 'bisagra' && mov('Buenos días con barra') === 'bisagra' && mov('Hiperextensiones en banco horizontal') === 'bisagra', 'bisagra: peso muerto, rumano, buenos días, hiperextensiones');
check(mov('Press banca') === 'empuje_h' && mov('Press de pecho en máquina') === 'empuje_h' && mov('Flexiones') === 'empuje_h' && mov('Fondos en paralelas agarre ancho') === 'empuje_h', 'empuje horizontal: banca, press de pecho, flexiones, fondos');
check(mov('Press militar con barra') === 'empuje_v' && mov('Press militar en máquina/inverso') === 'empuje_v' && mov('Press de hombros en máquina') === 'empuje_v' && mov('Flexiones en pica') === 'empuje_v', 'empuje vertical: press militar y de hombros');
check(mov('Remo en máquina') === 'tiron_h' && mov('Remo con mancuerna a una mano') === 'tiron_h' && mov('Jalón al pecho') === 'tiron_v' && mov('Dominadas asistidas en máquina') === 'tiron_v', 'tirones: remo (horizontal) y jalón o dominadas (vertical)');
check([['Hip thrust'], ['Puente de glúteo'], ['Remo al mentón en MP/con barra/en polea baja'], ['Face pull', ['aislamiento']], ['Pullover en polea alta con cuerda', ['aislamiento']], ['Curl de bíceps con mancuernas', ['aislamiento']],
  ['Leg curl sentado', ['aislamiento']], ['Gemelo en prensa/ en máquina inclinada', ['aislamiento']], ['Plancha abdominal', ['aislamiento']], ['Extensión trasnuca con mancuerna', ['aislamiento']], ['Pájaros con mancuernas de pie apoyado en banco', ['aislamiento']]]
  .every(([n, t]) => mov(n, t) === null), 'no son de los seis: hip thrust, remo al mentón, face pull, pullover, curl, gemelo en prensa, plancha…');
const cuenta = {};
for (const e of BIB) { const m = movimientoDe(e) || '-'; cuenta[m] = (cuenta[m] || 0) + 1; }
check(cuenta.sentadilla >= 35 && cuenta.bisagra >= 20 && cuenta.empuje_h >= 20 && cuenta.empuje_v >= 10 && cuenta.tiron_h >= 18 && cuenta.tiron_v >= 12 && BIB.filter((e) => /curl|elevaci|extensi[oó]n de (tr|cu)|gemelo|crunch|plancha|apertura|cruce/i.test(e.nombre) && !/lumbar|banco inclinado 45/i.test(e.nombre) && movimientoDe(e)).length === 0,
  `en la biblioteca: ${JSON.stringify(cuenta)}; ni curls, ni elevaciones, ni gemelos, ni abdominales cuentan como uno de los seis`);
check(esUnilateral(E('Sentadilla búlgara sin peso')) && esUnilateral(E('Remo con mancuerna a una mano')) && esUnilateral(E('Curl con mancuernas alternado')) && !esUnilateral(E('Press banca')) && /lado más flojo/.test(LINEA_UNILATERAL), 'a una pierna o a un brazo');

console.log('\n«Qué trabaja»');
check(queTrabaja(E('Sentadilla barra alta', ['basico', 'multiarticular'], ['cuadriceps'])).movimiento === 'Tipo sentadilla: cuádriceps, glúteos y aductores.' && /^Básico:/.test(queTrabaja(E('Sentadilla barra alta', ['basico', 'multiarticular'])).tipo), 'la sentadilla: su movimiento y su tipo');
check(/a una pierna.*equilibrio/.test(queTrabaja(E('Zancadas')).movimiento) && /^Hip thrust y puentes/.test(queTrabaja(E('Hip thrust', ['multiarticular'], ['gluteo'])).movimiento), 'la zancada, a una pierna; el hip thrust, lo suyo');
check(queTrabaja(E('Curl de bíceps con mancuernas', ['aislamiento'], ['biceps'])).movimiento === 'Sobre todo el bíceps; completa lo que los movimientos grandes no cubren.' && /^Aislamiento:/.test(queTrabaja(E('Curl', ['aislamiento'], ['biceps'])).tipo), 'un aislamiento: su músculo');
check(queTrabaja(E('Cinta de correr', [], [])).movimiento === null && queTrabaja(E('Cinta de correr', [], [])).tipo === null && queTrabaja(E('Remo al mentón', ['multiarticular'], ['deltoides'])).movimiento === null, 'sin nada que decir, nada');

console.log('\nLo que falta');
const novato = ['Prensa de piernas', 'Peso muerto rumano con mancuernas', 'Press de pecho en máquina', 'Jalón al pecho'].map((n) => E(n));
check(faltanMovimientos(novato).join() === 'empuje_v,tiron_h' && textoLeFalta(faltanMovimientos(novato)) === 'Le falta: empuje vertical y tirón horizontal.' && textoLeFalta([]) === null, 'plantillas: «Le falta: empuje vertical y tirón horizontal.»');
check(textoTeFalta('tiron_h') === 'Te falta un tirón horizontal' && textoTeFalta('bisagra') === 'Te falta una bisagra de cadera' && textoTeFalta('sentadilla') === 'Te falta un ejercicio tipo sentadilla', 'el editor: «Te falta un…»');
check(faltanEnSemana([E('Curl', ['aislamiento'], ['biceps'])]).length === 0 && faltanEnSemana([E('Press banca')]).length === 5, 'una semana sin ninguno de los grandes no avisa (no es de fuerza)');

console.log('\nAvisos al coach antes de publicar');
const ej = Object.fromEntries([E('Sentadilla barra alta', ['basico', 'multiarticular'], ['cuadriceps', 'gluteo']), E('Peso muerto rumano con barra RDL', ['basico'], ['isquiotibiales', 'gluteo']), E('Press banca', ['basico'], ['pectoral']),
  E('Press militar con barra', ['basico'], ['deltoides']), E('Remo con barra', ['multiarticular'], ['espalda']), E('Jalón al pecho prono', ['multiarticular'], ['espalda']), E('Leg curl sentado', ['aislamiento'], ['isquiotibiales']),
  E('Leg extensions', ['aislamiento'], ['cuadriceps']), E('Aperturas en banco plano con mancuernas', ['aislamiento'], ['pectoral']), E('Press militar tras nuca', ['multiarticular'], ['deltoides']),
  E('Plancha abdominal', ['aislamiento'], ['abdominales']), E('Crunch en máquina', ['aislamiento'], ['abdominales']), E('Hanging leg raises', ['aislamiento'], ['abdominales'])].map((e) => [e.id, e]));
const P = (id, orden, mas = {}) => ({ id: `p-${id}-${orden}`, ejercicio_id: id, orden, series: 3, ...mas });
const S1 = { id: 's1', nombre: 'Día 1' }, S2 = { id: 's2', nombre: 'Día 2' };
const completa = { s1: [P('Sentadilla barra alta', 1), P('Press banca', 2), P('Remo con barra', 3), P('Leg curl sentado', 4)], s2: [P('Peso muerto rumano con barra RDL', 1), P('Press militar con barra', 2), P('Jalón al pecho prono', 3)] };
check(avisosSeleccion({ sesiones: [S1, S2], pautas: completa, ejercicios: ej }).length === 0, 'una semana con los seis y su curl femoral: sin avisos');
let av = avisosSeleccion({ sesiones: [S1], pautas: { s1: [P('Sentadilla barra alta', 1), P('Peso muerto rumano con barra RDL', 2), P('Press banca', 3)] }, ejercicios: ej }).map((a) => a.texto);
check(av.includes('Esta semana no hay ningún empuje vertical (press de hombros).') && av.includes('Esta semana no hay ningún tirón horizontal (remo).') && av.includes('Esta semana no hay ningún tirón vertical (jalón o dominadas).')
  && av.includes('Hay bisagra de cadera pero ningún ejercicio de doblar la rodilla (curl femoral o nórdico): a los isquios les falta una parte.') && av.length === 4, 'falta un movimiento; hay bisagra sin curl femoral');
check(avisosSeleccion({ sesiones: [S1], pautas: { s1: [P('Press banca', 1)] }, ejercicios: ej }).some((a) => a.texto === 'Esta semana no hay ninguna bisagra de cadera (peso muerto, rumano, buenos días).'), '«ninguna bisagra», en femenino');
av = avisosSeleccion({ sesiones: [S1, S2], pautas: { ...completa, s1: [P('Aperturas en banco plano con mancuernas', 1), P('Leg curl sentado', 2), P('Sentadilla barra alta', 3), P('Press banca', 4), P('Remo con barra', 5), P('Leg extensions', 6)] }, ejercicios: ej });
check(av.length === 1 && av[0].texto === 'Aperturas en banco plano con mancuernas va antes que Press banca: los grandes rinden más al principio.' && av[0].sesion === 'Día 1' && av[0].pautaId === 'p-Aperturas en banco plano con mancuernas-1',
  'un aislamiento antes que el básico de su músculo (el curl femoral antes de la sentadilla, no; las extensiones después, tampoco)');
av = avisosSeleccion({ sesiones: [S1, S2], pautas: { ...completa, s2: [...completa.s2, P('Press militar tras nuca', 4)] }, ejercicios: ej });
check(av.length === 1 && av[0].texto === 'Press militar tras nuca: la versión por delante trabaja lo mismo y a algunos les molesta menos el hombro.', 'un ejercicio tras nuca');
av = avisosSeleccion({ sesiones: [S1, S2], pautas: { ...completa, s2: [...completa.s2, P('Crunch en máquina', 4)] }, ejercicios: ej, foco: 'volumen' });
check(av.length === 1 && /^Foco de volumen: al abdominal le falta un ejercicio que suba las piernas/.test(av[0].texto)
  && avisosSeleccion({ sesiones: [S1, S2], pautas: { ...completa, s2: [...completa.s2, P('Crunch en máquina', 4), P('Hanging leg raises', 5)] }, ejercicios: ej, foco: 'volumen' }).length === 0
  && avisosSeleccion({ sesiones: [S1, S2], pautas: { ...completa, s2: [...completa.s2, P('Crunch en máquina', 4)] }, ejercicios: ej, foco: 'adaptacion' }).length === 0
  && avisosSeleccion({ sesiones: [S1, S2], pautas: completa, ejercicios: ej, foco: 'volumen' }).length === 0, 'con foco de volumen y abdominal: uno que baje el tronco y otro que suba las piernas');
const rv = revisarSemana({ sesiones: [S1], pautas: { s1: [P('Press banca', 1, { reps_min: 6, reps_max: 10 })] }, nombres: { 'Press banca': 'Press banca' }, ejercicios: ej });
check(rv.some((a) => /no hay ningún tirón horizontal/.test(a.texto)) && !revisarSemana({ sesiones: [S1], pautas: { s1: [P('Press banca', 1)] }, nombres: {} }).some((a) => /tirón/.test(a.texto)), '«Antes de publicar» los lleva (si conoce los ejercicios)');

console.log('\nAlternativas: primero las del mismo movimiento');
const alts = [E('Leg extensions', ['aislamiento'], ['cuadriceps']), E('Sentadilla frontal', ['basico']), E('Prensa de piernas')];
check(porMovimiento(E('Sentadilla barra alta', ['basico']), alts).map((x) => x.nombre).join() === 'Sentadilla frontal,Prensa de piernas,Leg extensions', 'las del mismo movimiento, delante y en su orden');
check(porMovimiento(E('Leg curl de pie en máquina/polea baja', ['aislamiento'], ['isquiotibiales']), [E('Leg curl tumbado', ['aislamiento'], ['isquiotibiales']), E('Leg curl sentado', ['aislamiento'], ['isquiotibiales'])])[0].nombre === 'Leg curl sentado', 'a igualdad, el curl femoral sentado antes que el tumbado');
check(mismoMovimiento(E('Hip thrust'), E('Puente de glúteo')) && !mismoMovimiento(E('Hip thrust'), E('Peso muerto rumano con barra RDL')) && !mismoMovimiento(E('Press banca'), E('Press militar con barra')), 'mismo movimiento: de los seis, el mismo');
const cambiables = ejerciciosCambiables({ pautas: [{ ejercicio_id: 'a' }], ejercicios: { a: { id: 'a', nombre: 'Jalón al pecho', tipo: ['multiarticular'], alternativas: ['b', 'c'] }, b: { id: 'b', nombre: 'Remo en máquina', tipo: ['multiarticular'] }, c: { id: 'c', nombre: 'Dominadas asistidas en máquina', tipo: ['multiarticular'] } } });
check(cambiables[0].opciones.map((x) => x.nombre).join() === 'Dominadas asistidas en máquina,Remo en máquina', '«Cambiar un ejercicio» (FBE Esencial) las ordena así');
const menos = alternativaMenos({ zona: 'rodilla', ejercicio: { id: 'x', nombre: 'Sentadilla barra alta', tipo: ['basico'], alternativas: ['y', 'z'] }, ejercicios: { y: { id: 'y', nombre: 'Leg extensions', tipo: ['aislamiento'], grupos_musculares: ['cuadriceps'] }, z: { id: 'z', nombre: 'Peso muerto rumano con mancuernas', tipo: ['multiarticular'] } } });
check(menos === null || menos.ejercicio.id === 'z', 'el motor de molestias sigue mandando por la zona (la que menos la carga)');

console.log('\nEn la sesión');
check(basicoTrasPequenos([E('Curl', ['aislamiento'], ['biceps']), E('Press banca', ['basico'])])?.nombre === 'Press banca' && basicoTrasPequenos([E('Press banca', ['basico']), E('Curl', ['aislamiento'])]) === null
  && basicoTrasPequenos([{ id: 1, ejercicio: E('Curl', ['aislamiento']) }, { id: 2, ejercicio: E('Remo en máquina') }]) === null && /rinden más al principio/.test(LINEA_ORDEN), 'un básico detrás de un aislamiento: se recuerda');
const ses = [{ id: 1, ejercicio: E('Press de pecho en máquina') }, { id: 2, ejercicio: E('Prensa de piernas') }, { id: 3, ejercicio: E('Curl', ['aislamiento'], ['biceps']) }, { id: 4, ejercicio: E('Hip thrust', ['multiarticular'], ['gluteo']) }];
check(ordenPorPrioridad(ses, 'gluteo').join() === '2,4,1,3' && ordenPorPrioridad(ses, 'torso').join() === '1,2,4,3' && ordenPorPrioridad(ses.slice(0, 2), 'torso') === null && ordenPorPrioridad(ses, 'equilibrado') === null && ordenPorPrioridad(ses, null) === null,
  'FBE Esencial: lo que prioriza, lo primero entre los grandes; el aislamiento, nunca delante');
check(ordenPorPrioridad([{ id: 1, ejercicio: E('Prensa de piernas') }, { id: 2, ejercicio: E('Press banca', ['basico']) }], 'fuerza').join() === '2,1' && ordenPorPrioridad([{ id: 1, superserie: 'A', ejercicio: E('Curl', ['aislamiento']) }, { id: 2, superserie: 'A', ejercicio: E('Press banca', ['basico']) }], 'fuerza') === null,
  'con «tus marcas», los básicos primero; con superseries no se toca');

console.log('\nFBE Esencial: un ejercicio atascado');
const filas = [{ ejercicio_id: 'a', nombre: 'Press de pecho en máquina', estancado: true }, { ejercicio_id: 'b', nombre: 'Jalón al pecho', estancado: false }, { ejercicio_id: 'a', nombre: 'Press de pecho en máquina', estancado: true }];
check(JSON.stringify(atascosDeSemana(filas)) === JSON.stringify({ cambiar: [{ ejercicio_id: 'a', nombre: 'Press de pecho en máquina' }], rutina: false }), 'uno atascado: cambiar ese');
check(atascosDeSemana(filas, { z: 'a' }).rutina === true && atascosDeSemana(filas, { z: 'a' }).cambiar.length === 0, 'si ya era un cambio y vuelve a atascarse: la rutina');
check(atascosDeSemana(['a', 'b', 'c'].map((id) => ({ ejercicio_id: id, nombre: id, estancado: true }))).rutina === true && ATASCADOS_PARA_RUTINA === 3 && ESTANCADOS_PARA_CAMBIAR === 3, 'con tres o más a la vez: la rutina');
check(atascosDeSemana(filas, {}, ['a']).cambiar.length === 0, 'si ya tiene su «siguiente paso» (la goblet atascada), no se proponen dos cosas');
check(textoAtasco('Press de pecho en máquina') === 'Press de pecho en máquina: tres semanas igual. Cuando un ejercicio se atasca, a veces basta con cambiarlo por otro del mismo movimiento. El resto de tu rutina sigue igual.', 'su texto');
const base = { id: 'a', nombre: 'Press de pecho en máquina', tipo: ['multiarticular'] };
const opciones = [{ id: 'f', nombre: 'Flexiones', tipo: ['multiarticular'] }, { id: 'p', nombre: 'Press inclinado con mancuernas', tipo: ['multiarticular'] }, { id: 'c', nombre: 'Cruce de poleas a media altura', tipo: ['aislamiento'], grupos_musculares: ['pectoral'] }, { id: 't', nombre: 'Plancha abdominal', por_tiempo: true }];
check(alternativaAtasco(base, opciones)?.id === 'f' && alternativaAtasco(base, opciones, { evitados: { f: true } })?.id === 'p' && alternativaAtasco(base, opciones, { carga: (a) => (a.id === 'f' ? 2 : 0) })?.id === 'p'
  && alternativaAtasco(base, [opciones[2], opciones[3]])?.id === 'c' && alternativaAtasco(base, [opciones[3]]) === null, 'por cuál: del mismo movimiento, que no evite, la que menos carga su zona y que se mida igual');
check(!buenMomento({ semanas: 5, estancados: 2 }) && buenMomento({ semanas: 5, estancados: 3 }) && buenMomento({ semanas: 5, estancados: 1, estancado: true })
  && /en 3 ejercicios/.test(consejoCambio({ semanas: 5, estancados: 3 })) && /ya habías cambiado/.test(consejoCambio({ semanas: 5, estancados: 1, estancado: true })) && /mantenerla al menos 12/.test(consejoCambio({ semanas: 5, estancados: 2 })),
  '«Tu rutina»: cambiarla, con tres atascados o con uno que ya cambió');

console.log('\nEl gemelo sentado, de 10 a 20');
const rango = (nombre) => rangoDe({ pauta: { prioridad: 'media' }, ejercicio: { nombre, tipo: ['aislamiento'] }, reglas: REGLAS_FBE }).join('-');
check(rango('Sóleo sentado en máquina') === '10-20' && rango('Gemelo sentado en máquina') === '10-20' && rango('Gemelo en máquina de pie') === '10-15' && rango('Curl de bíceps con mancuernas') === '10-15', 'sentado, 10-20; de pie, como siempre');

console.log('\nRevisar (coach): tres semanas sin mejorar');
const serie = (fecha, kg, reps, sesion_id, id = 'e1', nombre = 'Press banca') => ({ fecha, kg, reps, sesion_id, ejercicio_id: id, ejercicio: nombre, registrada_en: `${fecha}T10:00:00Z` });
const hist = [serie('2026-11-02', 60, 8, 'a'), serie('2026-11-09', 60, 8, 'b'), serie('2026-11-16', 60, 8, 'c'), serie('2026-11-23', 60, 8, 'd'),
  serie('2026-11-02', 20, 10, 'a', 'e2', 'Curl'), serie('2026-11-09', 22, 10, 'b', 'e2', 'Curl'), serie('2026-11-16', 24, 10, 'c', 'e2', 'Curl'), serie('2026-11-23', 26, 10, 'd', 'e2', 'Curl')];
const at = atascosSesion(hist, { id: 'd', fecha_realizada: '2026-11-23' });
check(at.length === 1 && at[0].ejercicio_id === 'e1' && at[0].texto === 'Press banca: tres semanas sin mejorar. Puedes cambiarlo por una variante del mismo movimiento; el resto puede seguir igual.', 'el que no mejora, con la idea de cambiar ese');
check(atascosSesion(hist, { id: 'b', fecha_realizada: '2026-11-09' }).length === 0 && atascosSesion(hist, null).length === 0, 'con menos semanas, o sin sesión, nada');

console.log('\nEl catálogo de FBE Esencial');
const c = { experiencia: 'ninguna', dias_semana: 3, lugar: 'gimnasio', material: [], objetivos: [] }, g = { ahora: 'si', tecnica: 'si', barra: 'no', prioridad: 'equilibrado', otro: 'no', mayor: 'no' };
const sin = recomendar({ cuestionario: c, gustos: g });
const con = recomendar({ cuestionario: c, gustos: g, incompletas: new Set([sin[0].rutina.nombre]) });
check(sin.length >= 2 && con[0].rutina.nombre !== sin[0].rutina.nombre && recomendar({ cuestionario: { ...c, experiencia: 'mas_3' }, gustos: { ...g, barra: 'si' }, incompletas: new Set(['x']) }).length >= 2,
  `a quien empieza, la que no cubre los seis movimientos baja (${sin[0].rutina.nombre} → ${con[0].rutina.nombre})`);

console.log('\n«No lo noto»');
check(tipoDe(E('Press banca', ['basico', 'multiarticular'])) === 'basico' && /es normal no notar tanto el músculo/.test(LINEA_NO_NOTO_BASICO) && textoQueTal('curl en máquina') === 'Entre dos ejercicios parecidos, mejor el que notas y te gusta. ¿Lo cambiamos por curl en máquina?', 'sus textos');

console.log('\nLa ficha «Elegir tus ejercicios»');
const f = conceptoDe('elegir');
check(f?.numero === 15 && f.titulo === 'Elegir tus ejercicios' && f.pasos.length === 4 && f.fuentes.join() === 'fonseca2014,costa2021,schwanbeck2020' && f.fuentes.every((k) => /^\d{8}$/.test(FUENTES[k][1])) && FICHAS.length >= 16, 'la 15: cuatro pasos y sus tres fuentes, con su PMID');
check(SEMANAS_EQUIPO[2].join() === 'minimo,elegir' && SEMANAS_EQUIPO[7][1] === 'descarga' && SEMANAS_EQUIPO[10].join() === 'flexible,disfrutar' && SEMANAS_EQUIPO.flat().length === new Set(SEMANAS_EQUIPO.flat()).size && ORDEN[ORDEN.indexOf('calentar') + 1] === 'elegir' && ORDEN.length >= 17 && new Set(ORDEN).size === ORDEN.length,
  'FBE Equipo, semana 3 con «Lo mínimo que funciona» («Flexible, no rígido» pasó a la 8 y, con el capítulo de carga, a la 11); FBE Esencial, tras «Calentar»');
check(![f.idea, ...f.pasos.map((p) => p.texto), f.porque.texto, f.pregunta.r].some((t) => /escalera|libro/i.test(t)), 'sin el libro ni su autor');

console.log('\nLas plantillas del coach: «Le falta…» (api.faltanEnPlantillas, en la demo)');
{
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const { hoyISO } = await import('../web/src/logica/fechas.js');
  const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoyISO(), { esencial: true }), persistir: false });
  const api = crearApi(bd);
  await bd.auth.entrar('marina@fbe.demo', 'demo');
  const pl = (await bd.select('bloques', {})).filter((b) => b.es_plantilla);
  const r = await api.faltanEnPlantillas(pl.map((b) => b.id));
  const de = (n) => r[pl.find((b) => b.nombre === n)?.id];
  check(pl.length >= 10 && Object.keys(r).length === pl.length && de('Novato 2 días · FBE Esencial')?.length === 0 && de('Novato 3 días · FBE Esencial')?.length === 0,
    'las dos de novato, con los seis movimientos: no les falta nada');
  check(de('Primeras 4 semanas')?.join() === 'empuje_v,tiron_h' && textoLeFalta(de('Primeras 4 semanas')) !== '', `a «Primeras 4 semanas» le faltan dos, y se dice («${textoLeFalta(de('Primeras 4 semanas'))}»)`);
  check(JSON.stringify(await api.faltanEnPlantillas([])) === '{}', 'sin plantillas, nada');
  // (4/12/2026, capítulo de distribución y frecuencia, punto 15) con la misma lectura, el reparto de cada plantilla
  const rs = await api.resumenDePlantillas(pl.map((b) => b.id));
  const textos = Object.values(rs.reparto).filter(Boolean);
  check(JSON.stringify(rs.faltan) === JSON.stringify(r) && textos.length >= 1 && textos.every((x) => /^Cada músculo, (\d+ (vez|veces)|de \d+ a \d+ veces) por semana; como mucho, \d+(,\d)? series? en un día\.$/.test(x)), `y el resumen del reparto de cada una [${textos[0]}]`);
  check(JSON.stringify(await api.resumenDePlantillas([])) === '{"faltan":{},"reparto":{}}', 'sin plantillas, nada');
}

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
