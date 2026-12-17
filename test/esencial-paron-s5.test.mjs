// FBE Esencial: la semana 5 tras un parón (Pelayo, 17/12/2026: «de sus marcas, con la rebaja»). Antes, quien abría la app
// por primera vez en su semana 5 llevando dos semanas o más sin entrenar la recibía sin kilos (la vuelta partía de una
// semana de marcas que no lleva kilos puestos). Ahora sale de lo que movió en sus marcas con la escala de la vuelta de FBE
// Esencial (desde 2 semanas, una serie menos y un 10 % menos; desde más de 4, un 20 % menos) y la revisión lo cuenta.
// Con la demo (Tomás) y el reloj movido: el miércoles de esta semana (lo de siempre), +12 días y +26 días.
let desfase = 0;
{
  const RealDate = Date;
  globalThis.Date = class extends RealDate {
    constructor(...a) { if (a.length === 0) super(RealDate.now() + desfase); else super(...a); }
    static now() { return RealDate.now() + desfase; }
  };
}
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const { hoyISO } = await import('../web/src/logica/fechas.js');
const datos = await import('../web/src/datos/api-esencial.js');
const { revisionDe } = await import('../web/src/logica/esencial-porque.js');
const { proponerSemana } = await import('../web/src/logica/motor/index.js');
const { semanaDesdePropuesta } = await import('../web/src/logica/esencial-semana.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const miercoles = (2 - ((new Date().getDay() + 6) % 7)) * 864e5;

async function semana5(extraDias) {
  desfase = miercoles;
  const creada = hoyISO();
  const bd = crearBackendMemoria({ semilla: () => semillaDemo(creada, { esencial: true }), persistir: false });
  const api = crearApi(bd);
  await bd.auth.entrar('tomas@fbe.demo', 'demo');
  const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];
  desfase = miercoles + extraDias * 864e5;
  const r = await api.prepararSemanaEsencial(yo.id);
  const pr = await api.programa(yo.id);
  const s = await api.sesion(pr.sesiones[pr.actual.id][0].id, yo.id);
  const ej = Object.fromEntries(s.ejercicios.map((e) => [e.ejercicio.nombre, { kg: e.carga_sugerida_kg == null ? null : Number(e.carga_sugerida_kg), series: e.series }]));
  const rev = await datos.revision(api, bd, yo.id);
  return { r, ej, rev, v: revisionDe(rev) };
}

console.log('La semana 5, lo de siempre (sin parón)');
const a = await semana5(0);
check(a.r?.tipo === 'novato' && a.ej['Prensa de piernas'].kg === 85 && a.ej['Jalón al pecho'].kg === 40 && a.ej['Prensa de piernas'].series === 3 && a.ej['Press de pecho en máquina'].series === 3,
  'con los kilos de sus marcas (prensa 85, jalón 40) y las series de la plantilla (3)');
check(a.v.titulo === 'Tu plan desde hoy sale de tus marcas' && !a.v.otras.some((f) => /sin entrenar/.test(f.texto)), 'y la revisión no habla de ninguna vuelta');

console.log('\nTras más de dos semanas sin entrenar (+12 días)');
const b = await semana5(12);
check(b.ej['Prensa de piernas'].kg === 77.5 && b.ej['Jalón al pecho'].kg === 35 && b.ej['Peso muerto rumano con mancuernas'].kg === 15,
  `sale de sus marcas con un 10 % menos, redondeado a su salto (prensa ${b.ej['Prensa de piernas'].kg}, jalón ${b.ej['Jalón al pecho'].kg})`);
check(['Prensa de piernas', 'Peso muerto rumano con mancuernas', 'Press de pecho en máquina', 'Jalón al pecho'].every((n) => b.ej[n].series === 2) && b.ej['Plancha abdominal'].series === 2,
  'una serie menos que la plantilla en los cuatro con kilos (3 → 2); la plancha, como su plantilla');
const prensa = b.v.otras.find((f) => f.nombre === 'Prensa de piernas');
check(prensa?.corto === 'Sales con 77,5 kg' && /semana de marcas \(85 kg\), con algo menos de peso y una serie menos porque vuelves después de unos días sin entrenar/.test(prensa.texto),
  `la revisión lo cuenta: «${prensa?.texto}»`);
check(b.rev.porque.every((f) => !f.sin_motivo), 'y todo lo que cuenta casa con lo que tiene delante');

console.log('\nTras más de cuatro semanas sin entrenar (+26 días)');
const c = await semana5(26);
check(c.ej['Prensa de piernas'].kg === 67.5 && c.ej['Jalón al pecho'].kg === 32.5 && c.ej['Prensa de piernas'].series === 2,
  `un 20 % menos y una serie menos (prensa ${c.ej['Prensa de piernas'].kg}, jalón ${c.ej['Jalón al pecho'].kg})`);

console.log('\nEl motor: la vuelta de una pauta sin kilos');
const pautas = [{ id: 'p1', sesion_id: 's1', ejercicio_id: 'e1', orden: 1, series: 3, reps_min: 10, reps_max: 12, rir_objetivo: 2, carga_sugerida_kg: null }];
const sesiones = [{ id: 's1', orden: 1, completada: true }];
const series = { p1: [1, 2, 3].map((n) => ({ numero: n, kg: 60, reps: 12, rpe: 8 })) };
const ejercicios = { e1: { id: 'e1', nombre: 'Prensa de piernas', tipo: ['multiarticular'] } };
const prop = (modalidad) => proponerSemana({ pautas, sesiones, series, ejercicios, atleta: { nivel: 'novato', modalidad }, contexto: { diasSinEntrenar: 20 } }).filas[0];
const suya = prop('por_su_cuenta'), coach = prop(null);
check(suya.tipo === 'vuelta' && suya.propuesta.carga_sugerida_kg > 0 && suya.propuesta.carga_sugerida_kg < 60 && suya.propuesta.series === 2,
  `por su cuenta: parte de lo que movió (60 kg → ${suya.propuesta.carga_sugerida_kg} kg, 2 series)`);
check(coach.tipo === 'vuelta' && coach.propuesta.carga_sugerida_kg == null, 'con seguimiento, como siempre (sin kilos en la pauta, sin kilos en la vuelta: los pone Pelayo)');
const s5 = semanaDesdePropuesta({ sesiones: [{ id: 's1', orden: 1, nombre: 'Día 1' }], pautas: { s1: pautas }, pares: { p1: suya }, soloKilos: true, ejercicios });
check(s5[0].pautas[0].carga_sugerida_kg === suya.propuesta.carga_sugerida_kg && s5[0].pautas[0].series === 3 && s5[0].pautas[0].quitar_series === 1,
  'en la semana 5 solo toma los kilos y dice cuántas series quitar a la plantilla (las quita la base)');
const normal = semanaDesdePropuesta({ sesiones: [{ id: 's1', orden: 1, nombre: 'Día 1' }], pautas: { s1: pautas }, pares: { p1: { ...suya, tipo: 'subir' } }, soloKilos: true, ejercicios });
check(!('quitar_series' in normal[0].pautas[0]), 'sin vuelta, no quita nada');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
