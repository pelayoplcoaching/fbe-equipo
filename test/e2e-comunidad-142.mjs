// (142, 19/12/2026) El amigo invisible de ánimos, de punta a punta en la demo (a 390 px, con accesibilidad):
//   · Pelayo lo organiza para el lunes; Rubén, Carlos y Lucía se apuntan.
//   · El lunes (el reloj de la prueba avanza), a Lucía le ha tocado alguien: le manda un ánimo; a esa persona le llega sin nombre.
//     El coach solo ve recuentos.
//   · El lunes siguiente, se descubre: quien recibió el ánimo ve que su amigo invisible era Lucía.
//   Dentro de e2e.test.mjs:  const { probarComunidad142 } = await import('./e2e-comunidad-142.mjs'); await probarComunidad142({ navegador, check });
//   Suelta:  node test/e2e-comunidad-142.mjs  (con dist/ hecho)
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

export async function probarComunidad142({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', colorScheme: process.env.OSCURO ? 'dark' : 'light', bypassCSP: true });
  await ctx.clock.install({ time: new Date('2026-12-19T10:00:00+01:00') });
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
  const tarjeta = () => p.locator('section.c42-amigo').first();
  try {
    // 0. (20/12/2026) Oculto hasta el año que viene: sin la marca de prueba, no sale
    await entrar(/Pelayo/);
    await p.waitForTimeout(800);
    check((await p.locator('section.c42-amigo').count()) === 0, 'oculto hasta el año que viene: el coach no ve la tarjeta');
    await p.evaluate(() => { localStorage.setItem('fbe-prueba-amigo-invisible', '1'); });
    // 1. Pelayo lo organiza (el lunes que viene, de entrada)
    await entrar(/Pelayo/);
    await tarjeta().waitFor({ timeout: 20000 });
    check((await p.locator('#c42-dia').inputValue()) === '2026-12-21', 'el coach: «Amigo invisible de ánimos», para el lunes que viene de entrada');
    await axe(p, errores, 'organizar el amigo invisible');
    await foto(p, 'b2-amigo-organizar', tarjeta());
    await tarjeta().getByRole('button', { name: 'Organizarlo' }).click();
    await tarjeta().getByText(/Se apuntan hasta el/).waitFor({ timeout: 10000 });
    check(/van 0 personas/.test(await tarjeta().textContent()), 'organizado: se apuntan hasta el día antes');
    await p.waitForTimeout(1500);   // (la demo guarda con un poco de retraso: antes de cambiar de persona)
    // 2. Se apuntan tres
    for (const quien of [/Rubén/, /Carlos/, /Lucía/]) {
      await entrar(quien);
      await tarjeta().waitFor({ timeout: 20000 });
      await tarjeta().getByRole('button', { name: 'Me apunto' }).click();
      await tarjeta().getByText('Te has apuntado').waitFor({ timeout: 10000 });
      await p.waitForTimeout(1200);
    }
    check(/3 personas apuntadas/.test(await tarjeta().textContent()), 'se apuntan Rubén, Carlos y Lucía');
    await axe(p, errores, 'apuntarse');
    await foto(p, 'b2-amigo-apuntarse', tarjeta());
    // 3. El lunes: el sorteo, y Lucía anima a quien le ha tocado
    await p.clock.setSystemTime(new Date('2026-12-21T10:00:00+01:00'));
    await entrar(/Lucía/);
    await tarjeta().getByText(/Te ha tocado animar a/).waitFor({ timeout: 20000 });
    const aQuien = (await tarjeta().locator('.c42-toca b').textContent()).trim();
    check(['Rubén M.', 'Carlos V.'].includes(aQuien), `el lunes se sortea: a Lucía le toca ${aQuien}`);
    await tarjeta().getByRole('button', { name: 'Se nota tu constancia.' }).click();
    await tarjeta().getByText('Le has mandado 1 ánimo.').waitFor({ timeout: 10000 });
    check(true, 'le manda un ánimo de la lista');
    await axe(p, errores, 'el amigo invisible en marcha');
    await foto(p, 'b2-amigo-en-marcha', tarjeta());
    await p.waitForTimeout(1200);
    await entrar(aQuien === 'Rubén M.' ? /Rubén/ : /Carlos/);
    const rec = tarjeta().locator('.c42-rec');
    await rec.waitFor({ timeout: 20000 });
    const tr = await tarjeta().textContent();
    check(/Se nota tu constancia\./.test(await rec.textContent()) && !/Lucía/.test(tr), `a ${aQuien} le llega el ánimo, sin el nombre de quien lo manda`);
    await entrar(/Pelayo/);
    await tarjeta().getByText(/En marcha hasta el/).waitFor({ timeout: 20000 });
    const tc = await tarjeta().textContent();
    check(/3 personas y 1 ánimo/.test(tc) && !/Rubén|Carlos|Lucía/.test(tc), 'el coach solo ve cuántos son y cuántos ánimos hay');
    // 4. El lunes siguiente: se descubre
    await p.clock.setSystemTime(new Date('2026-12-28T10:00:00+01:00'));
    await entrar(aQuien === 'Rubén M.' ? /Rubén/ : /Carlos/);
    await tarjeta().locator('.c42-era').waitFor({ timeout: 20000 });
    check(/Tu amigo invisible era Lucía F\./.test(await tarjeta().locator('.c42-era').textContent()), 'al terminar, se descubre: su amigo invisible era Lucía');
    await axe(p, errores, 'el amigo invisible, descubierto');
    await foto(p, 'b2-amigo-descubierto', tarjeta());
  } catch (e) {
    check(false, `amigo invisible: ${e.message.split('\n')[0]}`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/b2-amigo-fallo.png`, fullPage: true }).catch(() => {});
  } finally { await ctx.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4176);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nEl amigo invisible de ánimos (142)');
  try { await probarComunidad142({ navegador, check, base: 'http://localhost:4176' }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
