// (1/1/2027) «Borradores de todos» contra la base (la de la demo): a quién le falta la semana y por qué a alguno no se le prepara, el
// borrador de la semana 2 de un bloque nuevo (serie a serie, con la escalera entera), y que nunca publica ni pisa lo del coach.
//   node test/borradores-semana.test.mjs
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { leerBorradores, prepararBorrador, prepararTodos } from '../web/src/datos/borradores-semana.js';
import { semanasDelAtleta, textoCuenta, contar, queMirar } from '../web/src/logica/borradores-semana.js';
import { propuestaPara, vieneMarcado, vistasDe, leerRegistro } from '../web/src/logica/motor/index.js';
import { sumarDias } from '../web/src/logica/fechas.js';
import { pesosPorEjercicio } from '../web/src/datos/pesos-atleta.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const D0 = Date, corre = D0.parse('2027-01-09T10:00:00+01:00') - D0.now();
globalThis.Date = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + corre); } static now() { return D0.now() + corre; } };
const SAB = '2027-01-09', LUN = '2027-01-04', PROX = '2027-01-11';
const bd = crearBackendMemoria({ semilla: () => semillaDemo(SAB), persistir: false }), api = crearApi(bd), ctx = { api, backend: bd };
await bd.auth.entrar('pelayo@fbe.demo', 'demo');
// (los de la demo, fuera: aquí solo los de esta prueba)
for (const a of await bd.select('atletas', {})) await bd.update('atletas', { estado: 'baja' }, { eq: { id: a.id } });
const lib = await api.biblioteca();
const ej = (f) => lib.find(f) || (() => { throw new Error('falta un ejercicio en la demo'); })();
const ext = ej((e) => /extensi/i.test(e.nombre) && e.grupos_musculares?.[0] === 'cuadriceps'), lat = ej((e) => e.grupos_musculares?.[0] === 'deltoides' && (e.tipo || []).includes('aislamiento')), sen = ej((e) => e.grupos_musculares?.[0] === 'cuadriceps' && (e.tipo || []).includes('basico'));
const ACC = [10, 12, 15].map((reps) => ({ reps, rpe: 8 })), BAS = [6, 8, 8].map((reps) => ({ reps, rpe: 7 }));
// Un atleta con su bloque de 16 semanas (las demás, vacías) y la primera publicada, con dos sesiones
async function atleta(nombre, { hechas = 2, extra = {}, semanas = 16, lunes = LUN, rpe = 8 } = {}) {
  const [a] = await bd.insert('atletas', [{ nombre, estado: 'activo', nivel: 'intermedio', ...extra }]);
  const [bl] = await bd.insert('bloques', [{ atleta_id: a.id, es_plantilla: false, numero: 1, nombre: 'Bloque de enero', estado: 'activo', fecha_inicio: lunes }]);
  const ws = [];
  for (let n = 1; n <= semanas; n++) ws.push((await bd.insert('semanas', [{ bloque_id: bl.id, numero: n, fecha_inicio: sumarDias(lunes, (n - 1) * 7), programacion: n === 1 ? 'programada' : 'en_programacion', nota_coach: n === 1 ? 'Primera semana' : null }]))[0]);
  for (let s = 1; s <= 2; s++) {
    const [ses] = await bd.insert('sesiones', [{ semana_id: ws[0].id, orden: s, nombre: `Día ${s}`, tipo: 'fuerza', ...(s <= hechas ? { completada: true, fecha_realizada: sumarDias(lunes, s) } : {}) }]);
    for (const [i, [e, det, kgs]] of [[sen, BAS, [80, 72.5, 70]], [s === 1 ? ext : lat, ACC, [60, 55, 50]]].entries()) {
      if (s === 2 && e === sen) continue;
      const [p] = await bd.insert('sesion_ejercicios', [{ sesion_id: ses.id, ejercicio_id: e.id, orden: i + 1, prioridad: i ? 'media' : 'alta', series: 3, reps_min: det[0].reps, reps_max: det[2].reps, rpe_objetivo: det[0].rpe, series_detalle: det }]);
      if (s <= hechas) await bd.insert('series', det.map((x, k) => ({ sesion_ejercicio_id: p.id, numero: k + 1, kg: kgs[k], reps: x.reps, rpe: e === sen ? 7 : rpe, confirmada: true })));
    }
  }
  return { ...a, bloque: bl, ws };
}
const A = {
  ana: await atleta('Aida Prueba'), a_medias: await atleta('Berta Prueba', { hechas: 1 }), nada: await atleta('Celia Prueba', { hechas: 0 }), tuya: await atleta('Dario Prueba'),
  acaba: await atleta('Elsa Prueba', { semanas: 1 }), pausa: await atleta('Fidel Prueba'), psc: await atleta('Gala Prueba', { extra: { modalidad: 'por_su_cuenta' } }), copia: await atleta('Hugo Prueba'),
  publicada: await atleta('Iria Prueba'), nuevo: await atleta('Julio Prueba', { semanas: 1 }), fijo: await atleta('Kika Prueba'), futuro: await atleta('Lola Prueba', { hechas: 0, lunes: PROX }),
};
await bd.insert('pausas', [{ atleta_id: A.pausa.id, desde: PROX, hasta: sumarDias(PROX, 6), motivo: 'vacaciones' }]);
await bd.update('semanas', { programacion: 'programada' }, { eq: { id: A.publicada.ws[1].id } });
await api.copiarSemana(A.tuya.ws[0].id, { bloque_id: A.tuya.bloque.id, numero: 2, destinoId: A.tuya.ws[1].id });
await api.copiarSemana(A.copia.ws[0].id, { bloque_id: A.copia.bloque.id, numero: 2, destinoId: A.copia.ws[1].id });
const pautasDe = async (w) => { const ss = await bd.select('sesiones', { eq: { semana_id: w.id }, order: [['orden', 'asc']] }); return ss.length ? (await bd.select('sesion_ejercicios', { in: { sesion_id: ss.map((x) => x.id) }, order: [['orden', 'asc']] })).sort((x, y) => ss.findIndex((s) => s.id === x.sesion_id) - ss.findIndex((s) => s.id === y.sesion_id) || x.orden - y.orden) : []; };
{ const [p] = await pautasDe(A.tuya.ws[1]); await api.guardarDetalle(p.id, [{ reps: 5, kg: 85, rpe: 8 }, { reps: 8, kg: 70, rpe: 7 }]); await api.actualizar('sesion_ejercicios', p.id, { notas_coach: 'Nota mía' }); }
const [bn] = await bd.insert('bloques', [{ atleta_id: A.nuevo.id, es_plantilla: false, numero: 2, nombre: 'El siguiente', estado: 'planificado', fecha_inicio: PROX }]);
await bd.insert('semanas', [{ bloque_id: bn.id, numero: 1, fecha_inicio: PROX, programacion: 'en_programacion' }]);
await api.guardarNotaDeEjercicio(A.fijo.id, ext.id, { nota: '', fijado: true });
await bd.insert('checkins', [{ atleta_id: A.ana.id, semana_inicio: LUN, energia: 4, recuperacion: 4 }]);

console.log('A quién le falta');
const filas = await leerBorradores(ctx, SAB);
const F = Object.fromEntries(Object.entries(A).map(([k, a]) => [k, filas.find((x) => x.atleta_id === a.id)]));
{
  check(!F.psc && !F.publicada && !F.futuro, 'ni quien va por su cuenta, ni quien ya la tiene publicada, ni quien aún no ha empezado');
  check(F.ana.estado === 'por_preparar' && F.ana.numero === 2 && F.ana.objetivo === PROX && F.ana.hechas === 2, 'quien acabó su semana: por preparar, la 2');
  check(F.a_medias.estado === 'sin_terminar' && F.a_medias.hechas === 1 && F.a_medias.total === 2, 'a quien le queda una sesión y es sábado: aún no');
  check(F.nada.estado === 'sin_terminar' && F.nada.hechas === 0 && F.acaba.estado === 'acaba' && F.pausa.estado === 'pausa', 'sin nada hecho, con el bloque acabado o en pausa: se dice');
  check(F.nuevo.estado === 'bloque_nuevo' && F.nuevo.bloque_id === bn.id, 'con un bloque nuevo en borrador para ese lunes, se abre ese');
  const lunes = (await leerBorradores(ctx, PROX)).find((x) => x.atleta_id === A.a_medias.id);
  check(lunes.falta === 'esta' && lunes.estado === 'por_preparar' && lunes.objetivo === PROX, 'el lunes, la semana ya ha acabado: se le prepara con lo que hizo');
  check((await leerBorradores(ctx, PROX)).find((x) => x.atleta_id === A.nada.id).estado === 'nada_hecho' && (await prepararBorrador(ctx, F.nada, { hoy: SAB, ejercicios: {} })).estado === 'sin_terminar', 'quien no hizo nada: no hay de dónde partir');
  check((await leerBorradores(ctx, '2027-01-15')).find((x) => x.atleta_id === A.ana.id).estado === 'esta_vacia', 'un viernes, sin publicar la que corre: no se prepara la de después a ciegas');
  const w = semanasDelAtleta({ semanas: A.ana.ws, falta: 'siguiente', hoy: SAB });
  check(w.base.numero === 1 && w.destino.numero === 2, 'se parte de la 1 y se prepara la 2');
}

console.log('El borrador');
const ejercicios = Object.fromEntries(lib.map((e) => [e.id, e]));
{
  const r = await prepararBorrador(ctx, F.ana, { hoy: SAB, ejercicios });
  const ps = await pautasDe(A.ana.ws[1]), s2 = (await bd.select('semanas', { eq: { id: A.ana.ws[1].id } }))[0];
  check(r.estado === 'borrador' && r.numero === 2 && ps.length === 3 && s2.programacion === 'en_programacion', 'la semana 2, con sus ejercicios y sin publicar');
  const t = (p) => p.series_detalle.map((x) => `${x.kg}x${x.reps}`).join(' ');
  check(t(ps[1]) === '60x11 55x13 50x16' && ps[1].reps_min === 11 && ps[1].reps_max === 16, `el accesorio: una más en las tres, con sus kilos (${t(ps[1])})`);
  check(ps[0].series_detalle.every((x) => x.kg > 0) && ps[0].series_detalle[0].kg === 82.5, `el básico, con sus reglas (${t(ps[0])})`);
  check(ps.every((p) => p.series_detalle.every((x) => x.rpe != null)), 'y cada serie con su RPE');
  const reg = leerRegistro(s2.propuesta_motor);
  check(reg && reg.base === A.ana.ws[0].id && reg.filas.every((x) => x.d === 'aplicada') && igual(r.cuenta, { kilos: 1, reps: 2, series: 0, baja: 0, igual: 0 }), `queda apuntado qué propuso la app [${textoCuenta(r.cuenta)}]`);
  check(s2.nota_coach == null && r.nota === null && !r.mirar.includes('Sin check-in todavía'), 'sin nota (no se ha pedido), y con su check-in');
  check(igual(await pautasDe(A.ana.ws[0]).then((xs) => xs.map((p) => p.series_detalle)), [BAS, ACC, ACC]) && (await bd.select('sesiones', { eq: { semana_id: A.ana.ws[2].id } })).length === 0, 'la semana hecha y la 3 no se tocan');
  // Lo mismo que la hoja de «Programar según FBE» con lo que viene marcado
  const d = await api.bloqueCompleto(A.fijo.bloque.id);
  await api.prepararSemanas(A.fijo.ws[0].id, { n: 1, kg: 'igual', rpe: 0, rir: 0, reps: 0 });
  const d2 = await api.bloqueCompleto(A.fijo.bloque.id), fijos = new Set([ext.id]);
  const { r: pr, pares } = propuestaPara({ d: d2, base: d2.semanas[0], destino: d2.semanas[1], ejercicios, atleta: { nivel: 'intermedio' }, hoy: SAB });
  const vs = vistasDe(pr.filas, pares), marcan = vs.filter((v) => vieneMarcado(v, { fijos, semana: pr.semana }));
  check(d.semanas.length === 16 && pr.semana.primera && pr.filas.every((f) => f.confianza === 'baja' && f.primeraVez), 'en la semana 2 de un bloque todo tiene confianza baja solo por no tener historial');
  check(marcan.length === 2 && !marcan.some((v) => v.f.ejercicio_id === ext.id), 'y aun así viene marcado, menos lo que tiene candado');
  const rf = await prepararBorrador(ctx, F.fijo, { hoy: SAB, ejercicios });
  const pf = await pautasDe(A.fijo.ws[1]);
  check(rf.estado === 'borrador' && igual(pf[1].series_detalle, ACC) && igual(pf[2].series_detalle, marcan[1].propuesta.series_detalle) && rf.mirar.includes('Sin check-in todavía'), 'el borrador de todos aplica exactamente lo marcado, y avisa de que falta el check-in');
}

console.log('Lo que no se pisa');
{
  const r = await prepararBorrador(ctx, F.tuya, { hoy: SAB, ejercicios });
  const [p] = await pautasDe(A.tuya.ws[1]);
  check(r.estado === 'tuya' && p.notas_coach === 'Nota mía' && p.series_detalle[0].kg === 85 && (await bd.select('semanas', { eq: { id: A.tuya.ws[1].id } }))[0].propuesta_motor == null, 'una semana que ya había empezado el coach se queda como está');
  const c = await prepararBorrador(ctx, F.copia, { hoy: SAB, ejercicios, nota: true });
  const sc = (await bd.select('semanas', { eq: { id: A.copia.ws[1].id } }))[0];
  check(c.estado === 'borrador' && (await pautasDe(A.copia.ws[1])).length === 3, 'una copia sin tocar, sí: y no se duplica');
  check(/^Esta semana subes kilos en /.test(sc.nota_coach) && !/\.\./.test(sc.nota_coach) && sc.nota_coach === c.nota && sc.programacion === 'en_programacion', `con la nota, si se pide [${sc.nota_coach}]`);
  const ya = await prepararBorrador(ctx, F.copia, { hoy: SAB, ejercicios });
  check(ya.estado === 'borrador' && ya.mirar === undefined && (await leerBorradores(ctx, SAB)).find((x) => x.atleta_id === A.copia.id).estado === 'borrador', 'repetir no cambia un borrador hecho');
  await api.publicarSemana(A.copia.ws[1].id, true);
  check((await prepararBorrador(ctx, F.copia, { hoy: SAB, ejercicios })).estado === 'publicada' && !(await leerBorradores(ctx, SAB)).some((x) => x.atleta_id === A.copia.id), 'y una vez publicada, ya no sale ni se toca');
  check((await prepararBorrador(ctx, F.a_medias, { hoy: SAB, ejercicios })).estado === 'sin_terminar' && (await pautasDe(A.a_medias.ws[1])).length === 0, 'a quien no ha terminado no se le crea nada');
  await prepararTodos(ctx, [F.a_medias], { hoy: SAB });
  check((await pautasDe(A.a_medias.ws[1])).length === 0, 'ni con el botón de todos: hasta que no acabe la semana 1, no hay borrador de la 2');
}

console.log('Si algo falla');
{
  const uno = await atleta('Marco Prueba'), dos = await atleta('Nora Prueba');
  const fs = (await leerBorradores(ctx, SAB)).filter((x) => [uno.id, dos.id].includes(x.atleta_id));
  let quedan = 1, fallan = 0;
  const roto = { ...api, actualizar: async (tabla, id, c) => { if (tabla === 'sesion_ejercicios' && quedan-- <= 0 && fallan < 2) { fallan++; throw new Error('Se ha cortado'); } return api.actualizar(tabla, id, c); } };
  const visto = {};
  await prepararTodos({ api: roto, backend: bd }, fs, { hoy: SAB, alAvanzar: (id, r) => { visto[id] = r; } });
  check(visto[uno.id].estado === 'borrador' && visto[dos.id].estado === 'borrador', 'un corte a medias se repite solo y sigue por donde iba');
  const pu = await pautasDe(uno.ws[1]);
  check(pu.length === 3 && pu[1].series_detalle.map((x) => x.reps).join() === '11,13,16' && visto[uno.id].cuenta.reps === 2, 'sin duplicar ni dejar nada a medias');
  // (la copia son muchas escrituras: si se corta entre una sesión y sus ejercicios, lo que queda es nuestro, no del coach)
  const siete = await atleta('Sara Prueba'), gs7 = (await leerBorradores(ctx, SAB)).filter((x) => x.atleta_id === siete.id);
  let cortes = 2;
  const cortada = { ...bd, insert: async (tabla, f) => { if (tabla === 'sesion_ejercicios' && cortes > 0 && f[0]?.ejercicio_id === lat.id) { cortes--; throw new Error('Se ha cortado'); } return bd.insert(tabla, f); } };
  const api7 = crearApi(cortada);
  await prepararTodos({ api: api7, backend: cortada }, gs7, { hoy: SAB, alAvanzar: (id, r) => { visto[id] = r; } });
  check(visto[siete.id].estado === 'error' && (await pautasDe(siete.ws[1])).length === 2, 'si la copia se corta dos veces, se dice y queda a medias');
  await prepararTodos({ api: api7, backend: cortada }, gs7, { hoy: SAB, alAvanzar: (id, r) => { visto[id] = r; } });
  check(visto[siete.id].estado === 'borrador' && (await pautasDe(siete.ws[1])).length === 3 && (await bd.select('sesiones', { eq: { semana_id: siete.ws[1].id } })).length === 2, 'y al repetir se copia de nuevo, entera y sin duplicar');
  const ocho = await atleta('Tomas Prueba'), gs8 = (await leerBorradores(ctx, SAB)).filter((x) => x.atleta_id === ocho.id);
  cortes = 2;
  await prepararTodos({ api: api7, backend: cortada }, gs8, { hoy: SAB, alAvanzar: (id, r) => { visto[id] = r; } });
  const [mia] = await pautasDe(ocho.ws[1]);
  await api.guardarDetalle(mia.id, [{ reps: 4, kg: 90, rpe: 8 }]);
  await prepararTodos({ api: api7, backend: cortada }, gs8, { hoy: SAB, alAvanzar: (id, r) => { visto[id] = r; } });
  check(visto[ocho.id].estado === 'tuya' && (await pautasDe(ocho.ws[1]))[0].series_detalle[0].kg === 90, 'pero si entretanto has tocado esa semana a mano, no se quita nada');
  const tres = await atleta('Olga Prueba'), cuatro = await atleta('Pablo Prueba');
  const gs = (await leerBorradores(ctx, SAB)).filter((x) => [tres.id, cuatro.id].includes(x.atleta_id));
  const muerto = { ...api, prepararSemanas: async (id, x) => { if (id === tres.ws[0].id) throw new Error('No se puede'); return api.prepararSemanas(id, x); } };
  await prepararTodos({ api: muerto, backend: bd }, gs, { hoy: SAB, alAvanzar: (id, r) => { visto[id] = r; } });
  check(visto[tres.id].estado === 'error' && /No se puede/.test(visto[tres.id].error) && visto[cuatro.id].estado === 'borrador', 'uno que no se puede no corta a los demás');
  let n = 0;
  const cinco = await atleta('Quim Prueba'), seis = await atleta('Rosa Prueba');
  const hs = (await leerBorradores(ctx, SAB)).filter((x) => [cinco.id, seis.id].includes(x.atleta_id));
  await prepararTodos(ctx, hs, { hoy: SAB, parar: () => n >= 1, alAvanzar: () => { n++; } });
  check(n === 1, 'se puede parar');
  const pub = await bd.select('semanas', { eq: { numero: 2, programacion: 'programada' } });
  check(pub.filter((w) => Object.values(A).some((a) => a.ws.some((x) => x.id === w.id))).length === 2, 'y en todo esto no se ha publicado ni una semana (solo las dos que publicó el coach)');
}
{
  const v = (id, tipo, marca) => ({ f: { pauta_id: id, tipo, motivo: '', progresion: marca ? { marca } : null }, cambia: true, actual: { ejercicio_id: id } });
  const r = { semana: { tipo: 'normal' }, descarga: {} }, vs = [v('a', 'bajar', 'atasco'), v('b', 'bajar', 'baja_salto'), v('c', 'tope')], marcadas = new Set(['a', 'b', 'c']);
  check(igual(queMirar({ r, vistas: vs, marcadas, checkin: { energia: 2, recuperacion: 4 }, hechas: 4, total: 4 }), ['Energía o recuperación baja', '1 atascado: baja un 10 %', '1 baja un salto', '1 sin peso siguiente']), 'lo que conviene mirar: quién baja de carga, quién no tiene peso siguiente y si llega flojo');
  const ps = await pesosPorEjercicio(bd, A.ana.id);
  check(igual([...ps[ext.id]].sort((a, b) => a - b), [50, 55, 60]) && igual([...ps[sen.id]].sort((a, b) => a - b), [70, 72.5, 80]), 'los pesos que ha puesto en cada ejercicio, para saber el salto de su máquina');
}
check(textoCuenta({ kilos: 6, reps: 9, series: 0, baja: 0, igual: 2 }) === 'Más kilos en 6, más repeticiones en 9 e igual en 2' && textoCuenta({ kilos: 1, reps: 0, series: 0, baja: 1, igual: 0 }) === 'Más kilos en 1 y menos carga en 1' && textoCuenta(contar([])) === 'Sin ejercicios de fuerza', 'lo que cambia, en una frase');

console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
