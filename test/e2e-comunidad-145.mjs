// (145, 20/12/2026) La comunidad, tanda B2 (tercera parte), de punta a punta en la demo (a 390 px, con accesibilidad):
//   · Pelayo: crea «La semana de la técnica» y «7 días caminando» (un reto de protocolo), le deja a este un mensaje a mitad de
//     camino y crea el club «100 sesiones».
//   · Rubén, en Retos: «La semana de la técnica» (cuenta vídeos, no los enseña), los mensajes por el camino del reto de constancia
//     (los abiertos con su texto; los cerrados, solo que hay uno) y los clubes: entra en «Primera dominada».
//   Dentro de e2e.test.mjs:  const { probarComunidad145 } = await import('./e2e-comunidad-145.mjs'); await probarComunidad145({ navegador, check });
//   Suelta:  node test/e2e-comunidad-145.mjs  (con dist/ hecho)
import { createRequire } from 'node:module';
import { irASeccion } from './secciones.mjs';
import { foto } from './fotos.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const axe = async (p, errores, paso) => {
  if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
  const v = await p.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { region: { enabled: false } },
  })).violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
  if (v.length) errores.push(`${paso}: accesibilidad: ${v.join(' || ')}`);
};
// Que nada ensanche la página (a 390 px)
const ancho = async (p, errores, paso) => {
  const w = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  if (w[0] > w[1]) errores.push(`${paso}: la página se desborda en horizontal (${w[0]} > ${w[1]})`);
};

export async function probarComunidad145({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', colorScheme: process.env.OSCURO ? 'dark' : 'light', bypassCSP: true });
  await ctx.clock.install({ time: new Date('2026-12-21T10:00:00+01:00') });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  const cerrar = async () => { for (let i = 0; i < 6; i++) { if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(250); } };
  let primera = true;
  const entrar = async (quien) => {
    if (primera) { await p.goto(`${base}/?demo`); primera = false; } else { await p.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); }); await p.goto(`${base}/?demo`); }
    await p.getByRole('button', { name: quien }).first().click();
    await p.locator('.app.coach, nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
    await irASeccion(p, 'Equipo');
    await p.locator('.equipo').waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
    await p.getByRole('tab', { name: 'Retos' }).click();
    await p.locator('.retos').first().waitFor({ timeout: 20000 });
  };
  const reto = (titulo) => p.locator('article.reto', { hasText: titulo }).first();
  const clubes = () => p.locator('section.c45-clubes');
  try {
    // 1. Pelayo: «La semana de la técnica» y un reto de protocolo con un mensaje a mitad de camino
    await entrar(/Pelayo/);
    await p.getByRole('button', { name: /Nuevo reto/ }).first().click();
    let hr = p.locator('[role=dialog]').last();
    await hr.getByRole('button', { name: 'La semana de la técnica' }).click();
    check((await hr.getByRole('button', { name: 'Vídeos de técnica' }).getAttribute('aria-pressed')) === 'true' && (await hr.locator('#reto-obj').inputValue()) === '1', 'la plantilla «La semana de la técnica»: un vídeo esta semana');
    await hr.getByRole('button', { name: 'Crear el reto' }).click();
    await reto('La semana de la técnica').waitFor({ timeout: 20000 });
    await p.getByRole('button', { name: /Nuevo reto/ }).first().click();
    hr = p.locator('[role=dialog]').last();
    await hr.getByRole('button', { name: '7 días caminando' }).click();
    check((await hr.locator('#reto-protocolo').inputValue()) === 'caminar' && (await hr.getByRole('button', { name: 'Días de un protocolo' }).getAttribute('aria-pressed')) === 'true', 'la plantilla «7 días caminando»: un reto de «Caminar cada día»');
    await axe(p, errores, 'un reto de protocolo');
    await hr.getByRole('button', { name: 'Crear el reto' }).click();
    const rcam = reto('7 días caminando');
    await rcam.waitFor({ timeout: 20000 });
    check(/Cuentan los días que cada uno marca «Caminar cada día»/.test(await rcam.textContent()), 'creado: dice qué cuenta');
    await rcam.getByRole('button', { name: 'Mensajes por el camino' }).click();
    const hm = p.locator('[role=dialog]').last();
    await hm.locator('#c45-msj-50').fill('¡Mitad de la semana! Seguid así.');
    await axe(p, errores, 'los mensajes por el camino (el coach)');
    await hm.getByRole('button', { name: 'Guardar los mensajes' }).click();
    await rcam.getByText('¡Mitad de la semana! Seguid así.').waitFor({ timeout: 10000 });
    check(true, 'le deja un mensaje a mitad de camino');
    // 2. Un club nuevo
    await clubes().getByRole('button', { name: /Nuevo club/ }).click();
    const hc = p.locator('[role=dialog]').last();
    await hc.getByRole('button', { name: '100 sesiones' }).click();
    check((await hc.locator('#c45-club-meta').inputValue()) === '100', 'la idea «100 sesiones» rellena el club');
    await axe(p, errores, 'un club nuevo');
    await hc.getByRole('button', { name: 'Crear el club' }).click();
    await clubes().locator('.c45-club', { hasText: '100 sesiones' }).waitFor({ timeout: 10000 });
    check(/Entra solo quien llega a 100 sesiones/.test(await clubes().locator('.c45-club', { hasText: '100 sesiones' }).textContent()), 'crea el club «100 sesiones»');
    await ancho(p, errores, 'Retos del coach');
    await foto(p, 'b2b-coach', clubes());
    await p.waitForTimeout(1500);   // (la demo guarda con un poco de retraso)
    // 3. Rubén: «La semana de la técnica»
    await entrar(/Rubén/);
    await reto('La semana de la técnica').waitFor({ timeout: 20000 });
    check(/Los vídeos no se ven: solo cuántos/.test(await reto('La semana de la técnica').textContent()), 'Rubén ve «La semana de la técnica»: cuenta los vídeos, no los enseña');
    // 4. Los mensajes por el camino del reto de constancia
    const rc = reto('Reto de constancia');
    await rc.locator('.c45-msj-lista').waitFor({ timeout: 20000 });
    const abiertos = await rc.locator('.c45-msj-m:not(.c45-cerrado)').count();
    const cerrados = await rc.locator('.c45-msj-m.c45-cerrado').count();
    check(abiertos + cerrados === 3 && abiertos >= 1 && /tu coach te dice/.test(await rc.locator('.c45-msj-m').first().textContent()), `los mensajes por el camino: ${abiertos} abiertos con su texto${cerrados ? ` y ${cerrados} esperando` : ''}`);
    if (cerrados) check(/un mensaje de tu coach/.test(await rc.locator('.c45-cerrado').first().textContent()) && !/Ya se ve la meta/.test(await rc.locator('.c45-cerrado').first().textContent()), 'el cerrado solo dice que hay un mensaje, sin su texto');
    await axe(p, errores, 'los mensajes por el camino');
    await foto(p, 'b2b-mensajes', rc);
    // 5. Los clubes: entra en «Primera dominada»
    await clubes().waitFor({ timeout: 20000 });
    const dom = clubes().locator('.c45-club', { hasText: 'Primera dominada' });
    check(/Carlos V\./.test(await dom.textContent()) && (await clubes().locator('.c45-club').count()) === 4, 'cuatro clubes (con el nuevo); en «Primera dominada», Carlos');
    await dom.getByRole('button', { name: 'Lo he conseguido' }).click();
    await dom.getByRole('button', { name: 'Salir del club' }).waitFor({ timeout: 10000 });
    check(/Rubén M\./.test(await dom.textContent()), 'Rubén entra: sale con su nombre');
    const ses = clubes().locator('.c45-club', { hasText: 'Diez sesiones' });
    check(/Te falta|Ya estás dentro/.test(await ses.textContent()), 'en «Diez sesiones» ve lo que le falta');
    await axe(p, errores, 'los clubes');
    await ancho(p, errores, 'Retos del atleta');
    await foto(p, 'b2b-clubes', clubes());
  } catch (e) {
    check(false, `comunidad 145: ${e.message.split('\n')[0]}`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/b2b-fallo.png`, fullPage: true }).catch(() => {});
  } finally { await ctx.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4178);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nLa comunidad, tanda B2 (145)');
  try { await probarComunidad145({ navegador, check, base: 'http://localhost:4178' }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
