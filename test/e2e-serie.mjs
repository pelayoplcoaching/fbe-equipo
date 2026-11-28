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
  check(vib.filter((x) => x === 60).length === 3, `(523) tres, dos, uno, en la mano: tres toques cortos al final del descanso (${JSON.stringify(vib).slice(0, 80)})`);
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

  check(errores.length === 0, `sin errores de consola${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
  await ctx.close();
}
