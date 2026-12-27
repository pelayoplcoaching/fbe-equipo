// (27/12/2026) FBE Esencial desde los 60, en el navegador y con la demo («?previa=1», aunque está encendido desde el 27/12/2026): Rosa (62 años, semana 12),
// en su sesión pendiente: las dos series rápidas antes de la pierna y los dos minutos de equilibrio al final. Apagado, nada; y a
// Andrés, que no tiene 60, tampoco.
//   Dentro de e2e.test.mjs:  const { probarMayoresEsencial } = await import('./e2e-mayores-esencial.mjs'); await probarMayoresEsencial({ navegador, check });
import { mkdirSync } from 'node:fs';

export async function probarMayoresEsencial({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  const abrir = async (ruta, ancho = 360) => {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    await p.goto(`${base}/${ruta}`);
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 5000 }).catch(() => {});
    await p.waitForTimeout(600);
    for (let i = 0; i < 4 && (await p.locator('[aria-modal="true"]').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(350); }
    return { ctx, p };
  };
  const foto = async (p, n) => { if (!capturas) return; mkdirSync(capturas, { recursive: true }); await p.waitForTimeout(400); await p.screenshot({ path: `${capturas}/${n}.png` }); };
  const abrirSesion = async (p) => {
    await p.waitForTimeout(1500);
    for (let i = 0; i < 4 && (await p.locator('[aria-modal="true"]').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(350); }
    await p.getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).first().click({ timeout: 15000 });
    await p.getByRole('button', { name: 'Empezar', exact: true }).click({ timeout: 10000 }).catch(() => {});
    await p.locator('.btn-terminar').waitFor({ timeout: 20000 });
    await p.waitForTimeout(1500);
  };
  {
    const { ctx, p } = await abrir('?demo=esencial&como=rosa');
    await abrirSesion(p);
    check((await p.locator('[data-potencia]').waitFor({ timeout: 15000 }).then(() => true).catch(() => false)), 'encendido para todos: en su sesión, las series rápidas');
    await ctx.close();
  }
  {
    const { ctx, p } = await abrir('?demo=esencial&previa=1&como=rosa');
    await abrirSesion(p);
    const pot = p.locator('[data-potencia]');
    await pot.waitFor({ timeout: 15000 });
    const t = await pot.textContent();
    check(/2 × 6 con unos \d+(,5)? kg/.test(t) && /Sube todo lo rápido/.test(t), `antes de la pierna, dos series rápidas con su peso (${(/2 × 6 con unos [\d,]+ kg/.exec(t) || [''])[0]})`);
    check(await pot.evaluate((el) => !!el.nextElementSibling), 'justo delante del ejercicio');
    await pot.scrollIntoViewIfNeeded(); await foto(p, 'mayores-1');
    check(!(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), 'no se sale de la pantalla');
    await pot.getByRole('button', { name: 'Hechas' }).click();
    check((await p.getByText('Series rápidas, hechas').count()) === 1 && !(await pot.count()), 'hechas: una línea, y a lo suyo');
    // con una serie apuntada ya sale el equilibrio al final
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /serie 1/i.test(x.getAttribute('aria-label') || '') && /hecha|marcar|guardar|apuntar/i.test(x.getAttribute('aria-label') || '')); b?.click(); });
    const eq = p.locator('[data-equilibrio]');
    const sale = await eq.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
    check(sale, 'con la sesión en marcha, el equilibrio al final');
    if (sale) {
      check((await eq.getAttribute('data-equilibrio')) === 'juntos' && /Junto a una pared/.test(await eq.textContent()), 'empieza por los pies juntos (no aguantó 10 segundos a una pierna), y junto a una pared');
      await eq.scrollIntoViewIfNeeded(); await foto(p, 'mayores-2');
      await eq.getByRole('button', { name: 'Empezar' }).click();
      check(/Prepárate/.test(await eq.locator('.may-reloj').textContent()), 'tres segundos para ponerse');
      await p.waitForTimeout(4200);
      check(/Turno 1 de 4/.test(await eq.locator('.may-reloj').textContent()), 'y los 30 segundos del primer turno');
      await foto(p, 'mayores-3');
      await eq.getByRole('button', { name: 'Parar' }).click();
      await eq.getByRole('button', { name: 'Hoy no' }).click();
      check(!(await eq.count()), '«Hoy no»: se quita');
    }
    await ctx.close();
  }
  check(errores.length === 0, `sin errores de la página${errores.length ? `: ${errores.join(' | ')}` : ''}`);
}
