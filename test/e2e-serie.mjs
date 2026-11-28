// (belleza 501-550, tanda J; v0.298) La serie, de punta a punta, en un móvil de 390 px con el dedo (Ana, FBE Equipo):
//   · el descanso se ve donde vas a tocar (la fila que toca se llena y su ✓ lleva el aro), los tres últimos segundos se
//     sienten y, al pasarte, la pastilla cuenta hacia arriba;
//   · quitar una serie pide mantener pulsado su ✓ (un toque suelto lo explica);
//   · «A lo que toca» si la serie que toca no se ve; «Terminar sesión» dice lo que falta; la sesión entra en calor;
//   · «Añadir serie» nace de la última; y la última serie de un ejercicio da dos toques.
//   Suelta:  npm run build && FBE_PARTES=134 node test/e2e.test.mjs
export async function probarSerie({ navegador, check, base = 'http://localhost:4174' }) {
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  await ctx.clock.install();
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(String(e).slice(0, 200)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ytimg|net::ERR/.test(m.text())) errores.push(m.text().slice(0, 200)); });
  const hasta = async (fn, ms = 8000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(100); } return !!(await fn().catch(() => false)); };
  const cerrarDialogos = async () => {
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { await b.click(); hecho = true; break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(200);
    }
  };
  const saltar = async () => { const s = p.locator('.temporizador').getByRole('button', { name: /^Saltar$/ }); if (await s.waitFor({ timeout: 2500 }).then(() => true).catch(() => false)) await s.click(); };

  await p.goto(`${base}/?demo`);
  await p.getByRole('button', { name: /Ana López/ }).first().click();
  await p.locator('nav.tabs').waitFor({ timeout: 30000 });
  await p.waitForTimeout(800);
  await cerrarDialogos();
  await p.evaluate(() => { window.__vib = []; Object.defineProperty(navigator, 'vibrate', { value: (x) => { window.__vib.push(x); return true; }, configurable: true }); });
  await p.locator('.tab', { hasText: 'Hoy' }).click();
  await p.locator('.hero-dia').getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).click();
  await p.locator('.portada-sesion, .ejercicio').first().waitFor();
  if (await p.locator('.portada-sesion').count()) await p.locator('.portada-empezar').getByRole('button', { name: 'Empezar', exact: true }).click();
  await p.locator('.ejercicio').first().waitFor();
  if (await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).count()) await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).click();
  await cerrarDialogos();
  const ej = p.locator('.ejercicio').first();

  // ---------------------------------------------------------------- el descanso, donde vas a tocar
  console.log('  El descanso se ve donde vas a tocar');
  check(await p.locator('.btn-terminar .sj-faltan').count() === 0, '(542) antes de la primera serie, «Terminar sesión» no dice nada de lo que falta');
  await ej.getByRole('button', { name: 'Marcar la serie 1 como hecha' }).click();
  await p.locator('.temporizador').waitFor();
  const fila = () => p.evaluate(() => { const f = document.querySelector('.sesion-vista .serie.siguiente:not(.hecha)'); return f ? { descansa: f.hasAttribute('data-sj-descansa'), toca: f.hasAttribute('data-sj-toca'), d: Number(f.style.getPropertyValue('--sj-d') || 0), n: f.dataset.n } : null; });
  await p.clock.runFor(4000);
  const vas = await p.evaluate(() => { const m = document.querySelector('.sesion-vista .serie.activa:not(.hecha) .sj-vas'); return m ? { que: (m.className.match(/sj-vas-(\w+)/) || [])[1], en: m.closest('.celda-kg') ? 'kg' : m.closest('.sj-celda-reps') ? 'reps' : '?', oculta: m.getAttribute('aria-hidden') } : null; });
  check(!!vas && ['mas', 'igual', 'menos'].includes(vas.que) && ['kg', 'reps'].includes(vas.en) && vas.oculta === 'true' && await p.locator('.sesion-vista .sj-vas').count() === 1,
    `(506) antes de marcar, la serie que toca (y solo ella) lleva la marca de cómo vas respecto a la última vez (${JSON.stringify(vas)})`);
  const f1 = await fila();
  check(!!f1 && f1.descansa && f1.d > 0 && f1.d < 1 && f1.n === '2', `(521 y 522) mientras descansas, la fila de la serie 2 lleva el avance del descanso ${JSON.stringify(f1)}`);
  const falta = (await p.locator('.btn-terminar .sj-faltan').textContent().catch(() => '')) || '';
  check(/^faltan \d+ series$/.test(falta.trim()), `(542) «Terminar sesión» dice lo que falta («${falta.trim()}»)`);
  const calor = await p.evaluate(() => Number(document.querySelector('.sesion-vista').style.getPropertyValue('--sj-calor')));
  check(calor > 0 && calor < 1, `(533) la sesión entra en calor: su avance va en la cabecera (${calor})`);
  // el descanso entero, segundo a segundo
  await p.evaluate(() => { window.__vib = []; });
  await p.clock.runFor(6 * 60 * 1000);
  const vib = await p.evaluate(() => window.__vib);
  // (con «Cuenta atrás» puesta, que es lo de serie, ya los daba la cuenta: 80 ms; desde la v0.298 también sin ella: 60 ms)
  check(vib.filter((x) => x === 80 || x === 60).length === 3, `(523) tres, dos, uno, en la mano: tres toques cortos al final del descanso (${JSON.stringify(vib).slice(0, 80)})`);
  const pasado = p.locator('.sj-pasado');
  check(await hasta(async () => await pasado.isVisible() && /^\+\d+:\d\d$/.test((await pasado.textContent()).trim()), 4000), `(526) al pasarte del descanso, una pastilla cuenta hacia arriba («${(await pasado.textContent().catch(() => '')).trim()}»)`);
  const f2 = await fila();
  check(!!f2 && !f2.descansa, '(521) y la fila deja de llenarse');
  await pasado.click();
  check(await hasta(async () => p.evaluate(() => { const f = document.querySelector('.sesion-vista .serie.siguiente:not(.hecha)'); const r = f?.getBoundingClientRect(); return !!r && r.top > 80 && r.bottom < innerHeight; })), '(526) tocarla lleva a la serie que toca');

  // ---------------------------------------------------------------- quitar con cuidado
  console.log('  Desmarcar con cuidado');
  await p.evaluate(() => { window.__vib = []; });
  await ej.getByRole('button', { name: 'Quitar la serie 1' }).click();
  const toast = p.locator('.toast');
  check(await hasta(async () => /Mantén pulsado el ✓ para quitar la serie/.test(await toast.textContent()), 4000) && await ej.getByRole('button', { name: 'Quitar la serie 1' }).count() === 1
    && (await toast.locator('.toast-accion').textContent().catch(() => '')) === 'Quitar' && await p.evaluate(() => window.__vib.some((x) => Array.isArray(x) && x.join() === '6,50,6')),
    '(513) un toque suelto en el ✓ de una serie hecha no la quita: lo explica (con su «no» en la mano) y ofrece «Quitar»');
  await ej.getByRole('button', { name: 'Quitar la serie 1' }).click({ delay: 650 });
  check(await hasta(async () => await ej.getByRole('button', { name: 'Marcar la serie 1 como hecha' }).count() === 1 && /Serie 1 quitada/.test(await toast.textContent()), 5000),
    '(513) manteniéndolo medio segundo, sí (y deja «Deshacer»)');
  await toast.locator('.toast-accion').click();
  await hasta(async () => await ej.getByRole('button', { name: 'Quitar la serie 1' }).count() === 1, 5000);
  await saltar();

  // ---------------------------------------------------------------- a lo que toca
  console.log('  A lo que toca');
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const toca = p.locator('.sj-toca');
  check(await hasta(async () => await toca.isVisible() && /A lo que toca/.test(await toca.textContent()), 5000), '(531) con la serie que toca fuera de la vista, sale «A lo que toca»');
  await toca.click();
  check(await hasta(async () => !(await toca.isVisible()) && await p.evaluate(() => { const f = document.querySelector('.sesion-vista .serie.siguiente:not(.hecha)'); const r = f?.getBoundingClientRect(); return !!r && r.top > 80 && r.bottom < innerHeight; }), 5000),
    '(530 y 531) al tocarla, la serie que toca vuelve a la vista y la pastilla se va');

  // ---------------------------------------------------------------- añadir serie y cerrar el ejercicio
  console.log('  Añadir serie y cerrar el ejercicio');
  const filas = await ej.locator('.serie').count();
  await ej.getByRole('button', { name: /Añadir serie/ }).click();
  check(await ej.locator('.serie').count() === filas + 1 && await ej.locator('.serie.sj-nace').count() === 1, '(520) la fila nueva nace de la última');
  await ej.locator('.btn-quitar-serie').click();
  await p.evaluate(() => { window.__vib = []; });
  for (let k = 2; k <= filas; k++) {
    await ej.getByRole('button', { name: `Marcar la serie ${k} como hecha` }).click();
    if (k < filas) await saltar();
  }
  const vib2 = await p.evaluate(() => window.__vib);
  check(vib2.some((x) => Array.isArray(x) && x.join() === '14,70,24') && vib2.filter((x) => x === 14).length === Math.max(0, filas - 2),
    `(514) la última serie del ejercicio da dos toques; las demás, uno (${JSON.stringify(vib2).slice(0, 90)})`);

  // ---------------------------------------------------------------- la pantalla, bloqueada
  console.log('  La pantalla, bloqueada');
  await saltar();
  await cerrarDialogos();
  await p.evaluate(() => window.scrollTo(0, 0));
  const crono = p.locator('.sesion-vista > .cabecera .sj-crono');
  const bloqueo = p.locator('.sj-bloqueo');
  await crono.click();
  check(await hasta(async () => /Mantén pulsado el reloj para bloquear la pantalla/.test(await toast.textContent()), 4000) && await bloqueo.count() === 0,
    '(537) un toque suelto en el reloj no bloquea nada: lo explica');
  await p.evaluate(() => { window.__vib = []; });
  await crono.click({ delay: 750 });
  check(await hasta(async () => await bloqueo.isVisible(), 4000) && /Pantalla bloqueada/.test(await bloqueo.textContent()) && /desliza para desbloquear/.test(await bloqueo.textContent())
    && await p.evaluate(() => window.__vib.includes(14)), '(537) manteniéndolo pulsado, la pantalla se bloquea (con su toque): «Pantalla bloqueada · desliza para desbloquear»');
  check(await p.evaluate(() => document.activeElement?.classList.contains('sj-pomo') && document.documentElement.classList.contains('hay-tapa')), '(537) el foco va al pomo, y la app sabe que hay una ventana encima');
  // nada responde: ni «Volver», ni «Terminar sesión», ni el desplazamiento
  const cajaDe = async (l) => l.boundingBox();
  const volver = await cajaDe(p.locator('.sesion-vista > .cabecera').getByRole('button', { name: 'Volver' }));
  await p.touchscreen.tap(volver.x + volver.width / 2, volver.y + volver.height / 2);
  await p.mouse.wheel(0, 600);
  await p.waitForTimeout(300);
  check(await p.locator('.sesion-vista').count() === 1 && await bloqueo.isVisible() && await p.evaluate(() => window.scrollY) === 0, '(537) bloqueada, los toques no llegan a la sesión y la página no se desplaza');
  check(/^\d+:\d\d$/.test((await p.locator('.sesion-vista .crono-reloj').textContent()).trim()), '(537) y el reloj de la sesión se sigue viendo');
  // el pomo: un toque sin arrastrar no desbloquea; a medias, vuelve; hasta el final, desbloquea
  const pomo = p.locator('.sj-pomo'), via = p.locator('.sj-via');
  const arrastrar = async (px) => {
    const b = await cajaDe(pomo);
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + px / 2, y, { steps: 4 }); await p.mouse.move(x + px, y, { steps: 4 }); await p.mouse.up();
  };
  await arrastrar(0);
  check(await bloqueo.isVisible() && await p.locator('.sj-pomo.sj-pomo-pista').count() === 1, '(537) tocar el pomo sin deslizarlo no desbloquea (da un saltito hacia donde va)');
  const ancho = (await cajaDe(via)).width;
  await arrastrar(Math.round(ancho * 0.4));
  check(await bloqueo.isVisible() && await via.evaluate((v) => v.style.getPropertyValue('--sj-x')) === '0px', '(537) deslizarlo a medias tampoco: vuelve a su sitio');
  await arrastrar(Math.round(ancho));
  check(await hasta(async () => await bloqueo.count() === 0, 4000) && await p.evaluate(() => !document.documentElement.classList.contains('hay-tapa')), '(537) deslizarlo hasta el final desbloquea');
  // con el teclado: Intro en el reloj bloquea; Escape («atrás») desbloquea, y el foco vuelve al reloj
  await crono.focus();
  await p.keyboard.press('Enter');
  check(await hasta(async () => await bloqueo.isVisible(), 4000), '(537) con el teclado, el reloj bloquea al momento');
  await p.keyboard.press('Escape');
  check(await hasta(async () => await bloqueo.count() === 0, 4000) && await p.evaluate(() => document.activeElement?.classList.contains('sj-crono')), '(537) y Escape (o «atrás») desbloquea y devuelve el foco al reloj');
  // con «Solo botones»: un toque bloquea, y se desbloquea con su botón
  await p.evaluate(() => document.documentElement.setAttribute('data-solo-botones', ''));
  await crono.click();
  check(await hasta(async () => await bloqueo.isVisible(), 4000) && await p.locator('.sj-via').count() === 0 && await bloqueo.getByRole('button', { name: 'Desbloquear', exact: true }).count() === 1,
    '(537) con «Solo botones», un toque en el reloj bloquea, y en vez del pomo hay un botón «Desbloquear»');
  await bloqueo.getByRole('button', { name: 'Desbloquear', exact: true }).click();
  check(await hasta(async () => await bloqueo.count() === 0, 4000), '(537) que desbloquea de un toque');
  await p.evaluate(() => document.documentElement.removeAttribute('data-solo-botones'));

  check(errores.length === 0, `sin errores de consola${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
  await ctx.close();

  // ---------------------------------------------------------------- la sesión, siempre de noche (un ajuste)
  console.log('  La sesión, siempre de noche');
  {
    const ctx2 = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', colorScheme: 'light', bypassCSP: true });
    await ctx2.addInitScript(() => { try { if (!localStorage.getItem('fbe-ajustes')) localStorage.setItem('fbe-ajustes', JSON.stringify({ tema: 'claro', sesionNoche: true })); } catch { /* */ } });
    const q = await ctx2.newPage();
    const fallos = [];
    q.on('pageerror', (e) => fallos.push(String(e).slice(0, 200)));
    const tema = () => q.evaluate(() => ({ t: document.documentElement.getAttribute('data-theme'), marca: document.documentElement.hasAttribute('data-sesion-noche'), fondo: getComputedStyle(document.body).backgroundColor }));
    const claro = (c) => { const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(c || ''); return !!m && (Number(m[1]) + Number(m[2]) + Number(m[3])) / 3 > 128; };
    const espera = async (fn, ms = 6000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await q.waitForTimeout(100); } return !!(await fn().catch(() => false)); };
    await q.goto(`${base}/?demo`);
    await q.getByRole('button', { name: /Ana López/ }).first().click();
    await q.locator('nav.tabs').waitFor({ timeout: 30000 });
    await q.waitForTimeout(800);
    for (let i = 0; i < 4; i++) { if (!(await q.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await q.keyboard.press('Escape'); await q.waitForTimeout(200); }
    const antes = await tema();
    check(antes.t === 'light' && !antes.marca && claro(antes.fondo), `(538) fuera de la sesión, el tema de siempre (claro: ${JSON.stringify(antes)})`);
    await q.locator('.tab', { hasText: 'Hoy' }).click();
    await q.locator('.hero-dia').getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).click();
    await q.locator('.portada-sesion, .ejercicio').first().waitFor();
    const dentro = (await espera(async () => (await tema()).t === 'dark')) ? await tema() : await tema();
    check(dentro.t === 'dark' && dentro.marca && !claro(dentro.fondo), `(538) con el ajuste puesto, la sesión se ve de noche aunque la app vaya en claro (${JSON.stringify(dentro)})`);
    if (await q.locator('.portada-sesion').count()) await q.locator('.portada-empezar').getByRole('button', { name: 'Empezar', exact: true }).click();
    await q.locator('.ejercicio').first().waitFor();
    if (await q.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).count()) await q.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).click();
    for (let i = 0; i < 4; i++) { if (!(await q.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await q.keyboard.press('Escape'); await q.waitForTimeout(200); }
    await q.locator('.sesion-vista > .cabecera').getByRole('button', { name: 'Volver' }).click();
    const fuera = (await espera(async () => (await tema()).t === 'light')) ? await tema() : await tema();
    check(fuera.t === 'light' && !fuera.marca && claro(fuera.fondo), `(538) y al salir de la sesión vuelve el claro (${JSON.stringify(fuera)})`);
    check(fallos.length === 0, `(538) sin errores${fallos.length ? `: ${fallos.slice(0, 2).join(' | ')}` : ''}`);
    await ctx2.close();
  }

  // ---------------------------------------------------------------- los ejercicios por tiempo (FBE Esencial: la plancha)
  console.log('  Los ejercicios por tiempo');
  {
    const ctx3 = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    await ctx3.clock.install();
    const q = await ctx3.newPage();
    const fallos = [];
    q.on('pageerror', (e) => fallos.push(String(e).slice(0, 200)));
    const espera = async (fn, ms = 6000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await q.waitForTimeout(100); } return !!(await fn().catch(() => false)); };
    const cierra = async () => { for (let i = 0; i < 5; i++) { const d = q.locator('[role=dialog]').last(); if (!(await d.isVisible().catch(() => false))) break; const b = d.getByRole('button', { name: /^(Entendido|Cerrar|Ahora no)$/ }).first(); if (await b.isVisible().catch(() => false)) await b.click(); else await q.keyboard.press('Escape'); await q.waitForTimeout(200); } };
    await q.goto(`${base}/?demo=esencial`);
    await q.getByRole('button', { name: /Inés/ }).first().click();
    await q.locator('nav.tabs').waitFor({ timeout: 30000 });
    await q.waitForTimeout(800);
    await cierra();
    await q.evaluate(() => { window.__vib = []; Object.defineProperty(navigator, 'vibrate', { value: (x) => { window.__vib.push(x); return true; }, configurable: true }); });
    const empezar = q.getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).first();
    if (await empezar.waitFor({ timeout: 8000 }).then(() => true).catch(() => false)) {
      await empezar.click();
      await q.locator('.portada-sesion, .portada-vista, article.ejercicio').first().waitFor({ timeout: 15000 });
      const por = q.locator('.portada-empezar, .portada-vista').getByRole('button', { name: /^\s*Empezar\s*$/ }).last();
      if (await por.isVisible().catch(() => false)) await por.click();
      await q.locator('article.ejercicio').first().waitFor({ timeout: 15000 });
      if (await q.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).count()) await q.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).click();
      await cierra();
    }
    const plancha = q.locator('article.ejercicio', { hasText: /Plancha/ }).first();
    const hay = await plancha.count() > 0;
    if (hay && !(await plancha.locator('.sj-tiempo-b').count())) { await plancha.locator('button[aria-expanded]').first().click().catch(() => {}); await q.waitForTimeout(400); }
    const boton = plancha.locator('.sj-tiempo-b');
    check(hay && await boton.count() === 1 && (await boton.getAttribute('aria-label')) === 'Contar los segundos' && /^0:00/.test((await boton.textContent()).trim()),
      `(518) en la plancha, la serie que toca lleva el botón que cuenta los segundos${hay ? '' : ' (hoy la sesión de Inés no lleva plancha)'}`);
    if (hay && await boton.count() === 1) {
      const meta = await boton.evaluate((b) => { const m = /\/\s*(\d+):(\d\d)/.exec(b.textContent); return m ? Number(m[1]) * 60 + Number(m[2]) : null; });
      await boton.click();
      await q.clock.runFor(31500);
      const corre = await boton.evaluate((b) => ({ etq: b.getAttribute('aria-label'), pulsado: b.getAttribute('aria-pressed'), t: Number(b.style.getPropertyValue('--sj-t')), llega: b.classList.contains('sj-tiempo-llega') }));
      const vib = await q.evaluate(() => window.__vib);
      const dieces = vib.filter((x) => x === 8).length;
      check(/^Parar: 3[01] segundos$/.test(corre.etq || '') && corre.pulsado === 'true' && corre.t > 0, `(518) al tocarlo cuenta hacia arriba y el aro avanza (${JSON.stringify(corre)}; pautado: ${meta} s)`);
      check(dieces >= 3 && (!meta || meta > 31 || (corre.llega && vib.some((x) => Array.isArray(x) && x.join() === '14,70,24'))), `(518) un toque cada diez segundos y dos al llegar a lo pautado (${JSON.stringify(vib).slice(0, 90)})`);
      await boton.click();
      const seg = await plancha.locator('.serie.activa .sj-celda-reps input').inputValue().catch(() => '');
      check(/^3[012]$/.test(seg) && await plancha.locator('.serie.activa.hecha').count() === 0 && (await boton.getAttribute('aria-pressed')) === 'false', `(518) al pararlo, los segundos quedan escritos en la serie (${seg}) y no se marca sola`);
    }
    check(fallos.length === 0, `(518) sin errores${fallos.length ? `: ${fallos.slice(0, 2).join(' | ')}` : ''}`);
    await ctx3.close();
  }
}
