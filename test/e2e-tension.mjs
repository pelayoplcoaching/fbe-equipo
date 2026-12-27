// (27/12/2026) «Tu tensión y tus analíticas», en la demo: Ana lo empieza en Progreso › Cuerpo (con su permiso y sin que lo vea su coach),
// apunta la tensión (con su errata cazada), una analítica y saca la hoja en PDF; Pelayo no ve nada hasta que ella lo enciende; y al
// retirarlo se borra todo. Y en FBE Esencial, igual, con «Pelayo» en vez de «tu coach».
//   Dentro de e2e.test.mjs:  const { probarTension } = await import('./e2e-tension.mjs'); await probarTension({ navegador, check });
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarTension({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  let p = null;
  const hasta = async (fn, ms = 12000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(120); } return !!(await fn().catch(() => false)); };
  const foto = async (nombre) => { if (capturas) await p.screenshot({ path: `${capturas}/${nombre}.png` }); };
  async function revisar(paso) {
    const vista = p.viewportSize()?.width || 1280;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    await p.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 1500)),
    ]));
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
  }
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
      await p.waitForTimeout(250);
    }
  };
  const escuchar = () => {
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  };
  const seccion = () => p.locator('section[data-tension]').first();
  const aCuerpo = async () => {
    await p.locator('nav.tabs button, nav.tabs a').filter({ hasText: 'Progreso' }).first().click();
    await p.getByRole('tab', { name: 'Cuerpo' }).click();
    await seccion().waitFor({ timeout: 20000 });
    await seccion().scrollIntoViewIfNeeded();
  };

  // ---------------------------------------------------------------- Ana, en el móvil
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, acceptDownloads: true });
  p = await ctx.newPage(); escuchar();
  await p.goto(`${base}/?demo`);
  await p.getByRole('button', { name: /Ana/ }).first().click();
  await p.locator('nav.tabs').waitFor();
  await cerrarDialogos();
  await aCuerpo();
  const s = seccion();
  check((await s.getAttribute('data-tension')) === 'no' && !(await s.getByRole('button', { name: 'Tensión', exact: true }).count()), 'en Progreso › Cuerpo, solo «Empezar» hasta que da su permiso');
  check((await s.locator('img[data-imagen=esencial-tension-analiticas]').count()) === 1, 'con su imagen en la tarjeta');
  await s.getByRole('button', { name: 'Empezar' }).click();
  let h = p.locator('[data-tya=empezar]');
  await h.waitFor();
  check(!(await h.getByRole('switch').isChecked()) && (await h.getByRole('button', { name: 'Activar' }).isDisabled()) && /No mira si está bien o mal/.test(await h.innerText()), 'de entrada no lo ve su coach, y sin marcar el permiso no se activa');
  await revisar('empezar');
  await h.getByRole('checkbox', { name: /Doy mi consentimiento/ }).check();
  await h.getByRole('button', { name: 'Activar' }).click();
  await hasta(async () => (await s.getAttribute('data-tension')) === 'si');

  await s.getByRole('button', { name: 'Tensión', exact: true }).click();
  h = p.locator('[data-tya=toma]');
  check(await hasta(async () => (await h.locator('img[data-imagen=esencial-tension-toma]').count()) === 1), 'la primera toma, con la imagen del tensiómetro');
  await h.getByLabel('Alta').fill('12'); await h.getByLabel('Baja').fill('8');
  await h.getByRole('button', { name: 'Guardar' }).click();
  check(/120 y 80/.test(await h.getByRole('alert').innerText()), '«12 y 8» se caza: en mmHg es 120 y 80');
  await h.getByLabel('Alta').fill('128'); await h.getByLabel('Baja').fill('79'); await h.getByLabel('Pulso').fill('61');
  await revisar('apuntar la tensión');
  await h.getByRole('button', { name: 'Guardar' }).click();
  await h.waitFor({ state: 'detached' });
  check(await hasta(async () => /128\/79/.test(await s.innerText()) && (await s.locator('.tya-toma').count()) === 1 && (await s.locator('.tya-ses').count()) >= 12), 'sale en la lista y en la gráfica, con sus sesiones de cada semana debajo');
  await s.getByRole('button', { name: 'Tensión', exact: true }).click();
  await h.getByLabel('Alta').waitFor();
  check(!(await h.locator('img').count()), 'desde la segunda, sin imagen: las casillas, a mano');
  await p.keyboard.press('Escape');
  await h.waitFor({ state: 'detached' });

  await s.getByRole('button', { name: 'Analítica', exact: true }).click();
  h = p.locator('[data-tya=analitica]');
  await h.getByRole('button', { name: 'Azúcar' }).click();
  await h.getByRole('button', { name: 'Músculo' }).click();
  const val = h.locator('.tya-val');
  check((await val.count()) === 3 && (await val.first().getByLabel('Rango').inputValue()) === '', 'los grupos ponen los nombres y las unidades, nunca un rango');
  await val.nth(0).getByLabel('Resultado').fill('92'); await val.nth(0).getByLabel('Rango').fill('74-106');
  await val.nth(2).getByLabel('Resultado').fill('340');
  await revisar('apuntar una analítica');
  await foto('tension-analitica');
  await h.getByRole('button', { name: 'Guardar' }).click();
  await h.waitFor({ state: 'detached' });
  check(await hasta(async () => /Glucosa/.test(await s.innerText()) && /340 U\/L/.test(await s.innerText()) && /En las 2 semanas de antes/.test(await s.innerText()) && !/Hemoglobina/.test(await s.innerText())), 'con lo que entrenó antes, y sin lo que dejó vacío');
  await revisar('su tensión y sus analíticas');
  await foto('tension-seccion');

  await s.getByRole('button', { name: 'Hoja para tu médico' }).click();
  h = p.locator('[data-tya=hoja]');
  await h.getByLabel(/Tu nombre/).fill('Ana López');
  check(await hasta(async () => /Nombre: Ana López/.test(await h.locator('pre').innerText()) && /128\/79; pulso 61/.test(await h.locator('pre').innerText())), 'la hoja, con su nombre (que no se guarda)');
  await revisar('la hoja para su médico');
  const [bajada] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), h.getByRole('button', { name: 'Sacarla en PDF' }).click()]);
  const pdf = readFileSync(await bajada.path());
  check(/^hoja-medico-\d{4}-\d{2}-\d{2}\.pdf$/.test(bajada.suggestedFilename()) && pdf.subarray(0, 5).toString() === '%PDF-' && pdf.length > 40000, 'y sale en PDF');
  await cerrarDialogos();

  // ---------------------------------------------------------------- Pelayo, en la misma demo
  const entrarComo = async (quien) => { await p.getByRole('button', { name: quien }).first().click(); await p.locator('nav.tabs').waitFor(); await cerrarDialogos(); };
  const salir = async () => { await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/sesion$/.test(k)) localStorage.removeItem(k); }); await p.goto(`${base}/?demo`); await p.getByRole('button', { name: /Pelayo/ }).first().waitFor(); };
  const verFicha = async () => {
    await p.setViewportSize({ width: 1280, height: 900 });
    await p.locator('nav.tabs button, nav.tabs a').filter({ hasText: 'Atletas' }).first().click().catch(() => {});
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: 'Seguimiento' }).first().click();
    await p.locator('#seg-a-progreso').waitFor({ timeout: 20000 });
    await p.waitForTimeout(1500);
  };
  await salir(); await entrarComo(/Pelayo/); await verFicha();
  check((await p.locator('[data-tension=coach]').count()) === 0, 'Pelayo no lo ve: ella no lo ha encendido');
  await salir(); await p.setViewportSize({ width: 390, height: 844 }); await entrarComo(/Ana/); await aCuerpo();
  await seccion().getByRole('button', { name: 'Quién lo ve' }).click();
  h = p.locator('[data-tya=quien]');
  await h.getByRole('switch', { name: /Que lo vea también tu coach/ }).check();
  check(await hasta(async () => /Lo ves solo tú y tu coach/.test(await h.innerText())), 'lo enciende en «Quién lo ve»');
  await revisar('quién lo ve');
  await cerrarDialogos();
  await salir(); await entrarComo(/Pelayo/); await verFicha();
  const c = p.locator('[data-tension=coach]');
  check(await hasta(async () => /128\/79/.test(await c.innerText()) && /puede apagarlo/.test(await c.innerText()) && /sus sesiones/.test(await c.innerText())) && !(await c.getByRole('button', { name: /Cambiar/ }).count()), 'y entonces sí, solo para mirar');
  await c.scrollIntoViewIfNeeded();
  await revisar('la ficha, con su tensión');
  await foto('tension-coach');
  await salir(); await p.setViewportSize({ width: 390, height: 844 }); await entrarComo(/Ana/); await aCuerpo();
  await seccion().getByRole('button', { name: 'Quién lo ve' }).click();
  h = p.locator('[data-tya=quien]');
  await h.getByRole('button', { name: /Retirar mi permiso/ }).click();
  check(/borran los 2 apuntes/.test(await h.innerText()), 'antes de borrar dice cuántos son');
  await h.getByRole('button', { name: 'Sí, borrarlo todo' }).click();
  check(await hasta(async () => (await seccion().getAttribute('data-tension')) === 'no'), 'y al retirarlo se queda como al principio');
  await ctx.close();

  // ---------------------------------------------------------------- FBE Esencial
  const c2 = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  p = await c2.newPage(); escuchar();
  await p.goto(`${base}/?demo=esencial&como=rosa`);
  await p.locator('nav.tabs').waitFor({ timeout: 20000 });
  await cerrarDialogos();
  await aCuerpo();
  await seccion().getByRole('button', { name: 'Empezar' }).click();
  h = p.locator('[data-tya=empezar]');
  await h.waitFor();
  check(/Que lo vea también Pelayo/.test(await h.innerText()), 'en FBE Esencial, igual, con «Pelayo»');
  await revisar('empezar, en FBE Esencial');
  await c2.close();
  check(errores.length === 0, `sin errores, desbordes ni fallos de accesibilidad${errores.length ? `:\n      ${errores.slice(0, 8).join('\n      ')}` : ''}`);
}
