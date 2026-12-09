// Control del estrés (9/12/2026): el protocolo 18, «Agua fría a propósito», como experimento (evidencia débil), con su
// «Hazlo conmigo» (de 30 segundos a 3 minutos, con «Ganas de salir»), el aviso si ese día ya hay fuerza hecha y el enlace
// desde «Adormilado» del balancín.
// Uso: node test/protocolos-frio.test.mjs
import { readFileSync } from 'node:fs';
import * as P from '../web/src/logica/protocolos.js';
import * as E from '../web/src/logica/estres.js';
import { conFuerzaDeHoy } from '../web/src/datos/api-protocolos.js';
import { fechaMadrid } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const fuenteOk = (d) => /^10\.\d{4,}\//.test(d) || /^pmid:\d+$/.test(d);

console.log('El protocolo 18');
const p = P.protocoloPorId('frio');
check(!!p && p.seccion === 'estres' && p.titulo === 'Agua fría a propósito' && p.img === 'protocolo-frio', 'está, en Control del estrés, con su portada');
check(P.protocolosDe('estres').map((x) => x.id).join().startsWith('suspiro,frio') && P.resumenSeccion('estres') !== 'Pronto', 'el segundo de la sección, debajo del suspiro');
check(p.sello === 'debil' && /experimento/.test(p.selloPor) && /pocos ensayos/.test(p.selloPor), 'sello «Evidencia débil», como experimento y diciendo que hay pocos ensayos');
check(p.semanal === 3 && P.esSemanal(p) && P.metaSemanal('frio') === 3, 'cuenta por semanas: 3 días');
check(p.pasos.length === 5 && p.preguntas.length === 8 && p.fuentes.length >= 10, 'cinco pasos, ocho preguntas y sus fuentes');
check(p.fuentes.every(([a, b, d]) => a && b && fuenteOk(d)), 'cada fuente con su DOI o su PMID');
check(/30 a 90 segundos/.test(p.pasos[0]) && /ducha/.test(p.pasos[0]), 'empieza por la ducha: de 30 a 90 segundos al final');
check(/encoger los hombros/.test(p.pasos[1]) && /no te queme/.test(p.pasos[1]) && /despacio/.test(p.pasos[1]), 'fría por sensación, sin quemar, y en bañera entrando despacio');
check(/Nunca justo después de entrenar fuerza/.test(p.pasos[3]) && /cardio no hay problema/.test(p.pasos[3]), 'nunca justo después de la fuerza; tras el cardio, sí');
check(!/seis horas|6 horas|6-8|seis u ocho/i.test([p.frase, ...p.pasos, p.porque, ...p.preguntas.flat()].join(' ')), 'sin las «seis horas» del libro (no tienen estudio)');
check(/3 minutos/.test(p.pasos[4]) && /Me sirve/.test(p.pasos[4]) && /no es obligatorio/.test(p.pasos[4]), 'de 30 s a 3 min, mirar «¿Me sirve?» y que no es obligatorio');
check(/112/.test(p.preguntas[0][1]) && /nunca solo/.test(p.preguntas[0][1]), 'seguridad: nunca solo en agua natural y el 112');
check(/^Nunca/.test(p.preguntas[1][1]) && /desmayarte/.test(p.preguntas[1][1]), 'nunca respirar rápido antes o dentro del agua');
check(/no hay pruebas/.test(p.preguntas[3][1]), 'el metabolismo: no hay pruebas');
check(/7 a 15 °C/.test(p.preguntas[4][1]), 'la temperatura, con el rango de los estudios (7-15 °C)');
check(/suspiro/.test(p.preguntas[5][1]), 'si odias el frío, el suspiro');
check(/no es un tratamiento/.test(p.preguntas[7][1]), 'no es un tratamiento de la ansiedad ni de la depresión');
check(/corazón/.test(p.consulta) && /embarazada/.test(p.consulta) && /tensión alta/.test(p.consulta) && /dedos blancos/.test(p.consulta), 'consulta antes: corazón, tensión, desmayos, Raynaud, urticaria y embarazo');
check(!/hiperventilaci|Wim|Tummo|barreras/i.test(JSON.stringify(p)), 'sin la hiperventilación como alternativa, sin nombres de métodos y sin «barreras»');
check(!p.escuchar, 'sin vídeos por ahora');
check(p.momento === 'manana' && p.dura === '30 segundos a 3 minutos' && p.cifra?.[0] === '29 %' && p.cifra[2] === 'Buijze 2016', 'momento, lo que lleva y la cifra (Buijze 2016)');
check(p.recordatorio.pregunta === '¿A qué hora te duchas?' && p.recordatorio.defecto === '07:30' && P.textoRecordatorio('07:30', p) === 'Recordatorio a las 07:30 (al final de tu ducha)', 'el recordatorio, a la hora de la ducha');
const ap = p.apoyo;
const ids = [ap.pasos[1][0][0], ap.pasos[1][1][0], ap.pasos[2], ap.pasos[3], ap.preguntas[0]];
check(ids.join() === 'protocolo-frio-ducha,protocolo-frio-bano,protocolo-frio-ola,protocolo-frio-pesas,protocolo-frio-orilla', 'sus imágenes de apoyo: la pareja, el golpe, la fuerza aparte y la orilla');
const trozos = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
check(['protocolo-frio', ...ids].every((i) => trozos[i]), 'las seis, en imagenes-trozos.json');
check(['protocolo-frio-ducha', 'protocolo-frio-bano'].every((i) => trozos[i].proporcion.join() === '1,1') && ['protocolo-frio', 'protocolo-frio-ola', 'protocolo-frio-pesas', 'protocolo-frio-orilla'].every((i) => trozos[i].proporcion.join() === '16,9'), 'la pareja, cuadrada; las demás, 16:9');

console.log('«Hazlo conmigo»');
check(P.DURACIONES_FRIO.map(([s]) => s).join() === '30,60,90,120,180' && P.MINIMO_FRIO === 30, 'de 30 segundos a 3 minutos, nunca más; menos de 30 no se marca');
check(P.consejoFrio(0, 60) === 'Entra despacio' && /jadeo/.test(P.consejoFrio(10, 60)) && /respira tranquilo/.test(P.consejoFrio(35, 60)) && P.consejoFrio(52, 60) === 'Últimos segundos' && /sal/.test(P.consejoFrio(60, 60)),
  'lo que toca en cada momento: entrar, el jadeo, respirar tranquilo, los últimos segundos y salir');
check(P.consejoFrio(22, 30) === 'Últimos segundos' && /jadeo/.test(P.consejoFrio(15, 30)), 'con 30 segundos también');
check(P.textoRatoFrio(30) === '30 s' && P.textoRatoFrio(60) === '1 min' && P.textoRatoFrio(90) === '1 min 30 s', 'el rato, en palabras');
const g = lee('web/src/ui/FrioGuiado.jsx');
check(/Ganas de salir/.test(g) && /role="timer"/.test(g) && /role="radiogroup"/.test(g) && /Marcar hecho hoy/.test(g), 'la pantalla: cuánto rato, la cuenta atrás, «Ganas de salir» y «Marcar hecho hoy»');
check(/seg >= MINIMO_FRIO && puedeMarcar/.test(g), 'se marca solo con 30 segundos o más');
const pr = lee('web/src/ui/Protocolos.jsx');
check(/p\.id === 'frio' && <button[^>]*prot-frio-b/.test(pr) && /<FrioGuiado/.test(pr), 'en la ficha, «Hazlo conmigo · agua fría»');

console.log('El aviso si ya has entrenado fuerza');
check(/fuerza/.test(P.AVISO_FRIO_FUERZA) && /otro día/.test(P.AVISO_FRIO_FUERZA), 'el texto del aviso');
check(/fuerzaHoy && <p class="prot-frio-aviso/.test(pr) && /fuerzaHoy && !x\.hecho/.test(lee('web/src/ui/TarjetaProtocolos.jsx')), 'sale en la ficha y en la tarjeta de Hoy');
const hoy = fechaMadrid();
const falso = (sesiones) => ({
  select: async (t) => (t === 'bloques' ? [{ id: 'b1', estado: 'activo' }] : t === 'semanas' ? [{ id: 's1' }] : sesiones.filter((s) => s.completada && s.fecha_realizada === hoy)),
});
const conFrio = { protocolos: [{ protocolo: 'frio', activo: true }], hechos: [] };
check((await conFuerzaDeHoy(falso([{ id: 1, tipo: 'fuerza', completada: true, fecha_realizada: hoy }]), conFrio, 'a1')).fuerzaHoy === true, 'con una sesión de fuerza hecha hoy, fuerzaHoy');
check(!(await conFuerzaDeHoy(falso([{ id: 1, tipo: 'cardio', completada: true, fecha_realizada: hoy }]), conFrio, 'a1')).fuerzaHoy, 'con cardio, no');
check(!(await conFuerzaDeHoy(falso([{ id: 1, tipo: 'fuerza', completada: true, fecha_realizada: '2020-01-01' }]), conFrio, 'a1')).fuerzaHoy, 'con fuerza de otro día, no');
const sinFrio = { protocolos: [{ protocolo: 'suspiro', activo: true }], hechos: [] };
let pedido = false;
await conFuerzaDeHoy({ select: async () => { pedido = true; return []; } }, sinFrio, 'a1');
check(!pedido, 'sin el protocolo activado, ni se pregunta');
check((await conFuerzaDeHoy({ select: async () => { throw new Error('x'); } }, conFrio, 'a1')) === conFrio, 'si no se puede leer, lo de siempre');

console.log('El balancín');
const ad = E.BALANCIN.find((x) => x.id === 'adormilado');
check(ad.ir.map(([id]) => id).join() === 'luz-manana,caminar,frio' && /agua fría/.test(ad.frase), 'desde «Adormilado», también el agua fría');

console.log('Sin el libro');
const todo = JSON.stringify(p);
check(!/libro|laboratorio|dopamina|cocaína|anfetamina|eustr/i.test(todo), 'sin el libro, su laboratorio, la dopamina ni las drogas');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
