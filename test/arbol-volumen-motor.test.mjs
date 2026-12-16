// (4/12/2026, capítulo de volumen, FBE Esencial) Lo que se mira antes de la escalera del atasco, semana a semana, con la app
// de demostración: Tomás repite lo mismo llegando mal (una serie menos, encendida aquí; de serie sale apagada), dejándose
// series sin apuntar y contestando que lo hace siempre igual.
//   node test/arbol-volumen-motor.test.mjs
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
const { estadosArbol, guardarArbol } = await import('../web/src/datos/api-arbol.js');
const E = await import('../web/src/datos/api-esencial.js');
const { APAGADO } = await import('../web/src/logica/esencial-respuestas.js');
const { claveMenos, claveTecnica, textoMenos, textoVuelve, textoApunta, preguntaTecnica } = await import('../web/src/logica/arbol-volumen.js');
const { AJUSTES } = await import('../web/src/logica/esencial-ajustes.js').then((m) => ({ AJUSTES: m.AJUSTES || m.FICHAS || null })).catch(() => ({ AJUSTES: null }));

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

check(!APAGADO.has('una_serie_menos'), '«una serie menos» sale encendida (Pelayo, 16/12)');
// (16/12/2026) Esta prueba mira «una serie menos» sola: primero apagada y después encendida. Lo que se cruza con ella (la
// serie de referencia, que espera a medir el esfuerzo, y las series al límite, que frenan la subida), apagado aquí; todo
// junto lo mira la simulación de 12 semanas (test/esencial-12-semanas.test.mjs).
for (const k of ['una_serie_menos', 'referencia', 'limite_semana']) APAGADO.add(k);

async function montar() {
  const hoy0 = sumarDias(hoyISO(), -119);
  const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoy0, { esencial: true }), persistir: false });
  const api = crearApi(bd);
  await bd.auth.entrar('tomas@fbe.demo', 'demo');
  const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];
  const kgFijo = {}, repsFijo = {};
  const ultima = async () => { const pr = await api.programa(yo.id); return { pr, w: [...pr.semanas].sort((a, b) => b.numero - a.numero || String(b.fecha_inicio).localeCompare(String(a.fecha_inicio)))[0] }; };
  // Hace la semana entera con los mismos kilos y repeticiones. cara: cómo llega a cada sesión ('bien' | 'mal'); sin: ids de
  // ejercicio de los que solo apunta la primera serie
  async function semana({ cara = 'bien', sin = [] } = {}) {
    const { pr, w } = await ultima();
    const pautas = [];
    for (const s of pr.sesiones[w.id] || []) {
      const d = await api.sesion(s.id, yo.id);
      await api.guardarPreparacion(s.id, { cara });
      for (const e of d.ejercicios) {
        if (!(e.ejercicio_id in kgFijo)) { kgFijo[e.ejercicio_id] = e.ejercicio.por_tiempo ? null : Number(e.carga_sugerida_kg) || 20; repsFijo[e.ejercicio_id] = e.ejercicio.por_tiempo ? 30 : e.reps_min; }
        pautas.push({ ...e, sesion_orden: s.orden });
        const cuantas = sin.includes(e.ejercicio_id) ? 1 : e.series;
        for (let n = 1; n <= cuantas; n++) await api.guardarSerie({ sesion_ejercicio_id: e.id, numero: n, kg: kgFijo[e.ejercicio_id], reps: repsFijo[e.ejercicio_id], rpe: e.ejercicio.por_tiempo ? null : 10 }, yo.id);
      }
      await api.marcarSesion(s.id, { completada: true, fecha_realizada: sumarDias(w.fecha_inicio, 1) });
    }
    const hoy = sumarDias(w.fecha_inicio, 7);
    const r = await api.prepararSemanaEsencial(yo.id, { hoy });
    return { w, hoy, r, pautas, estados: await estadosArbol(bd, yo.id) };
  }
  const nuevas = async () => { const { pr, w } = await ultima(); const out = []; for (const x of pr.sesiones[w.id] || []) out.push(...(await api.sesion(x.id, yo.id)).ejercicios.map((e) => ({ ...e, sesion_orden: x.orden }))); return out; };
  return { bd, api, yo, semana, nuevas, kgFijo };
}
const de = (est, prefijo) => Object.keys(est).filter((k) => k.startsWith(`${prefijo}:`));
const primera = (lista, id) => lista.filter((p) => p.ejercicio_id === id).sort((a, b) => (a.sesion_orden ?? 0) - (b.sesion_orden ?? 0))[0];

console.log('\nApagada: llegando mal, esas semanas no cuentan y no se toca nada');
{
  const t = await montar();
  let s;
  for (let i = 0; i < 6; i++) s = await t.semana({ cara: 'mal' });
  check(de(s.estados, 'menos').length === 0 && de(s.estados, 'atasco').filter((k) => s.estados[k].peldano <= 2).length === 0, 'ni una serie menos ni peldaños de la escalera en lo que lleva peso');
}

console.log('\nEncendida: atascado y llegando mal, una serie menos');
APAGADO.delete('una_serie_menos');
{
  const t = await montar();
  let s = await t.semana({ cara: 'mal' });
  for (let i = 0; i < 6 && !de(s.estados, 'menos').length; i++) s = await t.semana({ cara: 'mal' });
  const ids = de(s.estados, 'menos').map((k) => k.slice(6));
  check(ids.length >= 1, `al atascarse sin recuperarse, la app apunta una serie menos (${ids.length} ejercicios)`);
  const grupos = ids.map((id) => s.pautas.find((p) => p.ejercicio_id === id)?.ejercicio?.grupos_musculares?.[0]);
  check(new Set(grupos).size === grupos.length, 'uno por músculo');
  check(ids.every((id) => s.estados[claveMenos(id)].desde === s.hoy && s.estados[claveMenos(id)].series_antes >= 3) && de(s.estados, 'atasco').every((k) => !ids.includes(k.slice(7))), 'solo en los de tres series o más, y sin entrar en la escalera');
  let n = await t.nuevas();
  check(ids.every((id) => Number(primera(n, id).series) === s.estados[claveMenos(id)].series_antes - 1), 'su semana trae una serie menos en ese ejercicio (en su primera sesión)');
  check(ids.every((id) => { const todas = n.filter((p) => p.ejercicio_id === id); return todas.length < 2 || todas.slice(1).every((p) => Number(p.series) === s.estados[claveMenos(id)].series_antes); }), 'y en las demás sesiones, las de siempre');
  let rev = await E.revision(t.api, t.bd, t.yo.id, { hoy: s.hoy });
  const tarjetas = rev.porque.filter((f) => f.paso?.nombre === 'menos');
  const nombre = (id) => s.pautas.find((p) => p.ejercicio_id === id).ejercicio.nombre;
  check(tarjetas.length >= ids.length && ids.every((id) => tarjetas.some((f) => f.ejercicio_id === id && f.paso.texto === textoMenos(nombre(id)) && f.paso.nuevo)), 'su revisión lo cuenta con la frase aprobada');
  check(/una serie menos, para recuperar/.test(rev.nota || ''), 'y la nota de la semana también');
  const lunes = s.hoy, antes = Object.fromEntries(ids.map((id) => [id, s.estados[claveMenos(id)].series_antes]));

  s = await t.semana({ cara: 'mal' });
  check(ids.every((id) => s.estados[claveMenos(id)]?.desde === lunes), 'la segunda semana sigue igual');
  n = await t.nuevas();
  check(ids.every((id) => Number(primera(n, id).series) === antes[id] - 1), 'con su serie de menos');
  s = await t.semana({ cara: 'mal' });
  check(ids.every((id) => s.estados[claveMenos(id)]?.desde === s.hoy && s.estados[claveMenos(id)].veces === 2 && s.estados[claveMenos(id)].series_antes === antes[id]), 'a las dos semanas sigue sin recuperarse: otras dos, sin bajar otra serie');
  s = await t.semana({ cara: 'bien' });
  s = await t.semana({ cara: 'bien' });
  check(ids.every((id) => s.estados[claveMenos(id)]?.volvio === s.hoy), 'cuando ya llega bien, se acaba');
  n = await t.nuevas();
  check(ids.every((id) => Number(primera(n, id).series) === antes[id]), 'y el ejercicio vuelve a sus series');
  rev = await E.revision(t.api, t.bd, t.yo.id, { hoy: s.hoy });
  check(ids.every((id) => rev.porque.some((f) => f.ejercicio_id === id && f.paso?.nombre === 'vuelve' && f.paso.texto === textoVuelve(nombre(id), antes[id]))), 'con su frase: «Ya llegas mejor…»');
  s = await t.semana({ cara: 'bien' });
  check(ids.every((id) => !s.estados[claveMenos(id)]), 'y a la semana siguiente ya no queda nada apuntado');
}
APAGADO.add('una_serie_menos');

console.log('\n¿Lo apunta? Con series sin apuntar, la app no decide');
{
  const t = await montar();
  let s = await t.semana();
  const candidato = s.pautas.find((p) => !p.ejercicio.por_tiempo && Number(p.series) >= 3).ejercicio_id;
  const nombre = s.pautas.find((p) => p.ejercicio_id === candidato).ejercicio.nombre;
  let visto = null;
  for (let i = 0; i < 6 && !visto; i++) {
    s = await t.semana({ sin: [candidato] });
    const rev = await E.revision(t.api, t.bd, t.yo.id, { hoy: s.hoy });
    visto = rev.porque.find((f) => f.ejercicio_id === candidato && f.paso?.nombre === 'apunta') || null;
  }
  check(!!visto && visto.paso.texto === textoApunta(nombre), 'le pide que las apunte todas, con la frase aprobada');
  check(!s.estados[`atasco:${candidato}`], 'y ese ejercicio no entra en la escalera');
}

console.log('\n¿Lo hace bien? La pregunta, y lo que cambia si contesta que sí');
{
  const t = await montar();
  let s = await t.semana();
  for (let i = 0; i < 6 && !de(s.estados, 'atasco').some((k) => s.estados[k].peldano === 1); i++) s = await t.semana();
  const enUno = de(s.estados, 'atasco').filter((k) => s.estados[k].peldano === 1).map((k) => k.slice(7));
  let rev = await E.revision(t.api, t.bd, t.yo.id, { hoy: s.hoy });
  const nombre = (id) => s.pautas.find((p) => p.ejercicio_id === id).ejercicio.nombre;
  check(enUno.length >= 2 && enUno.every((id) => rev.porque.some((f) => f.ejercicio_id === id && f.paso?.nombre === 'lento' && f.paso.pregunta === preguntaTecnica(nombre(id)))), 'al empezar a bajar más despacio, la tarjeta trae antes la pregunta');
  // contesta «Sí, siempre igual» en uno y «No siempre» en otro
  const [si, no] = enUno;
  await guardarArbol(t.bd, t.yo.id, claveTecnica(si), { si: true, fecha: s.hoy });
  await guardarArbol(t.bd, t.yo.id, `atasco:${si}`, { ...s.estados[`atasco:${si}`], sabe: true });
  await guardarArbol(t.bd, t.yo.id, claveTecnica(no), { si: false, fecha: s.hoy });
  rev = await E.revision(t.api, t.bd, t.yo.id, { hoy: s.hoy });
  check(!rev.porque.some((f) => f.ejercicio_id === si && f.paso?.nombre === 'lento') && rev.porque.some((f) => f.ejercicio_id === no && f.paso?.nombre === 'lento' && !f.paso.pregunta), 'quien dice que sí ya no baja más despacio esta semana; quien dice «No siempre», sí (y no se le vuelve a preguntar)');
  const lunes = s.hoy;
  s = await t.semana();
  check(s.estados[`atasco:${si}`]?.peldano === 3 && s.estados[`atasco:${si}`].desde === s.hoy && s.estados[`atasco:${no}`]?.peldano === 1 && s.estados[`atasco:${no}`].desde === lunes, 'la semana siguiente, el que lo hace bien pasa al paso siguiente; el otro sigue en sus dos semanas');
}

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
