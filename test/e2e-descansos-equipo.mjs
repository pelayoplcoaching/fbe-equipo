// (4/12/2026, capítulo de descansos entre series, FBE Equipo, punto 10) En la demo. Lo llama e2e.test.mjs y se puede lanzar
// suelto (npm run build && node test/e2e-descansos-equipo.mjs).
//   · Pelayo, en el editor del programa de Ana: pone en superserie los dos primeros ejercicios de la sesión y, al publicar,
//     sale el aviso de la superserie (un básico con barra, o dos del mismo músculo);
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarDescansosEquipo({ navegador, check, base = 'http://localhost:4174' }) {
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

    // ---------------------------------------------------------------- dos en superserie, al publicar
    const nombres = [(await fila(0).locator('.btn-ejercicio').textContent()).trim(), (await fila(1).locator('.btn-ejercicio').textContent()).trim()];
    const ss = (i) => fila(i).locator('td[data-col="Superserie"] select');
    const antes = [await ss(0).inputValue(), await ss(1).inputValue()];
    const letra = await ss(0).evaluate((el) => [...el.options].map((o) => o.value).find((v) => v));
    await ss(0).selectOption(letra); await guardado();
    await ss(1).selectOption(letra); await guardado();
    await p.getByRole('button', { name: 'Publicar al atleta' }).click();
    const rev = p.getByRole('dialog').last();
    const conRev = await rev.locator('.lista-avisos li').first().waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
    const tr = conRev ? (await rev.textContent()).replace(/\s+/g, ' ') : '';
    const sale = /en superserie: un básico con barra rinde menos sin su descanso entero\.|Superserie con dos ejercicios de [a-záéíóúñ ]+: el segundo saldrá con menos repeticiones\./.test(tr);
    check(conRev && sale, `con ${nombres.join(' y ').toLowerCase()} en superserie, al publicar avisa [${(tr.match(/[^.]*(en superserie: un básico|Superserie con dos)[^.]*\./) || [tr.slice(0, 160)])[0]}]`);
    if (conRev) { await revisar('antes de publicar, con el aviso de la superserie'); await rev.getByRole('button', { name: 'Volver al editor' }).click(); await hay(p.getByRole('dialog'), 0); }
    await ss(1).selectOption(antes[1] || ''); await guardado();
    await ss(0).selectOption(antes[0] || ''); await guardado();
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  await ctx.close().catch(() => {});
  check(errores.length === 0, `descansos entre series en FBE Equipo: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4183);
  const navegador = await chromium.launch();
  console.log('Descansos entre series en FBE Equipo');
  await probarDescansosEquipo({ navegador, check, base: 'http://localhost:4183' });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
