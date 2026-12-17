// (3/12/2026, capítulo de distribución y frecuencia, entrega 1) «Cómo repartir la semana», en la demo. Lo llama
// e2e.test.mjs y se puede lanzar suelto (node test/e2e-reparto.mjs [puerto], con dist/ ya construido).
//   · Ana, en Aprende: la ficha «Cómo repartir la semana» con sus pasos, sus imágenes y sus dos fuentes;
//   · en Semana: bajo el plan, «Cada músculo, n veces por semana…»; «Repartir por mí» reparte sin dejar seguidas dos
//     sesiones que cargan lo mismo; y si se ponen seguidas a mano, la línea que lo dice;
//   · en Progreso: la hoja de un músculo dice en cuántos días;
//   · el coach, en el editor del programa de Ana: «Cómo queda repartido», con una casilla por músculo y sesión;
//   · sin fallos de accesibilidad ni nada que se salga de la pantalla (también en oscuro).
import { createRequire } from 'node:module';
import { irASeccion, subProgreso } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
export async function probarReparto({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  const hasta = async (fn, ms = 6000) => { const fin = Date.now() + ms; for (;;) { if (await fn().catch(() => false)) return true; if (Date.now() > fin) return false; await p.waitForTimeout(150); } };
  async function revisar(paso) {
    if (process.env.FBE_CAPTURAS) await p.screenshot({ path: `${process.env.FBE_CAPTURAS}/${paso.replace(/[^a-z0-9áéíóúñ]+/gi, '-')}.png` }).catch(() => {});
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('.dmu-raiz, .plan-semana, .plan-semana *, .rpt-tabla, [role=dialog] img')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1); }).length, vista);
    if (fuera) errores.push(`${paso}: ${fuera} elementos se salen de la pantalla`);
    await p.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 1500)),
    ]));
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
      for (const nombre of ['Seguir', 'Entendido', 'Vale', 'Cerrar', 'Ahora no']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { hecho = await b.click({ timeout: 4000 }).then(() => true, () => false); break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
    }
  };
  const entrarComo = async (nombre) => {
    if (!(await p.getByRole('heading', { name: 'Entra en tu cuenta' }).isVisible().catch(() => false))) {
      await p.waitForTimeout(500);
      await p.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); });
      await p.goto(`${base}/?demo`);
    }
    await p.getByRole('button', { name: new RegExp(nombre) }).first().click();
    const cod = p.getByLabel('Código', { exact: true });
    await Promise.race([cod.waitFor({ timeout: 8000 }).catch(() => {}), p.locator('nav.tabs').waitFor()]);
    if (await cod.isVisible().catch(() => false)) { await cod.fill('123456'); await p.getByRole('button', { name: 'Entrar' }).click(); }
    await p.locator('nav.tabs').waitFor();
    await p.waitForTimeout(800);
    await cerrarDialogos();
  };

  try {
    await p.goto(`${base}/?demo`);
    await entrarComo('Ana López');
    // ---------------------------------------------------------------- Aprende: la ficha «Cómo repartir la semana»
    await irASeccion(p, 'Aprende');
    await p.waitForTimeout(600);
    await cerrarDialogos();
    const tarjeta = p.getByRole('button', { name: /Cómo repartir la semana/ }).first();
    await tarjeta.scrollIntoViewIfNeeded();
    await tarjeta.click();
    const hoja = p.getByRole('dialog').last();
    await hoja.waitFor({ timeout: 8000 });
    const texto = (await hoja.innerText()).replace(/\s+/g, ' ');
    check(/No hay un reparto mejor que otro/.test(texto) && /El reparto solo es la forma de ordenar ese trabajo/.test(texto) && /repártelas en dos días/.test(texto) && /Evita dos días seguidos de trabajo duro para el mismo músculo/.test(texto)
      && /con dos o tres días de cuerpo entero se progresa muy bien/.test(texto) && /análisis de 25 estudios/.test(texto) && /14 estudios con 392 personas/.test(texto) && /Me he saltado un día: ¿se me descuadra la semana\?/.test(texto),
      'en Aprende, la ficha «Cómo repartir la semana»: la idea, sus cuatro pasos, el porqué y la pregunta');
    const imgs = await hoja.locator('img').evaluateAll((els) => Promise.all(els.map((el) => new Promise((r) => { el.scrollIntoView(); const ok = () => r(el.naturalWidth > 0); if (el.complete) ok(); else { el.addEventListener('load', ok); el.addEventListener('error', () => r(false)); setTimeout(() => r(false), 6000); } }))));
    check(imgs.length >= 6 && imgs.every(Boolean) && await hoja.locator('a[href*="pubmed.ncbi.nlm.nih.gov/30558493"]').count() === 1 && await hoja.locator('a[href*="pubmed.ncbi.nlm.nih.gov/38595233"]').count() === 1,
      `con sus imágenes (${imgs.length}), que cargan, y sus dos fuentes en PubMed`);
    await revisar('ficha-como-repartir');
    await p.keyboard.press('Escape');

    // ---------------------------------------------------------------- Semana: el plan, mirando los músculos
    // dos sesiones pendientes de su semana que cargan lo mismo con un ejercicio grande (si las hay), sin día
    const pareja = await p.evaluate(async () => {
      const d = window.__fbeDemo;
      const ana = (await d.select('atletas', {})).find((a) => /^Ana L/.test(a.nombre));
      const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
      const lunes = new Date(hoy); lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
      const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      const bloques = (await d.select('bloques', {})).filter((b) => b.atleta_id === ana.id && !b.es_plantilla).map((b) => b.id);
      const semana = (await d.select('semanas', {})).filter((w) => bloques.includes(w.bloque_id) && w.fecha_inicio === iso(lunes))[0];
      if (!semana) return { error: 'sin semana en curso' };
      const sesiones = (await d.select('sesiones', {})).filter((s) => s.semana_id === semana.id).sort((a, b) => a.orden - b.orden);
      const pautas = await d.select('sesion_ejercicios', {});
      const ejs = Object.fromEntries((await d.select('ejercicios', {})).map((e) => [e.id, e]));
      const duros = (s) => [...new Set(pautas.filter((x) => x.sesion_id === s.id && Number(x.series) > 0).map((x) => ejs[x.ejercicio_id]).filter((e) => e && [].concat(e.tipo || []).includes('basico')).map((e) => e.grupos_musculares?.[0]).filter(Boolean))];
      const pend = sesiones.filter((s) => !s.completada && (s.tipo || 'fuerza') === 'fuerza');
      for (const s of pend) await d.update('sesiones', { dia_previsto: null }, { eq: { id: s.id } });
      let par = null;
      for (let i = 0; i < pend.length && !par; i++) for (let j = i + 1; j < pend.length && !par; j++) { const g = duros(pend[i]).find((x) => duros(pend[j]).includes(x)); if (g) par = { a: pend[i].id, b: pend[j].id, na: pend[i].nombre, nb: pend[j].nombre, g }; }
      const fin = new Date(lunes); fin.setDate(lunes.getDate() + 6);
      return { semana: semana.id, lunes: iso(lunes), hoy: iso(hoy), fin: iso(fin), pendientes: pend.length, par };
    });
    await p.locator('.tab', { hasText: 'Semana' }).click();
    const plan = p.locator('.plan-semana').first();
    await plan.waitFor({ timeout: 10000 });
    await plan.scrollIntoViewIfNeeded();
    if (pareja.pendientes > 0) {
      const linea = plan.locator('.plan-reparto');
      check(await hasta(async () => /^Trabajas cada músculo (\d+ (vez|veces)|de \d+ a \d+ veces) por semana, y nunca más de \d+ series? del mismo músculo en un día\.$/.test(((await linea.textContent().catch(() => '')) || '').trim()), 8000),
        `en Semana, bajo el plan: «${((await linea.textContent().catch(() => '')) || '').trim()}»`);
      const repartir = p.getByRole('button', { name: /Repartir por mí/ });
      if (await repartir.count()) {
        await repartir.click();
        await hasta(async () => (await p.locator('.plan-sin-dia button').count()) === 0, 6000);
        await p.waitForTimeout(900);
        const dias = await p.evaluate(async (w) => (await window.__fbeDemo.select('sesiones', {})).filter((s) => s.semana_id === w && !s.completada).map((s) => [s.id, s.dia_previsto]), pareja.semana);
        const de = Object.fromEntries(dias);
        const pegadas = pareja.par && de[pareja.par.a] && de[pareja.par.b] ? Math.abs(new Date(de[pareja.par.a]) - new Date(de[pareja.par.b])) === 864e5 : false;
        const huecos = Math.round((new Date(pareja.fin) - new Date(pareja.hoy)) / 864e5) + 1;
        check(dias.filter(([, d]) => d).length >= Math.min(pareja.pendientes, huecos) && (!pegadas || huecos < pareja.pendientes + 1) && (pegadas || await plan.locator('.plan-seguidas').count() === 0),
          `«Repartir por mí» coloca las sesiones${pareja.par ? ` y no deja seguidas las dos que cargan ${pareja.par.g} (${de[pareja.par.a] || '—'}, ${de[pareja.par.b] || '—'})${pegadas ? ' salvo que no quepa otra cosa' : ''}` : ''}`);
      } else check(true, 'no queda ninguna sesión sin día que repartir');
      // seguidas a mano: la línea lo dice
      if (pareja.par && pareja.hoy < pareja.fin) {
        await p.evaluate(async ({ par, hoy }) => {
          const d = window.__fbeDemo; const m = new Date(`${hoy}T12:00:00`); m.setDate(m.getDate() + 1);
          const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
          const otras = (await d.select('sesiones', {})).filter((s) => s.dia_previsto === hoy || s.dia_previsto === iso(m));
          for (const s of otras) if (s.id !== par.a && s.id !== par.b && !s.completada) await d.update('sesiones', { dia_previsto: null }, { eq: { id: s.id } });
          await d.update('sesiones', { dia_previsto: hoy }, { eq: { id: par.a } });
          await d.update('sesiones', { dia_previsto: iso(m) }, { eq: { id: par.b } });
        }, pareja);
        await p.locator('.tab', { hasText: 'Hoy' }).click();
        await p.waitForTimeout(500);
        await p.locator('.tab', { hasText: 'Semana' }).click();
        const seg = p.locator('.plan-semana .plan-seguidas').first();
        const visto = await hasta(async () => (await seg.count()) > 0, 8000);
        const ts = visto ? (await seg.textContent()).trim() : '';
        check(visto && /cargan [a-záéíóúñ]+: si puedes, deja un día entre medias\.$/.test(ts) && ts.includes(pareja.par.na) && ts.includes(pareja.par.nb), `si las pone seguidas a mano, se lo dice sin impedirlo: «${ts}»`);
        await revisar('plan-seguidas');
        await p.emulateMedia({ colorScheme: 'dark' });
        await revisar('plan-seguidas-oscuro');
        await p.emulateMedia({ colorScheme: 'light' });
      } else check(true, 'esta semana no hay dos sesiones pendientes que carguen lo mismo (o es domingo): nada que avisar');
    } else { check(true, 'esta semana no le queda ninguna sesión de fuerza: el plan no tiene nada que repartir'); check(true, '(sin «Repartir por mí»)'); check(true, '(sin sesiones seguidas)'); }

    // ---------------------------------------------------------------- Progreso: la hoja del músculo dice en cuántos días
    await irASeccion(p, 'Progreso');
    await p.waitForTimeout(1200);
    await cerrarDialogos();
    await subProgreso(p, 'fuerza');
    const grupoSem = p.getByRole('group', { name: 'Qué semana de series ver' });
    await grupoSem.waitFor({ timeout: 10000 });
    await grupoSem.scrollIntoViewIfNeeded();
    await grupoSem.getByRole('button', { name: 'La pasada' }).click();
    await hasta(async () => (await p.locator('.barra-fila').count()) > 0 && /para tu nivel/.test(await p.locator('.barras ~ p').first().innerText()), 8000);
    const barra = p.locator('.barra-fila', { hasText: /^(Pectoral|Espalda|Cuádriceps|Glúteo|Deltoides|Isquiotibiales)/ }).first();
    await barra.scrollIntoViewIfNeeded();
    await barra.click();
    const det = p.locator('.barras .dmu-raiz');
    await det.waitFor({ timeout: 6000 });
    const enDias = det.locator('.dmu-dias');
    check(await hasta(async () => /^En \d+ días?\.$/.test(((await enDias.textContent().catch(() => '')) || '').trim()), 6000), `en Progreso, la hoja de un músculo dice en cuántos días: «${((await enDias.textContent().catch(() => '')) || '').trim()}»`);
    await revisar('hoja-musculo-dias');
    await det.getByRole('button', { name: 'Cerrar' }).click();

    // ---------------------------------------------------------------- el coach: «Cómo queda repartido», en el editor
    await p.setViewportSize({ width: 1280, height: 900 });
    await entrarComo('Pelayo');
    await p.getByText('Ana López').first().click();
    const reparto = p.locator('details.rpt-raiz').first();
    if (!(await hasta(async () => (await reparto.count()) > 0, 5000))) {
      for (const pest of ['Programa', 'Plan', 'Entrenamiento']) {
        const b = p.getByRole('tab', { name: pest }).first();
        if (await b.count()) { await b.click(); if (await hasta(async () => (await reparto.count()) > 0, 4000)) break; }
      }
    }
    await reparto.scrollIntoViewIfNeeded();
    const resumen = (await reparto.locator('summary').innerText()).trim();
    await reparto.locator('summary').click();
    const tabla = reparto.locator('table.rpt-tabla');
    await tabla.waitFor({ timeout: 5000 });
    const forma = await tabla.evaluate((t) => ({ cols: t.querySelectorAll('thead th').length, filas: [...t.querySelectorAll('tbody tr')].map((r) => [r.dataset.g, r.querySelectorAll('td').length, Number(r.querySelector('td:last-child').textContent)]) }));
    check(/^Cómo queda repartido: cada músculo, .* por semana\. Como mucho, \d+ series? de un músculo en un día\.$/.test(resumen) && forma.cols >= 4 && forma.filas.length >= 4 && forma.filas.every(([g, n, v]) => g && n === forma.cols - 1 && v >= 1 && v <= forma.cols - 2),
      `el coach, en el editor: «${resumen}», con una fila por músculo (${forma.filas.length}) y una casilla por sesión (${forma.cols - 2})`);
    await revisar('coach-como-queda-repartido');
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  check(errores.length === 0, `«Cómo repartir la semana»: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
  await ctx.close();
}

// Suelto: node test/e2e-reparto.mjs [puerto] (con dist/ ya construido)
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const puerto = Number(process.argv[2]) || 4174;
  const srv = await servir(new URL('../dist', import.meta.url).pathname, puerto);
  const navegador = await chromium.launch();
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  await probarReparto({ navegador, check, base: `http://localhost:${puerto}` });
  await navegador.close(); srv.close();
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  process.exit(fallos ? 1 : 0);
}
