// (4/12/2026, capítulo de distribución y frecuencia, punto 12) Los retoques del árbol por el reparto, semana a semana, con
// la app de demostración: separar los días antes de quitar nada y, con «una serie más» encendida aquí (sale apagada), a
// qué sesión va la serie.
//   node test/arbol-reparto-motor.test.mjs
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
const { estadosArbol } = await import('../web/src/datos/api-arbol.js');
const E = await import('../web/src/datos/api-esencial.js');
const { APAGADO } = await import('../web/src/logica/esencial-respuestas.js');
const { pasosDeSemana } = await import('../web/src/logica/arbol.js');

// (16/12/2026) Esta prueba mira el reparto con «una serie más» primero apagada y después encendida. Lo que se cruza (una
// serie menos y las series al límite), apagado aquí; todo junto lo mira la simulación de 12 semanas
// (test/esencial-12-semanas.test.mjs).
for (const k of ['una_serie_mas', 'una_serie_menos', 'limite_semana']) APAGADO.add(k);
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

async function montar(atras = 119) {
  const bd = crearBackendMemoria({ semilla: () => semillaDemo(sumarDias(hoyISO(), -atras), { esencial: true }), persistir: false });
  const api = crearApi(bd);
  await bd.auth.entrar('tomas@fbe.demo', 'demo');
  const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];
  const kgFijo = {}, repsFijo = {};
  const ultima = async () => { const pr = await api.programa(yo.id); return { pr, w: [...pr.semanas].sort((a, b) => b.numero - a.numero || String(b.fecha_inicio).localeCompare(String(a.fecha_inicio)))[0] }; };
  // cara: cómo llega; seguidas: hace sus sesiones en días seguidos (si no, con un día entre medias); sube: una repetición más que la semana anterior
  async function semana({ cara = 'bien', seguidas = false, sube = false } = {}) {
    const { pr, w } = await ultima();
    const pautas = [];
    let i = 0;
    for (const s of pr.sesiones[w.id] || []) {
      const d = await api.sesion(s.id, yo.id);
      await api.guardarPreparacion(s.id, { cara });
      for (const e of d.ejercicios) {
        if (!(e.ejercicio_id in kgFijo)) { kgFijo[e.ejercicio_id] = e.ejercicio.por_tiempo ? null : Number(e.carga_sugerida_kg) || 20; repsFijo[e.ejercicio_id] = e.ejercicio.por_tiempo ? 30 : e.reps_min; }
        pautas.push({ ...e, sesion_orden: s.orden, sesion_nombre: s.nombre });
        // (si la app ha subido el peso, se hace el que pone: así sigue progresando)
        const kg = e.ejercicio.por_tiempo ? null : sube ? Number(e.carga_sugerida_kg) || kgFijo[e.ejercicio_id] : kgFijo[e.ejercicio_id];
        if (sube && !e.ejercicio.por_tiempo) kgFijo[e.ejercicio_id] = kg;
        for (let n = 1; n <= e.series; n++) await api.guardarSerie({ sesion_ejercicio_id: e.id, numero: n, kg, reps: sube && !e.ejercicio.por_tiempo ? e.reps_max ?? e.reps_min : repsFijo[e.ejercicio_id], rpe: e.ejercicio.por_tiempo ? null : sube ? 8 : 10 }, yo.id);
      }
      await api.marcarSesion(s.id, { completada: true, fecha_realizada: sumarDias(w.fecha_inicio, seguidas ? i : i * 2) });
      i += 1;
    }
    const hoy = sumarDias(w.fecha_inicio, 7);
    await api.prepararSemanaEsencial(yo.id, { hoy });
    return { w, hoy, pautas, estados: await estadosArbol(bd, yo.id) };
  }
  const nuevas = async () => { const { pr, w } = await ultima(); const out = []; for (const x of pr.sesiones[w.id] || []) out.push(...(await api.sesion(x.id, yo.id)).ejercicios.map((e) => ({ ...e, sesion_orden: x.orden }))); return out; };
  return { bd, api, yo, semana, nuevas };
}
const de = (est, prefijo) => Object.keys(est).filter((k) => k.startsWith(`${prefijo}:`));

console.log('\nSeparar los días antes de quitar nada');
{
  const t = await montar();
  let s = await t.semana({ cara: 'mal', seguidas: true });
  for (let i = 0; i < 6 && !de(s.estados, 'separar').length; i++) s = await t.semana({ cara: 'mal', seguidas: true });
  const claves = de(s.estados, 'separar');
  check(claves.length >= 1 && claves.every((k) => s.estados[k].desde === s.hoy && s.estados[k].a && s.estados[k].b), `atascado, llegando mal y con sus dos sesiones en días seguidos: la app propone separarlas (${claves.length} ejercicios)`);
  check(de(s.estados, 'menos').length === 0 && de(s.estados, 'atasco').filter((k) => s.estados[k].peldano <= 2).length === 0, 'sin quitar series ni entrar en la escalera');
  const rev = await E.revision(t.api, t.bd, t.yo.id, { hoy: s.hoy });
  const tarjetas = pasosDeSemana(rev.porque).filter((x) => x.paso === 'separar');
  const uno = s.estados[claves[0]];
  check(tarjetas.length === 1 && tarjetas[0].texto.includes(`y tienes ${uno.a} y ${uno.b} en días seguidos. Estas dos semanas, deja un día entre medias: primero recuperar.`) && /^Llevas tres semanas igual en /.test(tarjetas[0].texto), `una sola tarjeta por pareja de sesiones, con la frase aprobada [${tarjetas[0]?.texto}]`);
  const antes = JSON.stringify(s.estados);
  s = await t.semana({ cara: 'mal', seguidas: true });
  check(de(s.estados, 'separar').length === claves.length && claves.every((k) => JSON.parse(antes)[k].desde === s.estados[k].desde), 'la segunda semana, espera');
  const rev2 = await E.revision(t.api, t.bd, t.yo.id, { hoy: s.hoy });
  check(pasosDeSemana(rev2.porque).filter((x) => x.paso === 'separar').length === 0, 'y no repite la tarjeta');
}
{
  const t = await montar();
  let s;
  for (let i = 0; i < 6; i++) s = await t.semana({ cara: 'mal', seguidas: false });
  check(de(s.estados, 'separar').length === 0, 'con un día entre medias, no propone nada');
}

console.log('\nLa serie de más, a una sola sesión (encendida aquí)');
APAGADO.delete('una_serie_mas');
{
  const t = await montar(175);
  let s = await t.semana({ sube: true });
  // doce semanas progresando (la serie de más no toca en sus primeras doce); después, siempre lo mismo
  for (let i = 0; i < 12; i++) s = await t.semana({ sube: true });
  let vueltas = 0;
  for (; vueltas < 9 && !de(s.estados, 'atasco').some((k) => s.estados[k].peldano === 2); vueltas++) s = await t.semana();
  const enDos = de(s.estados, 'atasco').filter((k) => s.estados[k].peldano === 2);
  check(enDos.length >= 1, `pasadas sus doce semanas, tras bajar más despacio llega la serie de más [${enDos.length} ejercicios, ${vueltas} semanas]`);
  if (enDos.length) {
    const n = await t.nuevas();
    const una = enDos.every((k) => {
      const id = k.slice(7), e = s.estados[k];
      const antes = s.pautas.filter((p) => p.ejercicio_id === id), ahora = n.filter((p) => p.ejercicio_id === id);
      const subidas = ahora.filter((p) => { const a = antes.find((q) => q.sesion_orden === p.sesion_orden); return a && Number(p.series) === Number(a.series) + 1; });
      return Number.isInteger(e.sesion) && e.series_antes >= 1 && subidas.length === 1;
    });
    check(una, 'la serie nueva va a una sola de sus sesiones, y queda apuntado a cuál');
    const sesiones = new Set(enDos.map((k) => s.estados[k].sesion));
    check(sesiones.size === enDos.length, 'y solo una por sesión');
  }
}
APAGADO.add('una_serie_mas');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
