// (salud 1, 10/12/2026) Salud del iPhone, primera tanda (logica/salud-vista.js, ui/salud-graficas.jsx, salud.css). En la demo:
//   · Ana, en Progreso › Cuerpo: «Tu descanso y tu actividad», cuatro filas (sueño, pasos, pulso y HRV) con su cifra y su
//     minigráfica; al tocar una, la gráfica crece desde ella; tocar una barra la lee; «Ver como tabla»; por meses; el mes
//     con un puntito por día y dato.
//   · La portada de la sesión: «Cómo llegas hoy», con tres medidores de media luna y la frase de la HRV y el pulso.
//   · En la app de iPhone (Capacitor simulado): la hoja «Salud del iPhone» con el estado, cada dato en su fila (con «?»),
//     lo que ve su coach, «Pausar el envío» y «Apuntar cada sesión al terminar».
//   · Pelayo, en la ficha de Ana › Seguimiento: «Desde su iPhone» en cuatro tarjetas con su minigráfica.
// A 390 px en claro y a 360 px en oscuro, sin errores de consola, sin desbordes y sin fallos de accesibilidad.
//   Suelta:  npm run build && node test/e2e-salud1.mjs   (CHROME_PATH si Chrome no está en /opt/google/chrome/chrome)
//   Dentro de e2e.test.mjs:  const { probarSalud1 } = await import('./e2e-salud1.mjs'); await probarSalud1({ navegador, check });
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion, irAAjustes } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

// La app de iPhone, simulada: lo justo para que la web se crea dentro de la carcasa
function capacitor() {
  const vacio = async () => ({});
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      Health: { isAvailable: async () => ({ available: true }), requestAuthorization: vacio, queryAggregated: async () => ({ samples: [] }), readSamples: async () => ({ samples: [] }), saveSample: vacio },
      FbeSalud: { pedirPermisos: vacio, guardarEntreno: vacio, estadoEntrenos: vacio },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), schedule: vacio, cancel: vacio, addListener: vacio, removeDeliveredNotifications: vacio, getDeliveredNotifications: async () => ({ notifications: [] }) },
      PushNotifications: { checkPermissions: async () => ({ receive: 'granted' }), addListener: vacio, getDeliveredNotifications: async () => ({ notifications: [] }), removeDeliveredNotifications: vacio },
      App: { addListener: vacio }, StatusBar: { setStyle: vacio, setBackgroundColor: vacio }, SplashScreen: { hide: vacio },
    },
  };
}

export async function probarSalud1({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  async function abrir({ ancho = 390, alto = 844, oscuro = false, app = false } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, hasTouch: true, colorScheme: oscuro ? 'dark' : 'light' });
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
    if (capturas) await p.screenshot({ path: `${capturas}/salud1-${paso}.png` });
  }
  const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim();

  // 1. Ana, Progreso › Cuerpo
  let { ctx, p } = await abrir();
  try {
    await entrar(p, 'Ana');
    await irASeccion(p, 'Progreso'); await p.waitForTimeout(1200); await cerrarDialogos(p);
    await p.getByRole('tab', { name: 'Cuerpo' }).click();
    const s = p.locator('.sld-progreso');
    await s.waitFor({ timeout: 15000 });
    await s.scrollIntoViewIfNeeded();
    const filas = s.locator('.sld-pfila');
    check(await filas.count() === 4 && /Sueño/.test(limpio(await filas.nth(0).textContent())) && await s.locator('.sld-mini').count() >= 4,
      `Progreso › Cuerpo: «Tu descanso y tu actividad», con sueño, pasos, pulso y HRV, cada uno con su minigráfica (${await filas.count()})`);
    await filas.nth(1).click();
    const graf = s.locator('.sld-graf');
    await graf.waitFor({ timeout: 5000 });
    check(await filas.nth(1).getAttribute('aria-expanded') === 'true' && await graf.locator('.sld-graf-b').count() === 12, 'al tocar los pasos, su gráfica de 12 semanas crece desde la fila');
    const b = graf.locator('.sld-graf-b:not([disabled])').first();
    await b.click();
    check(await b.getAttribute('aria-pressed') === 'true' && /semana del/.test(limpio(await graf.locator('.sld-graf-lectura').textContent())), 'tocar una barra la lee (con su semana)');
    await graf.getByRole('button', { name: 'Ver como tabla' }).click();
    check(await graf.locator('table.tabla-salud tbody tr').count() === 12, '«Ver como tabla»: las 12 semanas en una tabla');
    await graf.getByRole('button', { name: 'Ver la gráfica' }).click();
    await s.getByRole('button', { name: 'Por meses' }).click();
    check(await s.locator('.sld-graf .sld-graf-b').count() === 6, 'por meses: seis');
    // (29/12/2026) en los primeros días del mes hay pocos días que puntear
    check(await s.locator('.sld-cal-dia .sld-puntos i').count() >= (new Date().getDate() > 4 ? 8 : 0) && await s.locator('.sld-cal-dia[data-hoy]').count() === 1, 'el mes, con un puntito por día y dato, y hoy marcado');
    await revisar(p, 'progreso', '.sld-progreso');
  } catch (e) {
    check(false, `Salud en Progreso: ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 2. La portada de la sesión: «Cómo llegas hoy»
  ({ ctx, p } = await abrir());
  try {
    await entrar(p, 'Ana');
    await p.getByRole('button', { name: /Empezar|Seguir con la sesión|Continuar/ }).first().click();
    const h = p.locator('.hoy-como-estas-salud');
    await h.waitFor({ timeout: 15000 });
    await h.scrollIntoViewIfNeeded();
    const lunas = await h.locator('.sld-luna').count();
    const frase = limpio(await h.locator('.hoy-como-estas-frase').textContent().catch(() => ''));
    check(lunas >= 2 && /^Tu (HRV|pulso en reposo)/.test(frase) && /media/.test(frase), `en la portada, «Cómo llegas hoy» con ${lunas} medidores y su frase («${frase}»)`);
    check(await h.locator('.sld-luna svg[role=img][aria-label]').count() === lunas, 'cada medidor dice su dato para VoiceOver');
    await revisar(p, 'portada', '.hoy-como-estas-salud');
  } catch (e) {
    check(false, `«Cómo llegas hoy»: ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 3. La hoja «Salud del iPhone», en la app (conectada en este móvil)
  for (const [ancho, oscuro] of [[390, false], [360, true]]) {
    ({ ctx, p } = await abrir({ app: true, ancho, alto: ancho === 360 ? 780 : 844, oscuro }));
    try {
      await entrar(p, 'Ana');
      const id = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('fbe-demo-v2') || '{}'); return (d.atletas || []).find((x) => /^Ana/.test(x.nombre))?.id || null; });
      await p.evaluate((a) => localStorage.setItem('fbe-salud-nativa', JSON.stringify({ atleta: a, enlace: 'x'.repeat(64), ultima: new Date(Date.now() - 2 * 3600e3).toISOString(), fuentes: { pasos: ['iPhone'], sueno_min: ['Apple Watch'] } })), id);
      await irAAjustes(p); await p.waitForTimeout(800); await cerrarDialogos(p);
      const fila = p.locator('[aria-label$="Salud del iPhone: conectar o ver"]').first();
      await fila.scrollIntoViewIfNeeded(); await fila.click();
      const d = p.getByRole('dialog', { name: 'Salud del iPhone' });
      await d.locator('.sld-fila').first().waitFor({ timeout: 15000 });
      const estado = limpio(await d.locator('.sld-estado').textContent());
      check(/^Conectada · último envío hace 2 h$/.test(estado) && await d.locator('.sld-fila').count() === 4 && /Desde Apple Watch/.test(limpio(await d.textContent())),
        `${ancho} px: la hoja dice «${estado}», cada dato en su fila y de dónde llega`);
      if (!oscuro) {
        await d.locator('.sld-info').first().click();
        check(/sin el rato despierto en la cama/.test(limpio(await d.locator('.sld-explica').textContent())), 'la «?» explica qué es cada dato');
        check(/Tu coach ve lo mismo que tú/.test(limpio(await d.locator('.sld-ve').textContent())), 'y dice lo que ve su coach');
        await d.getByRole('button', { name: 'Pausar el envío' }).click();
        check(/En pausa/.test(limpio(await d.locator('.sld-estado').textContent())) && await d.getByRole('button', { name: 'Reanudar el envío' }).count() === 1
          && await p.evaluate(() => JSON.parse(localStorage.getItem('fbe-salud-nativa')).pausa === true), '«Pausar el envío»: en pausa (y se guarda en el móvil)');
        await d.getByRole('button', { name: 'Reanudar el envío' }).click();
        const casilla = d.getByRole('checkbox', { name: /Apuntar cada sesión al terminar/ });
        await casilla.check();
        check(await p.evaluate((a) => localStorage.getItem('fbe-salud-solo') === a, id), '«Apuntar cada sesión al terminar», para esta cuenta en este móvil');
        await casilla.uncheck();
      }
      await revisar(p, `hoja-${ancho}${oscuro ? '-oscuro' : ''}`, '[role=dialog]');
    } catch (e) {
      check(false, `La hoja de Salud (${ancho} px): ${e.message.split('\n')[0]}`);
    } finally { await ctx.close(); }
  }

  // 4. Pelayo: «Desde su iPhone» en la ficha de Ana
  ({ ctx, p } = await abrir({ ancho: 1280, alto: 900 }));
  try {
    await entrar(p, 'Pelayo');
    await irASeccion(p, 'Atletas'); await p.waitForTimeout(800); await cerrarDialogos(p);
    await p.locator('.tarjeta-atleta:visible, tr:visible', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: 'Seguimiento' }).click();
    const s = p.locator('section.salud-movil');
    await s.waitFor({ timeout: 15000 });
    await s.scrollIntoViewIfNeeded();
    check(await s.locator('.sld-tarjeta').count() === 4 && await s.locator('.sld-tarjeta .sld-mini').count() === 4, 'la ficha: «Desde su iPhone», cuatro tarjetas con su minigráfica');
    await revisar(p, 'coach', 'section.salud-movil');
  } catch (e) {
    if (capturas) await p.screenshot({ path: `${capturas}/salud1-coach-fallo.png` }).catch(() => {});
    check(false, `«Desde su iPhone» (coach): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  check(errores.length === 0, `sin errores de consola, desbordes ni fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 5).join(' ## ')}` : ''}`);
}

// Suelta
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4187);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
  try { await probarSalud1({ navegador, check, base: 'http://localhost:4187', capturas: process.env.FBE_CAPTURAS || null }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  if (fallos) process.exit(1);
}
