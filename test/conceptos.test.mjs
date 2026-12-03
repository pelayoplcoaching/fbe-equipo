// «Entrenar con cabeza» (3/12/2026): las 15 fichas (la 15.ª, «Cómo levantar el peso», del 3/12/2026) con sus textos aprobados, sus 55 imágenes, sus fuentes, el plan de las 8
// primeras semanas de FBE Equipo, las de FBE Esencial tras sus lecciones y «Tu etapa».
import { readFileSync } from 'node:fs';
import { TODAS, FICHAS, MARCO, FUENTES, ETAPAS, etapaDe, SEMANAS_EQUIPO, ORDEN, conceptosDeSemana, semanaDesde, conceptoDe, NUEVOS_DESDE } from '../web/src/logica/conceptos.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lista = JSON.parse(readFileSync(new URL('../web/src/datos/imagenes-conceptos.json', import.meta.url), 'utf8'));

console.log('Las fichas');
check(TODAS.length === 15 && FICHAS.length === 14 && TODAS[0] === MARCO && FICHAS.every((f, i) => f.numero === i + 1), 'el marco y las 14 fichas, numeradas');
check(new Set(TODAS.map((c) => c.id)).size === 15 && TODAS.every((c) => /^[a-z0-9-]{1,40}$/.test(c.id)), 'cada una con su clave (la que acepta conceptos_leidos)');
check(TODAS.every((c) => c.titulo && c.idea && c.porque?.texto && c.pregunta?.p && c.pregunta?.r && c.fuentes?.length), 'todas con idea, por qué funciona, pregunta y fuentes');
check(FICHAS.every((c) => c.pasos.length >= 2 && c.pasos.length <= ({ seguro: 5, tecnica: 4 }[c.id] || 3) && c.pasos.every((p) => p.texto)), 'las 14, con 2 o 3 pasos («Seguro y sin miedo», 5, y «Cómo levantar el peso», 4, desde el 3/12/2026)');
check(TODAS.flatMap((c) => [...c.fuentes, ...(c.etapaFuentes || [])]).every((k) => FUENTES[k] && /^\d{7,8}$/.test(FUENTES[k][1])), 'cada fuente, con su PMID');
check(Object.keys(FUENTES).length === 33 && Object.keys(FUENTES).every((k) => TODAS.some((c) => c.fuentes.includes(k) || (c.etapaFuentes || []).includes(k))), 'las 33 fuentes (27 y las 6 de «Cómo levantar el peso»), todas usadas');
check(/sin pasarse/.test(MARCO.porque.texto) && /más del triple/.test(conceptoDe('compararte').porque.texto) && /1,6 g por kilo/.test(conceptoDe('recuperar').pasos[1].texto)
  && /320\/250 mmHg/.test(conceptoDe('tecnica').pregunta.r) && /ocho segundos/.test(conceptoDe('tecnica').porque.texto), 'los textos, los aprobados (con sus cifras)');

console.log('\nLas imágenes');
const usadas = TODAS.flatMap((c) => [c.imagen, ...(c.pasos || []).flatMap((p) => [p.imagen, ...(p.pareja || []).map(([id]) => id)]), c.porque.imagen, c.pregunta.imagen]).filter(Boolean)
  .concat(ETAPAS.map((e) => e.imagen));
check(usadas.length === 55 && new Set(usadas).size === 55, '55 imágenes (46, las dos de la bajada y el recorrido y las 7 de «Cómo levantar el peso»), cada una una vez');
check(usadas.every((id) => lista[id]) && Object.keys(lista).every((id) => usadas.includes(id)), 'todas en su lista (y ninguna de más)');
check(TODAS.every((c) => lista[c.imagen]?.proporcion.join(':') === '16:9') && ETAPAS.every((e) => lista[e.imagen]?.proporcion.join(':') === '1:1'), 'las portadas, apaisadas; las etapas, cuadradas');

console.log('\nLas semanas');
check(SEMANAS_EQUIPO.length === 8 && SEMANAS_EQUIPO.flat().length === 15 && new Set(SEMANAS_EQUIPO.flat()).size === 15 && SEMANAS_EQUIPO.every((s) => s.length <= 2) && TODAS.every((c) => SEMANAS_EQUIPO.flat().includes(c.id)),
  'FBE Equipo: las 15 en 8 semanas, cada una una vez y como mucho dos por semana');
check(ORDEN.length === 15 && new Set(ORDEN).size === 15 && TODAS.every((c) => ORDEN.includes(c.id)) && ORDEN.indexOf('tecnica') === ORDEN.indexOf('seguro') + 1, 'FBE Esencial: las 15, con «Cómo levantar el peso» justo tras «Seguro y sin miedo»');
check(conceptosDeSemana(2).map((c) => c.id).join() === 'calentar,tecnica' && conceptosDeSemana(5).map((c) => c.id).join() === 'recuperar,disfrutar', 'semana 2, «Calentar» y «Cómo levantar el peso»; «Un plan que te guste», en la 5');
check(conceptosDeSemana(1).map((c) => c.id).join() === 'marco,seguro' && conceptosDeSemana(8).map((c) => c.id).join() === 'descarga' && !conceptosDeSemana(9).length && !conceptosDeSemana(0).length && !conceptosDeSemana(null).length,
  'semana 1, el marco y «Seguro y sin miedo»; semana 8, «Cuándo bajar el ritmo»; después, nada');
check(!conceptosDeSemana(8, { esencial: true, conLecciones: true }).length && conceptosDeSemana(9, { esencial: true, conLecciones: true })[0].id === 'marco'
  && conceptosDeSemana(23, { esencial: true, conLecciones: true })[0].id === 'descarga' && !conceptosDeSemana(24, { esencial: true, conLecciones: true }).length,
'FBE Esencial: una por semana desde la 9 (tras sus 8 lecciones) hasta la 23');
check(conceptosDeSemana(1, { esencial: true })[0].id === 'marco' && conceptosDeSemana(15, { esencial: true })[0].id === 'descarga', 'sin «Primeras 4 semanas» (sin lecciones), desde la 1');
check(semanaDesde([{ fecha_inicio: '2026-12-07' }, { fecha_inicio: '2026-12-21' }], '2026-12-07') === 1 && semanaDesde([{ fecha_inicio: '2026-12-07' }], '2026-12-20') === 2
  && semanaDesde([{ fecha_inicio: '2026-12-07' }], '2026-12-06') === null && semanaDesde([{ fecha_inicio: '2026-01-01', es_plantilla: true }], '2026-12-06') === null && semanaDesde([], '2026-12-06') === null,
'la semana, desde su primer bloque (sin plantillas)');
check(NUEVOS_DESDE === '2026-11-30', 'nuevos, quienes empiezan desde el lunes 30 de noviembre (los de antes ven el aviso de Aprende)');

console.log('\nTu etapa');
check(etapaDe('ninguna').titulo === 'Empezando' && etapaDe('menos_1').titulo === 'Primer año' && etapaDe('1_3').titulo === 'De 2 a 5 años' && etapaDe('3_5').titulo === 'De 2 a 5 años'
  && etapaDe('mas_5').titulo === 'Más de 5 años' && etapaDe(null) === null, 'por su experiencia del cuestionario');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
