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
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4174);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let mal = 0; const check = (c, m) => { if (!c) mal++; console.log(c ? '  \u2713' : '  \u2717', m); };
  await probarCristal({ navegador, check }); await navegador.close(); srv.close(); process.exit(mal ? 1 : 0);
}
