// (3/12/2026, capítulo de sobrecarga progresiva, entrega 1) «¿Estoy progresando?», en la demo, a tamaño de móvil. Lo
// llama e2e.test.mjs y se puede lanzar suelto (node test/e2e-progresar.mjs [puerto], con dist/ ya construido).
//   · el coach deja una ficha de técnica con «Dónde poner la atención» enlazada a un ejercicio pequeño de Ana;
//   · Ana, en su sesión: en un press con peso libre, «Sube con decisión…» antes de empezar; en el pequeño, la indicación
//     de su ficha; en los ejercicios que ya ha hecho, cómo va («Subiendo», «Tomando impulso», «Igual» o «Atascado»);
//   · una repetición más que la semana pasada con el mismo peso: «…eso es progresar», una vez por sesión;
//   · en Progreso, el estado del ejercicio elegido; en Aprende, la ficha «Cómo progresar» con sus pasos y su fuente;
//   · sin fallos de accesibilidad ni nada que se salga de la pantalla (también en oscuro).
import { createRequire } from 'node:module';
import { irASeccion, subProgreso } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const INTENCION = 'Sube con decisión, lo más rápido que puedas sin perder la técnica, y baja controlando.';
const IMPULSO = 'Has subido de peso: es normal hacer menos repeticiones. Estás tomando impulso.';
const UNA_MAS = 'Una repetición más que la semana pasada: eso es progresar.';
const ATENCION = 'Estira el codo apretando el tríceps, sin mover el hombro.';   // (inventada para la prueba)
const ESTADOS = ['Subiendo', 'Tomando impulso', 'Igual', 'Atascado'];

export async function probarProgresar({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  async function revisar(paso) {
    if (process.env.FBE_CAPTURAS) await p.screenshot({ path: `${process.env.FBE_CAPTURAS}/${paso.replace(/[^a-z0-9áéíóúñ]+/gi, '-')}.png` }).catch(() => {});
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('.pista-progresar, .chip-estado, .estado-ejercicio, [role=dialog] img')]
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
  const teclado = p.locator('.teclado-serie');
  const despejar = async () => {
    const t = p.locator('.temporizador');
    if (await t.count()) { await t.getByRole('button', { name: /^(Saltar|Cerrar)$/ }).first().click({ timeout: 4000 }).catch(() => {}); await t.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}); }
    if (await teclado.count()) { await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {}); await teclado.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}); }
    await p.locator('.toast').waitFor({ state: 'detached', timeout: 9000 }).catch(() => {});
  };

  try {
    await p.goto(`${base}/?demo`);
    // ---------------------------------------------------------------- el coach: una ficha con «Dónde poner la atención»
    await entrarComo('Pelayo');
    const puesta = await p.evaluate(async (atencion) => {
      const d = window.__fbeDemo;
      const ej = (await d.select('ejercicios', {})).find((e) => /^Extensiones desde polea alta con cuerda$/.test(e.nombre));
      if (!ej) return 'sin el ejercicio';
      const [g] = await d.insert('guias', [{ clave: 'prueba-progresar', titulo: 'Tríceps (prueba)', grupo: 'triceps', orden: 90, publicada: true, contenido: { entrada: 'Una guía de prueba.', secciones: [{ titulo: 'Ejercicios', fichas: [0] }] } }]);
      const [f] = await d.insert('fichas_ejercicio', [{ guia_id: g.id, orden: 0, nombre: 'Extensión de tríceps en polea', ficha: { cabecera: 'TRÍCEPS · POLEA', descripcion: 'Una extensión de codo con cuerda.', pasos: ['Codos pegados.', 'Estira del todo.'], errores: ['**Mover el hombro**: es el codo el que trabaja.'], atencion } }]);
      await d.insert('ejercicios_fichas', [{ ejercicio_id: ej.id, ficha_id: f.id }]);
      return 'ok';
    }, ATENCION);
    check(puesta === 'ok', `el coach deja una ficha con «Dónde poner la atención» enlazada a un ejercicio pequeño de Ana (${puesta})`);

    // ---------------------------------------------------------------- Ana, en su sesión
    await entrarComo('Ana López');
    await p.locator('.tab', { hasText: 'Hoy' }).click();
    await p.locator('.hero-dia').getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).click();
    await p.locator('.portada-sesion, .ejercicio').first().waitFor();
    if (await p.locator('.portada-sesion').count()) await p.locator('.portada-empezar').getByRole('button', { name: 'Empezar', exact: true }).click();
    await p.locator('.ejercicio').first().waitFor();
    if (await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).count()) await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).click();
    const pistaD = p.locator('.pista', { hasText: 'Desliza una serie a la derecha' });
    if (await pistaD.count()) await pistaD.getByRole('button', { name: 'Entendido' }).click();
    const ej = (i) => p.locator('.ejercicio').nth(i);
    const abrir = async (i) => {
      await despejar();
      if (!(await ej(i).locator('.serie').count())) { await ej(i).locator('summary, .ejercicio-cab, h3, h2, button').first().click(); await ej(i).locator('.serie').first().waitFor({ timeout: 8000 }); }
      await p.waitForTimeout(700);
    };
    const total = await p.locator('.ejercicio').count();
    const nombres = [];
    for (let i = 0; i < total; i++) nombres.push((await ej(i).locator('.nombre').first().innerText()).replace(/^A\d\s*/, '').trim());
    // un press con peso libre: «Sube con decisión…»
    const iPress = nombres.findIndex((n) => /^Press .*mancuernas|^Press banca|^Press militar con barra/.test(n));
    await abrir(iPress);
    const pPress = ej(iPress).locator('.pista-progresar');
    await pPress.waitFor({ timeout: 8000 });
    check(await pPress.getAttribute('data-pista') === 'intencion' && (await pPress.innerText()).trim() === INTENCION, `en un press con peso libre (${nombres[iPress]}), antes de empezar: «Sube con decisión…»`);
    await revisar('pista-intencion');
    // el pequeño con ficha: la indicación de su ficha
    const iPeq = nombres.findIndex((n) => /^Extensiones desde polea alta con cuerda$/.test(n));
    await abrir(iPeq);
    const pPeq = ej(iPeq).locator('.pista-progresar');
    await pPeq.waitFor({ timeout: 8000 });
    check(await pPeq.getAttribute('data-pista') === 'atencion' && (await pPeq.innerText()).replace(/\s+/g, ' ').trim() === `Dónde poner la atención. ${ATENCION}`, `en el pequeño (${nombres[iPeq]}), la indicación de su ficha: «Dónde poner la atención…»`);
    await revisar('pista-atencion');
    // cómo va en cada ejercicio
    for (let i = 0; i < total; i++) await abrir(i);
    const chips = await p.locator('.ejercicio .chip-estado').evaluateAll((els) => els.map((el) => [el.textContent.trim(), el.getAttribute('aria-label')]));
    check(chips.length >= 2 && chips.every(([t, a]) => ESTADOS.includes(t) && /^Cómo vas en este ejercicio: /.test(a)), `en los ejercicios que ya ha hecho, cómo va (${chips.map((c) => c[0]).join(', ')})`);
    const impulso = await p.locator('.pista-progresar[data-pista="impulso"]').allInnerTexts();
    check(impulso.every((t) => t.trim() === IMPULSO), `y si hoy le toca más peso que la última vez, «Has subido de peso…» (${impulso.length} hoy)`);
    await revisar('estados');
    await p.emulateMedia({ colorScheme: 'dark' });
    await revisar('estados-oscuro');
    await p.emulateMedia({ colorScheme: 'light' });

    // ---------------------------------------------------------------- una repetición más que la semana pasada
    // un ejercicio con kilos cuya primera serie de la última vez se pueda repetir con una más
    let iMas = -1, kg = null, reps = null;
    for (let i = 0; i < total && iMas < 0; i++) {
      const t = await ej(i).locator('.ultima-vez .uv-serie .num').first().innerText().catch(() => '');
      const m = t.replace(/\s/g, '').match(/^(\d+(?:,\d+)?)×(\d+)$/);
      if (m && i !== iPress && !(await ej(i).locator('.pista-progresar[data-pista="impulso"]').count())) { iMas = i; kg = m[1]; reps = Number(m[2]) + 1; }
    }
    await despejar();
    const eM = ej(iMas);
    await eM.locator('.serie[data-n="1"]').scrollIntoViewIfNeeded();
    await eM.getByLabel(/^(Kilos|Libras)[^·]* de la serie 1/).first().fill(kg);
    await eM.getByLabel('Repeticiones de la serie 1').fill(String(reps));
    if (await teclado.count()) await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {});
    await eM.getByRole('button', { name: 'Marcar la serie 1 como hecha' }).click();
    await p.locator('.toast', { hasText: UNA_MAS }).waitFor({ timeout: 8000 });
    check(true, `una repetición más que la semana pasada con el mismo peso (${nombres[iMas]}: ${kg} × ${reps}): «…eso es progresar»`);
    await revisar('una-mas');
    await despejar();
    const t2 = await eM.locator('.ultima-vez .uv-serie .num').nth(1).innerText().catch(() => '');
    const m2 = t2.replace(/\s/g, '').match(/^(\d+(?:,\d+)?)×(\d+)$/);
    if (m2) {
      await eM.getByLabel(/^(Kilos|Libras)[^·]* de la serie 2/).first().fill(m2[1]);
      await eM.getByLabel('Repeticiones de la serie 2').fill(String(Number(m2[2]) + 1));
      if (await teclado.count()) await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {});
      await eM.getByRole('button', { name: 'Marcar la serie 2 como hecha' }).click();
      await eM.getByRole('button', { name: 'Quitar la serie 2' }).waitFor({ timeout: 8000 });
      await p.waitForTimeout(1500);
      check(await p.locator('.toast', { hasText: UNA_MAS }).count() === 0, 'una vez por sesión: en la serie siguiente no se repite');
    } else check(false, 'la segunda serie de la última vez, para comprobar que no se repite');
    check(await ej(iMas).locator('.pista-progresar').count() === 0, 'y con el ejercicio empezado, su línea de antes de empezar ya no ocupa sitio');

    // ---------------------------------------------------------------- Progreso: el estado del ejercicio elegido
    await despejar();
    await p.getByRole('button', { name: 'Volver', exact: true }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos();
    await irASeccion(p, 'Progreso');
    await subProgreso(p, 'fuerza');
    const sel = p.locator('.selector-chips[aria-label="Ejercicio"]').first();
    await sel.waitFor({ timeout: 15000 });
    await sel.scrollIntoViewIfNeeded();
    let visto = null;
    const botones = await sel.locator('button').count();
    for (let i = 0; i < botones && !visto; i++) {
      await sel.locator('button').nth(i).click();
      await p.waitForTimeout(500);
      const c = p.locator('.estado-ejercicio .chip-estado').first();
      if (await c.count()) visto = (await c.innerText()).trim();
    }
    check(ESTADOS.includes(visto), `en Progreso, junto a la gráfica de fuerza de un ejercicio, cómo va (${visto})`);
    await revisar('progreso-estado');

    // ---------------------------------------------------------------- Aprende: la ficha «Cómo progresar»
    await irASeccion(p, 'Aprende');
    const estante = p.locator('section.estante[data-estante="cabeza-fbe"]');
    await estante.waitFor({ timeout: 15000 });
    const tarjeta = estante.locator('.tarjeta-guia', { hasText: 'Cómo progresar' });
    await tarjeta.scrollIntoViewIfNeeded();
    await tarjeta.click();
    const hoja = p.getByRole('dialog', { name: /Cómo progresar/ });
    await hoja.waitFor();
    const texto = await hoja.innerText();
    // (3/12/2026) las de más abajo cargan en diferido: sin pedirlas ya, decode() se queda esperando para siempre (colgó la batería)
    const imgs = await hoja.locator('img').evaluateAll((els) => Promise.all(els.map((el) => { el.loading = 'eager'; return Promise.race([el.decode().then(() => el.naturalWidth > 0, () => false), new Promise((r) => setTimeout(() => r(false), 15000))]); })));
    check(/primero repeticiones y, cuando llegues arriba, peso/.test(texto) && /de 7 a 9 kg/.test(texto) && /No eres|Un día peor no es ir hacia atrás/.test(texto) && /tomando impulso/.test(texto) && /43 personas entrenadas/.test(texto),
      'en Aprende, la ficha «Cómo progresar»: la idea, sus cuatro pasos, el porqué y la pregunta');
    check(imgs.length >= 6 && imgs.every(Boolean) && await hoja.locator('a[href*="pubmed.ncbi.nlm.nih.gov/36199287"]').count() === 1, `con sus imágenes (${imgs.length}), que cargan, y su fuente en PubMed`);
    await revisar('ficha-como-progresar');
    // ---------------------------------------------------------------- el coach, en la ficha de Ana: su progreso se pinta
    await p.keyboard.press('Escape');
    await p.setViewportSize({ width: 1280, height: 900 });
    await entrarComo('Pelayo');
    await p.getByText('Ana López').first().click();
    const fuerza = p.locator('section.seccion[data-grupo="fuerza"]').first();
    const esta = async (ms) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fuerza.count()) return true; await p.waitForTimeout(200); } return false; };
    if (!(await esta(4000))) {
      for (const pest of ['Progreso', 'Datos', 'Seguimiento']) {
        const b = p.getByRole('tab', { name: pest }).first();
        if (await b.count()) { await b.click(); if (await esta(3000)) break; }
      }
    }
    await p.waitForTimeout(1500);
    const chipCoach = await p.locator('.estado-ejercicio .chip-estado').allInnerTexts();
    check(await fuerza.count() > 0 && !errores.some((e) => /no se ha podido pintar/.test(e)) && chipCoach.every((x) => ESTADOS.includes(x.trim())),
      `el coach, en la ficha de Ana: su progreso se pinta, con el estado del ejercicio (${chipCoach.join(', ') || 'sin estado en el elegido'})`);
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  check(errores.length === 0, `«¿Estoy progresando?»: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
  await ctx.close();
}

// Suelto: node test/e2e-progresar.mjs [puerto] (con dist/ ya construido)
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const puerto = Number(process.argv[2]) || 4174;
  const srv = await servir(new URL('../dist', import.meta.url).pathname, puerto);
  const navegador = await chromium.launch();
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  await probarProgresar({ navegador, check, base: `http://localhost:${puerto}` });
  await navegador.close(); srv.close();
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  process.exit(fallos ? 1 : 0);
}
