// (4/12/2026, capítulo de carga y repeticiones, punto 6) El primer día con un ejercicio: la línea al abrirlo, con cuánto
// seguir tras cada serie hasta caer en su zona, su peso de partida y, en FBE Esencial (apagado: 'peso_partida'), que la
// semana siguiente empiece ahí.
//   node test/primer-dia.test.mjs
import { readFileSync } from 'node:fs';
const { TEXTO_PRIMER_DIA, PRIMER_DIA, rpeObjetivoDe, enZona, trasSeriePrimerDia, pesoPartida, textoPartidaPorque } = await import('../web/src/logica/primer-dia.js');
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
const { propuestaEsencial } = await import('../web/src/logica/esencial-motor.js');
const { explicar } = await import('../web/src/logica/esencial-porque.js');
const { APAGADO } = await import('../web/src/logica/esencial-respuestas.js');
const { REVISAR } = await import('../web/src/logica/esencial-ajustes.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

console.log('La regla');
check(TEXTO_PRIMER_DIA === 'Primer día con este ejercicio. Empieza con un peso con el que harías varias repeticiones más de las que tocan. Apunta cuántas te sobraban y te digo con cuánto seguir.', 'la línea al abrirlo, la aprobada');
check(rpeObjetivoDe({ rpe_objetivo: 7 }) === 7 && rpeObjetivoDe({ rir_objetivo: 2 }) === 8 && rpeObjetivoDe({}) === PRIMER_DIA.rpe, 'lo que toca: su RPE, el RIR pasado a RPE o, sin nada, 8');
check(enZona({ reps: 10, rpe: 8.5 }, { rpeObjetivo: 8, repsMin: 8 }) && !enZona({ reps: 7, rpe: 8 }, { rpeObjetivo: 8, repsMin: 8 }) && !enZona({ reps: 10, rpe: 6.5 }, { rpeObjetivo: 8, repsMin: 8 }) && !enZona({ reps: 10, rpe: null }),
  'en su zona: las repeticiones del plan y el esfuerzo a un punto de lo que toca');
let t = trasSeriePrimerDia({ kg: 40, reps: 10, rpe: 8 }, { rpeObjetivo: 8, repsMin: 8, partidaSigue: true });
check(t.tipo === 'partida' && t.kg === 40 && t.texto === 'Este es tu peso de partida: 40 kg. La semana que viene empiezas aquí.', `en su zona: su peso de partida (${t.texto})`);
check(trasSeriePrimerDia({ kg: 40, reps: 10, rpe: 8 }, { rpeObjetivo: 8, repsMin: 8 }).texto === 'Este es tu peso de partida: 40 kg.', 'sin la semana siguiente asegurada (FBE Equipo, o el motor apagado), sin prometerla');
t = trasSeriePrimerDia({ kg: 30, reps: 10, rpe: 5 }, { rpeObjetivo: 8, repsMin: 8 });
check(t.tipo === 'sube' && t.kg === 32.5 && t.texto === 'Te sobraban más de las que tocan: en la siguiente serie, prueba con 32,5 kg.', `le sobraban de más: como mucho un 10 % más (${t.texto})`);
t = trasSeriePrimerDia({ kg: 30, reps: 10, rpe: 6.5 }, { rpeObjetivo: 8, repsMin: 8 });
check(t.tipo === 'sube' && t.kg === 32.5, 'y al menos un salto');
t = trasSeriePrimerDia({ kg: 50, reps: 6, rpe: 10 }, { rpeObjetivo: 8, repsMin: 8 });
check(t.tipo === 'baja' && t.kg === 45 && t.texto === 'Te ha costado más de lo que toca: en la siguiente serie, baja a 45 kg.', `le costó de más: como mucho un 10 % menos (${t.texto})`);
t = trasSeriePrimerDia({ kg: 6, reps: 15, rpe: 4 }, { rpeObjetivo: 8, repsMin: 12 });
check(t.tipo === 'sube' && t.kg === 7, `con pesos de menos de 10 kg, saltos de 1 kg (${t.kg})`);
check(trasSeriePrimerDia({ kg: null, reps: 10, rpe: 8 }) === null && trasSeriePrimerDia({ kg: 40, reps: 10, rpe: null }) === null && trasSeriePrimerDia({ kg: 1, reps: 3, rpe: 10 }, { repsMin: 8 }) === null,
  'sin kilos, sin esfuerzo o sin margen para bajar, nada');
check(pesoPartida([{ numero: 1, kg: 30, reps: 10, rpe: 5 }, { numero: 2, kg: 35, reps: 10, rpe: 7.5 }, { numero: 3, kg: 37.5, reps: 9, rpe: 8.5 }], { rpeObjetivo: 8, repsMin: 8 }) === 37.5
  && pesoPartida([{ numero: 1, kg: 30, reps: 10, rpe: 5 }], { rpeObjetivo: 8, repsMin: 8 }) === null, 'su peso de partida: el de la última serie en su zona (si ninguna, ninguno)');
check(textoPartidaPorque(37.5) === 'El primer día encontraste tu peso: 37,5 kg. Esta semana empiezas ahí.' && !APAGADO.has('peso_partida') && REVISAR.some((r) => r.clave === 'peso_partida'), 'su «¿Por qué?»; encendido (Pelayo, 16/12) y con su ficha');

console.log('\nEn la sesión');
const ses = readFileSync(new URL('../web/src/ui/atleta/Sesion.jsx', import.meta.url), 'utf8');
check(ses.includes('data-primer-dia') && ses.includes('{TEXTO_PRIMER_DIA}') && ses.includes("partidaSigue: esPorSuCuenta(atleta) && encendido('peso_partida', previaDemo)") && ses.includes('fbe-partida:'),
  'la línea al abrirlo (sin kilos, sin registros y sin series hechas) y, tras cada serie, con cuánto seguir; el peso de partida, una vez');

console.log('\nEn el motor, con la semana de Tomás');
const hoy = hoyISO();
const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoy, { esencial: true }), persistir: false });
const api = crearApi(bd);
await bd.auth.entrar('tomas@fbe.demo', 'demo');
const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];
const pr = await api.programa(yo.id);
const d0 = await api.bloqueCompleto(pr.bloque.id);
const ejercicios = Object.fromEntries((await api.ejerciciosPorIds([...new Set(Object.values(d0.pautas).flat().map((p) => p.ejercicio_id))])).map((q) => [q.id, q]));
// esta semana, un ejercicio que no había hecho antes en el bloque: se cambia el de una pauta por otro de la biblioteca
const deSemana = (w) => (d0.sesiones[w.id] || []).flatMap((s) => d0.pautas[s.id] || []);
const usados = new Set(Object.values(d0.pautas).flat().map((p) => p.ejercicio_id));
const bib = await api.biblioteca();
const nuevo = bib.find((x) => !usados.has(x.id) && !x.por_tiempo && (x.tipo || []).includes('aislamiento'));
const cand = deSemana(pr.actual).find((p) => !ejercicios[p.ejercicio_id]?.por_tiempo);
if (!nuevo || !cand) check(false, 'la demo no sirve');
else {
  ejercicios[nuevo.id] = nuevo;
  await api.actualizar('sesion_ejercicios', cand.id, { ejercicio_id: nuevo.id, carga_sugerida_kg: null, series_detalle: null, rpe_objetivo: null, rir_objetivo: 2, reps_min: 10, reps_max: 12 });
  for (const s of pr.sesiones[pr.actual.id] || []) {
    const det = await api.sesion(s.id, yo.id);
    for (const p of det.ejercicios) for (let k = 1; k <= p.series; k++) {
      const suyo = p.id === cand.id;
      // el primer día con el nuevo: 10, 12,5 y 15 kg; la última, en su zona (11 a 8)
      const kg = suyo ? [10, 12.5, 15][Math.min(k, 3) - 1] : p.ejercicio.por_tiempo ? null : Number(p.carga_sugerida_kg) || 20;
      await api.guardarSerie({ sesion_ejercicio_id: p.id, numero: k, kg, reps: suyo ? 11 : p.reps_max, rpe: p.ejercicio.por_tiempo ? null : suyo ? [5, 6.5, 8][Math.min(k, 3) - 1] : 8 }, yo.id);
    }
    await api.marcarSesion(s.id, { completada: true, fecha_realizada: hoy });
  }
  const d = await api.bloqueCompleto(pr.bloque.id);
  const con = (extras) => propuestaEsencial({ d, base: pr.actual, tipo: 'siguiente', ejercicios, atleta: yo, hoy: sumarDias(pr.actual.fecha_inicio, 7), extras });
  const pautaDe = (r) => r.sesiones.flatMap((s) => s.pautas).find((y) => y.ejercicio_id === nuevo.id);
  const kgDe = (n) => (n ? [Number(n.carga_sugerida_kg) || 0, ...(n.series_detalle || []).map((y) => Number(y.kg) || 0)] : []);
  const r0 = con(null), r1 = con({ pesoPartida: true });
  const n1 = pautaDe(r1);
  check(!(r0.porque || []).some((y) => y.frenos.includes('peso_partida')), `apagado, lo de siempre (${kgDe(pautaDe(r0)).join('/')})`);
  const series = cand.series || 3;
  const esperado = [10, 12.5, 15][Math.min(series, 3) - 1];
  check(n1 && kgDe(n1).filter((x) => x > 0).every((x) => x === esperado) && kgDe(n1).some((x) => x === esperado), `encendido: la semana siguiente empieza con su peso de partida (${esperado} kg; ${kgDe(n1).join('/')})`);
  const h = (r1.porque || []).find((y) => y.ejercicio_id === nuevo.id);
  check(h?.frenos.includes('peso_partida') && explicar(h)?.texto === textoPartidaPorque(esperado), `y su «¿Por qué?» (${h ? explicar(h)?.texto : '—'})`);
}

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
