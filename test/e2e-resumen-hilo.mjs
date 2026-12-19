// (A2 #11, 19/12/2026) «Resumir el hilo con tu iPhone», con la app de iPhone simulada (Capacitor y el plugin FbeApp de
// mentira; el «modelo» contesta con dos ideas, una de ellas con una cifra que no está en el hilo, que no debe salir):
//   · Rubén abre los comentarios de una publicación con 2 comentarios: no hay botón. Escribe 6 más (8 con texto) y sale.
//   · Al tocarlo, el resumen («El hilo, resumido») con lo que vale, y el modelo ha recibido el hilo (no otra cosa).
//   Dentro de e2e.test.mjs:  const { probarResumenHilo } = await import('./e2e-resumen-hilo.mjs'); await probarResumenHilo({ navegador, check });
//   Suelta:  node test/e2e-resumen-hilo.mjs  (con dist/ hecho)
import { createRequire } from 'node:module';
import { irASeccion } from './secciones.mjs';
import { foto } from './fotos.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const axe = async (p, errores, paso) => {
  if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
  const v = await p.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { region: { enabled: false } },
  })).violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
  if (v.length) errores.push(`${paso}: accesibilidad: ${v.join(' || ')}`);
};

function capacitor() {
  const vacio = async () => ({});
  window.__ia = [];
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      FbeApp: {
        iaEstado: async () => ({ modelo: 'si', fotos: false, voz: 'si' }),
        iaResponder: async ({ instrucciones, texto }) => {
          window.__ia.push({ i: String(instrucciones).slice(0, 60), t: String(texto) });
          if (/conversaci\u00f3n del muro/.test(String(instrucciones))) return { texto: 'idea: Varios del equipo entrenan temprano y coinciden en el gimnasio\nidea: Son 25 personas a esa hora\nrespuesta: Se puede ir a primera hora sin esperas' };
          return { texto: '0' };
        },
        addListener: async () => ({ remove: vacio }),
      },
      FbeWidgets: { guardar: vacio, recoger: async () => ({ marcas: [] }), borrar: vacio, descansoEstado: async () => ({ activo: false }), addListener: async () => ({ remove: vacio }) },
      App: { addListener: async () => ({ remove: vacio }) },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), schedule: vacio, cancel: vacio, addListener: vacio },
      PushNotifications: { checkPermissions: async () => ({ receive: 'granted' }), addListener: vacio, getDeliveredNotifications: async () => ({ notifications: [] }), removeDeliveredNotifications: vacio },
      StatusBar: { setStyle: vacio }, SplashScreen: { hide: vacio }, Health: { isAvailable: async () => ({ available: false }) },
    },
  };
}

export async function probarResumenHilo({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', colorScheme: process.env.OSCURO ? 'dark' : 'light', bypassCSP: true });
  await ctx.clock.install({ time: new Date('2026-12-19T10:00:00+01:00') });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  const cerrar = async () => { for (let i = 0; i < 6; i++) { if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(250); } };
  try {
    await p.addInitScript(capacitor);
    await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Rubén/ }).first().click();
    await p.locator('nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
    await irASeccion(p, 'Equipo');
    await p.locator('.equipo').waitFor({ timeout: 30000 });
    await p.waitForTimeout(1500); await cerrar();
    const post = p.locator('article.post', { hasText: 'entrena a primera hora' }).first();
    await post.waitFor({ timeout: 20000 });
    await post.locator('.post-comentar').click();
    const hc = p.getByRole('dialog', { name: 'Comentarios' });
    await hc.waitFor();
    await hc.locator('.comentario-equipo').first().waitFor({ timeout: 15000 });
    check((await hc.getByRole('button', { name: 'Resumir el hilo con tu iPhone' }).count()) === 0, 'con pocos comentarios, no se ofrece el resumen');
    const frases = ['Yo voy a las 7 también', 'A esa hora se coge sitio en la jaula', 'Los martes a las 6:30', 'Mejor que por la tarde', 'Me apunto el jueves', 'Café después'];
    for (const f of frases) {
      await hc.locator('#eq-comentario').fill(f);
      await hc.getByRole('button', { name: 'Comentar', exact: true }).click();
      await hc.locator('.comentario-equipo', { hasText: f }).first().waitFor({ timeout: 15000 });
      await p.waitForTimeout(300);
    }
    const b = hc.getByRole('button', { name: 'Resumir el hilo con tu iPhone' });
    await b.waitFor({ timeout: 15000 });
    check(true, 'con 8 comentarios, en la app de iPhone con Apple Intelligence: «Resumir el hilo con tu iPhone»');
    await b.click();
    const caja = hc.getByRole('region', { name: 'El hilo, resumido' });
    await caja.locator('.c19-rh-caja').waitFor({ timeout: 15000 });
    const t = (await caja.textContent()).replace(/\s+/g, ' ');
    check(/El hilo, resumido/.test(t) && /entrenan temprano/.test(t) && !/25 personas/.test(t) && /Respuesta: Se puede ir a primera hora/.test(t) && /no sale del móvil/.test(t),
      `el resumen: las ideas que valen (la de una cifra inventada, fuera), la respuesta y que no sale del móvil («${t.slice(0, 90)}…»)`);
    const enviado = await p.evaluate(() => window.__ia.filter((x) => /conversaci\u00f3n del muro/.test(x.i)).map((x) => x.t));
    check(enviado.length === 1 && /^Publicación de /.test(enviado[0]) && /Café después/.test(enviado[0]) && enviado[0].split('\n').length >= 9, 'al modelo del iPhone le llega el hilo: la publicación y sus comentarios');
    await axe(p, errores, 'resumen del hilo');
    await foto(p, 'a2-resumen-hilo', hc);
    await cerrar();
  } catch (e) { check(false, `resumen del hilo: ${e.message.split('\n')[0]}`); } finally { await ctx.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4176);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nEl resumen de un hilo largo, en el iPhone');
  try { await probarResumenHilo({ navegador, check, base: 'http://localhost:4176' }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
