// (9/12/2026, v0.307) Nutrición, la vuelta: unir lo que hay. En la demo, con Lucía (solo nutrición, plan de macros, menú
// de dos semanas con tres opciones por comida):
//   · «Apuntar el día con tu menú»: lo que ha marcado como comido pasa a la hoja de apuntar, y no se guarda solo;
//   · «Cambiarla por otra parecida»: una comida del menú se cambia por la que más se le acerca en kcal y en proteína;
//   · «Lo que sueles poner»: al añadir a una comida, lo de ayer y lo que repite, de un toque;
//   · «Ocultar lo que no comes»: el recetario deja de enseñar las recetas que llevan esas palabras, y lo dice.
// A 390 px en claro y a 360 px en oscuro, sin errores de consola, sin desbordes y sin fallos de accesibilidad.
//   Suelta:  npm run build && node test/e2e-nutricion-vuelta.mjs   (CHROME_PATH si Chrome no está en /opt/google/chrome/chrome)
//   Dentro de e2e.test.mjs:  const { probarNutricionVuelta } = await import('./e2e-nutricion-vuelta.mjs'); await probarNutricionVuelta({ navegador, check });
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarNutricionVuelta({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  async function abrir({ ancho = 390, alto = 844, oscuro = false } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, hasTouch: true, colorScheme: oscuro ? 'dark' : 'light' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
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
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[role=dialog] .btn, [role=dialog] .chip, [role=dialog] .panel, [role=dialog] li, .menu-apuntar, .nut-menu, .no-como-btn')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1) && !el.closest('.selector-chips'); }).length, vista);
    if (fuera) errores.push(`${paso}: ${fuera} elementos se salen de la pantalla`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
    if (capturas) await p.screenshot({ path: `${capturas}/nutricion-vuelta-${paso}.png` });
  }
  const numero = (t) => Number(String(t || '').replace(/[^\d]/g, '')) || 0;

  // 1. El menú de hoy pasa al día (en Hoy) y una comida se cambia por otra parecida (en Comidas). A 390 px en claro
  let { ctx, p } = await abrir();
  try {
    await entrar(p, 'Lucía');
    console.log('  Apuntar el día con tu menú');
    const atajo = p.locator('[data-menu-apuntar]');
    await atajo.waitFor({ timeout: 15000 });
    const textoAtajo = (await atajo.textContent()).replace(/\s+/g, ' ').trim();
    const kcalMenu = numero((textoAtajo.match(/:\s*([\d.\s]+)\s*kcal/) || [])[1]);
    check(/^Apuntar el día con tu menú \(1 comida hecha: [\d.\s]+ kcal · P \d+/.test(textoAtajo) && kcalMenu > 100,
      `en Hoy, con una comida marcada y el día sin apuntar, se ofrece apuntarlo con el menú (${textoAtajo})`);
    await revisar(p, 'hoy');
    await atajo.click();
    const apuntar = p.getByRole('dialog', { name: 'Apuntar la nutrición' });
    await apuntar.waitFor();
    const usar = apuntar.locator('[data-menu-al-dia]');
    const puesto = apuntar.locator('[data-menu-puesto]');
    check(await hasta(p, async () => numero(await apuntar.locator('#nut-kcal').inputValue()) === kcalMenu) && numero(await apuntar.locator('#nut-prot').inputValue()) > 0,
      `desde el atajo, la hoja se abre con las kcal y la proteína de lo comido ya puestas (${await apuntar.locator('#nut-kcal').inputValue()} kcal)`);
    check(await puesto.count() === 1 && await usar.count() === 0 && /Corrige lo que haga falta y guarda/.test(await puesto.textContent()) && /sin marcar/.test(await puesto.textContent()),
      'dice que lo ha puesto, cuántas comidas quedan sin marcar y que se puede corregir antes de guardar');
    await revisar(p, 'apuntar-puesto');
    // no guarda sola: si se cierra sin guardar, el día sigue sin apuntar
    await p.keyboard.press('Escape');
    await apuntar.waitFor({ state: 'detached' });
    const tarjeta = p.locator('.nutricion-hoy');
    check(await atajo.count() === 1 && /sin apuntar/.test(await tarjeta.locator('.kcal-barra').getAttribute('aria-label')), 'no guarda sola: cerrada sin guardar, el día sigue sin apuntar');
    // por el camino de siempre (la tarjeta de nutrición), la hoja lo ofrece con un botón y no toca nada hasta que se pulsa
    await tarjeta.click();
    await apuntar.waitFor();
    await usar.waitFor();
    check(numero(await apuntar.locator('#nut-kcal').inputValue()) === 0 && await puesto.count() === 0, 'abierta desde la tarjeta, ofrece «Usar lo de tu menú» y no rellena nada sola');
    await revisar(p, 'apuntar');
    await usar.getByRole('button', { name: 'Usar lo de tu menú' }).click();
    check(await hasta(p, async () => numero(await apuntar.locator('#nut-kcal').inputValue()) === kcalMenu) && await puesto.count() === 1 && await usar.count() === 0, 'al tocarlo, pone lo del menú');
    await apuntar.getByRole('button', { name: 'Guardar', exact: true }).click();
    await apuntar.waitFor({ state: 'detached' });
    check(await hasta(p, async () => await atajo.count() === 0 && new RegExp(`${kcalMenu} de`).test(await tarjeta.locator('.kcal-barra').getAttribute('aria-label'))), 'guardado el día, queda apuntado y el atajo deja de salir');

    console.log('  Cambiarla por otra parecida');
    await irASeccion(p, 'Comidas');
    const tomas = p.locator('.tomas-dia > li.toma-dia');
    await tomas.first().waitFor();
    const comida = tomas.nth(1);
    const antes = (await comida.locator('.entrada-texto > span').first().textContent()).trim();
    await comida.locator('.entrada-texto').first().click();
    const hojaEntrada = p.locator('[role=dialog]').last();
    const cambiar = hojaEntrada.locator('[data-cambiamela]');
    await cambiar.waitFor();
    await cambiar.click();
    const opciones = hojaEntrada.locator('.cambiamela .opcion-receta');
    await opciones.first().waitFor();
    const nOpciones = await opciones.count();
    const difs = await hojaEntrada.locator('.cambiamela-dif').allTextContents();
    check(nOpciones >= 1 && nOpciones <= 3 && difs.length === nOpciones && difs.every((t) => /kcal/.test(t) && /proteína/.test(t)),
      `«Cambiarla por otra parecida» enseña hasta tres, cada una con su diferencia (${difs.join(' / ')})`);
    const altos = await opciones.locator('.receta-foto').evaluateAll((xs) => xs.map((x) => Math.round(x.getBoundingClientRect().height)));
    check(altos.length === nOpciones && altos.every((h) => h > 20 && h <= 60), `cada una con su foto en pequeño, también las del recetario del equipo (${altos.join(', ')} px de alto)`);
    const nombres = await opciones.locator('.nombre').allTextContents();
    check(!nombres.some((n) => n.trim() === antes), 'entre las parecidas no está la que ya tenía');
    await revisar(p, 'cambiamela');
    const nueva = nombres[0].trim();
    await opciones.first().click();
    await p.getByText(`Cambiada por «${nueva}»`).first().waitFor();
    check(await hasta(p, async () => (await comida.locator('.entrada-texto > span').first().textContent()).trim() === nueva) && await comida.locator('.entrada-menu').count() === 1,
      `al tocar una, ocupa el sitio de la otra en el menú («${antes}» → «${nueva}»)`);

    console.log('  Lo que sueles poner');
    // (13/12/2026) la cena por su nombre, no por su sitio: según el día, el plan de Lucía trae tres o cinco tomas
    const cena = tomas.filter({ has: p.locator('.toma-cab .etq', { hasText: /^Cena$/ }) });
    const enCena = await cena.locator('.entrada-menu').count();
    await p.getByRole('button', { name: 'Añadir a cena' }).click();
    const sueles = p.locator('[role=dialog] [data-sueles]');
    await sueles.waitFor();
    const frecuentes = sueles.locator('.opcion-frecuente');
    const veces = await frecuentes.locator('.chip').allTextContents();
    check(await frecuentes.count() >= 1 && await frecuentes.count() <= 3 && veces.every((t) => t.trim().length > 0),
      `al añadir a la cena, arriba «Lo que sueles poner» (${veces.map((t) => t.trim()).join(', ')})`);
    await revisar(p, 'sueles');
    const repetida = (await frecuentes.first().locator('.nombre').textContent()).replace(/\s*×.*$/, '').trim();
    await frecuentes.first().click();
    await p.getByText('Añadido al menú').first().waitFor();
    check(await hasta(p, async () => await cena.locator('.entrada-menu').count() === enCena + 1) && await cena.getByText(repetida).count() >= 1,
      `de un toque, la apunta en la cena de hoy (${repetida})`);
  } catch (e) {
    check(false, `Nutrición, la vuelta (menú): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 2. «Ocultar lo que no comes», en el recetario. A 360 px en oscuro
  ({ ctx, p } = await abrir({ ancho: 360, alto: 760, oscuro: true }));
  try {
    await entrar(p, 'Lucía');
    console.log('  Ocultar lo que no comes');
    await irASeccion(p, 'Comidas');
    await p.getByRole('tab', { name: 'Recetario' }).click();
    const tarjetas = p.locator('.recetario-equipo .tarjeta-equipo');
    await tarjetas.first().waitFor();
    const total = await tarjetas.count();
    // (orden 959) «Ocultar lo que no comes» va en la hoja «Tus alimentos», que se abre con el botón de junto al buscador
    await p.locator('.recetario-equipo [data-alimentos-abrir]').click();
    const boton = p.locator('[role=dialog] [data-no-como]');
    check(/Ocultar lo que no comes/.test(await boton.textContent()), 'en el recetario, «Ocultar lo que no comes» (en la hoja «Tus alimentos»)');
    await boton.click();
    const hoja = p.getByRole('dialog', { name: 'Lo que no comes' });
    await hoja.waitFor();
    await hoja.locator('#no-como').fill('Lentejas, ATÚN,  lentejas');
    check(await hasta(p, async () => (await hoja.locator('[data-no-como-lista] .chip').allTextContents()).join('|') === 'lentejas|atún') && /No es un control de alergias/.test(await hoja.textContent()),
      'lo escrito se limpia (sin repetir, en minúsculas) y avisa de que no es un control de alergias');
    await revisar(p, 'no-como');
    await hoja.getByRole('button', { name: 'Guardar', exact: true }).click();
    await hoja.waitFor({ state: 'detached' });
    const estado = p.locator('.recetario-equipo [role=status]');
    check(await hasta(p, async () => /ocultas? por lo que no comes/.test(await estado.textContent()) && await tarjetas.count() < total)
      && await p.locator('.recetario-equipo .tarjeta-equipo', { hasText: /lentejas|atún/i }).count() === 0 && /No como: lentejas, atún/.test(await p.locator('.recetario-equipo [data-alimentos-abrir]').getAttribute('aria-label')) && await p.locator('.recetario-equipo [data-alimentos-abrir][data-hay]').count() === 1,
      `dejan de salir las recetas que lo llevan, y lo dice (${(await estado.textContent()).trim()}; ${await tarjetas.count()} de ${total})`);
    await revisar(p, 'recetario-oscuro');
    await p.reload();
    await p.locator('nav.tabs').waitFor(); await cerrarDialogos(p);
    await irASeccion(p, 'Comidas');
    await p.getByRole('tab', { name: 'Recetario' }).click();
    await tarjetas.first().waitFor();
    check(await hasta(p, async () => /No como: lentejas, atún/.test(await p.locator('.recetario-equipo [data-alimentos-abrir]').getAttribute('aria-label')) && await tarjetas.count() < total), 'al volver a abrir la app, sigue puesto');
    await p.locator('.recetario-equipo [data-alimentos-abrir]').click();
    check(await hasta(p, async () => /No como: lentejas, atún/.test(await boton.textContent())), '(orden 959) y la hoja «Tus alimentos» lo dice');
    await boton.click();
    await hoja.waitFor();
    await hoja.getByRole('button', { name: 'Quitar el filtro' }).click();
    await hoja.waitFor({ state: 'detached' });
    check(await hasta(p, async () => await tarjetas.count() === total && !/por lo que no comes/.test(await estado.textContent())), 'y «Quitar el filtro» las devuelve todas');
  } catch (e) {
    check(false, `Nutrición, la vuelta (lo que no comes): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  check(errores.length === 0, `sin errores de consola, desbordes ni fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 5).join(' ## ')}` : ''}`);
}

// Suelta
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4181);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
  console.log('Nutrición, la vuelta');
  await probarNutricionVuelta({ navegador, check, base: 'http://localhost:4181', capturas: process.env.CAPTURAS || null });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
