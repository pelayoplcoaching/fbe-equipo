// (150, 20/12/2026) La comunidad, tanda B2 (octava parte), de punta a punta en la demo (a 390 px, con accesibilidad), el 5 de
// enero de 2027:
//   · Carlos escribe su cápsula del tiempo y se apunta a la pareja del mes.
//   · Rubén se apunta: le toca Carlos, y le saluda.
//   · Carlos ve que Rubén le ha saludado; y el 2 de diciembre, su cápsula abierta.
//   Dentro de e2e.test.mjs:  const { probarComunidad150 } = await import('./e2e-comunidad-150.mjs'); await probarComunidad150({ navegador, check });
//   Suelta:  node test/e2e-comunidad-150.mjs  (con dist/ hecho)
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
const ancho = async (p, errores, paso) => {
  const w = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  if (w[0] > w[1]) errores.push(`${paso}: la página se desborda en horizontal (${w[0]} > ${w[1]})`);
};

export async function probarComunidad150({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', colorScheme: process.env.OSCURO ? 'dark' : 'light', bypassCSP: true });
  await ctx.clock.install({ time: new Date('2027-01-05T10:00:00+01:00') });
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
  };
  const plegable = async (id) => {
    const d = p.locator(`details[data-plegable-eq="${id}"]`);
    await d.waitFor({ timeout: 20000 });
    if (!(await d.evaluate((x) => x.open))) await d.locator('summary').click();
    return d;
  };
  try {
    // 1. Carlos: su cápsula y la pareja del mes
    await entrar(/Carlos/);
    const cap = p.locator('section.c50-capsula');
    await cap.waitFor({ timeout: 20000 });
    check(/Escribe a tu yo de diciembre/.test(await cap.textContent()), 'en enero, Carlos ve la cápsula del tiempo para escribirla');
    await cap.locator('textarea').fill('Hola, yo de diciembre: ¿has hecho ya tu primera dominada?');
    await axe(p, errores, 'la cápsula del tiempo');
    await cap.getByRole('button', { name: 'Guardar la cápsula' }).click();
    await p.getByText('Cápsula guardada: se abre el 1 de diciembre').first().waitFor({ timeout: 10000 });
    await cap.getByText('Guardada. La puedes cambiar hasta el 28 de febrero.').waitFor({ timeout: 10000 });
    check(true, 'la guarda (y la puede cambiar hasta el 28 de febrero)');
    await foto(p, 'b2h-capsula', cap);
    let pa = await plegable('pareja');
    await pa.getByRole('button', { name: 'Me apunto' }).click();
    await p.getByText('Apuntado: tu pareja sale al empezar el mes').first().waitFor({ timeout: 10000 });
    check(/Te has apuntado/.test(await pa.textContent()), 'se apunta a la pareja del mes');
    await p.waitForTimeout(1500);
    // 2. Rubén: se apunta, le toca Carlos y le saluda
    await entrar(/Rubén/);
    pa = await plegable('pareja');
    await pa.getByRole('button', { name: 'Me apunto' }).click();
    await pa.locator('.c50-con').waitFor({ timeout: 15000 });
    check(/Carlos V\./.test(await pa.textContent()) && /Tu pareja de enero/.test(await pa.textContent()), 'Rubén se apunta: su pareja de enero es Carlos');
    await axe(p, errores, 'la pareja del mes');
    await pa.getByRole('button', { name: 'Saludar 👋' }).click();
    await p.getByText('Saludo mandado a Carlos V.').first().waitFor({ timeout: 10000 });
    await pa.locator('.c50-saludada').waitFor({ timeout: 10000 });
    check(true, 'y le saluda');
    await ancho(p, errores, 'la pareja del mes');
    await foto(p, 'b2h-pareja', pa);
    await p.waitForTimeout(1500);
    // 3. Carlos ve el saludo; y en diciembre, su cápsula abierta
    await entrar(/Carlos/);
    pa = await plegable('pareja');
    await pa.getByText('Rubén M. te ha saludado 👋').waitFor({ timeout: 15000 });
    check(true, 'Carlos ve que Rubén le ha saludado');
    await p.clock.setSystemTime(new Date('2027-12-02T10:00:00+01:00'));
    await p.reload();
    await p.locator('.app.coach, nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
    await irASeccion(p, 'Equipo');
    const ab = p.locator('section.c50-abierta');
    await ab.waitFor({ timeout: 20000 });
    check(/primera dominada/.test(await ab.textContent()), 'el 2 de diciembre, su cápsula abierta, con lo que se escribió');
    await axe(p, errores, 'la cápsula abierta');
    await ancho(p, errores, 'la cápsula abierta');
    await foto(p, 'b2h-capsula-abierta', ab);
  } catch (e) {
    check(false, `comunidad 150: ${e.message.split('\n')[0]}`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/b2h-fallo.png`, fullPage: true }).catch(() => {});
  } finally { await ctx.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4182);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nLa comunidad, tanda B2 (150)');
  try { await probarComunidad150({ navegador, check, base: 'http://localhost:4182' }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
