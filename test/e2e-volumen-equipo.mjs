// (4/12/2026, capítulo de volumen, FBE Equipo, puntos 11, 15 y 16) En las demos. Lo llama e2e.test.mjs y se puede lanzar
// suelto (npm run build && node test/e2e-volumen-equipo.mjs).
//   · Pelayo, en el editor del programa de Ana: «Especializar un músculo» en las series por músculo (un músculo, 30 %,
//     6 semanas), con su frase; queda apuntado, se ve en el editor y en su ficha;
//   · con 31 series en un ejercicio, al publicar: «más de 30 series a la semana»;
//   · el día que termina la especialización: «Hoy termina…» y «Hecho»;
//   · en la demo de FBE Esencial, «Las rutinas, músculo a músculo»: el informe del catálogo;
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarVolumenEquipo({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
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

  const NOTA_LENTO = 'Baja en tres segundos las dos últimas repeticiones de cada serie.';
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  const aPrograma = async () => {
    await p.goto(`${base}/?demo`);
    // (la portada tarda un momento en irse: se espera a que salga la entrada o la app ya abierta)
    await Promise.race([p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor({ timeout: 20000 }).catch(() => {}), p.locator('nav.tabs').waitFor({ timeout: 20000 }).catch(() => {})]);
    if (await p.getByRole('heading', { name: 'Entra en tu cuenta' }).isVisible().catch(() => false)) await p.getByRole('button', { name: /Pelayo/ }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos();
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: /Programa/ }).first().click();
    await p.locator('.semanas-tabs').waitFor();
    await p.locator('section.editor-sesion').first().waitFor();
  };
  const filasArbol = () => p.evaluate(async () => (await window.__fbeDemo.select('esencial_arbol', {})).filter((x) => String(x.clave).startsWith('especial:')));
  try {
    p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await aPrograma();
    // ---------------------------------------------------------------- «Especializar un músculo»
    const bloque = p.locator('[data-especializar]');
    const abrir = bloque.locator('[data-especializar-abrir]');
    const sale = await abrir.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    check(sale && (await abrir.textContent()).trim() === 'Especializar un músculo', 'en las series por músculo del editor, «Especializar un músculo»');
    if (!sale) throw new Error('no sale «Especializar un músculo» en el editor');
    await abrir.scrollIntoViewIfNeeded();
    await abrir.click();
    const hoja = p.locator('[data-especializar-hoja]');
    await hoja.waitFor();
    const musculos = await hoja.locator('button[data-g]').evaluateAll((xs) => xs.map((x) => [x.dataset.g, x.textContent.trim()]));
    check(musculos.length >= 3, `la hoja ofrece los músculos con series esta semana [${musculos.map(([, t]) => t).join(', ')}]`);
    const [g, nombreG] = musculos[0];
    await hoja.locator(`button[data-g="${g}"]`).click();
    await hoja.locator('.segmentos button[data-v="30"]').click();
    await hoja.locator('#esp-semanas').selectOption('6');
    const plan = hoja.locator(`[data-especial-plan="${g}"]`);
    await plan.waitFor({ timeout: 5000 }).catch(() => {});
    const tPlan = (await plan.textContent().catch(() => '')).trim();
    const m = tPlan.match(/^Especializar (.+): de ([\d,]+) a ([\d,]+) series durante 6 semanas\. Vuelve a ([\d,]+) la semana del \d+ [a-zé]+\.$/);
    check(!!m && m[1] === nombreG.toLowerCase() && m[2] === m[4] && Number(m[3].replace(',', '.')) > Number(m[2].replace(',', '.')), `al elegir músculo, 30 % y 6 semanas, la frase del plan [${tPlan}]`);
    await revisar('la hoja de especializar');
    await foto('especializar-hoja');
    await hoja.getByRole('button', { name: 'Apuntar', exact: true }).click();
    const linea = bloque.locator(`[data-especial="${g}"]`);
    const puesta = await linea.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
    check(puesta && (await linea.locator('span').first().textContent()).trim() === tPlan, 'queda apuntada y se ve en el editor, con la misma frase');
    let filas0 = await filasArbol();
    check(filas0.length === 1 && filas0[0].clave === `especial:${g}` && filas0[0].valor.pct === 30 && filas0[0].valor.semanas === 6 && filas0[0].valor.objetivo > filas0[0].valor.antes, `se guarda en lo que la app recuerda de Ana [${filas0.map((x) => x.clave).join()}]`);
    await bloque.scrollIntoViewIfNeeded();
    await revisar('el editor con la especialización');
    // ---------------------------------------------------------------- «Antes de publicar»: más de 30 series
    const total = await filas().count();
    // (la base admite hasta 20 series por ejercicio: se suben todos los de la sesión, y así algún músculo pasa de 30)
    const celdaDe = (i) => fila(i).locator('td[data-col="Series"] input').first();
    const antesDe = [];
    for (let i = 0; i < total; i++) {
      antesDe.push(await celdaDe(i).inputValue());
      await celdaDe(i).fill('20');
      await celdaDe(i).dispatchEvent('change');
      await guardado();
    }
    await p.getByRole('button', { name: 'Publicar al atleta' }).click();
    const rev = p.getByRole('dialog').last();
    const conRev = await rev.locator('.lista-avisos li').first().waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
    const tr = conRev ? (await rev.textContent()).replace(/\s+/g, ' ') : '';
    check(conRev && /: más de 30 series a la semana\./.test(tr), `con 20 series en cada ejercicio de la sesión (${total}), al publicar avisa del músculo que pasa de 30 [${(tr.match(/[^.:]*: más de 30 series a la semana\./) || [tr.slice(0, 200)])[0]}]`);
    await revisar('antes de publicar, con un aviso de volumen');
    if (conRev) { await rev.getByRole('button', { name: 'Volver al editor' }).click(); await hay(p.getByRole('dialog'), 0); }
    for (let i = 0; i < total; i++) { await celdaDe(i).fill(antesDe[i] || '3'); await celdaDe(i).dispatchEvent('change'); await guardado(); }
    // ---------------------------------------------------------------- en su ficha
    await p.getByRole('tab', { name: /Seguimiento/ }).first().click();
    const enFicha = p.locator('[data-especiales-ficha]');
    const seVe = await enFicha.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    check(seVe && (await enFicha.textContent()).includes(tPlan), 'y en su ficha, bajo «Volumen objetivo»');
    if (seVe) { await enFicha.scrollIntoViewIfNeeded(); await revisar('la ficha con la especialización'); }
    // ---------------------------------------------------------------- el día que termina
    const hoy = await p.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
    await p.evaluate(async ({ fila: f, hoy: h }) => {
      const atras = new Date(`${h}T12:00:00Z`); atras.setUTCDate(atras.getUTCDate() - 42);
      await window.__fbeDemo.update('esencial_arbol', { valor: { ...f.valor, desde: atras.toISOString().slice(0, 10), hasta: h } }, { eq: { atleta_id: f.atleta_id, clave: f.clave } });
    }, { fila: filas0[0], hoy });
    // la demo guarda en el navegador un momento después: se espera antes de recargar
    await hasta(async () => (await p.evaluate((h0) => (JSON.parse(localStorage.getItem('fbe-demo-v2') || '{}').esencial_arbol || []).some((x) => String(x.clave).startsWith('especial:') && x.valor?.hasta === h0), hoy)));
    await p.waitForTimeout(300);
    await aPrograma();
    const fin = p.locator(`[data-especial-fin="${g}"]`);
    const termina = await fin.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    const tFin = termina ? (await fin.locator('span').first().textContent()).trim() : '';
    check(termina && tFin === `Hoy termina la especialización de ${nombreG.toLowerCase()} de Ana: toca volver a ${m ? m[2] : '?'} series.`, `el día de volver, el editor lo dice [${tFin}]`);
    if (termina) {
      await fin.scrollIntoViewIfNeeded();
      await revisar('el editor el día que termina la especialización');
      await fin.getByRole('button', { name: 'Hecho', exact: true }).click();
      const quitada = await hasta(async () => (await filasArbol()).length === 0);
      check(quitada && await hay(p.locator(`[data-especial-fin="${g}"]`), 0), '«Hecho»: se quita');
    }
    // ---------------------------------------------------------------- el informe del catálogo (demo de FBE Esencial)
    await p.goto(`${base}/?demo=esencial`);
    await Promise.race([p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor({ timeout: 20000 }).catch(() => {}), p.locator('nav.tabs').waitFor({ timeout: 20000 }).catch(() => {})]);
    // (en esta demo «Pelayo» sale también en la ficha de Clara: se entra por la cuenta de coach, la última de la lista)
    if (await p.getByRole('heading', { name: 'Entra en tu cuenta' }).isVisible().catch(() => false)) await p.locator('button', { hasText: 'Panel de atletas' }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos();
    const seccion = p.locator('[data-catalogo-volumen]');
    // (va dentro del desplegable de quienes van por su cuenta: se abre si está plegado)
    await seccion.waitFor({ state: 'attached', timeout: 20000 }).catch(() => {});
    const plegado = p.locator('details:not([open])', { has: seccion }).first();
    if (await plegado.count()) await plegado.locator('summary').first().click();
    const hayInforme = await seccion.waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
    check(hayInforme, `en Atletas, con quienes van por su cuenta: «Las rutinas, músculo a músculo»${hayInforme ? '' : ` [en la página: ${await seccion.count()} · desplegables: ${await p.locator('details').count()} · ${((await p.locator('main, #app, body').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 300)}]`}`);
    if (hayInforme) {
      await seccion.scrollIntoViewIfNeeded();
      await seccion.getByRole('button', { name: 'Ver el informe' }).click();
      const inf = p.locator('[data-catalogo-informe]');
      const abierto = await inf.waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
      const resumen = abierto ? (await inf.locator('strong').first().textContent()).trim() : '';
      check(abierto && /^(\d+ de \d+ rutinas? tienen? algo que mirar: series por encima de lo habitual para su nivel, un reparto apretado, repeticiones fuera de lo habitual, descansos cortos o técnicas fuera de sitio\.|Las \d+ rutinas están dentro de lo habitual para su nivel, bien repartidas, con repeticiones y descansos habituales\.)$/.test(resumen), `el informe, con su resumen [${resumen}]`);
      if (abierto) {
        const todas = inf.getByRole('button', { name: /^Ver todas/ });
        if (await todas.count()) await todas.click();
        const rutinas = inf.locator('[data-rutina]');
        await rutinas.first().waitFor({ timeout: 8000 }).catch(() => {});
        check((await rutinas.count()) >= 1 && (await rutinas.first().locator('.vol-chip').count()) >= 3 && /Nivel: (principiante|intermedio|avanzado)/.test(await rutinas.first().textContent()) && /Cada músculo, .+ por semana; como mucho, .+ en un día\./.test(await rutinas.first().locator('[data-rutina-reparto]').textContent().catch(() => '')), `cada rutina, con su nivel, sus series por músculo y su reparto [${await rutinas.count()} rutinas]`);
        await revisar('el informe del catálogo');
        await p.emulateMedia({ colorScheme: 'dark' });
        await revisar('el informe del catálogo, en oscuro');
        await p.emulateMedia({ colorScheme: 'light' });
      }
    }
    await ctx.close();
  } catch (e) {
    if (capturas && p) await p.screenshot({ path: `${capturas}/volumen-equipo-parado.png` }).catch(() => {});
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
    await ctx.close().catch(() => {});
  }
  check(errores.length === 0, `volumen en FBE Equipo: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4183);
  const navegador = await chromium.launch();
  console.log('Volumen en FBE Equipo');
  await probarVolumenEquipo({ navegador, check, base: 'http://localhost:4183', capturas: process.env.FBE_CAPTURAS || null });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
