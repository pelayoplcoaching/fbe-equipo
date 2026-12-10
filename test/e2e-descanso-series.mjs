// (3/12/2026, capítulo de descansos entre series, entrega 1) En la demo de FBE Esencial, a tamaño de móvil. Lo llama
// e2e.test.mjs y se puede lanzar suelto (node test/e2e-descanso-series.mjs [puerto], con dist/ ya construido).
//   · Tomás, en un ejercicio de máquina sin descanso pautado: su «Más» dice por qué lleva 2:00 y la hoja «Descanso» también;
//   · apunta dos series seguidas, la segunda con tres repeticiones menos: la app le dice que espere al reloj;
//   · sin fallos de accesibilidad ni nada que se salga de la pantalla (también en oscuro).
import { createRequire } from 'node:module';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarDescansoSeries({ navegador, check, base = 'http://localhost:4174' }) {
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
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[role=dialog] img, [role=dialog] .btn, section[aria-label="Tu serie de referencia"] *, .referencia-coach *')]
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
  const cerrar = async () => {
    for (let i = 0; i < 8; i++) {
      const d = p.locator('[role=dialog], [aria-modal="true"]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Saltar', 'Seguir', 'Entendido', 'Vale', 'Cerrar', 'Ahora no']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { hecho = await b.click({ timeout: 4000 }).then(() => true, () => false); break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
  };
  const entrar = async (quien, extra = '') => {
    await p.goto(`${base}/?demo=esencial${extra}`);
    if (!(await p.getByRole('heading', { name: 'Entra en tu cuenta' }).isVisible().catch(() => false))) {
      await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/-sesion$/.test(k) && /^fbe-demo/.test(k)) localStorage.removeItem(k); });
      await p.goto(`${base}/?demo=esencial${extra}`);
    }
    await p.getByRole('button', { name: quien }).first().click();
    const cod = p.getByLabel('Código', { exact: true });
    await Promise.race([cod.waitFor({ timeout: 8000 }).catch(() => {}), p.locator('nav.tabs').waitFor({ timeout: 30000 })]);
    if (await cod.isVisible().catch(() => false)) { await cod.fill('123456'); await p.getByRole('button', { name: 'Entrar' }).click(); }
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.waitForTimeout(800);
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 1500 }).catch(() => {});
    await cerrar();
  };
  const abrirSesion = async () => {
    await p.locator('.tab', { hasText: 'Hoy' }).first().click().catch(() => {});
    await p.waitForFunction(() => /Novato 2 días/.test(document.querySelector('.hero-dia')?.textContent || ''), null, { timeout: 20000 });
    await p.getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).first().click();
    const portada = p.locator('.portada-vista');
    if (await portada.waitFor({ timeout: 8000 }).then(() => true).catch(() => false)) await portada.getByRole('button', { name: /^\s*Empezar\s*$/ }).last().click();
    await p.locator('article.ejercicio, .ejercicio').first().waitFor({ timeout: 15000 });
    if (await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).count()) await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).click();
    await cerrar();
  };
  const teclado = p.locator('.teclado-serie');
  const despejar = async () => {
    const t = p.locator('.temporizador');
    if (await t.count()) { await t.getByRole('button', { name: /^(Saltar|Cerrar)$/ }).first().click({ timeout: 4000 }).catch(() => {}); await t.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}); }
    if (await teclado.count()) { await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {}); await teclado.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}); }
    await p.locator('.toast').waitFor({ state: 'detached', timeout: 9000 }).catch(() => {});
  };
  // Prepara un ejercicio de máquina de la sesión que Hoy le ofrece: de 8 a 12 y sin descanso pautado (para que salga el de su tipo)
  const preparar = async () => p.evaluate(async () => {
    const d = window.__fbeDemo;
    const yo = (await d.select('atletas', {})).find((a) => /Tomás/.test(a.nombre));
    const bloques = (await d.select('bloques', { eq: { atleta_id: yo.id } })).filter((b) => !b.es_plantilla && b.estado === 'activo');
    const semanas = (await d.select('semanas', {})).filter((w) => bloques.some((b) => b.id === w.bloque_id)).sort((a, b) => String(b.fecha_inicio).localeCompare(String(a.fecha_inicio)));
    const sesiones = (await d.select('sesiones', { eq: { semana_id: semanas[0].id } })).sort((a, b) => a.orden - b.orden);
    const sesion = sesiones.find((s) => !s.completada) || sesiones[0];
    const pautas = (await d.select('sesion_ejercicios', { eq: { sesion_id: sesion.id } })).sort((a, b) => a.orden - b.orden);
    const ejercicios = await d.select('ejercicios', {});
    const de = (x) => ejercicios.find((e) => e.id === x.ejercicio_id);
    const tipos = (e) => (Array.isArray(e?.tipo) ? e.tipo : e?.tipo ? [e.tipo] : []);
    const pauta = pautas.find((x) => /prensa|press de pecho en m[aá]quina/i.test(de(x)?.nombre || '') && !de(x)?.por_tiempo && x.series >= 2 && !tipos(de(x)).includes('basico') && tipos(de(x))[0] !== 'aislamiento') || null;
    if (!pauta) return { error: `sin máquina multiarticular en ${sesion.nombre}: ${pautas.map((x) => `${de(x)?.nombre} [${tipos(de(x)).join()}]`).join(', ')}` };
    await d.update('sesion_ejercicios', { reps_min: 8, reps_max: 12, descanso_seg: null }, { eq: { id: pauta.id } });
    const kg = Number(pauta.carga_sugerida_kg) || Math.max(0, ...((pauta.series_detalle || []).map((x) => Number(x.kg) || 0)));
    return { atletaId: yo.id, sesionId: sesion.id, indice: pautas.indexOf(pauta), series: pauta.series, nombre: de(pauta).nombre, kg };
  });

  try {
    await entrar(/Tomás/);
    await p.waitForFunction(() => /Novato 2 días/.test(document.querySelector('.hero-dia')?.textContent || ''), null, { timeout: 20000 });
    const r = await preparar();
    if (r.error) throw new Error(r.error);
    const POR_QUE = '2:00. Trabajan varios músculos a la vez: necesitan algo más para que la siguiente serie salga igual.';
    // ---------------------------------------------------------------- «por qué este descanso», en «Más» y en «Descanso»
    await abrirSesion();
    const ej = p.locator('.ejercicio').nth(r.indice);
    if (!(await ej.locator('.serie').count())) { await ej.locator('summary, .ejercicio-cab, h3, h2, button').first().click(); await ej.locator('.serie').first().waitFor({ timeout: 8000 }); }
    await despejar();
    await ej.getByRole('button', { name: `Más herramientas de ${r.nombre}` }).click();
    const mas = p.getByRole('dialog', { name: r.nombre });
    await mas.waitFor({ timeout: 8000 });
    const linea = mas.locator('[data-porque-descanso]');
    const conLinea = await linea.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
    check(conLinea && (await linea.innerText()).trim() === POR_QUE, `sin descanso pautado, ${r.nombre.toLowerCase()} lleva el de su tipo y su «Más» dice por qué: 2:00`);
    await revisar('descanso-por-que');
    const fila = mas.locator('[data-h="descanso"]').first();
    const conFila = await fila.count() > 0;
    if (conFila) {
      await fila.locator('button').first().click();
      const hoja = p.getByRole('dialog', { name: 'Descanso' });
      await hoja.waitFor({ timeout: 8000 });
      const t = await hoja.innerText();
      check(/Usar el de por defecto/.test(t) && /Ahora, 2:00/.test(t) && t.includes(POR_QUE), 'la hoja «Descanso»: el de por defecto es ahora 2:00 (el de su tipo) y lo explica');
      await revisar('descanso-hoja');
      await p.keyboard.press('Escape');
      await hoja.waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    } else check(false, `la hoja «Más» no trae la fila del descanso [${(await mas.locator('[data-h]').evaluateAll((els) => els.map((e) => e.getAttribute('data-h')))).join()}]`);
    await cerrar();
    if (await mas.count()) await p.keyboard.press('Escape');

    // ---------------------------------------------------------------- dos series seguidas, la segunda con tres menos: «Espera al reloj»
    const kgCampo = (n) => ej.getByLabel(new RegExp(`^(Kilos|Libras)[^·]* de la serie ${n}`)).first();
    let kg1 = Number(String(await kgCampo(1).inputValue() || await kgCampo(1).getAttribute('placeholder') || '').replace(',', '.')) || 0;
    if (!(kg1 >= 30)) kg1 = 60;
    const serie = async (n, reps) => {
      await despejar();
      await ej.locator(`.serie[data-n="${n}"]`).scrollIntoViewIfNeeded();
      await kgCampo(n).fill(String(kg1).replace('.', ','));
      await ej.getByLabel(`Repeticiones de la serie ${n}`).fill(String(reps));
      if (await teclado.count()) await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {});
      await ej.getByRole('button', { name: `Marcar la serie ${n} como hecha` }).click();
      await ej.getByRole('button', { name: `Quitar la serie ${n}` }).waitFor({ timeout: 8000 });
    };
    await serie(1, 12);
    const reloj = p.locator('.temporizador');
    const conReloj = await reloj.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
    const tReloj = conReloj ? await reloj.innerText() : '';
    check(conReloj && /(2:00|1:5\d)/.test(tReloj), `al apuntar la primera, el reloj arranca en 2:00 [${tReloj.replace(/\s+/g, ' ').slice(0, 60)}]`);
    await p.locator('.toast').waitFor({ state: 'detached', timeout: 9000 }).catch(() => {});
    const aviso = p.locator('.toast', { hasText: 'Tres repeticiones menos que en la serie anterior' });
    const espera = aviso.waitFor({ timeout: 12000 }).then(() => true).catch(() => false);
    await serie(2, 9);
    const sale = await espera;
    check(sale && /entre las dos no llegó a pasar un minuto\. Espera al reloj en la siguiente\./.test(await aviso.innerText().catch(() => '')), 'la segunda, sin esperar y con tres repeticiones menos: «Espera al reloj en la siguiente»');
    await revisar('descanso-serie-hundida');
    await p.emulateMedia({ colorScheme: 'dark' });
    await revisar('descanso-serie-hundida-oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
  } catch (e) {
    if (process.env.FBE_CAPTURAS) await p.screenshot({ path: `${process.env.FBE_CAPTURAS}/descanso-parado.png` }).catch(() => {});
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  check(errores.length === 0, `descansos entre series: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
  await ctx.close();
}

// Suelto: node test/e2e-descanso-series.mjs [puerto] (con dist/ ya construido)
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const puerto = Number(process.argv[2]) || 4174;
  const srv = await servir(new URL('../dist', import.meta.url).pathname, puerto);
  const navegador = await chromium.launch();
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  await probarDescansoSeries({ navegador, check, base: `http://localhost:${puerto}` });
  await navegador.close(); srv.close();
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  process.exit(fallos ? 1 : 0);
}
