// (21/12/2026) Con la zona de la hora de un iPhone (59 px arriba y 34 abajo, que el navegador sabe imitar): lo que se vio en el
// simulador. El cielo de la puerta llega hasta arriba; la cabecera empieza justo donde se pega, sin franja; y el chat se abre con el
// separador de los sin leer a la vista, no debajo de la cabecera. Suelto, con dist/ ya construido: node test/e2e-hora.mjs
export async function probarHora({ navegador, check, base = 'http://localhost:4174' }) {
  const ctx = await navegador.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  const errores = []; p.on('pageerror', (e) => errores.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); localStorage.setItem('fbe-probar-bienvenida', '1'); } catch { /* */ } });
  try {
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, left: 0, right: 0 } });
    await p.goto(`${base}/?demo`);
    await p.locator('button.persona', { hasText: 'Ana' }).first().waitFor();
    const franja = await p.evaluate(() => { const s = getComputedStyle(document.body, '::before'); return { alto: s.height, fondo: s.backgroundColor, vidrio: s.backdropFilter }; });
    check(franja.alto === '59px' && franja.fondo === 'rgba(0, 0, 0, 0)' && franja.vidrio === 'none', `en la puerta, el cielo llega hasta arriba (${franja.fondo}, ${franja.vidrio})`);
    // (el color de la barra del sistema, del que sale si la hora va en blanco o en negro: app-arranque.js)
    const barra = () => p.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"]:not(#tc-portada)')].find((m) => !m.media || matchMedia(m.media).matches)?.content.toUpperCase());
    const NOCHE = '#1E1548';
    check(await barra() === NOCHE, 'y la hora, en blanco');
    await p.evaluate(() => window.scrollTo(0, 5000)); await p.waitForTimeout(400);
    const subida = await p.evaluate(() => ({ hoja: Math.round(document.querySelector('.acceso-caja').getBoundingClientRect().top), fondo: getComputedStyle(document.body, '::before').backgroundColor }));
    check(subida.hoja < 51 && subida.fondo !== 'rgba(0, 0, 0, 0)' && await barra() !== NOCHE, `al subir la hoja hasta la hora, la franja vuelve y la hora va en negro (${JSON.stringify(subida)})`);
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(400);
    check(await barra() === NOCHE, 'y al bajar, otra vez el cielo');
    await p.locator('button.persona', { hasText: 'Ana' }).first().click();
    await p.locator('nav.tabs').waitFor();
    await p.locator('.bdia').first().waitFor();
    check(await barra() === NOCHE, 'también con la bienvenida del día');
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    check(await barra() === NOCHE, 'y sigue así al volver a la app');
    for (let i = 0; i < 6; i++) { await p.waitForTimeout(350); if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); }
    const cab = () => p.evaluate(() => Math.round(document.querySelector('.cabecera').getBoundingClientRect().top));
    await p.evaluate(() => window.scrollTo(0, 0));
    const arriba = await cab(); await p.evaluate(() => window.scrollTo(0, 600)); await p.waitForTimeout(150); const bajada = await cab();
    check(arriba === 59 && bajada === 59, `la cabecera empieza donde se pega, sin franja (${arriba} y ${bajada})`);
    // (y en las demás pantallas: arriba del todo y al bajar, la cabecera está en el mismo sitio, así que no tapa lo primero)
    const mal = [];
    for (const h of ['semana', 'progreso', 'comidas', 'aprende', 'protocolos', 'equipo', 'checkin', 'perfil', 'hoy']) {
      await p.evaluate((x) => { location.hash = `#${x}`; }, h); await p.waitForTimeout(900);
      await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(120);
      const c = await p.evaluate(() => { const e = document.querySelector('.contenido > .cabecera:first-child'); if (!e) return null; const r = e.getBoundingClientRect(); const s = e.nextElementSibling?.getBoundingClientRect(); return { top: Math.round(r.top), baja: !!s && s.height > 0 && s.top < r.bottom - 1 }; });
      if (c && (c.top !== 59 || c.baja)) mal.push(`${h}: ${JSON.stringify(c)}`);
    }
    check(!mal.length, `ni en las demás pantallas ${mal.join(' ')}`);
    const deDia = await barra();
    check(deDia !== NOCHE, `en Hoy, con el tema claro, en negro (${deDia})`);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.getByRole('button', { name: /^Empezar sesi/ }).first().click();
    await p.locator('.portada-sesion').waitFor();
    check(await barra() === NOCHE, 'en la portada de la sesión, en blanco');
    await p.locator('.portada-barra button').first().click();
    await p.locator('nav.tabs').waitFor();
    check(await barra() === deDia, 'y al salir, como estaba');
    await p.locator('.tab[data-tab="mensajes"]').click();
    await p.locator('#chat-sin-leer').waitFor();
    await p.waitForTimeout(500);
    const s = await p.evaluate(() => ({ sep: document.getElementById('chat-sin-leer').getBoundingClientRect().top, cab: document.querySelector('.cabecera').getBoundingClientRect().bottom }));
    check(s.sep >= s.cab && s.sep < s.cab + 90, `el chat se abre con «sin leer» justo debajo de la cabecera (${Math.round(s.sep)} y ${Math.round(s.cab)})`);
    check(errores.length === 0, `sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
  } catch (e) { check(false, `la zona de la hora: ${e.message.split('\n').slice(0, 3).join(' / ')}`); } finally { await ctx.close(); }
  // (22/12/2026) en la tableta y el ordenador, la cabecera no lleva fondo arriba del todo, pero al bajar tiene que tenerlo: en la
  // v0.362.3, dentro de la sesión, se quedaba sin él y el texto pasaba por encima
  for (const quieto of ['no-preference', 'reduce']) {
    const c2 = await navegador.newContext({ viewport: { width: 1180, height: 820 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: quieto, bypassCSP: true });
    const q = await c2.newPage();
    try {
      await q.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
      await q.goto(`${base}/?demo`); await q.locator('button.persona', { hasText: 'Ana' }).first().click(); await q.locator('nav.tabs').waitFor(); await q.waitForTimeout(1500);
      for (let i = 0; i < 4; i++) { await q.keyboard.press('Escape'); await q.waitForTimeout(150); }
      const fondo = async (y) => { await q.evaluate((v) => scrollTo(0, v), y); await q.waitForTimeout(450); return q.evaluate(() => { const e = [...document.querySelectorAll('.cabecera')].filter((x) => x.getClientRects().length).at(-1); if (!e) return -1; const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g).map(Number); return scrollY < 30 ? 2 : m.length > 3 ? m[3] : 1; }); };
      const mal = [];
      for (const h of ['hoy', 'semana', 'comidas', 'aprende', 'protocolos', 'checkin', 'progreso', 'mensajes', 'equipo', 'perfil']) { await q.evaluate((v) => { location.hash = `#${v}`; }, h); await q.waitForTimeout(700); for (const y of [45, 400]) { const a = await fondo(y); if (a < 0.6) mal.push(`${h} a ${y} (${a})`); } }
      await q.evaluate(() => { location.hash = '#hoy'; }); await q.waitForTimeout(700);
      const toca = (t) => q.evaluate((v) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(v) && b.offsetParent)?.click(), t);
      await q.evaluate(() => scrollTo(0, 0)); await toca('Empezar sesión'); await q.waitForTimeout(1500); await toca('Empezar'); await q.waitForTimeout(1800);
      const s = await fondo(500); if (s < 0.6) mal.push(`sesión (${s})`);
      check(!mal.length && await q.locator('.serie').count() > 0, `en el ordenador, al bajar, la cabecera tapa lo que pasa por debajo${quieto === 'reduce' ? ' (con menos movimiento)' : ''} ${mal.join(', ')}`);
    } catch (e) { check(false, `la cabecera en el ordenador: ${e.message.split('\n')[0]}`); } finally { await c2.close(); }
  }
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4174);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let mal = 0; const check = (c, m) => { if (!c) mal++; console.log(c ? '  \u2713' : '  \u2717', m); };
  await probarHora({ navegador, check }); await navegador.close(); srv.close(); process.exit(mal ? 1 : 0);
}
