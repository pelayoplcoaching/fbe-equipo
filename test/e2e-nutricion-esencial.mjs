// (9/12/2026, v0.309) Nutrición, tanda 4: FBE Esencial. En la demo de FBE Esencial, con Carmen (entrenamiento y nutrición,
// plan para perder grasa; aquí, con su plan del cuestionario —con su mantenimiento— y trece semanas seguidas en déficit):
//   · «Días de más», ya encendido, y la pausa de dieta: se ofrece, «Hacer la pausa» sube lo de hoy a su mantenimiento y lo
//     dice; «Terminarla ya» la devuelve a su plan y no se vuelve a ofrecer;
//   · «Tus alimentos»: marca lo que le gusta y lo que no come, y el recetario deja de enseñar lo que no come;
//   · «Proponme la semana»: la app le propone el menú con el recetario del equipo, ajustado a sus kcal y sin lo que no come.
// A 390 px en claro y a 360 px en oscuro, sin errores de consola, sin desbordes y sin fallos de accesibilidad.
//   Suelta:  npm run build && node test/e2e-nutricion-esencial.mjs   (CHROME_PATH si Chrome no está en /opt/google/chrome/chrome)
//   Dentro de e2e.test.mjs:  const { probarNutricionEsencial } = await import('./e2e-nutricion-esencial.mjs'); await probarNutricionEsencial({ navegador, check });
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const CLAVE = 'fbe-demo-esencial-v2';

export async function probarNutricionEsencial({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  async function abrir({ ancho = 390, alto = 844, oscuro = false } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, hasTouch: true, colorScheme: oscuro ? 'dark' : 'light' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo=esencial`);
    return { ctx, p };
  }
  const cerrarDialogos = async (p) => {
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Empezar', 'Saltar']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 4000 }).catch(() => {}); hecho = true; break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
  };
  const dentro = async (p) => {
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 1500 }).catch(() => {});
    await p.waitForTimeout(500);
    await cerrarDialogos(p);
  };
  const hasta = async (p, fn, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(100); } return !!(await fn().catch(() => false)); };
  const limpio = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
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
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[role=dialog] .btn, [role=dialog] .chip, [role=dialog] .panel, [role=dialog] li, .alim-chip, .nut-pausa, .nut-pausa .btn, [data-tus-alimentos], [data-proponme]')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1) && !el.closest('.selector-chips'); }).length, vista);
    if (fuera) errores.push(`${paso}: ${fuera} elementos se salen de la pantalla`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
    if (capturas) await p.screenshot({ path: `${capturas}/nutricion-esencial-${paso}.png` });
  }
  // Carmen, como si su plan saliera del cuestionario (con su mantenimiento, 2040) y llevase trece semanas en déficit
  const preparar = (p) => p.evaluate((clave) => {
    const d = JSON.parse(localStorage.getItem(clave) || '{}');
    const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
    const menos = (n) => new Date(Date.parse(`${hoy}T12:00:00Z`) - n * 86400000).toISOString().slice(0, 10);
    const a = (d.atletas || []).find((x) => /Carmen/.test(x.nombre));
    const ps = (d.planes_nutricion || []).filter((x) => x.atleta_id === a.id).sort((x, y) => (x.desde < y.desde ? -1 : 1));
    for (const x of ps) x.mantenimiento = 2040;
    ps[0].desde = menos(92);
    d.esencial_arbol = (d.esencial_arbol || []).filter((x) => !(x.atleta_id === a.id && /^comida:/.test(x.clave)));
    localStorage.setItem(clave, JSON.stringify(d));
    return { id: a.id, planes: ps.length, kcal: ps.at(-1).kcal };
  }, CLAVE);
  const arbol = (p, clave) => p.evaluate(([k, c]) => {
    const d = JSON.parse(localStorage.getItem(k) || '{}');
    const a = (d.atletas || []).find((x) => /Carmen/.test(x.nombre));
    return (d.esencial_arbol || []).find((x) => x.atleta_id === a.id && x.clave === c)?.valor ?? null;
  }, [CLAVE, clave]);
  const abrirNutricion = async (p) => {
    const det = p.locator('details[data-plegable="nutricion"]');
    await det.waitFor({ timeout: 20000 });
    if (!(await det.evaluate((d) => d.open))) await det.locator('summary').first().click();
    return det;
  };

  // 1. La pausa de dieta y «Días de más», en Hoy. A 390 px en claro
  let { ctx, p } = await abrir();
  try {
    await p.getByRole('button', { name: /Carmen/ }).first().click();
    await dentro(p);
    const pre = await preparar(p);
    await p.reload();
    await dentro(p);
    console.log('  La pausa de dieta');
    const det = await abrirNutricion(p);
    const pausa = p.locator('[data-pausa-dieta]');
    const sale = await pausa.waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
    const tOferta = sale ? limpio(await pausa.textContent()) : '';
    check(sale && pre.planes === 2 && /Serían 2040 kcal al día durante dos semanas, en lugar de 1690\./.test(tOferta) && /Hacer la pausa/.test(tOferta) && /Ahora no/.test(tOferta),
      `Carmen, trece semanas seguidas perdiendo grasa: bajo «Nutrición de hoy», la pausa de dieta, con sus cifras (${tOferta.slice(-120)})`);
    check(await p.locator('[data-dias-mas]').first().isVisible().catch(() => false), '«Días de más», a la vista sin la vista previa (encendido para todos)');
    await pausa.scrollIntoViewIfNeeded();
    await revisar(p, 'pausa-oferta');
    await pausa.getByRole('button', { name: 'Hacer la pausa', exact: true }).click();
    const activa = await hasta(p, async () => (await p.locator('[data-pausa-dieta="activa"]').count()) === 1, 15000);
    const tActiva = activa ? limpio(await p.locator('[data-pausa-dieta="activa"]').textContent()) : '';
    check(activa && /^Pausa de dieta hasta el .+: 2040 kcal al día\. Después vuelves a tus 1690\. Te quedan 14 días\./.test(tActiva) && /Terminarla ya/.test(tActiva),
      `«Hacer la pausa»: lo dice con sus cifras y hasta cuándo (${tActiva.slice(0, 110)})`);
    const tarjeta = p.locator('.nutricion-hoy').first();
    check(await hasta(p, async () => /2040 kcal/.test(await tarjeta.locator('.kcal-dia-obj').textContent())), `y «Nutrición de hoy» pasa a su mantenimiento («${await tarjeta.locator('.kcal-dia-obj').textContent()}»)`);
    const anchos = await p.evaluate(() => [...document.querySelectorAll('[data-pausa-dieta] > div, [data-dias-mas] > div')].map((el) => Math.round(el.getBoundingClientRect().width)));
    check(anchos.length === 2 && anchos.every((w) => w > 250), `las dos tarjetas, a todo el ancho de la nota (${anchos.join(' y ')} px)`);
    await hasta(p, async () => !!(await arbol(p, 'comida:pausa')), 6000);
    const guardado = await arbol(p, 'comida:pausa');
    check(!!guardado && /^\d{4}-\d\d-\d\d$/.test(guardado.desde || '') && /^\d{4}-\d\d-\d\d$/.test(guardado.hasta || '') && !guardado.no, `guardada en el árbol, con sus fechas (${JSON.stringify(guardado)})`);
    await p.locator('[data-pausa-dieta="activa"]').scrollIntoViewIfNeeded();
    await revisar(p, 'pausa-activa');
    // en Comidas, las recetas del equipo se ajustan a las kcal de la pausa
    await p.locator('[data-pausa-dieta="activa"]').getByRole('button', { name: 'Terminarla ya', exact: true }).click();
    const fuera = await hasta(p, async () => (await p.locator('[data-pausa-dieta]').count()) === 0, 15000);
    check(fuera && await hasta(p, async () => /(objetivo|de) 1\.?690\b/.test(await tarjeta.locator('.kcal-barra').getAttribute('aria-label'))), '«Terminarla ya»: vuelve a sus 1690 kcal y la pausa no se vuelve a ofrecer (la cuenta empieza de nuevo)');
  } catch (e) {
    check(false, `Nutrición en FBE Esencial (la pausa): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 2. «Tus alimentos» y «Proponme la semana». A 360 px en oscuro
  ({ ctx, p } = await abrir({ ancho: 360, alto: 760, oscuro: true }));
  try {
    await p.getByRole('button', { name: /Carmen/ }).first().click();
    await dentro(p);
    await preparar(p);
    await p.reload();
    await dentro(p);
    console.log('  Tus alimentos');
    await irASeccion(p, 'Comidas');
    await p.getByRole('tab', { name: 'Recetario', exact: true }).click();
    const tarjetas = p.locator('.recetario-equipo .tarjeta-equipo');
    // (orden 959) «Tus alimentos» va en su hoja, que se abre con el botón de junto al buscador
    const abrirAlimentos = p.locator('.recetario-equipo [data-alimentos-abrir]');
    const boton = p.locator('[role=dialog] [data-tus-alimentos]').first();
    await abrirAlimentos.waitFor({ timeout: 20000 });
    await hasta(p, async () => (await tarjetas.count()) > 3);
    const total = await tarjetas.count();
    const nombres = async () => (await tarjetas.evaluateAll((xs) => xs.map((x) => x.textContent))).join(' | ');
    check(total > 3 && /Lentejas/.test(await nombres()), `el recetario del equipo, entero (${total} recetas, con las lentejas)`);
    await abrirAlimentos.click();
    await boton.click();
    const hoja = p.locator('[role=dialog]').last();
    await hoja.locator('[data-alimento="salmon"]').waitFor({ timeout: 15000 });
    check(/No es un control de alergias/.test(limpio(await hoja.textContent())) && (await hoja.locator('[data-alimento]').count()) >= 75, '«Tus alimentos»: unos 80, por grupos, con su aviso (no es un control de alergias)');
    await hoja.locator('[data-alimento="salmon"]').click();
    await hoja.locator('[data-alimento="pollo"]').click();
    await hoja.locator('[data-alimento="lentejas"]').click();
    await hoja.locator('[data-alimento="lentejas"]').click();
    check(await hoja.locator('[data-alimento="salmon"]').getAttribute('data-estado') === 'si' && await hoja.locator('[data-alimento="lentejas"]').getAttribute('data-estado') === 'no'
      && /2/.test(await hoja.locator('[data-alim-si]').textContent()) && /1/.test(await hoja.locator('[data-alim-no]').textContent()), 'un toque, «me gusta»; dos, «no lo como»; y lleva la cuenta (2 de 15 · 1 de 10)');
    await revisar(p, 'alimentos');
    await hoja.getByRole('button', { name: 'Guardar', exact: true }).click();
    await hoja.waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
    await hasta(p, async () => !!(await arbol(p, 'comida:alimentos')), 6000);
    const elegido = await arbol(p, 'comida:alimentos');
    check(elegido?.si?.join() === 'salmon,pollo' && elegido?.no?.join() === 'lentejas', `guardado en el árbol (${JSON.stringify(elegido)})`);
    check(await hasta(p, async () => (await tarjetas.count()) < total && !/Lentejas/.test(await nombres())), `y el recetario deja de enseñar lo que no come (${total} → ${await tarjetas.count()})`);
    await revisar(p, 'recetario');

    console.log('  Proponme la semana');
    await irASeccion(p, 'Hoy');
    // («Tu menú de hoy» puede venir recogido)
    const plegado = p.locator('details[data-plegable="menu"]');
    await plegado.waitFor({ timeout: 15000 }).catch(() => {});
    if (await plegado.count() && !(await plegado.evaluate((d) => d.open))) await plegado.locator('summary').first().click();
    const prop = p.locator('[data-proponme]').first();
    const hayProp = await prop.waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
    check(hayProp, 'en Hoy, sin menú y sin recetas puestas: «Proponme la semana»');
    if (hayProp) {
      await prop.scrollIntoViewIfNeeded();
      await revisar(p, 'hoy-proponme');
      await prop.click();
      const rell = p.locator('[role=dialog]').filter({ hasText: 'Rellenar la semana' }).last();
      const abierta = await rell.waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
      await hasta(p, async () => (await rell.locator('[data-propuesta-macros]').count()) > 3, 15000);
      const tRell = abierta ? limpio(await rell.textContent()) : '';
      const lineas = abierta ? await rell.locator('[data-propuesta-macros]').count() : 0;
      check(abierta && /recetas del recetario del equipo, ajustadas a tus calorías/.test(tRell) && lineas > 3 && !/Lentejas/.test(tRell),
        `Comidas abre la propuesta: con el recetario del equipo, ajustada a sus kcal y sin lo que no come (${lineas} comidas)`);
      check(/· con (salmón|pollo)/i.test(tRell), 'y dice cuáles llevan lo que le gusta («· con salmón»)');
      await revisar(p, 'propuesta');
      const apuntar = rell.getByRole('button', { name: /^Apuntar \d+ comidas?$/ });
      const n = Number(((await apuntar.textContent()) || '').replace(/\D/g, ''));
      await apuntar.click();
      await rell.waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
      const cerrada = await rell.waitFor({ state: 'detached', timeout: 5000 }).then(() => true).catch(() => false);
      const contar = () => p.evaluate((k) => {
        const d = JSON.parse(localStorage.getItem(k) || '{}');
        const a = (d.atletas || []).find((x) => /Carmen/.test(x.nombre));
        return (d.menu_comidas || []).filter((x) => x.atleta_id === a.id).length;
      }, CLAVE);
      await hasta(p, async () => (await contar()) === n, 8000);
      const enMenu = await contar();
      const enPantalla = await p.locator('.menu-semana .entrada-menu').count();
      check(n > 3 && cerrada && enMenu === n && enPantalla > 0, `«Apuntar ${n} comidas»: en su menú de la semana (${enMenu} guardadas; hoy, ${enPantalla} a la vista)`);
      await revisar(p, 'menu');
    }
  } catch (e) {
    check(false, `Nutrición en FBE Esencial (alimentos y propuesta): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  check(errores.length === 0, `sin errores de consola, desbordes ni fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 5).join(' ## ')}` : ''}`);
}

// Suelta
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4182);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
  console.log('Nutrición en FBE Esencial');
  await probarNutricionEsencial({ navegador, check, base: 'http://localhost:4182', capturas: process.env.CAPTURAS || null });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
