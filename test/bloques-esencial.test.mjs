// (27/12/2026) Los bloques de 12 semanas de FBE Esencial (con «Fuerza 45+» y «Adelgazar sin perder músculo»): en cuál está,
// cuándo acaba, cuál le propone la app y con qué rutinas, qué cuenta como conseguido y la edad por tramos.
// Uso: node test/bloques-esencial.test.mjs
import { readFileSync } from 'node:fs';
import * as B from '../web/src/logica/bloques-esencial.js';
import { recomendar, rutinaDe } from '../web/src/logica/esencial-catalogo.js';
import { preguntasGustos, limpiarGustos, gustosCompletos, mayorDeTramo } from '../web/src/logica/esencial-gustos.js';
import { APAGADO, encendido, fijarAjustes } from '../web/src/logica/esencial-respuestas.js';
import { REVISAR_POR } from '../web/src/logica/esencial-ajustes.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const FB = '2 días · Full body · B · Máquinas y mancuernas', HIP = '3 días · Full body · Hipertrofia, primer año', BAS = '3 días · Fuerza en básicos', SAL = '3 días · Salud y mayores de 60';
const C = { experiencia: '1_3', dias_semana: 3, minutos_sesion: 60, lugar: 'gimnasio', material: ['barra', 'maquinas', 'mancuernas'], objetivos: ['musculo'] };
const G = { ahora: 'si', tecnica: 'si', barra: 'si', prioridad: 'equilibrado', otro: 'no', mayor: 'no' };

console.log('Apagado hasta que Pelayo lo vea');
check(['bloques', 'fuerza_45', 'potencia_60', 'equilibrio_60'].every((k) => !APAGADO.has(k) && encendido(k) && REVISAR_POR[k]?.que), 'las cuatro claves, encendidas (Pelayo, 27/12/2026) y con su ficha en el panel');

console.log('En qué bloque está');
const ini = '2027-01-11';
const b1 = B.bloqueActual({ inicio: ini, rutina: FB, hoy: '2027-01-14' });
check(b1.id === null && b1.semana === 1 && !b1.acaba && B.lineaBloque(b1) === 'Tus primeras 12 semanas · semana 1 de 12', 'al empezar, sus primeras doce semanas');
check(B.bloqueActual({ inicio: ini, rutina: FB, hoy: '2027-03-28' }).acaba === false && B.bloqueActual({ inicio: ini, rutina: FB, hoy: '2027-03-29' }).acaba && B.bloqueActual({ inicio: ini, rutina: FB, hoy: '2027-04-04' }).semana === 12,
  'quien empieza el 11 de enero acaba en la semana del 29 de marzo al 4 de abril');
check(B.bloqueActual({ inicio: ini, rutina: HIP, hoy: '2027-01-14' }).id === 'musculo' && B.bloqueActual({ inicio: ini, rutina: BAS, hoy: '2027-01-14' }).id === 'fuerza' && B.bloqueActual({ inicio: ini, rutina: SAL, hoy: '2027-01-14' }).id === '45', 'si su rutina ya dice cuál es, ese');
check(B.bloqueActual({ inicio: '2027-01-11', rutina: FB, hoy: '2027-01-08' }) === null && B.bloqueActual({ inicio: null, hoy: '2027-01-08' }) === null, 'antes de empezar, ninguno');
const e1 = B.alElegir({ estado: null, actual: B.bloqueActual({ inicio: ini, rutina: FB, hoy: '2027-04-01' }), id: 'musculo', rutina: HIP, desde: '2027-04-05' });
check(e1.id === 'musculo' && e1.rutina === HIP && e1.desde === '2027-04-05' && e1.antes.length === 1 && e1.antes[0].desde === ini, 'al elegir, se guarda el nuevo y el de antes');
const esp = B.bloqueActual({ estado: e1, inicio: ini, rutina: FB, hoy: '2027-04-03' });
check(!esp.acaba && esp.semana === 12 && esp.siguiente.id === 'musculo' && esp.siguiente.desde === '2027-04-05', 'hasta su lunes sigue en el de antes, y no se le vuelve a preguntar');
const cambia = B.alElegir({ estado: e1, actual: esp, id: 'fuerza', rutina: BAS, desde: '2027-04-05' });
check(cambia.id === 'fuerza' && cambia.antes.length === 1, 'si cambia de idea antes del lunes, no se apunta un bloque que no hizo');
const den = B.bloqueActual({ estado: e1, inicio: ini, rutina: HIP, hoy: '2027-04-20' });
check(den.id === 'musculo' && den.semana === 3 && B.lineaBloque(den) === 'Bloque: Ganar músculo · semana 3 de 12', 'y desde ese lunes, el nuevo');
check(B.bloqueActual({ estado: e1, inicio: ini, rutina: HIP, hoy: '2027-07-20' }).semana === 16 && B.lineaBloque({ id: 'musculo', semana: 16 }).endsWith('12 de 12'), 'si no elige, sigue igual y se le sigue ofreciendo');
let largo = null, act = null;
for (let i = 0; i < 12; i++) { largo = B.alElegir({ estado: largo, actual: act, id: 'musculo', rutina: HIP, desde: B.sumar('2027-04-05', 84 * i) }); act = B.bloqueActual({ estado: largo, inicio: ini, rutina: HIP, hoy: B.sumar('2027-04-05', 84 * i + 80) }); }
check(largo.antes.length === B.RECUERDA && JSON.stringify(largo).length < 1500, 'con años de bloques, lo guardado no crece sin fin');
check(B.alElegir({ id: 'otro', rutina: HIP, desde: '2027-04-05' }) === null && B.alElegir({ id: 'musculo', rutina: 'La que sea', desde: '2027-04-05' }) === null && B.alElegir({ id: 'musculo', rutina: HIP, desde: 'mañana' }) === null, 'lo que no vale, no se guarda');

console.log('A quién le vale');
check(B.noLeVale('fuerza', { cuestionario: C, gustos: G }) === null && /barra/.test(B.noLeVale('fuerza', { cuestionario: C, gustos: { ...G, barra: 'no' } })) && /gimnasio/.test(B.noLeVale('fuerza', { cuestionario: { ...C, lugar: 'casa' }, gustos: G }))
  && !!B.noLeVale('fuerza', { cuestionario: { ...C, experiencia: 'menos_1' }, gustos: G }), 'fuerza en los básicos: con barra, en el gimnasio y con un año o más');
check(B.noLeVale('45', { gustos: { edad: 'menos_45' } }) && !B.noLeVale('45', { gustos: { edad: '45_59' } }) && !B.noLeVale('45', { gustos: { mayor: 'si' } }) && B.noLeVale('45', { gustos: { mayor: 'no' } }) === null && B.faltaEdad({ mayor: 'no' }) && !B.faltaEdad({ mayor: 'si' }),
  '45+: desde los 45; a quien solo dijo «menos de 60» se le pregunta');
check(['tca', 'embarazo', 'lactancia'].every((k) => B.noLeVale('adelgazar', { no: { [k]: true } })) && !B.noLeVale('adelgazar', {}), 'adelgazar: no con un trastorno de la conducta alimentaria, un embarazo o la lactancia');

console.log('Cuál le propone');
const pr = (x) => B.proponerBloque({ cuestionario: C, gustos: G, ...x });
check(pr({}).id === 'musculo' && pr({ anterior: 'musculo' }).id === 'fuerza' && pr({ anterior: 'fuerza' }).id === 'musculo', 'músculo y fuerza se alternan en quien se maneja con la barra');
check(pr({ anterior: 'musculo', gustos: { ...G, barra: 'no' } }).id === 'musculo', 'sin barra, no se le propone fuerza en los básicos');
check(pr({ cuestionario: { ...C, objetivos: ['perder_grasa'] } }).id === 'adelgazar' && pr({ cuestionario: { ...C, objetivos: ['perder_grasa'] }, anterior: 'adelgazar' }).id === 'musculo', 'si quiere perder grasa, adelgazar; y después, volver a subir');
check(pr({ cuestionario: { ...C, objetivos: ['perder_grasa'] }, no: { tca: true } }).id !== 'adelgazar' && pr({ cuestionario: { ...C, objetivos: ['perder_grasa'] }, no: { embarazo: true } }).id !== 'adelgazar', 'nunca a quien no debe adelgazar');
check(pr({ gustos: { ...G, edad: '60_64', mayor: 'si' } }).id === '45' && pr({ gustos: { ...G, edad: '45_59' } }).id === 'musculo', 'desde los 60, 45+; de 45 a 59 manda su objetivo');
const fl = pr({ gustos: { ...G, edad: '45_59' }, pruebas: { silla: null, equilibrio: false } });
check(fl.id === '45' && /el equilibrio es lo que más margen/.test(fl.porque) && /la silla y el equilibrio son/.test(pr({ gustos: { ...G, edad: '65', mayor: 'si' }, pruebas: { silla: 'bajo', equilibrio: false } }).porque), 'y sus pruebas flojas lo ponen delante, con su porqué (10a)');
check(pr({ gustos: { ...G, edad: 'menos_45' }, pruebas: { equilibrio: false } }).id === 'musculo', 'por debajo de los 45, las pruebas no cambian nada');
check(pr({ gustos: { ...G, edad: '60_64', mayor: 'si' }, anterior: '45' }).id !== '45', 'no repite el que acaba de hacer');

console.log('Con qué rutinas');
const ru = (id, x = {}) => B.rutinasDeBloque(id, { cuestionario: C, gustos: G, ...x });
for (const [id, x] of [['musculo', {}], ['fuerza', {}], ['45', { gustos: { ...G, edad: '45_59' } }], ['45', { gustos: { ...G, edad: '65', mayor: 'si' } }], ['adelgazar', {}], ['adelgazar', { cuestionario: { ...C, dias_semana: 5 } }], ['adelgazar', { cuestionario: { ...C, lugar: 'casa', material: [] } }], ['musculo', { cuestionario: { ...C, lugar: 'casa', material: ['mancuernas', 'banco'] } }]]) {
  const l = ru(id, x); check(l.length >= 1 && l.length <= 3 && new Set(l.map((y) => y.rutina.nombre)).size === l.length, `${id}${x.cuestionario ? ` (${x.cuestionario.lugar}, ${x.cuestionario.dias_semana} días)` : ''}: ${l.map((y) => y.rutina.nombre).join(' | ')}`);
}
check(ru('musculo')[0].rutina.familia === 'hipertrofia' && ru('fuerza').every((x) => x.rutina.para.includes('fuerza')) && ru('45', { gustos: { ...G, edad: '65', mayor: 'si' } })[0].rutina.nombre === SAL, 'cada bloque, con las suyas');
check(ru('adelgazar', { cuestionario: { ...C, dias_semana: 5 } }).every((x) => x.rutina.dias <= 3 && /pasan a ser/.test(x.nota)), 'adelgazar: dos o tres días de cuerpo entero, y avisa si cambian sus días');
check(ru('45', { gustos: { ...G, edad: '65', mayor: 'si' }, cuestionario: { ...C, dias_semana: 6 } }).every((x) => x.rutina.dias <= 4), 'desde los 60, nunca más de cuatro días');
const suya = ru('musculo', { actual: FB, bien: true });
check(suya[0].suya && suya[0].rutina.nombre === FB && !ru('musculo', { actual: FB, bien: false }).some((x) => x.suya), 'si le va bien, la suya la primera; si se ha frenado, otra');
check(!ru('fuerza', { actual: FB, bien: true }).some((x) => x.suya) && !ru('adelgazar', { actual: '6 días · Empuje, tirón, pierna ×2 · Hipertrofia, primer año', bien: true }).some((x) => x.suya), 'salvo que no sirva para la meta');
check(B.vaBien({ suben: 3, total: 5, estancados: 1 }) && !B.vaBien({ suben: 3, total: 5, estancados: 3 }) && !B.vaBien({ suben: 1, total: 5 }) && !B.vaBien({}), 'le va bien si sube en la mitad o más y no lleva tres frenados');
const antes = recomendar({ cuestionario: C, gustos: G }).map((x) => x.rutina.nombre).join();
check(antes === recomendar({ cuestionario: C, gustos: G, solo: null }).map((x) => x.rutina.nombre).join() && antes.length > 10, 'y el recomendador de siempre no cambia');

console.log('Lo conseguido');
const L = [{ nombre: 'Prensa', ud: 'kg', dif: 10, sube: true }, { nombre: 'Jalón', ud: 'kg', dif: 0, sube: false }, { nombre: 'Remo', ud: 'kg', dif: -2.5, sube: false }, { nombre: 'Otro', sube: false, dif: 0 }];
const f1 = B.finDeBloque({ id: 'musculo', lineas: L }), f2 = B.finDeBloque({ id: 'adelgazar', lineas: L, cintura: { antes: 94, ahora: 91.5 } });
check(f1.logrado && f1.texto === 'Más kilos en 1 de 3 ejercicios.', f1.texto);
check(f2.logrado && f2.texto === 'Mantienes o subes los kilos en 2 de 3 ejercicios, con 2,5 cm menos de cintura. Es lo que buscaba este bloque.', f2.texto);
check(!B.finDeBloque({ id: 'adelgazar', lineas: [L[2]] }).logrado && !B.finDeBloque({ lineas: [] }).logrado, 'si no los ha mantenido, no se dice que sí');
check([1, 4, 8, 12].every((n) => B.tocaCintura({ id: 'adelgazar', semana: n })) && !B.tocaCintura({ id: 'adelgazar', semana: 2 }) && !B.tocaCintura({ id: 'musculo', semana: 4 }), 'la cintura, en las semanas 1, 4, 8 y 12 de «adelgazar»');
const src = readFileSync(new URL('../web/src/logica/bloques-esencial.js', import.meta.url), 'utf8') + readFileSync(new URL('../web/src/ui/atleta/EsencialBloques.jsx', import.meta.url), 'utf8');
check(!/medicaci|semaglut|tirzepat|ozempic|GLP/i.test(src.replace(/\/\/.*$/gm, '')), 'no se nombra la medicación en ningún sitio (11a)');

console.log('La edad por tramos');
APAGADO.add('fuerza_45');
check(preguntasGustos(C).some((q) => q.id === 'mayor') && !preguntasGustos(C).some((q) => q.id === 'edad') && limpiarGustos({ ...G, edad: '65' }, C).edad === undefined, 'apagada, la pregunta de siempre');
APAGADO.delete('fuerza_45');
const con = preguntasGustos(C);
check(con.some((q) => q.id === 'edad') && !con.some((q) => q.id === 'mayor'), 'encendida, una pregunta en lugar de la otra');
check(limpiarGustos({ ...G, mayor: undefined, edad: '60_64' }, C).mayor === 'si' && limpiarGustos({ ...G, edad: '45_59' }, C).mayor === 'no' && mayorDeTramo('65') === 'si', 'las reglas de los 60 siguen saliendo de «mayor»');
check(gustosCompletos(G, C) && limpiarGustos(G, C).mayor === 'no' && !gustosCompletos({ ...G, mayor: undefined }, C), 'a quien ya contestó no se le vuelve a preguntar');
fijarAjustes(null);

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
