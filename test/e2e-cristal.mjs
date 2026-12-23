// (App de iPhone 1.0.12, 21/12/2026) La barra de cristal, con un plugin de mentira: lo que la web le cuenta al iPhone (pestañas, la de
// ahora, los números, si se ve) y que tocar en la del iPhone cambia de pantalla. La barra de verdad se mira en el simulador
// (nativa/pantallas). Suelto, con dist/ ya construido: node test/e2e-cristal.mjs
const APP = () => {
  const ll = []; const oyen = [];
  window.__cristal = { ll, toca: (id) => oyen.forEach((f) => f({ id })) };
  const nada = () => Promise.resolve({});
  const FbeApp = { barraCristal: (o) => { if (o.consulta) return Promise.resolve({ ok: true }); ll.push(o); return Promise.resolve({ ok: true }); }, addListener: (e, f) => { if (e === 'barraToca') oyen.push(f); return Promise.resolve({ remove: () => { oyen.splice(oyen.indexOf(f), 1); } }); } };
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { FbeApp, App: { addListener: nada, getLaunchUrl: nada, getInfo: nada } } };
  try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); localStorage.setItem('fbe-ajustes', JSON.stringify({ cristal: true })); } catch { /* */ }
};
export async function probarCristal({ navegador, check, base = 'http://localhost:4174' }) {
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  const errores = []; p.on('pageerror', (e) => errores.push(e.message));
  await p.addInitScript(APP);
  const ultimo = () => p.evaluate(() => window.__cristal.ll.at(-1) || null);
  const hasta = async (f, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { const u = await ultimo(); if (u && f(u)) return u; await p.waitForTimeout(80); } return null; };
  try {
    await p.goto(`${base}/?demo`);
    await p.locator('button.persona', { hasText: 'Ana' }).first().click();
    await p.locator('nav.tabs').waitFor();
    for (let i = 0; i < 6; i++) { await p.waitForTimeout(350); if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); }
    let u = await hasta((x) => x.ver);
    check(!!u && u.items.map((x) => x.t).join() === 'Hoy,Semana,Progreso,Mensajes,Más' && u.activa === 'hoy', `con las cinco pestañas y la de ahora (${u ? `${u.items.map((x) => x.t).join(', ')}; ${u.activa}` : 'nada'})`);
    check(u?.items.every((x) => x.i.length > 200) && /^#[0-9a-f]{6}$/.test(u.color) && u.oscuro === false, 'cada una con su icono, y el color y el tema de la app');
    check(/^\d+$/.test(u?.items.find((x) => x.id === 'mensajes')?.n || ''), `el número de mensajes sin leer (${u?.items.find((x) => x.id === 'mensajes')?.n})`);
    check(await p.locator('nav.tabs').evaluate((n) => getComputedStyle(n).opacity) === '0', 'la de la web está en su sitio, pero no se ve');
    await p.evaluate(() => window.__cristal.toca('progreso'));
    u = await hasta((x) => x.ver && x.activa === 'progreso');
    check(!!u && await p.locator('.tab[data-tab="progreso"][aria-current="page"]').count() === 1, 'tocar «Progreso» en la del iPhone lleva a Progreso');
    await p.evaluate(() => window.__cristal.toca('t4'));
    await p.getByRole('dialog').waitFor();
    check(!!(await hasta((x) => !x.ver)), '«Más» abre su hoja y la barra se quita');
    await p.keyboard.press('Escape');
    u = await hasta((x) => x.ver);
    check(u?.activa === 'progreso', 'al cerrarla vuelve, con Progreso marcado');
    await p.evaluate(() => window.__cristal.toca('mensajes'));
    await p.locator('.chat textarea, textarea').first().click();
    check(!!(await hasta((x) => !x.ver)), 'al escribir, con el teclado, también se quita');
    check(errores.length === 0, `sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
  } catch (e) { check(false, `la barra de cristal: ${e.message.split('\n').slice(0, 3).join(' / ')}`); } finally { await ctx.close(); }
  // (22/12/2026, visto en el iPhone de Pelayo) el coach, en el móvil: «Revisión semanal» lleva su nombre corto («Semanal») en
  // un <span>, no como texto suelto del botón, y la barra del iPhone la enseñaba sin nombre: solo el icono
  const ctx2 = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  try {
    const q = await ctx2.newPage(); q.setDefaultTimeout(15000);
    const errores2 = []; q.on('pageerror', (e) => errores2.push(e.message));
    await q.addInitScript(APP);
    await q.goto(`${base}/?demo`);
    await q.locator('button.persona', { hasText: 'Pelayo' }).first().click();
    await q.locator('nav.tabs').waitFor();
    for (let i = 0; i < 6; i++) { await q.waitForTimeout(350); if (!(await q.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await q.keyboard.press('Escape'); }
    let v = null;
    for (const t0 = Date.now(); Date.now() - t0 < 6000;) { v = await q.evaluate(() => window.__cristal.ll.at(-1) || null); if (v?.ver) break; await q.waitForTimeout(80); }
    check(!!v?.ver && v.items.map((x) => x.t).join() === 'Atletas,Revisar,Semanal,Mensajes,Más' && v.activa === 'atletas',
      `la del coach, con sus cinco y sus nombres cortos (${v?.ver ? `${v.items.map((x) => x.t || '(sin nombre)').join(', ')}; ${v.activa}` : 'nada'})`);
    check(!!v?.ver && v.items.every((x) => x.t && x.i.length > 200), 'ninguna pestaña del coach sin nombre ni sin icono');
    check(errores2.length === 0, `sin errores en la del coach${errores2.length ? `: ${errores2.slice(0, 2).join(' | ')}` : ''}`);
  } catch (e) { check(false, `la barra de cristal del coach: ${e.message.split('\n').slice(0, 3).join(' / ')}`); } finally { await ctx2.close(); }
}
// (1.0.13, 23/12/2026) La cuenta del descanso y el pie del modo enfoque: lo que la web le cuenta al iPhone, que mientras corre la cuenta
// no le manda nada, que tocar en las del iPhone hace lo de siempre y que en una app que no las conoce (la 1.0.12) no cambia nada
const PIEZAS = (sabe) => {
  const F = window.Capacitor.Plugins.FbeApp, pl = [], oyen = [], oir = F.addListener;
  window.__piezas = { pl, toca: (id) => oyen.forEach((f) => f({ id })) };
  F.cristalPiezas = (o) => { if (!sabe) return Promise.reject(new Error('not implemented')); if (!o.consulta) pl.push({ ...o, cuando: Date.now() }); return Promise.resolve({ ok: true }); };
  F.addListener = (e, f) => { if (e !== 'cristalToca') return oir(e, f); oyen.push(f); return Promise.resolve({ remove: () => {} }); };
};
export async function probarPiezas({ navegador, check, base = 'http://localhost:4174' }) {
  for (const sabe of [true, false]) {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.setDefaultTimeout(15000);
    const errores = []; p.on('pageerror', (e) => errores.push(e.message));
    await p.addInitScript(APP);
    await p.addInitScript(PIEZAS, sabe);
    const hasta = async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms;) { const u = await p.evaluate(() => window.__piezas.pl.at(-1) || null); if (u && f(u)) return u; await p.waitForTimeout(80); } return null; };
    const sinHojas = async () => { for (let i = 0; i < 6; i++) { await p.waitForTimeout(350); if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); } };
    const opacidad = (que) => p.locator(que).evaluate((n) => getComputedStyle(n).opacity);
    try {
      await p.goto(`${base}/?demo`);
      await p.locator('button.persona', { hasText: 'Ana' }).first().click();
      await p.locator('nav.tabs').waitFor(); await sinHojas();
      await p.getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).first().click();
      const portada = p.locator('.portada-vista');
      if (await portada.waitFor({ timeout: 8000 }).then(() => true).catch(() => false)) await portada.getByRole('button', { name: /^\s*Empezar\s*$/ }).last().click();
      await p.locator('.sesion-vista .ejercicio').first().waitFor(); await sinHojas();
      await p.getByRole('button', { name: 'Marcar la serie 1 como hecha' }).first().click();
      await p.locator('.temporizador').waitFor();
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const pastilla = p.locator('.pildora-descanso');
      await pastilla.waitFor();
      if (!sabe) {
        await p.waitForTimeout(600);
        check(await opacidad('.pildora-descanso') === '1' && await p.evaluate(() => !document.documentElement.hasAttribute('data-cristal-piezas') && !window.__piezas.pl.length), 'en una app que no las conoce (la 1.0.12), la pastilla de la web, como estaba');
        check(errores.length === 0, `sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
        continue;
      }
      let u = await hasta((x) => x.descanso?.estado === 'cuenta');
      const d = u?.descanso;
      check(!!d && d.fin > Date.now() && d.total > 30 && /^descanso$/i.test(d.rotulo) && d.valor === '' && /^#[0-9a-f]{6}$/.test(d.arco) && d.tinte === null && d.cifra === null && d.oscuro === true && d.letra >= 18,
        `la pastilla del descanso: cuándo acaba, cuánto dura, su rótulo y sus colores (${d ? JSON.stringify({ rotulo: d.rotulo, total: d.total, arco: d.arco, letra: d.letra }) : 'nada'})`);
      const caja = await pastilla.boundingBox();
      check(!!d && Math.abs(d.cx - (caja.x + caja.width / 2)) <= 1 && Math.abs(d.cy - (caja.y + caja.height / 2)) <= 1 && Math.abs(d.alto - caja.height) <= 1, 'en el sitio de la de la web');
      check(await opacidad('.pildora-descanso') === '0' && await pastilla.getAttribute('aria-label') === 'Descanso en curso, toca para volver', 'la de la web sigue en su sitio, con su nombre, sin verse');
      const antes = await p.evaluate(() => window.__piezas.pl.length);
      const t0 = await pastilla.locator('.pst-valor').getAttribute('data-t');
      await p.waitForTimeout(3200);
      check(await p.evaluate(() => window.__piezas.pl.length) === antes && await pastilla.locator('.pst-valor').getAttribute('data-t') !== t0, 'mientras corre la cuenta, ni un mensaje');
      // los diez últimos segundos: el dorado y, para cuando el cristal está claro, el dorado oscuro
      await pastilla.evaluate((n) => n.setAttribute('data-sd-diez', ''));
      const diez = await hasta((x) => !!x.descanso?.cifra);
      check(/^#[0-9a-f]{6}$/.test(diez?.descanso.cifra || '') && diez.descanso.enClaro === '#7e5d00' && diez.descanso.cifra !== diez.descanso.enClaro, `en los diez últimos, la cifra lleva un color para cada cristal (${diez ? `${diez.descanso.cifra} y ${diez.descanso.enClaro}` : 'nada'})`);
      await pastilla.evaluate((n) => n.removeAttribute('data-sd-diez'));
      await hasta((x) => x.descanso && !x.descanso.cifra);
      await p.evaluate(() => window.__piezas.toca('descanso'));
      check(!!(await hasta((x) => x.descanso === null)) && await pastilla.count() === 0, 'tocarla vuelve al reloj grande y se quita');
      // al acabar, lo que toca, con el color de la casa
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.locator('.temporizador .saltar').waitFor();
      const menos = p.locator('.temporizador').getByRole('button', { name: /quitar 15 segundos/ });
      for (let i = 0; i < 20 && await p.locator('.temporizador.fin').count() === 0; i++) await menos.click({ timeout: 1500 }).catch(() => {});
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      u = await hasta((x) => ['toca', 'otro', 'vamos'].includes(x.descanso?.estado), 5000);
      check(!!u && u.descanso.fin === 0 && u.descanso.valor.length > 3 && /^#[0-9a-f]{6}$/.test(u.descanso.tinte) && u.descanso.sobre === '#ffffff', `al acabar, lo que toca, en morado (${u ? `${u.descanso.rotulo}: ${u.descanso.valor}, ${u.descanso.tinte}` : 'nada'})`);
      // el modo enfoque
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.getByRole('button', { name: 'Modo enfoque' }).click();
      const enf = p.getByRole('dialog', { name: 'Modo enfoque' });
      await enf.waitFor();
      u = await hasta((x) => !!x.pie);
      const f = u?.pie, primero = await enf.locator('.enfoque-donde span').first().textContent();
      check(!!f && f.nombre === (await enf.locator('.enfoque-despues span').last().textContent()).trim() && f.rotulo === 'Después' && f.luego === true && f.lado >= 44 && f.x >= 15 && f.x + f.ancho <= 375.5 && f.y + f.alto <= 844,
        `el pie del enfoque: lo que viene después y sus dos botones (${f ? `${f.rotulo} ${f.nombre}` : 'nada'})`);
      const medidas = await enf.evaluate((e) => { const c = e.querySelector('.enfoque-cuerpo'), q = e.querySelector('.enfoque-pie'); c.scrollTop = c.scrollHeight; const u2 = [...c.children].at(-1).getBoundingClientRect(); return { cuerpo: Math.round(c.getBoundingClientRect().bottom), alto: innerHeight, pie: q.getBoundingClientRect().top, ultimo: u2.bottom, se: [...new Set([...q.children].map((x) => getComputedStyle(x).opacity))].join() }; });
      check(medidas.cuerpo === medidas.alto && medidas.ultimo <= medidas.pie + 1 && medidas.se === '0', `el ejercicio pasa por debajo del pie, y lo último se puede ver entero (${JSON.stringify(medidas)})`);
      const aro = await enf.evaluate((e) => { const c = e.querySelector('.temporizador.fin .cuenta'), r = e.querySelector('.reloj-descanso'); if (!c || !r) return null; const g = document.createRange(); g.selectNodeContents(c); return { texto: Math.round(g.getBoundingClientRect().width), aro: Math.round(r.getBoundingClientRect().width) }; });
      check(!!aro && aro.texto < aro.aro * 0.72, `en el aro pequeño del enfoque, «¡Vamos!» cabe dentro (${JSON.stringify(aro)})`);
      await p.evaluate(() => window.__piezas.toca('luego'));
      u = await hasta((x) => x.pie && x.pie.antes === true);
      check(!!u && await enf.locator('.enfoque-donde span').first().textContent() !== primero, 'tocar «siguiente» en el del iPhone pasa de ejercicio');
      await p.evaluate(() => window.__piezas.toca('antes'));
      await p.waitForFunction((t) => document.querySelector('.enfoque-donde span')?.textContent === t, primero);
      await p.waitForTimeout(500);
      await enf.locator('input[inputmode="none"]').first().click();
      await enf.locator('.teclado-serie').waitFor();
      const encima = await enf.evaluate((e) => { const t = e.querySelector('.teclado-serie').getBoundingClientRect(); return !!document.elementFromPoint(t.left + t.width / 2, innerHeight - 20)?.closest('.teclado-serie'); });
      check(!!(await hasta((x) => x.pie === null)) && encima, 'con el teclado de las series abierto, se quita y el teclado queda por encima');
      await enf.locator('.teclado-serie').getByRole('button', { name: 'Ocultar el teclado' }).click();
      check(!!(await hasta((x) => !!x.pie)), 'al cerrarlo, vuelve');
      await enf.getByRole('button', { name: 'Salir del modo enfoque' }).click();
      check(!!(await hasta((x) => x.pie === null)), 'y al salir del enfoque se quita');
      // en «modo ligero», las de la web
      await p.evaluate(() => document.documentElement.setAttribute('data-ligero', ''));
      await p.waitForFunction(() => !document.documentElement.hasAttribute('data-cristal-piezas'));
      check(!!(await hasta((x) => x.pie === null && x.descanso === null)), 'en modo ligero, las de la web');
      check(errores.length === 0, `sin errores en la sesión${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    } catch (e) { if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO }); check(false, `el cristal de la sesión: ${e.message.split('\n').slice(0, 3).join(' / ')}`); } finally { await ctx.close(); }
  }
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4174);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let mal = 0; const check = (c, m) => { if (!c) mal++; console.log(c ? '  \u2713' : '  \u2717', m); };
  await probarCristal({ navegador, check }); await probarPiezas({ navegador, check }); await navegador.close(); srv.close(); process.exit(mal ? 1 : 0);
}
