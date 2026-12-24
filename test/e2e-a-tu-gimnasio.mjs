// (24/12/2026) Cada ejercicio, unido a su gimnasio, de punta a punta en la demo: Ana dice que en el suyo no hay poleas ni multipower; en la
// sesión, al cambiar un ejercicio, salen primero los que puede hacer allí; apunta los ajustes de una máquina y le salen cada vez; Pelayo
// los ve al programar. Suelta: node test/e2e-a-tu-gimnasio.mjs [puerto], con dist/ ya construido.
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarATuGimnasio({ navegador, check, base = 'http://localhost:4174', capturas = process.env.FBE_CAPTURAS || null }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: capturas ? 2 : 1, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', bypassCSP: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  let n = 0;
  const revisar = async (paso) => {
    if (capturas) await p.screenshot({ path: `${capturas}/gimnasio-${++n}-${paso.replace(/[^a-z0-9]+/gi, '-')}.png` }).catch(() => {});
    const vista = p.viewportSize().width, ancho = await p.evaluate(() => { const ds = [...document.querySelectorAll('[role=dialog]')]; return ds.length ? Math.max(...ds.map((x) => (x.scrollWidth > x.clientWidth + 1 ? 9999 : 0))) : document.documentElement.scrollWidth; });
    if (ancho > vista) errores.push(`${paso}: se desborda en horizontal (${ancho} > ${vista}): ${await p.evaluate((v) => [...document.querySelectorAll('body *')].filter((x) => x.getBoundingClientRect().right > v + 1 && x.getBoundingClientRect().width > 0).slice(0, 4).map((x) => `${x.tagName}.${x.className?.baseVal ?? x.className} (${x.parentElement?.className}) «${x.textContent.slice(0, 40)}»`).join(' | '), vista)}`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run([...document.querySelectorAll('[role=dialog]')].pop() || document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((x) => x.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
  };
  const cerrarTodo = async () => { for (let i = 0; i < 6 && (await p.locator('[role=dialog]').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); } };
  const entrar = async (quien) => {
    await p.waitForTimeout(600);
    await p.goto(`${base}/?demo`);
    const cambiar = p.getByRole('button', { name: 'Cambiar de cuenta' }), persona = p.locator('button.persona', { hasText: quien });
    await cambiar.or(persona).first().waitFor({ timeout: 20000 });
    for (let i = 0; i < 8 && !(await persona.isVisible().catch(() => false)); i++) { await p.keyboard.press('Escape'); await cambiar.first().click({ timeout: 2500 }).catch(() => {}); await p.waitForTimeout(400); }
    await persona.click(); await persona.waitFor({ state: 'detached', timeout: 15000 }); await p.waitForTimeout(1500); await cerrarTodo();
  };
  const tarjetas = p.locator('.sesion-vista .ejercicio');
  const abrirSesion = async () => {
    await p.evaluate(() => { location.hash = '#hoy'; }); await p.getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).first().click();
    const empezar = p.getByRole('button', { name: 'Empezar', exact: true }); await empezar.or(tarjetas.first()).first().waitFor({ timeout: 15000 });
    if (await empezar.count()) await empezar.first().click(); await tarjetas.first().waitFor({ timeout: 15000 }); await p.waitForTimeout(700);
    for (const b of await p.locator('.pista').getByRole('button', { name: 'Entendido' }).all()) await b.click().catch(() => {});
  };
  // La hoja «Más» de una tarjeta
  const mas = async (t) => {
    if (!(await t.locator('.ejercicio-cuerpo').count())) { await t.locator('.ejercicio-cab').click(); await p.waitForTimeout(300); }
    const b = t.getByRole('button', { name: /^Más herramientas/ }).first(); if (!(await b.count())) return null;
    await b.click(); const h = p.locator('[role=dialog]').last(); await h.locator('.hoja-acciones').waitFor({ timeout: 5000 }); return h;
  };
  try {
    await entrar('Ana L');
    await p.evaluate(() => { location.hash = '#perfil'; }); const fila = p.locator('[data-fila="Abrir tu gimnasio"]');
    if (!(await fila.waitFor({ timeout: 6000 }).then(() => true, () => false))) { await p.getByRole('button', { name: /perfil/i }).first().click(); await fila.waitFor({ timeout: 8000 }); }
    await fila.click(); const g = p.getByRole('dialog').last();
    await g.getByRole('button', { name: /lo escribo yo$/ }).click(); await g.getByLabel('Cómo se llama').fill('Gimnasio de prueba'); await g.getByRole('button', { name: 'Guardar' }).click();
    await g.getByRole('button', { name: 'Hay de todo' }).click(); for (const k of ['Poleas', 'Multipower', 'Leg curl sentado', 'Banco a 45 grados']) await g.getByRole('button', { name: k, exact: true }).click();
    await g.getByRole('button', { name: 'Guardar', exact: true }).click(); await p.locator('[data-casilla="prensa"]').waitFor({ timeout: 8000 }); await cerrarTodo();

    // Al cambiar un ejercicio: primero, los que puede hacer allí
    await abrirSesion(); let conFalta = 0, bien = true, foto = false; const total = await tarjetas.count();
    for (let i = 0; i < total; i++) {
      const h = await mas(tarjetas.nth(i)); if (!h) continue; await h.locator('[data-h="cambiar"] button').click();
      const c = p.getByRole('dialog', { name: 'Cambiar ejercicio' }); await c.waitFor(); await p.waitForTimeout(150);
      // (sus alternativas y, debajo, «Ver otros de…»: cada lista, primero lo que allí sí hay)
      const otros = c.getByRole('button', { name: /^Ver otros de/ }); if (await otros.count()) { await otros.click(); await c.locator('.lista-elegir').nth(1).waitFor({ timeout: 8000 }); }
      const listas = await c.locator('.lista-elegir').evaluateAll((ls) => ls.map((l, j) => [...l.querySelectorAll('.opcion-con-video > button')].slice(j ? 0 : 1).map((b) => /En tu gimnasio no hay /.test(b.textContent))));
      if (listas.flat().includes(true)) { conFalta += 1; if (listas.some((ops) => ops.includes(true) && ops.lastIndexOf(false) > ops.indexOf(true))) bien = false; }
      if (!foto && /El que tienes pautado\. En tu gimnasio no hay poleas/.test(await c.textContent())) { foto = true; await revisar('cambiar'); }
      await cerrarTodo();
    }
    check(foto, 'si lo pautado no se puede hacer en su gimnasio, lo dice al cambiarlo');
    check(conFalta > 2 && bien, `al cambiar un ejercicio, primero los que puede hacer en su gimnasio; de los demás, qué falta [${conFalta} de ${total}]`);

    // Los ajustes de una máquina
    let cual = -1, nombre = '';
    for (let i = 0; i < total && cual < 0; i++) { const h = await mas(tarjetas.nth(i)); if (h && await h.locator('[data-h="ajustes"]').count()) { cual = i; nombre = (await h.locator('.hoja-cab h2').textContent()).trim(); await h.locator('[data-h="ajustes"] button').click(); } else await cerrarTodo(); }
    check(cual >= 0, `en «Más», los ajustes de lo que se ajusta [${nombre}]`);
    const a = p.getByRole('dialog', { name: 'Tus ajustes' }); await a.waitFor(); const campos = a.locator('.ajm-campos input'), cuantos = await campos.count();
    check(cuantos >= 1 && cuantos <= 5 && /en Gimnasio de prueba/.test(await a.textContent()) && await a.getByRole('button', { name: 'Guardar' }).isDisabled(), 'con sus casillas y para su gimnasio; sin nada escrito no se guarda');
    for (let i = 0; i < cuantos; i++) await campos.nth(i).fill(String(i + 2)); await a.getByLabel('Otra cosa (si hace falta)').fill('Cojín detrás'); await revisar('ajustes'); await a.getByRole('button', { name: 'Guardar' }).click(); await a.waitFor({ state: 'detached' });
    const puestos = tarjetas.nth(cual).locator('.ajm-fila'); await puestos.waitFor({ timeout: 5000 }); check(/2/.test(await puestos.textContent()) && /Cojín detrás/.test(await puestos.textContent()), 'y quedan a la vista en su ejercicio'); await puestos.scrollIntoViewIfNeeded(); await revisar('sesion');
    await puestos.click(); await a.waitFor(); await campos.first().fill('9'); await a.getByRole('button', { name: 'Guardar' }).click(); await a.waitFor({ state: 'detached' });
    await p.waitForTimeout(600); await p.reload(); await p.waitForTimeout(1500); await cerrarTodo(); if (!(await tarjetas.count())) await abrirSesion();
    const t = tarjetas.nth(cual); if (!(await t.locator('.ejercicio-cuerpo').count())) await t.locator('.ejercicio-cab').click(); await t.locator('.ajm-fila').waitFor({ timeout: 8000 }); check(/9/.test(await t.locator('.ajm-fila').textContent()), 'se cambian con un toque y siguen al volver');
    // En la ficha del ejercicio, en «Material»
    const h2 = await mas(t); await h2.locator('[data-h="historial"] button').click(); const f = p.getByRole('dialog', { name: nombre }); await f.getByRole('tab', { name: 'Material' }).click(); await f.locator('.ajm-fila').waitFor({ timeout: 8000 }); check(true, 'y en «Material», en la ficha del ejercicio'); await revisar('material'); await cerrarTodo();
    // El modo enfoque
    await p.getByRole('button', { name: 'Modo enfoque' }).click(); await p.locator('.enfoque-series').waitFor({ timeout: 8000 }); await revisar('enfoque'); check(await p.locator('.enfoque-series').count() === 1, 'el modo enfoque sigue igual'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    // En un móvil pequeño con la letra grande
    await p.setViewportSize({ width: 320, height: 640 }); await p.evaluate(() => { document.documentElement.style.fontSize = '20.8px'; });
    if (await tarjetas.count()) { const x = tarjetas.nth(cual); if (!(await x.locator('.ejercicio-cuerpo').count())) await x.locator('.ejercicio-cab').click(); await x.locator('.ajm-fila').click(); await a.waitFor(); await revisar('pequeno-ajustes'); await a.getByRole('button', { name: 'Quitar los ajustes' }).scrollIntoViewIfNeeded(); await cerrarTodo(); }
    await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => { document.documentElement.style.fontSize = ''; });

    // Pelayo, al programar
    await entrar('Pelayo'); await p.setViewportSize({ width: 1280, height: 900 });
    await p.evaluate(() => { location.hash = '#atletas'; }); await p.getByText('Ana López').first().click(); await p.waitForTimeout(800);
    const pest = p.getByRole('tab', { name: /Bloque|Programación|Semanas/ }).first(); if (await pest.count()) await pest.click(); await p.waitForTimeout(800);
    const editar = p.getByRole('button', { name: /Editar|Programar|Abrir/ }).first(); if (await editar.count() && !(await p.locator('.nota-atleta-coach').count())) { await editar.click(); await p.waitForTimeout(1500); }
    const sus = p.locator('.nota-atleta-coach', { hasText: 'Sus ajustes:' }).first(), visto = await sus.waitFor({ timeout: 8000 }).then(() => true, () => false);
    check(visto && /9/.test(await sus.textContent()), 'a Pelayo, al programar, sus ajustes junto al ejercicio'); if (visto) { await sus.scrollIntoViewIfNeeded(); await revisar('coach-editor'); }
    check(await p.locator('.aviso-evitado', { hasText: 'En su gimnasio no ha marcado' }).count() > 0, 'y lo que allí no hay, con lo que sí puede hacer');
    check(errores.length === 0, `sin errores, sin desbordes y accesible${errores.length ? `: ${errores.slice(0, 4).join(' ## ')}` : ''}`);
  } finally { await ctx.close(); }
}

// Suelta
if (process.argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const puerto = Number(process.argv[2]) || 4199, srv = await servir(new URL('../dist', import.meta.url).pathname, puerto);
  const navegador = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  let ok = 0, mal = 0;
  try { await probarATuGimnasio({ navegador, base: `http://localhost:${puerto}`, check: (c, m) => { if (c) ok++; else mal++; console.log(`  ${c ? '✓' : '✗'} ${m}`); } }); } catch (e) { mal++; console.log('  ✗', e.message.split('\n').slice(0, 8).join('\n    ')); }
  console.log(`\n${ok} correctas, ${mal} fallidas`);
  await navegador.close(); srv.close(); process.exit(mal ? 1 : 0);
}
