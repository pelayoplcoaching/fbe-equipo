// v0.296 (belleza 496): cada llegada a la app, de punta a punta, en la demo y en un iPhone de Playwright. Lo llama
// e2e.test.mjs. Cada una dice qué portada sale, qué se ve después y dónde se acaba:
//   · en frío (sin cuenta abierta, primera apertura del día): la portada entera y la puerta;
//   · la bienvenida del día (la primera apertura con la cuenta abierta) y la vuelta el mismo día: la portada corta y Hoy;
//   · desde un aviso (#mensajes) y desde el atajo del icono (?accion=sesion): a su sitio, sin que la bienvenida se cruce;
//   · con la app guardada y sin red: la portada, la bienvenida con sus estilos y Hoy;
//   · la primera vez (FBE Esencial) y el coach.
// Lo de cada pantalla por dentro tiene su prueba (la portada en la parte principal; la bienvenida, e2e-bienvenida-068;
// la puerta, e2e-puerta; la primera vez y volver donde estabas, e2e-primera).
import { devices } from 'playwright';

export async function probarLlegadas({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  // (sin red, lo que no se puede descargar sale en la consola del navegador: eso no es un fallo de la app)
  const DE_LA_RED = /ERR_INTERNET_DISCONNECTED|Failed to load resource|net::ERR_FAILED/;
  async function abrir({ bienvenida = false, sw = false } = {}) {
    const ctx = await navegador.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, locale: 'es-ES', bypassCSP: true, ...(sw ? { serviceWorkers: 'allow' } : {}) });
    // (lo que la portada deja dicho en <html> se apunta al arrancar: qué portada toca y si se viene de fuera)
    await ctx.addInitScript(({ bienvenida: b, sw: s }) => {
      try { if (b) localStorage.setItem('fbe-probar-bienvenida', '1'); if (s) localStorage.setItem('fbe-sw-local', '1'); } catch { /* */ }
      window.__portada = { hubo: false, t0: performance.now(), fuera: null };
      const mirar = () => {
        const el = document.getElementById('portada');
        if (el) window.__portada.hubo = true;
        else if (window.__portada.hubo && window.__portada.fuera == null) window.__portada.fuera = Math.round(performance.now() - window.__portada.t0);
      };
      new MutationObserver(mirar).observe(document, { subtree: true, childList: true });
      document.addEventListener('DOMContentLoaded', mirar);
    }, { bienvenida, sw });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !DE_LA_RED.test(m.text())) errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    return { ctx, p };
  }
  const llegada = (p) => p.evaluate(() => ({
    corta: document.documentElement.dataset.portada === 'corta', deFuera: document.documentElement.hasAttribute('data-de-fuera'),
    hubo: window.__portada?.hubo === true, fuera: window.__portada?.fuera ?? null, queda: !!document.getElementById('portada'),
    dia: localStorage.getItem('fbe-portada-dia'), ancho: document.documentElement.scrollWidth,
  }));
  const sinPortada = (p, ms = 30000) => p.waitForFunction(() => !document.getElementById('portada'), null, { timeout: ms });
  const hasta = async (p, f, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await f()) return true; await p.waitForTimeout(150); } return !!(await f()); };
  const cerrarHojas = async (p) => { for (let i = 0; i < 5 && await p.locator('[aria-modal="true"]').count(); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); } };

  // ---------- En frío: sin cuenta abierta y la primera apertura del día → la portada entera y la puerta
  {
    const { ctx, p } = await abrir();
    await p.goto(`${base}/?demo`);
    await p.locator('.acceso-caja').waitFor({ timeout: 30000 });
    await sinPortada(p);
    const d = await llegada(p);
    const puerta = await p.evaluate(() => ({ lobo: !!document.querySelector('.acceso-caja svg path, .acceso svg path'), personas: document.querySelectorAll('.pta-persona').length, h1: document.querySelector('.acceso-caja h1, .acceso h1')?.textContent.trim() || '' }));
    check(d.hubo && !d.corta && !d.deFuera && !d.queda && /^\d{4}-\d{2}-\d{2}$/.test(d.dia || '') && d.ancho <= 390 && puerta.personas >= 5,
      `en frío: la portada entera (la primera del día; se apunta solo el día) y, al irse, la puerta con sus ${puerta.personas} fichas ${JSON.stringify({ ...d, h1: puerta.h1 })}`);
    // se entra: ya con la cuenta abierta (en las pruebas, sin la bienvenida si no se pide)
    await p.getByRole('button', { name: /Ana López/ }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    // (la noche de la puerta se queda encima hasta que Hoy está pintado y entonces se retira: como mucho, 4 s)
    const t0 = Date.now();
    const seVa = await hasta(p, async () => await p.locator('.pta-telon').count() === 0, 6000);
    check(seVa && await p.locator('.hero-dia').count() === 1 && await p.locator('.acceso-caja').count() === 0, `y al entrar, Hoy: la noche de la puerta se retira sola (${Date.now() - t0} ms después de estar la app) y no queda nada de la puerta`);
    await ctx.close();
  }

  // ---------- La bienvenida del día y la vuelta el mismo día
  {
    const { ctx, p } = await abrir({ bienvenida: true });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Ana López/ }).first().click();
    const bv = p.locator('.bdia[data-bv]');
    await bv.waitFor({ timeout: 30000 });
    const boton = bv.locator('.bdia-empezar');
    await hasta(p, async () => !(await boton.isDisabled()), 8000);
    const b = await p.evaluate(() => {
      const el = document.querySelector('.bdia'); const bt = el.querySelector('.bdia-empezar').getBoundingClientRect();
      return { fija: getComputedStyle(el).position === 'fixed', alto: Math.round(bt.height), dentro: bt.bottom <= innerHeight + 1 && bt.top >= 0, titulo: document.getElementById('bdia-titulo')?.textContent.replace(/\s+/g, ' ').trim() || '', rotulo: el.querySelector('.ini-rotulo')?.textContent.trim() || '', ver: !!el.querySelector('.ini-ver'), tabs: !!document.querySelector('nav.tabs') };
    });
    check(b.fija && b.alto >= 44 && b.dentro && /Ana/.test(b.titulo) && /^Empezar/.test(b.rotulo),
      `la primera apertura del día con la cuenta abierta: la bienvenida, con «${b.rotulo}» a la vista sin deslizar ${JSON.stringify(b)}`);
    // «Ver mi día» (o «Empezar» si hoy no toca sesión) deja en Hoy
    await (b.ver ? bv.locator('.ini-ver') : boton).click();
    await hasta(p, async () => await p.locator('.bdia').count() === 0, 8000);
    check(await p.locator('.bdia').count() === 0 && await p.locator('.hero-dia').count() === 1, 'y de la bienvenida, a Hoy');
    await cerrarHojas(p);
    // la vuelta, el mismo día: la portada corta y directo a Hoy, sin bienvenida
    await p.goto(`${base}/?demo`);
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await sinPortada(p);
    await p.waitForTimeout(1200);
    const v = await llegada(p);
    check(v.corta && !v.deFuera && await p.locator('.bdia').count() === 0 && await p.locator('.hero-dia').count() === 1 && await p.locator('.acceso-caja').count() === 0,
      `la vuelta el mismo día: la portada corta y directo a Hoy, sin bienvenida ni puerta ${JSON.stringify(v)}`);
    await ctx.close();
  }

  // ---------- Desde un aviso y desde el atajo del icono: a su sitio, sin que la bienvenida se cruce
  {
    const { ctx, p } = await abrir({ bienvenida: true });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Ana López/ }).first().click();
    // (la bienvenida de hoy está por ver: no se cierra, así sigue tocando en las dos llegadas)
    await p.locator('.bdia[data-bv]').waitFor({ timeout: 30000 });
    // (la demo guarda sus datos un instante después de entrar: si se sale antes, al volver no los encuentra)
    await p.waitForTimeout(1200);
    // (se sale de la página antes: ir a la misma dirección con otra almohadilla no vuelve a cargar la app)
    await p.goto('about:blank');
    await p.goto(`${base}/?demo#mensajes`);
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await sinPortada(p);
    await p.waitForTimeout(1500);
    const a = await llegada(p);
    const enMensajes = await p.evaluate(() => ({ tab: document.querySelector('nav.tabs [aria-current="page"]')?.dataset.tab || '', almohadilla: location.hash }));
    check(a.corta && a.deFuera && await p.locator('.bdia').count() === 0 && enMensajes.tab === 'mensajes',
      `desde un aviso (#mensajes): la portada corta, sin bienvenida y directo a Mensajes ${JSON.stringify({ ...a, ...enMensajes })}`);
    await p.goto(`${base}/?demo&accion=sesion#hoy`);
    await p.locator('.portada-sesion, .sesion-vista .ejercicio').first().waitFor({ timeout: 30000 });
    await sinPortada(p);
    const s = await llegada(p);
    const enSesion = await p.evaluate(() => ({ portada: !!document.querySelector('.portada-sesion'), sesion: !!document.querySelector('.sesion-vista'), busqueda: location.search }));
    check(s.corta && s.deFuera && await p.locator('.bdia').count() === 0 && (enSesion.portada || enSesion.sesion) && !/accion/.test(enSesion.busqueda),
      `desde el atajo del icono («Empezar la sesión de hoy»): la portada corta y directo a la sesión, sin que la bienvenida se cruce ${JSON.stringify({ ...s, ...enSesion })}`);
    await ctx.close();
  }

  // ---------- Con la app guardada y sin red: la portada, la bienvenida con sus estilos y Hoy
  {
    const { ctx, p } = await abrir({ bienvenida: true, sw: true });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Ana López/ }).first().click();
    await p.locator('.bdia[data-bv]').waitFor({ timeout: 30000 });
    await p.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 30000))]));
    if (!(await p.evaluate(() => !!navigator.serviceWorker.controller))) { await p.reload(); await p.locator('.bdia[data-bv]').waitFor({ timeout: 30000 }); }
    const guardada = await hasta(p, () => p.evaluate(async () => { if (!navigator.serviceWorker.controller) return false; for (const k of await caches.keys()) if (k.startsWith('fbe-atletas-') && (await (await caches.open(k)).keys()).length > 300) return true; return false; }), 40000);
    await p.waitForTimeout(800);
    // con la app guardada (aún con red): abre desde el móvil
    await p.reload();
    await p.locator('.bdia[data-bv]').waitFor({ timeout: 30000 });
    const conRed = await p.evaluate(() => { const r = performance.getEntriesByType('resource').filter((x) => /\/app\.(js|css)/.test(x.name)); return { n: r.length, delMovil: r.length > 0 && r.every((x) => x.transferSize === 0 || x.workerStart > 0) }; });
    check(guardada && conRed.delMovil, `con la app guardada, el código y los estilos salen del móvil, no de la red ${JSON.stringify(conRed)}`);
    await ctx.setOffline(true);
    const t0 = Date.now();
    await p.reload();
    await p.locator('.bdia[data-bv]').waitFor({ timeout: 20000 });
    const ms = Date.now() - t0;
    const boton = p.locator('.bdia .bdia-empezar');
    await hasta(p, async () => !(await boton.isDisabled()), 8000);
    const o = await p.evaluate(() => {
      const el = document.querySelector('.bdia'); const bt = el.querySelector('.bdia-empezar');
      const hojas = [...document.styleSheets].filter((h) => /BienvenidaDia/.test(h.href || '')).map((h) => { try { return h.cssRules.length; } catch { return -1; } });
      return { fija: getComputedStyle(el).position === 'fixed', boton: Math.round(bt.getBoundingClientRect().height), fondoBoton: getComputedStyle(bt).backgroundColor, hojas, corta: document.documentElement.dataset.portada === 'corta', red: navigator.onLine };
    });
    check(!o.red && o.fija && o.boton >= 44 && !/rgba\(0, 0, 0, 0\)|transparent/.test(o.fondoBoton) && o.hojas.length >= 1 && o.hojas.every((n) => n > 0),
      `sin red, la app abre igual (${ms} ms): la portada y la bienvenida, con los estilos de su trozo ${JSON.stringify(o)}`);
    const ver = p.locator('.bdia .ini-ver');
    await (await ver.count() ? ver : boton).click();
    await hasta(p, async () => await p.locator('.bdia').count() === 0, 8000);
    const hoy = await p.evaluate(() => ({ hero: !!document.querySelector('.hero-dia'), barra: getComputedStyle(document.querySelector('nav.tabs')).position, banda: document.querySelectorAll('.banda-conexion.sin-red').length, fallo: document.querySelectorAll('.toast.error, .error[role=alert]').length }));
    check(hoy.hero && hoy.barra === 'fixed' && hoy.banda === 1 && hoy.fallo === 0, `y de ahí a Hoy, con su línea «Sin conexión» y sin errores ${JSON.stringify(hoy)}`);
    await ctx.setOffline(false).catch(() => {});
    await ctx.close();
  }

  // ---------- La primera vez (FBE Esencial): sus pantallas, no la bienvenida del día
  {
    const { ctx, p } = await abrir({ bienvenida: true });
    await p.goto(`${base}/?demo=esencial`);
    await sinPortada(p);
    const d = await llegada(p);
    const app = await p.evaluate(() => ({ app: document.documentElement.dataset.app || '', titulo: document.title }));
    await p.getByRole('button', { name: /Marina Ortega/ }).click();
    const bv = p.getByRole('dialog', { name: 'Bienvenida a FBE Esencial' });
    await bv.waitFor({ timeout: 20000 });
    await p.waitForTimeout(600);
    check(d.hubo && app.app === 'esencial' && /FBE Esencial/.test(app.titulo) && await p.locator('.bdia').count() === 0 && await p.locator('.bienvenida.prm').count() === 1,
      `la primera vez (FBE Esencial): su portada y su puerta, y al entrar, sus pantallas de la primera vez (no la bienvenida del día) ${JSON.stringify({ ...d, ...app })}`);
    await ctx.close();
  }

  // ---------- El coach: su bienvenida y su panel
  {
    const { ctx, p } = await abrir({ bienvenida: true });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Pelayo/ }).first().click();
    const bc = p.getByRole('dialog', { name: /Valar morghulis/ });
    await bc.waitFor({ timeout: 30000 });
    const boton = bc.getByRole('button', { name: 'Empezar', exact: true });
    await boton.waitFor({ timeout: 8000 });
    await boton.click();
    await hasta(p, async () => await p.locator('.bdia').count() === 0, 8000);
    const c = await p.evaluate(() => ({ tabs: !!document.querySelector('nav.tabs'), tab: document.querySelector('nav.tabs [aria-current="page"]')?.dataset.tab || document.querySelector('nav.tabs [aria-current="page"]')?.textContent.trim() || '', bdia: document.querySelectorAll('.bdia').length }));
    check(c.tabs && c.bdia === 0, `el coach: su bienvenida («Valar morghulis, coach supremo») y, con «Empezar», su panel ${JSON.stringify(c)}`);
    // y su vuelta el mismo día: directo al panel, con la portada corta
    await p.goto(`${base}/?demo`);
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await sinPortada(p);
    await p.waitForTimeout(1000);
    const v = await llegada(p);
    check(v.corta && await p.locator('.bdia').count() === 0, `y su vuelta el mismo día: la portada corta y directo al panel ${JSON.stringify(v)}`);
    await ctx.close();
  }

  check(errores.length === 0, `las llegadas, sin errores en la consola${errores.length ? `: ${[...new Set(errores)].slice(0, 6).join(' | ')}` : ''}`);
}
