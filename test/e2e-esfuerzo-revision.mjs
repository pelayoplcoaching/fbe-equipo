// (4/12/2026, capítulo de esfuerzo, entrega de FBE Equipo, punto 19) En la demo de FBE Equipo. Lo llama e2e.test.mjs y se
// puede lanzar suelto (npm run build && node test/e2e-esfuerzo-revision.mjs).
//   · Pelayo, en la revisión semanal: al abrir la semana de un atleta, «Esfuerzo de la semana» dice cómo se reparten sus
//     series (lejos del límite, cerca y al límite);
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarEsfuerzoRevision({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  let p = null;
  const hasta = async (fn, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(120); } return !!(await fn().catch(() => false)); };
  const foto = async (nombre) => { if (capturas) await p.screenshot({ path: `${capturas}/${nombre}.png`, fullPage: true }); };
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
  async function entrar(ctx) {
    p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Pelayo/ }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos();
    await irASeccion(p, 'Revisión semanal');
    await p.locator('.revision-fila').first().waitFor();
  }
  const filaDe = (nombre) => p.locator('.revision-lista > .revision-fila', { hasText: nombre }).first();

  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  try {
    await entrar(ctx);
    const ruben = filaDe('Rubén Martín');
    await ruben.getByRole('button', { name: 'Ver su semana aquí' }).click();
    await ruben.locator('.rev-detalle').waitFor();
    const bloque = ruben.locator('[data-rev-esfuerzo]');
    const sale = await hasta(async () => (await bloque.count()) === 1);
    const t = sale ? (await bloque.locator('[data-rev-reparto]').textContent().catch(() => '') || '').trim() : '';
    const m = /^(\d+) series? lejos del límite, (\d+) cerca y (\d+) al límite\.$/.exec(t);
    check(sale && /Esfuerzo de la semana/.test(await bloque.textContent()) && !!m && Number(m[1]) + Number(m[2]) + Number(m[3]) >= 1,
      `en la semana de Rubén, «Esfuerzo de la semana» dice cómo se reparten sus series («${t}»)`);
    if (sale) await bloque.scrollIntoViewIfNeeded();
    await revisar('el esfuerzo de la semana');
    await p.emulateMedia({ colorScheme: 'dark' });
    await revisar('el esfuerzo de la semana, en oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
    await ctx.close();
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
    await ctx.close().catch(() => {});
  }
  check(errores.length === 0, `el esfuerzo de la semana en Revisar: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4179);
  const navegador = await chromium.launch();
  console.log('El esfuerzo de la semana en Revisar');
  await probarEsfuerzoRevision({ navegador, check, base: 'http://localhost:4179' });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
