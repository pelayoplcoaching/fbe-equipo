// (Widgets, 11/12/2026) Los widgets de la app de iPhone desde la web (ui/widgets-app.js, logica/widgets.js), con la app
// simulada (Capacitor y el plugin FbeWidgets de mentira, que apunta lo que recibe). En la demo:
//   · Ana: al abrir Hoy, a los widgets llega la sesión de hoy y la semana (con los siete días y la racha), y nada de peso.
//   · Iván: un protocolo activado sale en «Lo de hoy»; lo marcado desde el widget se apunta al volver a la app y Hoy lo enseña hecho.
//   · Un enlace fbeequipo://comidas abre Comidas.
//   · Pelayo: llega «Por revisar» con su número, como coach.
//   · En el navegador (sin la app), nada de esto se pide.
//   Dentro de e2e.test.mjs:  const { probarWidgets } = await import('./e2e-widgets.mjs'); await probarWidgets({ navegador, check });
import { irASeccion } from './secciones.mjs';

function capacitor(marcas) {
  const vacio = async () => ({});
  window.__widgets = [];
  window.__marcas = marcas || [];
  window.__oyentes = {};
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      FbeWidgets: {
        guardar: async ({ json }) => { window.__widgets.push(JSON.parse(json)); return {}; },
        recoger: async () => { const m = window.__marcas; window.__marcas = []; return { marcas: m }; },
        borrar: vacio, descansoEmpezar: async () => ({ ok: true }), descansoTerminar: vacio, descansoEstado: async () => ({ activo: false }),
        addListener: async (n, f) => { window.__oyentes[`w:${n}`] = f; return { remove: vacio }; },
      },
      App: { addListener: async (n, f) => { window.__oyentes[`app:${n}`] = f; return { remove: vacio }; } },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), schedule: vacio, cancel: vacio, addListener: vacio },
      PushNotifications: { checkPermissions: async () => ({ receive: 'granted' }), addListener: vacio, getDeliveredNotifications: async () => ({ notifications: [] }), removeDeliveredNotifications: vacio },
      StatusBar: { setStyle: vacio }, SplashScreen: { hide: vacio }, Health: { isAvailable: async () => ({ available: false }) },
    },
  };
}

export async function probarWidgets({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  async function abrir({ app = true, marcas = [] } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    if (app) await p.addInitScript(capacitor, marcas);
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
  };
  const ultimo = (p) => p.evaluate(() => window.__widgets.at(-1) || null);
  const hasta = async (p, fn, ms = 12000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn()) return true; await p.waitForTimeout(250); } return false; };

  // 1. Ana: lo de Hoy llega a los widgets
  let { ctx, p } = await abrir();
  try {
    await entrar(p, 'Ana');
    const llego = await hasta(p, async () => { const d = await ultimo(p); return !!(d?.hoy && d?.semana); });
    const d = await ultimo(p);
    check(llego && d.rol === 'atleta' && /^\d{4}-\d{2}-\d{2}$/.test(d.fecha) && d.hoy.titulo && ['entreno', 'hecha', 'descanso', 'semana'].includes(d.hoy.estado),
      `al abrir Hoy, a los widgets llega la sesión de hoy (${d?.hoy?.estado}: «${d?.hoy?.titulo}»${d?.hoy?.detalle ? ` · ${d.hoy.detalle}` : ''})`);
    check(d?.semana?.dias?.length === 7 && d.semana.dias.every((x) => ['hecho', 'hoy', 'prog', 'no'].includes(x.e)) && d.semana.total > 0, `y la semana, con sus siete días (${d?.semana?.dias?.map((x) => x.e).join(' ')}, ${d?.semana?.hechas} de ${d?.semana?.total})`);
    check(!/"peso|"kg"|\bkg\b/.test(JSON.stringify(d)), 'sin el peso');
    check(!d.coach, 'y nada del coach');
    const veces = await p.evaluate(() => window.__widgets.length);
    await p.waitForTimeout(2500);
    check((await p.evaluate(() => window.__widgets.length)) === veces, 'sin mandar lo mismo una y otra vez');
    // un enlace de un widget
    await p.evaluate(() => window.__oyentes['app:appUrlOpen']?.({ url: 'fbeequipo://comidas' }));
    check(await hasta(p, async () => p.evaluate(() => location.hash === '#comidas'), 5000), 'tocar un widget abre su pantalla (fbeequipo://comidas → Comidas)');
  } finally { await ctx.close(); }

  // 2. Iván: activa un protocolo, sale en «Lo de hoy», y lo marcado en el widget se apunta al volver a la app
  ({ ctx, p } = await abrir());
  try {
    await p.getByRole('button', { name: /Iván/ }).first().click();
    const cod = p.getByLabel('Código', { exact: true });
    await Promise.race([cod.waitFor({ timeout: 8000 }).catch(() => {}), p.locator('nav.tabs').waitFor()]);
    if (await cod.isVisible().catch(() => false)) { await cod.fill('123456'); await p.getByRole('button', { name: 'Entrar' }).click(); }
    await p.locator('nav.tabs').waitFor();
    await p.waitForTimeout(800);
    await cerrarDialogos(p);
    await irASeccion(p, 'Protocolos');
    await p.locator('.prot-guia').getByRole('button', { name: 'Saltar' }).click({ timeout: 3000 }).catch(() => {});
    await p.locator('.prot-tarjeta[data-seccion="luz"]').click();
    await p.locator('.luz-entrada').waitFor();
    await p.locator('.prot-tarjeta[data-protocolo="luz-manana"]').click();
    await p.getByRole('heading', { name: 'Luz natural por la mañana', level: 1 }).waitFor();
    await p.locator('.prot-ficha').getByRole('button', { name: 'Activar', exact: true }).click();
    const hoja = p.getByRole('dialog', { name: 'Activar: Luz natural por la mañana' });
    await hoja.getByRole('button', { name: 'Activar', exact: true }).click();
    await hoja.waitFor({ state: 'detached' });
    await irASeccion(p, 'Hoy');
    await p.locator('.tarjeta-protocolos').waitFor({ timeout: 10000 });
    const conLuz = await hasta(p, async () => { const d = await ultimo(p); return !!(d?.falta || []).find((x) => x.id === 'p:luz-manana' && !x.hecho); });
    const d = await ultimo(p);
    check(conLuz, `«Lo de hoy» lleva sus protocolos de hoy (${(d?.falta || []).map((x) => `${x.txt}${x.hecho ? ' ✓' : ''}`).join(', ')})`);
    const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
    await p.evaluate((f) => { window.__marcas = [{ tipo: 'cosa', id: 'p:luz-manana', hecho: true, fecha: f, t: new Date().toISOString() }]; document.dispatchEvent(new Event('visibilitychange')); }, hoy);
    const marcado = await hasta(p, async () => { const x = await ultimo(p); return !!(x?.falta || []).find((c) => c.id === 'p:luz-manana' && c.hecho); }, 15000);
    check(marcado, 'lo marcado en el widget se apunta al volver a la app y el widget lo recibe marcado');
    check(await hasta(p, async () => /hecho por hoy/i.test(await p.locator('.tarjeta-protocolos').textContent().catch(() => '')), 8000), 'y Hoy lo enseña hecho');
    check((await p.evaluate(() => window.__marcas.length)) === 0, 'la cola de los widgets queda vacía');
  } finally { await ctx.close(); }

  // 3. Pelayo: «Por revisar»
  ({ ctx, p } = await abrir());
  try {
    await entrar(p, 'Pelayo');
    const llego = await hasta(p, async () => { const d = await ultimo(p); return d?.rol === 'coach' && Number.isFinite(d?.coach?.revisar?.total); }, 15000);
    const d = await ultimo(p);
    check(llego && !d.hoy && !d.falta, `al coach le llega «Por revisar» (${d?.coach?.revisar?.total}: ${d?.coach?.revisar?.sesiones} sesiones, ${d?.coach?.revisar?.checkin} check-in, ${d?.coach?.revisar?.videos} vídeos) y nada de atleta`);
    const conEscribir = await hasta(p, async () => Array.isArray((await ultimo(p))?.coach?.escribir), 20000);
    const e = (await ultimo(p))?.coach?.escribir || [];
    check(conEscribir && e.every((x) => x.id && x.ini && x.nombre && x.motivo), `y «A quién escribir» sin abrir esa pantalla (${e.map((x) => `${x.nombre}: ${x.motivo}`).join(' · ') || 'nadie hoy'})`);
  } finally { await ctx.close(); }

  // 4. En el navegador, sin la app: nada
  ({ ctx, p } = await abrir({ app: false }));
  try {
    await entrar(p, 'Ana');
    await p.waitForTimeout(2500);
    check(await p.evaluate(() => typeof window.__widgets === 'undefined'), 'en el navegador no se pide nada de los widgets');
  } finally { await ctx.close(); }

  check(!errores.length, `sin errores de página${errores.length ? ` (${errores.slice(0, 3).join(' | ')})` : ''}`);
}

