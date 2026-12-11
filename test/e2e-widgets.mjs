// (Widgets, 11/12/2026) Los widgets de la app de iPhone desde la web (ui/widgets-app.js, logica/widgets.js), con la app
// simulada (Capacitor y el plugin FbeWidgets de mentira, que apunta lo que recibe). En la demo:
//   · Ana: al abrir Hoy, a los widgets llega la sesión de hoy y la semana (con los siete días y la racha), y nada de peso.
//   · Lo marcado desde un widget (un suplemento) se apunta al abrir la app y Hoy lo enseña marcado.
//   · Un enlace fbeequipo://comidas abre Comidas.
//   · Pelayo: llega «Por revisar» con su número, como coach.
//   · En el navegador (sin la app), nada de esto se pide.
//   Dentro de e2e.test.mjs:  const { probarWidgets } = await import('./e2e-widgets.mjs'); await probarWidgets({ navegador, check });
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

  // 2. Ana: lo marcado desde el widget se apunta al abrir
  ({ ctx, p } = await abrir());
  let sup = null;
  try {
    await entrar(p, 'Ana');
    await hasta(p, async () => { const d = await ultimo(p); return !!d?.hoy; });
    const d = await ultimo(p);
    sup = (d?.falta || []).find((x) => x.id.startsWith('s:') && !x.hecho) || null;
    check(!!sup, `«Lo de hoy» lleva sus suplementos (${(d?.falta || []).map((x) => `${x.txt}${x.hecho ? ' ✓' : ''}`).join(', ')})`);
  } finally { await ctx.close(); }
  if (sup) {
    const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
    ({ ctx, p } = await abrir({ marcas: [{ tipo: 'cosa', id: sup.id, hecho: true, fecha: hoy, t: new Date().toISOString() }] }));
    try {
      await entrar(p, 'Ana');
      const marcado = await hasta(p, async () => { const d = await ultimo(p); return !!(d?.falta || []).find((x) => x.id === sup.id && x.hecho); }, 15000);
      check(marcado, `lo marcado en el widget («${sup.txt}») se apunta al abrir la app y vuelve al widget marcado`);
      const fila = p.locator('.suplemento-fila', { hasText: sup.txt }).first();
      check(await hasta(p, async () => (await fila.getAttribute('aria-pressed').catch(() => null)) === 'true', 8000), 'y Hoy lo enseña tomado');
    } finally { await ctx.close(); }
  }

  // 3. Pelayo: «Por revisar»
  ({ ctx, p } = await abrir());
  try {
    await entrar(p, 'Pelayo');
    const llego = await hasta(p, async () => { const d = await ultimo(p); return d?.rol === 'coach' && Number.isFinite(d?.coach?.revisar?.total); }, 15000);
    const d = await ultimo(p);
    check(llego && !d.hoy && !d.falta, `al coach le llega «Por revisar» (${d?.coach?.revisar?.total}: ${d?.coach?.revisar?.sesiones} sesiones, ${d?.coach?.revisar?.checkin} check-in, ${d?.coach?.revisar?.videos} vídeos) y nada de atleta`);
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

