// (22/12/2026) El vídeo de la ficha del App Store («vista previa de la app», 886 x 1920, 30 fps, de 15 a 30 s) y la demo en bucle
// para la web, sacados de la demo (atletas inventados), fotograma a fotograma: el reloj de la página lo lleva este guion, así que el
// movimiento sale entero aunque el ordenador vaya despacio. Con dist/ ya construido:
//   FBE_FECHA=2026-12-17T18:30:00+01:00 node nativa/tienda/video-ficha.mjs <app> <salida> [escena,escena]
// Deja un clip por escena (escena-*.mp4) y «ficha.mp4» (App Store). Con SIN_FRASE=1, los clips van sin frases (limpia-*.mp4) y sale
// «bucle.mp4» (para la web: sin sonido y ligero) con su primera imagen. SOLO_MONTAR=1: junta los clips que ya hay.
// VARIANTE=esencial: el de la página de FBE Esencial (la llegada, el plan y lo de dentro, con Tomás), con las frases de sus capturas.
import { createRequire } from 'node:module';
import { mkdirSync, existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
const [app, out, solo = ''] = process.argv.slice(2);
const { chromium } = createRequire(`${app}/package.json`)('playwright');
const { servir } = await import(`${app}/test/servidor.mjs`);
mkdirSync(out, { recursive: true });
const LIMPIA = process.env.SIN_FRASE === '1', PRE = LIMPIA ? 'limpia' : 'escena';
const ESENCIAL = process.env.VARIANTE === 'esencial';
const FPS = 30, ANCHO = 443, ALTO = 960, INICIO = new Date(process.env.FBE_FECHA || '2026-12-17T18:30:00+01:00').getTime();

// ------------------------------------------------------------------ el reloj de la página, en manos del guion
const RELOJ = (inicio) => {
  const FechaDeVerdad = Date, cadaDeVerdad = window.setInterval.bind(window);
  let t = 0, id = 1, mano = false, rafs = new Map(); const cola = new Map(), nuestras = new WeakMap();
  class D extends FechaDeVerdad { constructor(...a) { if (a.length) super(...a); else super(inicio + t); } static now() { return inicio + t; } }
  window.Date = D; performance.now = () => t;
  const correr = (f, a = []) => { try { if (typeof f === 'function') f(...a); } catch (e) { console.error('reloj', e); } };
  window.setTimeout = (f, ms = 0, ...a) => { const k = id++; cola.set(k, { t: t + Math.max(0, Number(ms) || 0), f, a }); return k; };
  window.setInterval = (f, ms = 0, ...a) => { const k = id++, cada = Math.max(4, Number(ms) || 0); cola.set(k, { t: t + cada, f, a, cada }); return k; };
  window.clearTimeout = window.clearInterval = (k) => { cola.delete(k); };
  window.requestAnimationFrame = (f) => { const k = id++; rafs.set(k, f); return k; };
  window.cancelAnimationFrame = (k) => { rafs.delete(k); };
  window.requestIdleCallback = (f) => window.setTimeout(() => f({ didTimeout: false, timeRemaining: () => 12 }), 1);
  window.cancelIdleCallback = window.clearTimeout;
  // Las animaciones y transiciones de la hoja de estilos: paradas y puestas en su sitio en cada fotograma
  const animar = () => {
    for (const a of document.getAnimations?.() || []) {
      if (a.timeline !== document.timeline) continue;
      let ini = nuestras.get(a);
      if (ini == null) { if (a.playState !== 'running') continue; ini = t; nuestras.set(a, ini); try { a.pause(); } catch { continue; } }
      const fin = Number(a.effect?.getComputedTiming().endTime), c = (t - ini) * Math.abs(a.playbackRate || 1);
      try { if (Number.isFinite(fin) && c >= fin) { nuestras.delete(a); a.finish(); } else a.currentTime = c; } catch { /* ya no está */ }
    }
  };
  const avanza = (dt) => {
    const hasta = t + dt;
    for (let n = 0; n < 4000; n++) {
      let k = null, m = Infinity;
      for (const [i, x] of cola) if (x.t <= hasta && x.t < m) { m = x.t; k = i; }
      if (k == null) break;
      const x = cola.get(k); t = Math.max(t, x.t);
      if (x.cada) x.t = t + x.cada; else cola.delete(k);
      correr(x.f, x.a);
    }
    t = hasta;
    const de = rafs; rafs = new Map(); for (const f of de.values()) correr(f, [t]);
    animar();
  };
  // (fuera de las escenas anda solo; en una escena, solo con avanza())
  cadaDeVerdad(() => { if (!mano) avanza(16); }, 16);
  window.__reloj = { avanza, mano: (si) => { mano = si; } };
};

// ------------------------------------------------------------------ lo que va encima: la barra de la hora, el dedo y la frase
const ENCIMA = () => {
  if (document.getElementById('vf')) return;
  const d = document.createElement('div'); d.id = 'vf';
  d.innerHTML = `<style>
    #vf, #vf * { box-sizing: border-box; animation: none !important; transition: none !important; }
    #vf { position: fixed; inset: 0; z-index: 2147483647; pointer-events: none; font-family: -apple-system, 'Inter', 'Helvetica Neue', Arial, sans-serif; }
    #vf .vf-hora { position: absolute; top: 17px; left: 50px; font-size: 18px; font-weight: 600; letter-spacing: .1px; }
    #vf .vf-isla { position: absolute; top: 13px; left: 50%; width: 128px; height: 37px; margin-left: -64px; border-radius: 20px; background: #000; }
    #vf .vf-bateria { position: absolute; top: 19px; right: 32px; display: flex; gap: 6px; align-items: center; }
    #vf .vf-raya { position: absolute; bottom: 8px; left: 50%; width: 148px; height: 5px; margin-left: -74px; border-radius: 3px; background: currentColor; opacity: .9; }
    #vf .vf-velo { position: absolute; inset: auto 0 0; height: 370px; background: linear-gradient(transparent, rgba(20,11,58,.62) 26%, rgba(20,11,58,.95) 48%, rgba(20,11,58,.99)); opacity: 0; }
    #vf .vf-frase { position: absolute; font-variation-settings: normal; left: 26px; right: 26px; bottom: 62px; color: #fff; font-family: var(--f); font-weight: 800; font-stretch: var(--ancho-titulo); font-size: 33px; line-height: 1.12; letter-spacing: -.3px; text-wrap: balance; opacity: 0; }
    #vf .vf-dedo { position: absolute; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; background: rgba(255,255,255,.42); box-shadow: 0 0 0 1.5px rgba(255,255,255,.75), 0 3px 14px rgba(20,11,58,.45); opacity: 0; }
  </style>
  <span class="vf-hora">9:41</span><span class="vf-isla"></span>
  <span class="vf-bateria"><svg width="19" height="13" viewBox="0 0 19 13" fill="currentColor"><rect x="0" y="8" width="3.4" height="5" rx="1"/><rect x="5.1" y="5.4" width="3.4" height="7.6" rx="1"/><rect x="10.2" y="2.7" width="3.4" height="10.3" rx="1"/><rect x="15.3" y="0" width="3.4" height="13" rx="1"/></svg>
  <svg width="18" height="13" viewBox="0 0 18 13" fill="currentColor"><path d="M9 2.6c2.5 0 4.8 1 6.5 2.6l1.2-1.3A11 11 0 0 0 9 .8 11 11 0 0 0 1.3 3.900l1.200 1.300A9.300 9.300 0 0 1 9 2.600Zm0 4.100c1.400 0 2.700.5 3.700 1.400l1.200-1.300A7.200 7.200 0 0 0 9 4.900a7.200 7.200 0 0 0-4.900 1.900l1.200 1.300C6.300 7.200 7.600 6.700 9 6.700Zm2.100 3.100A3 3 0 0 0 9 9a3 3 0 0 0-2.100.8L9 12.100l2.100-2.300Z"/></svg>
  <svg width="28" height="13" viewBox="0 0 28 13"><rect x=".6" y=".6" width="23.800" height="11.800" rx="3.800" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="1.100"/><rect x="2.200" y="2.200" width="20.600" height="8.600" rx="2.400" fill="currentColor"/><path d="M25.700 4.500v4c.8-.3 1.400-1.100 1.400-2s-.6-1.700-1.400-2Z" fill="currentColor" fill-opacity=".5"/></svg></span>
  <span class="vf-raya"></span><div class="vf-velo"></div><p class="vf-frase" style="margin:0"></p><span class="vf-dedo"></span>`;
  document.documentElement.appendChild(d);
};
const PONER = (e) => {
  const q = (s) => document.querySelector(`#vf ${s}`); if (!q('.vf-hora')) return;
  // (la hora, en blanco o en negro como en el iPhone: por el color de la barra que pide la web)
  const m = [...document.querySelectorAll('meta[name="theme-color"]')].find((x) => !x.media || matchMedia(x.media).matches)?.content || '#ffffff';
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(m.slice(i, i + 2), 16)); const oscuro = 0.3 * r + 0.59 * g + 0.11 * b < 120;
  document.getElementById('vf').style.color = oscuro ? '#fff' : '#0b0914';
  q('.vf-raya').style.color = e.velo > 0.5 ? '#fff' : '#0b0914';
  q('.vf-velo').style.opacity = e.velo; const f = q('.vf-frase'); if (f.textContent !== e.frase) f.textContent = e.frase;
  f.style.opacity = e.letra; f.style.transform = `translateY(${(1 - e.letra) * 16}px)`;
  const d = q('.vf-dedo'); d.style.opacity = e.dedo?.o || 0; if (e.dedo) { d.style.left = `${e.dedo.x}px`; d.style.top = `${e.dedo.y}px`; d.style.transform = `scale(${e.dedo.s})`; }
};

const srv = await servir(`${app}/dist`, 4500 + Math.floor(Math.random() * 90)); const base = `http://localhost:${srv.address().port}`;
const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });

const suave = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
class Escena {
  constructor(p, cdp, nombre, frase) { Object.assign(this, { p, cdp, nombre, frase, n: 0, dedo: null }); }
  async empezar() {
    await this.p.evaluate(ENCIMA); await this.p.evaluate(() => window.__reloj.mano(true));
    this.ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${ANCHO * 2}:${ALTO * 2}:out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', `${out}/${this.nombre}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    this.fin = new Promise((ok) => this.ff.on('close', ok));
  }
  // un fotograma: el reloj avanza, se pone lo de encima y se hace la foto
  async cuadro() {
    const s = this.n / FPS, dura = 2.6, entra = Math.min(1, s / 0.4), sale = Math.min(1, Math.max(0, (s - dura) / 0.35));
    const v = !this.frase ? 0 : suave(entra) * (1 - suave(sale));
    await this.p.evaluate((dt) => window.__reloj.avanza(dt), 1000 / FPS);
    await this.p.evaluate(PONER, { velo: v, letra: v, frase: this.frase || '', dedo: this.dedo });
    const { data } = await this.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96, captureBeyondViewport: false });
    if (!this.ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise((ok) => this.ff.stdin.once('drain', ok));
    this.n++;
  }
  async espera(seg) { for (let i = 0; i < Math.round(seg * FPS); i++) await this.cuadro(); }
  async baja(hasta, seg) { const de = await this.p.evaluate(() => scrollY), k = Math.round(seg * FPS); for (let i = 1; i <= k; i++) { await this.p.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), de + (hasta - de) * suave(i / k)); await this.cuadro(); } }
  // tocar: el dedo aparece, aprieta y se va; el toque de verdad, a mitad
  async toca(loc, { antes = null } = {}) {
    const c = await loc.boundingBox(); if (!c) throw new Error(`no está: ${loc}`);
    const x = c.x + c.width / 2, y = c.y + c.height / 2;
    for (let i = 1; i <= 7; i++) { this.dedo = { x, y, o: i / 7, s: 1.25 - 0.25 * (i / 7) }; await this.cuadro(); }
    if (antes) await antes();
    await loc.evaluate((e) => e.click());
    for (let i = 1; i <= 8; i++) { this.dedo = { x, y, o: 1 - i / 8, s: 0.86 + 0.2 * (i / 8) }; await this.cuadro(); }
    this.dedo = null;
  }
  async acabar() { this.ff.stdin.end(); await this.fin; await this.p.evaluate(() => window.__reloj.mano(false)); console.log('  ·', this.nombre, `${(this.n / FPS).toFixed(1)} s`); }
}

// (las escenas que tapan lo de abajo llevan la frase; las que se explican solas, no)
// La app de iPhone, de mentira (la compra de Apple y «Continuar con Apple»): solo para que salga la llegada
function capacitor() {
  const vacio = async () => ({});
  const oyente = async () => ({ remove: vacio });
  const prod = (id, nombre, importe, periodo) => ({ id, nombre, descripcion: nombre, precio: `${String(importe).replace('.', ',')} €`, importe, moneda: 'EUR', periodo });
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      FbeApp: {
        accesosRapidos: vacio, iaEstado: async () => ({ modelo: 'no', fotos: false, voz: 'no' }), indexar: vacio, borrarIndice: vacio, pedirValoracion: vacio,
        comidaEstado: async () => ({ codigos: false, etiquetas: false, ia: 'no' }), addListener: oyente,
        comprasEntorno: async () => ({ entorno: 'sandbox' }),
        comprasProductos: async () => ({ productos: [
          prod('fbe.esencial.entrenamiento.mensual', 'Esencial Entrenamiento', 19.99, 'mes'), prod('fbe.esencial.entrenamiento.anual', 'Esencial Entrenamiento', 199, 'año'),
          prod('fbe.esencial.nutricion.mensual', 'Esencial Entreno y nutrición', 29.99, 'mes'), prod('fbe.esencial.nutricion.anual', 'Esencial Entreno y nutrición', 299, 'año'),
        ] }),
        comprasActivas: async () => ({ compras: [] }), comprasRestaurar: async () => ({ compras: [] }), comprasGestionar: vacio, comprasComprar: async () => ({ estado: 'cancelada' }),
        entrarConApple: async () => ({ estado: 'cancelada' }),
      },
      FbeWidgets: { guardar: vacio, recoger: async () => ({ marcas: [] }), borrar: vacio, descansoEstado: async () => ({ activo: false }), seriesHechas: async () => ({ lista: [] }), addListener: oyente },
      App: { addListener: oyente },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), schedule: vacio, cancel: vacio, addListener: oyente },
      PushNotifications: { checkPermissions: async () => ({ receive: 'granted' }), addListener: oyente, getDeliveredNotifications: async () => ({ notifications: [] }), removeDeliveredNotifications: vacio },
      StatusBar: { setStyle: vacio }, SplashScreen: { hide: vacio }, Health: { isAvailable: async () => ({ available: false }) },
    },
  };
}
async function abrirEsencial(llegada) {
  const ctx = await nav.newContext({ viewport: { width: ANCHO, height: ALTO }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', colorScheme: 'light', bypassCSP: true });
  await ctx.addInitScript(RELOJ, INICIO); if (llegada) await ctx.addInitScript(capacitor);
  await ctx.addInitScript((si) => { try { localStorage.setItem('fbe-escena-200', '1'); if (si) localStorage.setItem('fbe-probar-llegada', '1'); } catch { /* */ } }, llegada);
  const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => console.log('  ERROR', e.message.slice(0, 160)));
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, left: 0, right: 0 } });
  await p.goto(`${base}/?demo=esencial`);
  if (llegada) { await p.locator('.lle-portada').waitFor({ timeout: 30000 }); await p.waitForTimeout(1200); } else {
    await p.getByRole('button', { name: /Tomás/ }).first().click(); await p.locator('nav.tabs').waitFor(); await p.waitForTimeout(2500); await cerrar(p);
  }
  await p.addStyleTag({ content: '.banda-demo, [data-banda-demo], .pista { display: none !important; } ::-webkit-scrollbar { display: none; }' });
  return { ctx, p, cdp };
}
async function abrir() {
  const ctx = await nav.newContext({ viewport: { width: ANCHO, height: ALTO }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', colorScheme: 'light', bypassCSP: true });
  await ctx.addInitScript(RELOJ, INICIO);
  await ctx.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => console.log('  ERROR', e.message.slice(0, 160)));
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, left: 0, right: 0 } });
  await p.goto(`${base}/?demo`);
  await p.locator('button.persona', { hasText: 'Ana' }).first().click();
  await p.locator('nav.tabs').waitFor(); await p.waitForTimeout(2000); await cerrar(p);
  // (la banda de la demo y las notas de la primera vez no son de la app de todos los días)
  await p.addStyleTag({ content: '.banda-demo, [data-banda-demo], .chat-nota, .chat-dia-flotante, #chat-sin-leer, .pista { display: none !important; } ::-webkit-scrollbar { display: none; }' });
  return { ctx, p, cdp };
}
async function cerrar(p) {
  for (let i = 0; i < 6; i++) {
    const d = p.locator('[role=dialog]').last(); if (!(await d.isVisible().catch(() => false))) break;
    let hecho = false;
    for (const n of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Ver mi día', 'Más tarde']) { const b = d.getByRole('button', { name: n, exact: true }).first(); if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 4000 }).catch(() => {}); hecho = true; break; } }
    if (!hecho) await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
  }
}
const ir = async (p, h, sel) => {
  const volver = p.locator('.portada-barra button, .sesion-vista button[aria-label="Volver"]').first();
  if (await volver.isVisible().catch(() => false)) { await volver.evaluate((e) => e.click()); await p.waitForTimeout(900); await cerrar(p); }
  await p.evaluate((x) => { location.hash = `#${x}`; scrollTo(0, 0); }, h); if (sel) await p.locator(sel).first().waitFor(); await p.waitForTimeout(2200); await cerrar(p); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
};

const ESCENAS = {
  hoy: ['Tu sesión de hoy, lista', async (e, p) => {
    await e.espera(1.1); await e.baja(430, 1.3); await e.espera(0.5); await e.baja(0, 0.8);
    await e.toca(p.locator('.hero-dia').getByRole('button', { name: /Empezar sesi/ }).first()); await e.espera(0.5);
  }, (p) => ir(p, 'hoy', '.hero-dia')],
  sesion: ['Sabes qué toca y por qué', async (e, p) => {
    await e.espera(1.5); await e.baja(330, 1.1); await e.espera(0.5);
    await e.toca(p.locator('.portada-empezar').getByRole('button', { name: 'Empezar', exact: true })); await e.espera(0.4);
  }, async (p) => { await ir(p, 'hoy', '.hero-dia'); await p.locator('.hero-dia').getByRole('button', { name: /Empezar sesi/ }).first().click(); await p.locator('.portada-sesion').waitFor(); await p.waitForTimeout(1800); }],
  series: [null, async (e, p) => {
    await e.espera(1.3);
    const y = await p.evaluate(() => { const cab = document.querySelector('.sesion-vista > .cabecera').getBoundingClientRect().bottom; return scrollY + document.querySelector('.ejercicio').getBoundingClientRect().top - cab - 12; });
    await e.baja(Math.max(0, y), 0.5); await e.espera(0.2);
    for (let i = 0; i < 2; i++) { await e.toca(p.locator('.serie.activa .btn-hecha, .serie.activa button[aria-label^="Marcar"], .serie.activa .serie-ok').first()); await e.espera(1.2); }
  }, async (p) => {
    if (!(await p.locator('.ejercicio').count())) { await ir(p, 'hoy', '.hero-dia'); await p.locator('.hero-dia').getByRole('button', { name: /sesión/ }).first().click(); await p.locator('.portada-sesion, .ejercicio').first().waitFor(); const b = p.locator('.portada-empezar').getByRole('button', { name: 'Empezar', exact: true }); if (await b.count()) await b.click(); }
    await p.locator('.ejercicio').first().waitFor(); await p.waitForTimeout(900);
    const no = p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }); if (await no.count()) await no.click();
    await p.waitForTimeout(700); await cerrar(p);
  }],
  progreso: ['Tu progreso, sin rellenar nada', async (e) => { await e.espera(1.3); await e.baja(640, 1.6); await e.espera(1.1); }, (p) => ir(p, 'progreso', '.pestanas, [role=tablist]')],
  menu: ['El menú de la semana, con su lista de la compra', async (e) => { await e.espera(1.3); await e.baja(420, 1.4); await e.espera(0.5); }, (p) => ir(p, 'comidas', '.menu-semana')],
  recetas: ['Más de 500 recetas ajustadas a tu plan', async (e) => { await e.espera(1.2); await e.baja(900, 1.9); await e.espera(0.4); }, async (p) => { await ir(p, 'comidas', '.menu-semana'); await p.getByRole('tab', { name: 'Recetario' }).click(); await p.locator('.recetario-equipo .tarjeta-equipo').first().waitFor(); await p.waitForTimeout(3500);
    // (la demo lleva diez recetas y la app de verdad, más de 500: sin las cuentas de la demo)
    await p.evaluate(() => { const w = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT); const l = []; let n; while ((n = w.nextNode())) l.push(n); for (const x of l) { const t = x.nodeValue.trim(); if (/^\d+ recetas?( en \d+ cap.tulos?)?$/.test(t)) x.parentElement.style.visibility = 'hidden'; } for (const b of document.querySelectorAll('main button')) if (/^(Desayunos|Comidas|Cenas|Meriendas|Para entrenar)\s*\d+$/.test(b.textContent.trim())) for (const k of b.querySelectorAll('*')) if (/^\d+$/.test(k.textContent.trim())) k.style.display = 'none'; });
  }],
  mensajes: ['Tu coach, a un mensaje', async (e, p) => {
    await e.espera(2.9);
    const caja = p.locator('.chat textarea').first(); const t = 'Hecho, mañana te cuento';
    await e.toca(caja); for (let i = 1; i <= t.length; i++) { await caja.fill(t.slice(0, i)); await e.cuadro(); }
    await e.espera(0.2); await e.toca(p.locator('.chat .chat-enviar').first()); await e.espera(0.9);
  }, async (p) => { await ir(p, 'mensajes', '.chat'); await p.evaluate(() => { const fila = (el) => { let x = el; while (x?.parentElement && !/(^|\s)(chat-lista|chat-dia)(\s|$)/.test(x.parentElement.className || '')) x = x.parentElement; return x; }; for (const img of document.querySelectorAll('.chat [class*=burbuja] img')) fila(img)?.remove(); scrollTo(0, document.documentElement.scrollHeight); }); await p.waitForTimeout(700); }],
};
const boton = (p, n, exacto = true) => p.getByRole('button', { name: n, exact: exacto }).first();
const LLEGADA = {
  'e-portada': ['Tu plan de fuerza, ajustado cada semana', async (e, p) => { await e.espera(2.6); await e.espera(0.4); await e.toca(p.locator('.lle-portada').getByRole('button', { name: 'Empezar', exact: true })); }, async () => {}],
  'e-preguntas': [null, async (e, p) => {
    const da = async (l) => { await e.toca(l); await e.espera(0.12); };
    await e.espera(0.7); await da(boton(p, /Ganar músculo/, false)); await da(boton(p, 'Siguiente')); await e.espera(0.35);
    await da(boton(p, 'De 1 a 3 años')); await e.baja(330, 0.6); await da(p.getByRole('group', { name: 'Días a la semana' }).getByRole('button', { name: '4', exact: true }));
    await da(p.getByRole('group', { name: 'Minutos por sesión' }).getByRole('button', { name: '60', exact: true })); await e.espera(0.2);
  }, async (p) => { await p.locator('form.lle-preguntas').waitFor(); await p.waitForTimeout(900); }],
  'e-plan': ['Tu rutina, según tu objetivo y tus días', async (e) => { await e.espera(1.5); await e.baja(420, 1.6); await e.espera(0.5); }, async (p) => {
    await boton(p, 'Siguiente').click(); await boton(p, 'Gimnasio completo').click(); await boton(p, 'Siguiente').click();
    const g = p.locator('form.lle-preguntas[data-paso="gustos"] fieldset.lle-pregunta'); await g.first().waitFor(); for (const x of await g.all()) await x.locator('.opciones button').first().click();
    await boton(p, 'Ver mi plan').click(); await p.locator('.lle-plan').getByRole('heading', { name: 'Esta es tu rutina' }).waitFor(); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(900);
  }],
};
const DENTRO = {
  'e-hoy': ['Tu sesión de hoy, lista', async (e) => { await e.espera(1.2); await e.baja(360, 1.3); await e.espera(0.4); }, (p) => ir(p, 'hoy', '.hero-dia')],
  'e-revision': ['Cada semana, lo que cambia y por qué', async (e) => { await e.espera(3.4); }, async (p) => {
    await ir(p, 'hoy', '.hero-dia'); const grupo = p.getByRole('button', { name: /Ver los \d+ avisos/ }).first(); if (await grupo.isVisible().catch(() => false)) { await grupo.click(); await p.waitForTimeout(800); }
    const b = boton(p, 'Leer mi revisión'); await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(2200); await p.locator('.historia-zona.siguiente').click(); await p.waitForTimeout(150);
  }],
  'e-progreso': ['Tu progreso, sin rellenar nada', async (e) => { await e.espera(1.2); await e.baja(560, 1.5); await e.espera(0.6); }, async (p) => { await p.keyboard.press('Escape'); await p.waitForTimeout(700); await cerrar(p); await ir(p, 'progreso', '.pestanas, [role=tablist]'); }],
  'e-sesion': ['Apuntas y la app ajusta tu semana', async (e, p) => {
    await e.espera(1.5); await e.toca(p.locator('.portada-empezar').getByRole('button', { name: 'Empezar', exact: true })); await e.espera(1.6);
    const y = await p.evaluate(() => { const cab = document.querySelector('.sesion-vista > .cabecera').getBoundingClientRect().bottom; return scrollY + document.querySelector('.ejercicio').getBoundingClientRect().top - cab - 12; });
    await e.baja(Math.max(0, y), 0.5); await e.espera(0.15);
    for (let i = 0; i < 2; i++) { await e.toca(p.locator('.serie.activa .btn-hecha, .serie.activa button[aria-label^="Marcar"], .serie.activa .serie-ok').first()); await e.espera(0.9); }
  }, async (p) => { await ir(p, 'hoy', '.hero-dia'); await p.locator('.hero-dia').getByRole('button', { name: /sesión/ }).first().click(); await p.locator('.portada-sesion').waitFor(); await p.waitForTimeout(1500); }],
};
// (la sesión, al final: si no, su aviso de «en curso» sale en las demás)
const ORDEN = ['hoy', 'progreso', 'menu', 'recetas', 'mensajes', 'sesion', 'series'];
const quiere = solo ? solo.split(',') : ORDEN;
async function grabar({ ctx, p, cdp }, escenas, cuales) {
  for (const k of cuales) {
    const [frase, guion, preparar] = escenas[k];
    try {
      await preparar(p); const e = new Escena(p, cdp, `${PRE}-${k}`, LIMPIA ? null : frase); await e.empezar();
      try { await guion(e, p); } finally { await e.acabar(); }
    } catch (x) { console.log('  FALLA', k, String(x.message).split('\n')[0].slice(0, 200)); await p.evaluate(() => window.__reloj.mano(false)).catch(() => {}); await p.screenshot({ path: `${out}/falla-${k}.png` }).catch(() => {}); }
  }
  await ctx.close();
}
if (!process.env.SOLO_MONTAR) {
  if (ESENCIAL) { const si = (o) => Object.keys(o).filter((k) => !solo || solo.split(',').includes(k)); if (si(LLEGADA).length) await grabar(await abrirEsencial(true), LLEGADA, si(LLEGADA)); if (si(DENTRO).length) await grabar(await abrirEsencial(false), DENTRO, si(DENTRO)); } else await grabar(await abrir(), ESCENAS, quiere);
}
await nav.close(); srv.close();

// ------------------------------------------------------------------ el montaje: un fundido corto entre escenas
const dura = (f) => Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout.toString());
function montar(nombres, destino, { audio = true, alto = null, crf = null } = {}) {
  const fs = nombres.map((n) => `${out}/${PRE}-${n}.mp4`).filter(existsSync); if (fs.length < 2) return;
  const F = 0.3; let filtro = '', previo = '[0:v]', t = 0;
  fs.forEach((f, i) => { if (!i) { t = dura(f); return; } const sig = i === fs.length - 1 ? '[v]' : `[v${i}]`; filtro += `${previo}[${i}:v]xfade=transition=fade:duration=${F}:offset=${(t - F).toFixed(3)}${sig};`; previo = sig; t += dura(f) - F; });
  filtro += alto ? `[v]scale=-2:${alto}:flags=lanczos,format=yuv420p[w]` : '[v]format=yuv420p[w]';
  const a = ['-y', '-loglevel', 'error', ...fs.flatMap((f) => ['-i', f])];
  if (audio) a.push('-f', 'lavfi', '-t', t.toFixed(3), '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000');
  a.push('-filter_complex', filtro, '-map', '[w]'); if (audio) a.push('-map', `${fs.length}:a`, '-c:a', 'aac', '-b:a', '256k');
  a.push('-r', String(FPS), '-c:v', 'libx264', '-profile:v', 'high', '-level:v', '4.0', '-preset', 'slow', ...(crf ? ['-crf', String(crf)] : ['-b:v', '11M', '-maxrate', '12M', '-bufsize', '24M']), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-t', t.toFixed(3), destino);
  const r = spawnSync('ffmpeg', a); if (r.status) console.log(r.stderr.toString().slice(-600)); else console.log(destino, `${dura(destino).toFixed(1)} s`);
}
if (ESENCIAL) montar(['e-portada', 'e-preguntas', 'e-plan', 'e-hoy', 'e-sesion', 'e-revision', 'e-progreso'], `${out}/ficha-esencial.mp4`);
else if (LIMPIA) {
  montar(['hoy', 'series', 'progreso', 'recetas'], `${out}/bucle.mp4`, { audio: false, alto: 1040, crf: 26 });
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${out}/bucle.mp4`, '-frames:v', '1', '-q:v', '4', `${out}/bucle.jpg`]);
} else montar(['hoy', 'sesion', 'series', 'progreso', 'menu', 'recetas', 'mensajes'], `${out}/ficha.mp4`);
process.exit(0);
