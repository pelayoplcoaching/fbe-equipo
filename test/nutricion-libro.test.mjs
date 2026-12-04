// (4/12/2026) Capítulo de nutrición, cardio y suplementos (el último del libro): las fichas 24 y 25 (puntos 1 y 2) y «Tu
// cardio, en una línea» (6).
import { readFileSync } from 'node:fs';
const C = await import('../web/src/logica/conceptos.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('(1) Ficha 24, «Comer para entrenar»');
const a = C.conceptoDe('comer');
check(a?.numero === 24 && a.titulo === 'Comer para entrenar' && a.idea === 'No hace falta comer perfecto: hace falta acertar en dos o tres cosas y repetirlas.' && a.pasos.length === 4,
  'su número, su título, su idea y sus cuatro pasos');
check(/^Manda la energía\./.test(a.pasos[0].texto) && /^Después, la proteína\./.test(a.pasos[1].texto) && /^La báscula baila\./.test(a.pasos[2].texto) && /Quedarte a 100 kcal de tu objetivo es clavarlo\./.test(a.pasos[3].texto)
  && /deciden casi todo/.test(a.porque.texto) && a.pregunta.p === '¿Tengo que comer justo después de entrenar?' && /vas servido\.$/.test(a.pregunta.r), 'los textos aprobados');
check(a.fuentes.join() === 'morton2018,aragon2013,naharudin2020' && C.FUENTES.aragon2013[1] === '23360586' && C.FUENTES.naharudin2020[1] === '32174286', 'sus fuentes, con su PMID');

console.log('\n(2) Ficha 25, «Cardio y suplementos, en su sitio»');
const b = C.conceptoDe('cardio');
check(b?.numero === 25 && b.titulo === 'Cardio y suplementos, en su sitio' && b.pasos.length === 4 && /^El cardio es salud, y no te quita músculo\./.test(b.pasos[0].texto)
  && /^Cuánto y cuándo\./.test(b.pasos[1].texto) && /creatina \(de 3 a 5 g al día, sin cargas ni descansos\)/.test(b.pasos[2].texto) && /^Un seguro, no un atajo\./.test(b.pasos[3].texto), 'su número, su título y sus cuatro pasos, los aprobados');
check(/gestos explosivos/.test(b.porque.texto) && b.pregunta.p === '¿Y por qué no está el que yo tomo?' && /dormir, comer y entrenar\.$/.test(b.pregunta.r) && b.fuentes.join() === 'schumann2022' && C.FUENTES.schumann2022[1] === '34757594',
  'su porqué, su pregunta y su fuente');
check(C.SEMANAS_EQUIPO[12].join() === 'comer,cardio' && C.ORDEN.slice(-2).join() === 'comer,cardio', 'las dos últimas: en FBE Equipo, la semana 13; en FBE Esencial, al final');
const imgs = [a, b].flatMap((c) => [c.imagen, ...c.pasos.map((p) => p.imagen), c.porque.imagen, c.pregunta.imagen]);
const lista = JSON.parse(lee('web/src/datos/imagenes-conceptos.json'));
check(imgs.length === 14 && new Set(imgs).size === 14 && imgs.every((id) => lista[id]?.proporcion.join(':') === '16:9'), 'sus catorce imágenes, apaisadas');

console.log('\n(6) Tu cardio, en una línea');
check(C.lineaCardio({ trabajo: 'sentado', pasos: 4000 }) === 'Con un trabajo sentado y los pasos que das, el cardio te conviene: empieza por dos ratos de media hora a la semana.'
  && C.lineaCardio({ trabajo: 'fisico', pasos: 12000 }) === 'Con un trabajo físico como el tuyo, el cardio extra es opcional.', 'las dos frases aprobadas');
check(C.lineaCardio({ trabajo: 'sentado', pasos: 10000 }) === null && C.lineaCardio({ trabajo: 'de_pie', pasos: 3000 }) === null && C.lineaCardio({}) === null, 'sentado con 10.000 pasos o más, de pie o sin contestar: nada');
const ui = lee('web/src/ui/Conceptos.jsx');
check(/c\.id === 'cardio' && <TuCardio \/>/.test(ui) && /m\.perfil\(backend, atleta\.id\)/.test(ui), 'sale al final de la ficha 25, con su cuestionario de nutrición');
check(/\['comer', 13\], \['cardio', 13\]/.test(ui) && /Veintiséis fichas/.test(ui) && /const TOTAL_CONCEPTOS = 26;/.test(lee('web/src/ui/coach/CuestionarioCoach.jsx')), 'con su aviso «Nuevo en Aprende» y el total de fichas al día');

console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
