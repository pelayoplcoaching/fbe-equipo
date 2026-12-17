// (4/12/2026, capítulo de periodización, entrega 1) En la demo, a 390 px. Lo llama e2e.test.mjs y se puede lanzar suelto
// (npm run build && node test/e2e-periodizacion.mjs).
//   · Ana (FBE Equipo), en Hoy: «Dónde estás» («Semana N de M · …»);
//   · Tomás (FBE Esencial), en Hoy: «Semana 5 de tu plan · 1 de 12 con esta rutina» (17/12/2026; antes, solo la de la rutina);
//   · en Aprende, la ficha 23, «El plan a meses vista», con sus cuatro pasos;
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarPeriodizacion({ navegador, check, base = 'http://localhost:4174' }) {
  let ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  let p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  const hasta = async (fn, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(150); } return !!(await fn().catch(() => false)); };
  async function revisar(paso) {
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[data-donde-estas], .hero-dia .contexto span')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1); }).length, vista);
    if (fuera) errores.push(`${paso}: ${fuera} elementos se salen de la pantalla`);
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
      for (const nombre of ['Seguir', 'Entendido', 'Vale', 'Cerrar', 'Ahora no']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { hecho = await b.click({ timeout: 4000 }).then(() => true, () => false); break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
    }
  };
  const entrarComo = async (nombre) => {
    if (!(await p.getByRole('heading', { name: 'Entra en tu cuenta' }).isVisible().catch(() => false))) {
      await p.waitForTimeout(500);
      await p.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); });
      await p.goto(`${base}/?demo`);
    }
    await p.getByRole('button', { name: new RegExp(nombre) }).first().click();
    const cod = p.getByLabel('Código', { exact: true });
    await Promise.race([cod.waitFor({ timeout: 8000 }).catch(() => {}), p.locator('nav.tabs').waitFor()]);
    if (await cod.isVisible().catch(() => false)) { await cod.fill('123456'); await p.getByRole('button', { name: 'Entrar' }).click(); }
    await p.locator('nav.tabs').waitFor();
    await p.waitForTimeout(800);
    await cerrarDialogos();
  };
  try {
    await p.goto(`${base}/?demo`);
    await p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor();
    await p.waitForFunction(() => !document.getElementById('portada'));
    await entrarComo('Ana López');
    const linea = p.locator('[data-donde-estas]').first();
    const sale = await linea.waitFor({ timeout: 12000 }).then(() => true).catch(() => false);
    const t = sale ? ((await linea.textContent()) || '').trim() : '';
    check(sale && /^Semana \d+( de \d+)?( · [A-Za-zÁÉÍÓÚáéíóúñ ]+)?( · descarga en la semana \d+)?$/.test(t), `Ana, en Hoy: «Dónde estás» [${t}]`);
    const dato = await p.evaluate(async () => {
      const d = window.__fbeDemo;
      const ana = (await d.select('atletas', {})).find((a) => /^Ana L/.test(a.nombre));
      const b = (await d.select('bloques', {})).filter((x) => x.atleta_id === ana.id && !x.es_plantilla && x.estado === 'activo')[0];
      const ws = (await d.select('semanas', {})).filter((w) => w.bloque_id === b?.id && w.programacion === 'programada');
      return { n: ws.length, max: Math.max(0, ...ws.map((w) => Number(w.numero) || 0)) };
    });
    check(!sale || !/ de \d+/.test(t) || Number(t.match(/ de (\d+)/)[1]) >= dato.max, `el total no se queda por debajo de las semanas que ve (${dato.max})`);
    await revisar('«Dónde estás» en Hoy');

    // la ficha 23 en Aprende (abriéndola desde la estantería)
    await irASeccion(p, 'Aprende');
    await cerrarDialogos();
    const tarjeta = p.locator('section.estante[data-estante="cabeza-fbe"] .tarjeta-guia', { hasText: 'El plan a meses vista' }).first();
    const hay = await tarjeta.waitFor({ timeout: 12000 }).then(() => true).catch(() => false);
    check(hay, 'en Aprende, la ficha «El plan a meses vista»');
    if (hay) {
      await tarjeta.scrollIntoViewIfNeeded();
      await tarjeta.click();
      const hoja = p.getByRole('dialog', { name: /El plan a meses vista/ });
      const abierta = await hoja.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      const th = abierta ? ((await hoja.innerText()) || '') : '';
      check(abierta && /Piensa en tres tamaños/.test(th) && /Pon primero lo que más te importa/.test(th) && /Mi vida no es regular/.test(th), 'con sus pasos, su porqué y su pregunta');
      if (abierta) await revisar('la ficha 23');
    }
    // FBE Esencial: su demo, en otra ventana
    await ctx.close().catch(() => {});
    ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo=esencial`);
    await p.getByRole('button', { name: /Tomás/ }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.waitForTimeout(800);
    await cerrarDialogos();
    const lt = p.locator('[data-donde-estas]').first();
    const saleT = await lt.waitFor({ timeout: 12000 }).then(() => true).catch(() => false);
    const tt = saleT ? ((await lt.textContent()) || '').trim() : '';
    const primeras = !saleT && /Primeras 4 semanas/.test((await p.locator('.hero-dia .contexto').textContent().catch(() => '')) || '');
    // (17/12/2026, «que sepa siempre qué hace», 2) la semana de su plan y, aparte, la de esta rutina
    check(primeras || /^Semana (\d+ de tu plan · \d+ de 12 con esta rutina|\d+ de tu plan · la \d+\.ª con esta rutina|\d+ de 12 con esta rutina|la \d+\.ª con esta rutina|\d+ de tu plan)$/.test(tt), `Tomás (FBE Esencial), en Hoy: «${tt || '(en «Primeras 4 semanas»: como siempre)'}»`);
    await revisar('«Dónde estás» en FBE Esencial');

  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  await ctx.close().catch(() => {});
  check(errores.length === 0, `periodización: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4180);
  const navegador = await chromium.launch();
  await probarPeriodizacion({ navegador, check, base: 'http://localhost:4180' });
  await navegador.close();
  srv.close();
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  process.exit(fallos ? 1 : 0);
}
