// (23/12/2026) «Tu cuerpo en 3D»: el mapa muscular de Progreso en una figura que se gira. Con la app empaquetada y un Chrome
// propio (con WebGL por software, que el de las demás partes no lo trae encendido): de serie sale el mapa plano; «3D» pinta la
// figura; se gira con el ratón, con el teclado y con «Delante» y «Detrás»; un toque elige el músculo como en el plano; nada se
// mueve solo; y, si el navegador no puede, vuelve el mapa plano y se dice.
// Suelto, con dist/ ya construido: node test/e2e-cuerpo3d.mjs
import { inflateSync } from 'node:zlib';

const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

// Un PNG de 8 bits (RGB o RGBA, sin entrelazar) -> { w, h, n (canales), px }
function png(buf) {
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20), n = buf[25] === 6 ? 4 : 3;
  const idat = []; let o = 8;
  while (o < buf.length) { const l = buf.readUInt32BE(o), t = buf.toString('latin1', o + 4, o + 8); if (t === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + l)); o += 12 + l; }
  const raw = inflateSync(Buffer.concat(idat)), fila = w * n, px = Buffer.alloc(fila * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (fila + 1)], e = y * (fila + 1) + 1, s = y * fila;
    for (let x = 0; x < fila; x++) {
      const a = x >= n ? px[s + x - n] : 0, b = y ? px[s + x - fila] : 0, c = x >= n && y ? px[s + x - fila - n] : 0;
      let p = 0;
      if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1; else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[s + x] = (raw[e + x] + p) & 255;
    }
  }
  return { w, h, n, px };
}
// Qué parte del recorte no es fondo (el color de la esquina)
const pintado = (i) => { let k = 0; for (let j = 0; j < i.w * i.h; j++) { const o = j * i.n; if (Math.abs(i.px[o] - i.px[0]) + Math.abs(i.px[o + 1] - i.px[1]) + Math.abs(i.px[o + 2] - i.px[2]) > 24) k++; } return k / (i.w * i.h); };
// Qué parte cambia de una imagen a otra
const distintas = (a, b) => { if (a.w !== b.w || a.h !== b.h) return 1; let k = 0; for (let j = 0; j < a.w * a.h; j++) { const o = j * a.n; if (Math.abs(a.px[o] - b.px[o]) + Math.abs(a.px[o + 1] - b.px[o + 1]) + Math.abs(a.px[o + 2] - b.px[o + 2]) > 24) k++; } return k / (a.w * a.h); };

async function abrirFuerza(nav, base, antes) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  const errores = []; p.on('pageerror', (e) => errores.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  if (antes) await p.addInitScript(antes);
  await p.goto(`${base}/?demo`);
  await p.locator('button.persona', { hasText: 'Ana' }).first().click();
  await p.locator('nav.tabs').waitFor();
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(350); if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); }
  await p.evaluate(() => document.querySelector('.tab[data-tab="progreso"]').click());
  await p.locator('[role=tab]', { hasText: 'Fuerza' }).first().waitFor();
  await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].find((b) => /^Fuerza/.test(b.textContent.trim()))?.click());
  await p.locator('.mmt-raiz').first().waitFor().catch(async () => {
    // (a principio de semana puede no haber series todavía: las de la pasada)
    await p.evaluate(() => [...document.querySelectorAll('.segmentos button')].find((b) => b.textContent.trim() === 'La pasada')?.click());
    await p.locator('.mmt-raiz').first().waitFor();
  });
  return { ctx, p, errores };
}
const tocarSeg = (p, v) => p.evaluate((x) => { const b = document.querySelector(`.segmentos button[data-v="${x}"]`); b.scrollIntoView({ block: 'center' }); b.click(); }, v);

export async function probarCuerpo3D({ chromium, chrome, check, base = 'http://localhost:4174' }) {
  const nav = await chromium.launch({ executablePath: chrome, args: ARGS });
  let abierto = null;
  try {
    const { ctx, p, errores } = abierto = await abrirFuerza(nav, base);
    check(await p.locator('.mmt-raiz .mapa-muscular svg').count() === 1 && await p.locator('[data-cuerpo3d]').count() === 0, 'de serie, el mapa plano');
    check(await p.locator('.segmentos button[data-v="3d"]').count() === 1 && await p.locator('.segmentos button[data-v="plano"][aria-pressed="true"]').count() === 1, 'debajo, «Plano» y «3D», con «Plano» marcado');
    check(await p.evaluate(() => { try { return !!document.createElement('canvas').getContext('webgl'); } catch { return false; } }), 'este Chrome pinta WebGL');
    await tocarSeg(p, '3d');
    await p.locator('[data-cuerpo3d="lista"]').waitFor({ timeout: 25000 });
    const lienzo = p.locator('[data-cuerpo3d] canvas');
    await lienzo.evaluate((c) => c.scrollIntoView({ block: 'center' })); await p.waitForTimeout(400);
    const foto = async () => png(await lienzo.screenshot());
    const f0 = await foto();
    check(pintado(f0) > 0.08, `«3D» pinta la figura (${Math.round(pintado(f0) * 100)} % del recuadro)`);
    check(/^Series por músculo (esta semana|la semana pasada): /.test(await lienzo.getAttribute('aria-label') || '') && await lienzo.getAttribute('role') === 'img', 'y dice lo mismo que el plano a quien no la ve');
    check(await p.locator('.mmt-raiz .mapa-muscular svg').count() === 0 && await p.locator('[data-cuerpo3d] .leyenda-mapa span').count() === 5, 'en lugar del dibujo plano, con la misma leyenda');
    check((await p.locator('[data-cuerpo3d]').innerText()).includes('BodyParts3D, \u00a9 The Database Center for Life Science licensed under CC Attribution 4.0 International'), 'debajo, la cita que pide la licencia de la figura');
    check(await p.evaluate(() => localStorage.getItem('fbe-mapa-3d')) === 'true', 'la elección se queda en el dispositivo');
    // nada se mueve solo
    await p.waitForTimeout(700);
    check(distintas(f0, await foto()) < 0.002, 'quieta: sin tocarla, no cambia');
    // «Detrás» y «Delante»
    await p.locator('[data-cuerpo3d] button', { hasText: 'Detrás' }).evaluate((b) => b.click()); await p.waitForTimeout(250);
    const f1 = await foto();
    check(distintas(f0, f1) > 0.03, `«Detrás» le da la vuelta (cambia el ${Math.round(distintas(f0, f1) * 100)} %)`);
    await p.locator('[data-cuerpo3d] button', { hasText: 'Delante' }).evaluate((b) => b.click()); await p.waitForTimeout(250);
    check(distintas(f0, await foto()) < 0.004, '«Delante» la deja como estaba');
    // con el teclado
    await lienzo.focus(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250);
    const f2 = await foto();
    check(distintas(f0, f2) > 0.02, 'con la flecha, gira');
    await p.keyboard.press('Home'); await p.waitForTimeout(250);
    // arrastrando a los lados (y la pestaña de Progreso no cambia)
    const r = await lienzo.boundingBox();
    await p.mouse.move(r.x + r.width * 0.3, r.y + r.height * 0.5); await p.mouse.down(); await p.mouse.move(r.x + r.width * 0.45, r.y + r.height * 0.5, { steps: 4 }); await p.mouse.move(r.x + r.width * 0.7, r.y + r.height * 0.52, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(250);
    check(distintas(f0, await foto()) > 0.02 && await p.locator('.mmt-raiz').getAttribute('data-sel') === null, 'arrastrando a un lado, gira (y no elige ningún músculo)');
    check(/^Fuerza/.test((await p.locator('[role=tab][aria-selected="true"]').first().innerText()).trim()), 'y Progreso sigue en Fuerza (no cambia de pestaña)');
    await lienzo.focus(); await p.keyboard.press('Home'); await p.waitForTimeout(250);
    // un toque elige el músculo, como en el plano
    const conSeries = await lienzo.getAttribute('aria-label') || '';
    const SITIOS = [['pectoral', 'Pectoral', 0.42, 0.27], ['cuadriceps', 'Cuádriceps', 0.42, 0.62], ['abdominales', 'Abdominales', 0.5, 0.37], ['deltoides', 'Deltoides', 0.33, 0.215]];
    const sitio = SITIOS.find(([, nombre]) => conSeries.includes(`${nombre} `));
    if (sitio) {
      await p.touchscreen.tap(r.x + r.width * sitio[2], r.y + r.height * sitio[3]); await p.waitForTimeout(350);
      check(await p.locator('.mmt-raiz').getAttribute('data-sel') === sitio[0], `un toque en ${sitio[1].toLowerCase()} lo elige (${await p.locator('.mmt-raiz').getAttribute('data-sel')})`);
      await lienzo.evaluate((c) => c.scrollIntoView({ block: 'center' })); await p.waitForTimeout(250);
      check(distintas(f0, await foto()) > 0.02, 'y lo demás se apaga');
      await p.touchscreen.tap(r.x + r.width * 0.06, r.y + r.height * 0.05); await p.waitForTimeout(350);
      check(await p.locator('.mmt-raiz').getAttribute('data-sel') === null, 'un toque fuera lo suelta');
    } else check(true, '(esta semana de la demo no trae series en el pecho, el muslo, el abdomen ni el hombro: el toque no se prueba)');
    // de vuelta al plano
    await tocarSeg(p, 'plano'); await p.locator('.mmt-raiz .mapa-muscular svg').waitFor();
    check(await p.locator('[data-cuerpo3d]').count() === 0 && await p.evaluate(() => localStorage.getItem('fbe-mapa-3d')) === 'false', '«Plano» devuelve el dibujo de siempre');
    // (23/12/2026, por la mañana) la misma figura, en el informe del bloque: con «3D» elegido en un mapa, los demás salen ya en 3D
    await tocarSeg(p, '3d'); await p.locator('[data-cuerpo3d="lista"]').waitFor({ timeout: 25000 });
    await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].find((b) => /^Resumen/.test(b.textContent.trim()))?.click());
    const bloque = p.locator('section', { has: p.getByRole('heading', { name: 'Tus bloques' }) }).locator('button.fila-semana').first();
    if (await bloque.waitFor({ timeout: 6000 }).then(() => true, () => false)) {
      await bloque.evaluate((b) => { b.scrollIntoView({ block: 'center' }); b.click(); });
      const inf = p.locator('.hoja-dialogo .informe'); await inf.waitFor();
      if (await inf.getByRole('heading', { name: 'Series semanales por músculo' }).count()) {
        await inf.locator('[data-cuerpo3d="lista"]').waitFor({ timeout: 25000 });
        const l2 = inf.locator('[data-cuerpo3d] canvas'); await l2.evaluate((c) => c.scrollIntoView({ block: 'center' })); await p.waitForTimeout(400);
        const g0 = png(await l2.screenshot());
        check(pintado(g0) > 0.08 && await inf.locator('.segmentos button[data-v="3d"][aria-pressed="true"]').count() === 1, `en el informe del bloque sale ya en 3D, con su «Plano | 3D» (${Math.round(pintado(g0) * 100)} % del recuadro)`);
        check(/^Series semanales medias por músculo en el bloque: /.test(await l2.getAttribute('aria-label') || ''), 'y dice sus series a quien no la ve');
        await inf.locator('[data-cuerpo3d] button', { hasText: 'Detrás' }).evaluate((b) => b.click()); await p.waitForTimeout(250);
        check(distintas(g0, png(await l2.screenshot())) > 0.03, 'se gira igual');
        await inf.locator('.segmentos button[data-v="plano"]').evaluate((b) => b.click());
        await inf.locator('.mapa-muscular svg').waitFor();
        check(await inf.locator('[data-cuerpo3d]').count() === 0 && await p.evaluate(() => localStorage.getItem('fbe-mapa-3d')) === 'false', 'y «Plano» devuelve el dibujo, aquí y en los demás mapas');
      } else check(true, '(el bloque de la demo no trae series por músculo: la figura del informe no se prueba)');
      await p.keyboard.press('Escape');
    } else check(true, '(la demo no trae ningún bloque con informe: la figura del informe no se prueba)');
    // y en el resumen al terminar una sesión («Músculos de hoy»)
    await p.evaluate(() => { localStorage.setItem('fbe-mapa-3d', 'true'); document.querySelector('.tab[data-tab="hoy"]').click(); });
    await p.locator('[data-atajo="empezar"]').first().evaluate((b) => { b.scrollIntoView({ block: 'center' }); b.click(); });
    for (let k = 0; k < 4 && !(await p.locator('.sesion-vista').count()); k++) {
      await p.waitForTimeout(1200);
      const b = p.getByRole('button', { name: /^Empezar$|Vamos|Saltar/ }).first();
      if (await b.count()) await b.click().catch(() => {});
    }
    await p.locator('.sesion-vista').waitFor({ timeout: 15000 });
    await p.waitForTimeout(1500);
    for (let i = 0; i < 6; i++) {
      const b = p.locator('[aria-modal="true"] button:has-text("Vale"), [aria-modal="true"] button:has-text("Seguir"), [aria-modal="true"] button:has-text("Ahora no"), [aria-modal="true"] button:has-text("Entendido"), .bienvenida button:has-text("Saltar")').first();
      if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await p.waitForTimeout(350); } else break;
    }
    for (let k = 0; k < 60; k++) { const b = p.locator('button[aria-label^="Marcar la serie"]').first(); if (!(await b.count())) break; await b.scrollIntoViewIfNeeded().catch(() => {}); await b.click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(180); }
    await p.getByRole('button', { name: 'Terminar sesión' }).click();
    await p.locator('.hoja-dialogo .segmentos button', { hasText: '8' }).first().click();
    await p.getByRole('button', { name: 'Guardar y terminar' }).click();
    await p.getByRole('heading', { name: 'Sesión terminada' }).waitFor({ timeout: 20000 });
    const mus = p.locator('.resumen-musculos');
    await mus.locator('[data-cuerpo3d="lista"]').waitFor({ timeout: 25000 });
    const l3 = mus.locator('[data-cuerpo3d] canvas'); await l3.evaluate((c) => c.scrollIntoView({ block: 'center' })); await p.waitForTimeout(500);
    const h0 = png(await l3.screenshot());
    check(pintado(h0) > 0.08 && /^Series por músculo de hoy: /.test(await l3.getAttribute('aria-label') || '') && await mus.locator('.segmentos button[data-v="3d"][aria-pressed="true"]').count() === 1,
      `en el resumen de la sesión, «Músculos de hoy» sale en la figura, con su «Plano | 3D» (${Math.round(pintado(h0) * 100)} % del recuadro)`);
    check(/BodyParts3D, \u00a9 The Database Center for Life Science/.test(await mus.textContent()), 'con la cita de la licencia debajo, como en Progreso');
    await mus.locator('.segmentos button[data-v="plano"]').evaluate((b) => b.click());
    await mus.locator('.mapa-muscular svg').waitFor();
    check(await mus.locator('[data-cuerpo3d]').count() === 0, 'y «Plano» devuelve el dibujo');
    check(errores.length === 0, `sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    await ctx.close(); abierto = null;
    // un navegador que no puede (sin WebGL): vuelve el plano y se dice
    const otro = abierto = await abrirFuerza(nav, base, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    await tocarSeg(otro.p, '3d');
    await otro.p.getByText('No se ha podido cargar la figura en 3D.').waitFor({ timeout: 25000 });
    check(await otro.p.locator('.mmt-raiz .mapa-muscular svg').count() === 1 && await otro.p.locator('[data-cuerpo3d]').count() === 0 && await otro.p.locator('.segmentos button[data-v="3d"]').count() === 0, 'sin WebGL: vuelve el mapa plano, se dice y deja de ofrecerse');
    check(otro.errores.length === 0, `sin errores${otro.errores.length ? `: ${otro.errores.slice(0, 2).join(' | ')}` : ''}`);
  } catch (e) { check(false, `tu cuerpo en 3D: ${e.message.split('\n').slice(0, 3).join(' / ')}`); } finally { await abierto?.ctx.close().catch(() => {}); await nav.close(); }
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4174);
  let mal = 0; const check = (c, m) => { if (!c) mal++; console.log(c ? '  \u2713' : '  \u2717', m); };
  await probarCuerpo3D({ chromium, chrome: process.env.CHROME_PATH || '/opt/google/chrome/chrome', check }); srv.close(); process.exit(mal ? 1 : 0);
}
