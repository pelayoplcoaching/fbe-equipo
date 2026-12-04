// (4/12/2026, capítulo de carga y repeticiones, FBE Equipo, puntos 11, 12 y 14) En las demos. Lo llama e2e.test.mjs y se
// puede lanzar suelto (npm run build && node test/e2e-carga-equipo.mjs).
//   · Pelayo, en el editor del programa de Ana: «Por repeticiones» bajo las series por músculo;
//   · con un ejercicio de 1 a 2 repeticiones, al publicar: «… fuera de una semana de peaking»;
//   · en la demo de FBE Esencial, el informe del catálogo trae el reparto por repeticiones de cada rutina;
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarCargaEquipo({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  let p = null;
  const hay = async (loc, n, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await loc.count() === n) return true; await p.waitForTimeout(100); } return (await loc.count()) === n; };
  const hasta = async (fn, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(120); } return !!(await fn().catch(() => false)); };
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
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  const sesion = () => p.locator('section.editor-sesion').first();
  const fila = (i) => sesion().locator('table.tabla-pauta > tbody > tr[data-fila]').nth(i);
  const guardado = () => hasta(async () => (await p.locator('.guardado').first().textContent()).trim() === 'Guardado');
  try {
    p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo`);
    await Promise.race([p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor({ timeout: 20000 }).catch(() => {}), p.locator('nav.tabs').waitFor({ timeout: 20000 }).catch(() => {})]);
    if (await p.getByRole('heading', { name: 'Entra en tu cuenta' }).isVisible().catch(() => false)) await p.getByRole('button', { name: /Pelayo/ }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos();
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: /Programa/ }).first().click();
    await p.locator('.semanas-tabs').waitFor();
    await sesion().waitFor();

    // ---------------------------------------------------------------- «Por repeticiones»
    const linea = p.locator('[data-reps-reparto]').first();
    const sale = await linea.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    const t = sale ? (await linea.locator('span').first().textContent()).trim() : '';
    check(sale && /^Por repeticiones: \d+ % de 1 a 5 · \d+ % de 6 a 15 · \d+ % de más de 15\.$/.test(t), `bajo las series por músculo, «Por repeticiones» [${t}]`);
    if (sale) { await linea.scrollIntoViewIfNeeded(); await revisar('«Por repeticiones» en el editor'); }

    // ---------------------------------------------------------------- «Antes de publicar»: de 1 a 2 repeticiones
    const nombre = (await fila(0).locator('.btn-ejercicio').textContent()).trim();
    const de = fila(0).locator('td[data-col="Reps de"] input'), a = fila(0).locator('td[data-col="Reps a"] input');
    const antes = [await de.inputValue(), await a.inputValue()];
    await de.fill('1'); await de.dispatchEvent('change'); await guardado();
    await a.fill('2'); await a.dispatchEvent('change'); await guardado();
    await p.getByRole('button', { name: 'Publicar al atleta' }).click();
    const rev = p.getByRole('dialog').last();
    const conRev = await rev.locator('.lista-avisos li').first().waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
    const tr = conRev ? (await rev.textContent()).replace(/\s+/g, ' ') : '';
    check(conRev && tr.includes(`${nombre}: de 1 a 2 repeticiones fuera de una semana de peaking.`), `con ${nombre.toLowerCase()} de 1 a 2, al publicar avisa [${(tr.match(/[^.]*fuera de una semana de peaking\./) || [tr.slice(0, 160)])[0]}]`);
    if (conRev) { await revisar('antes de publicar, con el aviso de repeticiones'); await rev.getByRole('button', { name: 'Volver al editor' }).click(); await hay(p.getByRole('dialog'), 0); }
    await a.fill(antes[1] || '8'); await a.dispatchEvent('change'); await guardado();
    await de.fill(antes[0] || '6'); await de.dispatchEvent('change'); await guardado();

    // ---------------------------------------------------------------- el informe del catálogo, por repeticiones
    await p.goto(`${base}/?demo=esencial`);
    await Promise.race([p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor({ timeout: 20000 }).catch(() => {}), p.locator('nav.tabs').waitFor({ timeout: 20000 }).catch(() => {})]);
    if (await p.getByRole('heading', { name: 'Entra en tu cuenta' }).isVisible().catch(() => false)) await p.locator('button', { hasText: 'Panel de atletas' }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos();
    const seccion = p.locator('[data-catalogo-volumen]');
    await seccion.waitFor({ state: 'attached', timeout: 20000 }).catch(() => {});
    const plegado = p.locator('details:not([open])', { has: seccion }).first();
    if (await plegado.count()) await plegado.locator('summary').first().click();
    const hayInforme = await seccion.waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
    if (!hayInforme) check(false, 'en Atletas, el informe del catálogo');
    else {
      await seccion.scrollIntoViewIfNeeded();
      await seccion.getByRole('button', { name: 'Ver el informe' }).click();
      const inf = p.locator('[data-catalogo-informe]');
      await inf.waitFor({ timeout: 20000 }).catch(() => {});
      const todas = inf.getByRole('button', { name: /^Ver todas/ });
      if (await todas.count()) await todas.click();
      const reps = inf.locator('[data-rutina-reps]');
      await reps.first().waitFor({ timeout: 10000 }).catch(() => {});
      const tReps = (await reps.first().textContent().catch(() => '')).trim();
      check((await reps.count()) >= 1 && /^Por repeticiones: \d+ % de 1 a 5 · \d+ % de 6 a 15 · \d+ % de más de 15\.( \(rutina de fuerza\))?$/.test(tReps), `cada rutina del informe, con su reparto por repeticiones [${await reps.count()} · ${tReps}]`);
      await revisar('el informe del catálogo, con las repeticiones');
    }
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  await ctx.close().catch(() => {});
  check(errores.length === 0, `carga y repeticiones en FBE Equipo: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4182);
  const navegador = await chromium.launch();
  console.log('Carga y repeticiones en FBE Equipo');
  await probarCargaEquipo({ navegador, check, base: 'http://localhost:4182' });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
