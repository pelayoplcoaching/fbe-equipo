// Capturas para iPad de 13" (2064 x 2752): node ipad.mjs <app> <salida>
import { createRequire } from 'node:module';
const [app, out] = process.argv.slice(2);
const { chromium } = createRequire(`${app}/package.json`)('playwright');
const { servir } = await import(`${app}/test/servidor.mjs`);
const srv = await servir(`${app}/dist`, 4191);
const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
const ctx = await nav.newContext({ viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', colorScheme: 'light' });
const p = await ctx.newPage(); p.setDefaultTimeout(15000);
const cerrar = async () => { for (let i = 0; i < 6; i++) { const d = p.locator('[role=dialog]').last(); if (!(await d.isVisible().catch(() => false))) break; let h = false; for (const n of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Empezar', 'Más tarde']) { const b = d.getByRole('button', { name: n, exact: true }).first(); if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 4000 }).catch(() => {}); h = true; break; } } if (!h) await p.keyboard.press('Escape'); await p.waitForTimeout(350); } };
const foto = async (n) => { await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${n}.png` }); console.log('  ·', n); };
const paso = async (n, fn) => { try { await fn(); } catch (e) { console.log('  FALLA', n, String(e.message).split('\n')[0].slice(0, 160)); } };
await p.goto('http://localhost:4191/?demo');
await p.getByRole('button', { name: /Ana/ }).first().click();
await p.locator('nav.tabs, nav.lateral, [role=navigation]').first().waitFor({ timeout: 25000 });
await p.waitForTimeout(2500); await cerrar();
await p.addStyleTag({ content: '.banda-demo, [data-banda-demo], .chat-nota, .chat-dia-flotante { display: none !important; }' });
console.log('  nav:', await p.evaluate(() => [...document.querySelectorAll('nav')].map((n) => n.className + ' ' + Math.round(n.getBoundingClientRect().width) + 'x' + Math.round(n.getBoundingClientRect().height)).join(' | ')));
const ir = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(3000); await cerrar(); };
await paso('hoy', async () => { await foto('1-hoy'); });
await paso('menu', async () => { await ir('#comidas'); await p.locator('.menu-semana').waitFor({ timeout: 20000 }); await foto('3-menu'); });
await paso('receta', async () => { await p.getByRole('tab', { name: 'Recetario' }).click(); await p.locator('.recetario-equipo .tarjeta-equipo').first().waitFor({ timeout: 20000 }); await p.waitForTimeout(2500); await foto('4-recetario'); });
await paso('progreso', async () => { await ir('#progreso'); await foto('5-progreso'); });
await paso('mensajes', async () => { await ir('#mensajes');
  await p.evaluate(() => {
    for (const img of document.querySelectorAll('[class*=burbuja] img')) { const b = img.closest('[class*="burbuja"]'); (b?.closest('li') || b)?.remove(); }
    for (const el of document.querySelectorAll('*')) { if (el.scrollHeight > el.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop = el.scrollHeight; }
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  await foto('6-mensajes'); });
await paso('sesion', async () => { await ir('#hoy'); const b = p.getByRole('button', { name: /Empezar sesión|Seguir con la sesión|Continuar/ }).first(); await b.click(); await p.waitForTimeout(3500); await cerrar(); await foto('2-sesion'); });
await nav.close(); srv.close();
