// (1/1/2027) «Borradores de todos» en la revisión semanal del coach, en la demo: se preparan de una vez, se abre uno, se publica y pasa
// a «Publicadas». Lo llama e2e.test.mjs.
import { createRequire } from 'node:module';
import { devices } from 'playwright';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarBorradoresTodos({ navegador, check, base = 'http://localhost:4174', captura = null }) {
  const errores = [];
  const ctx = await navegador.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errores.push(m.text()); });
  const cerrar = async () => {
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
  const limpio = async (paso) => {
    const v = p.viewportSize().width, ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > v) errores.push(`${paso}: se desborda (${ancho} > ${v})`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }, rules: { region: { enabled: false } } }))
      .violations.map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
  };
  const entrar = async () => { await p.goto(`${base}/?demo`); const b = p.getByRole('button', { name: /Pelayo/ }).first(); await p.locator('nav.tabs').or(b).first().waitFor(); if (await b.count() && !(await p.locator('nav.tabs').count())) await b.click(); await p.locator('nav.tabs').waitFor(); await cerrar(); };
  const irRevision = async () => { await p.locator('nav.tabs .tab', { hasText: 'Revisión semanal' }).first().click(); await p.locator('.revision .revision-progreso').waitFor(); };
  try {
    await entrar();
    await p.waitForTimeout(400);
    // Como los bloques de verdad: la semana que viene, creada y vacía. Ana ha terminado la suya; a Rubén le queda una sesión
    const preparado = await p.evaluate(() => {
      const db = JSON.parse(localStorage.getItem('fbe-demo-v2'));
      const de = (re) => {
        const a = db.atletas.find((x) => re.test(x.nombre)), bloques = new Set(db.bloques.filter((x) => x.atleta_id === a.id && !x.es_plantilla).map((x) => x.id));
        const w = db.semanas.filter((x) => bloques.has(x.bloque_id)), hoy = new Date(), d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - ((hoy.getDay() + 6) % 7));
        const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`, lunes = iso(d), prox = iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7));
        return { a, esta: w.find((x) => x.fecha_inicio === lunes), prox: w.find((x) => x.fecha_inicio === prox) };
      };
      const ana = de(/^Ana/), ruben = de(/^Rub/);
      for (const x of [ana, ruben]) {
        const fuera = new Set(db.sesiones.filter((s) => s.semana_id === x.prox.id).map((s) => s.id));
        db.sesiones = db.sesiones.filter((s) => !fuera.has(s.id)); db.sesion_ejercicios = db.sesion_ejercicios.filter((s) => !fuera.has(s.sesion_id));
        x.prox.programacion = 'en_programacion';
      }
      const suyas = (x) => db.sesiones.filter((s) => s.semana_id === x.esta.id && (s.tipo || 'fuerza') === 'fuerza');
      for (const s of suyas(ana)) { s.completada = true; s.fecha_realizada ||= x_hoy(); }
      function x_hoy() { return new Date().toISOString().slice(0, 10); }
      suyas(ruben).forEach((s, i, xs) => { s.completada = i < xs.length - 1; if (!s.completada) s.fecha_realizada = null; });
      localStorage.setItem('fbe-demo-v2', JSON.stringify(db));
      return { numero: ana.prox.numero, sesiones: suyas(ana).length };
    });
    await entrar(); await irRevision();
    const boton = p.locator('[data-borradores-todos]');
    check(/^Borradores de todos \(\d+\)$/.test((await boton.innerText()).trim()), 'en la revisión semanal, «Borradores de todos» con a cuántos les falta la semana');
    await boton.click();
    const caja = p.locator('.rev-borradores');
    await p.locator('.rev-borrador').first().waitFor();
    check(/^Borradores del \d/.test((await caja.locator('h2').innerText()).trim()) && /Nadie ve nada hasta que la publiques tú/.test(await caja.innerText()), 'dice de qué semana son y que nadie ve nada hasta publicarla');
    const fila = (re) => p.locator('.rev-borrador', { hasText: re });
    check(/Lleva \d de \d sesiones/.test(await fila(/Rubén/).innerText()) && await fila(/Rubén/).getByRole('button', { name: /Prepararlo ya/ }).count() === 1, 'a quien no ha terminado la semana no se le prepara solo');
    await limpio('borradores');
    await caja.getByRole('checkbox').check();
    await caja.locator('[data-preparar-todos]').click();
    await p.locator('.rev-borrador[data-estado="borrador"]', { hasText: /^Ana/ }).waitFor({ timeout: 15000 });
    check(/en \d/.test(await fila(/^Ana/).innerText()) && await p.locator('[data-preparar-todos]').count() === 0, `el de Ana, preparado, con lo que le cambia [${(await fila(/^Ana/).locator('.peq').first().innerText()).trim()}]`);
    await p.waitForTimeout(400);
    const guardado = await p.evaluate((n) => { const db = JSON.parse(localStorage.getItem('fbe-demo-v2')); const a = db.atletas.find((x) => /^Ana/.test(x.nombre)); const w = db.semanas.find((x) => x.numero === n && x.propuesta_motor && db.bloques.some((y) => y.id === x.bloque_id && y.atleta_id === a.id)); return w ? { programacion: w.programacion, nota: w.nota_coach, sesiones: db.sesiones.filter((s) => s.semana_id === w.id).length } : null; }, preparado.numero);
    check(guardado?.programacion === 'en_programacion' && guardado.sesiones >= preparado.sesiones && /semana/i.test(guardado.nota || ''), 'en borrador (sin publicar), con sus sesiones y la nota que se ha pedido');
    if (captura) await p.screenshot({ path: `${captura}-listos.png`, fullPage: true });
    await p.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' }); await p.setViewportSize({ width: 360, height: 740 }); await p.waitForTimeout(300);
    await limpio('borradores-360-oscuro');
    if (captura) await p.screenshot({ path: `${captura}-oscuro.png`, fullPage: true });
    await p.emulateMedia({ colorScheme: null, reducedMotion: null }); await p.setViewportSize({ width: 390, height: 844 });
    await fila(/^Ana/).getByRole('button', { name: /^Abrir la semana de Ana/ }).click();
    const hoja = p.getByRole('dialog').last();
    await hoja.locator('.rev-editor .semanas-tabs').waitFor();
    check(new RegExp(`Semana ${preparado.numero}|S${preparado.numero}\\b`).test(await hoja.innerText()), 'al abrirla, el editor está en esa semana');
    if (captura) await p.screenshot({ path: `${captura}-editor.png` });
    await hoja.getByRole('button', { name: /^Publicar/ }).first().click();
    const igual = p.getByRole('button', { name: 'Publicar igual' });
    await igual.or(p.locator('.toast', { hasText: 'publicada' })).first().waitFor();
    if (await igual.count()) await igual.click();
    await p.locator('.toast', { hasText: 'publicada' }).first().waitFor();
    await p.getByRole('dialog').last().getByRole('button', { name: 'Cerrar', exact: true }).first().click();
    await p.locator('.rev-borrador[data-estado="publicada"]', { hasText: /^Ana/ }).waitFor({ timeout: 10000 });
    check(true, 'y al publicarla pasa a «Publicadas»');
    await p.getByRole('button', { name: 'Volver a la revisión' }).click();
    await p.locator('.revision .revision-progreso').waitFor();
    check(errores.length === 0, `sin errores${errores.length ? `: ${errores.join(' · ')}` : ''}`);
  } finally { await ctx.close(); }
}
