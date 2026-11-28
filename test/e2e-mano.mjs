// (belleza 601-650, tanda L; v0.301) La mano, de punta a punta (Ana, en un móvil con vibración):
//   · en Ajustes → «Sonido y vibración»: «Intensidad del tacto» (suave, normal y marcado) y «Probar el tacto».
//   Suelta:  npm run build && FBE_PARTES=136 node test/e2e.test.mjs
import { irAAjustes } from './secciones.mjs';

export async function probarMano({ navegador, check, base = 'http://localhost:4174' }) {
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  // (un móvil que vibra de verdad: se apunta cada vibración)
  await ctx.addInitScript(() => { window.__vib = []; Object.defineProperty(Navigator.prototype, 'vibrate', { value(x) { window.__vib.push(x); return true; }, configurable: true }); });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(String(e).slice(0, 200)));
  const hasta = async (fn, ms = 6000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(100); } return !!(await fn().catch(() => false)); };
  await p.goto(`${base}/?demo`);
  await p.getByRole('button', { name: /Ana López/ }).first().click();
  await p.locator('nav.tabs').waitFor({ timeout: 30000 });
  await p.waitForTimeout(800);
  for (let i = 0; i < 5; i++) { const d = p.locator('[role=dialog]').last(); if (!(await d.isVisible().catch(() => false))) break; const b = d.getByRole('button', { name: /^(Entendido|Cerrar|Ahora no)$/ }).first(); if (await b.isVisible().catch(() => false)) await b.click(); else await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
  await irAAjustes(p);
  await p.getByRole('button', { name: /^Sonido y vibración/ }).first().click();
  const hoja = p.getByRole('dialog', { name: 'Sonido y vibración' });
  await hoja.waitFor({ timeout: 8000 });

  console.log('  Intensidad del tacto y «Probar el tacto»');
  const grupo = hoja.getByRole('group', { name: 'Intensidad del tacto' });
  await grupo.scrollIntoViewIfNeeded();
  const elegida = () => grupo.locator('button[aria-pressed="true"]').textContent();
  check(await grupo.locator('button').count() === 3 && (await elegida()) === 'Normal', '(610) «Intensidad del tacto»: suave, normal y marcado; de serie, normal');
  const probar = hoja.getByRole('group', { name: 'Probar el tacto' });
  const nombres = await probar.locator('button').allTextContents();
  check(nombres.join(' ') === 'Elegir Hecho No Aviso Celebrar', `(611) «Probar el tacto»: las cinco palabras (${nombres.join(' ')})`);
  const toque = async (nombre) => { await p.evaluate(() => { window.__vib = []; }); await probar.getByRole('button', { name: nombre, exact: true }).click(); await p.waitForTimeout(150); const v = await p.evaluate(() => window.__vib); return JSON.stringify(v[v.length - 1]); };
  const normal = { hecho: await toque('Hecho'), no: await toque('No'), celebrar: await toque('Celebrar') };
  check(normal.hecho === '14' && normal.no === '[6,50,6]' && normal.celebrar === '[18,50,18,50,70]', `(611) cada palabra da su toque de siempre (${JSON.stringify(normal)})`);
  await grupo.getByRole('button', { name: 'Marcado', exact: true }).click();
  check(await hasta(async () => (await elegida()) === 'Marcado') && await p.evaluate(() => JSON.parse(localStorage.getItem('fbe-ajustes')).tacto) === 'marcado', '(610) al elegir «Marcado», queda elegido y guardado en el móvil');
  const marcado = { hecho: await toque('Hecho'), no: await toque('No') };
  check(marcado.hecho === '22' && marcado.no === '[10,50,10]', `(610) en marcado, cada golpe dura más y las pausas son las mismas (${JSON.stringify(marcado)})`);
  await grupo.getByRole('button', { name: 'Suave', exact: true }).click();
  await hasta(async () => (await elegida()) === 'Suave');
  const suave = { hecho: await toque('Hecho'), no: await toque('No') };
  check(suave.hecho === '8' && suave.no === '[4,50,4]', `(610) en suave, más corto (${JSON.stringify(suave)})`);
  await grupo.getByRole('button', { name: 'Suave', exact: true }).click();
  check((await elegida()) === 'Suave', '(610) tocar la que ya está elegida no la quita');
  await grupo.getByRole('button', { name: 'Normal', exact: true }).click();
  const ancho = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const caben = await probar.locator('button').evaluateAll((bs) => bs.every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth && r.height >= 44; }));
  check(ancho && caben, '(611) los cinco botones caben a 390 px, con 44 px de alto');
  // con «Vibración al tocar» apagada, ni intensidad ni prueba
  await hoja.locator('#aj-hapticos').click();
  check(await hasta(async () => await hoja.getByRole('group', { name: 'Intensidad del tacto' }).count() === 0 && await hoja.getByRole('group', { name: 'Probar el tacto' }).count() === 0), '(610 y 611) con «Vibración al tocar» apagada, no salen');
  await hoja.locator('#aj-hapticos').click();
  check(errores.length === 0, `sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
  await ctx.close();
}
