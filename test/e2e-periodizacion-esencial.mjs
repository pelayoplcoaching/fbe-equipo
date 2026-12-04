// (4/12/2026, capítulo de periodización, entrega 4) En la demo de FBE Esencial con la vista previa de lo apagado
// (?demo=esencial&previa=1), a 390 px. Lo llama e2e.test.mjs y se puede lanzar suelto (npm run build && node
// test/e2e-periodizacion-esencial.mjs).
//   · Tomás, en «¿Qué necesitas?»: «Viene una temporada con menos tiempo», con su imagen y el calendario de la casa; «Ponerla»
//     dice «Del … al …, plan mínimo: dos días cortos…»;
//   · en «Tu rutina» (Semana): «Temporada con menos tiempo, hasta el …» y «Volver ya a mi rutina»; al volver, «Se acabó la
//     temporada corta…» una vez;
//   · lo guardado, en el árbol (clave 'periodo:temporada');
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
//   (La descarga ofrecida necesita ocho semanas seguidas: la prueba test/descarga-ofrecida.test.mjs la recorre con la demo.)
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarPeriodizacionEsencial({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('fbe-bienvenida-vista', '1'); } catch { /* sin almacenamiento */ } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  async function revisar(paso) {
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[role=dialog] img, [role=dialog] .btn, [role=dialog] .clc-fecha, [data-temporada-corta] *, [data-temporada-corta-fin] *')]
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
  const cerrar = async () => {
    for (let i = 0; i < 8; i++) {
      const d = p.locator('[role=dialog], [aria-modal="true"]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Saltar', 'Seguir', 'Entendido', 'Vale', 'Cerrar', 'Ahora no']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { hecho = await b.click({ timeout: 4000 }).then(() => true, () => false); break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
  };
  const guardado = () => p.evaluate(async () => {
    const d = window.__fbeDemo;
    const yo = (await d.select('atletas', {})).find((a) => /Tomás/.test(a.nombre));
    return (await d.select('esencial_arbol', {})).find((x) => x.atleta_id === yo.id && x.clave === 'periodo:temporada')?.valor || null;
  });
  try {
    await p.goto(`${base}/?demo=esencial&previa=1`);
    await p.getByRole('button', { name: /Tomás/ }).first().click();
    const cod = p.getByLabel('Código', { exact: true });
    await Promise.race([cod.waitFor({ timeout: 8000 }).catch(() => {}), p.locator('nav.tabs').waitFor({ timeout: 30000 })]);
    if (await cod.isVisible().catch(() => false)) { await cod.fill('123456'); await p.getByRole('button', { name: 'Entrar' }).click(); }
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.waitForTimeout(800);
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 1500 }).catch(() => {});
    await cerrar();
    check((await p.locator('[data-descarga-ofrecida]').count()) === 0, 'sin ocho semanas seguidas en su rutina, Hoy no ofrece la descarga');

    // «¿Qué necesitas?» → «Viene una temporada con menos tiempo»
    const nec = p.locator('.ayu-necesitas');
    await nec.waitFor({ timeout: 20000 });
    await nec.scrollIntoViewIfNeeded().catch(() => {});
    const ver = nec.locator('.ayu-nec-ver');
    if (await ver.isVisible().catch(() => false) && (await ver.getAttribute('aria-expanded')) !== 'true') await ver.click();
    const op = nec.getByRole('button', { name: 'Viene una temporada con menos tiempo' });
    check(await op.waitFor({ timeout: 8000 }).then(() => true).catch(() => false), 'en «¿Qué necesitas?» (vista previa): «Viene una temporada con menos tiempo»');
    await op.click();
    const hoja = p.getByRole('dialog', { name: 'Una temporada con menos tiempo' });
    await hoja.waitFor({ timeout: 10000 });
    await hoja.locator('.clc-raiz').first().waitFor({ timeout: 8000 });
    const th = (await hoja.innerText()) || '';
    check(/¿De cuándo a cuándo\?/.test(th) && /Desde el/.test(th) && /Hasta el/.test(th) && (await hoja.locator('img').count()) >= 1, 'la hoja: su imagen, «¿De cuándo a cuándo?» y el calendario con las dos fechas (cuatro semanas, de entrada)');
    await revisar('la hoja de la temporada');
    await hoja.getByRole('button', { name: 'Ponerla' }).click();
    const dicho = await p.getByText(/^Del \d+\/\d+ al \d+\/\d+, plan mínimo: dos días cortos\. Mantener cuesta mucho menos que ganar\.$/).first()
      .waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
    check(dicho, '«Ponerla»: «Del … al …, plan mínimo: dos días cortos. Mantener cuesta mucho menos que ganar.»');
    const g1 = await guardado();
    check(!!g1?.desde && !!g1?.hasta && !g1.quitada, `guardada en el árbol (${JSON.stringify(g1)})`);
    await cerrar();

    // «Tu rutina», en Semana
    await irASeccion(p, 'Semana');
    const linea = p.locator('[data-temporada-corta]').first();
    const sale = await linea.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    const tl = sale ? ((await linea.innerText()) || '') : '';
    check(sale && /Temporada con menos tiempo, hasta el \d+\/\d+\./.test(tl), `en «Tu rutina»: «${tl.replace(/\n+/g, ' | ').slice(0, 120) || '(no sale)'}»`);
    if (sale) {
      await linea.scrollIntoViewIfNeeded().catch(() => {});
      await revisar('«Tu rutina» en temporada');
      await linea.getByRole('button', { name: 'Volver ya a mi rutina' }).click();
      const fin = p.locator('[data-temporada-corta-fin]').first();
      const conFin = await fin.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      check(conFin && /^Se acabó la temporada corta\. Vuelves a .+, la primera semana con margen\./.test(((await fin.innerText()) || '').trim()), '«Volver ya a mi rutina»: «Se acabó la temporada corta. Vuelves a …»');
      if (conFin) {
        await revisar('al acabar la temporada');
        await fin.getByRole('button', { name: 'Vale' }).click();
        check(await fin.waitFor({ state: 'detached', timeout: 8000 }).then(() => true).catch(() => false), 'y, con «Vale», no vuelve a salir');
        // (la tarjeta se va al tocar; lo guardado llega un momento después)
        let g2 = await guardado();
        for (let i = 0; i < 40 && !(g2?.quitada && g2?.vista); i++) { await p.waitForTimeout(150); g2 = await guardado(); }
        check(!!g2?.quitada && !!g2?.vista, `lo guardado: cuándo la quitó y cuándo vio el final (${JSON.stringify(g2)})`);
      }
    }
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  await ctx.close().catch(() => {});
  check(errores.length === 0, `periodización en FBE Esencial: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, Number(process.argv[2]) || 4182);
  const navegador = await chromium.launch();
  await probarPeriodizacionEsencial({ navegador, check, base: `http://localhost:${Number(process.argv[2]) || 4182}` });
  await navegador.close();
  srv.close();
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  process.exit(fallos ? 1 : 0);
}
