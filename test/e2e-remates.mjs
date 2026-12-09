// (tandas L, N y O; v0.302) Remates, de punta a punta:
//   · (708 y 730) la marca de la cabecera es el emblema del icono nuevo, y FBE Esencial lleva el suyo;
//   · (783) el aviso con botón enseña en su filo el tiempo que le queda;
//   · (644) los gestos nuevos de la sesión están en la lista de Ajustes;
//   · (777 y 780) un fallo al pintar no deja la pantalla en blanco: falla esa parte, o sale «Algo ha fallado».
//   Suelta:  npm run build && FBE_PARTES=137 node test/e2e.test.mjs
import { irAAjustes } from './secciones.mjs';

export async function probarRemates({ navegador, check, base = 'http://localhost:4174' }) {
  const abrir = async (demo, quien) => {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    const p = await ctx.newPage();
    const errores = [];
    p.on('pageerror', (e) => errores.push(String(e).slice(0, 200)));
    await p.goto(`${base}/?${demo}`);
    await p.getByRole('button', { name: quien }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.waitForTimeout(800);
    for (let i = 0; i < 6; i++) { const d = p.locator('[role=dialog]').last(); if (!(await d.isVisible().catch(() => false))) break; const b = d.getByRole('button', { name: /^(Entendido|Cerrar|Ahora no)$/ }).first(); if (await b.isVisible().catch(() => false)) await b.click({ timeout: 4000 }).catch(() => {}); else await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
    return { ctx, p, errores };
  };
  const hasta = async (p, fn, ms = 6000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(100); } return !!(await fn().catch(() => false)); };
  const marca = (p) => p.evaluate(async () => {
    const img = document.querySelector('.cabecera .marca img, .marca img');
    if (!img) return null;
    await img.decode?.().catch(() => {});
    return { src: img.src.slice(0, 40), huella: img.src.length + ':' + img.src.slice(-24), ancho: img.naturalWidth, alto: img.naturalHeight, visto: Math.round(img.getBoundingClientRect().width), oculta: img.getAttribute('aria-hidden') };
  });

  console.log('  El emblema, por dentro');
  const eq = await abrir('demo', /Ana López/);
  const mEq = await marca(eq.p);
  check(!!mEq && mEq.src.startsWith('data:image/webp;base64,') && mEq.ancho === 80 && mEq.alto === 80 && mEq.visto === 28 && mEq.oculta === 'true', `(708) la marca de la cabecera es el emblema nuevo, a 80 px para verse nítida a 28 (${JSON.stringify(mEq)})`);

  console.log('  El aviso con botón cuenta lo que le queda');
  await eq.p.locator('.tab', { hasText: 'Hoy' }).click();
  await eq.p.locator('.hero-dia').getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).click();
  await eq.p.locator('.portada-sesion, .ejercicio').first().waitFor();
  if (await eq.p.locator('.portada-sesion').count()) await eq.p.locator('.portada-empezar').getByRole('button', { name: 'Empezar', exact: true }).click();
  await eq.p.locator('.ejercicio').first().waitFor();
  if (await eq.p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).count()) await eq.p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).click();
  for (let i = 0; i < 4; i++) { if (!(await eq.p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await eq.p.keyboard.press('Escape'); await eq.p.waitForTimeout(200); }
  const ej = eq.p.locator('.ejercicio').first();
  await ej.getByRole('button', { name: 'Marcar la serie 1 como hecha' }).click();
  await eq.p.waitForTimeout(500);
  await ej.getByRole('button', { name: 'Quitar la serie 1' }).click();
  const toast = eq.p.locator('.toast');
  check(await hasta(eq.p, async () => (await toast.locator('.toast-accion').count()) === 1), '(un aviso con botón: «Quitar»)');
  const t = await toast.evaluate((el) => ({ clase: el.classList.contains('av-cuenta'), ms: el.style.getPropertyValue('--av-ms'), anim: getComputedStyle(el, '::after').animationName, dura: getComputedStyle(el, '::after').animationDuration, veces: getComputedStyle(el, '::after').animationIterationCount }));
  check(t.clase && t.ms === '6000ms' && t.anim === 'av-cuenta' && t.dura === '6s' && t.veces === '1', `(783) su filo de abajo se vacía una vez, en lo mismo que dura el aviso (${JSON.stringify(t)})`);
  await ej.getByRole('button', { name: 'Marcar la serie 2 como hecha' }).click().catch(() => {});
  const sinBoton = await eq.p.evaluate(() => { const el = document.querySelector('.toast'); return !el || !el.classList.contains('av-cuenta') || !!el.querySelector('.toast-accion'); });
  check(sinBoton, '(783) un aviso sin botón no lleva cuenta');
  check(eq.errores.length === 0, `sin errores${eq.errores.length ? `: ${eq.errores.slice(0, 2).join(' | ')}` : ''}`);
  await eq.ctx.close();

  console.log('  «Gestos», al día');
  const aj = await abrir('demo', /Ana López/);
  await irAAjustes(aj.p);
  await aj.p.getByRole('button', { name: /^Gestos/ }).first().click();
  const hoja = aj.p.getByRole('dialog', { name: 'Gestos' });
  await hoja.waitFor({ timeout: 8000 });
  const tg = await hoja.textContent();
  check(/Quitar una serie hecha/.test(tg) && /El reloj de la sesión/.test(tg) && /desliza para desbloquear/.test(tg), '(644) los dos gestos nuevos de la sesión, en la lista, cada uno con su botón');
  check(await aj.p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), '(644) la lista cabe a 390 px');
  await aj.ctx.close();

  // ---------------------------------------------------------------- un fallo no deja la pantalla en blanco
  console.log('  Un fallo no deja la pantalla en blanco');
  {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('fbe-fallo-puesto')) { sessionStorage.setItem('fbe-fallo-puesto', '1'); localStorage.setItem('fbe-probar-fallo', 'hoy-tu-dia'); } } catch { /* */ } });
    const p = await ctx.newPage();
    const rotos = [];
    p.on('pageerror', (e) => rotos.push(String(e).slice(0, 160)));
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Ana López/ }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200);
    for (let i = 0; i < 6; i++) { const d = p.locator('[role=dialog]').last(); if (!(await d.isVisible().catch(() => false))) break; const b = d.getByRole('button', { name: /^(Entendido|Cerrar|Ahora no)$/ }).first(); if (await b.isVisible().catch(() => false)) await b.click({ timeout: 4000 }).catch(() => {}); else await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
    const rota = p.locator('.reserva .av-rota');
    check(await hasta(p, async () => await rota.count() === 1) && /Esta parte no se ha podido pintar/.test(await rota.textContent()) && await p.locator('.tu-dia').count() === 0,
      '(777) si «Tu día» no se puede pintar, lo dice en su sitio, con «Reintentar»');
    check(await p.locator('.hero-dia').count() === 1 && await p.locator('nav.tabs .tab').count() >= 4 && await p.locator('.diales').count() === 1, '(777) y el resto de Hoy sigue: la tarjeta del día, los diales y la barra');
    await p.evaluate(() => localStorage.removeItem('fbe-probar-fallo'));
    await rota.getByRole('button', { name: 'Reintentar' }).click();
    check(await hasta(p, async () => await p.locator('.tu-dia').count() === 1 && await rota.count() === 0), '(777) «Reintentar» la vuelve a pintar');
    // una pestaña entera: lo dice ella y la barra sigue
    await p.evaluate(() => localStorage.setItem('fbe-probar-fallo', 'pantalla:semana'));
    await p.locator('.tab', { hasText: 'Semana' }).click();
    const pantalla = p.locator('.av-pantalla-rota');
    check(await hasta(p, async () => await pantalla.count() === 1) && /Esta pantalla no se ha podido pintar/.test(await pantalla.textContent()) && await p.locator('nav.tabs .tab').count() >= 4,
      '(777) si una pestaña entera no se puede pintar (Semana), lo dice ella y la barra de abajo sigue en su sitio');
    await p.locator('.tab', { hasText: 'Hoy' }).click();
    check(await hasta(p, async () => await p.locator('.hero-dia').count() === 1 && await pantalla.count() === 0), '(777) y se puede ir a otra pestaña (Hoy), que se pinta bien');
    // la sesión: con «Volver»
    await p.evaluate(() => localStorage.setItem('fbe-probar-fallo', 'sesion'));
    await p.locator('.hero-dia').getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).click();
    check(await hasta(p, async () => await pantalla.count() === 1 && await pantalla.getByRole('button', { name: 'Volver' }).count() === 1), '(777) si la sesión no se puede pintar, lo dice, con «Reintentar» y «Volver»');
    await p.evaluate(() => localStorage.removeItem('fbe-probar-fallo'));
    await pantalla.getByRole('button', { name: 'Volver' }).click();
    check(await hasta(p, async () => await p.locator('.hero-dia').count() === 1 && await pantalla.count() === 0), '(777) «Volver» deja en Hoy');
    // la app entera
    await p.evaluate(() => localStorage.setItem('fbe-probar-fallo', 'app'));
    await p.reload();
    const titulo = p.getByRole('heading', { name: 'Algo ha fallado' });
    check(await titulo.waitFor({ timeout: 20000 }).then(() => true).catch(() => false) && await p.getByRole('button', { name: 'Reintentar' }).count() === 1 && await p.getByRole('button', { name: 'Volver a cargar' }).count() === 1,
      '(780) si la app entera no se puede pintar: «Algo ha fallado», con «Reintentar» y «Volver a cargar» (antes, la pantalla en blanco)');
    check(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.innerText.trim().length > 20), '(780) la pantalla cabe a 390 px y no está en blanco');
    check(await hasta(p, async () => await p.locator('#portada').count() === 0, 8000), '(780) y la pantalla de carga no se queda encima');
    await p.evaluate(() => localStorage.removeItem('fbe-probar-fallo'));
    await p.getByRole('button', { name: 'Reintentar' }).click({ timeout: 15000 });
    check(await hasta(p, async () => await p.locator('nav.tabs, button.persona').count() > 0 && await titulo.count() === 0, 15000), '(780) «Reintentar» vuelve a pintar la app');
    check(rotos.length === 0, `(777 y 780) el fallo se queda en su red: no llega a la página como error suelto${rotos.length ? `: ${rotos.slice(0, 2).join(' | ')}` : ''}`);
    await ctx.close();
  }

  const es = await abrir('demo=esencial', /Tomás/);
  const mEs = await marca(es.p);
  check(!!mEs && mEs.src.startsWith('data:image/webp;base64,') && mEs.huella !== mEq?.huella && mEs.ancho === 80, '(730) FBE Esencial lleva su propio emblema (el de su icono), distinto del de FBE Equipo');
  check(es.errores.length === 0, `sin errores en FBE Esencial${es.errores.length ? `: ${es.errores.slice(0, 2).join(' | ')}` : ''}`);
  await es.ctx.close();
}
