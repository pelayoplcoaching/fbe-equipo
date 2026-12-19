// (19/12/2026, tienda 1.0.8) La captura del análisis automático: el vídeo de técnica de la demo, «Tu análisis» y la palanca
// abierta. node captura-analisis.mjs <carpeta de la app> <salida>   (antes: npm run build)
// La demo no lleva el modelo de los puntos del cuerpo: se le dan unos puntos de prueba dibujados encima del monigote de su
// vídeo de ejemplo (una sentadilla de lado: arriba hasta 0,6 s, abajo de 1,45 a 1,85 s y arriba otra vez a los 2,45 s).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const [app, out] = process.argv.slice(2);
const { chromium } = createRequire(`${app}/package.json`)('playwright');
const { servir } = await import(`${app}/test/servidor.mjs`);
mkdirSync(out, { recursive: true });
const srv = await servir(`${app}/dist`, 4193);
const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });

function puntosMonigote() {
  const W = 360, H = 640;
  const IDX = { nariz: [0, 0], boca: [9, 10], oreja: [7, 8], hombro: [11, 12], codo: [13, 14], muneca: [15, 16], cadera: [23, 24], rodilla: [25, 26], tobillo: [27, 28], talon: [29, 30], pie: [31, 32] };
  const arriba = { nariz: [216, 124], boca: [214, 132], oreja: [206, 120], hombro: [203, 165], codo: [214, 178], muneca: [225, 190], cadera: [182, 315], rodilla: [176, 440], tobillo: [170, 556], talon: [155, 560], pie: [205, 560] };
  const abajo = { nariz: [234, 320], boca: [232, 328], oreja: [224, 316], hombro: [205, 350], codo: [222, 366], muneca: [235, 380], cadera: [108, 466], rodilla: [245, 458], tobillo: [172, 560], talon: [155, 560], pie: [205, 560] };
  const fase = (t) => (t < 0.6 ? 0 : t < 1.45 ? (t - 0.6) / 0.85 : t < 1.85 ? 1 : t < 2.45 ? 1 - (t - 1.85) / 0.6 : 0);
  window.__fbePosePrueba = (t) => {
    const u = fase(t);
    const kp = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.02 }));
    for (const [n, [i, d]] of Object.entries(IDX)) {
      const x = arriba[n][0] + (abajo[n][0] - arriba[n][0]) * u, y = arriba[n][1] + (abajo[n][1] - arriba[n][1]) * u;
      kp[i] = { x: x / W, y: y / H, visibility: 0.95 };
      if (d !== i) kp[d] = { x: (x + 3) / W, y: (y - 2) / H, visibility: 0.3 };
    }
    return kp;
  };
}

const ctx = await nav.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', colorScheme: 'light' });
if (process.env.FBE_FECHA) await ctx.clock.install({ time: new Date(process.env.FBE_FECHA) });
const p = await ctx.newPage(); p.setDefaultTimeout(20000);
await p.addInitScript(puntosMonigote);
await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
await p.goto('http://localhost:4193/?demo');
await p.getByRole('button', { name: /Ana/ }).first().click();
await p.locator('nav.tabs').waitFor({ timeout: 25000 });
await p.waitForTimeout(2000);
for (let i = 0; i < 6; i++) { if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
await p.addStyleTag({ content: '.banda-demo, [data-banda-demo] { display: none !important; }' }).catch(() => {});
const id = await p.evaluate(async () => {
  const b = globalThis.__fbeDemo;
  const ana = (await b.select('atletas', {})).find((a) => /^Ana\b/.test(a.nombre || ''));
  const vs = (await b.select('archivos', {})).filter((a) => a.tipo === 'video_tecnica' && a.atleta_id === ana?.id).sort((x, y) => (x.fecha < y.fecha ? 1 : -1));
  return vs[0]?.id;
});
await p.evaluate((h) => { location.hash = h; }, `#videos/${id}`);
const det = p.getByRole('dialog').filter({ has: p.locator('video.medio') }).last();
const aa = det.locator('.aa-tarjeta');
await aa.locator('.aa-resumen').waitFor({ timeout: 60000 });
await aa.getByRole('button', { name: 'Ver la palanca' }).click();
await p.waitForFunction(() => !!document.querySelector('.aa-pl-con-foto'), null, { timeout: 15000 });
await p.waitForTimeout(800);
// El vídeo, parado abajo de la repetición (como la palanca), y la tarjeta del análisis a la vista
await det.locator('video.medio').evaluate((v) => { v.pause(); v.currentTime = 1.7; });
// (la tarjeta entera, con su título, justo debajo de la cabecera de la hoja)
await aa.evaluate((el) => {
  let c = el.parentElement; while (c && !(c.scrollHeight > c.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(c).overflowY))) c = c.parentElement;
  const cab = el.closest('[role=dialog]')?.querySelector('.hoja-cab, header, h2')?.getBoundingClientRect().bottom || 120;
  if (c) c.scrollTop += el.getBoundingClientRect().top - cab - 12; else window.scrollBy(0, el.getBoundingClientRect().top - cab - 12);
});
await p.waitForTimeout(1200);
await p.screenshot({ path: `${out}/7-analisis.png` });
console.log('  · 7-analisis', (await aa.locator('.aa-pl-frase').textContent()));
await nav.close(); srv.close();
