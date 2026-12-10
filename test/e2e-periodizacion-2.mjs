// (4/12/2026, capítulo de periodización, entrega 2) En la demo de FBE Equipo, a 1280 px. Lo llama e2e.test.mjs y se puede
// lanzar suelto (npm run build && node test/e2e-periodizacion-2.mjs).
//   · Pelayo, en el editor de Ana: «Preparar las siguientes» con «Repeticiones a la baja» (bajo «Para avanzados»): así
//     quedaría cada semana (8, 6, 4…) y «Acabar en descarga»; sin crear nada;
//   · «Programar según FBE»: «N semanas sin descarga»;
//   · (entrega 3) el plan del año en Programa: vacío con su imagen, los siete planes, «Fuerza y músculo» con sus cuatro fases
//     y la fecha clave («Faltan N semanas para el campeonato.»); Ana lo ve en «Tu bloque» («Tu plan», sin las notas);
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarPeriodizacion2({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  let p = null;
  const hay = async (loc, n, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await loc.count() === n) return true; await p.waitForTimeout(100); } return (await loc.count()) === n; };
  const hasta = async (fn, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(120); } return !!(await fn().catch(() => false)); };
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
  async function abrir(ctx) {
    p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Pelayo/ }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos();
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: /Programa/ }).first().click();
    await p.locator('.semanas-tabs').waitFor();
    await p.locator('section.editor-sesion').first().waitFor();
  }
  const sesion = () => p.locator('section.editor-sesion').first();
  const filas = () => sesion().locator('table.tabla-pauta > tbody > tr[data-fila]');
  const fila = (i) => filas().nth(i);
  const nombreDe = async (i) => (await fila(i).locator('.btn-ejercicio').textContent()).trim();
  const guardado = () => hasta(async () => (await p.locator('.guardado').first().textContent()).trim() === 'Guardado');
  const deshacer = () => p.getByRole('button', { name: 'Deshacer', exact: true });
  const kg = (i) => fila(i).locator('td[data-col="Kilos"] input');

  const sesiones = () => p.locator('section.editor-sesion');
  const menu = (loc, valor) => loc.selectOption(valor);
  const mas = (i) => fila(i).locator('select.mas-ejercicio');
  const semanaTab = (n) => p.locator('.semanas-tabs button', { hasText: new RegExp(`^S${n}`) }).first();
  const rehacer = () => p.getByRole('button', { name: 'Rehacer', exact: true });

  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-ES', bypassCSP: true });
  try {
    await abrir(ctx);
    await p.getByRole('button', { name: 'Preparar las siguientes' }).click();
    const hoja = p.getByRole('dialog', { name: /^Preparar desde la semana/ });
    await hoja.waitFor();
    const grupo = hoja.getByRole('group', { name: 'Progresión' });
    const avz = hoja.getByRole('group', { name: 'Para avanzados' });
    check(await grupo.getByRole('button', { name: 'Subir kilos' }).count() === 1 && await grupo.getByRole('button', { name: 'RPE progresivo' }).count() === 1 && await grupo.getByRole('button', { name: 'Una serie más' }).count() === 1
      && await avz.getByRole('button').count() === 3, 'el bloque de un toque: tres progresiones y, «Para avanzados», otras tres');
    await hoja.getByRole('group', { name: 'Cuántas semanas' }).getByRole('button', { name: '4' }).click();
    await avz.getByRole('button', { name: 'Repeticiones a la baja' }).click();
    const ej = ((await hoja.locator('.lista-ejemplo').textContent().catch(() => '')) || '').replace(/\s+/g, ' ');
    check(/× 8( |$)/.test(ej) && /× 6( |$)/.test(ej) && /× 4( |$)/.test(ej) && /× 3( |$)/.test(ej) || /× 14/.test(ej), `«Repeticiones a la baja»: así quedaría cada semana («${ej.slice(0, 140)}»)`);
    check(await hoja.getByLabel('Acabar en descarga').count() === 1, 'con «Acabar en descarga»');
    await revisar('el bloque de un toque');
    await p.keyboard.press('Escape');
    await hay(p.getByRole('dialog'), 0);
    if (await p.getByRole('button', { name: 'Programar según FBE', exact: true }).count()) {
      await p.getByRole('button', { name: 'Programar según FBE', exact: true }).click();
      const fbe = p.getByRole('dialog').last();
      await fbe.locator('.carga-sug').first().waitFor({ timeout: 15000 }).catch(() => {});
      const sd = fbe.locator('[data-sin-descarga]');
      const t = (await sd.count()) ? ((await sd.first().textContent()) || '').trim() : '';
      check(/^\d+ semanas? sin descarga\./.test(t), `«Programar según FBE»: «${t}»`);
      await revisar('Programar según FBE, las semanas sin descarga');
      await p.keyboard.press('Escape');
    } else check(true, '(esta semana de la demo no tiene «Programar según FBE»: la cuenta se prueba en test/periodizacion-equipo.test.mjs)');

    // (entrega 3) el plan del año, arriba en Programa: vacío, con su imagen; «Empezar con un plan» y la fecha clave
    const plan = p.locator('[data-plan-anual]');
    check(await plan.waitFor({ timeout: 10000 }).then(() => true).catch(() => false) && (await plan.locator('img').count()) === 1
      && await plan.getByRole('button', { name: 'Empezar con un plan' }).count() === 1, 'en Programa, «Plan del año»: vacío, con su imagen y «Empezar con un plan»');
    await plan.getByRole('button', { name: 'Empezar con un plan' }).click();
    const hp = p.getByRole('dialog', { name: 'Empezar con un plan' });
    await hp.waitFor();
    check((await hp.locator('#pp-plan option').allTextContents()).join(' | ') === 'Físico, con una fecha | Fuerza máxima, con una fecha | Fuerza y músculo | Músculo y resistencia | Un grupo rezagado | Una fecha a seis meses | Una temporada con menos tiempo',
      'los siete planes de partida');
    await hp.locator('#pp-plan').selectOption('fuerza-musculo');
    check(await hp.locator('.plan-previa .plan-fase').count() === 4, '«Fuerza y músculo»: así quedarían sus cuatro fases, con sus fechas y sus notas');
    await revisar('los siete planes');
    await hp.getByRole('button', { name: 'Crear las fases' }).click();
    await hay(p.getByRole('dialog', { name: 'Empezar con un plan' }), 0);
    check(await hay(plan.locator('.plan-fase'), 4), 'creado: sus cuatro fases en el plan del año');
    await plan.getByRole('button', { name: 'Fecha clave' }).click();
    const hc = p.getByRole('dialog', { name: 'Fecha clave' });
    await hc.waitFor();
    const en = new Date(Date.now() + 70 * 864e5).toISOString().slice(0, 10);
    await hc.locator('#pc-fecha').fill(en);
    await hc.locator('#pc-que').fill('el campeonato');
    await hc.getByRole('button', { name: 'Guardar', exact: true }).click();
    const fl = plan.locator('[data-plan-faltan]');
    check(await fl.waitFor({ timeout: 8000 }).then(() => true).catch(() => false) && /^Faltan (9|10|11) semanas para el campeonato\./.test(((await fl.textContent()) || '').trim()), `«Faltan N semanas para el campeonato.» («${((await fl.textContent().catch(() => '')) || '').trim()}»)`);
    await revisar('el plan del año');
    await foto('plan-anual');

    // (decisión E) Ana lo ve en «Tu bloque»: «Tu plan», sus fases sin las notas y su fecha clave
    await p.waitForFunction(() => /plan_fecha_clave/.test(localStorage.getItem('fbe-demo-v2') || ''), null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(600);
    await p.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Ana López/ }).first().click();
    const cod = p.getByLabel('Código', { exact: true });
    await Promise.race([cod.waitFor({ timeout: 8000 }).catch(() => {}), p.locator('nav.tabs').waitFor({ timeout: 30000 })]);
    if (await cod.isVisible().catch(() => false)) { await cod.fill('123456'); await p.getByRole('button', { name: 'Entrar' }).click(); }
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.waitForTimeout(800);
    await cerrarDialogos();
    // («Tu bloque» va dentro de «Esta semana», que en Hoy puede estar plegada)
    const plSem = p.locator('details[data-plegable="semana"]');
    await plSem.waitFor({ state: 'attached', timeout: 15000 }).catch(() => {});
    if (await plSem.count() && !(await plSem.evaluate((d) => d.open))) await plSem.locator('summary').click();
    await p.getByRole('button', { name: 'Tu bloque', exact: true }).click();
    const hb = p.getByRole('dialog').filter({ has: p.locator('.bloque-semanas') });
    await hb.locator('.bloque-semanas').waitFor({ timeout: 15000 });
    const tp = hb.locator('[data-tu-plan]');
    const conPlan = await tp.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
    const tt = conPlan ? ((await tp.innerText()) || '') : '';
    check(conPlan && /Tu plan/.test(tt) && (await tp.locator('.plan-fase').count()) === 4 && /Fecha clave: el campeonato, el \d+\/\d+/.test(tt) && !/Repeticiones medias y altas/.test(tt),
      `Ana, en «Tu bloque»: «Tu plan» con sus cuatro fases y la fecha clave, sin las notas del coach («${tt.split('\n').slice(0, 3).join(' / ')}»)`);
    await revisar('«Tu plan» del atleta');
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  await ctx.close().catch(() => {});
  check(errores.length === 0, `periodización en FBE Equipo: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4182);
  const navegador = await chromium.launch();
  await probarPeriodizacion2({ navegador, check, base: 'http://localhost:4182' });
  await navegador.close();
  srv.close();
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  process.exit(fallos ? 1 : 0);
}
