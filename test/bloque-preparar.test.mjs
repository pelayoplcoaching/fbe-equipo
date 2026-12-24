// (23/12/2026) El bloque nuevo, preparado: el volumen que lleva, los ejercicios que quiere (y nunca los que no), el RPE de la
// primera semana y la plantilla que mejor le va. Con plantillas y atletas inventados aquí.
import fs from 'node:fs';
import { prepararBloque, queCambian, loQueLleva, objetivoSeries, claseDia, diasPrevistos, RPE_BASICO, RPE_ACCESORIO } from '../web/src/logica/bloque-preparar.js';
import { limpiar } from '../web/src/logica/bloque-nuevo.js';
import { tipoDe, movimientoDe } from '../web/src/logica/seleccion.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (n) => JSON.parse(fs.readFileSync(new URL(`../web/src/datos/${n}`, import.meta.url)));
const lib = [...leer('biblioteca-generica.json'), ...leer('biblioteca-ampliacion.json')].map((e, i) => ({ id: `e${i}`, ...e }));
const E = Object.fromEntries(lib.map((e) => [e.id, e])), N = Object.fromEntries(lib.map((e) => [e.nombre, e]));
const id = (n) => { if (!N[n]) throw new Error(`Falta «${n}»`); return N[n].id; };
const P = (n, series = 3, mas = {}) => ({ ejercicio_id: id(n), series, reps_min: 8, reps_max: 12, prioridad: 'media', ...mas });
const S = (nombre, ...pautas) => ({ id: nombre, nombre, completada: true, pautas: pautas.map((p, i) => ({ ...p, orden: i + 1 })) });

const TORSO_A = S('Torso A', P('Press banca', 4, { prioridad: 'alta', reps_min: 5, reps_max: 8 }), P('Remo con barra', 4, { prioridad: 'alta' }), P('Press militar con barra', 3), P('Jalón al pecho neutro', 3), P('Elevaciones laterales con mancuernas de pie', 3, { prioridad: 'baja' }), P('Curl de bíceps con mancuernas', 3, { prioridad: 'muy_baja' }));
const PIERNA_A = S('Pierna A', P('Sentadilla barra alta', 4, { prioridad: 'alta' }), P('Peso muerto rumano con barra RDL', 4, { prioridad: 'alta' }), P('Leg extensions', 3), P('Leg curl sentado', 3), P('Gemelo en máquina de pie', 3, { prioridad: 'muy_baja' }));
const TORSO_B = S('Torso B', P('Press inclinado con mancuernas', 4, { prioridad: 'alta' }), P('Dominadas pronas', 4, { prioridad: 'alta' }), P('Remo gironda', 3), P('Pec-fly/Pec-deck', 3), P('Extensiones desde polea alta con cuerda', 3, { prioridad: 'baja' }));
const PIERNA_B = S('Pierna B', P('Prensa (miscelánea)', 4, { prioridad: 'alta' }), P('Hip thrust', 4, { prioridad: 'alta' }), P('Leg curl tumbado', 3), P('Abducciones en máquina', 3, { prioridad: 'baja' }));
const CUERPO = (l) => S(`Full body ${l}`, P('Sentadilla en multipower', 3, { prioridad: 'alta' }), P('Press plano en máquina', 3, { prioridad: 'alta' }), P('Remo en máquina (miscelánea)', 3), P('Peso muerto rumano con mancuernas', 3), P('Elevaciones laterales en máquina', 3, { prioridad: 'baja' }));
const plantillas = [
  { id: 'tp', nombre: 'Torso y pierna de prueba', sesiones: [TORSO_A, PIERNA_A, TORSO_B, PIERNA_B] },
  { id: 'fb', nombre: 'Cuerpo entero de prueba', sesiones: [CUERPO('A'), CUERPO('B'), CUERPO('C')] },
];
const semana = (sesiones, foco = null, f = 1) => ({ lunes: 'x', foco, sesiones: sesiones.map((s) => ({ ...s, pautas: s.pautas.map((p) => ({ ...p, series: Math.max(1, Math.round(p.series * f)) })) })) });
const cuatro = [semana([TORSO_A, PIERNA_A, TORSO_B, PIERNA_B]), semana([TORSO_A, PIERNA_A, TORSO_B, PIERNA_B], 'descarga', 0.5), semana([TORSO_A, PIERNA_A, TORSO_B, PIERNA_B]), semana([TORSO_A], null), semana([TORSO_A, PIERNA_A, TORSO_B, PIERNA_B])];
const resp = (x = {}) => limpiar({ dias: 4, minutos: 90, objetivos: ['musculo'], priorizar: [], lugar: 'gimnasio', volumen: 'bien', enviado: '2026-12-28T10:00:00Z', ...x });
const ids = (r) => r.sesiones.flatMap((s) => s.pautas.map((p) => p.ejercicio_id));
const base = { ejercicios: E, plantillas, semanas: cuatro, nivel: 'intermedio', comunes: leer('biblioteca-generica.json').map((e) => e.nombre) };

console.log('Lo que lleva ahora');
{
  const l = loQueLleva(cuatro, E);
  check(l.semanas === 3 && l.dias === 4, 'sus semanas normales: ni la de descarga ni la que se quedó a medias');
  check(l.volumen.pectoral === 11 && l.volumen.espalda === 14 && l.volumen.cuadriceps === 11 && l.volumen.gemelo === 3, `las series por músculo, por su músculo principal [pectoral ${l.volumen.pectoral}, espalda ${l.volumen.espalda}, cuádriceps ${l.volumen.cuadriceps}]`);
  check(l.suyos.has(id('Press banca')) && l.suyos.size === 20 && l.cumple === 1, 'los ejercicios que hace, con su última pauta');
  const v = loQueLleva([], E);
  check(v.semanas === 0 && !Object.keys(v.volumen).length && v.cumple === null, 'sin semanas, nada');
}

console.log('Cuántas series de cada músculo');
{
  const v = { pectoral: 11, espalda: 14, cuadriceps: 11, biceps: 3, gemelo: 2 }, T = 41;
  const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  check(JSON.stringify(objetivoSeries(v)) === JSON.stringify(v), 'sin prioridades, las mismas');
  const p = objetivoSeries(v, { priorizar: ['espalda'] });
  check(p.espalda === 17 && total(p) === T, 'lo que prioriza sube un 20 % y el total no cambia');
  check(p.gemelo === 2 && p.biceps >= 2 && p.pectoral >= 9, 'sale de los demás, sin dejar a nadie por debajo de tres cuartas partes');
  const q = objetivoSeries(v, { priorizar: ['espalda'], quitar: ['cuadriceps'] });
  check(q.cuadriceps === 8 && q.pectoral === 11 && total(q) === T, 'si ha pedido aflojar uno, sale antes de ese');
  const s = objetivoSeries(v, { quitar: ['cuadriceps'] });
  check(s.cuadriceps === 9 && total(s) === T - 2, 'aflojar sin priorizar nada: baja un 20 %');
  check(objetivoSeries({ isquiotibiales: 15, pectoral: 10 }, { priorizar: ['isquiotibiales'] }).isquiotibiales === 15, 'sin pasar del máximo de ese músculo');
}

console.log('El bloque');
{
  const r = prepararBloque({ ...base, respuestas: resp() });
  check(r.plantilla.id === 'tp' && r.dias === 4 && r.contesta, 'pide cuatro días: la de cuatro');
  check(r.total.antes === r.total.despues && r.volumen.every((v) => v.antes === v.despues), `las mismas series en cada músculo [${r.total.antes} → ${r.total.despues}]`);
  check(r.sesiones.every((s) => s.pautas.every((p) => p.carga_sugerida_kg === null && p.rir_objetivo === null && p.rpe_objetivo === (tipoDe(E[p.ejercicio_id]) === 'basico' ? 6.5 : 8))) && RPE_BASICO === 6.5 && RPE_ACCESORIO === 8, 'los básicos a RPE 6-7 y los accesorios a RPE 8, sin kilos');
  const suyos = loQueLleva(cuatro, E).suyos, basico = (x) => tipoDe(E[x]) === 'basico', nuevos = ids(r).filter((x) => !suyos.has(x));
  check([...suyos.keys()].filter(basico).every((x) => ids(r).includes(x)) && nuevos.every((x) => !basico(x)), `los básicos, los suyos [${[...suyos.keys()].filter(basico).map((x) => E[x].nombre).join(', ')}]`);
  check(nuevos.length >= 5 && nuevos.length <= 8, `y la mitad de los accesorios, nuevos [${nuevos.map((x) => E[x].nombre).join(', ')}]`);
  check(prepararBloque({ ...base, respuestas: resp(), mantener: true }).nuevos.length === 0, 'si el coach prefiere no cambiárselos, se quedan todos');
  check(r.sesiones.every((s) => new Set(s.pautas.map((p) => p.ejercicio_id)).size === s.pautas.length && s.pautas.every((p, i) => p.orden === i + 1 && p.series >= 2 && p.series <= 5)), 'ninguno repetido el mismo día, en orden y de dos a cinco series');
  check(!r.avisos.length, `sin nada que mirar [${r.avisos.map((a) => a.texto).join(' ')}]`);
}
{
  // quien quiere seguir con lo suyo, lo marca todo
  const suyos = [...loQueLleva(cuatro, E).suyos.keys()], todo = Object.fromEntries(suyos.map((x) => [x, 'q']));
  const r = prepararBloque({ ...base, respuestas: resp(), marcas: todo });
  check(suyos.every((x) => ids(r).includes(x)) && r.nuevos.length === 0, 'quien marca que quiere todos los suyos, los conserva todos');
  const casi = { ...todo }; delete casi[id('Leg extensions')];
  check(!queCambian(loQueLleva(cuatro, E), E, casi).size, 'y si se deja uno sin marcar, tampoco se le cambia');
  const pocos = queCambian(loQueLleva(cuatro, E), E, { [id('Leg extensions')]: 'n', [id('Jalón al pecho neutro')]: 'q' });
  check(!pocos.has(id('Jalón al pecho neutro')) && !pocos.has(id('Leg extensions')) && ![...pocos].some((x) => tipoDe(E[x]) === 'basico'), 'nunca se cambia lo que quiere ni un básico; lo que no quiere ya cuenta como cambio');
}
{
  const marcas = { [id('Press banca')]: 'n', [id('Hip thrust')]: 's', [id('Press inclinado con barra')]: 'q', [id('Curl martillo con mancuernas')]: 'q' };
  const r = prepararBloque({ ...base, respuestas: resp(), marcas });
  check(!ids(r).includes(id('Press banca')) && !ids(r).includes(id('Hip thrust')), 'lo que no quiere o no tiene con qué hacer, nunca');
  check(ids(r).includes(id('Press inclinado con barra')) && ids(r).includes(id('Curl martillo con mancuernas')), 'lo que quiere, dentro');
  check(['empuje_h', 'empuje_v', 'tiron_h', 'tiron_v', 'sentadilla', 'bisagra'].every((m) => ids(r).some((x) => movimientoDe(E[x]) === m)), 'y sin perder ninguno de los seis movimientos');
}
{
  const r = prepararBloque({ ...base, respuestas: resp({ dias: 3, priorizar: ['pectoral'] }) });
  check(r.dias === 3 && r.plantilla.id === 'fb', 'si pide tres días, la de tres');
  const v = Object.fromEntries(r.volumen.map((x) => [x.grupo, x]));
  check(v.pectoral.despues === 13 && Math.abs(r.total.despues - r.total.antes) <= 2, `el pecho sube (11 → ${v.pectoral.despues}) y el total se queda [${r.total.antes} → ${r.total.despues}]`);
  check(r.porque[0] === 'Son los 3 días que pide' && r.porque.some((x) => /pectoral, que quiere priorizar/.test(x)), 'y dice por qué');
  const o = prepararBloque({ ...base, respuestas: resp({ dias: 3 }), elegida: 'tp' });
  check(o.plantilla.id === 'tp' && o.avisos.some((a) => a.clave === 'dias'), 'el coach puede elegir otra: se avisa de que no son sus días');
}
{
  const r = prepararBloque({ ...base, respuestas: resp({ lugar: 'casa', material: ['mancuernas', 'banco'] }), semanas: [] });
  const malos = ids(r).filter((x) => /máquina|polea|barra (alta|baja)|press banca$|prensa/i.test(E[x].nombre));
  check(r && !malos.length && r.avisos.some((a) => a.clave === 'sin_historial'), `en casa con mancuernas, solo lo que puede hacer [${malos.map((x) => E[x].nombre).join(', ')}]`);
}
{
  const r = prepararBloque({ ...base, respuestas: resp({ enviado: null }) });
  check(r.plantilla.id === 'suya' && !r.contesta && r.nuevos.length > 0 && /^No ha contestado/.test(r.porque[0]) && r.total.antes === r.total.despues, 'sin contestar: su reparto de ahora, con la mitad de los accesorios nuevos y avisado');
  const n = prepararBloque({ ...base, respuestas: null, semanas: [] });
  check(n && n.plantilla.id !== 'suya' && n.avisos.some((a) => a.clave === 'sin_historial'), 'ni contesta ni tiene semanas: una plantilla tal cual, avisado');
  check(prepararBloque({ ejercicios: E }) === null, 'sin plantillas ni semanas, nada');
}
{
  const m = [{ zona: 'zona_lumbar', nombre: 'Zona lumbar', limita: 'Me limita algo' }];
  const r = prepararBloque({ ...base, respuestas: resp({ volumen: 'mas', minutos: 30 }), lesiones: m });
  const t = r.avisos.map((a) => a.texto).join(' ');
  check(/Zona lumbar \(me limita algo\): mira .*Peso muerto rumano/.test(t) && /haría más volumen/.test(t) && /minutos y tiene 30/.test(t), 'avisa de la molestia, del volumen y del tiempo; no cambia nada por su cuenta');
}
{
  const conNota = [{ ...plantillas[0], sesiones: [{ ...TORSO_A, dinamica: 'A 1-2 repeticiones del fallo.', pautas: TORSO_A.pautas.map((p) => ({ ...p, notas_coach: 'Última serie: RPE 10.', superserie: p.orden > 4 ? 'A' : null })) }, PIERNA_A, TORSO_B, PIERNA_B] }];
  const r = prepararBloque({ ...base, plantillas: conNota, respuestas: resp() });
  check(r.sesiones[0].dinamica === null && r.sesiones[0].pautas.every((p) => p.notas_coach === null), 'las notas de la plantilla que hablan de esfuerzo se quitan: la primera semana va a su RPE');
  check(r.sesiones[0].pautas.filter((p) => p.superserie === 'A').length !== 1, 'una superserie nunca se queda con un solo ejercicio');
}

console.log('Los días');
{
  check(claseDia(PIERNA_A.pautas, E) === 'pierna' && claseDia(TORSO_A.pautas, E) === 'torso' && claseDia(CUERPO('A').pautas, E) === 'entero', 'qué es cada día');
  check(JSON.stringify(diasPrevistos(['L', 'M', 'X', 'J', 'V'], 3, '2027-01-04')) === '["2027-01-04","2027-01-06","2027-01-08"]', 'de los que ha marcado, los que dejan descanso');
  check(JSON.stringify(diasPrevistos(['V', 'L', 'M', 'J'], 4, '2027-01-04')) === '["2027-01-04","2027-01-05","2027-01-07","2027-01-08"]', 'los cuatro, en orden');
  check(diasPrevistos([], 3, '2027-01-04') === null && diasPrevistos(['L'], 3, '2027-01-04') === null, 'si le da igual o faltan días, ninguno puesto');
}
console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
