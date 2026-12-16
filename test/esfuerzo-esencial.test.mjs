// (3/12/2026, capítulo de esfuerzo, entrega 3) FBE Esencial: «Series cerca del límite» en su revisión de la semana (punto 12)
// y, con muchas series al límite, la semana siguiente no sube en esos ejercicios (punto 13, apagado: 'limite_semana').
//   node test/esfuerzo-esencial.test.mjs
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
const { propuestaEsencial, frenoLimite, notaLimite, LIMITE_SEMANA } = await import('../web/src/logica/esencial-motor.js');
const { seriesCercaDelLimite, revisionDe, explicar } = await import('../web/src/logica/esencial-porque.js');
const { APAGADO } = await import('../web/src/logica/esencial-respuestas.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const S = (...rpes) => rpes.map((rpe) => ({ kg: 40, reps: 10, rpe }));
const H = (nombre, hecho, mas = {}) => ({ nombre, hecho, antes: { series: hecho.length }, tipo: 'mantener', frenos: [], ...mas });

console.log('Series cerca del límite (punto 12)');
let c = seriesCercaDelLimite([H('Prensa', S(8, 8, 9)), H('Curl de bíceps', S(7, 7.5)), H('Remo en máquina', S(9, 10))]);
check(c.cerca === 7 && c.total === 7 && c.texto === 'Series cerca del límite: 7 de 7.' && !c.donde.length, 'todas con tres o menos de margen: solo la cuenta');
c = seriesCercaDelLimite([H('Prensa', S(5, 6, 6)), H('Curl de bíceps', S(6, 6)), H('Remo en máquina', S(8, 9)), H('Jalón al pecho', S(6, 8))]);
check(c.cerca === 3 && c.total === 9 && c.texto === 'Series cerca del límite: 3 de 9. En prensa, curl de bíceps y jalón al pecho te quedaste lejos: la semana que viene, aprieta un poco más ahí.',
  'menos de la mitad: dice dónde se quedó lejos (los ejercicios con la mitad o más de sus series lejos)');
c = seriesCercaDelLimite([H('Prensa', S(6, 8, 8)), H('Curl de bíceps', S(6, 8))]);
check(c.cerca === 3 && c.total === 5 && c.texto === 'Series cerca del límite: 3 de 5.', 'la mitad o más cerca: sin el consejo');
check(seriesCercaDelLimite([H('Prensa', S(null, null))]) === null && seriesCercaDelLimite([H('Plancha', [{ reps: 40, rpe: 9 }], { por_tiempo: true })]) === null && seriesCercaDelLimite([]) === null
  && seriesCercaDelLimite([H('Prensa', S(8, null, null))]).total === 1, 'solo cuentan las series con el esfuerzo apuntado; la plancha, no');
const porque = [H('Prensa', S(5, 6, 6)), H('Curl de bíceps', S(8, 9))];
check(revisionDe({ tipo: 'siguiente', semana: 'normal', hechas: 2, total: 2, porque }).limite === 'Series cerca del límite: 2 de 5. En prensa te quedaste lejos: la semana que viene, aprieta un poco más ahí.'
  && revisionDe({ tipo: 'siguiente', semana: 'descarga', hechas: 2, total: 2, porque }).limite === null && revisionDe({ tipo: 'novato', semana: 'normal', hechas: 2, total: 2, porque }).limite === null
  && revisionDe({ tipo: 'primera', semana: 'normal', porque }).limite === null, 'en la revisión, solo en una semana normal de quien ya progresa (ni descarga, ni novato, ni primera semana)');

console.log('\nDemasiadas series al límite (punto 13): la regla');
const ejs = { s: { nombre: 'Sentadilla', tipo: ['basico'] }, c: { nombre: 'Curl', tipo: ['aislamiento'] }, r: { nombre: 'Remo en máquina', tipo: ['multiarticular'] }, p: { nombre: 'Plancha', tipo: ['aislamiento'], por_tiempo: true } };
const P = [{ id: 'ps', ejercicio_id: 's' }, { id: 'pc', ejercicio_id: 'c' }, { id: 'pr', ejercicio_id: 'r' }, { id: 'pp', ejercicio_id: 'p' }];
const F = (hechas, referencias = []) => frenoLimite({ pautas: P, hechas, ejercicios: ejs, referencias });
let f = F({ ps: S(8, 8, 8), pc: S(10, 10, 10), pr: S(8, 8, 8), pp: [{ reps: 40, rpe: 10 }] });
check(LIMITE_SEMANA.rpe === 10 && f.total === 9 && f.limite === 3 && [...f.frena].join() === 'pc', 'un tercio de las series al límite: no sube donde llegó (la plancha no cuenta)');
f = F({ ps: S(8, 8, 8), pc: S(9, 10, 10), pr: S(8, 8, 8, 8) });
check(f.limite === 2 && f.total === 10 && !f.frena.size, 'menos de un tercio, y en un ejercicio pequeño: nada');
f = F({ ps: S(8, 10, 10), pc: S(9, 9, 9), pr: S(8, 8, 8, 8) });
check([...f.frena].join() === 'ps', 'dos al límite en un ejercicio grande: no sube en ese, aunque sean pocas en total');
f = F({ ps: S(8, 8, 10), pc: S(9, 9, 9), pr: S(8, 8, 8, 8) });
check(!f.frena.size, 'una sola en un grande: nada');
f = F({ ps: S(8, 8, 8), pc: S(9, 9, 10), pr: S(9, 10, 10) }, ['pc']);
check(f.limite === 2 && !f.frena.size && [...F({ ps: S(8, 8, 8), pc: S(9, 9, 10), pr: S(9, 10, 10) }).frena].sort().join() === 'pc,pr', 'su serie de referencia no cuenta');
check(F({ ps: S(9.5, 9.5, 9.5), pc: S(9.5, 9.5), pr: S(9, 9) }).limite === 0 && notaLimite(['Prensa', 'Curl de bíceps']) === 'La semana pasada llevaste muchas series al límite: esta no subo en prensa y curl de bíceps, para que recuperes.',
  'un 9,5 no es el límite; y la frase, la aprobada (dicha desde la semana nueva)');
check(!APAGADO.has('limite_semana') && explicar({ nombre: 'Prensa', tipo: 'mantener', frenos: ['limite_semana'], hecho: S(10, 10), antes: { kg: 40, min: 8, max: 12, series: 2 }, despues: { kg: 40, min: 8, max: 12, series: 2 } }).texto === 'La semana pasada llevaste muchas series al límite: esta no subo aquí, para que recuperes.',
  'encendido (Pelayo, 16/12); y su «¿Por qué?»');

console.log('\nEn el motor, con la semana de Tomás');
const hoy = hoyISO();
const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoy, { esencial: true }), persistir: false });
const api = crearApi(bd);
await bd.auth.entrar('tomas@fbe.demo', 'demo');
const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];
const pr = await api.programa(yo.id);
const antes = await api.bloqueCompleto(pr.bloque.id);
const kgDeAntes = {};
for (const ps of Object.values(antes.pautas)) for (const p of ps) for (const x of antes.series[p.id] || []) if (Number(x.kg) > 0) kgDeAntes[p.ejercicio_id] = Number(x.kg);
// su semana, hecha entera en el tope del rango: las primeras series, con dos de margen; la última de cada ejercicio, sin que le saliera otra (un 10)
for (const s of pr.sesiones[pr.actual.id] || []) {
  const d = await api.sesion(s.id, yo.id);
  for (const e of d.ejercicios) for (let n = 1; n <= e.series; n++) await api.guardarSerie({ sesion_ejercicio_id: e.id, numero: n, kg: e.ejercicio.por_tiempo ? null : kgDeAntes[e.ejercicio_id] ?? 20, reps: e.reps_max, rpe: e.ejercicio.por_tiempo ? null : n === e.series ? 10 : 8 }, yo.id);
  await api.marcarSesion(s.id, { completada: true, fecha_realizada: hoy });
}
const d = await api.bloqueCompleto(pr.bloque.id);
const pautas = Object.values(d.pautas).flat().filter((p) => (d.sesiones[pr.actual.id] || []).some((s) => s.id === p.sesion_id));
const ejercicios = Object.fromEntries((await api.ejerciciosPorIds([...new Set(Object.values(d.pautas).flat().map((p) => p.ejercicio_id))])).map((e) => [e.id, e]));
const con = (extras) => propuestaEsencial({ d, base: pr.actual, tipo: 'siguiente', ejercicios, atleta: yo, hoy: sumarDias(pr.actual.fecha_inicio, 7), extras });
const nuevas = (r) => r.sesiones.flatMap((s) => s.pautas);
const sube = (r) => pautas.filter((p) => !ejercicios[p.ejercicio_id].por_tiempo).filter((p) => {
  const n = nuevas(r).find((x) => x.ejercicio_id === p.ejercicio_id);
  const maxKg = (x) => Math.max(Number(x.carga_sugerida_kg) || 0, ...(x.series_detalle || []).map((y) => Number(y.kg) || 0));
  const hecho = Math.max(0, ...(d.series[p.id] || []).map((y) => Number(y.kg) || 0));
  return n && (maxKg(n) > Math.max(maxKg(p), hecho) || Number(n.series) > Number(p.series));
}).length;
const r0 = con(null), r1 = con({ limiteSemana: true });
if (process.env.DBG) { console.log(sube(r0), sube(r1), r0.nota, '||', r1.nota); console.log(JSON.stringify(r1.porque.map((x) => [x.nombre, x.frenos]))); }
check(sube(r0) > 0 && !/al límite/.test(r0.nota || '') && !r0.porque.some((x) => x.frenos.includes('limite_semana')), 'con la regla apagada, como siempre: las series que iban con margen suben');
check(sube(r1) === 0 && /La semana pasada llevaste muchas series al límite: esta no subo en .+, para que recuperes\./.test(r1.nota || '') && r1.porque.some((x) => x.frenos.includes('limite_semana')),
  'encendida: no sube en ninguno de esos ejercicios y lo dice en la nota y en el «¿Por qué?»');
const baja = pautas.filter((p) => !ejercicios[p.ejercicio_id].por_tiempo).filter((p) => {
  const n = nuevas(r1).find((x) => x.ejercicio_id === p.ejercicio_id);
  const hecho = Math.max(0, ...(d.series[p.id] || []).map((y) => Number(y.kg) || 0));
  return n && [Number(n.carga_sugerida_kg) || null, ...(n.series_detalle || []).map((y) => Number(y.kg) || null)].some((k) => k != null && k < hecho);
}).length;
check(baja === 0, 'y a nadie se le baja el peso por esto: se queda en lo que movió');
check(r1.porque.filter((x) => x.por_tiempo).every((x) => !x.frenos.includes('limite_semana')), 'la plancha sigue con su regla');

console.log('\nLa sesión corta (punto 14)');
const { LINEA_CORTA } = await import('../web/src/logica/sesion-corta.js');
const { readFileSync } = await import('node:fs');
check(LINEA_CORTA === 'Con poco tiempo, que te sobre solo una en máquinas y ejercicios pequeños.' && (readFileSync(new URL('../web/src/ui/atleta/SesionTuya.jsx', import.meta.url), 'utf8').match(/\{LINEA_CORTA\}/g) || []).length === 2,
  'su línea, al proponerla y con ella puesta');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
