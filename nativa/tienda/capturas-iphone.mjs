// Capturas para la ficha del App Store (1320 x 2868, pantalla de 6,9"): node tienda-capturas.mjs <carpeta de la app> <salida>
// Con la demo (atletas inventados). Sin transparencias: PNG de pagina, luego a JPG si hace falta.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const [app, out] = process.argv.slice(2);
const { chromium } = createRequire(`${app}/package.json`)('playwright');
const { servir } = await import(`${app}/test/servidor.mjs`);
const { irASeccion } = await import(`${app}/test/secciones.mjs`);
mkdirSync(out, { recursive: true });
const srv = await servir(`${app}/dist`, 4192);
const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
async function abrir(quien) {
  const ctx = await nav.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', colorScheme: 'light' });
  // (19/12/2026, tienda 1.0.7) FBE_FECHA: la demo en ese dia y esa hora (hora de Madrid, p. ej. 2026-12-17T18:30:00+01:00), con el
  // reloj andando (clock.install; con setFixedTime las animaciones no avanzan y la hoja de medallas sale a medias)
  if (process.env.FBE_FECHA) await ctx.clock.install({ time: new Date(process.env.FBE_FECHA) });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  await p.goto('http://localhost:4192/?demo');
  await p.getByRole('button', { name: new RegExp(quien) }).first().click();
  await p.locator('nav.tabs').waitFor({ timeout: 25000 });
  await p.waitForTimeout(2000);
  await cerrar(p);
  // (la banda de «demo» no es de la app de verdad)
  await p.addStyleTag({ content: '.banda-demo, [data-banda-demo] { display: none !important; }' }).catch(() => {});
  return { ctx, p };
}
async function cerrar(p) {
  for (let i = 0; i < 6; i++) {
    const d = p.locator('[role=dialog]').last();
    if (!(await d.isVisible().catch(() => false))) break;
    let hecho = false;
    for (const n of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Empezar', 'Más tarde']) { const b = d.getByRole('button', { name: n, exact: true }).first(); if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 4000 }).catch(() => {}); hecho = true; break; } }
    if (!hecho) await p.keyboard.press('Escape');
    await p.waitForTimeout(350);
  }
}
const foto = async (p, n) => { await p.waitForTimeout(1200); await p.screenshot({ path: `${out}/${n}.png` }); console.log('  ·', n); };
const paso = async (n, fn) => { try { await fn(); } catch (e) { console.log('  FALLA', n, String(e.message).split('\n')[0].slice(0, 160)); } };
{
  const { ctx, p } = await abrir('Ana');
  await paso('hoy', async () => { await foto(p, '1-hoy'); });
  await paso('progreso', async () => { await irASeccion(p, 'Progreso'); await p.waitForTimeout(2500); await cerrar(p); await foto(p, '5-progreso'); });
  await paso('mensajes', async () => { await irASeccion(p, 'Mensajes'); await p.waitForTimeout(2500); await cerrar(p); await foto(p, '6-mensajes'); await p.evaluate(() => { for (const el of document.querySelectorAll('*')) { if (el.scrollHeight > el.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop = el.scrollHeight; } window.scrollTo(0, document.documentElement.scrollHeight); }); await foto(p, '6b-mensajes-fin');
    // (para la tienda) sin la nota de la demo ni el mensaje con la foto de ejemplo, y al final de la conversacion
    await p.evaluate(() => {
      document.querySelectorAll('.chat-nota').forEach((el) => el.remove());
      document.querySelectorAll('.chat-dia-flotante').forEach((el) => el.remove());
      const fila = (el) => { let x = el; while (x && x.parentElement && !/(^|\s)(chat-lista|chat-mensajes|mensajes)(\s|$)/.test(x.parentElement.className || '') && x.parentElement.children.length < 4) x = x.parentElement; return x; };
      for (const img of document.querySelectorAll('.burbuja-cuerpo img, [class*=burbuja] img')) { const b = img.closest('[class*="burbuja"]'); const li = b?.closest('li') || fila(b); (li || b)?.remove(); }
      for (const el of document.querySelectorAll('*')) { if (el.scrollHeight > el.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop = el.scrollHeight; }
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    await p.addStyleTag({ content: '.chat-dia-flotante { display: none !important; }' }); await foto(p, '6c-mensajes-tienda'); });
  await paso('comidas', async () => { await irASeccion(p, 'Comidas'); await p.locator('.menu-semana').waitFor({ timeout: 20000 }); await p.waitForTimeout(2500); await cerrar(p); await foto(p, '3-menu'); });
  await paso('receta', async () => { await p.getByRole('tab', { name: 'Recetario' }).click(); await p.locator('.recetario-equipo .tarjeta-equipo').first().waitFor({ timeout: 20000 }); await p.waitForTimeout(3000); await foto(p, '4a-recetario'); await p.locator('.recetario-equipo .tarjeta-equipo').nth(1).click(); await p.locator('[role=dialog] .receta-equipo').waitFor({ timeout: 15000 }); await p.waitForTimeout(2500); await foto(p, '4b-receta'); await cerrar(p); });
  await paso('sesion', async () => { await irASeccion(p, 'Hoy'); await p.waitForTimeout(1500); const b = p.getByRole('button', { name: /Empezar|Seguir con la sesión|Continuar/ }).first(); await b.click(); await p.waitForTimeout(3500); await cerrar(p); await foto(p, '2-sesion'); });
  await ctx.close();
}
await nav.close(); srv.close();
