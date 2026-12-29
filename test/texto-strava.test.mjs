// «Copiar para Strava» (29/12/2026): el texto de la sesión, serie a serie, para pegarlo en la app de Strava. La forma es la que
// Pelayo probó en su iPhone el 29/12: una línea por serie, con sus repeticiones y sus kilos (con coma). Uso: node test/texto-strava.test.mjs
import { seriesPorEjercicio, textoStrava } from '../web/src/logica/texto-strava.js';
import { anotarCompartido } from '../web/src/logica/compartir.js';
import { fijarUnidadPeso } from '../web/src/logica/unidades.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const serie = (numero, kg, reps, mas = {}) => ({ numero, kg, reps, ...mas });
const E = {
  s: { id: 's', nombre: 'Sentadilla barra alta' }, p: { id: 'p', nombre: 'Prensa' }, l: { id: 'l', nombre: 'Plancha lateral', por_tiempo: true },
  d: { id: 'd', nombre: 'Dominadas' },
};
const pauta = (id, e) => ({ id, ejercicio_id: e.id, ejercicio: e });

console.log('De la sesión a sus series');
{
  const xs = seriesPorEjercicio([pauta('a', E.s), pauta('b', E.l)], { a: { 2: serie(2, 90, 6), 1: serie(1, 80, 8), 3: serie(3, 97.5, 5) }, b: { 1: serie(1, null, 45) } }, E);
  check(JSON.stringify(xs) === JSON.stringify([{ nombre: 'Sentadilla barra alta', series: [{ kg: 80, reps: 8 }, { kg: 90, reps: 6 }, { kg: 97.5, reps: 5 }] }, { nombre: 'Plancha lateral', seg: true, series: [{ reps: 45 }] }]),
    'cada ejercicio con sus series, en el orden de la sesión y por número');
  const cambio = seriesPorEjercicio([pauta('a', E.s)], { a: { 1: serie(1, 80, 8), 2: serie(2, 150, 10, { sustituto_id: 'p' }) } }, E);
  check(cambio.length === 2 && cambio[1].nombre === 'Prensa' && cambio[1].series[0].kg === 150, 'si cambió de ejercicio a mitad, cada serie en el que hizo');
  const plancha = seriesPorEjercicio([pauta('a', E.d)], { a: { 1: serie(1, null, 40, { sustituto_id: 'l' }) } }, E);
  check(plancha[0].seg === true, 'el tiempo o las repeticiones, según el que hizo');
  const dos = seriesPorEjercicio([pauta('a', E.s), pauta('b', E.p), pauta('c', E.s)], { a: { 1: serie(1, 100, 3) }, b: { 1: serie(1, 150, 10) }, c: { 1: serie(1, 80, 8) } }, E);
  check(dos.length === 2 && dos[0].series.map((x) => x.kg).join() === '100,80', 'el mismo ejercicio dos veces en la sesión, junto');
  const nada = seriesPorEjercicio([pauta('a', E.s), pauta('b', E.p)], { a: { 1: serie(1, 80, 0), 2: serie(2, null, null) } }, E);
  check(nada.length === 0 && seriesPorEjercicio().length === 0, 'sin repeticiones ni kilos, o a cero, no es una serie: no va');
  const privado = JSON.stringify(seriesPorEjercicio([pauta('a', E.s)], { a: { 1: serie(1, 80, 8, { rpe: 9, nota: 'me duele la rodilla', molestia: 3 }) } }, E));
  check(!/rpe|nota|duele|molestia/.test(privado), 'ni el esfuerzo, ni las notas, ni las molestias');
}

console.log('\nEl texto');
{
  const t = textoStrava([{ nombre: 'Sentadilla barra alta', series: [{ kg: 80, reps: 8 }, { kg: 90, reps: 6 }, { kg: 97.5, reps: 5 }] }, { nombre: 'Peso muerto rumano con mancuernas', series: [{ kg: 22.5, reps: 1 }] }]);
  check(t === 'Sentadilla barra alta\nSerie 1: 8 repeticiones con 80 kg\nSerie 2: 6 repeticiones con 90 kg\nSerie 3: 5 repeticiones con 97,5 kg\n\nPeso muerto rumano con mancuernas\nSerie 1: 1 repetici\u00f3n con 22,5 kg', 'una línea por serie, como en la prueba del iPhone');
  check(textoStrava([{ nombre: 'Dominadas', series: [{ reps: 8 }, { kg: 10, reps: 5 }] }]) === 'Dominadas\nSerie 1: 8 repeticiones\nSerie 2: 5 repeticiones con 10 kg', 'sin kilos, solo las repeticiones');
  check(textoStrava([{ nombre: 'Plancha lateral', seg: true, series: [{ reps: 45 }, { kg: 5, reps: 1 }] }]) === 'Plancha lateral\nSerie 1: 45 segundos\nSerie 2: 1 segundo con 5 kg', 'lo que va por tiempo, en segundos');
  check(textoStrava([{ nombre: 'Prensa', series: [{ kg: 120 }] }]) === 'Prensa\nSerie 1: 120 kg', 'con los kilos y sin las repeticiones, lo que hay');
  check(textoStrava([]) === '' && textoStrava(undefined) === '' && textoStrava([{ nombre: 'X', series: [] }]) === '', 'sin series, nada');
  fijarUnidadPeso('lb');
  check(textoStrava([{ nombre: 'Press banca', series: [{ kg: 61.23, reps: 5 }] }]).endsWith('5 repeticiones con 135 lb'), 'quien entrena en libras, en libras');
  fijarUnidadPeso('kg');
}

console.log('\nLo que se guarda');
{
  const [x] = anotarCompartido([], { datos: { nombre: 'Pierna A', fecha: '2026-12-29', series: 3, porSerie: [{ nombre: 'Sentadilla', series: [{ kg: 80, reps: 8 }] }] } });
  check(x.datos.nombre === 'Pierna A' && !('porSerie' in x.datos), '«Lo que has compartido» no guarda la lista de series en el móvil');
}

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
