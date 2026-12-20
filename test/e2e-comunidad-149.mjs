// (149, 20/12/2026) La comunidad, tanda B2 (séptima parte), de punta a punta en la demo (a 390 px, con accesibilidad):
//   · Carlos se compromete («Mi primera dominada», en un mes) y dice de qué sabe (entrenar en casa y empezar a correr).
//   · Rubén le anima con su compromiso y ve en «Quién sabe de qué» que Carlos sabe de entrenar en casa.
//   · Carlos lo cumple.
//   Dentro de e2e.test.mjs:  const { probarComunidad149 } = await import('./e2e-comunidad-149.mjs'); await probarComunidad149({ navegador, check });
//   Suelta:  node test/e2e-comunidad-149.mjs  (con dist/ hecho)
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

export async function probarComunidad149({ navegador, check, base = 'http://localhost:4174' }) {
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
  };
  const plegable = async (id) => {
    const d = p.locator(`details[data-plegable-eq="${id}"]`);
    await d.waitFor({ timeout: 20000 });
    if (!(await d.evaluate((x) => x.open))) await d.locator('summary').click();
    return d;
  };
  try {
    // 1. Carlos: un compromiso y de qué sabe
    await entrar(/Carlos/);
    let pc = await plegable('compromisos');
    await pc.getByRole('button', { name: /Me comprometo a/ }).click();
    const h = p.locator('[role=dialog]').last();
    await h.locator('#c49-texto').fill('Perder 3 kilos');
    await h.getByRole('button', { name: 'Comprometerme' }).click();
    await p.getByText('Nada de peso corporal ni de calorías').first().waitFor({ timeout: 10000 });
    check(true, 'un compromiso de peso corporal no vale (lo dice)');
    await h.locator('#c49-texto').fill('Mi primera dominada');
    await axe(p, errores, 'la hoja del compromiso');
    await h.getByRole('button', { name: 'Comprometerme' }).click();
    await p.getByText('Compromiso puesto: el equipo ya lo ve').first().waitFor({ timeout: 10000 });
    await pc.locator('.c49-item', { hasText: 'Mi primera dominada' }).waitFor({ timeout: 10000 });
    check(/Tu compromiso/.test(await pc.locator('.c49-item').first().textContent()), 'Carlos se compromete: «Mi primera dominada»');
    await foto(p, 'b2g-compromiso', pc);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.getByRole('button', { name: 'Ajustes de la comunidad' }).click();
    const aj = p.getByRole('dialog', { name: 'Ajustes de la comunidad' });
    await aj.getByRole('button', { name: 'Entrenar en casa' }).click();
    await aj.locator('.c49-tema[aria-pressed="true"]', { hasText: 'Entrenar en casa' }).waitFor({ timeout: 10000 });
    await aj.getByRole('button', { name: 'Empezar a correr' }).click();
    await aj.locator('.c49-tema[aria-pressed="true"]', { hasText: 'Empezar a correr' }).waitFor({ timeout: 10000 });
    check((await aj.locator('.c49-tema[aria-pressed="true"]').count()) === 2, 'y dice de qué sabe: entrenar en casa y empezar a correr');
    await axe(p, errores, '«Sé de esto» en los ajustes');
    await foto(p, 'b2g-se-de', aj.locator('.c49-se-de'));
    await cerrar();
    await p.waitForTimeout(1500);
    // 2. Rubén: le anima y ve quién sabe de qué
    await entrar(/Rubén/);
    pc = await plegable('compromisos');
    const item = pc.locator('.c49-item', { hasText: 'Mi primera dominada' });
    await item.waitFor({ timeout: 15000 });
    check(/Carlos V\./.test(await item.textContent()), 'Rubén ve el compromiso de Carlos');
    await item.getByRole('button', { name: 'Animar a Carlos V.' }).click();
    await p.getByText('Ánimo mandado a Carlos V.').first().waitFor({ timeout: 10000 });
    await item.locator('.c49-animar[aria-pressed="true"]').waitFor({ timeout: 10000 });
    check(/1 ánimo/.test(await item.textContent()), 'le anima: «1 ánimo»');
    const qs = await plegable('sabe');
    await qs.locator('.c49-sabe-item', { hasText: 'Entrenar en casa' }).waitFor({ timeout: 15000 });
    check(/Carlos V\./.test(await qs.locator('.c49-sabe-item', { hasText: 'Entrenar en casa' }).textContent()), 'y en «Quién sabe de qué», que Carlos sabe de entrenar en casa');
    await axe(p, errores, 'compromisos y quién sabe de qué');
    await ancho(p, errores, 'compromisos y quién sabe de qué');
    await foto(p, 'b2g-quien-sabe', qs);
    await p.waitForTimeout(1500);
    // 3. Carlos lo cumple
    await entrar(/Carlos/);
    pc = await plegable('compromisos');
    await pc.getByRole('button', { name: '¡Cumplido!' }).click();
    await p.getByText(/El equipo lo celebra contigo/).first().waitFor({ timeout: 10000 });
    await pc.locator('.c49-item.c49-cumplido').waitFor({ timeout: 10000 });
    check(/Cumplido/.test(await pc.locator('.c49-item.c49-cumplido').textContent()), 'Carlos lo cumple');
    await ancho(p, errores, 'el compromiso cumplido');
  } catch (e) {
    check(false, `comunidad 149: ${e.message.split('\n')[0]}`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/b2g-fallo.png`, fullPage: true }).catch(() => {});
  } finally { await ctx.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4181);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nLa comunidad, tanda B2 (149)');
  try { await probarComunidad149({ navegador, check, base: 'http://localhost:4181' }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
