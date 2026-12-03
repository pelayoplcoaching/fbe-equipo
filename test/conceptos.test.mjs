// «Entrenar con cabeza» (3/12/2026): las 14 fichas con sus textos aprobados, sus 48 imágenes, sus fuentes, el plan de las 8
// primeras semanas de FBE Equipo, las de FBE Esencial tras sus lecciones y «Tu etapa».
import { readFileSync } from 'node:fs';
import { TODAS, FICHAS, MARCO, FUENTES, ETAPAS, etapaDe, SEMANAS_EQUIPO, ORDEN, conceptosDeSemana, semanaDesde, conceptoDe, NUEVOS_DESDE } from '../web/src/logica/conceptos.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lista = JSON.parse(readFileSync(new URL('../web/src/datos/imagenes-conceptos.json', import.meta.url), 'utf8'));

console.log('Las fichas');
check(TODAS.length === 14 && FICHAS.length === 13 && TODAS[0] === MARCO && FICHAS.every((f, i) => f.numero === i + 1), 'el marco y las 13 fichas, numeradas');
check(new Set(TODAS.map((c) => c.id)).size === 14 && TODAS.every((c) => /^[a-z0-9-]{1,40}$/.test(c.id)), 'cada una con su clave (la que acepta conceptos_leidos)');
check(TODAS.every((c) => c.titulo && c.idea && c.porque?.texto && c.pregunta?.p && c.pregunta?.r && c.fuentes?.length), 'todas con idea, por qué funciona, pregunta y fuentes');
check(FICHAS.every((c) => c.pasos.length >= 2 && c.pasos.length <= (c.id === 'seguro' ? 5 : 3) && c.pasos.every((p) => p.texto)), 'las 13, con 2 o 3 pasos («Seguro y sin miedo», 5 desde el 3/12/2026)');
check(TODAS.flatMap((c) => [...c.fuentes, ...(c.etapaFuentes || [])]).every((k) => FUENTES[k] && /^\d{7,8}$/.test(FUENTES[k][1])), 'cada fuente, con su PMID');
check(Object.keys(FUENTES).length === 27 && Object.keys(FUENTES).every((k) => TODAS.some((c) => c.fuentes.includes(k) || (c.etapaFuentes || []).includes(k))), 'las 27 fuentes del documento, todas usadas');
check(/sin pasarse/.test(MARCO.porque.texto) && /más del triple/.test(conceptoDe('compararte').porque.texto) && /1,6 g por kilo/.test(conceptoDe('recuperar').pasos[1].texto), 'los textos, los aprobados (con sus cifras)');

console.log('\nLas imágenes');
const usadas = TODAS.flatMap((c) => [c.imagen, ...(c.pasos || []).flatMap((p) => [p.imagen, ...(p.pareja || []).map(([id]) => id)]), c.porque.imagen, c.pregunta.imagen]).filter(Boolean)
  .concat(ETAPAS.map((e) => e.imagen));
check(usadas.length === 48 && new Set(usadas).size === 48, '48 imágenes (46 y, desde el 3/12/2026, las dos de la bajada y el recorrido), cada una una vez');
check(usadas.every((id) => lista[id]) && Object.keys(lista).every((id) => usadas.includes(id)), 'todas en su lista (y ninguna de más)');
check(TODAS.every((c) => lista[c.imagen]?.proporcion.join(':') === '16:9') && ETAPAS.every((e) => lista[e.imagen]?.proporcion.join(':') === '1:1'), 'las portadas, apaisadas; las etapas, cuadradas');

console.log('\nLas semanas');
check(SEMANAS_EQUIPO.length === 8 && ORDEN.length === 14 && new Set(ORDEN).size === 14 && TODAS.every((c) => ORDEN.includes(c.id)), 'FBE Equipo: las 14 en 8 semanas, cada una una vez');
check(conceptosDeSemana(1).map((c) => c.id).join() === 'marco,seguro' && conceptosDeSemana(8).map((c) => c.id).join() === 'descarga' && !conceptosDeSemana(9).length && !conceptosDeSemana(0).length && !conceptosDeSemana(null).length,
  'semana 1, el marco y «Seguro y sin miedo»; semana 8, «Cuándo bajar el ritmo»; después, nada');
check(!conceptosDeSemana(8, { esencial: true, conLecciones: true }).length && conceptosDeSemana(9, { esencial: true, conLecciones: true })[0].id === 'marco'
  && conceptosDeSemana(22, { esencial: true, conLecciones: true })[0].id === 'descarga' && !conceptosDeSemana(23, { esencial: true, conLecciones: true }).length,
'FBE Esencial: una por semana desde la 9 (tras sus 8 lecciones) hasta la 22');
check(conceptosDeSemana(1, { esencial: true })[0].id === 'marco' && conceptosDeSemana(14, { esencial: true })[0].id === 'descarga', 'sin «Primeras 4 semanas» (sin lecciones), desde la 1');
check(semanaDesde([{ fecha_inicio: '2026-12-07' }, { fecha_inicio: '2026-12-21' }], '2026-12-07') === 1 && semanaDesde([{ fecha_inicio: '2026-12-07' }], '2026-12-20') === 2
  && semanaDesde([{ fecha_inicio: '2026-12-07' }], '2026-12-06') === null && semanaDesde([{ fecha_inicio: '2026-01-01', es_plantilla: true }], '2026-12-06') === null && semanaDesde([], '2026-12-06') === null,
'la semana, desde su primer bloque (sin plantillas)');
check(NUEVOS_DESDE === '2026-11-30', 'nuevos, quienes empiezan desde el lunes 30 de noviembre (los de antes ven el aviso de Aprende)');

console.log('\nTu etapa');
check(etapaDe('ninguna').titulo === 'Empezando' && etapaDe('menos_1').titulo === 'Primer año' && etapaDe('1_3').titulo === 'De 2 a 5 años' && etapaDe('3_5').titulo === 'De 2 a 5 años'
  && etapaDe('mas_5').titulo === 'Más de 5 años' && etapaDe(null) === null, 'por su experiencia del cuestionario');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
