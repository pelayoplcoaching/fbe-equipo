// (belleza 551-600, tanda K; v0.300) Tu día, de punta a punta, en un móvil de 390 px (la demo de FBE Equipo):
//   · «Mañana»: de noche, Rubén (que entrena mañana) ve una fila con su sesión de mañana; de día, no;
//   · el hilo de «Tu día»: el tramo de las filas hechas, en verde.
//   Suelta:  npm run build && FBE_PARTES=135 node test/e2e.test.mjs
export async function probarDia({ navegador, check, base = 'http://localhost:4174' }) {
  const abrir = async (quien, hora) => {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    const d = new Date(); d.setHours(hora, 20, 0, 0);
    await ctx.clock.install({ time: d });
    const p = await ctx.newPage();
    const errores = [];
    p.on('pageerror', (e) => errores.push(String(e).slice(0, 200)));
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: quien }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.clock.runFor(2500);
    for (let i = 0; i < 5; i++) { const dlg = p.locator('[role=dialog]').last(); if (!(await dlg.isVisible().catch(() => false))) break; const b = dlg.getByRole('button', { name: /^(Entendido|Cerrar|Ahora no)$/ }).first(); if (await b.isVisible().catch(() => false)) await b.click(); else await p.keyboard.press('Escape'); await p.clock.runFor(300); }
    return { ctx, p, errores };
  };
  // mañana, ¿sigue siendo esta semana? (el domingo no: la sesión de Rubén se queda sin día y no hay fila)
  const esDomingo = new Date().getDay() === 0;

  console.log('  Mañana');
  {
    const { ctx, p, errores } = await abrir(/Rubén/, 22);
    const fila = p.locator('.kd-manana');
    if (esDomingo) check(await fila.count() === 0, '(570) en domingo, la sesión de mañana ya es de otra semana: sin fila');
    else {
      const t = (await fila.textContent().catch(() => '')) || '';
      check(await fila.count() === 1 && /^Mañana\S/.test(t.trim()) && await fila.locator('svg.kd-manana-arte').count() === 1, `(570) a las 22:20, quien entrena mañana ve la fila «Mañana» con su sesión y su dibujo («${t.trim()}»)`);
      const caja = await fila.boundingBox();
      const td = await p.locator('.tu-dia').first().boundingBox().catch(() => null);
      check(!!caja && caja.width <= 390 && caja.height >= 56 && caja.height <= 96 && (!td || caja.y >= td.y + td.height - 2), `(570) es una fila fina, debajo de «Tu día» (${caja ? Math.round(caja.height) : '?'} px de alto)`);
      await fila.click();
      check(await p.locator('.portada-sesion, .portada-vista, .sesion-vista').first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false), '(570) tocarla enseña la sesión');
    }
    check(errores.length === 0, `(570) sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    await ctx.close();
  }
  {
    const { ctx, p } = await abrir(/Rubén/, 12);
    check(await p.locator('.kd-manana').count() === 0 && await p.locator('.hero-dia').count() === 1, '(570) a mediodía, la fila no sale');
    await ctx.close();
  }

  console.log('  El hilo de «Tu día»');
  {
    const { ctx, p, errores } = await abrir(/Ana López/, 12);
    const hilo = await p.evaluate(() => {
      const de = (sel) => { const f = document.querySelector(sel); return f ? getComputedStyle(f).backgroundImage : null; };
      return { hecha: de('.tu-dia .fila-dia.hecho'), pendiente: de('.tu-dia .fila-dia:not(.hecho)'), n: document.querySelectorAll('.tu-dia .fila-dia.hecho').length };
    });
    check(hilo.n > 0 && !!hilo.hecha && !!hilo.pendiente && hilo.hecha !== hilo.pendiente && /gradient/.test(hilo.hecha), `(552) el tramo del hilo de las filas hechas lleva otro color que el de las pendientes (${hilo.n} hechas)`);
    check(errores.length === 0, `(552) sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    await ctx.close();
  }
}
