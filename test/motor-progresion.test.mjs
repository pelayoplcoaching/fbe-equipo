// «Programar según FBE»: la progresión de los bloques serie a serie (1/1/2027, cuestionario de Pelayo; reglas en LEEME.md del motor).
// Lógica pura.   node test/motor-progresion.test.mjs
import { proponerSemana, entradaDesdeBloque, suyasDe, claseDe, planDe, unEscalonMenos, kilosSiguientes, saltoVisto, REGLAS_FBE, registroDePropuesta } from '../web/src/logica/motor/index.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const E = (nombre, g, ...tipo) => ({ id: 'e', nombre, grupos_musculares: [].concat(g), tipo });
const EXT = E('Leg extensions', 'cuadriceps', 'aislamiento'), JAL = E('Jalón al pecho neutro', 'espalda', 'multiarticular'), SEN = E('Sentadilla en multipower', 'cuadriceps', 'basico', 'multiarticular'),
  INC = E('Press inclinado con mancuernas', 'pectoral', 'multiarticular'), LAT = E('Elevaciones laterales con mancuernas de pie', 'deltoides', 'aislamiento'), PRE = E('Prensa de piernas', 'cuadriceps', 'multiarticular', 'aislamiento'),
  DOM = E('Dominadas neutras', 'espalda', 'basico'), HIP = E('Hip thrust', 'gluteo', 'basico'), CRU = E('Crunch en máquina', 'abdominales', 'multiarticular', 'aislamiento'), LEG = E('Hanging leg raises', 'abdominales', 'multiarticular', 'aislamiento');
const pauta = (reps, { rpe = 8, kgs = null, ...extra } = {}) => ({ id: 'p', sesion_id: 's', ejercicio_id: 'e', orden: 1, prioridad: 'media', series: reps.length, reps_min: Math.min(...reps), reps_max: Math.max(...reps),
  rir_objetivo: null, rpe_objetivo: null, carga_sugerida_kg: null, backoff_pct: null, series_detalle: reps.map((r, i) => ({ reps: r, ...(kgs ? { kg: kgs[i] } : {}), rpe })), ...extra });
const hizo = (...xs) => xs.map(([kg, reps, rpe], i) => ({ numero: i + 1, kg, reps, rpe, rir: null }));
const todas = (kgs, reps, rpe) => hizo(...kgs.map((k, i) => [k, reps[i], Array.isArray(rpe) ? rpe[i] : rpe]));
// previas: [[pauta, series, numero]]; la primera la escribió el coach y las demás, el motor
const fila = (ej, p, series, { previas = [], w = previas.length + 1, semanas = 16, nivel = 'intermedio', fbe, atleta = {}, regla = null, coach = previas.length === 0, pesos = [] } = {}) => proponerSemana({
  pautas: [p], sesiones: [{ id: 's', orden: 1, completada: true }], series: { p: series }, ejercicios: { e: ej }, atleta: { nivel, ...atleta }, reglas: { fbe, ...(regla ? { porEjercicio: { e: regla } } : {}) },
  historial: { p: previas.map(([q, s, n], i) => ({ pauta: q, series: s || [], numero: n ?? i + 1, delCoach: i === 0, rpeDelCoach: i === 0 })) },
  contexto: { numero: w, semana: w + 1, semanas, escrito: { p: { delCoach: coach, rpeDelCoach: coach } }, pesos: { e: pesos } } }).filas[0];
const t = (f) => f.propuesta.series_detalle.map((x) => `${x.kg ?? '-'}x${x.reps}`).join(' ');
const rpes = (f) => f.propuesta.series_detalle.map((x) => x.rpe).join();
// Como si el atleta hiciera siempre lo pautado, al RPE que se diga en cada semana
function corre(ej, p0, kgs, lista, op = {}) {
  const previas = []; let p = p0; const out = [];
  lista.forEach((rpe, i) => { const s = p.series_detalle.map((o, j) => ({ numero: j + 1, kg: o.kg ?? kgs[j], reps: o.reps, rpe: Array.isArray(rpe) ? rpe[j] : rpe, rir: null })); const f = fila(ej, p, s, { ...op, previas: [...previas], w: i + 1 }); out.push(f); previas.push([p, s, i + 1]); p = { ...p, ...f.propuesta }; });
  return out;
}

console.log('Qué es cada ejercicio');
{
  check(claseDe(SEN) === 'basico' && claseDe(JAL) === 'grande' && claseDe(PRE) === 'grande' && claseDe(EXT) === 'pequeno', 'básico, grande y pequeño, por la biblioteca');
  check([CRU, LEG, E('Face pull', ['deltoides', 'espalda'], 'multiarticular'), E('Pájaros con mancuernas', 'deltoides', 'multiarticular'), E('Press francés con barra tumbado', 'triceps', 'multiarticular')].every((x) => claseDe(x) === 'pequeno'), 'el abdomen, el hombro posterior y el tríceps, pequeños aunque la biblioteca diga otra cosa');
  check(claseDe(E('Fondos paralelas agarre estrecho', 'triceps', 'multiarticular')) === 'grande' && claseDe(E('Hack squat', 'cuadriceps', 'multiarticular'), 6.5) === 'basico', 'los fondos son grandes; y un hack squat pautado a RPE 6,5 hace de básico');
}

console.log('Los kilos que existen');
{
  const de = (nombre, kg, op = {}) => kilosSiguientes(kg, { nombre, reglas: REGLAS_FBE, ...op });
  check(de('Press banca', 80) === 82.5 && de('Press banca', 80, { signo: -1 }) === 77.5, 'barra: 2,5 kg');
  check(de('Prensa de piernas', 90) === 92.5 && de('Prensa de piernas', 100) === 105 && de('Hack squat', 200) === 210 && de('Hip thrust', 120) === 125 && de('Prensa de piernas', 90, { mayor: 110 }) === 95, 'prensa, hack e hip thrust: 5 desde 100 y 10 desde 200, el mismo salto en todas las series');
  check([3, 5, 7.5, 22.5].map((x) => de(INC.nombre, x)).join() === '4,7.5,10,25' && de(INC.nombre, 24) === 25 && de(INC.nombre, 7.5, { signo: -1 }) === 5 && de(INC.nombre, 4, { signo: -1 }) === 3, 'mancuernas: de 2,5 en 2,5 y, hasta 5 kg, de 1 en 1');
  check(de(INC.nombre, 24, { pesos: [20, 22, 24] }) === 26 && de(INC.nombre, 20, { pesos: [17.5, 20, 22.5, 15] }) === 22.5, 'o de 2 en 2, si es lo que ha puesto');
  check(de(INC.nombre, 12, { reglas: { ...REGLAS_FBE, salto: { tipo: 'ejercicio', mancuernas: 1 } }, pesos: [20, 22, 24] }) === 13 && de(EXT.nombre, 40, { reglas: { ...REGLAS_FBE, salto: { tipo: 'kg', valor: 7 } } }) === 47, 'la regla del atleta o del ejercicio manda');
  check(saltoVisto([40, 45, 50, 55, 60]) === 5 && saltoVisto([52, 59, 66, 73]) === 7 && saltoVisto([50, 55, 60]) === null && saltoVisto([40, 42.5, 45, 50, 55]) === 2.5 && de(JAL.nombre, 59, { pesos: [45, 52, 59, 66, 73] }) === 66 && de(JAL.nombre, 59) === 61.5, 'una máquina: el salto que se le ve; con menos de cuatro pesos, 2,5');
  check(de('Dominadas asistidas en máquina', 30, { signo: -1 }) === 27.5, '(con asistencia, avanzar es quitar)');
}

console.log('Sus repeticiones, las que escribió el coach');
{
  const p = pauta([10, 12, 15]);
  check(igual(suyasDe(p).reps, [10, 12, 15]) && suyasDe(pauta([10, 10, 10])) === null && suyasDe(pauta([12, 10, 8])) === null && suyasDe(pauta([10, 11])) === null && suyasDe({ series: 3, reps_min: 8, reps_max: 12 }) === null, 'va serie a serie si suben dos o más de la primera a la última');
  check(suyasDe(pauta([10, 12, 15], { kgs: [40, 45, 50] })) === null, 'con más kilos al final, no');
  check(igual(suyasDe(pauta([11, 13, 16]), [{ pauta: p, numero: 1, delCoach: true }], { numero: 2, delCoach: false }), { reps: [10, 12, 15], numero: 1 }), 'si lo de ahora lo puso el motor, las suyas son las de antes');
  check(igual(suyasDe(pauta([8, 10, 12]), [{ pauta: p, numero: 1, delCoach: true }], { numero: 2, delCoach: true }).reps, [8, 10, 12]), 'y si lo escribió él, las nuevas');
  check(igual(suyasDe(pauta([11, 13, 16]), [{ pauta: p }, { pauta: pauta([11, 13, 16]) }]).reps, [10, 12, 15]), 'sin saberlo, la más antigua del mismo tramo');
  // De la semana guardada sale quién escribió qué
  const d = (reg, reps2) => ({ bloque: {}, semanas: [{ id: 'w1', numero: 1, fecha_inicio: '2027-01-04' }, { id: 'w2', numero: 2, fecha_inicio: '2027-01-11', propuesta_motor: reg }], sesiones: { w1: [{ id: 's1', orden: 1, completada: true }], w2: [{ id: 's2', orden: 1, completada: true }] },
    pautas: { s1: [{ ...p, id: 'a', sesion_id: 's1' }], s2: [{ ...pauta(reps2, { kgs: [60, 55, 50] }), id: 'b', sesion_id: 's2' }] }, series: { a: todas([60, 55, 50], [10, 12, 15], 8), b: todas([60, 55, 50], reps2, 8) } });
  const f1 = fila(EXT, p, todas([60, 55, 50], [10, 12, 15], 8));
  const reg = registroDePropuesta({ vistas: [{ f: { ...f1, pauta_id: 'a' }, actual: { ...p, id: 'b' }, propuesta: f1.propuesta, alternativa: null }], marcadas: new Set(['a']), base: { id: 'w1' }, semana: { tipo: 'normal' } });
  const quien = (x) => { const dd = d(x[0], x[1]); const en = entradaDesdeBloque({ d: dd, base: dd.semanas[1], ejercicios: { e: EXT } }); return { ...en.contexto.escrito.b, h: en.historial.b[0].delCoach, n: en.contexto.numero, s: en.contexto.semana, t: en.contexto.semanas }; };
  check(igual(quien([reg, [11, 13, 16]]), { delCoach: false, rpeDelCoach: false, h: true, n: 2, s: 3, t: 2 }), 'lo que aplicó el motor no cuenta como escrito por el coach');
  check(quien([reg, [8, 10, 12]]).delCoach === true && quien([null, [8, 10, 12]]).delCoach === true && quien([null, [10, 12, 15]]).delCoach === false, 'lo que retocó después, o escribió sin el motor, sí; una copia, no');
}

console.log('Pequeños: una semana de repeticiones y, a la siguiente, kilos');
{
  const p = pauta([10, 12, 15]), r = corre(EXT, p, [60, 55, 50], [8, 8, 8, 8]);
  check(t(r[0]) === '60x11 55x13 50x16' && r[0].tipo === 'reps' && /Una repetición más en cada serie y, a la siguiente, kilos/.test(r[0].motivo), `semana 2: ${t(r[0])}`);
  check(t(r[1]) === '62.5x10 57.5x12 52.5x15' && r[1].tipo === 'subir', `semana 3: ${t(r[1])} [${r[1].motivo}]`);
  check(t(r[2]) === '62.5x11 57.5x13 52.5x16' && t(r[3]) === '65x10 60x12 55x15', 'y otra vez');
  check(t(fila(EXT, p, todas([60, 55, 50], [10, 12, 15], 9))) === '60x11 55x13 50x16' && t(fila(EXT, p, todas([60, 55, 50], [10, 12, 15], 9.5))) === '60x10 55x12 50x15', 'hasta RPE 9 avanza; por encima, igual');
  check(t(fila(EXT, p, todas([60, 55, 50], [10, 12, 15], 7))) === '62.5x10 57.5x12 52.5x15', 'a RPE 7 o menos le sobra: kilos ya');
  const a = fila(EXT, p, todas([60, 55, 50], [10, 12, 15], [8, 9, 9.5]));
  check(t(a) === '60x11 55x13 50x15', `la que se pasa espera y las otras suman [${a.motivo}]`);
  const q = pauta([11, 13, 15], { kgs: [60, 55, 50] }), b = fila(EXT, q, todas([60, 55, 50], [11, 13, 15], 8), { previas: [[p, todas([60, 55, 50], [10, 12, 15], 8)]] });
  check(t(b) === '60x11 55x13 50x16', `a la siguiente, la de atrás las alcanza [${b.motivo}]`);
  check(t(fila(CRU, p, todas([40, 35, 30], [10, 12, 15], 8))) === '40x11 35x13 30x16', 'el crunch en máquina, igual');
}

console.log('Muy ligeros');
{
  const p = pauta([10, 12, 15]), ligero = E('Curl en polea', 'biceps', 'aislamiento'), r = corre(ligero, p, [20, 17.5, 15], [8, 8, 8, 8]);
  check(r.map(t).join(' | ') === '20x11 17.5x13 15x16 | 20x12 17.5x14 15x17 | 20x13 17.5x15 15x18 | 22.5x10 20x12 17.5x15', 'si el salto pesa más del 10 %, tres de más antes de subir');
  check(r[0].alternativas.some((x) => x.id === 'subir_carga') && t({ propuesta: r[0].alternativas.find((x) => x.id === 'subir_carga').propuesta }) === '22.5x10 20x12 17.5x15', 'con «Subir carga» a mano');
  const l = corre(LAT, p, [10, 10, 10], [8, 8, 8, 8, 8, 8, 8]);
  check(t(l[3]) === '10x14 10x16 10x19' && l[4].tipo === 'subir' && /^12\.5x[5-8] 10x16 10x19$/.test(t(l[4])), `con un salto de más del 20 %, a las cuatro sube una serie sola (${t(l[4])}) [${l[4].motivo}]`);
  const n = Number(t(l[4]).match(/x(\d+)/)[1]);
  check(t(l[5]) === `12.5x${n + 1} 10x16 10x19`, 'las otras esperan mientras la primera recupera');
  const k = corre(LAT, p, [10, 10, 10], Array(4 + (10 - n) + 2).fill(8)).map(t);
  check(k[k.length - 2] === '12.5x10 10x16 10x19' || /^12\.5x10 12\.5x\d+ 10x19$/.test(k[k.length - 1]), `y cuando vuelve a 10, sube la segunda (${k[k.length - 1]})`);
  const s = fila(LEG, pauta([10, 12, 15]), todas([0, 0, 0], [10, 12, 15], 8)), z = corre(LEG, p, [0, 0, 0], [8, 8, 8, 8, 8]);
  check(s.propuesta.series_detalle.every((x, i) => x.reps === [11, 13, 16][i] && x.kg == null) && z[4].tipo === 'tope' && z[4].avisos.length === 1, 'sin carga, solo repeticiones; a las cuatro avisa');
}

console.log('Grandes: kilos y una repetición menos');
{
  const p = pauta([8, 10, 12]), r = corre(JAL, p, [60, 55, 50], [8, 8, 8, 8]);
  check(r.map(t).join(' | ') === '62.5x7 57.5x9 52.5x11 | 62.5x8 57.5x10 52.5x12 | 65x7 60x9 55x11 | 65x8 60x10 55x12', 'sube con una menos, la recupera y vuelve a subir');
  check(/Suben los kilos y una repetición menos: 62,5 · 57,5 · 52,5 kg a 7 · 9 · 11/.test(r[0].motivo) && /Recupera una repetición/.test(r[1].motivo), `y lo dice [${r[0].motivo}]`);
  check(t(fila(JAL, p, todas([60, 55, 50], [8, 10, 12], 8.5))) === '62.5x7 57.5x9 52.5x11' && t(fila(JAL, p, todas([60, 55, 50], [8, 10, 12], 9))) === '60x8 55x10 50x12', 'hasta RPE 8,5; a 9 repite');
  check(t(fila(JAL, p, todas([60, 55, 50], [8, 10, 12], 7))) === '62.5x8 57.5x10 52.5x12', 'a RPE 7 le sobra: kilos con las mismas repeticiones');
  const u = fila(JAL, p, todas([60, 55, 50], [8, 10, 12], [8, 8, 9.5]));
  check(t(u) === '62.5x7 57.5x9 50x12', `si una se pasa, suben las otras [${u.motivo}]`);
  check(t(fila(JAL, p, todas([60, 60, 50], [8, 10, 12], [9.5, 8, 8]))) === '60x8 60x10 52.5x11', 'ninguna pasa en kilos a la anterior');
  check(t(fila(PRE, p, todas([220, 200, 180], [8, 10, 12], 8))) === '230x7 210x9 190x11', 'la prensa de 220, de 10 en 10');
  // dos saltos como mucho de ventaja
  const base = [60, 55, 50], v = fila(JAL, pauta([8, 10, 12], { kgs: [65, 60, 50] }), todas([65, 60, 50], [8, 10, 12], [8, 8, 9]), { previas: [[p, todas(base, [8, 10, 12], 8)]] });
  check(t(v) === '65x8 60x10 50x12', 'sin alejarse más de dos saltos de la que va más atrás');
}

console.log('Grandes con mancuernas');
{
  const p = pauta([8, 10, 12]), r = corre(INC, p, [22.5, 20, 17.5], [8, 8, 8]);
  check(t(r[0]) === '22.5x9 20x11 17.5x13' && /El salto es grande \(un 11 %\): antes, una repetición más/.test(r[0].motivo), `antes, una más [${r[0].motivo}]`);
  check(t(r[1]) === '25x5 22.5x7 20x9' && r[1].tipo === 'subir', `y luego las siguientes, a las que le salen (${t(r[1])})`);
  check(t(r[2]) === '25x6 22.5x8 20x10', 'que va recuperando');
  const g = corre(E('Press militar sentado con mancuernas', 'deltoides', 'multiarticular'), pauta([10, 12, 15]), [15, 12.5, 12.5], [8, 8, 8, 8, 8, 8]);
  check(g.every((f) => f.propuesta.series_detalle.every((x) => x.reps <= 15)), 'nunca más de 15 repeticiones en un grande');
}

console.log('Una serie que va por su lado');
{
  const p = pauta([10, 12, 15], { kgs: [60, 55, 50] }), p0 = pauta([10, 12, 15]), s0 = todas([60, 55, 50], [10, 12, 15], 8), duro = hizo([60, 10, 9.5], [55, 12, 9], [50, 15, 8.5]);
  const a = fila(EXT, p, duro, { previas: [[p0, s0], [p, duro], [p, duro]] });
  check(t(a) === '57.5x10 55x13 50x16' && a.progresion.marca === 'atasco' && /Serie 1: tres semanas clavada, baja un salto y remonta/.test(a.motivo), `tres semanas clavada una sola: un salto menos en esa (${t(a)})`);
  const q = { ...p, ...a.propuesta }, b = fila(EXT, q, hizo([57.5, 10, 7], [55, 13, 9.5], [50, 16, 9]), { previas: [[p0, s0], [p, duro], [p, duro], [p, duro]] });
  check(t(b) === '60x10 55x13 50x16' && /Serie 1: sube a 60 kg con sus repeticiones \(10\)/.test(b.motivo), `y si le sobra, la recupera sin esperar a las demás (${t(b)}) [${b.motivo}]`);
  const m = pauta([8, 10, 12], { kgs: [25, 22.5, 20] }), g = fila(INC, m, hizo([25, 9, 8], [22.5, 11, 8], [20, 12, 9.5]), { previas: [[pauta([8, 10, 12]), todas([25, 22.5, 20], [8, 10, 12], 8)]] });
  check(t(g) === '25x9 22.5x11 20x12' && /espera a las demás/.test(g.motivo), 'con mancuernas suben las tres a la vez, o ninguna');
  const g2 = fila(INC, m, hizo([22.5, 8, 5.5], [22.5, 10, 9], [20, 12, 9]), { previas: [[pauta([8, 10, 12]), todas([25, 22.5, 20], [8, 10, 12], 8)]] });
  check(/^25x/.test(t(g2)), `menos la que va muy sobrada (${t(g2)})`);
  const u = fila(LAT, pauta([13, 15, 18], { kgs: [10, 10, 10] }), hizo([10, 12, 10], [10, 15, 8], [10, 18, 8]), { previas: [[pauta([10, 12, 15]), todas([10, 10, 10], [10, 12, 15], 8)], [pauta([13, 15, 18], { kgs: [10, 10, 10] }), hizo([10, 12, 10], [10, 15, 8], [10, 18, 8])]] });
  check(t(u).startsWith('10x10 ') && /baja dos repeticiones/.test(u.motivo), `en los muy ligeros, antes que otra mancuerna, dos repeticiones menos (${t(u)})`);
}

console.log('Básicos');
{
  const p = pauta([6, 8, 8, 10], { rpe: 6.5 }), kg = [100, 90, 90, 80];
  check(t(fila(SEN, p, todas(kg, [6, 8, 8, 10], 6.5))) === '102.5x6 92.5x8 92.5x8 82.5x10' && t(fila(SEN, p, todas(kg, [6, 8, 8, 10], 7))) === '102.5x6 92.5x8 92.5x8 82.5x10', 'a RPE 7 o menos: 2,5 kg con las mismas repeticiones, las cuatro juntas');
  const a = fila(SEN, p, todas(kg, [6, 8, 8, 10], 8));
  check(t(a) === '100x6 90x8 90x8 80x10' && a.tipo === 'mantener' && /A RPE 8, con 6,5 pautado: repite los mismos kilos/.test(a.motivo), `si se pasa de lo pautado, los mismos kilos [${a.motivo}]`);
  const q = pauta([6, 8, 8, 10], { rpe: 8 });
  check(t(fila(SEN, q, todas(kg, [6, 8, 8, 10], 8.5))) === '102.5x5 92.5x7 92.5x7 82.5x9' && t(fila(SEN, q, todas(kg, [6, 8, 8, 10], 9))) === '100x6 90x8 90x8 80x10', 'pautado a 8, kilos y una menos hasta RPE 8,5');
  check(t(fila(HIP, pauta([8, 10, 12], { rpe: 6.5 }), todas([120, 110, 100], [8, 10, 12], 6.5))) === '125x8 115x10 105x12', 'el hip thrust, de 5 en 5 desde 100');
  const d = corre(DOM, p, [0, 0, 0, 0], [6.5, 6.5, 6.5, 6.5]);
  check(d[0].propuesta.series_detalle.map((x) => x.reps).join() === '7,9,9,11' && t(d[2]) === '2.5x6 2.5x8 2.5x8 2.5x10' && /lastre/.test(d[2].motivo), `dominadas: a las dos de más, 2,5 kg de lastre [${d[2].motivo}]`);
  check(t(d[3]) === '5x6 5x8 5x8 5x10', 'y con lastre, como los demás básicos');
  const as = fila(E('Dominadas asistidas en máquina', 'espalda', 'multiarticular'), pauta([8, 10, 12]), todas([30, 30, 32.5], [8, 10, 12], 8));
  check(t(as) === '27.5x7 27.5x9 30x11', 'las asistidas, al revés: se le quita ayuda');
}

console.log('El plan del bloque');
{
  const P = (clase, s, n = 16) => planDe({ clase, semana: s, semanas: n, reglas: REGLAS_FBE }).suma;
  check([1, 3, 4, 6, 7, 9, 10, 16].map((s) => P('basico', s)).join() === '0,0,0.5,0.5,1,1,1.5,1.5' && [5, 6, 10, 11].map((s) => P('grande', s)).join() === '0,0.5,0.5,1', 'básicos 6,5 · 7 · 7,5 · 8 (semanas 1, 4, 7 y 10); accesorios 8 · 8,5 · 9 (1, 6 y 11)');
  check(P('basico', 6, 20) === 0.5 && P('basico', 4, 20) === 0 && P('basico', 4, 6) === 0, 'con otra duración, en proporción; en un bloque corto, no sube');
  const en = (ej, rpe, w, anclaRpe = rpe) => { const p1 = pauta([8, 10, 12], { rpe: anclaRpe }), q = pauta([8, 10, 12], { rpe, kgs: [60, 55, 50] }); return fila(ej, q, todas([60, 55, 50], [8, 10, 12], rpe), { previas: [[p1, todas([60, 55, 50], [8, 10, 12], rpe), 1]], w }); };
  check(rpes(en(SEN, 6.5, 3)) === '7,7,7' && rpes(en(SEN, 6.5, 2)) === '6.5,6.5,6.5' && /Desde esta semana, a RPE 7/.test(en(SEN, 6.5, 3).motivo), 'la semana 4 pasa a RPE 7, y lo dice');
  check(rpes(en(JAL, 8, 5)) === '8.5,8.5,8.5' && rpes(en(JAL, 8.5, 10, 8)) === '9,9,9' && rpes(en(JAL, 7, 5)) === '7.5,7.5,7.5' && rpes(en(JAL, 7.5, 10, 7)) === '8,8,8', 'los accesorios suben desde lo suyo: 8 → 8,5 → 9 y 7 → 7,5 → 8');
  check(rpes(en(SEN, 8, 9)) === '8,8,8' && rpes(en(JAL, 9, 10)) === '9,9,9', 'los básicos no pasan de 8 ni los accesorios de 9');
  check(rpes(en(SEN, 6.5, 5)) === '7,7,7', 'si una semana no se tocó, se pone al día');
  const limpio = fila(SEN, pauta([8, 10, 12], { rpe: 6, kgs: [60, 55, 50] }), todas([60, 55, 50], [8, 10, 12], 6), { previas: [[pauta([8, 10, 12], { rpe: 6.5 }), [], 1]], w: 5, coach: true });
  check(rpes(limpio) === '6,6,6', 'y si el coach lo cambió a mano, cuenta desde ahí');
  const g = (rpe, hecho) => t(fila(JAL, pauta([8, 10, 12], { rpe }), todas([60, 55, 50], [8, 10, 12], hecho)));
  check(g(8.5, 9) === '62.5x7 57.5x9 52.5x11' && g(9, 9.5) === '62.5x7 57.5x9 52.5x11' && g(9, 8) === '62.5x8 57.5x10 52.5x12' && g(7, 8) === '60x8 55x10 50x12', 'hasta qué RPE avanza también se mueve: medio punto por encima de lo pautado');
  check(t(fila(EXT, pauta([10, 12, 15], { rpe: 9 }), todas([60, 55, 50], [10, 12, 15], 9.5))) === '60x11 55x13 50x16', 'y en los pequeños, 9 y al final 9,5');
}

console.log('A mitad de bloque, un escalón menos');
{
  check(unEscalonMenos([6, 8, 8, 10]).join() === '5,6,6,8' && unEscalonMenos([5, 6, 6, 8]).join() === '4,5,5,6' && unEscalonMenos([8, 10, 12]).join() === '6,8,10', '6·8·8·10 → 5·6·6·8 → 4·5·5·6');
  const p1 = pauta([6, 8, 8, 10], { rpe: 6.5 }), q = pauta([6, 8, 8, 10], { rpe: 7.5, kgs: [100, 90, 90, 80] }), s = todas([100, 90, 90, 80], [6, 8, 8, 10], 7.5), op = { previas: [[p1, s, 1]], w: 8 };
  const a = fila(SEN, q, s, op);
  check(a.propuesta.series_detalle.map((x) => x.reps).join() === '5,6,6,8' && a.propuesta.series_detalle.every((x, i) => x.kg > [100, 90, 90, 80][i] && x.kg <= [110, 99, 99, 88][i]) && a.progresion.marca === 'escalon', `en la semana 9 (${t(a)}) [${a.motivo}]`);
  const b = fila(SEN, { ...q, ...a.propuesta }, a.propuesta.series_detalle.map((x, i) => ({ numero: i + 1, kg: x.kg, reps: x.reps, rpe: 7.5 })), { previas: [[p1, s, 1], [q, s, 8]], w: 9 });
  check(igual(b.progresion.suyas, [5, 6, 6, 8]) && b.propuesta.series_detalle.map((x) => x.reps).join() === '4,5,5,7', 'y desde ahí, esas son las suyas');
  check(!fila(HIP, pauta([8, 10, 12], { rpe: 7.5, kgs: [120, 110, 100] }), todas([120, 110, 100], [8, 10, 12], 7.5), { previas: [[pauta([8, 10, 12], { rpe: 6.5 }), [], 1]], w: 8 }).progresion.escalon, 'el hip thrust no baja');
  check(!fila(JAL, pauta([8, 10, 12], { rpe: 8.5, kgs: [60, 55, 50] }), todas([60, 55, 50], [8, 10, 12], 8.5), { previas: [[pauta([8, 10, 12]), [], 1]], w: 8 }).progresion.escalon, 'ni los accesorios');
}

console.log('Cuándo frena');
{
  const p = pauta([8, 10, 12], { kgs: [62.5, 57.5, 52.5] }), corto = todas([62.5, 57.5, 52.5], [7, 8, 10], 10), una = fila(JAL, p, corto, { previas: [[pauta([8, 10, 12]), todas([60, 55, 50], [8, 10, 12], 8)]] });
  check(t(una) === '62.5x8 57.5x10 52.5x12' && una.tipo === 'mantener' && /se repite igual/.test(una.motivo), 'a RPE 10 y sin llegar: la primera semana, igual');
  const dos = fila(JAL, p, corto, { previas: [[pauta([8, 10, 12]), todas([60, 55, 50], [8, 10, 12], 8)], [p, corto]] });
  check(t(dos) === '60x8 55x10 50x12' && dos.tipo === 'bajar' && dos.progresion.marca === 'baja_salto', `dos seguidas: un salto menos en todas [${dos.motivo}]`);
  const suelto = todas([62.5, 57.5, 52.5], [8, 10, 10], [8, 8, 10]), una3 = fila(JAL, p, suelto, { previas: [[pauta([8, 10, 12]), todas([60, 55, 50], [8, 10, 12], 8)], [p, suelto]] });
  check(/^65x7 60x9 50x12$/.test(t(una3)), `si solo le pasa a una, baja esa (${t(una3)})`);
  const duro = todas([62.5, 57.5, 52.5], [8, 10, 12], 9.5), q = [[pauta([8, 10, 12]), todas([60, 55, 50], [8, 10, 12], 8)], [p, duro], [p, duro]], at = fila(JAL, p, duro, { previas: q });
  check(t(at) === '55x8 50x10 45x12' && at.tipo === 'bajar' && at.progresion.marca === 'atasco' && /Tres semanas sin avanzar/.test(at.motivo), `tres semanas clavado a RPE 9 o más: un 10 % menos (${t(at)})`);
  check(fila(JAL, p, duro, { previas: q.slice(0, 2) }).tipo === 'mantener' && fila(JAL, p, todas([62.5, 57.5, 52.5], [8, 10, 12], 9), { previas: q }).tipo === 'mantener', 'con dos, no; y si cada vez le cuesta menos, tampoco');
  check(/Sin RPE apuntado: igual/.test(fila(JAL, pauta([8, 10, 12]), todas([60, 55, 50], [8, 10, 12], null)).motivo) && t(fila(JAL, pauta([8, 10, 12]), todas([60, 55, 50], [8, 10, 12], [8, null, null]))) === '60x8 55x10 50x12', 'sin RPE, igual');
  check(t(fila(JAL, pauta([8, 10, 12]), todas([60, 55, 50], [8, 10, 12], 8).slice(0, 2))) === '62.5x7 57.5x9 -x12', 'si falta una serie, las demás siguen');
}

console.log('Dónde no se aplica');
{
  const s = todas([60, 55, 50], [10, 12, 15], 8), p = pauta([10, 12, 15]);
  check(t(fila(EXT, p, s, { atleta: { modalidad: 'por_su_cuenta' } })) === '60x11 55x13 52.5x13' && !fila(EXT, p, s, { atleta: { modalidad: 'por_su_cuenta' } }).progresion, 'FBE Esencial se queda como estaba');
  check(!fila(EXT, p, s, { regla: { porSerie: { rango: [10, 15] } } }).progresion && !fila(EXT, p, s, { fbe: { porSerie: { regla: 'clasica' } } }).progresion && !fila(SEN, p, s, { atleta: { perfil: 'intermedio_fuerza' } }).progresion, 'ni con una regla propia del ejercicio, ni con la clásica, ni con el perfil de fuerza en los básicos');
  check(!fila(EXT, pauta([10, 10, 10]), s).progresion && !fila({ ...EXT, por_tiempo: true }, pauta([30, 38, 45]), s).progresion, 'ni con series iguales ni por tiempo');
  check(igual(['novato', 'avanzado'].map((nivel) => t(fila(JAL, pauta([8, 10, 12]), todas([60, 55, 50], [8, 10, 12], 8), { nivel }))), ['62.5x7 57.5x9 52.5x11', '62.5x7 57.5x9 52.5x11']), 'las mismas reglas para todos los niveles');
}

console.log('Dieciséis semanas seguidas');
{
  let malas = 0, n = 0;
  for (const [ej, reps, kg, rpe] of [[SEN, [6, 8, 8, 10], [100, 90, 90, 80], 6.5], [JAL, [8, 10, 12], [60, 55, 50], 8], [EXT, [10, 12, 15], [60, 55, 50], 8], [PRE, [10, 12, 15], [180, 160, 140], 8]]) {
    for (const f of corre(ej, pauta(reps, { rpe }), kg, Array.from({ length: 16 }, (_, i) => (i % 3 ? 8 : 7.5)))) {
      n++; const d = f.propuesta.series_detalle;
      if (d.some((x, i) => i && (x.reps < d[i - 1].reps || x.kg > d[i - 1].kg)) || d.some((x) => x.rpe > 9 || x.reps < 3 || x.reps > 17)) malas++;
    }
  }
  check(n === 64 && malas === 0, 'las series siguen en su orden: más repeticiones y menos kilos cada una');
}
console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
