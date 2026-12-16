// (3/12/2026, migración 123) El árbol de FBE Esencial, semana a semana, con la app de demostración: Tomás repite lo mismo
// varias semanas y se mira qué recuerda la app de cada ejercicio, qué cambia en su semana y qué le cuenta en su revisión.
//   node test/arbol-motor.test.mjs
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
const { estadosArbol, hay123, claveAtasco } = await import('../web/src/datos/api-arbol.js');
const E = await import('../web/src/datos/api-esencial.js');
const { pasosDeSemana, enLento, ARBOL } = await import('../web/src/logica/arbol.js');
const { atascosDeSemana } = await import('../web/src/logica/seleccion.js');

// (16/12/2026) Desde que Pelayo encendió lo apagado, la serie de referencia está encendida y, con dudas sobre el esfuerzo,
// el árbol espera a su serie de referencia (lo mira test/arbol-dudas.test.mjs y, todo junto, la simulación de 12 semanas,
// test/esencial-12-semanas.test.mjs). Esta prueba mira la escalera sola: la serie de referencia, apagada aquí.
const { APAGADO: APAGADO_AQUI } = await import('../web/src/logica/esencial-respuestas.js');
APAGADO_AQUI.add('referencia');
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

// (las sesiones no pueden ser de después de hoy: la demostración empieza trece semanas atrás)
const hoy0 = sumarDias(hoyISO(), -91);
const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoy0, { esencial: true }), persistir: false });
const api = crearApi(bd);
await bd.auth.entrar('tomas@fbe.demo', 'demo');
const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];
check(await hay123(bd), 'la demostración lleva la 123');

const kgFijo = {}, repsFijo = {};
const ultima = async () => { const pr = await api.programa(yo.id); return { pr, w: [...pr.semanas].sort((a, b) => b.numero - a.numero || String(b.fecha_inicio).localeCompare(String(a.fecha_inicio)))[0] }; };
// Hace la semana entera: siempre los mismos kilos y repeticiones, sin margen (mas: { [ejercicio_id]: repeticiones de más })
async function semana(mas = {}) {
  const { pr, w } = await ultima();
  const pautas = [];
  for (const s of pr.sesiones[w.id] || []) {
    const d = await api.sesion(s.id, yo.id);
    for (const e of d.ejercicios) {
      if (!(e.ejercicio_id in kgFijo)) { kgFijo[e.ejercicio_id] = e.ejercicio.por_tiempo ? null : Number(e.carga_sugerida_kg) || 20; repsFijo[e.ejercicio_id] = e.ejercicio.por_tiempo ? 30 : e.reps_min; }
      pautas.push(e);
      for (let n = 1; n <= e.series; n++) await api.guardarSerie({ sesion_ejercicio_id: e.id, numero: n, kg: kgFijo[e.ejercicio_id], reps: repsFijo[e.ejercicio_id] + (mas[e.ejercicio_id] || 0), rpe: e.ejercicio.por_tiempo ? null : 10 }, yo.id);
    }
    await api.marcarSesion(s.id, { completada: true, fecha_realizada: sumarDias(w.fecha_inicio, 1) });
  }
  const hoy = sumarDias(w.fecha_inicio, 7);
  const r = await api.prepararSemanaEsencial(yo.id, { hoy });
  return { w, hoy, r, pautas, estados: await estadosArbol(bd, yo.id, 'atasco') };
}
const peld = (est) => Object.values(est).map((x) => x.peldano).sort().join('');

console.log('\nLas primeras semanas iguales');
let s = await semana();            // (su última semana de «Primeras 4 semanas»)
s = await semana(); s = await semana();
check(Object.keys(s.estados).length === 0, 'con dos semanas iguales en su rutina, el árbol aún no recuerda nada');
s = await semana();
const porTiempo = s.pautas.filter((p) => p.ejercicio.por_tiempo).map((p) => p.ejercicio_id);
const conPeso = [...new Set(s.pautas.filter((p) => !p.ejercicio.por_tiempo).map((p) => p.ejercicio_id))];
if (process.env.DBG) console.log(s.estados, porTiempo, conPeso.length);
check(porTiempo.length > 0 && porTiempo.every((id) => s.estados[claveAtasco(id)]?.peldano === 3), 'a la tercera, lo que va por tiempo va directo a su bajada (no se puede bajar despacio una plancha)');

console.log('\nBajar más despacio (dos semanas)');
s = await semana();
const lunes1 = s.hoy;
const enUno = conPeso.filter((id) => s.estados[claveAtasco(id)]?.peldano === 1);
check(enUno.length >= 3 && enUno.every((id) => s.estados[claveAtasco(id)].desde === lunes1 && s.estados[claveAtasco(id)].marca?.kg === kgFijo[id] && s.estados[claveAtasco(id)].marca.reps % repsFijo[id] === 0), 'los de peso atascados entran en su primer peldaño, con la marca con la que se atascaron (su peso más alto y las repeticiones sumadas con él)');
let { pr, w } = await ultima();
let nuevas = [];
for (const x of pr.sesiones[w.id] || []) nuevas.push(...(await api.sesion(x.id, yo.id)).ejercicios);
const igualQue = (id) => { const a = s.pautas.find((p) => p.ejercicio_id === id), b = nuevas.find((p) => p.ejercicio_id === id); return a && b && Number(a.series) === Number(b.series) && Number(a.carga_sugerida_kg || 0) === Number(b.carga_sugerida_kg || 0); };
check(enUno.every(igualQue), 'su semana viene con el mismo peso y las mismas series: lo que cambia es cómo baja');
let rev = await E.revision(api, bd, yo.id, { hoy: lunes1 });
let tarjetas = pasosDeSemana(rev.porque);
if (process.env.DBG) console.log(rev.nota, tarjetas);
check(tarjetas.length === enUno.length && tarjetas.every((t) => t.paso === 'lento' && /^Llevas tres semanas igual en .+\. Estas dos semanas, mismo peso y mismas repeticiones/.test(t.texto)), 'su revisión trae una tarjeta por ejercicio, con la frase aprobada');
check(atascosDeSemana(rev.porque).cambiar.length === 0, 'y no le propone cambiar ninguno todavía');
check(/baja más despacio/.test(rev.nota || ''), 'la nota de la semana también lo dice');
check(enUno.every((id) => enLento(s.estados[claveAtasco(id)], sumarDias(lunes1, 2)) && enLento(s.estados[claveAtasco(id)], sumarDias(lunes1, 9)) && !enLento(s.estados[claveAtasco(id)], sumarDias(lunes1, 14))), 'en la sesión, su nota sale esas dos semanas');

console.log('\nSi supera su marca, se acabó');
const libre = enUno[0];
s = await semana({ [libre]: 1 });
check(!s.estados[claveAtasco(libre)] && enUno.slice(1).every((id) => s.estados[claveAtasco(id)]?.peldano === 1 && s.estados[claveAtasco(id)].desde === lunes1), 'el que hace una repetición más sale del árbol; los demás siguen en su segunda semana');
rev = await E.revision(api, bd, yo.id, { hoy: s.hoy });
check(pasosDeSemana(rev.porque).length === 0, 'la segunda semana no repite la tarjeta');
repsFijo[libre] += 1;

console.log('\nPasadas sus dos semanas: la bajada (la serie de más sale apagada y, además, no toca en sus primeras 12 semanas)');
s = await semana();
const enTres = enUno.slice(1).filter((id) => s.estados[claveAtasco(id)]?.peldano === 3);
check(enTres.length === enUno.length - 1 && enTres.every((id) => s.estados[claveAtasco(id)].desde === s.hoy), 'pasan a la bajada del 10 %');
({ pr, w } = await ultima());
nuevas = [];
for (const x of pr.sesiones[w.id] || []) nuevas.push(...(await api.sesion(x.id, yo.id)).ejercicios);
check(enTres.some((id) => { const b = nuevas.find((p) => p.ejercicio_id === id); return b && Number(b.carga_sugerida_kg) > 0 && Number(b.carga_sugerida_kg) < kgFijo[id]; }), 'y su semana trae menos peso en ellos');
rev = await E.revision(api, bd, yo.id, { hoy: s.hoy });
check(atascosDeSemana(rev.porque).cambiar.length === 0 && pasosDeSemana(rev.porque).length === 0, 'con el árbol, la bajada ya no propone cambiar el ejercicio');
check(ARBOL.minSemanasCambio === 8, 'el cambio, no antes de ocho semanas con ese ejercicio');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
