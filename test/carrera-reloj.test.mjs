// (1.0.4, 15/12/2026) Las salidas de carrera, al Apple Watch: de la pauta y las zonas del corredor, el plan del reloj
// (logica/carrera-reloj.js) que la app de iPhone convierte en un entreno propio (FbeSaludPlugin.carreraReloj).
import { readFileSync } from 'node:fs';
import { planReloj, resumenPlanReloj } from '../web/src/logica/carrera-reloj.js';
import { BIBLIOTECA_FBE } from '../web/src/logica/carrera-biblioteca.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const pauta = (id) => BIBLIOTECA_FBE.find((x) => x.id === id).pauta;

console.log('\nDe la pauta al plan del reloj');
{
  const conFC = { zonas: [150, 160, 170, 180] };
  const p = planReloj(pauta('fbe-umbral-3x8'), conFC, 'Umbral 3 × 8 min');
  const series = p.bloques.find((b) => b.reps === 3);
  check(p.nombre === 'Umbral 3 × 8 min' && p.calentar && p.enfriar && series, 'umbral 3 × 8: calentamiento, el bloque de 3 y la vuelta a la calma');
  check(series.pasos[0].tipo === 'trabajo' && series.pasos[0].seg === 480 && series.pasos[0].fc?.join() === '170,179', `cada serie, 8 min con aviso de SU zona 4 en pulsaciones (${series.pasos[0].fc})`);
  check(series.pasos[1]?.tipo === 'recupera' && series.pasos[1].seg === 120 && !series.pasos[1].fc, 'y su recuperación de 2 min, sin aviso');
  const ochocientos = planReloj(pauta('fbe-series-800'), conFC);
  const b6 = ochocientos.bloques.find((b) => b.reps === 6);
  check(b6 && b6.pasos[0].m === 800 && !b6.pasos[0].seg && b6.pasos[0].fc?.[0] === 180 && b6.pasos[0].fc?.[1] === 230, `6 × 800 m: por distancia, con el aviso de Z5 (de su límite al techo: ${b6.pasos[0].fc})`);
  const rectas = ochocientos.bloques.find((b) => b.pasos[0].nombre.startsWith('Recta'));
  check(rectas && rectas.reps === 4 && !rectas.pasos[0].fc && !rectas.pasos[0].ritmo, 'las rectas, sin aviso (rápidas y sueltas)');
}

console.log('\nSin pulsómetro o con su ritmo');
{
  // sin FC: zonas de ritmo por su ritmo umbral (300 s/km → Z4 de 297 a 315)
  const sinFC = { umbral: [300] };
  const p = planReloj(pauta('fbe-umbral-3x8'), sinFC);
  const serie = p.bloques.find((b) => b.reps === 3).pasos[0];
  check(!serie.fc && serie.ritmo?.join() === '297,315', `sin pulso, el aviso es el ritmo de su zona (${serie.ritmo})`);
  const escrito = planReloj({ tipo: 'calidad', partes: [{ fase: 'bloque', reps: 2, seg: 600, zona: 4, ritmo: [290, 300] }] }, { zonas: [150, 160, 170, 180] });
  check(escrito.bloques[0].pasos[0].ritmo?.join() === '290,300' && !escrito.bloques[0].pasos[0].fc, 'el ritmo que escribe el coach manda sobre la zona');
  const z5 = planReloj({ tipo: 'calidad', partes: [{ fase: 'bloque', reps: 4, m: 400, zona: 5 }] }, sinFC);
  check(z5.bloques[0].pasos[0].ritmoMax === 297 && !z5.bloques[0].pasos[0].ritmo, 'en Z5 sin pulso: «no más lento de» su límite');
  const nada = planReloj({ tipo: 'facil', partes: [{ fase: 'bloque', seg: 1800, zona: 2 }] }, null);
  check(nada.bloques[0].pasos[0].seg === 1800 && !nada.bloques[0].pasos[0].fc && !nada.bloques[0].pasos[0].ritmo, 'sin zonas ni ritmo, el tramo va sin aviso (no se inventa nada)');
}

console.log('\nSalidas continuas y casos raros');
{
  const continua = planReloj({ tipo: 'facil', minutos: 40, zona: 2 }, { zonas: [150, 160, 170, 180] });
  check(continua.bloques.length === 1 && continua.bloques[0].pasos[0].seg === 2400 && continua.bloques[0].pasos[0].fc?.join() === '150,159', 'una salida continua: un solo tramo de 40 min en Z2');
  check(planReloj(null) === null && planReloj('x') === null, 'sin pauta, nada');
  const todas = BIBLIOTECA_FBE.map((x) => planReloj(x.pauta, { zonas: [150, 160, 170, 180] }));
  check(todas.every((p) => p && p.bloques.every((b) => b.reps >= 1 && b.reps <= 50 && b.pasos.length >= 1 && b.pasos.every((s) => s.nombre && (!s.seg || s.seg > 0) && (!s.m || s.m > 0)))),
    `todas las sesiones de la biblioteca FBE se pueden mandar al reloj (${todas.length})`);
  const r = resumenPlanReloj(planReloj(pauta('fbe-umbral-3x8'), { zonas: [150, 160, 170, 180] }));
  check(r.tramos >= 4 && r.conFC >= 2, `el resumen: ${r.tramos} tramos, ${r.conFC} con aviso de pulso`);
}

console.log('\nEl puente nativo');
{
  const s = leer('nativa/ios/App/App/FbeSaludPlugin.swift');
  check(/CAPPluginMethod\(name: "carreraReloj"/.test(s) && /import WorkoutKit/.test(s) && /WorkoutScheduler\.shared\.requestAuthorization\(\)/.test(s) && /WorkoutScheduler\.shared\.schedule\(/.test(s) && !/try await \w+\.openInWorkoutApp\(\)/.test(s),
    'FbeSalud.carreraReloj: pide permiso y la programa para ahora (abrirla desde el iPhone no se puede: openInWorkoutApp es solo del reloj)');
  check(/CustomWorkout\.supportsAlert/.test(s) && /HeartRateRangeAlert/.test(s) && /SpeedRangeAlert/.test(s) && /SpeedThresholdAlert/.test(s), 'los avisos de pulso y de ritmo, solo si el reloj los acepta');
  const p = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  check((p.match(/"-weak_framework",\n\t+WorkoutKit,/g) || []).length === 2, 'WorkoutKit se enlaza débil (la app sigue abriendo en iOS 15 y 16)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
