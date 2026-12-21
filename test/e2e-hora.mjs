// (21/12/2026) Con la zona de la hora de un iPhone (59 px arriba y 34 abajo, que el navegador sabe imitar): lo que se vio en el
// simulador. El cielo de la puerta llega hasta arriba; la cabecera empieza justo donde se pega, sin franja; y el chat se abre con el
// separador de los sin leer a la vista, no debajo de la cabecera. Suelto, con dist/ ya construido: node test/e2e-hora.mjs
export async function probarHora({ navegador, check, base = 'http://localhost:4174' }) {
  const ctx = await navegador.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  const errores = []; p.on('pageerror', (e) => errores.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  try {
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, left: 0, right: 0 } });
    await p.goto(`${base}/?demo`);
    await p.locator('button.persona', { hasText: 'Ana' }).first().waitFor();
    const franja = await p.evaluate(() => { const s = getComputedStyle(document.body, '::before'); return { alto: s.height, fondo: s.backgroundColor, vidrio: s.backdropFilter }; });
    check(franja.alto === '59px' && franja.fondo === 'rgba(0, 0, 0, 0)' && franja.vidrio === 'none', `en la puerta, el cielo llega hasta arriba (${franja.fondo}, ${franja.vidrio})`);
    await p.locator('button.persona', { hasText: 'Ana' }).first().click();
    await p.locator('nav.tabs').waitFor();
    for (let i = 0; i < 6; i++) { await p.waitForTimeout(350); if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); }
    const cab = () => p.evaluate(() => Math.round(document.querySelector('.cabecera').getBoundingClientRect().top));
    await p.evaluate(() => window.scrollTo(0, 0));
    const arriba = await cab(); await p.evaluate(() => window.scrollTo(0, 600)); await p.waitForTimeout(150); const bajada = await cab();
    check(arriba === 59 && bajada === 59, `la cabecera empieza donde se pega, sin franja (${arriba} y ${bajada})`);
    await p.locator('.tab[data-tab="mensajes"]').click();
    await p.locator('#chat-sin-leer').waitFor();
    await p.waitForTimeout(500);
    const s = await p.evaluate(() => ({ sep: document.getElementById('chat-sin-leer').getBoundingClientRect().top, cab: document.querySelector('.cabecera').getBoundingClientRect().bottom }));
    check(s.sep >= s.cab && s.sep < s.cab + 90, `el chat se abre con «sin leer» justo debajo de la cabecera (${Math.round(s.sep)} y ${Math.round(s.cab)})`);
    check(errores.length === 0, `sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
  } catch (e) { check(false, `la zona de la hora: ${e.message.split('\n').slice(0, 3).join(' / ')}`); } finally { await ctx.close(); }
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4174);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let mal = 0; const check = (c, m) => { if (!c) mal++; console.log(c ? '  \u2713' : '  \u2717', m); };
  await probarHora({ navegador, check }); await navegador.close(); srv.close(); process.exit(mal ? 1 : 0);
}
