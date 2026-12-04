// (4/12/2026, capítulo de sobrecarga progresiva, FBE Equipo, puntos 17 y 18) En la demo de FBE Equipo. Lo llama
// e2e.test.mjs y se puede lanzar suelto (npm run build && node test/e2e-sobrecarga-equipo.mjs).
//   · Pelayo, en «Programar según FBE» de Ana: un ejercicio que lleva semanas igual trae «Para salir del atasco» con sus
//     herramientas en orden y la recomendada primero; elige «Bajar más despacio» y, al aplicar, la frase queda en la
//     nota del ejercicio de la semana que se programa (lo demás, igual);
//   · en el editor, cinco series en un ejercicio pequeño: al publicar, el aviso de progresión;
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarSobrecargaEquipo({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  let p = null;
  const hay = async (loc, n, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await loc.count() === n) return true; await p.waitForTimeout(100); } return (await loc.count()) === n; };
  const hasta = async (fn, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(120); } return !!(await fn().catch(() => false)); };
  const foto = async (nombre) => { if (capturas) await p.screenshot({ path: `${capturas}/${nombre}.png` }); };
  async function revisar(paso) {
    const vista = p.viewportSize()?.width || 1280;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    await p.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 1500)),
    ]));
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
  }
  const cerrarDialogos = async () => {
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { await b.click(); hecho = true; break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
    }
  };
  async function abrir(ctx) {
    p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Pelayo/ }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos();
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: /Programa/ }).first().click();
    await p.locator('.semanas-tabs').waitFor();
    await p.locator('section.editor-sesion').first().waitFor();
  }
  const sesion = () => p.locator('section.editor-sesion').first();
  const filas = () => sesion().locator('table.tabla-pauta > tbody > tr[data-fila]');
  const fila = (i) => filas().nth(i);
  const nombreDe = async (i) => (await fila(i).locator('.btn-ejercicio').textContent()).trim();
  const guardado = () => hasta(async () => (await p.locator('.guardado').first().textContent()).trim() === 'Guardado');
  const deshacer = () => p.getByRole('button', { name: 'Deshacer', exact: true });
  const kg = (i) => fila(i).locator('td[data-col="Kilos"] input');

  const sesiones = () => p.locator('section.editor-sesion');
  const menu = (loc, valor) => loc.selectOption(valor);
  const mas = (i) => fila(i).locator('select.mas-ejercicio');
  const semanaTab = (n) => p.locator('.semanas-tabs button', { hasText: new RegExp(`^S${n}`) }).first();
  const rehacer = () => p.getByRole('button', { name: 'Rehacer', exact: true });

  const NOTA_LENTO = 'Baja en tres segundos las dos últimas repeticiones de cada serie.';
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  try {
    p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Pelayo/ }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos();
    // ---------------------------------------------------------------- un ejercicio de Ana, igual en todas sus semanas hechas
    await p.waitForFunction(() => !!window.__fbeDemo, null, { timeout: 15000 });
    const atasco = await p.evaluate(async () => {
      const d = window.__fbeDemo;
      const ana = (await d.select('atletas', {})).find((a) => /Ana López/.test(a.nombre));
      const bloques = (await d.select('bloques', { eq: { atleta_id: ana.id } })).filter((b) => !b.es_plantilla && b.estado === 'activo');
      const semanas = (await d.select('semanas', {})).filter((w) => bloques.some((b) => b.id === w.bloque_id));
      const sesiones = (await d.select('sesiones', {})).filter((s) => semanas.some((w) => w.id === s.semana_id));
      const pautas = (await d.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((s) => s.id) } }));
      const ejercicios = await d.select('ejercicios', {});
      const series = (await d.select('series', { in: { sesion_ejercicio_id: pautas.map((x) => x.id) } }));
      // el ejercicio (ni básico ni por tiempo) con series en más semanas
      const semanaDe = (x) => sesiones.find((s) => s.id === x.sesion_id)?.semana_id;
      const cuenta = {};
      for (const x of pautas) { if (!series.some((s) => s.sesion_ejercicio_id === x.id && Number(s.reps) > 0)) continue; (cuenta[x.ejercicio_id] ||= new Set()).add(semanaDe(x)); }
      const vale = (id) => { const e = ejercicios.find((y) => y.id === id) || {}; const t = Array.isArray(e.tipo) ? e.tipo : []; return t.length && !t.includes('basico') && !e.por_tiempo; };
      const elegido = Object.entries(cuenta).filter(([id, ws]) => vale(id) && ws.size >= 4).sort((a, b) => b[1].size - a[1].size)[0];
      if (!elegido) return { error: `ningún ejercicio pequeño o de máquina de Ana tiene series en cuatro semanas (${Object.entries(cuenta).map(([id, ws]) => `${ejercicios.find((y) => y.id === id)?.nombre}: ${ws.size}`).join(', ')})` };
      const [id] = elegido;
      let n = 0;
      for (const x of pautas.filter((q) => q.ejercicio_id === id)) for (const s of series.filter((q) => q.sesion_ejercicio_id === x.id && Number(q.reps) > 0)) { await d.update('series', { kg: 20, reps: 10, rpe: 8, rir: null }, { eq: { id: s.id } }); n += 1; }
      return { atletaId: ana.id, ejercicioId: id, nombre: ejercicios.find((y) => y.id === id).nombre, semanas: elegido[1].size, series: n };
    });
    if (atasco.error) throw new Error(atasco.error);
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: /Programa/ }).first().click();
    await p.locator('.semanas-tabs').waitFor();
    const botonFbe = p.getByRole('button', { name: 'Programar según FBE', exact: true });
    await botonFbe.waitFor({ timeout: 15000 });
    await botonFbe.click();
    const hoja = p.getByRole('dialog').last();
    await hoja.locator('.carga-sug').first().waitFor();
    // la fila atascada: la del ejercicio igualado si el motor la da por atascada (necesita cuatro semanas emparejadas en el
    // mismo hueco); si no, la primera que lo esté en la demo y tenga «Bajar más despacio»
    let filaFbe = hoja.locator('.carga-sug', { hasText: atasco.nombre }).first();
    if (!(await filaFbe.locator('[data-arbol]').waitFor({ timeout: 6000 }).then(() => true).catch(() => false))) {
      const otra = hoja.locator('.carga-sug', { has: p.locator('[data-arbol] button[data-herramienta="lento"]') }).first();
      if (await otra.count()) {
        const texto = ((await otra.textContent()) || '').trim();
        const e = await p.evaluate(async (tx) => (await window.__fbeDemo.select('ejercicios', {})).filter((x) => tx.startsWith(x.nombre)).sort((a, b) => b.nombre.length - a.nombre.length)[0] || null, texto);
        if (e) { filaFbe = otra; atasco.nombre = e.nombre; atasco.ejercicioId = e.id; atasco.semanas = 'la demo'; }
      }
    }
    const arbol = filaFbe.locator('[data-arbol]');
    const sale = await arbol.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
    const chips = sale ? await arbol.locator('button[data-herramienta]').evaluateAll((xs) => xs.map((x) => [x.dataset.herramienta, x.textContent.trim()])) : [];
    check(sale && /Lleva tres semanas sin mejorar/.test(await arbol.textContent()) && chips.length >= 3 && / \(recomendada\)$/.test(chips[0][1]) && chips.slice(1).every(([, t]) => !/recomendada/.test(t)) && chips[chips.length - 1][1] === 'Cambiarlo',
      `${atasco.nombre}, atascado (${atasco.semanas}): «Para salir del atasco», con sus herramientas en orden y la recomendada primero [${chips.map(([, t]) => t).join(' | ')}]`);
    if (!sale) throw new Error(`«Programar según FBE» no da por atascado ${atasco.nombre} [${atasco.series} series en ${atasco.semanas} semanas · filas: ${await hoja.locator('.carga-sug').count()} · parada: ${await hoja.locator('[data-arbol-parada]').count()} · árboles: ${await hoja.locator('[data-arbol]').count()} · la fila: ${((await filaFbe.textContent().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 420)}]`);
    await arbol.scrollIntoViewIfNeeded();
    await revisar('el árbol, a un toque');
    // «Cambiarlo» explica cómo; «Bajar más despacio» se elige y se aplica
    await arbol.locator('button[data-herramienta="cambiar"]').click();
    check(/Para cambiarlo, cierra esta hoja y toca su nombre en el editor/.test(await arbol.textContent()), '«Cambiarlo» dice cómo hacerlo en el editor (no cambia nada)');
    const lento = arbol.locator('button[data-herramienta="lento"]');
    if (!(await lento.count())) throw new Error(`«Bajar más despacio» no sale para ${atasco.nombre}: ${chips.map(([k]) => k).join(',')}`);
    await lento.click();
    check(await lento.getAttribute('aria-pressed') === 'true', '«Bajar más despacio» se elige de un toque');
    const casilla = filaFbe.locator('input[type=checkbox]').first();
    if (await casilla.count() && !(await casilla.isChecked())) await casilla.check();
    // solo esa fila: las demás se desmarcan para ver qué se aplica
    const otras = hoja.locator('.carga-sug input[type=checkbox]:checked');
    for (let i = (await otras.count()) - 1; i >= 0; i--) { const c = otras.nth(i); if (!(await c.evaluate((el, n) => (el.closest('.carga-sug')?.textContent || '').includes(n), atasco.nombre))) await c.uncheck(); }
    const notaAntes = await p.evaluate(async (a) => {
      const d = window.__fbeDemo;
      const bloques = (await d.select('bloques', { eq: { atleta_id: a.atletaId } })).filter((b) => !b.es_plantilla && b.estado === 'activo');
      const semanas = (await d.select('semanas', {})).filter((w) => bloques.some((b) => b.id === w.bloque_id)).sort((x, y) => (y.numero ?? 0) - (x.numero ?? 0));
      // (todas las semanas del bloque: la que se programa no tiene por qué ser la última, si hay más ya creadas)
      const sesiones = (await d.select('sesiones', {})).filter((s) => semanas.some((w) => w.id === s.semana_id));
      // (el ejercicio puede estar en dos sesiones de la semana: se guardan todas sus pautas y luego se mira la que cambió)
      const xs = (await d.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((s) => s.id) } })).filter((q) => q.ejercicio_id === a.ejercicioId);
      return xs.length ? xs.map((x) => ({ id: x.id, nota: x.notas_coach || '', series: x.series, kg: x.carga_sugerida_kg })) : null;
    }, atasco);
    await hoja.locator('.btn-primario').click();
    check(await hay(p.getByRole('dialog'), 0), 'al aplicar se cierra la hoja');
    // (al aplicar puede nacer la semana nueva, con pautas nuevas: se mira en la última semana que tenga entonces)
    const despues = notaAntes ? await (async () => { let x = null; await hasta(async () => { x = await p.evaluate(async (a) => {
      const d = window.__fbeDemo;
      const bloques = (await d.select('bloques', { eq: { atleta_id: a.atletaId } })).filter((b) => !b.es_plantilla && b.estado === 'activo');
      const semanas = (await d.select('semanas', {})).filter((w) => bloques.some((b) => b.id === w.bloque_id)).sort((x1, y1) => (y1.numero ?? 0) - (x1.numero ?? 0));
      // (todas las semanas del bloque: la que se programa no tiene por qué ser la última, si hay más ya creadas)
      const sesiones = (await d.select('sesiones', {})).filter((s) => semanas.some((w) => w.id === s.semana_id));
      return (await d.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((s) => s.id) } })).find((q) => q.ejercicio_id === a.ejercicioId && String(q.notas_coach || '').includes('Baja en tres segundos')) || null;
    }, atasco); return !!x; }); return x; })() : null;
    const antesDe = despues ? notaAntes.find((q) => q.id === despues.id) || notaAntes.find((q) => [q.nota, NOTA_LENTO].filter(Boolean).join(' ') === String(despues.notas_coach || '') && q.series === despues.series) : null;
    check(!!despues && !!antesDe && String(despues.notas_coach || '') === [antesDe.nota, NOTA_LENTO].filter(Boolean).join(' ') && despues.series === antesDe.series,
      `en la semana que se programa, la frase queda en la nota del ejercicio y las series no cambian («${despues?.notas_coach || ''}»)`);

    // ---------------------------------------------------------------- «Antes de publicar»: cinco series en un ejercicio pequeño
    await p.locator('section.editor-sesion').first().waitFor();
    const total = await filas().count();
    const nombres = [];
    for (let i = 0; i < total; i++) nombres.push(await nombreDe(i));
    const iPeq = nombres.findIndex((n) => /curl|elevaciones|extensi[oó]n de tr[ií]ceps|face pull|p[aá]jaros|gemelo/i.test(n));
    if (iPeq >= 0) {
      const celda = fila(iPeq).locator('td[data-col="Series"] input').first();
      await celda.fill('5');
      await celda.dispatchEvent('change');
      await guardado();
      await p.getByRole('button', { name: 'Publicar al atleta' }).click();
      const rev = p.getByRole('dialog').last();
      const conRev = await rev.locator('.lista-avisos li').first().waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      const tr = conRev ? (await rev.textContent()).replace(/\s+/g, ' ') : '';
      check(conRev && tr.includes(`${nombres[iPeq]}: cinco series o más en un ejercicio pequeño rinden poco.`), `al publicar, avisa de las cinco series en un ejercicio pequeño (${nombres[iPeq]}) [${tr.slice(0, 200)}]`);
      await revisar('antes de publicar, con un aviso de progresión');
      if (conRev) { await rev.getByRole('button', { name: 'Volver al editor' }).click(); await hay(p.getByRole('dialog'), 0); }
    } else check(true, `(sin un ejercicio pequeño en esta sesión de la demo: ${nombres.join(', ')}; los avisos se comprueban en test/progresion-editor.test.mjs)`);
    await ctx.close();
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
    await ctx.close().catch(() => {});
  }
  check(errores.length === 0, `sobrecarga progresiva en FBE Equipo: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4182);
  const navegador = await chromium.launch();
  console.log('Sobrecarga progresiva en FBE Equipo');
  await probarSobrecargaEquipo({ navegador, check, base: 'http://localhost:4182' });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
