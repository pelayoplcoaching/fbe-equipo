// (9/12/2026, v0.310) Nutrición, tanda 2: la compra y la cocina. En la demo, con Lucía (solo nutrición, menú de dos semanas):
//   · la lista de la compra: qué días entran, para cuántos se compra, lo que siempre hay en casa, lo añadido a mano,
//     cuánto queda y compartirla;
//   · «Tu tarde de táper»: lo que conviene dejar hecho de una vez;
//   · «Tu semana, en papel»: el menú y la lista, solos en la página al imprimir;
//   · en la receta del equipo ajustada a su plan, «Las demás son para otros de casa».
// A 390 px en claro y a 360 px en oscuro, sin errores de consola, sin desbordes y sin fallos de accesibilidad.
//   Suelta:  npm run build && node test/e2e-nutricion-compra.mjs   (CHROME_PATH si Chrome no está en /opt/google/chrome/chrome)
//   Dentro de e2e.test.mjs:  const { probarNutricionCompra } = await import('./e2e-nutricion-compra.mjs'); await probarNutricionCompra({ navegador, check });
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarNutricionCompra({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  async function abrir({ ancho = 390, alto = 844, oscuro = false } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, hasTouch: true, colorScheme: oscuro ? 'dark' : 'light' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    // (en el navegador de las pruebas no hay hoja de compartir ni impresora: se apunta lo que se les manda)
    await p.addInitScript(() => {
      navigator.share = async (d) => { window.__compartido = d; };
      window.print = () => { window.__impreso = document.querySelector('body > .papel-imprimir')?.textContent || ''; window.__conMarca = document.documentElement.hasAttribute('data-imprimir-papel'); window.dispatchEvent(new Event('afterprint')); };
    });
    await p.goto(`${base}/?demo`);
    return { ctx, p };
  }
  const cerrarDialogos = async (p) => {
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Empezar']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 4000 }).catch(() => {}); hecho = true; break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
  };
  const entrar = async (p, quien) => {
    await p.getByRole('button', { name: new RegExp(quien) }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos(p);
  };
  const hasta = async (p, fn, ms = 8000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(100); } return !!(await fn().catch(() => false)); };
  async function revisar(p, paso) {
    await p.evaluate(async () => {
      const enMarcha = () => document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity && a.playState === 'running');
      const fin = Date.now() + 3000;
      while (Date.now() < fin) {
        const en = enMarcha();
        if (en.length) { await Promise.race([Promise.all(en.map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 700))]); continue; }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        if (!enMarcha().length) return;
      }
    });
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[role=dialog] .btn, [role=dialog] .chip, [role=dialog] .panel, [role=dialog] li, .compra-chip, .compra-anadir, .compra-anadir *, .compra-tengo, .taper-item, .menu-papel, .receta-casa')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1) && !el.closest('.selector-chips'); }).length, vista);
    if (fuera) errores.push(`${paso}: ${fuera} elementos se salen de la pantalla`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
    if (capturas) await p.screenshot({ path: `${capturas}/nutricion-compra-${paso}.png` });
  }
  const numero = (t) => Number(String(t || '').replace(/[^\d]/g, '')) || 0;

  const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const abrirLista = async (p) => {
    await irASeccion(p, 'Comidas');
    const b = p.getByRole('button', { name: 'Lista de la compra' });
    await b.waitFor({ timeout: 20000 });
    await hasta(p, async () => !(await b.isDisabled()), 15000);
    await b.click();
    const h = p.getByRole('dialog', { name: 'Lista de la compra' });
    await h.waitFor();
    await h.locator('.compra-item').first().waitFor({ timeout: 15000 });
    return h;
  };

  // 1. La lista de la compra, la tarde de táper y la semana en papel. A 390 px en claro
  let { ctx, p } = await abrir();
  try {
    await entrar(p, 'Lucía');
    console.log('  La lista de la compra');
    // (10/12/2026, belleza) antes de abrirla: en el menú del día, la miniatura de cada receta y los botones en rejilla
    await irASeccion(p, 'Comidas');
    await p.locator('.menu-semana .entrada-menu').first().waitFor({ timeout: 20000 });
    await hasta(p, async () => (await p.locator('.entrada-menu > img.entrada-mini-casa').count()) > 0, 10000);
    const bella = await p.evaluate(() => {
      const w = document.documentElement.clientWidth;
      const filas = [...document.querySelectorAll('.entrada-menu')].filter((f) => f.querySelector(':scope > img.entrada-mini-casa'));
      const minis = filas.map((f) => { const m = f.querySelector(':scope > img.entrada-mini-casa').getBoundingClientRect(); const t = f.querySelector('.entrada-texto').getBoundingClientRect(); return Math.round(m.width) === 44 && Math.round(m.height) === 44 && m.left >= t.right - 0.5 && m.right <= w; });
      const bot = [...document.querySelectorAll('.menu-acciones > .btn')].map((x) => x.getBoundingClientRect());
      const columnas = new Set(bot.map((r) => Math.round(r.left))).size;
      return { filas: filas.length, minis: minis.every(Boolean), n: bot.length, columnas, bajos: bot.filter((r) => r.height < 43.5).length, fuera: bot.filter((r) => r.right > w + 0.5 || r.left < -0.5).length };
    });
    check(bella.filas > 0 && bella.minis, `en el menú del día, la miniatura de la receta a la derecha (${bella.filas} filas, 44 px, sin pisar el texto)`);
    check(bella.n >= 4 && bella.columnas === 2 && !bella.bajos && !bella.fuera, `los botones de debajo del menú, en dos columnas (${bella.n} botones, de 44 px o más, sin salirse)`);
    const h = await abrirLista(p);
    const deReceta = await h.evaluate((el) => [...el.querySelectorAll('.compra-item .compra-de')].slice(0, 6).map((x) => { const r = x.getBoundingClientRect(); const c = x.closest('.casilla').querySelector('strong, span').getBoundingClientRect(); return r.height > 0 && r.height < 30 && r.top >= c.top + 8; }));
    check(deReceta.length > 0 && deReceta.every(Boolean), `en la lista, la receta de cada cosa va en su línea, sin partirse (${deReceta.length} miradas)`);
    const dias = h.locator('[data-dia]');
    const nDias = await dias.count();
    const puestos = await h.locator('[data-dia][aria-pressed="true"]').count();
    const quedan = h.locator('[data-compra-quedan]');
    const cuenta = async () => numero((await quedan.textContent().catch(() => '')) || '');
    const items = h.locator('.compra-seccion:not(.compra-mano) .compra-item');
    const n0 = await items.count();
    check(nDias >= 2 && puestos >= 1 && puestos <= nDias && n0 > 3 && await cuenta() === n0, `los días con menú, de un toque cada uno (${puestos} de ${nDias} puestos: de hoy en adelante) y cuánto queda («${limpio(await quedan.textContent())}»)`);
    await revisar(p, 'lista');
    // un día menos: menos cosas
    if (puestos > 1) {
      await h.locator('[data-dia][aria-pressed="true"]').last().click();
      check(await hasta(p, async () => (await items.count()) <= n0 && await h.locator('[data-dia][aria-pressed="true"]').count() === puestos - 1), 'al quitar un día, la lista se queda con lo de los demás');
      await h.locator('[data-dia][aria-pressed="false"]').last().click();
      await hasta(p, async () => (await items.count()) === n0);
    }
    // para cuántos
    const totales = async () => (await h.locator('.compra-seccion:not(.compra-mano) .compra-total').allTextContents()).join(' | ');
    const para1 = await totales();
    await h.getByRole('button', { name: 'Sumar 1 a personas en casa' }).click();
    const conCasa = await hasta(p, async () => (await h.locator('[data-compra-casa]').count()) === 1 && (await totales()) !== para1);
    check(conCasa && /los demás, la ración de la receta en comida y cena/.test(limpio(await h.locator('.compra-casa').textContent())), 'para dos: las cantidades suben y dice cómo cuenta a los demás');
    await h.getByRole('button', { name: 'Restar 1 a personas en casa' }).click();
    check(await hasta(p, async () => (await totales()) === para1 && (await h.locator('[data-compra-casa]').count()) === 0), 'y para uno, vuelven a ser las suyas');
    // lo que siempre tiene en casa
    const tengo = h.locator('[data-compra-tengo]');
    await tengo.locator('summary').click();
    const chip = tengo.locator('[data-tengo]').first();
    await chip.waitFor();
    const clave = await chip.getAttribute('data-tengo');
    const nombre = limpio(await chip.textContent());
    await chip.click();
    check(await hasta(p, async () => (await items.count()) === n0 - 1 && await cuenta() === n0 - 1 && /\(1\)/.test(await tengo.locator('summary').textContent()) && await tengo.locator(`[data-tengo="${clave}"]`).getAttribute('aria-pressed') === 'true'),
      `«Lo que siempre tienes en casa»: al tocar «${nombre}», sale de la lista y se queda apuntado (1)`);
    await revisar(p, 'tengo');
    // a mano
    const mano = h.locator('[data-compra-mano]');
    await mano.locator('#compra-nuevo').fill('Café, papel de cocina');
    await mano.getByRole('button', { name: 'Añadir' }).click();
    check(await hasta(p, async () => (await mano.locator('.compra-item').count()) === 2 && await cuenta() === n0 + 1) && await mano.locator('#compra-nuevo').inputValue() === '', 'añadir a mano, dos cosas de una vez («Café, papel de cocina»): entran en «Además» y cuentan');
    await mano.locator('.compra-item .casilla').first().click();
    check(await hasta(p, async () => await cuenta() === n0), 'al tacharla, una cosa menos por comprar');
    // compartirla
    await h.locator('[data-compra-compartir]').click();
    const compartido = await p.evaluate(() => window.__compartido || null);
    // (las comidas sin receta van al final, para acordarse, y no cuentan como cosas por comprar: salen según el día)
    check(!!compartido && /^Lista de la compra, /.test(compartido.text) && /Además:\n☑ Café\n☐ papel de cocina/.test(compartido.text) && !compartido.text.includes(`${nombre}:`) && (compartido.text.split('\n\nSin receta:')[0].match(/☐/g) || []).length === n0,
      `Compartir: la lista en texto, por secciones, con lo tachado marcado, lo añadido al final y sin lo que siempre tiene (${n0} por comprar; ${(compartido?.text || 'nada').replace(/\n/g, ' / ').slice(-500)})`);
    await revisar(p, 'lista-llena');

    console.log('  Tu tarde de táper');
    // (con toda la semana: lo que conviene dejar hecho depende de los días que entren)
    for (let i = await h.locator('[data-dia][aria-pressed="false"]').count(); i > 0; i--) await h.locator('[data-dia][aria-pressed="false"]').first().click();
    const bTaper = h.locator('[data-compra-taper]');
    await bTaper.waitFor({ timeout: 5000 }).catch(() => {});
    if (await bTaper.count()) {
      await bTaper.click();
      const ht = p.getByRole('dialog', { name: 'Tu tarde de táper' });
      await ht.waitFor();
      const recetas = ht.locator('[data-taper-receta]');
      const nT = await recetas.count();
      const t1 = limpio(await recetas.first().textContent());
      check(nT >= 1 && /raci(ón|ones)/.test(t1) && /\d+ (vez|veces): /.test(t1) && /(Para varios días|Se adelanta en parte|La repites)/.test(t1), `lo que conviene dejar hecho de una vez (${nT}): «${t1.slice(0, 110)}»`);
      await recetas.first().locator('.casilla').click();
      check(await hasta(p, async () => (await ht.locator('[data-taper-receta] strong.tachado').count()) === 1), 'y se van tachando según se cocinan');
      await revisar(p, 'taper');
      await ht.getByRole('button', { name: 'Cerrar', exact: true }).click();
      await ht.waitFor({ state: 'detached' });
    } else check(false, 'con el menú de Lucía hay algo que dejar hecho («Tarde de táper»)');
    await h.getByRole('button', { name: 'Cerrar', exact: true }).click();
    await h.waitFor({ state: 'detached' });

    console.log('  Tu semana, en papel');
    await p.locator('[data-menu-papel]').click();
    const hp = p.getByRole('dialog', { name: 'Tu semana, en papel' });
    await hp.waitFor();
    const papel = hp.locator('.menu-papel');
    await papel.locator('tr').first().waitFor({ timeout: 15000 });
    const tPapel = limpio(await papel.textContent());
    check((await papel.locator('tr').count()) >= 2 && /^Menú de la semana/.test(tPapel) && /Lucía/.test(tPapel) && /Tu plan: [\d.\s]+ kcal/.test(tPapel) && /Comida:/.test(tPapel) && /Lista de la compra/.test(tPapel) && /Además: Café; papel de cocina\./.test(tPapel) && !tPapel.includes(`${nombre}:`),
      'la semana en una página: su plan, cada día con sus comidas y la lista de la compra (con lo añadido y sin lo que siempre tiene)');
    await revisar(p, 'papel');
    await hp.getByRole('checkbox', { name: 'Con la lista de la compra' }).click();
    check(await hasta(p, async () => !/Lista de la compra/.test(await papel.textContent())), 'sin la lista, si no se quiere');
    await hp.locator('[data-menu-imprimir]').click();
    const imp = await p.evaluate(() => ({ texto: window.__impreso || '', marca: window.__conMarca === true, queda: !!document.querySelector('body > .papel-imprimir'), sigue: document.documentElement.hasAttribute('data-imprimir-papel') }));
    check(/^Menú de la semana/.test(limpio(imp.texto)) && imp.marca && !imp.queda && !imp.sigue, 'al imprimir va una copia sola en la página, y al acabar se recoge');
    const oculto = await p.evaluate(() => {
      const d = document.createElement('div'); d.className = 'papel-imprimir'; d.textContent = 'x'; document.body.appendChild(d);
      const v = getComputedStyle(d).display; d.remove(); return v;
    });
    check(oculto === 'none', 'y esa copia no se ve en la pantalla');
    await hp.getByRole('button', { name: 'Cerrar', exact: true }).click();
    await hp.waitFor({ state: 'detached' });
  } catch (e) {
    check(false, `Nutrición, la compra y la cocina (la lista): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 2. En la receta, «Las demás son para otros de casa», y la lista en oscuro. A 360 px
  ({ ctx, p } = await abrir({ ancho: 360, alto: 760, oscuro: true }));
  try {
    await entrar(p, 'Lucía');
    console.log('  Cocinar para más de uno');
    await irASeccion(p, 'Comidas');
    await p.getByRole('tab', { name: 'Recetario' }).click();
    const tarjetas = p.locator('.recetario-equipo .tarjeta-equipo');
    await tarjetas.first().waitFor();
    // la primera con la ración ajustada a su plan
    let hr = null, total = Math.min(await tarjetas.count(), 8);
    for (let i = 0; i < total && !hr; i++) {
      await tarjetas.nth(i).scrollIntoViewIfNeeded();
      await tarjetas.nth(i).click();
      const d = p.locator('[role=dialog]').last();
      await d.locator('.receta-equipo').waitFor({ timeout: 15000 });
      if (await d.locator('.ajuste-receta').count()) { hr = d; break; }
      await d.getByRole('button', { name: 'Cerrar', exact: true }).first().click();
      await d.waitFor({ state: 'detached' }).catch(() => {});
    }
    check(!!hr, 'una receta del equipo con la ración ajustada a su plan');
    if (hr) {
      const lineas = async () => (await hr.locator('.ingredientes li, .coc-ingredientes li, [data-ingrediente]').allTextContents()).map(limpio).join(' | ');
      const racion = hr.getByRole('textbox', { name: 'raciones que cocinas' });
      const base = numero(await racion.inputValue());
      if (base < 2) await hr.getByRole('button', { name: 'Sumar 1 a raciones que cocinas' }).click();
      const casilla = hr.locator('[data-receta-casa]');
      await casilla.waitFor({ timeout: 8000 });
      const todas = await lineas();
      await casilla.click();
      const rep = hr.locator('[data-receta-reparto]');
      const sale = await rep.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      check(sale && /tu parte, una ración ×\d/.test(limpio(await rep.textContent())) && /la de la receta/.test(limpio(await rep.textContent())) && (todas === '' || (await lineas()) !== todas),
        `con varias raciones, «Las demás son para otros de casa»: la suya ajustada y las otras, la de la receta (${sale ? limpio(await rep.textContent()) : '—'})`);
      await casilla.scrollIntoViewIfNeeded();
      await revisar(p, 'receta-casa');
      await casilla.click();
      check(await hasta(p, async () => (await rep.count()) === 0), 'y se quita igual');
      await hr.getByRole('button', { name: 'Cerrar', exact: true }).first().click();
      await hr.waitFor({ state: 'detached' }).catch(() => {});
    }
    await p.getByRole('tab', { name: 'Tu semana' }).click();
    const h = await abrirLista(p);
    await h.locator('[data-compra-tengo] summary').click();
    await h.locator('[data-tengo]').first().waitFor();
    await revisar(p, 'lista-oscuro');
    const bajos = await h.evaluate((el) => [...el.querySelectorAll('.compra-chip, .compra-item .casilla, .compra-recetas, .compra-anadir input, .compra-anadir .btn, .compra-tengo > summary')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height < 43.5; }).length);
    check(bajos === 0, `en la lista, cada toque tiene 44 px (${bajos} por debajo)`);
  } catch (e) {
    check(false, `Nutrición, la compra y la cocina (la receta): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  check(errores.length === 0, `sin errores de consola, desbordes ni fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 5).join(' ## ')}` : ''}`);
}

// Suelta
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4183);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
  console.log('Nutrición, la compra y la cocina');
  await probarNutricionCompra({ navegador, check, base: 'http://localhost:4183', capturas: process.env.CAPTURAS || null });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
