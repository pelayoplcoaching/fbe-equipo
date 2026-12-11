// (10/12/2026, v0.312) Nutrición, suelta 9: «Tus platos». En la demo, con Lucía (solo nutrición, con su menú):
//   · la hoja «Tus platos»: guardar uno con su nombre, sus cifras y lo que lleva; cambiarlo y quitarlo;
//   · al añadir a una comida: ponerlo de un toque, y «Guardarlo en tus platos» al escribir algo;
//   · en algo ya escrito en el menú, guardarlo como plato;
//   · en la lista de la compra, lo que llevan sus platos de esos días.
// A 390 px en claro y a 360 px en oscuro, sin errores de consola, sin desbordes y sin fallos de accesibilidad.
//   Suelta:  npm run build && node test/e2e-mis-platos.mjs   (CHROME_PATH si Chrome no está en /opt/google/chrome/chrome)
//   Dentro de e2e.test.mjs:  const { probarMisPlatos } = await import('./e2e-mis-platos.mjs'); await probarMisPlatos({ navegador, check });
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarMisPlatos({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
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
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[role=dialog] .btn, [role=dialog] .chip, [role=dialog] .panel, [role=dialog] li, .mip-opcion, .mip-guardar, .mip-compra-plato')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1) && !el.closest('.selector-chips'); }).length, vista);
    if (fuera) errores.push(`${paso}: ${fuera} elementos se salen de la pantalla`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
    if (capturas) await p.screenshot({ path: `${capturas}/mis-platos-${paso}.png` });
  }
  const numero = (t) => Number(String(t || '').replace(/[^\d]/g, '')) || 0;
  const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const aComidas = async (p) => {
    await irASeccion(p, 'Comidas');
    const b = p.locator('[data-menu-platos]');
    await b.waitFor({ timeout: 25000 });
    return b;
  };
  const guardados = (p) => p.evaluate(() => { try { return (JSON.parse(localStorage.getItem('fbe-demo-v2') || '{}').esencial_arbol || []).filter((f) => String(f.clave).startsWith('plato:')).map((f) => f.valor); } catch { return []; } });
  const cerrarHoja = async (h) => { await h.getByRole('button', { name: 'Cerrar', exact: true }).first().click(); await h.waitFor({ state: 'detached' }).catch(() => {}); };
  const abrirAnadir = async (p, i = 0) => {
    const b = p.locator('.toma-cab button').nth(i);
    await b.scrollIntoViewIfNeeded();
    const toma = limpio(await b.getAttribute('aria-label')).replace(/^Añadir a /, '');
    await b.click();
    const h = p.locator('[role=dialog]').last();
    await h.getByRole('heading', { name: 'O escríbelo' }).waitFor({ timeout: 15000 });
    return { h, toma };
  };

  // 1. La hoja, ponerlo en el menú, guardar lo escrito y la lista de la compra. A 390 px en claro
  let { ctx, p } = await abrir();
  try {
    await entrar(p, 'Lucía');
    console.log('  La hoja «Tus platos»');
    const boton = await aComidas(p);
    check(limpio(await boton.textContent()) === 'Tus platos', 'en «Tu semana», con los demás botones del menú: «Tus platos»');
    await boton.click();
    let h = p.getByRole('dialog', { name: 'Tus platos' });
    await h.waitFor();
    check(/Aún no hay ninguno/.test(limpio(await h.textContent())) && /tu desayuno de siempre/.test(limpio(await h.textContent())), 'vacía, dice para qué sirve');
    await revisar(p, 'vacia');
    await h.locator('[data-plato-nuevo]').click();
    let f = p.getByRole('dialog', { name: 'Nuevo plato' });
    await f.waitFor();
    check(await f.getByRole('button', { name: 'Guardar el plato' }).isDisabled(), 'sin nombre, no deja guardar');
    await f.locator('#mip-nombre').fill('Avena con plátano');
    await f.locator('#mip-kcal').fill('450'); await f.locator('#mip-kcal').blur();
    await f.locator('#mip-prot').fill('30'); await f.locator('#mip-prot').blur();
    await f.locator('#mip-nota').fill('60 g de copos de avena\n1 plátano');
    await revisar(p, 'nuevo');
    await f.getByRole('button', { name: 'Guardar el plato' }).click();
    h = p.getByRole('dialog', { name: 'Tus platos' });
    await h.locator('[data-plato]').first().waitFor({ timeout: 10000 });
    const fila = limpio(await h.locator('[data-plato]').first().textContent());
    check(/Avena con plátano/.test(fila) && /450 kcal · P 30/.test(fila) && /lleva 2 cosas/.test(fila), `guardar uno con su nombre, sus cifras y lo que lleva («${fila}»)`);
    check(await hasta(p, async () => { const g = await guardados(p); return g.length === 1 && g[0].n === 'Avena con plátano' && g[0].k === 450 && g[0].p === 30 && g[0].i === '60 g de copos de avena\n1 plátano'; }), 'y queda guardado (una fila, con lo justo)');
    // el mismo nombre no vale
    await h.locator('[data-plato-nuevo]').click();
    f = p.getByRole('dialog', { name: 'Nuevo plato' });
    await f.locator('#mip-nombre').fill('AVENA con platano');
    check(await hasta(p, async () => /Ya tienes un plato con ese nombre/.test(limpio(await f.textContent())) && await f.getByRole('button', { name: 'Guardar el plato' }).isDisabled()), 'otro con el mismo nombre (aunque cambien las mayúsculas o las tildes), no');
    await cerrarHoja(f);
    h = p.getByRole('dialog', { name: 'Tus platos' });
    await h.waitFor();
    await revisar(p, 'hoja');
    await cerrarHoja(h);
    check(await hasta(p, async () => limpio(await boton.textContent()) === 'Tus platos (1)'), 'el botón dice cuántos tiene («Tus platos (1)»)');

    console.log('  Al añadir a una comida');
    const antes = await p.locator('.entrada-menu').count();
    let { h: ha, toma } = await abrirAnadir(p, 0);
    const sec = ha.locator('[data-mis-platos]');
    await sec.waitFor({ timeout: 10000 });
    check(/Tus platos/.test(limpio(await sec.textContent())) && (await sec.locator('[data-plato]').count()) === 1, `al añadir a ${toma}, sus platos arriba`);
    await sec.scrollIntoViewIfNeeded();
    await revisar(p, 'anadir');
    await sec.locator('[data-plato]').first().click();
    await ha.waitFor({ state: 'detached' });
    // (con la A mayúscula: hay días en que el menú de muestra trae «Porridge de avena con plátano» a la vista)
    const puesta = p.locator('.entrada-menu', { hasText: /Avena con plátano/ }).first();
    const puestaBien = await hasta(p, async () => (await p.locator('.entrada-menu').count()) === antes + 1 && /450 kcal/.test(limpio(await puesta.textContent())));
    check(puestaBien, `de un toque, al menú con sus cifras${puestaBien ? '' : ` (${antes} → ${await p.locator('.entrada-menu').count()}; ${limpio(await puesta.textContent().catch(() => '')).slice(0, 120)})`}`);
    ({ h: ha, toma } = await abrirAnadir(p, 0));
    await ha.locator('[data-mis-platos]').waitFor({ timeout: 10000 });
    check(/ya están en esta comida/.test(limpio(await ha.locator('[data-mis-platos]').textContent())) && (await ha.locator('[data-mis-platos] [data-plato]').count()) === 0, 'y ya no se ofrece en esa comida');
    // lo escrito, a sus platos
    const escribe = ha.getByRole('textbox', { name: 'Qué vas a comer' });
    await escribe.fill('Avena con plátano');
    check((await ha.locator('[data-plato-guardar]').count()) === 0, 'al escribir uno que ya es un plato, no ofrece guardarlo otra vez');
    await escribe.fill('Bocadillo de tortilla');
    const casilla = ha.locator('[data-plato-guardar]');
    await casilla.waitFor({ timeout: 5000 });
    await ha.locator('#lib-kcal').fill('520'); await ha.locator('#lib-kcal').blur();
    await casilla.scrollIntoViewIfNeeded();
    await casilla.click();
    await revisar(p, 'escrito');
    await ha.getByRole('button', { name: 'Añadir lo escrito' }).click();
    await ha.waitFor({ state: 'detached' });
    check(await hasta(p, async () => limpio(await boton.textContent()) === 'Tus platos (2)' && (await guardados(p)).some((g) => g.n === 'Bocadillo de tortilla' && g.k === 520)), 'lo escrito, con «Guardarlo en tus platos»: al menú y a sus platos (2)');
    // algo ya escrito en el menú
    ({ h: ha } = await abrirAnadir(p, 1));
    await ha.getByRole('textbox', { name: 'Qué vas a comer' }).fill('Sobras de lentejas');
    await ha.locator('#lib-kcal').fill('400'); await ha.locator('#lib-kcal').blur();
    await ha.getByRole('button', { name: 'Añadir lo escrito' }).click();
    await ha.waitFor({ state: 'detached' });
    const sobras = p.locator('.entrada-menu .entrada-texto', { hasText: 'Sobras de lentejas' }).first();
    await sobras.waitFor({ timeout: 10000 });
    await sobras.click();
    let he = p.getByRole('dialog', { name: 'Sobras de lentejas' });
    await he.waitFor();
    const bGuardar = he.locator('[data-guardar-plato]');
    await bGuardar.waitFor({ timeout: 10000 });
    await bGuardar.scrollIntoViewIfNeeded();
    await revisar(p, 'entrada');
    await bGuardar.click();
    check(await hasta(p, async () => (await bGuardar.count()) === 0 && limpio(await boton.textContent()) === 'Tus platos (3)' && (await guardados(p)).some((g) => g.n === 'Sobras de lentejas' && g.k === 400)),
      'en algo ya escrito en el menú, «Guardarlo en tus platos» (3), y deja de ofrecerse');
    await cerrarHoja(he);
    // una receta del recetario no lo ofrece
    const conReceta = p.locator('.entrada-menu .entrada-texto').filter({ hasNotText: /Avena con plátano|Bocadillo de tortilla|Sobras de lentejas/ }).first();
    if (await conReceta.count()) {
      await conReceta.click();
      he = p.locator('[role=dialog]').last();
      await he.getByRole('button', { name: 'Quitar del menú' }).waitFor({ timeout: 10000 });
      const esReceta = (await he.getByRole('button', { name: 'Ver la receta' }).count()) > 0;
      check(!esReceta || (await he.locator('[data-guardar-plato]').count()) === 0, 'una receta del recetario no se guarda como plato');
      await cerrarHoja(he);
    }

    console.log('  En la lista de la compra');
    const bl = p.getByRole('button', { name: 'Lista de la compra' });
    await bl.click();
    const hl = p.getByRole('dialog', { name: 'Lista de la compra' });
    await hl.waitFor();
    // (con toda la semana: hoy entra seguro)
    for (let i = await hl.locator('[data-dia][aria-pressed="false"]').count(); i > 0; i--) await hl.locator('[data-dia][aria-pressed="false"]').first().click();
    const dp = hl.locator('[data-compra-platos]');
    await dp.waitFor({ timeout: 10000 });
    const tdp = limpio(await dp.textContent());
    check(/De tus platos/.test(tdp) && /Avena con plátano/.test(tdp) && /60 g de copos de avena/.test(tdp) && /1 plátano/.test(tdp) && !/Bocadillo/.test(tdp) && /no se suman con las de las recetas/.test(tdp),
      'lo que lleva el plato que lo dice, con su nombre delante (los que no lo dicen, no)');
    const quedan = hl.locator('[data-compra-quedan]');
    const q0 = numero(await quedan.textContent());
    await dp.locator('.compra-item .casilla').first().click();
    check(await hasta(p, async () => numero(await quedan.textContent()) === q0 - 1), 'sus líneas se tachan y cuentan en lo que queda por comprar');
    await dp.scrollIntoViewIfNeeded();
    await revisar(p, 'compra');
    if (await hl.locator('[data-compra-compartir]').count()) {
      await hl.locator('[data-compra-compartir]').click();
      const compartido = await p.evaluate(() => window.__compartido || null);
      check(!!compartido && /\nAvena con plátano:\n☑ 60 g de copos de avena\n☐ 1 plátano/.test(compartido.text) && /Sin receta:[\s\S]*Bocadillo de tortilla/.test(compartido.text), 'y van en la lista que se comparte');
    }
    await cerrarHoja(hl);

    console.log('  Cambiarlo y quitarlo');
    await boton.scrollIntoViewIfNeeded();
    await boton.click();
    h = p.getByRole('dialog', { name: 'Tus platos' });
    await h.waitFor();
    check((await h.locator('[data-plato]').count()) === 3 && /^Avena con plátano/.test(limpio(await h.locator('[data-plato]').first().textContent())), 'los tres, por orden alfabético');
    await h.locator('[data-plato]', { hasText: 'Bocadillo de tortilla' }).click();
    f = p.getByRole('dialog', { name: 'Cambiar el plato' });
    await f.waitFor();
    check(await f.locator('#mip-nombre').inputValue() === 'Bocadillo de tortilla' && numero(await f.locator('#mip-kcal').inputValue()) === 520, 'al abrirlo, lo que tenía');
    await f.locator('#mip-kcal').fill('560'); await f.locator('#mip-kcal').blur();
    await f.getByRole('button', { name: 'Guardar los cambios' }).click();
    h = p.getByRole('dialog', { name: 'Tus platos' });
    check(await hasta(p, async () => /560 kcal/.test(limpio(await h.locator('[data-plato]', { hasText: 'Bocadillo de tortilla' }).textContent().catch(() => ''))) && (await guardados(p)).filter((g) => g.n === 'Bocadillo de tortilla').length === 1), 'cambiar sus cifras no hace otro plato');
    await h.locator('[data-plato]', { hasText: 'Sobras de lentejas' }).click();
    f = p.getByRole('dialog', { name: 'Cambiar el plato' });
    await f.locator('[data-plato-quitar]').click();
    await f.locator('[data-plato-quitar-si]').waitFor();
    check(/Lo que ya está en el menú no cambia/.test(limpio(await f.textContent())), 'quitar pide un segundo toque y avisa de que el menú no cambia');
    await revisar(p, 'quitar');
    await f.locator('[data-plato-quitar-si]').click();
    h = p.getByRole('dialog', { name: 'Tus platos' });
    check(await hasta(p, async () => (await h.locator('[data-plato]').count()) === 2 && (await guardados(p)).length === 2), 'y se quita (quedan dos)');
    await cerrarHoja(h);
    check((await p.locator('.entrada-menu .entrada-texto', { hasText: 'Sobras de lentejas' }).count()) === 1, 'lo que ya estaba en el menú sigue ahí');
  } catch (e) {
    check(false, `Nutrición, tus platos: ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 2. En oscuro, a 360 px: la hoja con un plato y el formulario
  ({ ctx, p } = await abrir({ ancho: 360, alto: 760, oscuro: true }));
  try {
    await entrar(p, 'Lucía');
    console.log('  En oscuro, a 360 px');
    const boton = await aComidas(p);
    await boton.scrollIntoViewIfNeeded();
    await boton.click();
    const h = p.getByRole('dialog', { name: 'Tus platos' });
    await h.waitFor();
    await h.locator('[data-plato-nuevo]').click();
    const f = p.getByRole('dialog', { name: 'Nuevo plato' });
    await f.locator('#mip-nombre').fill('Tostadas con aguacate y huevo a la plancha del fin de semana');
    await f.locator('#mip-kcal').fill('480'); await f.locator('#mip-kcal').blur();
    await f.locator('#mip-carb').fill('42'); await f.locator('#mip-carb').blur();
    await f.locator('#mip-grasa').fill('22'); await f.locator('#mip-grasa').blur();
    await revisar(p, 'nuevo-oscuro');
    const bajos = await f.evaluate((el) => [...el.querySelectorAll('#mip-nombre, textarea, button.btn')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height < 43.5; }).length);
    check(bajos === 0, `en el formulario, cada toque tiene 44 px (${bajos} por debajo)`);
    await f.getByRole('button', { name: 'Guardar el plato' }).click();
    const h2 = p.getByRole('dialog', { name: 'Tus platos' });
    await h2.locator('[data-plato]').first().waitFor({ timeout: 10000 });
    check(/480 kcal · H 42 · G 22/.test(limpio(await h2.locator('[data-plato]').first().textContent())), 'un nombre largo y solo las cifras que sabe (kcal, hidratos y grasa)');
    await revisar(p, 'hoja-oscuro');
  } catch (e) {
    check(false, `Nutrición, tus platos (en oscuro): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  check(errores.length === 0, `sin errores de consola, desbordes ni fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 5).join(' ## ')}` : ''}`);
}

// Suelta
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4184);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
  console.log('Nutrición, tus platos');
  await probarMisPlatos({ navegador, check, base: 'http://localhost:4184', capturas: process.env.CAPTURAS || null });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
