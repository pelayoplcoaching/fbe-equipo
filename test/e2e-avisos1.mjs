// (avisos 1, 10/12/2026) Notificaciones y sonidos, primera tanda (ui/NotificacionesHoja.jsx, logica/avisos-grupos.js,
// ui/SonidoVista.jsx, notificaciones.css y sonido.css). En la demo:
//   · Ana, la hoja de Notificaciones: los tipos en grupos con su ejemplo, «Ver» enseña cómo llega en la pantalla bloqueada,
//     la esfera del «no molestar» se arrastra (y cambia la hora de debajo), «Las últimas» con su icono y «Tus avisos» con
//     los de los últimos 30 días, por días, que llevan a su sitio.
//   · Ana, Sonido y vibración: los perfiles como tarjetas, la onda del sonido elegido con su avance y el anillo de «Probar»,
//     el volumen que se guarda al soltarlo con su marca de serie y el medidor de «¿Se oye bien?».
//   · En la app de iPhone (Capacitor simulado): al abrir Mensajes se quitan de la pantalla bloqueada los avisos que llevan a
//     Mensajes, y solo esos.
//   · Pelayo, la revisión semanal: la semana de Salud de Ana en su fila, con sus iconos.
// A 390 px en claro y a 360 px en oscuro, sin errores de consola, sin desbordes y sin fallos de accesibilidad.
//   Suelta:  npm run build && node test/e2e-avisos1.mjs   (CHROME_PATH si Chrome no está en /opt/google/chrome/chrome)
//   Dentro de e2e.test.mjs:  const { probarAvisos1 } = await import('./e2e-avisos1.mjs'); await probarAvisos1({ navegador, check });
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion, irAAjustes } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

// La app de iPhone, simulada: con dos avisos en la pantalla bloqueada, uno de Mensajes y otro de Hoy
function capacitor() {
  const vacio = async () => ({});
  window.__quitados = [];
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      Health: { isAvailable: async () => ({ available: false }) },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), schedule: vacio, cancel: vacio, addListener: vacio, removeDeliveredNotifications: vacio, getDeliveredNotifications: async () => ({ notifications: [] }) },
      PushNotifications: {
        checkPermissions: async () => ({ receive: 'granted' }), addListener: vacio,
        getDeliveredNotifications: async () => ({ notifications: [{ id: 'a1', title: 'Pelayo te ha escrito', data: { url: '#mensajes', tipo: 'respuesta' } }, { id: 'a2', title: 'Te quedan 2 hábitos de hoy', data: { url: '#hoy', tipo: 'habitos' } }] }),
        removeDeliveredNotifications: async ({ notifications }) => { window.__quitados.push(...notifications.map((n) => n.id)); return {}; },
      },
      App: { addListener: vacio }, StatusBar: { setStyle: vacio, setBackgroundColor: vacio }, SplashScreen: { hide: vacio },
    },
  };
}

export async function probarAvisos1({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  async function abrir({ ancho = 390, alto = 844, oscuro = false, app = false } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, hasTouch: false, colorScheme: oscuro ? 'dark' : 'light' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    if (app) await p.addInitScript(capacitor);
    await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); } catch { /* */ } });
    await p.goto(`${base}/?demo`);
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
    await p.locator('nav.tabs, .app.coach').first().waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 1500 }).catch(() => {});
    await p.waitForTimeout(600);
    await cerrarDialogos(p);
    await p.waitForTimeout(1200);
  };
  async function revisar(p, paso, sel) {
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
    const fuera = await p.evaluate(([s, w]) => [...document.querySelectorAll(`${s}, ${s} *`)]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1); }).map((el) => el.className?.baseVal ?? el.className).slice(0, 3), [sel, vista]);
    if (fuera.length) errores.push(`${paso}: se sale de la pantalla: ${fuera.join(', ')}`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async (s) => (await window.axe.run(document.querySelector(s) || document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`), sel);
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
    if (capturas) await p.screenshot({ path: `${capturas}/avisos1-${paso}.png` });
  }
  const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const abrirNotificaciones = async (p) => {
    await irAAjustes(p); await p.waitForTimeout(600); await cerrarDialogos(p);
    await p.locator('.fila-notificaciones').getByRole('button', { name: /^Notificaciones/ }).click();
    const h = p.getByRole('dialog', { name: 'Notificaciones' });
    await h.locator('.ntf-grupo').first().waitFor({ timeout: 15000 });
    return h;
  };

  // 1. Ana: la hoja de Notificaciones, a 390 px en claro y a 360 px en oscuro
  for (const [ancho, oscuro] of [[390, false], [360, true]]) {
    const { ctx, p } = await abrir({ ancho, alto: ancho === 360 ? 780 : 844, oscuro });
    try {
      await entrar(p, 'Ana');
      const h = await abrirNotificaciones(p);
      const grupos = (await h.locator('.ntf-grupo-t').allTextContents()).map(limpio);
      check(grupos.slice(0, 3).join(' · ') === 'De tu coach · Entreno · Recordatorios' && await h.locator('.ntf-grupo-ico').count() === grupos.length,
        `${ancho} px: los tipos, en grupos con su icono (${grupos.join(' · ')})`);
      const fila = h.locator('li.ntf-tipo', { has: p.locator('#nt-sesion_hoy') });
      check(/^Por ejemplo: «Hoy toca Pierna A»$/.test(limpio(await fila.locator('.ntf-ejemplo').textContent())) && await h.locator('.ntf-ejemplo').count() >= 6, 'debajo de cada tipo, un ejemplo con el texto que llega');
      await fila.locator('.ntf-ver').click();
      const m = fila.locator('.ntf-maqueta');
      await m.waitFor({ timeout: 4000 });
      check(limpio(await m.locator('.ntf-maqueta-titulo').textContent()) === 'Hoy toca Pierna A' && /FBE Equipo/.test(limpio(await m.locator('.ntf-maqueta-cab').textContent()))
        && await fila.locator('.ntf-ver').getAttribute('aria-expanded') === 'true', '«Ver»: cómo llega en la pantalla bloqueada (la app, la hora, el título y el texto)');
      if (!oscuro) {
        // «No molestar»: la esfera se arrastra
        const sw = h.getByRole('switch', { name: /De noche/ });
        if (!(await sw.isChecked())) { await sw.check(); await p.waitForTimeout(300); }
        const esfera = h.locator('.ntf-esfera-svg');
        await esfera.scrollIntoViewIfNeeded();
        const antes = await h.locator('#nt-desde').inputValue();
        const asa = h.locator('.ntf-esfera-asa').first();
        const a = await asa.boundingBox(), c = await esfera.boundingBox();
        await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
        await p.mouse.down();
        // hacia las 18:00 (a la izquierda del centro), poco a poco
        const cx = c.x + c.width / 2, cy = c.y + c.height / 2, r = c.width * 0.4;
        for (let i = 1; i <= 8; i++) { const ang = Math.PI + (Math.atan2(a.y + a.height / 2 - cy, a.x + a.width / 2 - cx) - Math.PI) * (1 - i / 8); await p.mouse.move(cx + r * Math.cos(ang), cy + r * Math.sin(ang)); }
        await p.mouse.up();
        await p.waitForTimeout(400);
        const despues = await h.locator('#nt-desde').inputValue();
        check(antes !== despues && /^1[789]:\d{2}$/.test(despues) && limpio(await h.locator('.ntf-esfera figcaption').textContent()).startsWith('Arrastra'),
          `la esfera del «no molestar»: al arrastrar su extremo, «Desde las» pasa de ${antes} a ${despues} (y las horas siguen debajo)`);
        await h.locator('#nt-desde').fill(antes); await h.locator('#nt-desde').blur(); await p.waitForTimeout(300);
        check(await h.locator('.lista-notificaciones li').count() === 3 && await h.locator('.lista-notificaciones .ntf-aviso-ico').count() === 3, '«Las últimas», con el icono de su grupo');
        await h.getByRole('button', { name: 'Ver los de los últimos 30 días' }).click();
        const t = p.getByRole('dialog', { name: 'Tus avisos' });
        await t.locator('.ntf-dia').first().waitFor({ timeout: 8000 });
        const dias = await t.locator('.ntf-dia').count(), avisos = await t.locator('.ntf-aviso').count();
        check(dias >= 1 && avisos >= 3 && await t.locator('.ntf-dia h3').first().textContent() !== '', `«Tus avisos»: ${avisos} en ${dias} día(s), por días, con su icono`);
        check(await p.evaluate(() => !!localStorage.getItem('fbe-avisos-visto')), 'apunta cuándo los miró (para marcar los nuevos la próxima vez)');
        await revisar(p, 'tus-avisos', '[role=dialog]:last-of-type');
        await t.locator('.ntf-aviso').first().click();
        await p.waitForTimeout(600);
        check(await p.getByRole('dialog', { name: 'Tus avisos' }).count() === 0 && await p.getByRole('dialog', { name: 'Notificaciones' }).count() === 0, 'tocar uno cierra las hojas y lleva a su sitio');
      } else {
        await revisar(p, 'notificaciones-360-oscuro', '[role=dialog]');
      }
      if (!oscuro) {
        await abrirNotificaciones(p);
        await revisar(p, 'notificaciones-390', '[role=dialog]');
      }
    } catch (e) {
      if (capturas) await p.screenshot({ path: `${capturas}/avisos1-fallo-${ancho}.png` }).catch(() => {});
      check(false, `La hoja de Notificaciones (${ancho} px): ${e.message.split('\n')[0]}`);
    } finally { await ctx.close(); }
  }

  // 2. Ana: Sonido y vibración
  for (const [ancho, oscuro] of [[390, false], [360, true]]) {
    const { ctx, p } = await abrir({ ancho, alto: ancho === 360 ? 780 : 844, oscuro });
    try {
      await entrar(p, 'Ana');
      await irAAjustes(p); await p.waitForTimeout(600); await cerrarDialogos(p);
      await p.getByRole('button', { name: /^Sonido y vibración/ }).click();
      const h = p.getByRole('dialog', { name: 'Sonido y vibración' });
      const perfiles = h.getByRole('group', { name: 'Cuánto suena la app' });
      await perfiles.waitFor();
      check(await perfiles.locator('.aj-perfil-tarjeta').count() === 3 && await perfiles.locator('.aj-perfil-tarjeta[aria-pressed="true"] .aj-perfil-nombre').textContent() === 'Equilibrado'
        && await perfiles.locator('.aj-perfil-dibujo, .aj-perfil-img').count() === 3, `${ancho} px: los perfiles, como tarjetas con su dibujo (de serie, «Equilibrado»)`);
      if (!oscuro) {
        const onda = h.locator('.aj-onda');
        await onda.locator('.aj-onda-base rect').first().waitFor({ timeout: 8000 });
        check(await onda.locator('.aj-onda-base rect').count() === 36, 'el sonido elegido, con su forma de onda');
        await h.getByRole('button', { name: 'Probar', exact: true }).click();
        await h.locator('.aj-probar-aro').waitFor({ timeout: 3000 });
        check(await onda.locator('.aj-onda-avance').count() === 1, '«Probar»: el anillo del botón y la onda avanzan mientras suena');
        await h.locator('#aj-volumen').fill('0.6');
        await p.waitForTimeout(200);
        check(await p.evaluate(() => JSON.parse(localStorage.getItem('fbe-ajustes') || '{}').volumen === 0.6) && await h.locator('.aj-rango').count() === 5, 'el volumen se guarda al soltarlo, y cada deslizador marca el de serie');
        await h.getByRole('button', { name: 'Prueba de sonido' }).click();
        const ps = p.getByRole('dialog', { name: '¿Se oye bien?' });
        await ps.getByRole('button', { name: 'Escuchar' }).click();
        await ps.locator('.ps-barra.ps-on').first().waitFor({ timeout: 4000 });
        check(await ps.locator('.ps-barra').count() === 12 && await ps.locator('.ps-barra.ps-on').count() >= 6, '«¿Se oye bien?»: el medidor sube con cada sonido, hasta el volumen de la app');
        await revisar(p, 'prueba-sonido', '[role=dialog]:last-of-type');
        await p.keyboard.press('Escape');
        await ps.waitFor({ state: 'detached' }).catch(() => {});
      }
      await revisar(p, `sonido-${ancho}${oscuro ? '-oscuro' : ''}`, '[role=dialog]');
    } catch (e) {
      if (capturas) await p.screenshot({ path: `${capturas}/avisos1-sonido-fallo-${ancho}.png` }).catch(() => {});
      check(false, `Sonido y vibración (${ancho} px): ${e.message.split('\n')[0]}`);
    } finally { await ctx.close(); }
  }

  // 3. En la app de iPhone: al abrir Mensajes, se quitan de la pantalla bloqueada los avisos de Mensajes (y solo esos)
  {
    const { ctx, p } = await abrir({ app: true });
    try {
      await entrar(p, 'Ana');
      await p.evaluate(() => { window.__quitados = []; location.hash = '#mensajes'; });
      await p.waitForFunction(() => window.__quitados.length > 0, null, { timeout: 8000 }).catch(() => {});
      const q = await p.evaluate(() => window.__quitados);
      check(q.join() === 'a1', `en el iPhone, al abrir Mensajes se quita su aviso de la pantalla bloqueada, y el de Hoy se queda (${q.join() || 'ninguno'})`);
    } catch (e) {
      check(false, `Avisos que se quitan solos: ${e.message.split('\n')[0]}`);
    } finally { await ctx.close(); }
  }

  // 4. Pelayo: la semana de Salud de Ana en su fila de la revisión semanal
  {
    const { ctx, p } = await abrir({ ancho: 1280, alto: 900 });
    try {
      await entrar(p, 'Pelayo');
      await p.locator('nav.tabs .tab', { hasText: 'Revisión semanal' }).first().click();
      const fila = p.locator('.revision-fila', { hasText: 'Ana López' }).first();
      await fila.waitFor({ timeout: 15000 });
      const s = fila.locator('.sld-rev');
      await s.waitFor({ timeout: 15000 });
      const n = await s.locator('li').count();
      check(n >= 2 && await s.locator('.sld-ico').count() === n && /horas|pasos/.test(limpio(await s.textContent())), `la revisión semanal: en la fila de Ana, su semana de Salud con ${n} iconos`);
      await revisar(p, 'revision', '.revision-fila');
    } catch (e) {
      if (capturas) await p.screenshot({ path: `${capturas}/avisos1-revision-fallo.png` }).catch(() => {});
      check(false, `La revisión semanal: ${e.message.split('\n')[0]}`);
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
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4188);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
  try { await probarAvisos1({ navegador, check, base: 'http://localhost:4188', capturas: process.env.FBE_CAPTURAS || null }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  if (fallos) process.exit(1);
}
