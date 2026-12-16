// (10/12/2026) El aviso del App Store, preparado y apagado (logica/app-store.js). Como el enlace aún no está puesto, la
// prueba lo pone solo en este navegador con «fbe-probar-appstore» (solo vale en un navegador automático). En la demo:
//   · Ana (asesoría) en un iPhone: la tarjeta «FBE Equipo ya está en el App Store», con su enlace, y «Ahora no» la quita
//     para siempre en ese móvil; en sus primeros pasos, «Descárgala del App Store» en lugar de la pantalla de inicio;
//   · sin enlace, en un ordenador, o con una cuenta de FBE Esencial: nada.
// A 390 px en claro y a 360 px en oscuro, sin errores de consola, sin desbordes y sin fallos de accesibilidad.
//   Suelta:  npm run build && node test/e2e-app-store.mjs   (CHROME_PATH si Chrome no está en /opt/google/chrome/chrome)
//   Dentro de e2e.test.mjs:  const { probarAppStore } = await import('./e2e-app-store.mjs'); await probarAppStore({ navegador, check });
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
// (16/12/2026) con el enlace ya puesto (APP_STORE), la tarjeta lleva ese; si no, el de la prueba
const { APP_STORE } = await import('../web/src/logica/app-store.js');
const ENLACE = APP_STORE || 'https://apps.apple.com/es/app/fbe-equipo/id6754321098';
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';

export async function probarAppStore({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  async function abrir({ ancho = 390, alto = 844, oscuro = false, iphone = true, enlace = ENLACE, demo = '', pasosOcultos = true } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, hasTouch: true,
      colorScheme: oscuro ? 'dark' : 'light', ...(iphone ? { userAgent: UA_IPHONE } : {}) });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.addInitScript(([e, o]) => {
      try {
        if (!sessionStorage.getItem('fbe-prueba-lista')) {
          if (e) localStorage.setItem('fbe-probar-appstore', e); else localStorage.removeItem('fbe-probar-appstore');
          if (o) localStorage.setItem('fbe-primeros-pasos-oculto', 'true');
          sessionStorage.setItem('fbe-prueba-lista', '1');
        }
      } catch { /* */ }
    }, [enlace, pasosOcultos]);
    await p.goto(`${base}/?demo${demo}`);
    return { ctx, p };
  }
  const cerrarDialogos = async (p) => {
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Empezar', 'Saltar']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 4000 }).catch(() => {}); hecho = true; break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
  };
  const entrar = async (p, quien) => {
    await p.getByRole('button', { name: new RegExp(quien) }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 1500 }).catch(() => {});
    await p.waitForTimeout(600);
    await cerrarDialogos(p);
    await p.waitForTimeout(1500);
  };
  async function revisar(p, paso) {
    await p.evaluate(async () => {
      const enMarcha = () => document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity && a.playState === 'running');
      const fin = Date.now() + 3000;
      while (Date.now() < fin) {
        const en = enMarcha();
        if (en.length) { await Promise.race([Promise.all(en.map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 700))]); continue; }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        if (!enMarcha().length) return;
      }
    });
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[data-aviso-appstore], [data-aviso-appstore] *')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1); }).length, vista);
    if (fuera) errores.push(`${paso}: ${fuera} elementos del aviso se salen de la pantalla`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document.querySelector('[data-aviso-appstore]') || document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
    if (capturas) await p.screenshot({ path: `${capturas}/app-store-${paso}.png` });
  }
  const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim();

  // 1. Ana, en un iPhone, con el enlace: la tarjeta
  let { ctx, p } = await abrir();
  try {
    await entrar(p, 'Ana');
    const aviso = p.locator('[data-aviso-appstore]');
    const sale = await aviso.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    const t = sale ? limpio(await aviso.textContent()) : '';
    const a = aviso.getByRole('link', { name: 'Descargarla' });
    check(sale && /FBE Equipo ya está en el App Store/.test(t) && /correo y contraseña de siempre/.test(t) && await a.getAttribute('href') === ENLACE && await a.getAttribute('target') === '_blank',
      `Ana, en un iPhone: en Hoy, «FBE Equipo ya está en el App Store» con el enlace a la app (${t.slice(0, 90)})`);
    await aviso.scrollIntoViewIfNeeded().catch(() => {});
    await revisar(p, 'claro');
    await aviso.getByRole('button', { name: 'Ahora no' }).click();
    const fuera = await aviso.waitFor({ state: 'detached', timeout: 5000 }).then(() => true).catch(() => false);
    await p.reload(); await p.locator('nav.tabs').waitFor({ timeout: 30000 }); await cerrarDialogos(p); await p.waitForTimeout(2000);
    check(fuera && (await p.locator('[data-aviso-appstore]').count()) === 0, '«Ahora no» la quita, también al volver a abrir');
  } catch (e) {
    check(false, `El aviso del App Store (Ana, iPhone): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 2. Sus primeros pasos, en un iPhone con el enlace: «Descárgala del App Store»
  ({ ctx, p } = await abrir({ pasosOcultos: false }));
  try {
    await entrar(p, 'Ana');
    // (Ana, como si acabara de llegar: así salen sus primeros pasos; la demo guarda lo suyo con algo de retraso)
    await p.waitForTimeout(1500);
    await p.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('fbe-demo-v2') || '{}');
      const a = (d.atletas || []).find((x) => /^Ana/.test(x.nombre));
      a.fecha_alta = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
      localStorage.setItem('fbe-demo-v2', JSON.stringify(d));
      localStorage.removeItem('fbe-primeros-pasos-oculto');
    });
    await p.reload(); await p.locator('nav.tabs').waitFor({ timeout: 30000 }); await cerrarDialogos(p);
    const pasos = p.locator('.primeros-pasos');
    await pasos.waitFor({ timeout: 15000 });
    const paso = pasos.locator('li', { hasText: 'Descárgala del App Store' });
    check(await paso.count() === 1 && await pasos.locator('li', { hasText: 'Ponla en tu pantalla de inicio' }).count() === 0 && await paso.getByRole('button', { name: 'Descargarla' }).count() === 1
      && (await p.locator('[data-aviso-appstore]').count()) === 0,
      'en sus primeros pasos, «Descárgala del App Store» (con «Descargarla») en lugar de «Ponla en tu pantalla de inicio», y sin la tarjeta repetida');
    await paso.scrollIntoViewIfNeeded().catch(() => {});
    if (capturas) await p.screenshot({ path: `${capturas}/app-store-pasos.png` });
  } catch (e) {
    check(false, `El aviso del App Store (primeros pasos): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 3. A 360 px en oscuro
  ({ ctx, p } = await abrir({ ancho: 360, alto: 780, oscuro: true }));
  try {
    await entrar(p, 'Ana');
    const aviso = p.locator('[data-aviso-appstore]');
    await aviso.waitFor({ timeout: 15000 });
    await aviso.scrollIntoViewIfNeeded().catch(() => {});
    await revisar(p, 'oscuro-360');
    check(true, 'a 360 px y en oscuro, la tarjeta cabe');
  } catch (e) {
    check(false, `El aviso del App Store (360 px, oscuro): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 4. Donde no tiene que salir: sin enlace, en un ordenador y con FBE Esencial
  for (const [caso, op, quien] of [...(APP_STORE ? [] : [['sin enlace (como ahora)', { enlace: null }, 'Ana']]), ['en un ordenador', { iphone: false }, 'Ana'], ['con una cuenta de FBE Esencial', { demo: '=esencial' }, 'Marina']]) {
    ({ ctx, p } = await abrir(op));
    try {
      await entrar(p, quien);
      await p.waitForTimeout(2500);
      check((await p.locator('[data-aviso-appstore]').count()) === 0 && !/Descárgala del App Store/.test(limpio(await p.locator('body').textContent())), `${caso}: no sale`);
    } catch (e) {
      check(false, `El aviso del App Store (${caso}): ${e.message.split('\n')[0]}`);
    } finally { await ctx.close(); }
  }

  check(errores.length === 0, `sin errores de consola, desbordes ni fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 5).join(' ## ')}` : ''}`);
}

// Suelta
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4186);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
  console.log('El aviso del App Store');
  await probarAppStore({ navegador, check, base: 'http://localhost:4186', capturas: process.env.CAPTURAS || null });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
