// (147, 20/12/2026) La comunidad, tanda B2 (quinta parte), de punta a punta en la demo (a 390 px, con accesibilidad):
//   · Pelayo crea una salida de carrera para hoy a las 10:15 (8 km, a 5:30 y 6:00) y ve el código de la quedada.
//   · Carlos se apunta, elige el grupo de 6:00, pone un código que no es y luego el bueno: consta que estuvo («Fuimos 1»).
//   Dentro de e2e.test.mjs:  const { probarComunidad147 } = await import('./e2e-comunidad-147.mjs'); await probarComunidad147({ navegador, check });
//   Suelta:  node test/e2e-comunidad-147.mjs  (con dist/ hecho)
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


export async function probarComunidad147({ navegador, check, base = 'http://localhost:4174' }) {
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
  const tarjeta = () => p.locator('article.evento-equipo', { hasText: 'Rodaje en grupo' }).first();
  const abrirTarjeta = async () => {
    if (await tarjeta().isVisible().catch(() => false)) return;
    const enLista = p.getByRole('button', { name: /Rodaje en grupo/ }).first();
    if (await enLista.isVisible().catch(() => false)) await enLista.click();
    await tarjeta().waitFor({ timeout: 20000 });
  };
  try {
    // 1. Pelayo: una salida de carrera para hoy a las 10:15
    await entrar(/Pelayo/);
    await p.getByRole('button', { name: /Nuevo evento/ }).first().click();
    const he = p.locator('[role=dialog]').last();
    await he.locator('#ev-titulo').fill('Rodaje en grupo');
    await he.locator('#ev-fecha').fill('2026-12-21');
    await he.locator('#ev-hora').fill('10:15');
    await he.locator('#ev-lugar').fill('El Retiro, puerta de Alcalá');
    await he.getByText('Es una salida de carrera').click();
    await he.locator('#ev-km').fill('8');
    await he.locator('#ev-ritmos').fill('6:00, 5:30');
    await axe(p, errores, 'una salida de carrera');
    await he.getByRole('button', { name: 'Crear el evento' }).click();
    await p.getByText(/Evento creado/).first().waitFor({ timeout: 10000 });
    await abrirTarjeta();
    await tarjeta().locator('.c47-carrera').waitFor({ timeout: 15000 });
    check(/Salida de carrera: 8 km, a 5:30\/km, 6:00\/km/.test(await tarjeta().textContent()), 'Pelayo crea la salida de carrera: 8 km y dos grupos de ritmo');
    await tarjeta().getByRole('button', { name: /Ver el código de la quedada/ }).click();
    const num = tarjeta().locator('.c47-num');
    await num.waitFor({ timeout: 10000 });
    const codigo = (await num.textContent()).trim();
    check(/^[0-9]{4}$/.test(codigo), `ve el código de la quedada (${codigo})`);
    await axe(p, errores, 'el código de la quedada');
    await ancho(p, errores, 'el evento del coach');
    await foto(p, 'b2c-codigo', tarjeta());
    await p.waitForTimeout(1500);
    // 2. Carlos: se apunta, elige su grupo y pone el código
    await entrar(/Carlos/);
    await abrirTarjeta();
    await tarjeta().getByRole('button', { name: 'Me apunto' }).click();
    const sel = tarjeta().locator('.c47-mi-ritmo select');
    await sel.waitFor({ timeout: 10000 });
    await sel.selectOption('6:00');
    await tarjeta().locator('.c47-grupo.c47-mio').waitFor({ timeout: 10000 });
    check(/Carlos V\./.test(await tarjeta().locator('.c47-grupo.c47-mio').textContent()), 'Carlos se apunta y va en el grupo de 6:00');
    const otro = codigo === '0000' ? '0001' : '0000';
    await tarjeta().locator('.c47-input').fill(otro);
    await tarjeta().getByRole('button', { name: 'Estuve' }).click();
    await p.getByText('Ese no es el código').first().waitFor({ timeout: 10000 });
    check(true, 'con un código que no es, se lo dice');
    await tarjeta().locator('.c47-input').fill(codigo);
    await axe(p, errores, 'poner el código');
    await tarjeta().getByRole('button', { name: 'Estuve' }).click();
    await p.getByText('¡Hecho! Consta que estuviste').first().waitFor({ timeout: 10000 });
    await p.clock.fastForward('00:20:00');
    await p.waitForTimeout(500);
    await irASeccion(p, 'Equipo');
    await abrirTarjeta();
    await tarjeta().locator('.c47-fueron').waitFor({ timeout: 15000 });
    check(/Fuimos 1/.test(await tarjeta().locator('.c47-fueron').textContent()) && (await tarjeta().locator('.c47-estuve').count()) === 0, 'consta que estuvo: «Fuimos 1» (y ya no pide el código)');
    await ancho(p, errores, 'el evento del atleta');
    await foto(p, 'b2c-fuimos', tarjeta());
  } catch (e) {
    check(false, `comunidad 147: ${e.message.split('\n')[0]}`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/b2c-fallo.png`, fullPage: true }).catch(() => {});
  } finally { await ctx.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4179);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nLa comunidad, tanda B2 (147)');
  try { await probarComunidad147({ navegador, check, base: 'http://localhost:4179' }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
