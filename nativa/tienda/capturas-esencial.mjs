// (16/12/2026, propuesta de la 1.0.5, punto 3) Capturas de FBE Esencial para su página de producto personalizada del App Store
// (1206 x 2622, la pestaña «iPhone con Dynamic Island (pantalla mediana)»). Con la demo (personas inventadas; nunca datos
// reales) y, para la llegada, la app de iPhone simulada como en test/e2e-esencial-llegada.mjs. Antes: `npm run build`.
//   node nativa/tienda/capturas-esencial.mjs <carpeta de la app> <salida>
// Después, las frases: node nativa/tienda/marcos-iphone.mjs ... (con las de FRASES_ESENCIAL, cuando Pelayo las apruebe).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const [app, out] = process.argv.slice(2);
const { chromium } = createRequire(`${app}/package.json`)('playwright');
const { servir } = await import(`${app}/test/servidor.mjs`);
const { irASeccion } = await import(`${app}/test/secciones.mjs`);
mkdirSync(out, { recursive: true });
const PUERTO = 4193;
const srv = await servir(`${app}/dist`, PUERTO);
const nav = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const base = `http://localhost:${PUERTO}`;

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
const contexto = () => nav.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', colorScheme: 'light', bypassCSP: true });
const sinDemo = (p) => p.addStyleTag({ content: '.banda-demo, [data-banda-demo] { display: none !important; }' }).catch(() => {});
async function cerrar(p) {
  for (let i = 0; i < 6; i++) {
    const d = p.locator('[role=dialog]').last();
    if (!(await d.isVisible().catch(() => false))) break;
    let hecho = false;
    for (const n of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Más tarde']) { const b = d.getByRole('button', { name: n, exact: true }).first(); if (await b.isVisible().catch(() => false)) { await b.click(); hecho = true; break; } }
    if (!hecho) await p.keyboard.press('Escape');
    await p.waitForTimeout(350);
  }
}
const foto = async (p, n) => { await sinDemo(p); await p.waitForTimeout(1200); await p.screenshot({ path: `${out}/${n}.png` }); console.log('  ·', n); };
const paso = async (n, fn) => { try { await fn(); } catch (e) { console.log('  FALLA', n, String(e.message).split('\n')[0].slice(0, 160)); } };

// ---------- 1-3: la llegada (la portada, una pregunta y «Tu plan está listo») ----------
{
  const ctx = await contexto();
  const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  await p.addInitScript(capacitor);
  await p.addInitScript(() => { try { localStorage.setItem('fbe-probar-llegada', '1'); } catch { /* */ } });
  await p.goto(`${base}/?demo=esencial`);
  await paso('portada', async () => { await p.locator('.lle-portada').waitFor({ timeout: 30000 }); await p.waitForTimeout(1500); await foto(p, '1-portada'); });
  await paso('preguntas', async () => {
    await p.locator('.lle-portada').getByRole('button', { name: 'Empezar', exact: true }).click();
    const form = p.locator('form.lle-preguntas'); await form.waitFor();
    await form.getByRole('button', { name: /Ganar músculo/ }).click();
    await foto(p, '2-preguntas');
  });
  await paso('plan', async () => {
    await p.getByRole('button', { name: 'Siguiente' }).click();
    await p.getByRole('button', { name: 'De 1 a 3 años' }).click();
    await p.getByRole('group', { name: 'Días a la semana' }).getByRole('button', { name: '4', exact: true }).click();
    await p.getByRole('group', { name: 'Minutos por sesión' }).getByRole('button', { name: '60', exact: true }).click();
    await p.getByRole('button', { name: 'Siguiente' }).click();
    await p.getByRole('button', { name: 'Gimnasio completo' }).click();
    await p.getByRole('button', { name: 'Siguiente' }).click();
    const gustos = p.locator('form.lle-preguntas[data-paso="gustos"] fieldset.lle-pregunta');
    await gustos.first().waitFor();
    for (const g of await gustos.all()) await g.locator('.opciones button').first().click();
    await p.getByRole('button', { name: 'Ver mi plan' }).click();
    await p.locator('.lle-plan').getByRole('heading', { name: 'Esta es tu rutina' }).waitFor({ timeout: 15000 });
    await p.evaluate(() => window.scrollTo(0, 0));
    await foto(p, '3-plan');
  });
  await ctx.close();
}

// ---------- 4-7: dentro (Tomás, que va por su cuenta): Hoy, su semana, la sesión y su progreso ----------
{
  const ctx = await contexto();
  const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  await p.goto(`${base}/?demo=esencial`);
  await p.getByRole('button', { name: /Tomás/ }).first().click();
  await p.locator('nav.tabs').waitFor({ timeout: 30000 });
  await p.waitForTimeout(2500); await cerrar(p);
  await paso('hoy', async () => { await foto(p, '4-hoy'); });
  await paso('revision', async () => {
    // (va dentro de «Ver los avisos» cuando hay varios)
    const grupo = p.getByRole('button', { name: /Ver los \d+ avisos/ }).first();
    if (await grupo.isVisible().catch(() => false)) { await grupo.click(); await p.waitForTimeout(800); }
    const b = p.getByRole('button', { name: 'Leer mi revisión' }).first();
    await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(2500);
    // (la historia: se pasa tocando a la derecha; la del «¿Por qué?» de un ejercicio es la que mejor lo cuenta)
    for (let i = 2; i <= 4; i++) { await p.mouse.click(360, 437); await p.waitForTimeout(1800); await foto(p, `5-revision-${i}`); }
    await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(800); await cerrar(p);
  });
  await paso('semana', async () => {
    await irASeccion(p, 'Semana'); await p.waitForTimeout(2500); await cerrar(p);
    const x = p.locator('.pista-cerrar').first(); if (await x.isVisible().catch(() => false)) { await x.click(); await p.waitForTimeout(600); }
    await foto(p, '6-semana');
  });
  await ctx.close();
}
// (la sesión y el progreso, cada uno desde Hoy recién abierto)
for (const [n, fn] of [
  ['7-sesion', async (p) => { const b = p.getByRole('button', { name: /Empezar sesión|Seguir con la sesión|Continuar/ }).first(); await b.click(); await p.waitForTimeout(2500); await cerrar(p); }],
  ['8-progreso', async (p) => { await irASeccion(p, 'Progreso'); await p.waitForTimeout(3000); await cerrar(p); const x = p.locator('.pista-cerrar').first(); if (await x.isVisible().catch(() => false)) { await x.click(); await p.waitForTimeout(600); } }],
]) {
  const ctx = await contexto();
  const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  await p.goto(`${base}/?demo=esencial`);
  await p.getByRole('button', { name: /Tomás/ }).first().click();
  await p.locator('nav.tabs').waitFor({ timeout: 30000 });
  await p.waitForTimeout(2500); await cerrar(p);
  await paso(n, async () => { await fn(p); await foto(p, n); });
  await ctx.close();
}
await nav.close(); srv.close();
