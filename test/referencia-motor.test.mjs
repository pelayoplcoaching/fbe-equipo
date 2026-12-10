// (3/12/2026, capítulo de esfuerzo) El motor de FBE Esencial con una serie de referencia y la calibración (decisión D):
// la misma semana apuntada, preparada sin nada, con una serie de referencia y con su calibración.
//   node test/referencia-motor.test.mjs
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
const { propuestaEsencial } = await import('../web/src/logica/esencial-motor.js');
const { calibracionDe } = await import('../web/src/logica/calibracion.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const hoy = hoyISO();
const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoy, { esencial: true }), persistir: false });
const api = crearApi(bd);
await bd.auth.entrar('tomas@fbe.demo', 'demo');
const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];
const pr = await api.programa(yo.id);
// su semana, hecha entera: todas las series una repetición por debajo de lo de arriba y «me sobraban 2» (RPE 8): así el motor, sin más, no sube kilos
// (con los kilos que ya movía en cada ejercicio: otro peso le parecería una errata al motor)
const antes = await api.bloqueCompleto(pr.bloque.id);
const kgDeAntes = {};
for (const ps of Object.values(antes.pautas)) for (const p of ps) for (const x of antes.series[p.id] || []) if (Number(x.kg) > 0) kgDeAntes[p.ejercicio_id] = Number(x.kg);
for (const s of pr.sesiones[pr.actual.id] || []) {
  const d = await api.sesion(s.id, yo.id);
  for (const e of d.ejercicios) for (let n = 1; n <= e.series; n++) await api.guardarSerie({ sesion_ejercicio_id: e.id, numero: n, kg: e.ejercicio.por_tiempo ? null : kgDeAntes[e.ejercicio_id] ?? 20, reps: e.ejercicio.por_tiempo ? e.reps_max : e.reps_max - 1, rpe: e.ejercicio.por_tiempo ? null : 8 }, yo.id);
  await api.marcarSesion(s.id, { completada: true, fecha_realizada: hoy });
}
const d = await api.bloqueCompleto(pr.bloque.id);
const pautas = Object.values(d.pautas).flat().filter((p) => (d.sesiones[pr.actual.id] || []).some((s) => s.id === p.sesion_id));
const ejercicios = Object.fromEntries((await api.ejerciciosPorIds([...new Set(Object.values(d.pautas).flat().map((p) => p.ejercicio_id))])).map((e) => [e.id, e]));
const con = (extras) => propuestaEsencial({ d, base: pr.actual, tipo: 'siguiente', ejercicios, atleta: yo, hoy: sumarDias(pr.actual.fecha_inicio, 7), extras });
const kgDe = (r, ejId) => r.sesiones.flatMap((s) => s.pautas).find((p) => p.ejercicio_id === ejId)?.carga_sugerida_kg ?? null;
const maquina = pautas.find((p) => !ejercicios[p.ejercicio_id].por_tiempo && /máquina|prensa|jalón/i.test(ejercicios[p.ejercicio_id].nombre));
const otro = pautas.find((p) => !ejercicios[p.ejercicio_id].por_tiempo && p.ejercicio_id !== maquina.ejercicio_id);
const R = (mas) => ({ sesion_ejercicio_id: maquina.id, numero: maquina.series, usuales: maquina.reps_max - 1, real: 2, dicho: 2, subir: null, fecha: hoy, ...mas });

const r0 = con(null);
if (process.env.DBG) { console.log(JSON.stringify(r0.sesiones[0].pautas[0]).slice(0, 400)); console.log(JSON.stringify(r0.porque?.[0]).slice(0, 600)); console.log(r0.semana, r0.nota); }
const k0 = kgDe(r0, maquina.ejercicio_id), o0 = kgDe(r0, otro.ejercicio_id);
console.log(`Sin nada: ${ejercicios[maquina.ejercicio_id].nombre}, ${k0} kg; ${ejercicios[otro.ejercicio_id].nombre}, ${o0} kg`);
check(r0.sesiones.length > 0 && k0 != null, 'la semana se prepara como siempre');
check(JSON.stringify(con({ referencia: { referencias: [], calibracion: null } }).sesiones) === JSON.stringify(r0.sesiones), 'sin series de referencia, igual');
check(JSON.stringify(con({ referencia: { referencias: [R({ real: 2 })], calibracion: calibracionDe([{ fecha: hoy, real: 2, dicho: 2 }]) } }).sesiones) === JSON.stringify(r0.sesiones), 'calculando bien, igual');

const mucho = con({ referencia: { referencias: [R({ real: 7 })], calibracion: null } });
const k1 = kgDe(mucho, maquina.ejercicio_id);
check(k1 > k0 && k1 <= k0 * 1.1 + 5 && kgDe(mucho, otro.ejercicio_id) === o0, `le sobraban 7, no 2: sube el peso de ese ejercicio, con sus topes (${k0} → ${k1} kg), y los demás, igual`);

// el «¿Por qué?» de ese ejercicio lo cuenta
const { explicar } = await import('../web/src/logica/esencial-porque.js');
const hDe = (r) => r.porque.find((h) => h.ejercicio_id === maquina.ejercicio_id && h.referencia);
check(hDe(mucho)?.referencia.real === 7 && /en tu serie de referencia te sobraban 7, no 2\./.test(explicar(hDe(mucho))?.texto || '') && /^Sube a /.test(explicar(hDe(mucho))?.corto || ''),
  `y su «¿Por qué?» lo dice: «${explicar(hDe(mucho))?.texto}»`);
check(!r0.porque.some((h) => h.referencia) && !/serie de referencia/.test(r0.porque.map((h) => explicar(h)?.texto || '').join(' ')), 'sin serie de referencia, el «¿Por qué?» no la nombra');

const justo = con({ referencia: { referencias: [R({ real: 0 })], calibracion: null } });
check(/^Vas más justo de lo que apuntas\. Esta semana no subimos en /.test(explicar(hDe(justo))?.texto || ''), `iba más justo: su «¿Por qué?», con la frase del resultado («${explicar(hDe(justo))?.texto}»)`);
check(kgDe(justo, maquina.ejercicio_id) <= k0, `iba más justo de lo que apuntaba: ahí no sube (${k0} → ${kgDe(justo, maquina.ejercicio_id)} kg)`);

const cal = con({ referencia: { referencias: [R({ real: 7 })], calibracion: calibracionDe([{ fecha: hoy, real: 7, dicho: 2 }]) } });
const o1 = kgDe(cal, otro.ejercicio_id);
const cambia = cal.porque.filter((f, i) => JSON.stringify([f.tipo, f.despues]) !== JSON.stringify([mucho.porque[i]?.tipo, mucho.porque[i]?.despues])).map((f) => `${f.nombre}: ${mucho.porque.find((g) => g.ejercicio_id === f.ejercicio_id)?.tipo} → ${f.tipo}`);
console.log('  (con la calibración cambia:', cambia.join('; ') || 'nada', ')');
check(cambia.length > 0 && o1 >= o0 && kgDe(cal, maquina.ejercicio_id) >= k1, `y con su calibración (dos puntos), el resto de ejercicios se lee como más sobrado (${ejercicios[otro.ejercicio_id].nombre}: ${o0} → ${o1} kg)`);
check(cal.sesiones.flatMap((s) => s.pautas).every((p) => { const a = kgDe(r0, p.ejercicio_id); return a == null || p.carga_sugerida_kg == null || p.carga_sugerida_kg <= a * 1.1 + 5; }), 'nunca más de lo que dejan los topes de subida de siempre');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
