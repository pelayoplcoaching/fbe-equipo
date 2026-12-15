// (15/12/2026, el «Error 153» que vio Pelayo en la app de iPhone) Los vídeos de YouTube, de punta a punta, con la app de
// iPhone simulada (Capacitor de mentira) y con la CSP de verdad:
//   · el reproductor va por la página puente de nuestra web (web/puente/youtube.html), servida aquí desde dist/;
//   · la página puente pide el reproductor diciendo de dónde viene (la cabecera Referer: lo que YouTube exige) y con su
//     origen; YouTube es aquí uno de mentira, que apunta lo que recibe y contesta como el de verdad;
//   · los mensajes van y vienen a través de ella: la app saluda, el reproductor cuenta que está en marcha y la app le pide la
//     velocidad (también al tocar «0,5×»);
//   · en el navegador, como siempre: YouTube directo, sin la página puente.
//   Dentro de e2e.test.mjs:  const { probarYoutubePuente } = await import('./e2e-youtube-puente.mjs'); await probarYoutubePuente({ navegador, check });
import { fileURLToPath } from 'node:url';
import { irASeccion } from './secciones.mjs';

const PUENTE = 'https://atletas.fuerzabasadaenevidencia.com';
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));

function capacitor() {
  const vacio = async () => ({});
  const oyente = async () => ({ remove: vacio });
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      FbeApp: { accesosRapidos: vacio, iaEstado: async () => ({ modelo: 'no', fotos: false, voz: 'no' }), indexar: vacio, borrarIndice: vacio, pedirValoracion: vacio, comidaEstado: async () => ({ codigos: false, etiquetas: false, ia: 'no' }), addListener: oyente },
      FbeWidgets: { guardar: vacio, recoger: async () => ({ marcas: [] }), borrar: vacio, descansoEstado: async () => ({ activo: false }), seriesHechas: async () => ({ lista: [] }), addListener: oyente },
      App: { addListener: oyente },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), schedule: vacio, cancel: vacio, addListener: oyente },
      PushNotifications: { checkPermissions: async () => ({ receive: 'granted' }), addListener: oyente, getDeliveredNotifications: async () => ({ notifications: [] }), removeDeliveredNotifications: vacio },
      StatusBar: { setStyle: vacio }, SplashScreen: { hide: vacio }, Health: { isAvailable: async () => ({ available: false }) },
    },
  };
}

// El YouTube de mentira: apunta cada mensaje (y de qué origen viene) y, al saludo, contesta como el de verdad (al origen
// que se le pidió con origin=)
const YT_FALSO = `<!doctype html><meta charset="utf-8"><body>reproductor<script>
window.__recibidos = [];
const origen = new URLSearchParams(location.search).get('origin');
addEventListener('message', (e) => {
  let d; try { d = JSON.parse(e.data); } catch { return; }
  window.__recibidos.push({ d, de: e.origin });
  if (d.event === 'listening') {
    parent.postMessage(JSON.stringify({ event: 'onReady', id: 1, channel: 'widget' }), origen);
    parent.postMessage(JSON.stringify({ event: 'infoDelivery', id: 1, channel: 'widget', info: { playerState: 1, currentTime: 7, duration: 60 } }), origen);
  }
});
</script>`;

export async function probarYoutubePuente({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  async function abrir({ app }) {
    // (sin bypassCSP: la CSP de la app tiene que dejar abrir la página puente, y la de la página puente, su reproductor)
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid' });
    const pedidos = [];
    await ctx.route(`${PUENTE}/puente/**`, (r) => {
      const n = new URL(r.request().url()).pathname.replace(/^\/puente\//, '');
      return /^youtube\.(html|js)$/.test(n) ? r.fulfill({ path: `${DIST}puente/${n}` }) : r.fulfill({ status: 404, body: '' });
    });
    await ctx.route(/^https:\/\/www\.youtube-nocookie\.com\//, (r) => {
      pedidos.push({ url: r.request().url(), referer: r.request().headers().referer || null });
      return r.fulfill({ contentType: 'text/html', body: YT_FALSO });
    });
    await ctx.route(/^https:\/\/i\.ytimg\.com\//, (r) => r.fulfill({ status: 404, body: '' }));
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    if (app) await p.addInitScript(capacitor);
    await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); } catch { /* */ } });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Ana/ }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 1500 }).catch(() => {});
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog], [aria-modal="true"]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
    return { ctx, p, pedidos };
  }
  // Aprende: el primer vídeo (su hoja lo abre ya reproduciendo)
  async function abrirVideo(p) {
    await irASeccion(p, 'Aprende');
    await p.locator('.tarjeta-video').first().click({ timeout: 15000 });
    const marco = p.locator('.hoja-dialogo .yt-marco iframe').first();
    await marco.waitFor({ timeout: 10000 });
    return marco.getAttribute('src');
  }
  const yt = (p) => p.frames().find((f) => f.url().startsWith('https://www.youtube-nocookie.com/'));
  const recibidos = async (p) => { const f = yt(p); return f ? f.evaluate(() => window.__recibidos).catch(() => []) : []; };
  const hasta = async (fn, ms = 10000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };

  // ---------- En la app de iPhone: por la página puente
  {
    const { ctx, p, pedidos } = await abrir({ app: true });
    try {
      const src = await abrirVideo(p);
      const id = new URL(src || 'https://x/').searchParams.get('v') || '';
      check(String(src).startsWith(`${PUENTE}/puente/youtube.html?v=`) && /^[A-Za-z0-9_-]{11}$/.test(id) && /[?&]autoplay=1/.test(src),
        `en la app, el vídeo va por la página puente de la web (${src})`);
      const pedido = await hasta(() => pedidos.length > 0) ? pedidos[0] : null;
      const u = pedido ? new URL(pedido.url) : null;
      check(!!u && u.pathname === `/embed/${id}` && u.searchParams.get('origin') === PUENTE && u.searchParams.get('enablejsapi') === '1' && u.searchParams.get('playsinline') === '1',
        `y desde ella, el reproductor de YouTube (youtube-nocookie), con los mensajes y su origen (${pedido?.url})`);
      check(pedido?.referer === `${PUENTE}/`, `diciendo de dónde viene, que es lo que YouTube pide (Referer: ${pedido?.referer})`);
      const saludo = await hasta(async () => (await recibidos(p)).some((m) => m.d.event === 'listening' && m.de === PUENTE));
      check(saludo, 'el saludo de la app le llega al reproductor, a través de la página puente');
      const velocidad = await hasta(async () => (await recibidos(p)).some((m) => m.d.event === 'command' && m.d.func === 'setPlaybackRate' && m.d.args[0] === 1));
      check(velocidad, 'lo que cuenta el reproductor (que está en marcha) le llega a la app, que le pide su velocidad');
      await p.locator('.hoja-dialogo .yt-vel button', { hasText: '0,5×' }).first().click();
      check(await hasta(async () => (await recibidos(p)).some((m) => m.d.event === 'command' && m.d.func === 'setPlaybackRate' && m.d.args[0] === 0.5)), 'y al tocar «0,5×», el reproductor va a media velocidad');
    } finally { await ctx.close(); }
  }

  // ---------- En el navegador: como siempre, YouTube directo
  {
    const { ctx, p, pedidos } = await abrir({ app: false });
    try {
      const src = await abrirVideo(p);
      check(String(src).startsWith('https://www.youtube-nocookie.com/embed/') && /origin=http%3A%2F%2Flocalhost/.test(src), `en el navegador, YouTube directo, sin la página puente (${String(src).slice(0, 70)}…)`);
      check(await hasta(async () => (await recibidos(p)).some((m) => m.d.event === 'command' && m.d.func === 'setPlaybackRate')) && !pedidos.some((x) => x.url.includes('/puente/')), 'y habla con el reproductor directamente');
    } finally { await ctx.close(); }
  }
  check(!errores.length, `sin errores${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}
