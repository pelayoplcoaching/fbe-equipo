// (4/12/2026, capítulo de carga y repeticiones, punto 7, decisión C) FBE Esencial: el peso nuevo que no sale. La semana en
// que sube de peso, si la primera serie con el peso nuevo sale al límite o se queda 2 o más por debajo del mínimo, la
// siguiente vuelve al peso anterior y busca una repetición más. Sale apagado ('peso_no_sale').
//   node test/peso-no-sale.test.mjs
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
const { propuestaEsencial, pesoNoSale, textoPesoNoSale, PESO_NO_SALE } = await import('../web/src/logica/esencial-motor.js');
const { explicar } = await import('../web/src/logica/esencial-porque.js');
const { APAGADO } = await import('../web/src/logica/esencial-respuestas.js');
const { REVISAR } = await import('../web/src/logica/esencial-ajustes.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const serie = (numero, kg, reps, rpe) => ({ numero, kg, reps, rpe });

console.log('La regla');
const antes = { carga_sugerida_kg: 60, reps_min: 6, reps_max: 10 };
const ahora = { carga_sugerida_kg: 62.5, reps_min: 6, reps_max: 10 };
const hechasAntes = [serie(1, 60, 10, 8), serie(2, 60, 9, 8.5), serie(3, 60, 8, 9)];
let x = pesoNoSale({ antes, ahora, hechas: [serie(1, 62.5, 6, 10), serie(2, 62.5, 5, 10)], hechasAntes });
check(PESO_NO_SALE.rpe === 10 && PESO_NO_SALE.porDebajo === 2 && x && x.de === 62.5 && x.kg === 60 && x.motivo === 'limite' && x.reps.join() === '11,10,9',
  'subió de peso y la primera serie salió al límite: vuelve al peso anterior y busca una repetición más que la última vez, serie a serie');
x = pesoNoSale({ antes, ahora, hechas: [serie(1, 62.5, 4, 9)], hechasAntes });
check(x?.motivo === 'corta', 'o se quedó 2 por debajo del mínimo (aunque no fuera al límite)');
check(pesoNoSale({ antes, ahora, hechas: [serie(1, 62.5, 5, 9.5), serie(2, 62.5, 4, 10)], hechasAntes }) === null, 'solo cuenta la primera serie: con 1 por debajo y a 9,5, no');
check(pesoNoSale({ antes, ahora: { ...ahora, carga_sugerida_kg: 60 }, hechas: [serie(1, 60, 6, 10)], hechasAntes }) === null && pesoNoSale({ antes: null, ahora, hechas: [serie(1, 62.5, 6, 10)] }) === null,
  'si no subió de peso, o no hay semana anterior, nada');
check(pesoNoSale({ antes, ahora, hechas: [serie(1, 60, 6, 10)], hechasAntes }) === null && pesoNoSale({ antes, ahora, hechas: [], hechasAntes }) === null, 'si no llegó a probar el peso nuevo, o no apuntó nada, nada');
check(pesoNoSale({ antes: { series_detalle: [{ kg: 60, reps: 8 }] }, ahora: { series_detalle: [{ kg: 62.5, reps: 8 }, { kg: 62.5, reps: 8 }] }, hechas: [serie(1, 62.5, 6, 9)], hechasAntes })?.motivo === 'corta',
  'con series una a una, el mínimo es el de su primera serie');
check(textoPesoNoSale('Press banca', { de: 62.5, kg: 60, motivo: 'limite' }) === 'En press banca, con 62,5 kg la primera serie salió al límite: esta semana vuelves a 60 kg y buscas una repetición más; cuando la tengas, subimos otra vez.'
  && /la primera serie se quedó corta: /.test(textoPesoNoSale('Remo', { de: 50, kg: 47.5, motivo: 'corta' })), 'la frase de la nota de la semana');
const e = explicar({ nombre: 'Press banca', tipo: 'mantener', frenos: ['peso_no_sale'], peso_no_sale: { de: 62.5, kg: 60, motivo: 'limite' }, hecho: [{ kg: 62.5, reps: 6, rpe: 10 }], antes: { kg: 62.5, min: 6, max: 10, series: 3 }, despues: { kg: 60, min: 6, max: 10, series: 3 } });
check(e.corto === 'Vuelve a 60 kg' && e.texto === 'Con 62,5 kg la primera serie salió al límite. Esta semana vuelves a 60 kg y buscas una repetición más; cuando la tengas, subimos otra vez.', `su «¿Por qué?» (${e.texto})`);
check(!APAGADO.has('peso_no_sale') && REVISAR.some((r) => r.clave === 'peso_no_sale' && /vuelve al peso anterior/.test(r.que)), 'encendido (Pelayo, 16/12), con su ficha en el panel');

console.log('\nEn el motor, con la semana de Tomás');
const hoy = hoyISO();
const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoy, { esencial: true }), persistir: false });
const api = crearApi(bd);
await bd.auth.entrar('tomas@fbe.demo', 'demo');
const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];
const pr = await api.programa(yo.id);
let d0 = await api.bloqueCompleto(pr.bloque.id);
const previa = (d0.semanas || []).find((w) => w.bloque_id === pr.actual.bloque_id && Number(w.numero) === Number(pr.actual.numero) - 1);
const deSemana = (w) => (d0.sesiones[w.id] || []).flatMap((s) => d0.pautas[s.id] || []);
const ejercicios = Object.fromEntries((await api.ejerciciosPorIds([...new Set(Object.values(d0.pautas).flat().map((p) => p.ejercicio_id))])).map((q) => [q.id, q]));
// un ejercicio que la semana anterior movió con kilos: aquella semana, pautado con lo que movió; esta, un salto más
// (la demo de Tomás va por sus primeras semanas, sin kilos en la pauta: se le ponen)
const movido = (p) => Math.max(0, ...(d0.series[p.id] || []).map((y) => Number(y.kg) || 0));
const cand = previa ? deSemana(pr.actual).find((p) => !ejercicios[p.ejercicio_id]?.por_tiempo && deSemana(previa).some((q) => q.ejercicio_id === p.ejercicio_id && movido(q) > 0)) : null;
if (!cand) check(false, `la demo no sirve: ${previa ? 'sin un ejercicio con kilos en las dos semanas' : 'sin semana anterior'}`);
else {
  const q = deSemana(previa).find((y) => y.ejercicio_id === cand.ejercicio_id && movido(y) > 0);
  const kgAntes = movido(q), kgNuevo = kgAntes + 2.5;
  await api.actualizar('sesion_ejercicios', q.id, { carga_sugerida_kg: kgAntes, series_detalle: null });
  await api.actualizar('sesion_ejercicios', cand.id, { carga_sugerida_kg: kgNuevo, series_detalle: null });
  // su semana hecha: en ese ejercicio, la primera serie con el peso nuevo, al límite; lo demás, con margen
  for (const s of pr.sesiones[pr.actual.id] || []) {
    const ses = await api.sesion(s.id, yo.id);
    for (const p of ses.ejercicios) for (let k = 1; k <= p.series; k++) {
      const suyo = p.id === cand.id;
      await api.guardarSerie({ sesion_ejercicio_id: p.id, numero: k, kg: p.ejercicio.por_tiempo ? null : suyo ? kgNuevo : Number(p.carga_sugerida_kg) || 20, reps: suyo ? p.reps_min : p.reps_max, rpe: p.ejercicio.por_tiempo ? null : suyo ? 10 : 8 }, yo.id);
    }
    await api.marcarSesion(s.id, { completada: true, fecha_realizada: hoy });
  }
  const d = await api.bloqueCompleto(pr.bloque.id);
  const con = (extras) => propuestaEsencial({ d, base: pr.actual, tipo: 'siguiente', ejercicios, atleta: yo, hoy: sumarDias(pr.actual.fecha_inicio, 7), extras });
  const kgDe = (r) => { const n = r.sesiones.flatMap((s) => s.pautas).find((y) => y.ejercicio_id === cand.ejercicio_id); return n ? Math.max(Number(n.carga_sugerida_kg) || 0, ...(n.series_detalle || []).map((y) => Number(y.kg) || 0)) : null; };
  const r0 = con(null), r1 = con({ pesoNoSale: true });
  const nombre = ejercicios[cand.ejercicio_id].nombre;
  check(kgDe(r0) >= kgNuevo - 0.01 && !(r0.porque || []).some((y) => y.frenos.includes('peso_no_sale')), `apagado, como siempre: sigue con ${kgDe(r0)} kg (${nombre})`);
  check(kgDe(r1) === kgAntes && (r1.nota || '').includes(`En ${nombre.toLowerCase()}, con ${String(kgNuevo).replace('.', ',')} kg la primera serie salió al límite: esta semana vuelves a ${String(kgAntes).replace('.', ',')} kg`),
    `encendido: vuelve a ${kgAntes} kg y lo dice en la nota (${kgDe(r1)} kg · ${(r1.nota || '').slice(0, 140)})`);
  const h = (r1.porque || []).find((y) => y.ejercicio_id === cand.ejercicio_id);
  check(h?.frenos.includes('peso_no_sale') && h.peso_no_sale?.kg === kgAntes && explicar(h)?.corto === `Vuelve a ${String(kgAntes).replace('.', ',')} kg`, 'y en su «¿Por qué?»');
}

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
