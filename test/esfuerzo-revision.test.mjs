// (4/12/2026, capítulo de esfuerzo, entrega de FBE Equipo, punto 19) El esfuerzo de la semana de un atleta, para su coach.
import { readFileSync } from 'node:fs';
import { repartoEsfuerzo, textoRepartoEsfuerzo, semanasDeHistorial, esfuerzoSemana, CERCA_DESDE } from '../web/src/logica/esfuerzo-revision.js';
import { deLaSemana } from '../web/src/datos/api-esfuerzo.js';
import { seriesEnFilas } from '../web/src/logica/motor/adaptador.js';
import { rpeCalibrado } from '../web/src/logica/calibracion.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const L = '2026-11-30';   // lunes
const s = (fecha, ejercicio_id, kg, reps, rpe, extra = {}) => ({ fecha, ejercicio_id, ejercicio: ejercicio_id === 'curl' ? 'Curl con mancuernas' : 'Prensa de piernas', kg, reps, rpe, ...extra });

console.log('Cómo se reparten sus series');
{
  const series = [s('2026-11-30', 'prensa', 100, 10, 6), s('2026-11-30', 'prensa', 100, 10, 7), s('2026-12-02', 'curl', 12, 12, 9.5), s('2026-12-06', 'curl', 12, 10, 10),
    s('2026-12-02', 'curl', 12, 12, null), s('2026-12-03', 'curl', 12, 0, 8), s('2026-11-29', 'curl', 12, 12, 10), s('2026-12-07', 'curl', 12, 12, 10), { fecha: '2026-12-01', ejercicio_id: 'curl', reps: 12, rir: 2 }];
  const r = repartoEsfuerzo(series, L);
  check(r.lejos === 1 && r.cerca === 3 && r.limite === 1 && r.total === 5 && CERCA_DESDE === 7, 'lejos (menos de 7), cerca (de 7 a 9,5) y al límite (10); solo las de esa semana, hechas y con el esfuerzo apuntado (el RIR cuenta)');
  check(textoRepartoEsfuerzo(r) === '1 serie lejos del límite, 3 cerca y 1 al límite.' && textoRepartoEsfuerzo({ lejos: 4, cerca: 0, limite: 0, total: 4 }) === '4 series lejos del límite, 0 cerca y 0 al límite.', 'y su frase');
  check(repartoEsfuerzo([s('2026-12-02', 'curl', 12, 12, null)], L) === null && repartoEsfuerzo([], L) === null && textoRepartoEsfuerzo(null) === '', 'sin series con el esfuerzo apuntado, nada');
}

console.log('Las señales de que se queda corto');
{
  const calcadas = (lunes) => [0, 0, 0].map(() => s(lunes, 'curl', 12, 12, 8));
  const series = [...calcadas('2026-11-30'), ...calcadas('2026-11-23')];
  const w = semanasDeHistorial(series, L);
  check(w.length === 3 && w[0].ejercicios.curl.series.length === 3 && w[1].ejercicios.curl.series.length === 3 && Object.keys(w[2].ejercicios).length === 0 && w[0].ejercicios.curl.nombre === 'Curl con mancuernas', 'su historial, por semanas: de la que se revisa hacia atrás');
  const e = esfuerzoSemana(series, L, { atleta: 'Ana López' });
  check(e.senales.length === 1 && e.senales[0] === 'Ana puede estar quedándose corto en curl con mancuernas: series calcadas dos semanas seguidas.' && e.reparto.cerca === 3, 'series calcadas dos semanas seguidas: la frase aprobada, con su nombre de pila');
  const salto = esfuerzoSemana([s('2026-11-30', 'prensa', 100, 13, 8), s('2026-11-23', 'prensa', 100, 10, 8)], L, { atleta: 'Rubén' });
  check(salto.senales[0] === 'Rubén puede estar quedándose corto en prensa de piernas: 3 repeticiones más que la semana pasada con el mismo peso.', 'un salto de repeticiones con el mismo peso y el mismo esfuerzo');
  check(esfuerzoSemana([s('2026-11-30', 'prensa', 100, 10, 8), s('2026-11-23', 'prensa', 100, 10, 8)], L, { atleta: 'Ana' }).senales.length === 0, 'una semana normal, sin señales');
  check(esfuerzoSemana([], L, { atleta: 'Ana' }) === null && esfuerzoSemana([s('2026-11-02', 'curl', 12, 12, 8)], L) === null, 'sin nada esa semana, no se enseña');
  check(/^El atleta puede estar/.test(esfuerzoSemana(series, L).senales[0]), 'sin nombre, «El atleta»');
}

console.log('Lo que recibe la revisión');
{
  const hoy = new Date().toISOString().slice(0, 10);
  const sin122 = { select: async () => { const e = new Error('relation "series_referencia" does not exist'); e.code = '42P01'; throw e; } };
  const con122 = { select: async (tabla) => (tabla === 'series_referencia' ? [{ id: 1, atleta_id: 'a', fecha: hoy, dicho: 2, real: 5, origen: 'app' }] : []) };
  const series = [s('2026-11-30', 'prensa', 100, 10, 8)];
  const a = await deLaSemana(sin122, 'a', series, L, 'Ana López');
  check(a.reparto.cerca === 1 && a.texto === '0 series lejos del límite, 1 cerca y 0 al límite.' && a.calibracion === null, 'sin la 122 (o sin series de referencia), el reparto y las señales, sin calibración');
  const b = await deLaSemana(con122, 'a', series, L, 'Ana López');
  check(b.calibracion?.clave === 'corto2' && b.calibracion.texto === 'Se queda corto unas 2', 'con una serie de referencia que vale, su calibración con el texto de siempre');
  check(await deLaSemana(sin122, 'a', [], L, 'Ana') === null, 'sin nada esa semana, nada');
  {
    const refSemana = { select: async (tabla) => (tabla === 'series_referencia' ? [{ id: 9, atleta_id: 'a', ejercicio_id: 'prensa', fecha: '2026-12-02', dicho: 2, real: 5, origen: 'app' }] : []) };
    const c = await deLaSemana(refSemana, 'a', series, L, 'Ana López');
    check(c.referencias.length === 1 && c.referencias[0].texto === 'Serie de referencia en prensa de piernas: apuntaba que le sobraban 2 y le sobraban 5. El motor subiría un salto.', 'las series de referencia de esa semana, con lo que haría el motor');
    const solo = await deLaSemana(refSemana, 'a', [], L, 'Ana');
    check(solo && solo.reparto === null && solo.senales.length === 0 && solo.referencias.length === 1, 'una serie de referencia esa semana se enseña aunque no haya nada más');
  }
  // (punto 8 de la tanda del fin de semana) lo del coach está en api-coach.js
  const api = readFileSync(new URL('../web/src/datos/api.js', import.meta.url), 'utf8') + readFileSync(new URL('../web/src/datos/api-coach.js', import.meta.url), 'utf8');
  const rev = readFileSync(new URL('../web/src/ui/coach/RevisionDetalle.jsx', import.meta.url), 'utf8');
  const bloque = readFileSync(new URL('../web/src/ui/coach/EsfuerzoSemana.jsx', import.meta.url), 'utf8');
  const ficha = readFileSync(new URL('../web/src/ui/coach/Ficha.jsx', import.meta.url), 'utf8');
  check(api.includes("const esfuerzoP = import('./api-esfuerzo.js').then((m) => m.preparar(b, atletaId));") && api.includes('esfuerzo: await esfuerzoP.then((f) => f(series, lunes, atleta?.nombre)).catch(() => null),') && rev.includes('<BloqueEsfuerzo e={x.esfuerzo} />') && bloque.includes('data-rev-esfuerzo') && bloque.includes('data-rev-senal') && bloque.includes('data-rev-calibracion') && bloque.includes('data-rev-referencia')
    && ficha.includes('<EsfuerzoSemanaFicha atleta={atleta} />'),
    'la revisión lo pide aparte (fuera del arranque, y a la vez que lo demás) y lo enseña, igual que su ficha: el reparto, la calibración, las señales y las series de referencia');
}

console.log('En «Programar según FBE»');
{
  const pautada = { series: 2, reps_min: 10, reps_max: 12, rpe_objetivo: 8 };
  const hechas = [{ numero: 1, kg: 40, reps: 12, rpe: 8 }, { numero: 2, kg: 40, reps: 12, rpe: 10 }];
  const cal = { clave: 'corto2', puntos: 2 };
  const con = seriesEnFilas({ pautada, hechas, calibrar: (r) => rpeCalibrado(r, cal) });
  check(con[0].hizo === '40 kg × 12 reps @8 (calibrado, 6)' && con[1].hizo === '40 kg × 12 reps @10', 'junto al RPE que apuntó, el corregido con su calibración: «@8 (calibrado, 6)»; un 10 es un 10');
  check(seriesEnFilas({ pautada, hechas })[0].hizo === '40 kg × 12 reps @8' && seriesEnFilas({ pautada, hechas, calibrar: (r) => rpeCalibrado(r, { clave: 'bien', puntos: 0 }) })[0].hizo === '40 kg × 12 reps @8', 'sin calibración (o si calcula bien), como siempre');
  const pf = readFileSync(new URL('../web/src/ui/coach/ProgramarFBE.jsx', import.meta.url), 'utf8');
  check(pf.includes('calibrar: calibracion.datos?.puntos > 0 ? (r) => rpeCalibrado(r, calibracion.datos) : null'), 'la pantalla se lo pasa a la tabla de series');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
