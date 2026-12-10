// Control del estrés, lo que queda (9/12/2026): el protocolo 19, «Meditar cinco minutos», con su «Hazlo conmigo»; el descanso
// guiado (de Sueño) también en la sección; «Tu día en dos tiempos» y la tarjeta del cortisol en la entrada; los tres dichos
// nuevos y la pregunta de los suplementos.
// Uso: node test/protocolos-estres-resto.test.mjs
import { readFileSync } from 'node:fs';
import * as P from '../web/src/logica/protocolos.js';
import * as E from '../web/src/logica/estres.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const fuenteOk = (d) => /^10\.\d{4,}\//.test(d) || /^pmid:\d+$/.test(d) || /^https:\/\/[a-z.]+\.(gov|org|eu)\//.test(d);

console.log('El protocolo 19');
const p = P.protocoloPorId('meditar');
check(!!p && p.seccion === 'estres' && p.titulo === 'Meditar cinco minutos' && p.img === 'protocolo-meditar', 'está, en Control del estrés, con su portada');
check(P.protocolosDe('estres').map((x) => x.id).join() === 'suspiro,frio,meditar' && P.resumenSeccion('estres') === '3 protocolos', 'el tercero de la sección');
check(p.sello === 'prometedora' && /cinco minutos/.test(p.selloPor) && !P.esSemanal(p), 'sello «Evidencia prometedora» (con solo cinco minutos, menos estudiado) y se marca cada día');
check(p.pasos.length === 5 && p.preguntas.length === 8 && p.preguntas.every(([q, r]) => q.endsWith('?') && r.length > 20) && p.consulta.startsWith('Consulta antes si'), 'cinco pasos, ocho preguntas y cuándo consultar');
check(/vuelve a la respiración/.test(p.pasos[2]) && /ocho semanas/.test(p.pasos[4]) && /10-15 minutos/.test(p.pasos[4]), 'volver es el ejercicio; alargar a 10-15 minutos y se nota a las ocho semanas');
check(/minoría/.test(p.preguntas[5][1]) && /psicólogo/.test(p.preguntas[5][1]), 'si te pone más nervioso: a una minoría le pasa, y qué hacer');
check(/trauma/.test(p.consulta) && /psicóticos/.test(p.consulta), 'consulta antes: ansiedad o depresión difíciles, trauma reciente, episodios psicóticos');
check(p.fuentes.length === 5 && p.fuentes.every(([a, b, d]) => a && b && fuenteOk(d)) && ['Basso', 'Huberty', 'Farias'].every((n) => p.fuentes.some(([c]) => c.includes(n))), 'cinco fuentes con su DOI (Basso, Huberty y Farias entre ellas)');
check(!/GABA|prefrontal|primera semana sube|entrevist/i.test(JSON.stringify(p)), 'sin el GABA, la corteza ni la ansiedad de la primera semana de la entrevista');
check(p.momento === 'manana' && p.dura === '5 minutos (o 10)' && p.cifra?.[0] === '8 semanas' && p.cifra[2] === 'Basso 2019', 'momento, lo que lleva y la cifra');
check(P.textoRecordatorio('07:00', p) === 'Recordatorio a las 07:00 (tus cinco minutos)' && p.recordatorio.pregunta === '¿A qué hora te levantas?', 'el recordatorio, a la hora de levantarse');
check(!p.escuchar, 'sin vídeos por ahora');
const ap = p.apoyo;
const ids = [ap.pasos[0][0][0], ap.pasos[0][1][0], ap.pasos[2], ap.pasos[4]];
check(ids.join() === 'protocolo-meditar-cama,protocolo-meditar-silla,protocolo-meditar-vuelve,protocolo-meditar-semanas', 'sus imágenes de apoyo: la pareja, la línea que vuelve y las macetas');

const trozos = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
check(['protocolo-meditar', ...ids, 'estres-manana', 'estres-noche', 'estres-cortisol'].every((i) => trozos[i]), 'las ocho imágenes, en imagenes-trozos.json');
check(['protocolo-meditar-cama', 'protocolo-meditar-silla', 'estres-manana', 'estres-noche'].every((i) => trozos[i].proporcion.join() === '1,1')
  && ['protocolo-meditar', 'protocolo-meditar-vuelve', 'protocolo-meditar-semanas', 'estres-cortisol'].every((i) => trozos[i].proporcion.join() === '16,9'), 'las parejas, cuadradas; las demás, 16:9');
check(E.DIA_DOS_TIEMPOS.map((x) => x.img).join() === 'estres-manana,estres-noche' && E.SABEMOS.find((x) => x.id === 'cortisol').img === 'estres-cortisol', 'la mañana, la noche y el cortisol, con su imagen');

console.log('«Hazlo conmigo»');
check(P.DURACIONES_MEDITAR.map(([s]) => s).join() === '300,600', '5 o 10 minutos');
check(P.avisoMeditar(0, 300) === 'Lleva la atención a la respiración' && P.avisoMeditar(80, 300) === P.AVISOS_MEDITAR[0] && P.avisoMeditar(160, 300) === P.AVISOS_MEDITAR[1]
  && P.avisoMeditar(230, 300) === P.AVISOS_MEDITAR[2] && /Hecho/.test(P.avisoMeditar(300, 300)), 'tres avisos suaves (a un cuarto, a la mitad y a tres cuartos) y el final');
const g = lee('web/src/ui/MeditacionGuiada.jsx');
check(/role="timer"/.test(g) && /role="radiogroup"/.test(g) && /Marcar hecho hoy/.test(g) && /bastante && puedeMarcar/.test(g), 'la pantalla: cuánto rato, la cuenta atrás y «Marcar hecho hoy» (si llegas a la mitad)');
const pr = lee('web/src/ui/Protocolos.jsx');
check(/p\.id === 'meditar' && <button[^>]*prot-md-b/.test(pr) && /<MeditacionGuiada/.test(pr), 'en la ficha, «Hazlo conmigo · cinco minutos»');

console.log('El descanso guiado, también aquí');
const d = P.protocoloPorId('descanso-guiado');
check(d.seccion === 'sueno' && d.tambien?.includes('estres') && P.protocolosTambien('estres').map((x) => x.id).join() === 'descanso-guiado' && !P.protocolosDe('estres').includes(d),
  'sigue en Sueño y sale también en Control del estrés (el mismo protocolo)');
check(d.preguntas.some(([q, r]) => q === '¿Sirve para el estrés?' && /pequeños/.test(r)), 'su pregunta nueva: ¿sirve para el estrés?');
check(/De Sueño, también para el estrés/.test(pr) && /protocolosTambien\(sec\.id\)/.test(pr) && /alIr\?\.\(\{ seccion: x\.seccion, protocolo: x\.id \}\)/.test(pr), 'en la sección, con su título, y se abre en Sueño');

console.log('Tu día en dos tiempos');
check(E.DIA_DOS_TIEMPOS.map((x) => x.id).join() === 'manana,noche' && E.DIA_DOS_TIEMPOS.every((x) => x.ir.length >= 4 && x.ir.every(([t, id]) => t === 'protocolo' && P.protocoloPorId(id))),
  'por la mañana y por la noche, cada una con sus protocolos (que existen)');
check(E.DIA_DOS_TIEMPOS[0].ir.map(([, id]) => id).join() === 'luz-manana,caminar,cafe-cierre,frio' && E.DIA_DOS_TIEMPOS[1].ir.map(([, id]) => id).join() === 'luz-baja,fresco,movil-fuera,suspiro,descanso-guiado',
  'mañana: luz, caminar, café y agua fría; noche: luz baja, fresco, móvil, suspiro y descanso guiado');
check(/Tu día en dos tiempos/.test(lee('web/src/ui/EstresEntrada.jsx')) && /DIA_DOS_TIEMPOS\.map/.test(lee('web/src/ui/EstresEntrada.jsx')), 'en la entrada');

console.log('Lo que sabemos: el cortisol');
const c = E.SABEMOS.find((x) => x.id === 'cortisol');
check(E.SABEMOS.length === 7 && c && c.sello === 'prometedora' && /observación/.test(c.texto) && c.fuentes.map(([n]) => n.split(' ')[0]).join() === 'Adam,Leproult', 'siete tarjetas; la del cortisol, prometedora y diciendo que son estudios de observación');

console.log('Los dichos nuevos');
check(E.DICHOS.length === 9 && E.DICHOS.every(([, v, pq, f]) => E.VEREDICTOS_DICHO[v] && pq && E.fuentesDicho(f).every((x) => fuenteOk(x[2]))), 'nueve, con su veredicto y sus fuentes');
const [cort, reg, tarde] = E.DICHOS.slice(6);
check(/cortisol/.test(cort[0]) && cort[1] === 'matiz', 'el cortisol: con matiz');
check(/Regaliz o pomelo/.test(reg[0]) && reg[1] === 'cambia' && /tensión/.test(reg[2]) && /potasio/.test(reg[2]) && /fármacos/.test(reg[2]) && E.fuentesDicho(reg[3]).length === 2, 'el regaliz y el pomelo: cambia, con sus dos fuentes');
check(/tarde/.test(tarde[0]) && tarde[1] === 'matiz' && /una hora/.test(tarde[2]), 'entrenar por la tarde: con matiz');
check(E.fuentesDicho(null).length === 0 && E.fuentesDicho(['a', 'b', 'c']).length === 1, 'las fuentes de un dicho, siempre como lista');
check(/fuentesDicho\(f\)\.map/.test(lee('web/src/ui/EstresEntrada.jsx')), 'y en pantalla salen todas');

console.log('Los suplementos, como pregunta');
const sup = E.PREGUNTAS_ESTRES.find(([q]) => /suplementos/.test(q));
check(E.PREGUNTAS_ESTRES.length === 6 && sup && /Ninguno tiene pruebas sólidas/.test(sup[1]) && /hígado/.test(sup[1]) && /tiroides/.test(sup[1]) && /embarazo/.test(sup[1]), 'seis preguntas; la de los suplementos, con el hígado, el tiroides y el embarazo');
check(sup[2]?.[0] === 'protocolo' && P.protocoloPorId(sup[2][1])?.id === 'suplementos-sueno', 'y lleva a «Suplementos para dormir, uno a uno»');
check(!/\d+\s*mg|miligramos|Gaia|Barlow/i.test(sup[1]), 'sin dosis ni marcas');
check(!P.PROTOCOLOS.some((x) => /ashwagandha|rodiola|teanina/i.test(x.titulo)), 'sin protocolo de suplementos para el estrés');

console.log('Las fuentes');
check(E.FUENTES_ESTRES.length === 21 && new Set(E.FUENTES_ESTRES.map((f) => f[2])).size === 21 && E.FUENTES_ESTRES.every(([, , d]) => fuenteOk(d)), 'veintiuna, distintas, con DOI, PubMed o la ficha de los NIH');
check(P.enlaceFuente('https://ods.od.nih.gov/factsheets/Ashwagandha-Consumer/') === 'https://ods.od.nih.gov/factsheets/Ashwagandha-Consumer/' && P.enlaceFuente('10.1038/43366') === 'https://doi.org/10.1038/43366', 'una dirección web se enlaza tal cual');

console.log('Sin el libro');
const visible = JSON.stringify([p.frase, p.pasos, p.porque, p.preguntas, E.DIA_DOS_TIEMPOS.map((x) => x.texto), E.SABEMOS.map((x) => x.texto), E.DICHOS.map((x) => x[2]), E.PREGUNTAS_ESTRES]);
check(!/libro|laboratorio|alfa-GPC|hiperventilaci|yerba|Fortune|fuerzas especiales/i.test(visible), 'sin el libro, la alfa-GPC, la hiperventilación ni sus anécdotas');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
