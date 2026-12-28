// Una sesión de fuerza para el reloj (web/src/logica/fuerza-reloj.js): las series, los kilos, el descanso y las superseries.
import { planFuerzaReloj, serieReloj, cuantosPasos, MAX_PASOS } from '../web/src/logica/fuerza-reloj.js';
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) ok++; else fallos++; console.log(c ? '  ✓' : '  ✗', t); };
const ig = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const ej = (orden, nombre, x = {}, e = {}) => ({ id: `p${orden}`, orden, series: 3, reps_min: 8, reps_max: 8, descanso_seg: 120, ...x, ejercicio: { nombre, tipo: ['multiarticular'], ...e } });

console.log('Series iguales');
{
  const p = planFuerzaReloj({ nombre: 'Día 1 empuje' }, [ej(1, 'Press banca', { series: 4, carga_sugerida_kg: 60, rpe_objetivo: 8 }), ej(2, 'Fondos', { reps_min: 8, reps_max: 12, descanso_seg: 90 })]);
  check(p.nombre === 'Día 1 empuje' && p.bloques.length === 2, 'un bloque por ejercicio');
  check(ig(p.bloques[0], { reps: 4, pasos: [{ tipo: 'serie', ejercicio: 'Press banca', reps: 8, kg: 60, nota: 'RPE 8' }, { tipo: 'descanso', seg: 120 }] }), 'cuatro vueltas de serie y descanso, con sus kilos y su RPE');
  check(ig(p.bloques[1].pasos[0], { tipo: 'serie', ejercicio: 'Fondos', reps: 12, nota: '8-12 reps' }) && p.bloques[1].sinUltimoDescanso === true, 'sin kilos pautados, sin kilos; el rango, en la nota; el último descanso sobra');
  check(!p.bloques[0].sinUltimoDescanso, 'entre un ejercicio y otro, se descansa');
}
console.log('Serie a serie y top con back-off');
{
  const p = planFuerzaReloj({}, [ej(1, 'Sentadilla barra alta', { series: 3, series_detalle: [{ reps: 5, kg: 100, rpe: 8 }, { reps: 8, kg: 90 }, { reps: 8, kg: 90 }], rir_objetivo: 2 })]);
  check(p.bloques.length === 2 && p.bloques[0].reps === 1 && p.bloques[1].reps === 2, 'las que son iguales, juntas');
  check(p.bloques[0].pasos[0].kg === 100 && p.bloques[0].pasos[0].nota === 'RPE 8' && p.bloques[1].pasos[0].nota === 'RIR 2', 'cada una con lo suyo');
  const b = planFuerzaReloj({}, [ej(1, 'Peso muerto convencional', { series: 4, reps_min: 3, reps_max: 3, carga_sugerida_kg: 150, backoff_pct: 10, rpe_objetivo: 8 })]);
  check(b.bloques[0].pasos[0].kg === 150 && b.bloques[1].reps === 3 && b.bloques[1].pasos[0].kg === 135 && !b.bloques[1].pasos[0].nota, 'la top y, después, tres al 10 % menos');
}
console.log('Superseries, por tiempo y sin descanso pautado');
{
  const p = planFuerzaReloj({}, [ej(2, 'Curl', { superserie: 'A', descanso_seg: 60 }), ej(1, 'Remo', { superserie: 'A', series: 2, descanso_seg: 90 })]);
  check(ig(p.bloques.map((b) => [b.reps, b.pasos.map((x) => x.ejercicio || x.seg)]), [[2, ['Remo', 'Curl', 90]], [1, ['Curl', 90]]]), 'por vueltas y en su orden; la que tiene una serie más, sola');
  check(ig(serieReloj(ej(1, 'Plancha lateral', { reps_min: 20, reps_max: 30 }, { por_tiempo: true }), 1), { tipo: 'serie', ejercicio: 'Plancha lateral', seg: 30, nota: '20-30 s' }), 'la plancha, en segundos');
  const d = (t, x = {}) => planFuerzaReloj({}, [ej(1, 'X', { descanso_seg: null, ...x }, { tipo: t }), ej(2, 'Y')]).bloques[0].pasos.at(-1).seg;
  check(d(['basico']) === 180 && d(['aislamiento']) === 90 && d([]) === 120, 'sin descanso del coach, el de la app según el ejercicio');
  check(planFuerzaReloj({}, [ej(1, 'X', { descanso_seg: 0 }), ej(2, 'Y')]).bloques[0].pasos.length === 1, '«Sin descanso», sin descanso');
  check(planFuerzaReloj({}, [ej(1, 'A', { superserie: 'B', descanso_seg: null }, { tipo: ['aislamiento'] }), ej(2, 'B', { superserie: 'B', descanso_seg: null }, { tipo: ['aislamiento'] })]).bloques[0].pasos.at(-1).seg === 45, 'entre vueltas de dos pequeños, 45 s');
}
console.log('Los límites');
{
  check(planFuerzaReloj({}, []) === null && planFuerzaReloj({}, null) === null, 'sin ejercicios, nada');
  const muchos = Array.from({ length: 12 }, (_, i) => ej(i + 1, `E${i}`, { series: 6, series_detalle: Array.from({ length: 6 }, (__, k) => ({ reps: 6 + k, kg: 50 + k })) }));
  const p = planFuerzaReloj({}, muchos);
  check(p.resumido && cuantosPasos(p) <= MAX_PASOS && p.bloques.length === 12 && p.bloques[0].reps === 6, 'si se pasa de cien pasos, cada ejercicio en un bloque');
  check(planFuerzaReloj({ nombre: '  Día\n2  pierna ' }, [ej(1, 'Hip\nthrust')]).bloques[0].pasos[0].ejercicio === 'Hip thrust', 'los nombres, en una línea');
}
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
