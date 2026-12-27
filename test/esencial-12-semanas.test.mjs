// (16/12/2026, propuesta de la 1.0.5, punto 2: «el recorrido entero, probado como lo vivirá un suscriptor») Doce semanas de
// FBE Esencial con todo lo que Pelayo encendió el 16/12 (el formulario «Lo apagado de FBE Esencial»), con la app de
// demostración y cuatro maneras de entrenar: el que progresa, el que se atasca, el que llega mal y el que falla y para tres
// semanas. Cada semana: la app le prepara la siguiente (prepararSemanaEsencial) y su revisión; se comprueba que nada sale
// mal escrito ni dos veces, que las series y los kilos se quedan en lo razonable, que una serie de más va de una en una y que
// el que se atasca no se queda atascado para siempre.
//   node test/esencial-12-semanas.test.mjs
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
const E = await import('../web/src/datos/api-esencial.js');
const { APAGADO, encendido } = await import('../web/src/logica/esencial-respuestas.js');
const { explicar } = await import('../web/src/logica/esencial-porque.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

check(APAGADO.size === 4 && APAGADO.has('carrera_esencial') && APAGADO.has('traer_pesos') && ['primera_serie', 'referencia', 'limite_semana', 'una_serie_mas', 'una_serie_menos', 'peso_no_sale', 'peso_partida', 'descarga_senales', 'vuelta_esencial', 'arbol_tecnica']
  .every((k) => encendido(k)), 'con lo que Pelayo encendió el 16/12 (solo siguen apagadas las dos que sustituye el motor de molestias, y la carrera hasta después del lanzamiento)');

const SEMANAS = 12;
// Lo que no puede salir nunca en un texto que lee el suscriptor
const RARO = /undefined|NaN|null|\[object|\{|\}|\bInfinity\b|  +\S/;

async function montar() {
  const hoy0 = sumarDias(hoyISO(), -(SEMANAS + 2) * 7);
  const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoy0, { esencial: true }), persistir: false });
  const api = crearApi(bd);
  await bd.auth.entrar('tomas@fbe.demo', 'demo');
  const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];
  const fijo = {};
  const ultima = async () => { const pr = await api.programa(yo.id); return { pr, w: [...pr.semanas].sort((a, b) => b.numero - a.numero || String(b.fecha_inicio).localeCompare(String(a.fecha_inicio)))[0] }; };
  const pautasDe = async (pr, w) => { const out = []; for (const s of pr.sesiones[w.id] || []) out.push(...(await api.sesion(s.id, yo.id)).ejercicios.map((e) => ({ ...e, sesion_id: s.id, sesion_orden: s.orden }))); return out; };
  // modo: 'progresa' (lo de arriba del rango con lo que propone la app, le sobran 2), 'atascado' (siempre los mismos kilos y
  // repeticiones, al límite), 'mal' (llega mal, lo de abajo del rango, le sobra 1); cuantas: cuántas sesiones hace (null: todas);
  // salto: semanas que pasan sin entrenar antes del lunes siguiente
  async function semana({ modo = 'progresa', cuantas = null, salto = 0 } = {}) {
    const { pr, w } = await ultima();
    const ses = pr.sesiones[w.id] || [];
    const hace = cuantas == null ? ses.length : cuantas;
    for (const [i, s] of ses.entries()) {
      if (i >= hace) break;
      const d = await api.sesion(s.id, yo.id);
      await api.guardarPreparacion(s.id, { cara: modo === 'mal' ? 'mal' : 'bien' });
      for (const e of d.ejercicios) {
        const tiempo = !!e.ejercicio.por_tiempo;
        if (!(e.ejercicio_id in fijo)) fijo[e.ejercicio_id] = { kg: tiempo ? null : Number(e.carga_sugerida_kg) || 20, reps: tiempo ? 30 : e.reps_min };
        const kg = tiempo ? null : modo === 'atascado' ? fijo[e.ejercicio_id].kg : Number(e.carga_sugerida_kg) || fijo[e.ejercicio_id].kg;
        const reps = tiempo ? 30 : modo === 'atascado' ? fijo[e.ejercicio_id].reps : modo === 'mal' ? e.reps_min : e.reps_max;
        const rpe = tiempo ? null : modo === 'atascado' ? 10 : modo === 'mal' ? 9 : 8;
        for (let n = 1; n <= (e.series || 0); n++) await api.guardarSerie({ sesion_ejercicio_id: e.id, numero: n, kg, reps, rpe }, yo.id);
      }
      await api.marcarSesion(s.id, { completada: true, fecha_realizada: sumarDias(w.fecha_inicio, Math.min(6, i * 2)) });
    }
    const antes = await pautasDe(pr, w);
    const hoy = sumarDias(w.fecha_inicio, 7 * (1 + salto));
    const r = await api.prepararSemanaEsencial(yo.id, { hoy });
    const t = await ultima();
    const nuevas = t.w.id === w.id ? [] : await pautasDe(t.pr, t.w);
    const rev = t.w.id === w.id ? null : await E.revision(api, bd, yo.id, { hoy });
    return { w, nueva: t.w.id === w.id ? null : t.w, hoy, r, antes, nuevas, rev };
  }
  return { bd, api, yo, semana };
}

// Lo que se comprueba cada semana; devuelve los problemas encontrados (texto) para contarlos todos juntos al final
function revisarSemana(s, persona, k) {
  const mal = [];
  const donde = `${persona}, semana ${k}`;
  if (!s.nueva) { mal.push(`${donde}: la app no preparó la semana siguiente (${JSON.stringify(s.r)?.slice(0, 120)})`); return mal; }
  // series, repeticiones y kilos razonables
  for (const p of s.nuevas) {
    if (!Number.isInteger(p.series) || p.series < 1 || p.series > 6) mal.push(`${donde}: ${p.ejercicio?.nombre} con ${p.series} series`);
    if (p.reps_min != null && p.reps_max != null && p.reps_min > p.reps_max) mal.push(`${donde}: ${p.ejercicio?.nombre} con el rango al revés (${p.reps_min}-${p.reps_max})`);
    if (p.carga_sugerida_kg != null && !(Number.isFinite(Number(p.carga_sugerida_kg)) && Number(p.carga_sugerida_kg) >= 0)) mal.push(`${donde}: ${p.ejercicio?.nombre} con ${p.carga_sugerida_kg} kg`);
  }
  // de una semana a otra: los kilos no se disparan ni se hunden, y cada ejercicio gana como mucho una serie
  const porEj = (lista) => { const m = new Map(); for (const p of lista) { const x = m.get(p.ejercicio_id) || { series: 0, kg: [], nombre: p.ejercicio?.nombre }; x.series += p.series || 0; if (p.carga_sugerida_kg != null) x.kg.push(Number(p.carga_sugerida_kg)); m.set(p.ejercicio_id, x); } return m; };
  const A = porEj(s.antes), N = porEj(s.nuevas);
  for (const [id, n] of N) {
    const a = A.get(id); if (!a) continue;
    if (n.series > a.series + 1) mal.push(`${donde}: ${n.nombre} pasa de ${a.series} a ${n.series} series en una semana`);
    const ka = Math.max(0, ...a.kg), kn = Math.max(0, ...n.kg);
    if (ka >= 10 && kn > 0 && (kn > ka * 1.15 + 2.5 || kn < ka * 0.75 - 2.5)) mal.push(`${donde}: ${n.nombre} pasa de ${ka} a ${kn} kg en una semana`);
  }
  // la revisión: su nota y el «¿Por qué?» de cada ejercicio, bien escritos y sin repetirse
  const rev = s.rev;
  if (!rev) { mal.push(`${donde}: sin revisión de la semana`); return mal; }
  // «una serie más» (la escalera del atasco), como mucho en un ejercicio de cada sesión (las series que añade la propia
  // plantilla de una semana a otra no cuentan: son su plan)
  const masPorSesion = new Map();
  for (const f of rev.porque || []) if (f.paso?.nombre === 'serie' && f.paso?.nuevo !== false) masPorSesion.set(f.sesion, [...(masPorSesion.get(f.sesion) || []), `${f.nombre} ${f.antes?.series}→${f.despues?.series}`]);
  if (process.env.FBE_DIAG && masPorSesion.size) console.log(`    ${donde}:`, JSON.stringify([...masPorSesion]));
  for (const [sesion, xs] of masPorSesion) if (xs.length > 1) mal.push(`${donde}: «una serie más» en ${xs.length} ejercicios de la sesión ${sesion + 1} a la vez (${xs.join(', ')})`);
  if (rev.nota != null && (typeof rev.nota !== 'string' || RARO.test(rev.nota))) mal.push(`${donde}: la nota sale rara («${String(rev.nota).slice(0, 160)}»)`);
  const vistos = new Set();
  for (const f of rev.porque || []) {
    const clave = `${f.sesion}|${f.ejercicio_id || f.nuevo_id}|${f.pauta_id}`;
    if (vistos.has(clave)) mal.push(`${donde}: el «¿Por qué?» de ${f.nombre} sale dos veces`);
    vistos.add(clave);
    const x = explicar(f);
    for (const t of [x?.texto, x?.corto, f.paso?.texto].filter((v) => v != null)) if (typeof t !== 'string' || !t.trim() || RARO.test(t)) mal.push(`${donde}: el «¿Por qué?» de ${f.nombre} sale raro («${String(t).slice(0, 160)}»)`);
  }
  return mal;
}

async function persona(nombre, plan) {
  console.log(`\n${nombre}`);
  const t = await montar();
  const problemas = [], semanas = [];
  for (let k = 1; k <= SEMANAS; k++) {
    const s = await t.semana(plan(k));
    semanas.push(s);
    problemas.push(...revisarSemana(s, nombre, k));
    if (process.env.FBE_DIAG === '2') for (const f of s.rev?.porque || []) if (f.paso?.nombre || (f.frenos || []).length) console.log(`        s${f.sesion + 1} ${f.nombre}: ${f.paso?.nombre || '-'}${f.paso?.nuevo ? '*' : ''} ${f.antes?.kg}kg×${f.antes?.series} → ${f.despues?.kg}kg×${f.despues?.series} [${(f.frenos || []).join(',')}]`);
    if (process.env.FBE_DIAG) console.log(`    · semana ${k}: ${s.rev?.semana} · ${s.rev?.porque?.length ?? 0} tarjetas · pasos ${[...new Set((s.rev?.porque || []).map((f) => f.paso?.nombre).filter(Boolean))].join('/') || '-'} · frenos ${[...new Set((s.rev?.porque || []).flatMap((f) => f.frenos || []))].join('/') || '-'} · nota «${String(s.rev?.nota || '').slice(0, 90)}»`);
  }
  return { t, semanas, problemas };
}

// ---------- 1. El que progresa: lo de arriba del rango, sobrándole 2 ----------
{
  const { semanas, problemas } = await persona('Tomás progresa', () => ({ modo: 'progresa' }));
  check(problemas.length === 0, `doce semanas sin nada raro${problemas.length ? `:\n      ${problemas.slice(0, 8).join('\n      ')}` : ''}`);
  const kg = (s, lista) => Math.max(0, ...lista.filter((p) => p.carga_sugerida_kg != null).map((p) => Number(p.carga_sugerida_kg)));
  const primero = semanas[0], ultimo = semanas[semanas.length - 1];
  const suben = ultimo.nuevas.filter((p) => { const a = primero.antes.find((q) => q.ejercicio_id === p.ejercicio_id); return a && p.carga_sugerida_kg != null && Number(p.carga_sugerida_kg) > Number(a.carga_sugerida_kg || 0); });
  check(suben.length >= 2 && kg(null, ultimo.nuevas) >= kg(null, primero.antes), `y va subiendo de peso (${suben.length} ejercicios con más kilos que al empezar)`);
  const descargas = semanas.filter((s) => s.rev?.semana === 'descarga').length;
  check(descargas <= 3, `descargas razonables (${descargas} en doce semanas)`);
}

// ---------- 2. El que se atasca: los mismos kilos y repeticiones, al límite ----------
{
  const { t, semanas, problemas } = await persona('Tomás se atasca', () => ({ modo: 'atascado' }));
  check(problemas.length === 0, `doce semanas sin nada raro${problemas.length ? `:\n      ${problemas.slice(0, 8).join('\n      ')}` : ''}`);
  // con los mismos kilos y repeticiones al límite, la app no puede dejarle igual para siempre: en algo tiene que cambiar
  const primero = semanas[0], ultimo = semanas[semanas.length - 1];
  const cambian = ultimo.nuevas.filter((p) => { const a = primero.antes.find((q) => q.ejercicio_id === p.ejercicio_id); return a && !p.ejercicio?.por_tiempo && (Number(p.carga_sugerida_kg || 0) !== Number(a.carga_sugerida_kg || 0) || p.series !== a.series); });
  check(cambian.length >= 1, `atascado doce semanas, la app hace algo (${cambian.length} ejercicios con otros kilos o series)`);
  // (16/12/2026, Pelayo, 13:05) si le queda la duda de su esfuerzo, espera su serie de referencia como mucho dos semanas:
  // la frase sale solo la primera, y a la tercera ese ejercicio ya está en la escalera
  const conRef = (s) => new Set((s.rev?.porque || []).filter((f) => f.paso?.nombre === 'referencia').map((f) => f.ejercicio_id));
  const nuevaRef = (s) => new Set((s.rev?.porque || []).filter((f) => f.paso?.nombre === 'referencia' && f.paso?.nuevo).map((f) => f.ejercicio_id));
  const veces = {}, primeraRef = {};
  semanas.forEach((s, k) => {
    for (const id of nuevaRef(s)) veces[id] = (veces[id] || 0) + 1;
    for (const id of conRef(s)) if (primeraRef[id] == null) primeraRef[id] = k;
  });
  const esperan = Object.keys(primeraRef);
  const lineasRef = semanas.filter((s) => /una serie de referencia/.test(s.rev?.nota || '')).length;
  check(esperan.length >= 1 && esperan.every((id) => veces[id] === 1) && lineasRef === 1,
    `la serie de referencia se propone una vez por ejercicio, y la frase de la nota sale una sola semana (${esperan.length} ejercicios; frase en ${lineasRef} semanas)`);
  const tarda = esperan.map((id) => semanas.slice(primeraRef[id]).findIndex((s) => !conRef(s).has(id)));
  check(esperan.length >= 1 && tarda.every((k) => k >= 1 && k <= 2) && esperan.every((id) => semanas.slice(primeraRef[id] + 2).some((s) => (s.rev?.porque || []).some((f) => f.ejercicio_id === id && ['lento', 'serie', 'tecnica', 'baja', 'cambiar'].includes(f.paso?.nombre)))),
    `sin hacerla, como mucho dos semanas esperando; después, su escalera (esperas de ${tarda.join(', ')} semanas)`);
}

// ---------- 3. El que llega mal: siempre «mal», lo de abajo del rango ----------
{
  const { semanas, problemas } = await persona('Tomás llega mal', () => ({ modo: 'mal' }));
  check(problemas.length === 0, `doce semanas sin nada raro${problemas.length ? `:\n      ${problemas.slice(0, 8).join('\n      ')}` : ''}`);
  const minimo = Math.min(...semanas.flatMap((s) => s.nuevas.filter((p) => !p.ejercicio?.por_tiempo).map((p) => p.series)));
  check(minimo >= 1, `nunca se queda sin series (como poco ${minimo})`);
  const seguidas = semanas.reduce((m, s, i) => (s.rev?.semana === 'descarga' && semanas[i - 1]?.rev?.semana === 'descarga' && semanas[i - 2]?.rev?.semana === 'descarga' ? m + 1 : m), 0);
  check(seguidas === 0, 'nunca tres descargas seguidas');
}

// ---------- 4. El que falla: dos semanas a medias y tres sin entrenar; después, vuelve ----------
{
  const plan = (k) => (k <= 2 ? { modo: 'progresa', cuantas: 1 } : k === 3 ? { modo: 'progresa', cuantas: 0, salto: 3 } : { modo: 'progresa' });
  const { semanas, problemas } = await persona('Tomás falla y vuelve', plan);
  check(problemas.filter((x) => !/semana 3:/.test(x)).length === 0, `sin nada raro, ni a la vuelta${problemas.length ? `:\n      ${problemas.slice(0, 8).join('\n      ')}` : ''}`);
  const vuelta = semanas[2];
  const bajan = vuelta.nuevas.filter((p) => { const a = vuelta.antes.find((q) => q.ejercicio_id === p.ejercicio_id && q.sesion_orden === p.sesion_orden); return a && a.carga_sugerida_kg != null && p.carga_sugerida_kg != null && Number(p.carga_sugerida_kg) < Number(a.carga_sugerida_kg); });
  const menos = vuelta.nuevas.filter((p) => { const a = vuelta.antes.find((q) => q.ejercicio_id === p.ejercicio_id && q.sesion_orden === p.sesion_orden); return a && p.series < a.series; });
  check(bajan.length >= 1 || menos.length >= 1, `tras tres semanas sin entrenar, vuelve con menos (${bajan.length} ejercicios con menos kilos, ${menos.length} con menos series)`);
  check(semanas.slice(3).every((s) => s.nueva), 'y después sigue preparándole cada semana');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
