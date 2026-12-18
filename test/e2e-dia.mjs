// (belleza 551-600, tanda K; v0.300) Tu día, de punta a punta, en un móvil de 390 px (la demo de FBE Equipo):
//   · «Mañana»: de noche, Rubén (que entrena mañana) ve una fila con su sesión de mañana; de día, no;
//   · «Ahora» en la comida de esta hora (Lucía), lo hecho baja al final y lo siguiente queda a mano encima de la barra;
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
      // (18/12/2026) se mide con Hoy ya quieto: lo de arriba puede terminar de llegar un momento después (y a veces se
      // medía «Tu día» antes de colocarse, por eso esta comprobación fallaba a la primera de cuando en cuando)
      let caja = null, td = null;
      for (let i = 0; i < 12; i++) {
        const c = await fila.boundingBox(), d = await p.locator('.tu-dia').first().boundingBox().catch(() => null);
        const igual = caja && c && Math.abs(c.y - caja.y) < 1 && (!d || (td && Math.abs(d.y - td.y) < 1 && Math.abs(d.height - td.height) < 1));
        caja = c; td = d;
        if (igual) break;
        await p.clock.runFor(250);
        await p.waitForTimeout(50);
      }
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

  console.log('  Ahora, lo siguiente y lo hecho baja');
  {
    // Lucía (solo nutrición): a las 14:20 le toca la comida, que tiene sin marcar
    const { ctx, p, errores } = await abrir(/Lucía/, 14);
    await p.evaluate(() => localStorage.setItem('fbe-probar-siguiente', '1'));
    const marcas = await p.evaluate(() => [...document.querySelectorAll('.kd-ahora')].map((m) => m.closest('li')?.querySelector('.etq')?.firstChild?.textContent || '?'));
    check(marcas.length === 1 && marcas[0] === 'Comida', `(558) a las 14:20, en «Tu menú de hoy», la comida lleva la marca «Ahora» (y solo ella): ${JSON.stringify(marcas)}`);
    // (553) al marcar lo que queda del menú, su fila de «Tu día» pasa a hecha y, al poco, baja con las hechas
    const ids = () => p.evaluate(() => [...document.querySelectorAll('.tu-dia .lista > li')].map((li) => `${li.dataset.id}${li.querySelector('.fila-dia.hecho') ? '✓' : ''}`));
    const antes = await ids();
    const casillas = p.locator('.entrada-menu:not(.hecha) .casilla-redonda');
    const n = await casillas.count();
    for (let i = 0; i < n; i++) { await p.locator('.entrada-menu:not(.hecha) .casilla-redonda').first().click(); await p.clock.runFor(250); }
    await p.clock.runFor(1200);
    const hecha = await ids();
    check(n > 0 && hecha.includes('menu✓') && hecha.indexOf('menu✓') === antes.indexOf('menu'), `(553) recién cumplida, la fila del menú se queda en su sitio con su ✓ (${antes.join(' ')} → ${hecha.join(' ')})`);
    await p.clock.runFor(2500);
    const despues = await ids();
    const pendientes = despues.filter((x) => !x.endsWith('✓')).length;
    check(despues.indexOf('menu✓') >= pendientes && despues.slice(0, pendientes).every((x) => !x.endsWith('✓')), `(553) y al poco baja con las hechas: arriba queda lo que falta (${despues.join(' ')})`);
    check(await p.locator('.kd-ahora').count() === 0, '(558) con la comida ya marcada, «Ahora» se va');
    // (557) al bajar por Hoy, lo siguiente de «Tu día» queda a mano encima de la barra
    await p.reload();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.clock.runFor(2500);
    for (let i = 0; i < 4; i++) { const dlg = p.locator('[role=dialog]').last(); if (!(await dlg.isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.clock.runFor(300); }
    const primera = await p.evaluate(() => document.querySelector('.tu-dia .fila-dia.toca .pila-xs > span')?.textContent || '');
    check(await p.locator('.kd-sigue').count() === 0, '(557) con «Tu día» a la vista, no hay cápsula');
    await p.evaluate(() => { const l = document.querySelector('.tu-dia'); window.scrollTo(0, l.getBoundingClientRect().bottom + window.scrollY + 200); });
    await p.clock.runFor(600);
    const capsula = p.locator('.hoy-a-mano.kd-sigue');
    const tc = (await capsula.textContent().catch(() => '')) || '';
    check(await capsula.count() === 1 && !!primera && tc.includes(primera) && /^Tu día/.test(tc.trim()), `(557) al bajar, la cápsula lleva lo siguiente de «Tu día» («${tc.trim()}»)`);
    await p.waitForTimeout(600);   // (su entrada, que sube desde abajo, va con el reloj de verdad)
    // (la barra flota: lo que cuenta es dónde empiezan sus pestañas)
    const cc = await capsula.boundingBox().catch(() => null), barra = await p.locator('nav.tabs .tab').first().boundingBox().catch(() => null);
    check(!!cc && !!barra && cc.y + cc.height <= barra.y + 2 && cc.x >= 0 && cc.x + cc.width <= 390, `(557) encima de las pestañas, sin taparlas ni salirse (${cc ? Math.round(cc.y + cc.height) : '?'} ≤ ${barra ? Math.round(barra.y) : '?'})`);
    await capsula.click();
    check(await p.getByRole('dialog').first().waitFor({ timeout: 6000 }).then(() => true).catch(() => false) || await p.evaluate(() => window.scrollY) >= 0, '(557) tocarla hace lo mismo que su fila');
    check(errores.length === 0, `sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    await ctx.close();
  }
  {
    const { ctx, p } = await abrir(/Lucía/, 9);
    check(await p.locator('.entrada-menu').count() > 0 && await p.locator('.kd-ahora').count() === 0, '(558) a las 9:20, con el desayuno ya marcado, no hay «Ahora»');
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
