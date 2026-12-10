// (3/12/2026, capítulo de técnicas avanzadas, entrega 1) En la demo de FBE Equipo. Lo llama e2e.test.mjs y se puede lanzar
// suelto (npm run build && node test/e2e-avanzadas.mjs).
//   · Pelayo, en el editor de Ana: elige la técnica de la última serie con el selector (escribe la nota de siempre), al
//     publicar le avisa si va en un básico con barra, y al quitarla la nota se va;
//   · Ana, en su sesión: el botón «Última serie: serie descendente», su ficha con el texto nuevo y, al acabar la última
//     serie, lo que toca («Ahora, serie descendente: baja a…»);
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarAvanzadas({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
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

  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-ES', bypassCSP: true });
  try {
    await abrir(ctx);
    const total = await filas().count();
    const nombres = [];
    for (let i = 0; i < total; i++) nombres.push(await nombreDe(i));
    const selector = (i) => fila(i).locator('select[data-tecnica]');
    const nota = (i) => fila(i).locator('input[aria-label="Nota para el atleta"]');
    // --- el selector escribe la nota que la sesión ya sabe leer
    const opciones = await selector(0).locator('option').allTextContents();
    check(opciones.length === 7 && opciones[0] === 'Sin técnica en la última serie' && opciones.includes('Última serie: parciales en estiramiento') && opciones.includes('Última serie: estiramiento con carga'),
      `cada ejercicio tiene su selector de técnica: ninguna y las seis de la última serie [${opciones.length}]`);
    const notaAntes = (await nota(0).count()) ? await nota(0).inputValue() : '';
    await selector(0).selectOption('myo-reps');
    await guardado();
    check(await hasta(async () => (await nota(0).inputValue().catch(() => '')) === [notaAntes, 'Técnica (última serie): myo-reps.'].filter(Boolean).join(' ')), `elegir «myo-reps» escribe la nota del ejercicio (${nombres[0]})`);
    await selector(0).selectOption('serie-descendente');
    await guardado();
    check(await hasta(async () => /Técnica \(última serie\): serie descendente\.$/.test(await nota(0).inputValue().catch(() => '')) && !/myo-reps/.test(await nota(0).inputValue())), 'cambiarla cambia la nota, sin dejar la anterior');
    await revisar('el selector de técnica');
    // --- antes de publicar: una técnica en un básico con barra
    const iBasico = nombres.findIndex((n) => /sentadilla|press de banca|press banca|peso muerto|press militar/i.test(n) && !/máquina|maquina|mancuerna|goblet|rumano/i.test(n));
    if (iBasico >= 0) {
      if (iBasico !== 0) { await selector(iBasico).selectOption('myo-reps'); await guardado(); }
      await p.getByRole('button', { name: 'Publicar al atleta' }).click();
      const rev = p.getByRole('dialog').last();
      const conRev = await rev.locator('.lista-avisos li').first().waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      const tr = conRev ? (await rev.textContent()).replace(/\s+/g, ' ') : '';
      check(conRev && /lleva (myo-reps|serie descendente): en un básico con barra, mejor no\./.test(tr), `al publicar, avisa de la técnica en un básico con barra (${nombres[iBasico]}) [${tr.slice(0, 160)}]`);
      await revisar('antes de publicar, con técnica en un básico');
      if (conRev) { await rev.getByRole('button', { name: 'Volver al editor' }).click(); await hay(p.getByRole('dialog'), 0); }
      if (iBasico !== 0) { await selector(iBasico).selectOption(''); await guardado(); }
    } else check(true, `(sin un básico con barra en esta sesión de la demo: ${nombres.join(', ')}; el aviso se comprueba en test/tecnicas.test.mjs)`);
    // --- quitarla
    await selector(0).selectOption('');
    await guardado();
    check(await hasta(async () => ((await nota(0).count()) ? await nota(0).inputValue() : '') === notaAntes), 'y «Sin técnica» la quita, dejando lo demás como estaba');

    // --- Ana, en su sesión: se le pone la técnica (como su coach) en los ejercicios pequeños y de máquina de su semana
    // (cada contexto del navegador tiene su demo: se pone en el del móvil de Ana, ya abierto, y antes de entrar)
    const ponerla = () => p.evaluate(async () => {
      const d = window.__fbeDemo;
      const ana = (await d.select('atletas', {})).find((a) => /Ana López/.test(a.nombre));
      const bloques = (await d.select('bloques', { eq: { atleta_id: ana.id } })).filter((b) => !b.es_plantilla && b.estado === 'activo');
      const hoy = new Date().toISOString().slice(0, 10);
      const semanas = (await d.select('semanas', {})).filter((w) => bloques.some((b) => b.id === w.bloque_id) && w.programacion === 'programada' && String(w.fecha_inicio || '').slice(0, 10) <= hoy)
        .sort((a, b) => String(b.fecha_inicio).localeCompare(String(a.fecha_inicio)));
      if (!semanas.length) return { error: 'Ana no tiene semana publicada' };
      const sesiones = await d.select('sesiones', { eq: { semana_id: semanas[0].id } });
      const pautas = await d.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((s) => s.id) } });
      const ejercicios = await d.select('ejercicios', {});
      let n = 0;
      for (const x of pautas) {
        const e = ejercicios.find((y) => y.id === x.ejercicio_id) || {};
        const tipos = Array.isArray(e.tipo) ? e.tipo : [];
        if (tipos.includes('basico') || e.por_tiempo || !(x.series >= 1)) continue;
        await d.update('sesion_ejercicios', { notas_coach: 'Técnica (última serie): serie descendente.' }, { eq: { id: x.id } });
        n += 1;
      }
      return { n };
    });
    await p.close();
    await ctx.close();
    const movil = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    p = await movil.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo`);
    if (!(await p.getByRole('heading', { name: 'Entra en tu cuenta' }).isVisible().catch(() => false))) {
      await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/-sesion$/.test(k) && /^fbe-demo/.test(k)) localStorage.removeItem(k); });
      await p.goto(`${base}/?demo`);
    }
    await p.waitForFunction(() => !!window.__fbeDemo, null, { timeout: 15000 });
    const puesta = await ponerla();
    if (puesta.error) throw new Error(puesta.error);
    await p.getByRole('button', { name: /Ana/ }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.waitForTimeout(800);
    await cerrarDialogos();
    await p.getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).first().click();
    const portada = p.locator('.portada-vista');
    if (await portada.waitFor({ timeout: 8000 }).then(() => true).catch(() => false)) await portada.getByRole('button', { name: /^\s*Empezar\s*$/ }).last().click();
    await p.locator('.ejercicio').first().waitFor({ timeout: 15000 });
    if (await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).count()) await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).click();
    await cerrarDialogos();
    const chip = p.locator('.tec-chip[data-tec="serie-descendente"]').first();
    const conChip = await chip.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
    check(conChip && /Última serie: serie descendente/.test(await chip.textContent()), `Ana, en su sesión: el botón «Última serie: serie descendente» bajo el ejercicio [${puesta.n} puestas]`);
    if (conChip) {
      await chip.scrollIntoViewIfNeeded();
      await chip.click();
      const ficha = p.getByRole('dialog', { name: 'Serie descendente' });
      await ficha.waitFor({ timeout: 8000 });
      const tf = await ficha.innerText();
      check(/de 3 a 5 repeticiones más, sin descansar\. Una sola bajada\./.test(tf) && /Solo en la última serie de este músculo\./.test(tf), 'su ficha, con el texto del capítulo y «Solo en la última serie de este músculo»');
      await revisar('la ficha de la serie descendente');
      await p.keyboard.press('Escape');
      await ficha.waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
      const ej = p.locator('.ejercicio', { has: p.locator('.tec-chip[data-tec="serie-descendente"]') }).first();
      const teclado = p.locator('.teclado-serie');
      const despejar = async () => {
        const t = p.locator('.temporizador');
        if (await t.count()) { await t.getByRole('button', { name: /^(Saltar|Cerrar)$/ }).first().click({ timeout: 4000 }).catch(() => {}); await t.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}); }
        if (await teclado.count()) { await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {}); await teclado.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}); }
        await p.locator('.toast').waitFor({ state: 'detached', timeout: 9000 }).catch(() => {});
      };
      const series = await ej.locator('.serie[data-n]').count();
      for (let n = 1; n <= series; n++) {
        await despejar();
        await ej.locator(`.serie[data-n="${n}"]`).scrollIntoViewIfNeeded();
        const kgC = ej.getByLabel(new RegExp(`^(Kilos|Libras)[^·]* de la serie ${n}`)).first();
        if (!(await kgC.inputValue())) await kgC.fill('40');
        const rC = ej.getByLabel(`Repeticiones de la serie ${n}`);
        if (!(await rC.inputValue())) await rC.fill('10');
        if (await teclado.count()) await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {});
        await ej.getByRole('button', { name: `Marcar la serie ${n} como hecha` }).click();
        await ej.getByRole('button', { name: `Quitar la serie ${n}` }).waitFor({ timeout: 8000 });
      }
      await despejar();
      const guia = ej.locator('[data-tecnica-guia]');
      const conGuia = await guia.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      const tg = conGuia ? (await guia.innerText()).trim() : '';
      check(conGuia && /^Ahora, serie descendente: (baja a [\d,.]+ (kg|lb)|quita un 20-30 %) y haz de 3 a 5 más, sin descansar\.$/.test(tg), `al acabar la última serie (${series}), lo que toca: «${tg}»`);
      // (al acabar el ejercicio la tarjeta se recoloca: se espera a que pare y la guía tiene que seguir a la vista)
      await p.waitForTimeout(1800);
      const sigue = await guia.isVisible().catch(() => false);
      check(sigue, 'y sigue a la vista mientras hace la técnica (no se va al acabar el ejercicio)');
      if (sigue) await guia.scrollIntoViewIfNeeded().catch(() => {});
      // (4/12/2026, entrega 2, migración 125: la demo la tiene) «¿Cuántas de más?»: se apunta en su última serie, sin sumarse
      const campo = ej.locator('form[data-tec-mas]');
      const conCampo = await campo.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      check(conCampo && /¿Cuántas de más\?/.test(await campo.innerText()), 'debajo, «¿Cuántas de más?»');
      if (conCampo) {
        await campo.getByLabel('¿Cuántas de más?').fill('5');
        await campo.getByRole('button', { name: 'Apuntar' }).click();
        const hecho = ej.locator('[data-tec-mas-hecho]');
        const conHecho = await hecho.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
        check(conHecho && /\+5 en la descendente/.test(await hecho.innerText()), `al apuntarlo: «${conHecho ? (await hecho.innerText()).trim() : ''}»`);
        const enDemo = await p.evaluate(async () => {
          const d = window.__fbeDemo;
          const xs = (await d.select('series', {})).filter((x) => x.tecnica);
          return xs.map((x) => ({ numero: x.numero, reps: x.reps, tecnica: x.tecnica, reps_extra: x.reps_extra }));
        });
        check(enDemo.length === 1 && enDemo[0].numero === series && enDemo[0].tecnica === 'serie-descendente' && enDemo[0].reps_extra === 5 && enDemo[0].reps === 10, `queda en su última serie, sin sumarse a sus repeticiones (${JSON.stringify(enDemo)})`);
      }
      await revisar('la técnica guiada');
      await p.emulateMedia({ colorScheme: 'dark' });
      await revisar('la técnica guiada, en oscuro');
      await p.emulateMedia({ colorScheme: 'light' });
    }
    await movil.close();
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
    await ctx.close().catch(() => {});
  }
  check(errores.length === 0, `técnicas avanzadas: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4177);
  const navegador = await chromium.launch();
  console.log('Técnicas avanzadas, entrega 1');
  await probarAvanzadas({ navegador, check, base: 'http://localhost:4177' });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
