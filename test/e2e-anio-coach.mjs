// (19/12/2026) «Tu año como coach» en la demo, con el reloj puesto en diciembre (sale en diciembre y en enero): la tarjeta
// arriba del panel, la historia con sus recuentos, compartir sin nombres y la fila de Cuenta.
//   node test/e2e-anio-coach.mjs   (con dist/ ya construido)
export async function probarAnioCoach({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce' });
  await ctx.clock.install({ time: new Date('2026-12-19T10:00:00+01:00') });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  try {
    await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Pelayo/ }).first().click();
    await p.locator('.app.coach, nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1500);
    for (let i = 0; i < 6; i++) { if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(250); }
    const t = p.locator('.tarjeta-anio', { hasText: 'como coach' });
    await t.waitFor({ timeout: 30000 });
    const txt = (await t.textContent()).replace(/\s+/g, ' ');
    check(/Tu 2026 como coach/.test(txt) && /\d+ atletas?, \d+ sesiones/.test(txt), `en diciembre, arriba del panel: «Tu 2026 como coach» («${txt.slice(0, 70)}»)`);
    await t.locator('.tarjeta-semana-abrir').click();
    const h = p.getByRole('dialog', { name: 'Tu 2026 como coach' });
    await h.waitFor({ timeout: 10000 });
    const vistas = [];
    for (let k = 0; k < 9; k++) {
      vistas.push((await h.locator('.historia-pantalla').textContent()).replace(/\s+/g, ' '));
      if (await h.getByRole('button', { name: 'Compartir' }).count()) break;
      await h.getByRole('button', { name: 'Pantalla siguiente' }).click();
      await p.waitForTimeout(250);
    }
    const todo = vistas.join(' | ');
    check(/este ha sido tu año/.test(vistas[0]) && /atletas? entrenando contigo/.test(vistas[0]), 'la portada: a cuántos atletas ha acompañado');
    check(/Has programado\d+ ?sesiones/.test(todo) && /Tu equipo ha entrenado\d+ ?sesiones/.test(todo) && /Has revisado\d+ ?entre sesiones, check-ins, vídeos y tareas/.test(todo), 'lo programado, lo entrenado por el equipo (mes a mes) y lo revisado');
    check(/Récords de tu equipo\d+ ?récords/.test(todo) && /Has escrito\d+ ?mensajes? a tus atletas/.test(todo), 'los récords del equipo y los mensajes');
    check(!/Ana|Tomás|Lucía|Rubén/.test(todo), 'sin nombres de atletas');
    await h.getByRole('button', { name: 'Compartir' }).click();
    const hoja = p.getByRole('dialog', { name: /Compartir tu 2026 como coach/ });
    await hoja.waitFor({ timeout: 15000 });
    const nota = await hoja.getByText(/ningún nombre de atleta/).first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    check(nota, 'compartir: la imagen solo lleva los recuentos («ningún nombre de atleta»)');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    check((await p.locator('.tarjeta-anio', { hasText: 'como coach' }).count()) === 0, 'vista, la tarjeta ya no vuelve a salir en el panel');
    await p.evaluate(() => { location.hash = '#cuenta'; });
    const fila = p.locator('.fila-anio', { hasText: 'como coach' });
    await fila.waitFor({ timeout: 20000 });
    check(true, 'y en Cuenta sigue «Tu 2026 como coach», para volver a verlo');
    const desborda = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    check(!desborda, 'todo cabe a 390 px');
  } catch (e) { check(false, `tu año como coach: ${e.message.split('\n')[0]}`); } finally { await ctx.close(); }
  // Y el de los atletas: al tocar la tarjeta de Hoy, la historia se abre (antes se cerraba sola: al apuntarla como vista se
  // quedaba sin datos)
  const ctx2 = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce' });
  await ctx2.clock.install({ time: new Date('2026-12-19T10:00:00+01:00') });
  const p2 = await ctx2.newPage();
  p2.on('pageerror', (e) => errores.push(e.message));
  try {
    await p2.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
    await p2.goto(`${base}/?demo`);
    await p2.getByRole('button', { name: /Ana/ }).first().click();
    await p2.locator('nav.tabs').first().waitFor({ timeout: 30000 });
    await p2.waitForTimeout(1500);
    for (let i = 0; i < 6; i++) { if (!(await p2.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p2.keyboard.press('Escape'); await p2.waitForTimeout(250); }
    const t2 = p2.locator('.tarjeta-anio');
    await t2.waitFor({ timeout: 30000 });
    await t2.locator('.tarjeta-semana-abrir').click();
    await p2.waitForTimeout(1200);
    check((await p2.getByRole('dialog', { name: 'Tu 2026 en FBE' }).count()) === 1, 'y la de los atletas: al tocar «Tu 2026 en FBE» en Hoy, la historia se abre y se queda abierta');
  } catch (e) { check(false, `tu año (atleta): ${e.message.split('\n')[0]}`); } finally { await ctx2.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4174);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nTu año como coach');
  try { await probarAnioCoach({ navegador, check }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
