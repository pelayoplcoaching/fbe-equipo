// (23/12/2026) El bloque nuevo de todos, de punta a punta en la demo (/?demo&bloque), un 28 de diciembre: Ana contesta su
// cuestionario en el móvil; Pelayo ve su bloque preparado, lo cambia de plantilla, lo abre en el editor y lo publica; y Ana lo ve en
// Hoy antes de que empiece, sin perder el de ahora. Suelta: node test/e2e-bloques-nuevos.mjs [puerto], con dist/ ya construido.
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarBloquesNuevos({ navegador, check, base = 'http://localhost:4174', capturas = process.env.FBE_CAPTURAS || null }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: capturas ? 2 : 1, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', bypassCSP: true });
  await ctx.clock.install({ time: new Date('2026-12-28T10:00:00+01:00') });
  await ctx.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  let n = 0;
  async function revisar(paso) {
    if (capturas) await p.screenshot({ path: `${capturas}/bloques-${++n}-${paso.replace(/[^a-z0-9]+/gi, '-')}.png` }).catch(() => {});
    const vista = p.viewportSize().width, ancho = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('[role=dialog]')].map((x) => (x.scrollWidth > x.clientWidth ? 9999 : 0))));
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document.querySelector('[role=dialog]') || document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }, rules: { region: { enabled: false } } }))
      .violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((x) => x.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
  }
  const entrar = async (quien) => {
    await p.waitForTimeout(600);   // (la demo guarda lo suyo 150 ms después del último cambio)
    await p.goto(`${base}/?demo&bloque`);
    const cambiar = p.getByRole('button', { name: 'Cambiar de cuenta' }), persona = p.locator('button.persona', { hasText: quien });
    await cambiar.or(persona).first().waitFor({ timeout: 20000 });
    for (let i = 0; i < 8 && !(await persona.isVisible().catch(() => false)); i++) { await p.keyboard.press('Escape'); await cambiar.first().click({ timeout: 2500 }).catch(() => {}); await p.waitForTimeout(400); }
    await persona.click();
    await persona.waitFor({ state: 'detached', timeout: 15000 });
    await p.waitForTimeout(1500);
    for (let i = 0; i < 4 && (await p.locator('[role=dialog]').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); }
  };
  try {
    await entrar('Ana L');
    const tarjeta = p.locator('[data-bloque-nuevo]');
    await tarjeta.waitFor({ timeout: 15000 });
    check((await tarjeta.getAttribute('data-bloque-nuevo')) === 'pendiente' && /empieza el 4 de enero/.test(await tarjeta.textContent()), 'a Ana le sale «Tu próximo bloque empieza el 4 de enero» en Hoy');
    await tarjeta.getByRole('button').click();
    const f = p.locator('form[data-paso]');
    const paso = (k) => p.locator(`form[data-paso="${k}"]`).waitFor({ timeout: 8000 });
    const sigue = () => f.locator('button[type=submit], button.btn-primario').last().click();
    const pulsar = async (grupo, nombre) => { const b = f.getByRole('group', { name: grupo }).getByRole('button', { name: nombre, exact: true }); if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click(); };
    await paso('dias');
    await pulsar('Días a la semana', '3'); await pulsar('Minutos por sesión', '75');
    await revisar('dias'); await sigue(); await paso('objetivo');
    if (!(await f.locator('.opciones [aria-pressed=true]').count())) await f.getByRole('button', { name: 'Ganar fuerza' }).click();
    await sigue(); await paso('musculos'); await f.getByRole('button', { name: 'Espalda', exact: true }).first().click();
    await revisar('musculos'); await sigue(); await paso('lugar');
    if (!(await f.locator('.opciones [aria-pressed=true]').count())) await f.getByRole('button', { name: 'Gimnasio completo' }).click();
    await sigue(); await paso('ejercicios');
    const filas = f.locator('.bqn-ej');
    if (!(await filas.count()) || !(await filas.first().isVisible())) await f.locator('.bqn-musculo summary').first().click();
    const fila = f.locator('.bqn-musculo[open] .bqn-ej').first(), noQuiere = (await fila.locator('.bqn-nombre').evaluate((x) => x.firstChild.textContent)).trim();
    await fila.getByRole('button', { name: 'No quiero', exact: true }).click();
    // «todos los de ahora»: se marcan de una vez, menos el que acaba de decir que no; y se pueden desmarcar
    const todos = f.getByRole('button', { name: 'Quiero seguir con todos los que hago ahora' });
    await todos.click();
    const marcados = await f.locator('.bqn-musculo summary').allTextContents();
    check((await todos.getAttribute('aria-pressed')) === 'true' && marcados.filter((x) => /que quieres/.test(x)).length > 1 && (await fila.getAttribute('data-marca')) === 'n', 'puede marcar de una vez todos los que hace ahora, menos el que no quiere');
    await todos.click();
    check((await todos.getAttribute('aria-pressed')) === 'false' && !(await f.locator('.bqn-musculo summary').allTextContents()).some((x) => /que quieres/.test(x)), 'y desmarcarlos igual');
    await revisar('ejercicios'); await sigue(); await paso('mas');
    await f.getByRole('button', { name: 'Bien', exact: true }).click();
    await revisar('mas'); await sigue();
    await p.getByRole('button', { name: 'Hecho', exact: true }).click();
    await p.locator('[data-bloque-nuevo="enviado"]').waitFor({ timeout: 8000 });
    check(/ya tiene tus respuestas/.test(await tarjeta.textContent()), 'lo contesta en seis pasos y la tarjeta le dice que su coach ya lo tiene');

    await entrar('Pelayo');
    const suya = p.locator('.bqc-tarjeta');
    await suya.waitFor({ timeout: 15000 });
    check(/1 de \d+ han contestado/.test(await suya.textContent()), `a Pelayo, en Atletas, cuántos han contestado [${(await suya.locator('span').first().textContent()).trim()}]`);
    await suya.getByRole('button', { name: 'Verlos' }).click();
    const d = p.getByRole('dialog');
    const deAna = d.locator('.bqc-fila', { hasText: 'Ana' });
    await deAna.waitFor({ timeout: 10000 });
    await p.waitForFunction(() => ![...document.querySelectorAll('.bqc-fila')].some((x) => /Preparando/.test(x.textContent)), null, { timeout: 15000 });
    await revisar('lista');
    check(/Contestado/.test(await deAna.textContent()) && /\d+ → \d+ series/.test(await deAna.textContent()), `el bloque de Ana, ya preparado [${(await deAna.textContent()).slice(0, 90)}]`);
    await deAna.click();
    await d.locator('#bqc-pl').waitFor();
    await revisar('detalle');
    const ejs = await d.locator('.bqc-ejs > li').allTextContents();
    check(ejs.length > 8 && !ejs.some((x) => x.startsWith(noQuiere)) && ejs.some((x) => /RPE 6-7/.test(x)) && ejs.some((x) => /RPE 8/.test(x)), `su primera semana: ${ejs.length} ejercicios, sin «${noQuiere}», los básicos a RPE 6-7 y los accesorios a RPE 8`);
    const total = (await d.locator('.bqc-tabla tfoot td').allTextContents()).map(Number);
    check(total[0] > 0 && Math.abs(total[0] - total[1]) <= 2, `con las series que llevaba (${total.join(' → ')})`);
    const nuevos = () => d.locator('.bqc-ejs .bqc-marca', { hasText: 'Nuevo' }).count(), n0 = await nuevos();
    await d.getByRole('group', { name: 'Accesorios' }).getByRole('button', { name: 'Dejar los suyos' }).click();
    await p.waitForTimeout(300);
    const n1 = await nuevos();
    await d.getByRole('group', { name: 'Accesorios' }).getByRole('button', { name: 'Cambiar la mitad' }).click();
    await p.waitForTimeout(300);
    check(n0 > n1 && (await nuevos()) === n0, `le cambia parte de los accesorios (${n0} nuevos) y Pelayo puede dejarle los suyos (${n1})`);
    await d.locator('#bqc-pl').selectOption({ label: 'Full body 2 días' });
    await p.waitForFunction(() => /Pide 3 días y este bloque tiene 2/.test(document.querySelector('.bqc-avisos')?.textContent || ''), null, { timeout: 5000 });
    check(true, 'puede elegir otra plantilla: se rehace y avisa de que no son sus días');
    await d.locator('#bqc-pl').selectOption({ label: 'Torso-pierna 3 días' });
    await d.getByRole('button', { name: 'Abrir en el editor' }).click();
    const sel = p.getByRole('combobox', { name: 'Bloque', exact: true });
    await sel.waitFor({ timeout: 15000 });
    await p.waitForFunction(() => /Torso-pierna 3 días/.test(document.querySelector('select[aria-label="Bloque"]')?.selectedOptions[0]?.textContent || ''), null, { timeout: 8000 });
    check(await p.locator('.cp-borrador').first().waitFor({ timeout: 8000 }).then(() => true, () => false), '«Abrir en el editor» lo guarda en borrador y lo abre');

    await entrar('Pelayo');
    await suya.waitFor({ timeout: 15000 });
    check(/1 en borrador/.test(await suya.textContent()), 'queda en borrador');
    await suya.getByRole('button', { name: 'Verlos' }).click();
    await d.getByRole('button', { name: /^Publicar los que han contestado \(1\)/ }).click({ timeout: 15000 });
    await d.getByRole('group', { name: 'Confirmar' }).getByRole('button', { name: 'Publicar' }).click();
    await d.locator('.bqc-fila', { hasText: 'Ana' }).filter({ hasText: 'Publicado' }).waitFor({ timeout: 10000 });
    check(true, 'y lo publica, tras confirmarlo con los nombres delante');

    await entrar('Ana L');
    await p.locator('[data-bloque-nuevo="listo"]').waitFor({ timeout: 15000 });
    await p.locator('[data-bloque-nuevo="listo"]').getByRole('button', { name: 'Verlo' }).click();
    await d.locator('.bqn-linea').first().waitFor({ timeout: 8000 });
    await revisar('listo');
    check((await d.locator('.bqn-linea').count()) === ejs.length || (await d.locator('.bqn-linea').count()) > 8, 'a Ana le sale «Tu bloque nuevo está listo» y lo puede leer antes de que empiece');
    await p.keyboard.press('Escape');
    check(errores.length === 0, `sin errores, sin desbordes y accesible${errores.length ? `: ${errores.slice(0, 4).join(' ## ')}` : ''}`);
  } finally { await ctx.close(); }
}

// Suelta
if (process.argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const puerto = Number(process.argv[2]) || 4196, srv = await servir(new URL('../dist', import.meta.url).pathname, puerto);
  const navegador = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  let ok = 0, mal = 0;
  try { await probarBloquesNuevos({ navegador, base: `http://localhost:${puerto}`, check: (c, m) => { if (c) ok++; else mal++; console.log(`  ${c ? '✓' : '✗'} ${m}`); } }); } catch (e) { mal++; console.log('  ✗', e.message.split('\n').slice(0, 8).join('\n    ')); }
  console.log(`\n${ok} correctas, ${mal} fallidas`);
  await navegador.close(); srv.close(); process.exit(mal ? 1 : 0);
}
