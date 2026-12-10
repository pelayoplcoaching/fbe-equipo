// (4/12/2026, capítulo de esfuerzo, punto 18) «Tu ojo, al corregir un vídeo», en la demo de FBE Equipo (a 390 px). Lo llama
// e2e.test.mjs y se puede lanzar suelto (npm run build && node test/e2e-ojo-coach.mjs).
//   · Pelayo abre el vídeo de la sentadilla de Ana (de su serie 2, con el esfuerzo apuntado): «¿Cuántas le sobraban?» con
//     sus cinco respuestas y lo que apuntó ella; elige «4 o más» y guarda la corrección: queda como una serie de
//     referencia vista por su coach;
//   · Ana abre su vídeo: «Tú apuntaste que te sobraban…; tu coach vio 4 o más.»;
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { subProgreso } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarOjoCoach({ navegador, check, base = 'http://localhost:4174' }) {
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  const hasta = async (fn, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(120); } return !!(await fn().catch(() => false)); };
  const demo = () => p.evaluate(() => JSON.parse(localStorage.getItem('fbe-demo-v2')));
  async function revisar(paso) {
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    // (7/12/2026) hasta 4 s: en GitHub, con la máquina cargada, la hoja seguía abriéndose a los 1,5 s y axe medía el contraste
    // de las horas de Progreso a través del velo a medio poner (falló una vez el 6/12: .rep-reloj > .terciario)
    // (10/12/2026) y en bucle, hasta que la pantalla lleve tres miradas quieta: al abrir el vídeo van dos movimientos
    // seguidos (el viaje de la miniatura y, al acabar, la hoja que sube con su velo). Con una sola mirada se esperaba al
    // primero y axe medía el contraste a media subida de la hoja (falló dos veces seguidas en GitHub el 10/12)
    await p.evaluate(async () => {
      const vivas = () => document.getAnimations().filter((a) => a.timeline === document.timeline && a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity);
      const tope = Date.now() + 8000;
      let quietas = 0;
      while (Date.now() < tope && quietas < 3) {
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 120)));
        const v = vivas();
        if (!v.length) { quietas++; continue; }
        quietas = 0;
        await Promise.race([Promise.all(v.map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 2000))]);
      }
    });
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
  }
  const cerrarDialogos = async () => {
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Seguir', 'Entendido', 'Cerrar', 'Ahora no']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { await b.click(); hecho = true; break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
    }
  };
  const entrarComo = async (nombre) => {
    await cerrarDialogos();
    if (!(await p.getByRole('heading', { name: 'Entra en tu cuenta' }).isVisible().catch(() => false))) {
      if (!(await p.getByRole('button', { name: 'Cambiar de cuenta' }).isVisible().catch(() => false))) {
        const hoy = p.locator('.tab', { hasText: 'Hoy' });
        if (await hoy.count()) await hoy.first().click(); else await p.locator('.tab', { hasText: 'Atletas' }).click();
        await p.waitForTimeout(800);
        await cerrarDialogos();
      }
      await p.getByRole('button', { name: 'Cambiar de cuenta' }).first().click();
    }
    await p.getByRole('button', { name: new RegExp(nombre) }).first().click();
    const cod = p.getByLabel('Código', { exact: true });
    await Promise.race([cod.waitFor({ timeout: 8000 }).catch(() => {}), p.locator('nav.tabs').waitFor()]);
    if (await cod.isVisible().catch(() => false)) { await cod.fill('123456'); await p.getByRole('button', { name: 'Entrar' }).click(); }
    await p.locator('nav.tabs').waitFor();
    await p.waitForTimeout(800);
    await cerrarDialogos();
  };
  const abrirVideo = async (id) => {
    await subProgreso(p, 'fuerza');
    await p.locator(`.diario-item[data-id="${id}"]`).first().click();
    const d = p.getByRole('dialog').filter({ has: p.locator('video.medio') }).last();
    await d.locator('video.medio').first().waitFor();
    return d;
  };
  try {
    await p.goto(`${base}/?demo`);
    await p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor();
    await p.waitForFunction(() => !document.getElementById('portada'));
    await entrarComo('Pelayo');
    // el vídeo de la demo que va con su serie (la 2 de la sentadilla de Ana) y lo que apuntó ella en esa serie
    const d0 = await demo();
    const v = d0.archivos.find((a) => a.tipo === 'video_tecnica' && a.serie_numero && a.sesion_ejercicio_id && !a.revisado_en);
    if (!v) throw new Error('la demo no tiene un vídeo de técnica con su serie');
    const serie = d0.series.find((s) => s.sesion_ejercicio_id === v.sesion_ejercicio_id && Number(s.numero) === Number(v.serie_numero));
    const dicho = serie?.rpe != null ? Math.round((10 - Number(serie.rpe)) * 10) / 10 : null;
    if (dicho == null) throw new Error('la serie del vídeo de la demo no tiene el esfuerzo apuntado');
    const dichoTxt = String(dicho).replace('.', ',');

    await p.locator('.tab', { hasText: 'Atletas' }).first().click();
    await p.locator('.tarjeta-atleta', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: 'Vídeos y fotos' }).click();
    let det = await abrirVideo(v.id);
    const campo = det.locator('[data-ojo-coach]');
    const sale = await campo.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
    const opciones = sale ? await campo.locator('.segmentos button').allTextContents() : [];
    const tCampo = sale ? (await campo.textContent()).replace(/\s+/g, ' ') : '';
    check(sale && tCampo.includes('¿Cuántas le sobraban?') && opciones.join('|') === '0|1|2|3|4 o más' && tCampo.includes(`Ana apuntó que le sobraban ${dichoTxt}.`),
      `al corregir el vídeo de una serie: «¿Cuántas le sobraban?», sus cinco respuestas y lo que apuntó ella (${dichoTxt}) [${opciones.join('|')}]`);
    if (sale) {
      await campo.scrollIntoViewIfNeeded();
      await revisar('la pregunta, al corregir');
      await campo.getByRole('button', { name: '4 o más', exact: true }).click();
      check(await campo.getByRole('button', { name: '4 o más', exact: true }).getAttribute('aria-pressed') === 'true', 'se elige de un toque');
      await det.getByRole('button', { name: 'Guardar la corrección' }).click();
      await p.locator('.toast', { hasText: 'Corrección guardada' }).waitFor({ timeout: 10000 });
      let fila = null;
      const guardada = await hasta(async () => { const d = await demo(); fila = (d.series_referencia || []).find((x) => x.sesion_ejercicio_id === v.sesion_ejercicio_id && Number(x.numero) === Number(v.serie_numero) && x.origen === 'coach'); return !!fila; });
      check(guardada && Number(fila.real) === 4 && Number(fila.dicho) === dicho && fila.atleta_id === v.atleta_id, `al guardar la corrección, queda como una serie de referencia vista por su coach (dijo ${dichoTxt}, vio 4 o más)`);
    }
    await cerrarDialogos();

    // ---------------------------------------------------------------- Ana ve las dos cifras
    await entrarComo('Ana López');
    await p.locator('.tab', { hasText: 'Progreso' }).first().click();
    det = await abrirVideo(v.id);
    const dos = det.locator('[data-dos-cifras]');
    const ve = await dos.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
    const tDos = ve ? (await dos.textContent()).trim() : '';
    const pista = ve ? '' : ` [${((await det.textContent().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 260)} · ${JSON.stringify(await p.evaluate(async (id) => { const d = JSON.parse(localStorage.getItem('fbe-demo-v2')); const a = (d.archivos || []).find((x) => x.id === id); const r = (d.video_revisiones || []).find((x) => x.archivo_id === id); return { serie: a?.serie_numero, se: !!a?.sesion_ejercicio_id, corregido: r?.corregido_el || null, ref: (d.series_referencia || []).length }; }, v.id))}]`;
    check(ve && tDos === `Tú apuntaste que te sobraban ${dichoTxt}; tu coach vio 4 o más.`, `Ana, en la corrección de su vídeo: «${tDos}»${pista}`);
    if (ve) await dos.scrollIntoViewIfNeeded();
    await revisar('las dos cifras, para la atleta');
    await p.emulateMedia({ colorScheme: 'dark' });
    await revisar('las dos cifras, en oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  await ctx.close().catch(() => {});
  check(errores.length === 0, `tu ojo al corregir un vídeo: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4180);
  const navegador = await chromium.launch();
  console.log('Tu ojo, al corregir un vídeo');
  await probarOjoCoach({ navegador, check, base: 'http://localhost:4180' });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
