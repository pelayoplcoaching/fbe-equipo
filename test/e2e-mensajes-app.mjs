// (mensajes con la app oficial, 20/12/2026) Lo de la web, en la demo a 390 px:
//   · Ana: «Recuérdamelo» en un mensaje (la hoja, el aviso y quitarlo) y el mensaje como burbuja en su menú.
//   · Tres fotos seguidas del coach, en un mosaico.
//   · Pelayo: la lista por tramos, deslizar una fila para archivarla, «Volver a donde estabas» tras ir a una cita y el
//     número del icono solo con mensajes (Notificaciones → Mensajes).
//   Dentro de e2e.test.mjs:  const { probarMensajesApp } = await import('./e2e-mensajes-app.mjs'); await probarMensajesApp({ navegador, check });
//   Suelta:  node test/e2e-mensajes-app.mjs  (con dist/ hecho)
import { createRequire } from 'node:module';
import { irASeccion } from './secciones.mjs';
import { foto } from './fotos.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const axe = async (p, errores, paso) => {
  if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
  const v = await p.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { region: { enabled: false } },
  })).violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
  if (v.length) errores.push(`${paso}: accesibilidad: ${v.join(' || ')}`);
};
const ancho = async (p, errores, paso) => {
  const w = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  if (w[0] > w[1]) errores.push(`${paso}: la página se desborda en horizontal (${w[0]} > ${w[1]})`);
};

export async function probarMensajesApp({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', colorScheme: process.env.OSCURO ? 'dark' : 'light', bypassCSP: true, hasTouch: true });
  await ctx.clock.install({ time: new Date('2027-01-05T10:00:00+01:00') });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  const cerrar = async () => { for (let i = 0; i < 6; i++) { if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(250); } };
  // el menú de un mensaje (con el teclado: Mayús+F10 sobre la burbuja)
  const menuDe = async (b) => { await b.scrollIntoViewIfNeeded(); await b.focus(); await p.keyboard.press('Shift+F10'); const h = p.getByRole('dialog', { name: 'Mensaje' }); await h.waitFor({ timeout: 10000 }); return h; };
  let primera = true;
  const entrar = async (quien) => {
    if (primera) { await p.goto(`${base}/?demo`); primera = false; } else { await p.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); }); await p.goto(`${base}/?demo`); }
    await p.getByRole('button', { name: quien }).first().click();
    await p.locator('.app.coach, nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
  };
  try {
    // 1. Ana, en Mensajes: «Recuérdamelo»
    await entrar(/Ana/);
    await irASeccion(p, 'Mensajes');
    await p.locator('.chat-lista .burbuja').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(800); await cerrar();
    const ultima = p.locator('.chat-lista .burbuja').last();
    let hoja = await menuDe(ultima);
    check(await hoja.locator('.hoja-mensaje-texto.msjh-burbuja').count() === 1, 'el menú de un mensaje lo enseña arriba como una burbuja');
    await hoja.getByRole('button', { name: 'Recuérdamelo' }).click();
    hoja = p.getByRole('dialog', { name: 'Recuérdamelo' });
    await hoja.waitFor({ timeout: 10000 });
    const opciones = (await hoja.locator('.accion-fila strong').allTextContents()).join(' | ');
    check(opciones === 'En 1 hora | Esta tarde, a las 18:00 | Mañana, a las 9:00', `«Recuérdamelo», a las 10:00: ${opciones}`);
    await axe(p, errores, 'Recuérdamelo');
    await foto(p, 'msj-recordar', hoja);
    await hoja.getByRole('button', { name: 'En 1 hora' }).click();
    await p.locator('.toast', { hasText: 'Te lo recordaré al abrir la app: en 1 hora' }).waitFor({ timeout: 10000 });
    const guardados = await p.evaluate(() => JSON.parse(localStorage.getItem('fbe-recordar-chat') || '[]'));
    check(guardados.length === 1 && /^#mensajes$/.test(guardados[0].url) && guardados[0].en > await p.evaluate(() => Date.now()), 'en el navegador se guarda en este dispositivo (y avisará al abrir la app)');
    hoja = await menuDe(ultima);
    await hoja.getByRole('button', { name: 'Quitar el recordatorio' }).click();
    await p.locator('.toast', { hasText: 'Recordatorio quitado' }).waitFor({ timeout: 10000 });
    check((await p.evaluate(() => JSON.parse(localStorage.getItem('fbe-recordar-chat') || '[]'))).length === 0, 'y se puede quitar');
    // Cuando llega su hora, la app lo dice con «Ver el mensaje»
    await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('fbe-recordar-chat') || '[]'); localStorage.setItem('fbe-recordar-chat', JSON.stringify([...l, { id: 'x', m: 'x', url: '#mensajes', en: Date.now() - 1000, texto: 'Recuerda: lo de la rodilla' }])); });
    // (de segundo en segundo: si el reloj saltara 31 s de golpe, el aviso podría salir y cerrarse antes de mirarlo)
    const aviso = p.locator('.toast', { hasText: 'Recuerda: lo de la rodilla' });
    for (let i = 0; i < 40 && !(await aviso.count()); i++) await ctx.clock.runFor(1000);
    await aviso.waitFor({ timeout: 10000 });
    check(await p.locator('.toast .toast-accion', { hasText: 'Ver el mensaje' }).count() === 1, 'a su hora, «Recuerda: …» con «Ver el mensaje»');
    await axe(p, errores, 'el chat de Ana');
    await ancho(p, errores, 'el chat de Ana');

    // 2. Tres fotos seguidas del coach, en un mosaico
    await p.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('fbe-demo-v2'));
      const ana = d.atletas.find((a) => a.nombre.startsWith('Ana'));
      const ref = d.archivos.find((a) => a.tipo === 'adjunto' && a.atleta_id === ana.id);
      const t = Date.now() - 20 * 60000;
      for (let i = 0; i < 3; i++) {
        const id = `00000000-0000-4000-8000-00000000f0${i}0`;
        d.archivos.push({ ...ref, id, subido_por: null, creado_en: new Date(t + i * 15000).toISOString() });
        d.comentarios.push({ id: `00000000-0000-4000-8000-00000000c0${i}0`, atleta_id: ana.id, sesion_id: null, checkin_id: null, archivo_id: id, autor: 'coach', texto: 'Foto', adjunto: true,
          creado_en: new Date(t + i * 15000).toISOString(), leido_en: new Date(t + 60000).toISOString(), entregado_en: new Date(t + 60000).toISOString() });
      }
      localStorage.setItem('fbe-demo-v2', JSON.stringify(d));
    });
    await p.reload();
    await p.locator('nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
    await irASeccion(p, 'Mensajes');
    const mosaico = p.locator('.chat-mosaico');
    await mosaico.first().waitFor({ timeout: 20000 });
    check(await mosaico.count() === 1 && await mosaico.getAttribute('data-n') === '3' && await mosaico.locator('.burbuja.en-mosaico').count() === 3, 'tres fotos seguidas del coach, juntas en un mosaico (cada una, su mensaje)');
    await mosaico.scrollIntoViewIfNeeded();
    await foto(p, 'msj-mosaico', mosaico);
    await axe(p, errores, 'el mosaico');
    await ancho(p, errores, 'el mosaico');

    // 3. Pelayo: la lista por tramos y deslizar para archivar
    await entrar(/Pelayo/);
    await irASeccion(p, 'Mensajes');
    await p.locator('.conv-fila').first().waitFor({ timeout: 30000 });
    const tramos = await p.locator('.conversaciones .conv-tramo').allTextContents();
    check(tramos.length >= 1 && tramos.every((t) => ['Fijadas', 'Sin leer', 'Hoy', 'Ayer', 'Esta semana', 'Antes'].includes(t.trim())), `la lista, por tramos (${tramos.join(', ')})`);
    await foto(p, 'msj-lista', p.locator('.conversaciones').first());
    const fila = p.locator('.conv-fila', { hasText: 'Rubén' }).first();
    const caja = await fila.locator('.conversacion').boundingBox();
    // un dedo (pointerType touch) que arrastra la fila 140 px a la izquierda
    await fila.locator('.conversacion').evaluate((el, b) => {
      const ev = (tipo, x) => el.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: b.y + b.height / 2, isPrimary: true }));
      ev('pointerdown', b.x + b.width - 30);
      for (let i = 1; i <= 8; i++) ev('pointermove', b.x + b.width - 30 - i * 18);
      ev('pointerup', b.x + b.width - 30 - 144);
    }, caja);
    await p.locator('.toast', { hasText: 'Archivada' }).waitFor({ timeout: 10000 });
    check(await p.locator('.conv-fila', { hasText: 'Rubén' }).count() === 0, 'deslizar una fila a la izquierda la archiva');
    await p.locator('.conv-archivados').click();
    await p.locator('.conv-fila', { hasText: 'Rubén' }).first().locator('.conversacion').click();
    // («Desarchivar» desde sus opciones, para dejarla como estaba)
    await p.getByRole('button', { name: 'Volver a mensajes' }).click();
    await p.locator('.conv-fila', { hasText: 'Rubén' }).first().getByRole('button', { name: /Opciones de la conversación/ }).click();
    await p.getByRole('dialog').last().getByRole('button', { name: /Desarchivar/ }).click();
    await p.locator('.toast', { hasText: 'Ya no está archivada' }).waitFor({ timeout: 10000 });
    check(true, 'y se desarchiva desde sus opciones');

    // 4. «Volver a donde estabas» tras ir a una cita lejana (en el chat de Ana)
    await p.getByRole('button', { name: /Todas/ }).click().catch(() => {});
    await p.locator('.conv-fila', { hasText: 'Ana López' }).first().locator('.conversacion').click();
    await p.locator('.chat-lista .burbuja').first().waitFor({ timeout: 20000 });
    await p.waitForTimeout(800);
    const primeraId = await p.locator('.chat-lista .burbuja').first().getAttribute('id');
    await (await menuDe(p.locator('.chat-lista .burbuja').first())).getByRole('button', { name: 'Responder' }).click();
    await p.locator('.chat-area').fill('Volviendo a lo primero que hablamos');
    await p.getByRole('button', { name: 'Enviar' }).click();
    const cita = p.locator('.chat-lista .burbuja', { hasText: 'Volviendo a lo primero' }).last().locator('.burbuja-cita');
    await cita.waitFor({ timeout: 10000 });
    await p.waitForTimeout(600);
    const alto = await p.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    await cita.click();
    await p.waitForTimeout(900);
    const volver = p.locator('.chat-volver');
    const hayVolver = await volver.isVisible().catch(() => false);
    check(alto < 900 || hayVolver, `tras ir a la cita (el primer mensaje, #${primeraId}), «Volver a donde estabas»${alto < 900 ? ' (el chat cabe casi entero: no hace falta)' : ''}`);
    if (hayVolver) {
      await axe(p, errores, 'Volver a donde estabas');
      await volver.click();
      await p.waitForTimeout(700);
      check(!(await volver.isVisible().catch(() => false)) && (await p.evaluate(() => document.documentElement.scrollHeight - window.scrollY - window.innerHeight)) < 400, 'y vuelve abajo, donde estaba');
    }
    await ancho(p, errores, 'el chat del coach');

    // 5. Notificaciones → Mensajes: el número del icono, solo con mensajes (en la web, donde se puede)
    const conInsignia = await p.evaluate(() => 'setAppBadge' in navigator);
    if (conInsignia) {
      await p.evaluate(() => { location.hash = '#cuenta'; });
      await p.waitForTimeout(800);
      const boton = p.getByRole('button', { name: /Notificaciones/ }).first();
      if (await boton.isVisible().catch(() => false)) {
        await boton.click();
        const sw = p.getByRole('switch', { name: 'El número del icono, solo con mensajes' });
        if (await sw.isVisible({ timeout: 8000 }).catch(() => false)) {
          await sw.click();
          check(await p.evaluate(() => JSON.parse(localStorage.getItem('fbe-ajustes') || '{}').insigniaMensajes === true), '«El número del icono, solo con mensajes» se guarda en este móvil');
          await sw.click();
        }
      }
    }
  } catch (e) {
    check(false, `mensajes con la app oficial: ${e.message.split('\n')[0]}`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/msj-fallo.png`, fullPage: true }).catch(() => {});
  } finally { await ctx.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4185);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nMensajes con la app oficial (web)');
  try { await probarMensajesApp({ navegador, check, base: 'http://localhost:4185' }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
