// (24/12/2026) El directorio de máquinas, de punta a punta en la demo: Ana dice en su perfil cuál es la prensa de su gimnasio y abre desde ella
// un ejercicio; Pelayo lo ve en su ficha y, en la biblioteca, busca una máquina, ve qué se hace en ella y abre la ficha del ejercicio.
// Suelta: node test/e2e-maquinas.mjs [puerto], con dist/ ya construido.
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarMaquinas({ navegador, check, base = 'http://localhost:4174', capturas = process.env.FBE_CAPTURAS || null }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: capturas ? 2 : 1, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', bypassCSP: true });
  await ctx.clock.install({ time: new Date('2026-12-28T10:00:00+01:00') });
  await ctx.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  let n = 0;
  async function revisar(paso) {
    if (capturas) await p.screenshot({ path: `${capturas}/maquinas-${++n}-${paso.replace(/[^a-z0-9]+/gi, '-')}.png` }).catch(() => {});
    const vista = p.viewportSize().width, ancho = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('[role=dialog]')].map((x) => (x.scrollWidth > x.clientWidth ? 9999 : 0))));
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document.querySelector('[role=dialog]') || document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }, rules: { region: { enabled: false } } }))
      .violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((x) => x.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
  }
  const entrar = async (quien) => {
    await p.waitForTimeout(600);   // (la demo guarda lo suyo 150 ms después del último cambio)
    await p.goto(`${base}/?demo`);
    const cambiar = p.getByRole('button', { name: 'Cambiar de cuenta' }), persona = p.locator('button.persona', { hasText: quien });
    await cambiar.or(persona).first().waitFor({ timeout: 20000 });
    for (let i = 0; i < 8 && !(await persona.isVisible().catch(() => false)); i++) { await p.keyboard.press('Escape'); await cambiar.first().click({ timeout: 2500 }).catch(() => {}); await p.waitForTimeout(400); }
    await persona.click();
    await persona.waitFor({ state: 'detached', timeout: 15000 });
    await p.waitForTimeout(1500);
    for (let i = 0; i < 4 && (await p.locator('[role=dialog]').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); }
  };
  try {
    await entrar('Ana L');
    await p.evaluate(() => { location.hash = '#perfil'; }); const fila = p.locator('[data-fila="Abrir tu gimnasio"]');
    if (!(await fila.waitFor({ timeout: 6000 }).then(() => true, () => false))) { await p.getByRole('button', { name: /perfil/i }).first().click(); await fila.waitFor({ timeout: 8000 }); }
    await fila.click(); const g = p.getByRole('dialog').last();
    await g.getByRole('button', { name: /lo escribo yo$/ }).click(); await g.getByLabel('Cómo se llama').fill('Gimnasio de prueba'); await g.getByRole('button', { name: 'Guardar' }).click();
    await g.getByRole('button', { name: 'Hay de todo' }).click(); await g.getByRole('button', { name: 'Péndulo', exact: true }).click(); await g.getByRole('button', { name: 'Guardar', exact: true }).click();
    const casilla = (k) => p.locator(`[data-casilla="${k}"]`); await casilla('prensa').waitFor({ timeout: 8000 });
    check(await casilla('pendulo').count() === 0 && await casilla('hack').count() === 1 && await casilla('kettlebells').count() === 0, 'en «Tu gimnasio», las máquinas que ha marcado');
    await revisar('atleta-mio');
    await casilla('prensa').click(); const m = p.getByRole('dialog').last(); await m.getByRole('heading', { name: '¿Cuál es la de tu gimnasio?' }).waitFor({ timeout: 10000 }); await m.locator('.maq-ej').first().waitFor({ timeout: 10000 });
    check(/Prensa/.test(await m.locator('.maq-ejs').textContent()) && (await m.locator('.maq-fila').count()) > 40, 'al tocar la prensa: sus ejercicios y las de cada marca');
    await revisar('atleta-prensa');
    const abre = m.locator('.maq-ej').first(), ej = (await abre.locator('span').last().textContent()).trim(); await abre.click();
    await p.getByRole('dialog', { name: ej }).waitFor({ timeout: 10000 }); check(true, `desde la máquina abre la ficha del ejercicio [${ej}]`); await revisar('atleta-ejercicio');
    await p.keyboard.press('Escape'); await p.getByRole('dialog', { name: ej }).waitFor({ state: 'detached' });
    await m.getByRole('combobox', { name: 'Marca' }).selectOption('hammer'); await m.locator('[data-maq="hammer-plate-loaded-linear-leg-press"]').click();
    const web = await m.getByRole('link', { name: 'La página de Hammer Strength' }).getAttribute('href'); check(/^https:\/\/www\.lifefitness\.com\/.*linear-leg-press$/.test(web), 'cada modelo lleva a su página en la web de la marca'); check(await m.getByText('Foto: Hammer Strength').count() === 1, 'y, a quien entrena, también con su foto');
    check(/Sin discos pesa 53 kg\. Es el dato de Hammer Strength\./.test(await m.locator('[data-vacio]').textContent()), 'y lo que pesa sin discos, que es dato de la marca');
    await revisar('atleta-modelo');
    await m.getByRole('button', { name: 'Es la de mi gimnasio' }).click(); await p.locator('[data-casilla="prensa"]', { hasText: 'Hammer Strength Linear Leg Press. Sin discos, 53 kg' }).waitFor({ timeout: 8000 }); check(true, 'dice cuál es la suya y queda puesta, con lo que pesa sin discos');
    // (el material de cada ejercicio) desde la ficha de un ejercicio de máquina: las fotos de donde se hace, y la suya la primera
    await casilla('prensa').click(); const m2 = p.getByRole('dialog').last(); await m2.locator('.maq-ej').first().waitFor({ timeout: 10000 }); await m2.locator('.maq-ej').first().click();
    const fe = p.getByRole('dialog', { name: ej }); await fe.getByRole('tab', { name: 'Material' }).click(); await fe.locator('.mat-tuya').waitFor({ timeout: 10000 });
    check(/Hammer Strength.*Sin discos, 53 kg/.test(await fe.locator('.mat-fotos li').first().textContent()) && await fe.locator('.mat-fotos li').count() >= 5 && await fe.locator('.mat-fotos img').first().evaluate((i) => i.decode().then(() => i.naturalWidth > 0, () => false)), 'en «Material» de un ejercicio de máquina, las fotos de donde se hace; la de su gimnasio, la primera'); await revisar('atleta-material-maquina');
    await fe.locator('.mat-fotos button').nth(1).click(); await p.getByText(/^Foto: /).waitFor({ timeout: 8000 }); check(true, 'y se abren en grande'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await fe.waitFor({ state: 'detached' }); await p.keyboard.press('Escape');
    await g.getByRole('button', { name: 'Cambiar qué hay' }).click(); await g.getByRole('button', { name: 'Hack squat', exact: true }).click(); await g.getByRole('button', { name: 'Guardar', exact: true }).click();
    await p.locator('[data-casilla="prensa"]', { hasText: 'Hammer Strength' }).waitFor({ timeout: 8000 }); check(await casilla('hack').count() === 0, 'al cambiar lo que hay, la suya se queda');
    // (25/12/2026) «¿Qué máquina es esta?»: aquí, escribiendo lo que pone (la foto, solo en la app de iPhone)
    await g.getByRole('button', { name: '¿Qué máquina es esta?' }).click(); const qm = p.getByRole('dialog', { name: '¿Qué máquina es esta?' }); await qm.getByRole('searchbox').fill('technogym low row'); await qm.locator('.maq-fila').first().waitFor({ timeout: 10000 });
    check(await qm.getByRole('button', { name: 'Hacer una foto' }).count() === 0 && (await qm.locator('.maq-fila').allTextContents()).every((t) => /Row/.test(t)), 'escribe lo que pone en la máquina y salen las que pueden ser'); await revisar('atleta-que-maquina');
    await qm.locator('.maq-fila').first().click(); await p.getByRole('button', { name: 'Es la de mi gimnasio' }).click(); await p.locator('[data-casilla="remo_apoyo"]', { hasText: 'Technogym Low Row' }).waitFor({ timeout: 8000 }); check(true, 'y dice que es la de su gimnasio');
    await p.setViewportSize({ width: 320, height: 640 }); await p.evaluate(() => { document.documentElement.style.fontSize = '20.8px'; });
    await casilla('press').click(); await p.getByRole('dialog').last().locator('.maq-fila').first().waitFor({ timeout: 8000 }); await revisar('pequeno-atleta'); await p.keyboard.press('Escape');
    await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => { document.documentElement.style.fontSize = ''; });

    await entrar('Pelayo');
    await p.evaluate(() => { location.hash = '#atletas'; }); await p.getByText('Ana López').first().click(); await p.waitForTimeout(800);
    const pest = p.getByRole('tab', { name: 'Objetivos' }); if (await pest.count()) await pest.click(); else await p.getByRole('button', { name: 'Objetivos' }).first().click();
    const sec = p.getByRole('region', { name: 'Su gimnasio' }); await sec.getByRole('link', { name: 'Hammer Strength Linear Leg Press' }).waitFor({ timeout: 10000 }); check(true, 'a Pelayo, en la ficha de Ana, cuál es');
    await p.evaluate(() => { location.hash = '#biblioteca'; }); await p.getByRole('tab', { name: 'Máquinas' }).click(); await p.locator('.maq-tipo').first().waitFor({ timeout: 15000 });
    await p.waitForFunction(() => /ejercicio/.test(document.querySelector('.maq-tipo')?.textContent || ''), null, { timeout: 8000 });
    check((await p.locator('.maq-tipo').count()) > 50 && /1\.\d{3}/.test(await p.getByRole('combobox', { name: 'Marca' }).textContent()), 'en la biblioteca, las máquinas por tipo, con cuántos ejercicios tiene cada una');
    await revisar('coach-tipos');
    const q = p.getByRole('searchbox', { name: 'Buscar máquina' }); await q.fill('panatta hack'); const filas = p.locator('.maq-lista .maq-fila'); await filas.first().waitFor();
    check((await filas.allTextContents()).every((t) => /Panatta/.test(t)) && (await filas.allTextContents()).some((t) => /Super Hack Squat/.test(t)), 'busca por marca y nombre'); await revisar('coach-buscar');
    await q.fill('zzzz'); await p.getByText('Ninguna máquina coincide').waitFor(); await q.fill('hammer femoral'); check(/Leg Curl/.test(await filas.first().textContent()), 'y como se dice aquí: «femoral»');
    await filas.first().click(); const h = p.getByRole('dialog').last(); await h.locator('.maq-ej').first().waitFor(); await revisar('coach-modelo');
    const suyo = (await h.locator('.maq-ej').first().locator('span').last().textContent()).trim(); await h.locator('.maq-ej').first().click(); const ed = p.getByRole('dialog', { name: 'Editar ejercicio' }); await ed.waitFor({ timeout: 8000 });
    check((await ed.getByLabel('Nombre', { exact: true }).inputValue()) === suyo, `desde la máquina abre el ejercicio de su biblioteca [${suyo}]`);
    await p.keyboard.press('Escape'); await ed.waitFor({ state: 'detached' }); check(await h.locator('.maq-ej').count() > 0, 'y al cerrarlo sigue en la máquina'); await p.keyboard.press('Escape');
    await q.fill(''); await p.getByRole('combobox', { name: 'Marca' }).selectOption('technogym'); await p.locator('[data-tipo="hack"]').click(); await h.getByRole('heading', { name: 'Lo que se hace en ella' }).waitFor(); await h.locator('.maq-fila').first().waitFor(); await revisar('coach-tipo');
    const buena = (l) => l.evaluate((i) => i.decode().then(() => i.naturalWidth > 0, () => false));
    await h.getByRole('combobox', { name: 'Marca' }).selectOption('technogym'); const tg = h.locator('[data-maq="technogym-mg85"]'); check(await buena(tg.locator('.maq-mini-foto')), 'en la lista, el que tiene foto la enseña'); await revisar('coach-lista-foto');
    await tg.click(); await h.getByText('Foto: Technogym').waitFor(); check(await buena(h.locator('.maq-foto img')) && /hack-squat_MG85/.test(await h.getByRole('link', { name: 'La página de Technogym' }).getAttribute('href')), 'y al abrirlo, en grande, de quién es y su página'); await revisar('coach-foto'); await p.keyboard.press('Escape');
    // y en la biblioteca, al abrir un ejercicio: sus piezas, sus opciones y «nada»
    await p.getByRole('tab', { name: 'Ejercicios' }).click(); const busca = p.getByRole('searchbox').first(), abrir = async (nombre) => { await busca.fill(nombre); await p.locator('.fila-biblioteca', { hasText: nombre }).first().click(); const x = p.getByRole('dialog', { name: 'Editar ejercicio' }); await x.locator('.mat-sec').waitFor({ timeout: 10000 }); return x; };
    const piezas = (x) => x.locator('.mat-pieza').evaluateAll((xs) => xs.map((y) => y.dataset.pieza || y.dataset.maquina || y.dataset.tipo).join());
    const cerrar = async (x) => { await p.keyboard.press('Escape'); await x.waitFor({ state: 'detached' }); };
    let x = await abrir('Press banca'); check((await piezas(x)) === 'barra,discos,bancopress' && await buena(x.locator('.mat-img').first()), 'en su biblioteca, el material del press banca: barra, discos y banco con soportes'); await revisar('coach-material-barra'); await cerrar(x);
    x = await abrir('Curl predicador'); check(await x.locator('.mat-op').count() === 4 && /O en máquina/.test(await x.locator('.mat-sec').textContent()), 'con varias maneras de hacerlo, cada una con lo suyo'); await revisar('coach-material-opciones'); await cerrar(x);
    x = await abrir('Face pull'); await x.locator('[data-pieza="polea"]').click(); await p.getByRole('dialog', { name: 'Polea' }).locator('.maq-fila').first().waitFor({ timeout: 8000 }); check(true, 'la polea se abre y enseña qué modelos hay'); await p.keyboard.press('Escape'); await cerrar(x);
    x = await abrir('Flexiones diamante'); check(/solo tu cuerpo/.test(await x.locator('.mat-sec').textContent()), 'y si no hace falta nada, lo dice'); await cerrar(x);
    await p.setViewportSize({ width: 320, height: 640 }); await p.evaluate(() => { document.documentElement.style.fontSize = '20.8px'; }); x = await abrir('Hack squat'); await x.locator('.mat-fotos').waitFor({ timeout: 8000 }); await revisar('pequeno-material'); await cerrar(x);
    await p.setViewportSize({ width: 1280, height: 900 }); await p.evaluate(() => { document.documentElement.style.fontSize = ''; }); x = await abrir('Sentadilla frontal'); await revisar('ordenador-material'); await cerrar(x); await p.setViewportSize({ width: 390, height: 844 });
    await busca.fill(''); await p.getByRole('tab', { name: 'Máquinas' }).click(); await p.locator('.maq-tipo').first().waitFor({ timeout: 15000 });
    await p.setViewportSize({ width: 320, height: 640 }); await p.evaluate(() => { document.documentElement.style.fontSize = '20.8px'; }); await revisar('pequeno-coach');
    await p.setViewportSize({ width: 1280, height: 900 }); await p.evaluate(() => { document.documentElement.style.fontSize = ''; }); await revisar('ordenador');
    check(errores.length === 0, `sin errores, sin desbordes y accesible${errores.length ? `: ${errores.slice(0, 4).join(' ## ')}` : ''}`);
  } finally { await ctx.close(); }
}

// Suelta
if (process.argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const puerto = Number(process.argv[2]) || 4198, srv = await servir(new URL('../dist', import.meta.url).pathname, puerto);
  const navegador = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  let ok = 0, mal = 0;
  try { await probarMaquinas({ navegador, base: `http://localhost:${puerto}`, check: (c, m) => { if (c) ok++; else mal++; console.log(`  ${c ? '✓' : '✗'} ${m}`); } }); } catch (e) { mal++; console.log('  ✗', e.message.split('\n').slice(0, 8).join('\n    ')); }
  console.log(`\n${ok} correctas, ${mal} fallidas`);
  await navegador.close(); srv.close(); process.exit(mal ? 1 : 0);
}
