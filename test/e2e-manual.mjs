// (14/12/2026, noche; publicado el 15/12, v0.326) El manual de la app (ui/Manual.jsx), para todos:
//   · una dirección #manual/<capítulo> lo abre en ese capítulo, sin el aviso de vista previa;
//   · «Manual de la app» en Ajustes → «Ayuda» lo abre; el índice con la portada y los capítulos; un capítulo; una ficha
//     enlazada (#manual/sesion/apuntar) con su captura; el buscador encuentra sus fichas y lleva a ellas;
// A 390 px en oscuro y a 360 px en claro, sin errores de consola, sin desbordes y sin fallos de accesibilidad.
//   Suelta:  npm run build && node test/e2e-manual.mjs   (CHROME_PATH si Chrome no está en /opt/google/chrome/chrome)
//   Dentro de e2e.test.mjs:  const { probarManual } = await import('./e2e-manual.mjs'); await probarManual({ navegador, check });
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarManual({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  async function abrir({ ancho = 390, oscuro = true, previa = false, quien = /Ana/ } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, hasTouch: true,
      colorScheme: oscuro ? 'dark' : 'light' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); } catch { /* */ } });
    await p.goto(`${base}/?demo${previa ? '&previa=1' : ''}`);
    await p.getByRole('button', { name: quien }).first().click();
    await p.locator('nav.tabs, .panel-coach, [data-coach]').first().waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 1500 }).catch(() => {});
    await cerrarDialogos(p);
    return { ctx, p };
  }
  async function cerrarDialogos(p) {
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog]:not(.man-dialogo)').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Saltar', 'Vale', 'Luego']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { hecho = await b.click({ timeout: 3000 }).then(() => true, () => false); break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
  }
  async function revisar(p, paso) {
    await p.waitForTimeout(600);
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('.man-dialogo *')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1); }).length, vista);
    if (fuera) errores.push(`${paso}: ${fuera} elementos del manual se salen de la pantalla`);
    // las imágenes, con su proporción (sin el alto de su atributo encima)
    const deformes = await p.evaluate(() => [...document.querySelectorAll('.man-dialogo img')].filter((im) => {
      const r = im.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      const esperada = im.classList.contains('man-captura-img') ? 390 / 844 : im.classList.contains('man-ficha-ilu') ? 1 : 16 / 9;
      return Math.abs(r.width / r.height - esperada) > 0.06;
    }).map((im) => im.className));
    if (deformes.length) errores.push(`${paso}: imágenes deformadas: ${deformes.join(', ')}`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document.querySelector('.man-dialogo') || document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
  }
  const { irAAjustes } = await import('./secciones.mjs');
  const dialogo = (p) => p.locator('.man-dialogo');

  // 1. Ana: #manual/sesion lo abre en «Entrenar», sin el aviso de vista previa (ya está publicado)
  let { ctx, p } = await abrir();
  await p.evaluate(() => { location.hash = '#manual/sesion'; });
  await dialogo(p).waitFor({ timeout: 8000 }).catch(() => {});
  check(await dialogo(p).locator('.man-cap-titulo', { hasText: 'Entrenar' }).count() === 1 && !/Vista previa/.test(await dialogo(p).textContent()),
    'manual: publicado, #manual/sesion abre «Entrenar» sin el aviso de vista previa');
  await dialogo(p).getByRole('button', { name: /Cerrar/ }).first().click();
  await p.waitForTimeout(500);
  // (v0.326) también desde «Más», abajo del todo
  await p.locator('nav.tabs .tab-mas').click();
  const enMas = p.locator('.hoja-mas').getByRole('button', { name: /Manual de la app/ });
  check(await enMas.isVisible({ timeout: 5000 }).catch(() => false), 'manual: «Manual de la app» en «Más»');
  if (await enMas.count()) {
    await enMas.click();
    await dialogo(p).waitFor({ timeout: 8000 }).catch(() => {});
    check(await dialogo(p).locator('.man-indice').isVisible().catch(() => false) && !(await p.locator('.hoja-mas').count()), 'manual: desde «Más» abre el índice (y la hoja de «Más» se cierra)');
  }
  await ctx.close();

  // 2. Desde Ajustes, el índice
  ({ ctx, p } = await abrir());
  await irAAjustes(p);
  const fila = p.locator('section', { has: p.locator('#grupo-ayuda') }).getByRole('button', { name: /Manual de la app/ });
  await fila.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {});
  check(await fila.isVisible(), `manual: «Ayuda» con «Manual de la app» en Ajustes${await fila.isVisible() ? '' : ': ' + (await p.locator('#grupo-ayuda').count()) + ' grupos'}`);
  await fila.click();
  await dialogo(p).waitFor({ timeout: 8000 });
  const caps = await dialogo(p).locator('.man-indice .man-cap').allInnerTexts();
  check(caps.length >= 10 && /Primeros pasos/.test(caps[0]) && !caps.some((t) => /iPhone y tu reloj/.test(t)),
    `manual: el índice, con ${caps.length} capítulos (sin el del iPhone en el navegador)`);
  await revisar(p, 'índice 390 oscuro');

  // 3. Un capítulo y vuelta al índice
  await dialogo(p).locator('.man-cap', { hasText: 'Entrenar' }).click();
  check(await dialogo(p).locator('.man-cap-titulo', { hasText: 'Entrenar' }).isVisible() && await dialogo(p).locator('.man-ficha').count() >= 6, 'manual: el capítulo «Entrenar», con sus fichas');
  await revisar(p, 'capítulo 390 oscuro');
  await dialogo(p).getByRole('button', { name: /Índice/ }).click();
  check(await dialogo(p).locator('.man-indice').isVisible(), 'manual: «Índice» vuelve al índice');

  // 4. Una ficha enlazada, con su captura, estando el manual abierto
  await p.evaluate(() => { location.hash = '#manual/sesion/apuntar'; });
  const ficha = dialogo(p).locator('#mf-sesion-apuntar');
  await ficha.waitFor({ timeout: 8000 });
  await p.waitForTimeout(800);
  check(await ficha.evaluate((el) => el.classList.contains('man-ficha-aqui')) && await ficha.locator('.man-captura-img').count() === 1 && await ficha.locator('.man-pasos li').count() >= 2,
    'manual: #manual/sesion/apuntar lleva a su ficha, marcada, con sus pasos y su captura');
  await revisar(p, 'ficha 390 oscuro');

  // 5. Al cerrar, la dirección vuelve a la pestaña
  await dialogo(p).getByRole('button', { name: /Cerrar/ }).first().click();
  await p.waitForTimeout(800);
  check(!(await dialogo(p).count()) && !/manual/.test(await p.evaluate(() => location.hash)), 'manual: al cerrarlo, la dirección deja de decir #manual');

  // 6. El buscador encuentra sus fichas y lleva a ellas
  await cerrarDialogos(p);
  await p.locator('nav.tabs .tab-mas').click();
  await p.locator('.hoja-mas button', { hasText: 'Buscar en la app' }).first().click();
  // (en Ajustes hay otra caja de búsqueda debajo: la del buscador es la de su hoja)
  const buscador = p.locator('[role=dialog]', { hasText: 'Buscar en la app' }).last();
  const caja = buscador.getByRole('searchbox').first();
  await caja.waitFor({ timeout: 8000 });
  // (el buscador recién abierto se coloca y vacía su caja: se escribe cuando ya está quieto, y se comprueba)
  for (let i = 0; i < 5; i++) {
    await p.waitForTimeout(400);
    await caja.fill('descanso');
    await p.waitForTimeout(300);
    if ((await caja.inputValue()) === 'descanso') break;
  }
  const enManual = await buscador.getByText('Manual de la app', { exact: true }).waitFor({ timeout: 6000 }).then(() => true).catch(() => false);
  check(enManual, `manual: «Buscar en la app» tiene el grupo «Manual de la app»${enManual ? '' : ': ' + (await buscador.innerText().catch(() => '?')).replace(/\s+/g, ' ').slice(0, 160)}`);
  const primera = buscador.getByRole('button', { name: /El descanso/ }).first();
  if (await primera.count()) {
    await primera.click();
    await dialogo(p).waitFor({ timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(600);
    check(await dialogo(p).locator('#mf-sesion-descanso.man-ficha-aqui').count() === 1, 'manual: un resultado del buscador («El descanso») abre su ficha');
  } else check(false, 'manual: un resultado del buscador abre su ficha (no sale «El descanso»)');
  await ctx.close();

  // 7. A 360 px en claro
  ({ ctx, p } = await abrir({ ancho: 360, oscuro: false }));
  await p.evaluate(() => { location.hash = '#manual/checkin'; });
  await dialogo(p).waitFor({ timeout: 8000 });
  await revisar(p, 'capítulo 360 claro');
  check(await dialogo(p).locator('.man-cap-titulo', { hasText: 'check-in' }).count() === 1, 'manual: #manual/checkin abre el capítulo del check-in, a 360 px en claro');
  await ctx.close();

  check(!errores.length, `manual: sin errores de consola, desbordes ni fallos de accesibilidad${errores.length ? ': ' + errores.slice(0, 6).join(' || ') : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4174);
  const navegador = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  try { await probarManual({ navegador, check }); } catch (e) { fallos++; console.log('  ✗ manual:', e.message.split('\n').slice(0, 8).join('\n      ')); }
  await navegador.close(); srv.close();
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  if (fallos) process.exit(1);
}
