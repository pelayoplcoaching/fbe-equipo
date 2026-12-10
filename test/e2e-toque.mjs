// (belleza 501-650, v0.304) Los medidores que se giran y las pistas que se apartan, de punta a punta, en un móvil de 390 px
// (demo de FBE Equipo):
//   · (578) en el menú de Comidas, un toque en un medidor pasa los tres de lo que llevas a lo que te queda, y otro vuelve;
//   · (566) una pista se aparta deslizándola a la derecha (su «Entendido» sigue ahí); un gesto corto o vertical no la quita.
//   Suelta:  npm run build && FBE_PARTES=139 node test/e2e.test.mjs
import { irASeccion } from './secciones.mjs';

export async function probarToque({ navegador, check, base = 'http://localhost:4174' }) {
  const abrir = async () => {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    const p = await ctx.newPage();
    const errores = [];
    p.on('pageerror', (e) => errores.push(String(e).slice(0, 200)));
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Ana López/ }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.waitForTimeout(900);
    for (let i = 0; i < 5; i++) { const dlg = p.locator('[role=dialog]').last(); if (!(await dlg.isVisible().catch(() => false))) break; const b = dlg.getByRole('button', { name: /^(Entendido|Cerrar|Ahora no)$/ }).first(); if (await b.isVisible().catch(() => false)) await b.click(); else await p.keyboard.press('Escape'); await p.waitForTimeout(250); }
    return { ctx, p, errores };
  };
  const hasta = async (p, fn, ms = 8000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(100); } return !!(await fn().catch(() => false)); };

  console.log('  Los medidores se giran');
  {
    const { ctx, p, errores } = await abrir();
    await irASeccion(p, 'Comidas');
    // (10/12/2026) los totales del día llegan plegados: se abren para ver los medidores
    await p.locator('.menu-semana [data-totales-ver]').click({ timeout: 20000 });
    await p.locator('.menu-semana .kd-gira').first().waitFor({ timeout: 20000 });
    await p.waitForTimeout(500);
    const leer = () => p.evaluate(() => [...document.querySelectorAll('.menu-semana .anillo-macro')].map((li) => ({ pulsado: li.querySelector('.kd-gira')?.getAttribute('aria-pressed'), nombre: li.querySelector('[role=img]').getAttribute('aria-label'), v: li.querySelector('.anillo-macro-v').textContent, pie: li.querySelector('.anillo-macro-obj').textContent, alto: Math.round(li.getBoundingClientRect().height), boton: Math.round(li.querySelector('.kd-gira')?.getBoundingClientRect().height || 0) })));
    const antes = await leer();
    check(antes.length === 3 && antes.every((x) => x.pulsado === 'false' && /^(Proteína|Hidratos|Grasa): \d+ de \d+ g$/.test(x.nombre) && /^de \d+ g$/.test(x.pie) && x.boton >= 44),
      `(578) en el menú de Comidas, cada medidor es un botón (sin pulsar) con lo que llevas y su objetivo ${JSON.stringify(antes.map((x) => x.nombre))}`);
    // (el estado «cumple» del medidor comparte nombre con una clase de texto que lleva margen: bajaba 4 px los que cumplen)
    const tops = await p.evaluate(() => [...document.querySelectorAll('.menu-semana .anillo-macro')].map((li) => ({ e: li.className.split(' ').pop(), y: Math.round(li.getBoundingClientRect().top * 2) / 2, h: Math.round(li.getBoundingClientRect().height * 2) / 2 })));
    check(tops.length === 3 && tops.every((t) => Math.abs(t.y - tops[0].y) <= 0.5 && Math.abs(t.h - tops[0].h) <= 0.5), `los tres medidores quedan a la misma altura, cumplan o no su objetivo ${JSON.stringify(tops)}`);
    await p.locator('.menu-semana .kd-gira').nth(1).click();
    const girados = await leer();
    const cuadra = girados.every((x, i) => { const [, val, obj] = antes[i].nombre.match(/: (\d+) de (\d+) g$/) || []; const d = Number(obj) - Number(val); return x.pulsado === 'true' && x.v === String(Math.abs(d)) && x.pie === (d >= 0 ? 'g quedan' : 'g de más') && x.nombre === `${antes[i].nombre.split(':')[0]}: ${d >= 0 ? `quedan ${d} g` : `${-d} g de más`}`; });
    check(cuadra && girados.every((x, i) => Math.abs(x.alto - antes[i].alto) <= 1), `(578) un toque en uno gira los tres: lo que te queda hasta el objetivo (o lo que sobra), con las palabras de la barra de kcal, y nada cambia de tamaño ${JSON.stringify(girados.map((x) => x.nombre))}`);
    await p.locator('.menu-semana .kd-gira').first().click();
    const vuelta = await leer();
    check(vuelta.every((x, i) => x.pulsado === 'false' && x.nombre === antes[i].nombre && x.pie === antes[i].pie), '(578) otro toque vuelve a lo que llevas');
    check(errores.length === 0, `(578) sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    await ctx.close();
  }

  console.log('  La vista previa de Compartir no salta');
  {
    const { ctx, p, errores } = await abrir();
    try {
      await p.evaluate(() => { location.hash = '#perfil'; });
      const social = p.locator('.perfil-social');
      await social.waitFor({ timeout: 15000 });
      await social.scrollIntoViewIfNeeded();
      await social.getByRole('tab', { name: 'Logros' }).click();
      const abre = social.locator('.perfil-trofeo').first().getByRole('button', { name: /^Compartir el récord de/ });
      await abre.waitFor({ timeout: 10000 });
      await abre.click();
      const hoja = p.getByRole('dialog', { name: 'Compartir el récord' });
      await hoja.locator('.tarjeta-img').waitFor({ timeout: 20000 });
      await p.waitForFunction(() => document.querySelector('.tarjeta-previa')?.getAttribute('aria-busy') === 'false', null, { timeout: 20000 });
      await p.waitForTimeout(400);
      // (el estado «cargando» de la vista previa, puesto a mano: lo que dura de verdad depende de la máquina)
      const m = await p.evaluate(async () => {
        const el = document.querySelector('.tarjeta-previa'), img = el.querySelector('.tarjeta-img');
        const caja = () => ({ h: Math.round(el.getBoundingClientRect().height), pad: getComputedStyle(el).paddingTop, disp: getComputedStyle(el).display });
        const antes = caja();
        el.classList.add('cargando');
        const con = caja();
        await new Promise((r) => setTimeout(r, 450));
        const op = getComputedStyle(img).opacity;
        el.classList.remove('cargando');
        return { antes, con, op };
      });
      check(m.antes.h > 100 && m.con.h === m.antes.h && m.con.pad === m.antes.pad && m.con.disp === m.antes.disp && Number(m.op) === 0.5,
        `mientras se rehace la imagen, la vista previa se atenúa y no cambia de tamaño (antes crecía 96 px y volvía) ${JSON.stringify(m)}`);
      check(errores.length === 0, `sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    } catch (e) { check(false, `la vista previa de Compartir: ${e.message.split('\n')[0]}`); }
    await ctx.close();
  }

  console.log('  Las pistas se apartan');
  {
    const { ctx, p, errores } = await abrir();
    await irASeccion(p, 'Comidas');
    const pista = p.locator('.pista').first();
    await pista.waitFor({ timeout: 20000 });
    await p.waitForTimeout(500);
    const n0 = await p.locator('.pista').count();
    const c = await pista.boundingBox();
    const y = c.y + c.height / 2;
    // (con el dedo: el gesto no es del ratón)
    const cdp = await ctx.newCDPSession(p);
    const dedo = async (x0, y0, x1, y1, { soltar = true } = {}) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 8, y: y0 + (y1 - y0) * i / 8 }] }); await p.waitForTimeout(20); }
      const t = await pista.evaluate((el) => el.style.transform).catch(() => null);
      if (soltar) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      return t;
    };
    // con el ratón, nada (arrastrar sobre un texto es seleccionarlo)
    await p.mouse.move(c.x + 60, y); await p.mouse.down(); await p.mouse.move(c.x + 220, y, { steps: 6 }); await p.mouse.up();
    await p.evaluate(() => getSelection()?.removeAllRanges());
    const trasRaton = await p.locator('.pista').count();
    // un gesto corto: va con el dedo y vuelve
    const aMedias = await dedo(c.x + 60, y, c.x + 100, y);
    await p.waitForTimeout(200);
    check(trasRaton === n0 && /^translateX\(\d+px\)$/.test(aMedias || '') && await p.locator('.pista').count() === n0 && await pista.evaluate((el) => el.style.transform) === '', `(566) un gesto corto la lleva con el dedo (${aMedias}) y, al soltar, vuelve a su sitio; con el ratón no se aparta`);
    // con «Solo botones», nada
    await p.evaluate(() => document.documentElement.setAttribute('data-solo-botones', ''));
    await dedo(c.x + 60, y, c.x + 220, y);
    await p.waitForTimeout(200);
    const trasSolo = await p.locator('.pista').count();
    await p.evaluate(() => document.documentElement.removeAttribute('data-solo-botones'));
    check(trasSolo === n0, '(566) con «Solo botones», el gesto no hace nada (su botón sigue)');
    // el gesto entero: se quita, como con su botón, y no vuelve
    await dedo(c.x + 60, y, c.x + 220, y);
    check(await hasta(p, async () => (await p.locator('.pista').count()) === n0 - 1), `(566) deslizarla a la derecha la quita, como su «Entendido» (había ${n0})`);
    await irASeccion(p, 'Hoy');
    await irASeccion(p, 'Comidas');
    await p.locator('.menu-semana').waitFor();
    await p.waitForTimeout(400);
    check(await p.locator('.pista').count() === n0 - 1, '(566) y no vuelve al volver a la pantalla');
    check(errores.length === 0, `(566) sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    await ctx.close();
  }
}
