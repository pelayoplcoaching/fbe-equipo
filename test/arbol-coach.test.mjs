// (4/12/2026, capítulo de sobrecarga progresiva, FBE Equipo, punto 18) «El árbol, a un toque»: las herramientas de un
// ejercicio atascado en «Programar según FBE».
import { readFileSync } from 'node:fs';
import { herramientasArbol, HERRAMIENTAS, NOTA_LENTO, COMO_CAMBIARLO, PARADA, paradaDe } from '../web/src/logica/arbol-coach.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const prensa = { nombre: 'Prensa de piernas', tipo: ['multiarticular'] }, curl = { nombre: 'Curl con mancuernas', tipo: ['aislamiento'] }, plancha = { nombre: 'Plancha', tipo: ['aislamiento'], por_tiempo: true };
const base = { series: 3, reps_min: 8, reps_max: 12, rpe_objetivo: 8, rir_objetivo: null, carga_sugerida_kg: 100, backoff_pct: null, series_detalle: null };
const orden = (hs) => hs.map((h) => h.clave).join(',');

console.log('Las herramientas');
check(Object.values(HERRAMIENTAS).join('|') === 'Una serie menos|Serie de referencia|Ensanchar el rango|Bajar más despacio|Una serie más|Bajar un 10 %|Cambiarlo', 'con los nombres aprobados');
{
  const hs = herramientasArbol({ propuesta: base, ejercicio: prensa, salto: 5 });
  check(orden(hs) === 'lento,serie,bajar,ensanchar,menos,cambiar' && hs[0].recomendada && hs.slice(1).every((h) => !h.recomendada) && hs.every((h) => h.id === `arbol-${h.clave}` && h.etiqueta === HERRAMIENTAS[h.clave]), 'con un salto normal: primero, bajar más despacio (la recomendada)');
  const [lento, serie, bajar, ensanchar, menos, cambiar] = hs;
  check(menos.propuesta.series === 2 && menos.propuesta.carga_sugerida_kg === 100 && menos.extra === null, 'una serie menos: de tres a dos (capítulo de volumen)');
  check(lento.propuesta.carga_sugerida_kg === 100 && lento.propuesta.series === 3 && lento.extra.notas_coach === NOTA_LENTO, 'bajar más despacio: mismo peso y series, con su frase en la nota');
  check(serie.propuesta.series === 4 && serie.propuesta.carga_sugerida_kg === 100 && serie.extra === null, 'una serie más: de tres a cuatro');
  check(bajar.propuesta.carga_sugerida_kg === 90 && bajar.propuesta.series === 3, 'bajar un 10 %: de 100 a 90 kg');
  check(ensanchar.propuesta.reps_max === 14 && ensanchar.propuesta.reps_min === 8, 'ensanchar el rango: dos repeticiones más de techo');
  check(cambiar.propuesta === null && cambiar.extra === null && COMO_CAMBIARLO.length > 30, 'cambiarlo: lo hace el coach en el editor (no es una propuesta)');
}
{
  const hs = herramientasArbol({ propuesta: { ...base, carga_sugerida_kg: 8, reps_min: 10, reps_max: 12 }, ejercicio: curl, salto: 1 });
  check(orden(hs) === 'ensanchar,lento,serie,bajar,menos,cambiar' && hs[0].recomendada && hs[0].propuesta.reps_max === 14, 'con un salto de más de un 10 % (mancuernas pequeñas): primero, ensanchar el rango');
  check(herramientasArbol({ propuesta: { ...base, carga_sugerida_kg: 8, reps_max: 19 }, ejercicio: curl, salto: 1 })[0].propuesta.reps_max === 20 && !orden(herramientasArbol({ propuesta: { ...base, reps_max: 15 }, ejercicio: prensa, salto: 5 })).includes('ensanchar'),
    'el techo: 20 en los pequeños y 15 en el resto (en el tope, no se ofrece)');
}
check(orden(herramientasArbol({ propuesta: { ...base, series: 4 }, ejercicio: prensa, salto: 5 })) === 'lento,bajar,ensanchar,menos,cambiar', 'con cuatro series, «una serie más» no sale');
check(orden(herramientasArbol({ propuesta: base, ejercicio: prensa, salto: 5, nota: `Pies altos. ${NOTA_LENTO}` })) === 'serie,bajar,ensanchar,menos,cambiar'
  && herramientasArbol({ propuesta: base, ejercicio: prensa, salto: 5, nota: 'Pies altos.' })[0].extra.notas_coach === `Pies altos. ${NOTA_LENTO}`, 'si ya baja despacio, se pasa a la siguiente; la frase se añade a la nota que tuviera');
check(orden(herramientasArbol({ propuesta: { ...base, carga_sugerida_kg: null }, ejercicio: prensa, salto: 5 })) === 'lento,serie,ensanchar,menos,cambiar', 'sin kilos pautados, no hay 10 % que bajar');
check(orden(herramientasArbol({ propuesta: { ...base, carga_sugerida_kg: null, reps_max: null, reps_min: null }, ejercicio: plancha })) === 'serie,cambiar', 'en lo que va por tiempo, ni bajar despacio ni rango');
{
  const d = { ...base, series: 2, carga_sugerida_kg: null, series_detalle: [{ reps: 8, kg: 100, rpe: 8 }, { reps: 10, kg: 90, rpe: 9 }] };
  const hs = herramientasArbol({ propuesta: d, ejercicio: prensa, salto: 5 });
  check(orden(hs) === 'lento,serie,bajar,cambiar' && hs[1].propuesta.series_detalle.length === 3 && hs[1].propuesta.series_detalle[2].kg === 90 && hs[2].propuesta.series_detalle.map((x) => x.kg).join() === '90,80' && d.series_detalle[0].kg === 100,
    'serie a serie: la serie nueva copia la última, el 10 % baja cada serie y no se toca la original');
}
check(herramientasArbol({}).length === 0 && herramientasArbol({ propuesta: null }).length === 0, 'sin propuesta, nada');

console.log('Antes de la escalera (capítulo de volumen)');
{
  const mal = herramientasArbol({ propuesta: base, ejercicio: prensa, salto: 5, mal: true });
  check(orden(mal) === 'menos,lento,bajar,ensanchar,serie,cambiar' && mal[0].recomendada && mal[0].propuesta.series === 2, 'si no se recupera: primero, una serie menos; y «una serie más», al final');
  check(orden(herramientasArbol({ propuesta: { ...base, series: 2 }, ejercicio: prensa, salto: 5, mal: true })) === 'lento,bajar,ensanchar,serie,cambiar', 'nunca por debajo de dos series');
  const dudas = herramientasArbol({ propuesta: base, ejercicio: prensa, salto: 5, dudas: true, puedeReferencia: true, nota: 'Pies altos.' });
  check(orden(dudas) === 'referencia,lento,serie,bajar,ensanchar,menos,cambiar' && dudas[0].recomendada && dudas[0].extra.notas_coach === 'Pies altos. Serie de referencia en la última serie.' && dudas[0].propuesta.series === 3, 'si puede estar quedándose corto: primero, la serie de referencia (una frase en su nota)');
  check(orden(herramientasArbol({ propuesta: base, ejercicio: prensa, salto: 5, dudas: true })) === 'lento,serie,bajar,ensanchar,menos,cambiar' && orden(herramientasArbol({ propuesta: base, ejercicio: prensa, salto: 5, puedeReferencia: true })) === 'lento,serie,bajar,ensanchar,menos,referencia,cambiar',
    'sin poder pedirla, no sale; sin dudas, está pero no es la recomendada');
  check(!orden(herramientasArbol({ propuesta: base, ejercicio: prensa, salto: 5, puedeReferencia: true, nota: 'Serie de referencia en la última serie.' })).includes('referencia'), 'si ya la tiene pedida, no se repite');
  check(orden(herramientasArbol({ propuesta: base, ejercicio: prensa, salto: 5, lejos: true })) === 'lento,bajar,ensanchar,serie,menos,cambiar', 'si la mayoría de sus series se quedan lejos, «una serie más» pasa al final');
  const d = { ...base, series: 3, carga_sugerida_kg: null, series_detalle: [{ reps: 8, kg: 100 }, { reps: 8, kg: 100 }, { reps: 10, kg: 90 }] };
  check(herramientasArbol({ propuesta: d, ejercicio: prensa, salto: 5, mal: true })[0].propuesta.series_detalle.length === 2 && d.series_detalle.length === 3, 'serie a serie: quita la última sin tocar la original');
  check(paradaDe({ mal: true, dudas: true }) === 'mal' && paradaDe({ dudas: true, lejos: true }) === 'dudas' && paradaDe({ lejos: true }) === 'lejos' && paradaDe({}) === 'atasco' && PARADA.atasco === 'Lleva tres semanas sin mejorar. Para salir del atasco:' && Object.keys(PARADA).length === 4, 'y encima dice en qué pregunta se ha parado');
}

const pf = readFileSync(new URL('../web/src/ui/coach/ProgramarFBE.jsx', import.meta.url), 'utf8');
check(pf.includes("f.tendencia === 'estancado'") && pf.includes('herramientasArbol(') && pf.includes('data-arbol') && pf.includes('COMO_CAMBIARLO') && pf.includes('PARADA[paradaDe(antes)]'), '«Programar según FBE» las enseña en los ejercicios atascados, con la pregunta en la que se ha parado');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
