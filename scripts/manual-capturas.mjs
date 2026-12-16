// (Manual de la app, 14/12/2026) Las capturas de las fichas del manual, sacadas de la demo construida (dist/), en un
// iPhone de 390 × 844 y en oscuro: «node scripts/manual-capturas.mjs» después de «npm run build». Deja cada captura en
// web/imagenes/manual/ (300 y 600 px de ancho, .webp con su huella) y en datos/imagenes-manual.json. Las fichas que no se
// pueden sacar (porque la demo no tiene esa pantalla) se saltan y lo dice; las que ya estaban se sustituyen.
// Uso: node scripts/manual-capturas.mjs [id …]   (sin ids, todas las de las fichas con «cap: true»)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { servir } from '../test/servidor.mjs';
import { MANUAL, capturaFicha } from '../web/src/logica/manual.js';

const raiz = new URL('..', import.meta.url).pathname;
const PUERTO = 4176;
const base = `http://localhost:${PUERTO}`;
const tmp = join(tmpdir(), `manual-capturas-${process.pid}`);
mkdirSync(tmp, { recursive: true });

const cerrar = async (p) => {
  for (let i = 0; i < 8; i++) {
    const d = p.locator('[role=dialog], [aria-modal="true"]').last();
    if (!(await d.isVisible().catch(() => false))) break;
    let hecho = false;
    for (const nombre of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Saltar', 'Vale', 'Luego']) {
      const b = d.getByRole('button', { name: nombre, exact: true }).first();
      if (await b.isVisible().catch(() => false)) { hecho = await b.click({ timeout: 3000 }).then(() => true, () => false); break; }
    }
    if (!hecho) await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
  }
};
const irA = async (p, nombre) => {
  const enBarra = p.locator('nav.tabs .tab', { hasText: nombre }).first();
  if (await enBarra.isVisible().catch(() => false)) { await enBarra.click(); return true; }
  await p.locator('nav.tabs .tab-mas').click();
  const fila = p.locator('.hoja-mas .mas-fila:not(.mas-buscar) button', { hasText: nombre }).first();
  if (!(await fila.isVisible({ timeout: 3000 }).catch(() => false))) { await p.keyboard.press('Escape'); return false; }
  await fila.click();
  await p.locator('.hoja-mas').waitFor({ state: 'detached', timeout: 6000 }).catch(() => {});
  return true;
};
const quieto = (p) => p.waitForTimeout(1400);

// Cómo llegar a cada pantalla: quién entra y qué hace. Devuelve false si la demo no tiene esa pantalla
const RECETAS = {
  'empezar-barra': ['Ana', async (p) => { await p.locator('nav.tabs .tab-mas').click(); await p.locator('.hoja-mas').waitFor(); }],
  'empezar-buscar': ['Ana', async (p) => {
    await p.locator('nav.tabs .tab-mas').click();
    await p.locator('.hoja-mas .mas-buscar button, .hoja-mas button', { hasText: 'Buscar en la app' }).first().click();
    const c = p.getByRole('searchbox').or(p.locator('.hoja-dialogo input[type="search"], .hoja-dialogo input')).first();
    await c.fill('sentadilla');
  }],
  'hoy-dia': ['Ana', async (p) => { const d = p.locator('.tu-dia').first(); if (!(await d.isVisible({ timeout: 8000 }).catch(() => false))) return false; await d.scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -80)); }],
  'hoy-sesion': ['Ana', async () => true],
  'sesion-empezar': ['Ana', async (p) => {
    const b = p.locator('.hero-dia .btn-hero, [data-atajo="empezar"]').first();
    if (!(await b.isVisible({ timeout: 8000 }).catch(() => false))) return false;
    await b.click();
    await p.waitForTimeout(1500);
  }],
  'sesion-apuntar': ['Ana', async (p) => {
    const b = p.getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).first();
    if (!(await b.isVisible({ timeout: 8000 }).catch(() => false))) return false;
    await b.click();
    const portada = p.locator('.portada-vista');
    if (await portada.waitFor({ timeout: 8000 }).then(() => true).catch(() => false)) await portada.getByRole('button', { name: /^\s*Empezar\s*$/ }).last().click();
    if (!(await p.locator('article.ejercicio, .ejercicio').first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false))) return false;
    if (await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).count()) await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).click();
    await cerrar(p);
    await p.locator('article.ejercicio, .ejercicio').first().scrollIntoViewIfNeeded();
  }],
  'semana-ver': ['Ana', async (p) => irA(p, 'Semana')],
  'checkin-responder': ['Ana', async (p) => {
    if (!(await irA(p, 'Check-in'))) return false;
    await p.locator('#ck-titulo').waitFor({ timeout: 8000 }).catch(() => {});
    const sig = p.locator('.ck-nav').getByRole('button', { name: /Siguiente/ }).first();
    if (await sig.isVisible().catch(() => false)) await sig.click();
  }],
  'comida-menu': ['Lucía', async (p) => irA(p, 'Comidas')],
  'progreso-records': ['Ana', async (p) => {
    if (!(await irA(p, 'Progreso'))) return false;
    const t = p.getByRole('tab', { name: 'Fuerza' }).or(p.getByRole('button', { name: 'Fuerza', exact: true })).first();
    if (await t.isVisible({ timeout: 6000 }).catch(() => false)) await t.click();
  }],
  'mensajes-escribir': ['Ana', async (p) => irA(p, 'Mensajes')],
  'equipo-muro': ['Ana', async (p) => irA(p, 'Equipo')],
  'aprende-guias': ['Ana', async (p) => irA(p, 'Aprende')],
  'ajustes-perfil': ['Ana', async (p) => irA(p, 'Perfil')],
};

const pedidas = process.argv.slice(2);
const fichas = MANUAL.flatMap((c) => c.fichas.filter((f) => f.cap).map((f) => ({ c, f, clave: `${c.id}-${f.id}` })))
  .filter((x) => !pedidas.length || pedidas.includes(x.clave));
if (!existsSync(join(raiz, 'dist/index.html'))) { console.error('Falta dist/: «npm run build» primero'); process.exit(2); }

const srv = await servir(join(raiz, 'dist'), PUERTO);
const navegador = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const hechas = [];
try {
  for (const { c, f, clave } of fichas) {
    const receta = RECETAS[clave];
    if (!receta) { console.log(`  (sin receta) ${clave}`); continue; }
    const [quien, hacer] = receta;
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', colorScheme: 'dark' });
    const p = await ctx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); } catch { /* */ } });
    try {
      await p.goto(`${base}/?demo`);
      await p.getByRole('button', { name: new RegExp(quien) }).first().click({ timeout: 20000 });
      await p.locator('nav.tabs').waitFor({ timeout: 30000 });
      await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 1500 }).catch(() => {});
      await cerrar(p);
      await quieto(p);
      const r = await hacer(p);
      await p.addStyleTag({ content: '.banda-demo, .pista[role="note"] { display: none !important; }' });
      if (r === false) { console.log(`  ✗ ${clave}: la demo no tiene esa pantalla`); continue; }
      await quieto(p);
      const archivo = join(tmp, `${capturaFicha(c, f)}.png`);
      await p.screenshot({ path: archivo });
      hechas.push(archivo);
      console.log(`  ✓ ${clave}`);
    } catch (e) {
      console.log(`  ✗ ${clave}: ${String(e.message).split('\n')[0]}`);
    } finally { await ctx.close(); }
  }
} finally {
  await navegador.close();
  srv.close();
}
if (hechas.length) {
  execFileSync('python3', ['-I', join(raiz, 'scripts/manual-capturas.py'), tmp, raiz], { stdio: 'inherit' });
}
rmSync(tmp, { recursive: true, force: true });
writeFileSync(join(tmpdir(), 'manual-capturas-ultima.txt'), hechas.join('\n'));
