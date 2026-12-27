// (28/12/2026) Los widgets de Android, desde la web, con la app de Android simulada (el plugin FbeWidgetsAndroid de mentira, que
// apunta lo que se le pide): lo que deja la app (Hoy, Lo de hoy y Tu semana, y nada más), Ajustes → «Widgets» con sus botones
// (y cómo ponerlos a mano si el móvil no deja), sin nada del iPhone, y lo marcado en el widget, apuntado al volver a la app.
//   Dentro de e2e.test.mjs:  const { probarWidgetsAndroid } = await import('./e2e-widgets-android.mjs'); await probarWidgetsAndroid({ navegador, check });
import { irAAjustes } from './secciones.mjs';

export async function probarWidgetsAndroid({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce' });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('fbe-escena-200', '1'); localStorage.setItem('fbe-avisos-apilados', '0'); } catch { /* */ }
    const vacio = async () => ({});
    const oyente = async () => ({ remove: vacio });
    window.__wid = { json: null, puestos: [], borrado: 0, puede: true, marcas: [], puesto: { hoy: 0, lodehoy: 0, semana: 1 } };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {
      FbeWidgetsAndroid: {
        guardar: async ({ json }) => { window.__wid.json = JSON.parse(json); return { ok: true }; },
        recoger: async () => ({ marcas: window.__wid.marcas.splice(0) }),
        borrar: async () => { window.__wid.borrado++; window.__wid.json = null; },
        estado: async () => ({ puede: window.__wid.puede, puestos: { ...window.__wid.puesto } }),
        poner: async ({ cual }) => { window.__wid.puestos.push(cual); return { ok: window.__wid.puede }; },
      },
      App: { addListener: oyente }, StatusBar: { setStyle: vacio }, SplashScreen: { hide: vacio }, Health: { isAvailable: async () => ({ available: false }) },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), schedule: vacio, cancel: vacio, addListener: oyente },
    } };
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => errores.push(String(e.message)));
  const cerrar = async () => {
    for (let i = 0; i < 8; i++) {
      const d = p.locator('[role=dialog], [aria-modal="true"]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Saltar', 'Vale']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { hecho = await b.click({ timeout: 4000 }).then(() => true, () => false); break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
  };
  await p.goto(`${base}/?demo`);
  await p.getByRole('button', { name: /Ana/ }).first().click();
  await p.locator('nav.tabs, .bienvenida').first().waitFor({ timeout: 30000 });
  await p.locator('.bienvenida').getByRole('button', { name: /Saltar|Empezar/ }).first().click({ timeout: 2500 }).catch(() => {});
  await cerrar();

  // ---------------------------------------------------------------- lo que deja la app
  await p.waitForFunction(() => window.__wid.json?.hoy && window.__wid.json?.falta?.length, null, { timeout: 20000 }).catch(() => {});
  const d = await p.evaluate(() => window.__wid.json);
  const claves = Object.keys(d || {});
  check(!!d?.hoy?.titulo && Array.isArray(d.falta) && d.falta.length > 0 && claves.every((k) => ['v', 't', 'rol', 'fecha', 'hoy', 'falta', 'semana', 'manana'].includes(k)),
    `la app de Android deja lo de sus widgets, y nada más (${claves.join(', ')})`);
  check(!d?.hoy?.ejercicios && (d?.falta || []).every((x) => Object.keys(x).sort().join() === 'hecho,id,txt'), 'cada cosa, con lo justo');

  // ---------------------------------------------------------------- lo marcado en el widget, al volver a la app
  const pend = (d?.falta || []).find((x) => !x.hecho && x.id.startsWith('s:')) || (d?.falta || []).find((x) => !x.hecho);
  if (pend) {
    await p.evaluate(({ id, fecha }) => { window.__wid.marcas.push({ tipo: 'cosa', id, hecho: true, fecha, t: new Date().toISOString() }); document.dispatchEvent(new Event('visibilitychange')); }, { id: pend.id, fecha: d.fecha });
    const hecho = await p.waitForFunction((id) => window.__wid.json?.falta?.find((x) => x.id === id)?.hecho === true, pend.id, { timeout: 15000 }).then(() => true, () => false);
    check(hecho, `«${pend.txt}», marcado en el widget, queda apuntado al volver a la app`);
  } else check(false, 'la demo tiene algo por marcar hoy');

  // ---------------------------------------------------------------- Ajustes → Widgets
  await irAAjustes(p);
  const fila = p.getByRole('button', { name: 'Widgets', exact: true });
  await fila.waitFor();
  check(!(await p.getByRole('button', { name: /iPhone/ }).count()), 'en Android, Ajustes no habla del iPhone');
  await fila.click();
  const hoja = p.getByRole('dialog', { name: 'Widgets' });
  await hoja.waitFor();
  await hoja.getByRole('button', { name: 'Poner el widget «Hoy»' }).waitFor();
  check(await hoja.getByRole('button', { name: /^Poner el widget/ }).count() === 3 && /Tu semana[\s\S]*Ya lo tienes puesto/.test(await hoja.innerText()), 'los tres, con su botón, y dice cuál tienes ya puesto');
  if (capturas) await p.screenshot({ path: `${capturas}/widgets-android.png` });
  await hoja.getByRole('button', { name: 'Poner el widget «Lo de hoy»' }).click();
  await p.waitForFunction(() => window.__wid.puestos.length === 1);
  check(await p.evaluate(() => window.__wid.puestos.join()) === 'lodehoy', 'el botón pide a Android que ponga ese');
  await p.evaluate(() => { window.__wid.puede = false; });
  await hoja.getByRole('button', { name: 'Poner el widget «Hoy»' }).click();
  await hoja.getByText(/mantén el dedo en un hueco de tu pantalla de inicio/).waitFor();
  check(await hoja.getByRole('button', { name: /^Poner el widget/ }).count() === 0, 'si el móvil no deja, sin botones y con los pasos para ponerlo a mano');
  if (capturas) await p.screenshot({ path: `${capturas}/widgets-android-a-mano.png` });
  await hoja.getByRole('button', { name: 'Cerrar' }).first().click();

  check(!errores.length, `sin errores en la página${errores.length ? `: ${errores[0].slice(0, 200)}` : ''}`);
  await ctx.close();
}
