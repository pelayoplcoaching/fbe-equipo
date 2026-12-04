// (4/12/2026, capítulo de esfuerzo, entrega de FBE Equipo) En la demo de FBE Equipo. Lo llama e2e.test.mjs y se puede
// lanzar suelto (npm run build && node test/e2e-esfuerzo-editor.mjs).
//   · Pelayo, en el editor de Ana: pone un ejercicio «Serie a serie» y, con un toque, «Esfuerzo en escalera» rellena el RPE
//     de cada serie según su tipo (se deshace de una vez);
//   · al publicar, le avisa de un básico con todas las series a RPE 9 o más (y puede publicar igual);
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarEsfuerzoEditor({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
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
    const modo = (i) => fila(i).locator('select.backoff');
    const detalle = (i) => fila(i).locator('.detalle-series');
    const rpes = async (i) => detalle(i).locator('input[data-celda="rpe"]').evaluateAll((xs) => xs.map((x) => x.value));
    // --- «Esfuerzo en escalera» en un básico: 6-7-8 con tres series
    const iBasico = nombres.findIndex((n) => /sentadilla|press de banca|press banca|peso muerto|press militar/i.test(n) && !/máquina|maquina|mancuerna|goblet|rumano/i.test(n));
    if (iBasico < 0) throw new Error(`sin un básico con barra en la primera sesión de la demo: ${nombres.join(', ')}`);
    await modo(iBasico).selectOption('detalle');
    await guardado();
    await detalle(iBasico).waitFor({ timeout: 8000 });
    const nSeries = await detalle(iBasico).locator('[data-fila]').count();
    const boton = detalle(iBasico).locator('button[data-escalera=""]');
    const tBoton = (await boton.textContent().catch(() => '') || '').trim();
    const espera = nSeries === 1 ? ['8'] : nSeries === 2 ? ['7', '8'] : ['6', ...Array.from({ length: nSeries - 2 }, () => '7'), '8'];
    check(await boton.count() === 1 && tBoton === `Esfuerzo en escalera (${espera.join('-')})` && await detalle(iBasico).locator('button[data-escalera="limite"]').count() === 0,
      `en «Serie a serie», un básico (${nombres[iBasico]}, ${nSeries} series) tiene «${tBoton}», sin la opción de la última a 10`);
    await boton.click();
    await guardado();
    check(await hasta(async () => (await rpes(iBasico)).join('-') === espera.join('-')), `un toque pone el RPE de cada serie (${(await rpes(iBasico)).join('-')})`);
    await revisar('esfuerzo en escalera');
    // --- en un ejercicio pequeño, también con la última a 10
    const iPeq = nombres.findIndex((n) => /curl|elevaciones|extensi[oó]n de tr[ií]ceps|face pull|p[aá]jaros|gemelo/i.test(n));
    if (iPeq >= 0) {
      await modo(iPeq).selectOption('detalle');
      await guardado();
      await detalle(iPeq).waitFor({ timeout: 8000 });
      const lim = detalle(iPeq).locator('button[data-escalera="limite"]');
      const hayLim = await lim.count() === 1;
      if (hayLim) { await lim.click(); await guardado(); }
      const r = await rpes(iPeq);
      check(hayLim && r.length >= 2 && r[r.length - 1] === '10' && r.slice(0, -1).every((x) => x === '9'), `un ejercicio pequeño (${nombres[iPeq]}) ofrece además «Con la última a 10» (${r.join('-')})`);
      await modo(iPeq).selectOption('');
      await guardado();
    } else check(true, `(sin un ejercicio pequeño en esta sesión de la demo: ${nombres.join(', ')}; la escalera de los pequeños se comprueba en test/esfuerzo-editor.test.mjs)`);
    // --- antes de publicar: el básico, con todas las series a 9 o más
    const celdas = detalle(iBasico).locator('input[data-celda="rpe"]');
    for (let k = 0; k < nSeries; k++) { await celdas.nth(k).fill('9'); await celdas.nth(k).dispatchEvent('change'); await guardado(); }
    await p.getByRole('button', { name: 'Publicar al atleta' }).click();
    const rev = p.getByRole('dialog').last();
    const conRev = await rev.locator('.lista-avisos li').first().waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
    const tr = conRev ? (await rev.textContent()).replace(/\s+/g, ' ') : '';
    check(conRev && tr.includes(`${nombres[iBasico]}: todas las series a RPE 9 o más en un básico.`), `al publicar, avisa del básico con todas las series a 9 o más [${tr.slice(0, 200)}]`);
    await revisar('antes de publicar, con el esfuerzo de un básico');
    if (conRev) { await rev.getByRole('button', { name: 'Volver al editor' }).click(); await hay(p.getByRole('dialog'), 0); }
    await ctx.close();
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
    await ctx.close().catch(() => {});
  }
  check(errores.length === 0, `el esfuerzo en el editor: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4178);
  const navegador = await chromium.launch();
  console.log('El esfuerzo en el editor');
  await probarEsfuerzoEditor({ navegador, check, base: 'http://localhost:4178' });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
