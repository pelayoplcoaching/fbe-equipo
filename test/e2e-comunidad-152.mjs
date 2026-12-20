// (152, 20/12/2026) La comunidad, tanda B2 (décima parte): una semana de invitado y los ayudantes, de punta a punta en la demo
// (a 390 px, con accesibilidad):
//   · Carlos pide invitar a Marta; Pelayo lo aprueba en su Panel y nombra ayudante a Rubén.
//   · Carlos tiene el enlace; quien lo abre, sin cuenta, ve el muro sin nombres ni fotos.
//   · Rubén, ayudante, oculta una publicación de Carlos y la vuelve a mostrar.
//   Dentro de e2e.test.mjs:  const { probarComunidad152 } = await import('./e2e-comunidad-152.mjs'); await probarComunidad152({ navegador, check });
//   Suelta:  node test/e2e-comunidad-152.mjs  (con dist/ hecho)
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

export async function probarComunidad152({ navegador, check, base = 'http://localhost:4174' }) {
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
    // 1. Carlos pide invitar a Marta
    await entrar(/Carlos/);
    let pl = await plegable('invitado');
    await pl.getByRole('button', { name: 'Invitar a alguien' }).click();
    const hoja = p.locator('[role=dialog]').last();
    await hoja.getByLabel('Su nombre (para tu coach)').fill('Marta');
    await axe(p, errores, 'pedir una invitación');
    await hoja.getByRole('button', { name: 'Pedírselo a mi coach' }).click();
    await p.getByText('Pedido: cuando tu coach lo apruebe, te llega un aviso').first().waitFor({ timeout: 10000 });
    await pl.getByText('Esperando a tu coach').waitFor({ timeout: 10000 });
    check(true, 'Carlos pide invitar a Marta una semana (queda esperando a su coach)');
    await foto(p, 'b2j-invitar', pl);
    await p.waitForTimeout(1500);
    // 2. Pelayo la aprueba y nombra ayudante a Rubén
    await entrar(/Pelayo/);
    await p.getByRole('tab', { name: 'Panel' }).click();
    const inv = p.locator('section.c52-coach', { hasText: 'Invitados de una semana' });
    await inv.waitFor({ timeout: 20000 });
    check(/Carlos V\. quiere invitar a Marta/.test(await inv.textContent()), 'Pelayo la ve en su Panel');
    await axe(p, errores, 'el Panel con invitados y ayudantes');
    await inv.getByRole('button', { name: 'Aprobar' }).click();
    await p.getByText('Aprobada: a Carlos V. le llega el enlace').first().waitFor({ timeout: 10000 });
    await inv.getByText(/Marta, invitado por Carlos V\./).waitFor({ timeout: 10000 });
    check(true, 'y la aprueba');
    const ay = p.locator('section.c52-coach', { hasText: 'Ayudantes' });
    await ay.locator('#c52-quien').selectOption({ label: 'Rubén M.' });
    await ay.getByRole('button', { name: 'Nombrar' }).click();
    await p.getByText('Rubén M. ya es ayudante: le llega un aviso').first().waitFor({ timeout: 10000 });
    check(true, 'nombra ayudante a Rubén');
    await ancho(p, errores, 'el Panel');
    await foto(p, 'b2j-panel', ay);
    await p.waitForTimeout(1500);
    // 3. Carlos tiene el enlace
    await entrar(/Carlos/);
    pl = await plegable('invitado');
    await pl.getByText('Invitación para Marta').waitFor({ timeout: 15000 });
    const enlace = (await pl.locator('.c52-enlace').textContent()).trim();
    const token = enlace.split('invitado=')[1];
    check(/^[0-9a-f]{64}$/.test(token || '') && (await pl.getByRole('button', { name: 'Mandar el enlace' }).count()) === 1, 'Carlos tiene el enlace para mandárselo');
    await axe(p, errores, 'la invitación aprobada');
    await p.waitForTimeout(1500);
    // 4. Rubén, ayudante, oculta una publicación de Carlos y la vuelve a mostrar
    await entrar(/Rubén/);
    const pa = await plegable('ayudante');
    check(/Eres ayudante del equipo/.test(await pa.textContent()), 'Rubén ve que es ayudante');
    const deCarlos = p.getByRole('article', { name: 'Publicación de Carlos V.' }).first();
    await deCarlos.waitFor({ timeout: 20000 });
    await deCarlos.getByRole('button', { name: 'Opciones de la publicación' }).click();
    await p.locator('[role=dialog]').last().getByRole('button', { name: 'Ocultarla (ayudante)' }).click();
    await p.getByText('Oculta: tu coach lo ve y puede volver a mostrarla').first().waitFor({ timeout: 10000 });
    check(true, 'oculta una publicación de Carlos');
    await p.waitForTimeout(800);   // (la demo guarda a los 150 ms: que dé tiempo antes de recargar)
    await p.reload();
    await p.locator('nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
    await irASeccion(p, 'Equipo');
    const pa2 = await plegable('ayudante');
    await pa2.getByText(/Publicación de Carlos V\./).waitFor({ timeout: 15000 });
    await axe(p, errores, 'el panel del ayudante');
    await pa2.getByRole('button', { name: 'Volver a mostrar' }).first().click();
    await p.getByText('Vuelve a verse').first().waitFor({ timeout: 10000 });
    check(true, 'y la vuelve a mostrar desde su panel');
    // 5. El invitado, sin cuenta
    await p.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); });
    await p.goto(`${base}/?demo&invitado=${token}`);
    const vista = p.locator('main.c52v');
    await vista.getByText('Así es el equipo por dentro').waitFor({ timeout: 30000 });
    await p.locator('.c52v-post').first().waitFor({ timeout: 15000 });
    const texto = await vista.textContent();
    check(/Alguien del equipo/.test(texto) && /Pelayo \(coach\)/.test(texto) && !/Carlos V\.|Rubén M\.|Lucía F\./.test(texto), 'el invitado ve el muro sin nombres (solo el del coach)');
    check((await vista.getByRole('link', { name: 'Pedir plaza' }).count()) === 1, 'y puede pedir plaza');
    check(await vista.locator('img.c52v-lobo').evaluate((i) => i.complete && i.naturalWidth > 0), 'con el lobo arriba');
    await axe(p, errores, 'la página del invitado');
    await ancho(p, errores, 'la página del invitado');
    await foto(p, 'b2j-invitado', vista);
    await p.goto(`${base}/?demo&invitado=${'0'.repeat(64)}`);
    await p.getByText('Este enlace no vale').waitFor({ timeout: 30000 });
    check(true, 'con un enlace que no es, «Este enlace no vale»');
  } catch (e) {
    check(false, `comunidad 152: ${e.message.split('\n')[0]}`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/b2j-fallo.png`, fullPage: true }).catch(() => {});
  } finally { await ctx.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4184);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nLa comunidad, tanda B2 (152)');
  try { await probarComunidad152({ navegador, check, base: 'http://localhost:4184' }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
