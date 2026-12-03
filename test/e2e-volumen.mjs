// (3/12/2026, capítulo de volumen, entrega 1) «Cuánto entrenar», en la demo, a tamaño de móvil. Lo llama e2e.test.mjs y
// se puede lanzar suelto (node test/e2e-volumen.mjs [puerto], con dist/ ya construido).
//   · el coach le pone a Ana nivel intermedio y, en la base de la demo, dos series de la semana pasada de su ejercicio de
//     más series pasan a quedarse lejos (un esfuerzo de 5);
//   · Ana, en Progreso: las barras de la semana pasada con el rango de su nivel; al tocar ese músculo, «Tus series de
//     {músculo} la semana pasada» con las que contaron, las que se quedaron lejos, dónde cae y su imagen;
//   · en bíceps o tríceps, las directas aparte de las que llegan de press y remos;
//   · en Aprende, la ficha «Cuánto entrenar» con sus pasos, sus imágenes y sus dos fuentes;
//   · el coach, en la ficha de Ana: «Volumen objetivo» parte del rango de su nivel;
//   · sin fallos de accesibilidad ni nada que se salga de la pantalla (también en oscuro).
import { createRequire } from 'node:module';
import { irASeccion, subProgreso } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const PIE = 'Cuentan las series que acaban cerca de tu límite. El rango es orientativo: si avanzas, vas bien.';
const DONDE = ['Poco para tu nivel', 'En tu rango', 'De sobra'];
// los rangos del intermedio (logica/volumen.js)
const RANGO = { espalda: [10, 20], gluteo: [10, 20], deltoides: [10, 20], cuadriceps: [10, 15], pectoral: [8, 15], isquiotibiales: [8, 12], biceps: [6, 10], triceps: [6, 10], abdominales: [6, 10], gemelo: [6, 10], antebrazo: [3, 8], aductores: [0, 20], lumbares: [0, 20] };
const NOMBRE = { espalda: 'Espalda', gluteo: 'Glúteo', deltoides: 'Deltoides', cuadriceps: 'Cuádriceps', pectoral: 'Pectoral', isquiotibiales: 'Isquiotibiales', biceps: 'Bíceps', triceps: 'Tríceps', abdominales: 'Abdominales', gemelo: 'Gemelo', antebrazo: 'Antebrazo', aductores: 'Aductores', lumbares: 'Lumbares' };

export async function probarVolumen({ navegador, check, base = 'http://localhost:4174' }) {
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
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('.dmu-raiz, .dmu-raiz *, .barra-fila, [role=dialog] img')]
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
    // ---------------------------------------------------------------- el coach: nivel intermedio y dos series que se quedan lejos
    await entrarComo('Pelayo');
    const puesta = await p.evaluate(async () => {
      const d = window.__fbeDemo;
      const ana = (await d.select('atletas', {})).find((a) => /^Ana L/.test(a.nombre));
      if (!ana) return { error: 'sin Ana' };
      await d.update('atletas', { nivel: 'intermedio', volumen_objetivo: null }, { eq: { id: ana.id } });
      // el lunes de la semana pasada y el de esta, en la hora del móvil
      const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
      const lunes = new Date(hoy); lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
      const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      const antes = new Date(lunes); antes.setDate(lunes.getDate() - 7);
      const [a, b] = [iso(antes), iso(lunes)];
      const pautas = Object.fromEntries((await d.select('sesion_ejercicios', {})).map((x) => [x.id, x]));
      const ejs = Object.fromEntries((await d.select('ejercicios', {})).map((x) => [x.id, x]));
      const sesiones = Object.fromEntries((await d.select('sesiones', {})).map((x) => [x.id, x]));
      const suyas = (await d.select('series', { eq: { atleta_id: ana.id } })).filter((s) => {
        const dia = sesiones[pautas[s.sesion_ejercicio_id]?.sesion_id]?.fecha_realizada || String(s.registrada_en).slice(0, 10);
        return dia >= a && dia < b && Number(s.reps) > 0;
      });
      const por = {};
      for (const s of suyas) { const e = ejs[s.sustituto_id || pautas[s.sesion_ejercicio_id]?.ejercicio_id]; if (!e) continue; (por[e.id] ||= { e, ss: [] }).ss.push(s); }
      // el de más series cuyo músculo principal no es de brazo
      const x = Object.values(por).filter((v) => !['biceps', 'triceps'].includes(v.e.grupos_musculares?.[0]) && v.ss.length >= 3).sort((m, n) => n.ss.length - m.ss.length)[0];
      if (!x) return { error: `sin ejercicio (${suyas.length} series la semana pasada)` };
      for (const s of x.ss.slice(0, 2)) await d.update('series', { rpe: 5 }, { eq: { id: s.id } });
      for (const s of x.ss.slice(2)) if (s.rpe != null && Number(s.rpe) < 7) await d.update('series', { rpe: 8 }, { eq: { id: s.id } });
      return { grupo: x.e.grupos_musculares[0], ejercicio: x.e.nombre, series: x.ss.length, total: suyas.length };
    });
    check(!puesta.error, `el coach le pone nivel intermedio y dos series de la semana pasada se quedan lejos (${puesta.error || `${puesta.ejercicio}, ${puesta.series} series, ${puesta.grupo}`})`);

    // ---------------------------------------------------------------- Ana, en Progreso
    await entrarComo('Ana López');
    await irASeccion(p, 'Progreso');
    await p.waitForTimeout(1200);
    await cerrarDialogos();
    await subProgreso(p, 'fuerza');
    const grupoSem = p.getByRole('group', { name: 'Qué semana de series ver' });
    await grupoSem.waitFor({ timeout: 10000 });
    await grupoSem.scrollIntoViewIfNeeded();
    await grupoSem.getByRole('button', { name: 'La pasada' }).click();
    await hasta(async () => (await p.locator('.barra-fila').count()) > 0 && (await p.locator('.barra-fila.vol-curso').count()) === 0);
    // el rango de cada barra, el de su nivel
    await hasta(async () => /para tu nivel/.test(await p.locator('.barras + p, .barras ~ p').first().innerText()), 8000);
    const barras = await p.locator('.barra-fila').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')));
    const deNivel = barras.map((l) => { const m = /^([^:]+): .*objetivo de (\d+) a (\d+)/.exec(l || ''); return m ? [m[1], Number(m[2]), Number(m[3])] : null; }).filter(Boolean);
    const clave = (n) => Object.keys(NOMBRE).find((k) => NOMBRE[k] === n);
    check(deNivel.length === barras.length && deNivel.length >= 4 && deNivel.every(([n, a, b]) => RANGO[clave(n)]?.[0] === a && RANGO[clave(n)]?.[1] === b),
      `cada barra, con el rango de su nivel y no con 10 a 20 para todos (${deNivel.map(([n, a, b]) => `${n} ${a}–${b}`).join(', ')})`);
    const pie = await p.locator('.barras ~ p').first().innerText();
    check(/el rango orientativo de series semanales para tu nivel/.test(pie) && !/10 a 20/.test(pie), 'y lo dice al pie: «el rango orientativo de series semanales para tu nivel»');
    // el músculo de las series que se quedaron lejos
    const barra = p.locator('.barra-fila', { hasText: NOMBRE[puesta.grupo] }).first();
    await barra.scrollIntoViewIfNeeded();
    await barra.click();
    const det = p.locator('.barras .dmu-raiz');
    await det.waitFor({ timeout: 6000 });
    await hasta(async () => (await det.locator('.dmu-fila').count()) > 0);
    const txt = (await det.innerText()).replace(/\s+/g, ' ');
    const titulo = `Tus series de ${NOMBRE[puesta.grupo].toLocaleLowerCase('es')} la semana pasada`;
    check((await det.locator('.dmu-cab strong').innerText()).trim() === titulo && (await det.getAttribute('aria-label')) === titulo, `al tocar su barra: «${titulo}»`);
    const filaEj = det.locator('.dmu-fila', { hasText: puesta.ejercicio }).first();
    check(/2 se quedaron lejos/.test(await filaEj.innerText()) && new RegExp(`${puesta.series - 2} series?`).test(await filaEj.locator('.dmu-v').innerText()),
      `en su ejercicio (${puesta.ejercicio}), las que contaron (${puesta.series - 2}) y «2 se quedaron lejos»`);
    check(/series? (contó|contaron)\. [\d,]+ se (quedó|quedaron) lejos: acabaste con más margen del que tocaba\./.test(txt), 'la línea de las que contaron y las que se quedaron lejos');
    const chip = (await det.locator('.dmu-chip').innerText()).trim();
    const [min, max] = RANGO[puesta.grupo];
    check(DONDE.includes(chip) && new RegExp(`de ${min} a ${max}`).test(await det.locator('.dmu-donde').innerText()), `dónde cae para su nivel: «${chip}» (de ${min} a ${max})`);
    const valor = Number((await barra.locator('.v').innerText()).replace(',', '.'));
    check((chip === 'Poco para tu nivel') === (valor < min) && (chip === 'De sobra') === (valor > max), `y cuadra con su barra (${valor}), que ya no cuenta las dos que se quedaron lejos`);
    check(txt.includes(PIE), 'con su pie: «Cuentan las series que acaban cerca de tu límite…»');
    const img = await det.locator('img.dmu-ilu').evaluate((el) => new Promise((r) => { const ok = () => r(el.naturalWidth > 0 && el.getAttribute('alt') === '' && el.getAttribute('aria-hidden') === 'true'); if (el.complete) ok(); else { el.addEventListener('load', ok); el.addEventListener('error', () => r(false)); setTimeout(() => r(false), 6000); } })).catch(() => false);
    check(img, 'y su imagen, que carga (es de adorno: los lectores de pantalla no la leen)');
    await revisar('hoja-musculo');
    await p.emulateMedia({ colorScheme: 'dark' });
    await revisar('hoja-musculo-oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
    await det.getByRole('button', { name: 'Cerrar' }).click();
    // los brazos: las directas, aparte
    const brazos = p.locator('.barra-fila', { hasText: /^(Bíceps|Tríceps)/ });
    if (await brazos.count()) {
      const b = brazos.first();
      const lbl = await b.getAttribute('aria-label');
      await b.scrollIntoViewIfNeeded();
      await b.click();
      const d2 = p.locator('.barras .dmu-raiz');
      await d2.waitFor({ timeout: 6000 });
      await hasta(async () => (await d2.locator('.dmu-fila').count()) > 0);
      const t2 = (await d2.locator('.dmu-brazos').innerText().catch(() => '')).trim();
      check(/series? directas?/.test(lbl) && /objetivo de 6 a 10 directas/.test(lbl) && /^(\d[\d,]* directas?|Ninguna directa)( y [\d,]+ que te llegan de press y remos)?\.$/.test(t2) && /de 6 a 10 directas/.test(await d2.locator('.dmu-donde').innerText()),
        `en los brazos, las directas aparte: «${t2}»`);
      await revisar('hoja-brazos');
      await d2.getByRole('button', { name: 'Cerrar' }).click();
    } else check(true, 'la semana pasada no hizo nada de brazos (nada que comprobar ahí)');

    // ---------------------------------------------------------------- Aprende: la ficha «Cuánto entrenar»
    await irASeccion(p, 'Aprende');
    await p.waitForTimeout(600);
    await cerrarDialogos();
    const tarjeta = p.getByRole('button', { name: /Cuánto entrenar/ }).first();
    await tarjeta.scrollIntoViewIfNeeded();
    await tarjeta.click();
    const hoja = p.getByRole('dialog').last();
    await hoja.waitFor({ timeout: 8000 });
    const texto = (await hoja.innerText()).replace(/\s+/g, ' ');
    check(/Lo que cuenta son las series que cuestan/.test(texto) && /cuando te sobran tres repeticiones o menos, o cuatro en los ejercicios grandes/.test(texto) && /Por encima de veinte, a casi nadie le compensa/.test(texto)
      && /Los brazos ya trabajan en cada press y en cada remo/.test(texto) && /Si avanzas, no toques nada/.test(texto) && /análisis de 15 estudios/.test(texto) && /¿me van a crecer los brazos\?/.test(texto),
      'en Aprende, la ficha «Cuánto entrenar»: la idea, sus cuatro pasos, el porqué y la pregunta');
    const imgs = await hoja.locator('img').evaluateAll((els) => Promise.all(els.map((el) => new Promise((r) => { el.scrollIntoView(); const ok = () => r(el.naturalWidth > 0); if (el.complete) ok(); else { el.addEventListener('load', ok); el.addEventListener('error', () => r(false)); setTimeout(() => r(false), 6000); } }))));
    check(imgs.length >= 6 && imgs.every(Boolean) && await hoja.locator('a[href*="pubmed.ncbi.nlm.nih.gov/27433992"]').count() === 1 && await hoja.locator('a[href*="pubmed.ncbi.nlm.nih.gov/32108724"]').count() === 1,
      `con sus imágenes (${imgs.length}), que cargan, y sus dos fuentes en PubMed`);
    await revisar('ficha-cuanto-entrenar');
    await p.keyboard.press('Escape');

    // ---------------------------------------------------------------- el coach: «Volumen objetivo» parte de su nivel
    await p.setViewportSize({ width: 1280, height: 900 });
    await entrarComo('Pelayo');
    await p.getByText('Ana López').first().click();
    const vol = p.locator('section.seccion', { has: p.getByRole('heading', { name: 'Volumen objetivo' }) }).first();
    if (!(await hasta(async () => (await vol.count()) > 0, 4000))) {
      for (const pest of ['Datos', 'Progreso', 'Seguimiento']) {
        const b = p.getByRole('tab', { name: pest }).first();
        if (await b.count()) { await b.click(); if (await hasta(async () => (await vol.count()) > 0, 2500)) break; }
      }
    }
    await vol.scrollIntoViewIfNeeded();
    await p.waitForTimeout(1200);
    const piesCoach = (await p.locator('.barras ~ p').allInnerTexts()).join(' ');
    check(!errores.some((e) => /no se ha podido pintar/.test(e)) && await p.locator('.barra-fila').count() > 0 && /para su nivel/.test(piesCoach),
      'el coach, en la ficha de Ana: su progreso se pinta, con las series que contaron y «el rango … para su nivel»');
    check(/Los de su nivel \(intermedio\): por ejemplo, espalda de 10 a 20 series semanales, pectoral de 8 a 15 y bíceps de 6 a 10 directas\./.test((await vol.innerText()).replace(/\s+/g, ' ')), 'el coach, en su ficha: «Volumen objetivo» parte de los rangos de su nivel');
    await vol.getByRole('button', { name: 'Ajustar' }).click();
    const campo = (n, cual) => vol.getByLabel(`${n}: ${cual} de series semanales`);
    check(await campo('Pectoral', 'mínimo').inputValue() === '8' && await campo('Pectoral', 'máximo').inputValue() === '15' && await campo('Gemelo', 'mínimo').inputValue() === '6' && await campo('Isquiotibiales', 'máximo').inputValue() === '12',
      'al ajustar, cada músculo empieza en el rango de su nivel');
    await campo('Pectoral', 'mínimo').fill('10');
    await campo('Pectoral', 'máximo').fill('20');
    await vol.getByRole('button', { name: 'Guardar' }).click();
    const guardado = await hasta(async () => JSON.stringify((await p.evaluate(async () => (await window.__fbeDemo.select('atletas', {})).find((a) => /^Ana L/.test(a.nombre))?.volumen_objetivo)) || null) === '{"pectoral":[10,20]}');
    check(guardado && await hasta(async () => /Rangos propios en pectoral; el resto, los de su nivel \(intermedio\)\./.test((await vol.innerText()).replace(/\s+/g, ' '))), 'un 10 a 20 puesto a mano en pectoral se guarda como propio (solo ese) y lo dice');
    await revisar('coach-volumen-objetivo');
    await p.evaluate(async () => { const d = window.__fbeDemo; const ana = (await d.select('atletas', {})).find((a) => /^Ana L/.test(a.nombre)); await d.update('atletas', { volumen_objetivo: null }, { eq: { id: ana.id } }); });
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  check(errores.length === 0, `«Cuánto entrenar»: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
  await ctx.close();
}

// Suelto: node test/e2e-volumen.mjs [puerto] (con dist/ ya construido)
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const puerto = Number(process.argv[2]) || 4174;
  const srv = await servir(new URL('../dist', import.meta.url).pathname, puerto);
  const navegador = await chromium.launch();
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  await probarVolumen({ navegador, check, base: `http://localhost:${puerto}` });
  await navegador.close(); srv.close();
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  process.exit(fallos ? 1 : 0);
}
