// (151, 20/12/2026) La comunidad, tanda B2 (novena parte): «Entrenamos a la vez», de punta a punta en la demo (a 390 px, con
// accesibilidad), el 5 de enero de 2027 a las 17:00:
//   · Carlos ve que Rubén entrena a las 18:00 (con Lucía) y se suma; abre el suyo y lo quita.
//   · A las 18:05 está en marcha: Carlos le choca la mano a Rubén; y en su sesión, la tira con quién entrena a la vez.
//   · Pelayo lo ve en su Panel.
//   Dentro de e2e.test.mjs:  const { probarComunidad151 } = await import('./e2e-comunidad-151.mjs'); await probarComunidad151({ navegador, check });
//   Suelta:  node test/e2e-comunidad-151.mjs  (con dist/ hecho)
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

export async function probarComunidad151({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', colorScheme: process.env.OSCURO ? 'dark' : 'light', bypassCSP: true });
  await ctx.clock.install({ time: new Date('2027-01-05T17:00:00+01:00') });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  const cerrar = async () => { for (let i = 0; i < 6; i++) { if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(250); } };
  let primera = true;
  const entrar = async (quien, seccion = 'Equipo') => {
    if (primera) { await p.goto(`${base}/?demo`); primera = false; } else { await p.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); }); await p.goto(`${base}/?demo`); }
    await p.getByRole('button', { name: quien }).first().click();
    await p.locator('.app.coach, nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
    if (!seccion) return;
    await irASeccion(p, seccion);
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
    // 1. Carlos: el de Rubén a las 18:00, se suma; abre el suyo y lo quita
    await entrar(/Carlos/);
    let pl = await plegable('a-la-vez');
    const deRuben = pl.locator('li.c51-fila', { hasText: 'Rubén M. entrena a las 18:00' });
    await deRuben.waitFor({ timeout: 15000 });
    check(/Se suma Lucía F\./.test(await deRuben.textContent()), 'Carlos ve que Rubén entrena a las 18:00, y que Lucía se ha sumado');
    await deRuben.getByRole('button', { name: 'Me sumo' }).click();
    await p.getByText('Te has sumado: a las 18:00').first().waitFor({ timeout: 10000 });
    await deRuben.getByText('Se suman Lucía F. y tú').waitFor({ timeout: 10000 });
    check(true, 'se suma');
    await axe(p, errores, 'entrenamos a la vez');
    await ancho(p, errores, 'entrenamos a la vez');
    await foto(p, 'b2i-a-la-vez', pl);
    await pl.getByRole('button', { name: 'Entreno hoy a las…' }).click();
    const hora = pl.locator('input.c51-hora-in');
    check(await hora.inputValue() === '17:30', 'al abrir el suyo, la hora que se propone es la siguiente media hora (17:30)');
    await axe(p, errores, 'abrir uno');
    await pl.getByRole('button', { name: 'Abrirlo' }).click();
    await p.getByText('Listo: el equipo ya ve que entrenas a las 17:30').first().waitFor({ timeout: 10000 });
    const suyo = pl.locator('li.c51-fila', { hasText: 'Entrenas a las 17:30' });
    await suyo.waitFor({ timeout: 10000 });
    await suyo.getByRole('button', { name: 'Quitar' }).click();
    await suyo.waitFor({ state: 'detached', timeout: 10000 });
    check(true, 'abre el suyo a las 17:30 y lo quita');
    // 2. A las 18:05, en marcha: le choca la mano a Rubén
    await p.clock.setSystemTime(new Date('2027-01-05T18:05:00+01:00'));
    await p.reload();
    await p.locator('nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
    await irASeccion(p, 'Equipo');
    await p.locator('.equipo').waitFor({ timeout: 30000 });
    pl = await plegable('a-la-vez');
    const marcha = pl.locator('li.c51-marcha');
    await marcha.waitFor({ timeout: 15000 });
    check(/En marcha/.test(await marcha.textContent()) && /Rubén M\. · /.test(await marcha.textContent()) && /Lucía F\. · /.test(await marcha.textContent()), 'a las 18:05, en marcha: cuántas series lleva Rubén y Lucía');
    await axe(p, errores, 'en marcha');
    await marcha.getByRole('button', { name: 'Chocar la mano a Rubén M.' }).click();
    await p.getByText('Mano chocada con Rubén M. 👋').first().waitFor({ timeout: 10000 });
    check(true, 'y le choca la mano a Rubén');
    await foto(p, 'b2i-en-marcha', pl);
    // y en su sesión, la tira
    await p.locator('.tab', { hasText: 'Hoy' }).first().click().catch(() => {});
    await p.waitForTimeout(1500); await cerrar();
    const empezar = p.getByRole('button', { name: /Empezar sesión|Continuar sesión|Entrenar hoy igualmente/ }).first();
    if (await empezar.waitFor({ timeout: 15000 }).then(() => true).catch(() => false)) {
      await empezar.click();
      const portada = p.locator('.portada-vista');
      if (await portada.waitFor({ timeout: 8000 }).then(() => true).catch(() => false)) await portada.getByRole('button', { name: /^\s*Empezar\s*$/ }).last().click();
      await cerrar();
      const tira = p.locator('section.c51s');
      await tira.waitFor({ timeout: 20000 });
      check(/A la vez con Rubén M\. \(.+\) y Lucía F\. \(.+\)/.test(await tira.textContent()), 'en su sesión, la tira: a la vez con Rubén y Lucía (y cuántas series llevan)');
      await axe(p, errores, 'la tira de la sesión');
      await ancho(p, errores, 'la tira de la sesión');
      await tira.getByRole('button', { name: 'Chocar la mano a Lucía F.' }).click();
      await p.getByText('Mano chocada con Lucía F. 👋').first().waitFor({ timeout: 10000 });
      check(true, 'y desde la tira le choca la mano a Lucía');
      await foto(p, 'b2i-tira', tira);
    } else {
      if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/b2i-hoy.png`, fullPage: true }).catch(() => {});
      const botones = await p.locator('main button').allTextContents().catch(() => []);
      check(false, `Carlos no tiene sesión para empezar hoy (botones: ${botones.map((b) => b.trim()).filter(Boolean).slice(0, 15).join(' | ')})`);
    }
    // 3. Pelayo, en su Panel
    await p.waitForTimeout(1500);
    await entrar(/Pelayo/);
    await p.getByRole('tab', { name: 'Panel' }).click();
    const panel = p.locator('section.c51-coach');
    await panel.waitFor({ timeout: 20000 });
    check(/Rubén M\. entrena a las 18:00/.test(await panel.textContent()) && (await panel.getByRole('button', { name: 'Quitar' }).count()) === 1, 'Pelayo lo ve en su Panel (y lo puede quitar)');
    await axe(p, errores, 'el Panel');
    await ancho(p, errores, 'el Panel');
  } catch (e) {
    check(false, `comunidad 151: ${e.message.split('\n')[0]}`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/b2i-fallo.png`, fullPage: true }).catch(() => {});
  } finally { await ctx.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4183);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nLa comunidad, tanda B2 (151)');
  try { await probarComunidad151({ navegador, check, base: 'http://localhost:4183' }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
