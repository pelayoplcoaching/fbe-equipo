// (3/12/2026, capítulo de esfuerzo, entrega 2, migración 122) La serie de referencia en la sesión de FBE Esencial, en la
// demo ?demo=esencial con la vista previa de lo apagado (?previa=1), a tamaño de móvil. Lo llama e2e.test.mjs y se puede
// lanzar suelto (node test/e2e-referencia.mjs [puerto], con dist/ ya construido).
//   Cuándo le toca y en qué ejercicio lo deciden las reglas (test/calibracion.test.mjs y test/referencia-api.test.mjs);
//   aquí se deja propuesta en una máquina de su sesión de hoy (como la deja la app al proponerla) y se recorre lo que ve:
//   · (v0.330.1) encendida para todos: también sin la vista previa;
//   · la tarjeta en su ejercicio, con su imagen: «Vale» la cambia por el recordatorio de la última serie; «Hoy no» la quita;
//   · al guardar la última serie con cuatro repeticiones más de las suyas, el resultado («Te quedas algo corto») con
//     «Subir» y «Ahora no»; «Subir» lo apunta;
//   · su coach, en Datos: la última serie de referencia, cómo calcula y si puede hacerla (y lo cambia a mano);
//   · sin fallos de accesibilidad ni nada que se salga de la pantalla (también en oscuro).
import { createRequire } from 'node:module';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const TITULO = 'Tu serie de referencia';

export async function probarReferencia({ navegador, check, base = 'http://localhost:4174' }) {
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
  // Deja la serie de referencia propuesta en una máquina de la sesión que Hoy le ofrece (la primera sin hacer de su semana)
  const proponer = async () => p.evaluate(async () => {
    const d = window.__fbeDemo;
    const yo = (await d.select('atletas', {})).find((a) => /Tomás/.test(a.nombre));
    const bloques = (await d.select('bloques', { eq: { atleta_id: yo.id } })).filter((b) => !b.es_plantilla && b.estado === 'activo');
    const semanas = (await d.select('semanas', {})).filter((w) => bloques.some((b) => b.id === w.bloque_id)).sort((a, b) => String(b.fecha_inicio).localeCompare(String(a.fecha_inicio)));
    const sesiones = (await d.select('sesiones', { eq: { semana_id: semanas[0].id } })).sort((a, b) => a.orden - b.orden);
    const sesion = sesiones.find((s) => !s.completada) || sesiones[0];
    const pautas = (await d.select('sesion_ejercicios', { eq: { sesion_id: sesion.id } })).sort((a, b) => a.orden - b.orden);
    const ejercicios = await d.select('ejercicios', {});
    const de = (x) => ejercicios.find((e) => e.id === x.ejercicio_id);
    const pauta = pautas.find((x) => /prensa|jal[oó]n|m[aá]quina|polea/i.test(de(x)?.nombre || '') && !de(x)?.por_tiempo && x.series >= 2) || null;
    if (!pauta) return { error: `sin máquina en ${sesion.nombre}: ${pautas.map((x) => de(x)?.nombre).join(', ')}` };
    const ref = { pautaId: pauta.id, ejercicioId: pauta.ejercicio_id, nombre: de(pauta).nombre, usuales: pauta.reps_max ?? pauta.reps_min ?? 10, dicho: 2, por: 'turno' };
    localStorage.setItem(`fbe-referencia-sesion-${yo.id}-${sesion.id}`, JSON.stringify({ fase: 'propuesta', pautaId: pauta.id, ref }));
    return { atletaId: yo.id, sesionId: sesion.id, indice: pautas.indexOf(pauta), series: pauta.series, ...ref };
  });

  try {
    // ---------------------------------------------------------------- apagada: nada
    await entrar(/Tomás/);
    await p.waitForFunction(() => /Novato 2 días/.test(document.querySelector('.hero-dia')?.textContent || ''), null, { timeout: 20000 });
    const r = await proponer();
    if (r.error) throw new Error(r.error);
    await abrirSesion();
    await p.waitForTimeout(800);
    // (v0.330.1, 16/12/2026) encendida para todos con el visto bueno de Pelayo: sin la vista previa también sale
    {
      const ej0 = p.locator('.ejercicio').nth(r.indice);
      if (!(await ej0.locator('.serie').count())) { await ej0.locator('summary, .ejercicio-cab, h3, h2, button').first().click().catch(() => {}); await ej0.locator('.serie').first().waitFor({ timeout: 8000 }).catch(() => {}); }
      const sale = await ej0.locator(`section[aria-label="${TITULO}"]`).waitFor({ timeout: 10000 }).then(() => true, () => false);
      check(sale, 'encendida (sin la vista previa): en su ejercicio sale la serie de referencia');
    }

    // ---------------------------------------------------------------- con la vista previa: la tarjeta
    await entrar(/Tomás/, '&previa=1');
    await abrirSesion();
    const ej = p.locator('.ejercicio').nth(r.indice);
    if (!(await ej.locator('.serie').count())) { await ej.locator('summary, .ejercicio-cab, h3, h2, button').first().click(); await ej.locator('.serie').first().waitFor({ timeout: 8000 }); }
    const tarjeta = ej.locator(`section[aria-label="${TITULO}"]`);
    await tarjeta.waitFor({ timeout: 10000 });
    await tarjeta.scrollIntoViewIfNeeded();
    const tT = await tarjeta.innerText();
    const img = tarjeta.locator('img').first();
    check(new RegExp(r.nombre.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(tT.toLowerCase()) && await tarjeta.getByRole('button', { name: 'Vale', exact: true }).count() === 1 && await tarjeta.getByRole('button', { name: 'Hoy no', exact: true }).count() === 1,
      `en su ejercicio (${r.nombre}), la tarjeta «${TITULO}», con «Vale» y «Hoy no»`);
    check(await img.count() === 1 && await img.evaluate((el) => el.decode().then(() => el.naturalWidth > 0, () => false)), 'con su imagen, que carga');
    await revisar('referencia-tarjeta');
    await p.emulateMedia({ colorScheme: 'dark' });
    await revisar('referencia-tarjeta-oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
    await tarjeta.getByRole('button', { name: 'Vale', exact: true }).click();
    const recordatorio = ej.locator('.nota-coach', { hasText: 'En la última serie, haz tus repeticiones y sigue' });
    await recordatorio.waitFor({ timeout: 8000 });
    check(await tarjeta.count() === 0, '«Vale»: la tarjeta deja sitio a un recordatorio corto para la última serie');

    // ---------------------------------------------------------------- las series: en la última, cuatro más de las suyas
    const apuntar = async (n, reps, rpe) => {
      await despejar();
      await ej.locator(`.serie[data-n="${n}"]`).scrollIntoViewIfNeeded();
      const kg = ej.getByLabel(new RegExp(`^(Kilos|Libras)[^·]* de la serie ${n}`));
      if (await kg.count() && !(await kg.first().inputValue())) await kg.first().fill((await kg.first().getAttribute('placeholder')) || '40');
      await ej.getByLabel(`Repeticiones de la serie ${n}`).fill(String(reps));
      await ej.getByRole('button', { name: new RegExp(`^(RPE|Te sobran|Esfuerzo)[^·]* de la serie ${n}|de la serie ${n}.*(sobran|RPE)|^Cuántas te sobraban en la serie ${n}:`, 'i') }).first().click();
      await p.locator('.teclado-serie[data-campo="rpe"]').getByRole('button').filter({ hasText: new RegExp(`^${rpe}`) }).first().click();
      await p.waitForTimeout(300);
      if (await teclado.count()) await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {});
      await ej.getByRole('button', { name: `Marcar la serie ${n} como hecha` }).click();
      // (tras la última sale el resultado, que tapa la fila: ahí se espera al resultado)
      if (n < r.series) await ej.getByRole('button', { name: `Quitar la serie ${n}` }).waitFor({ timeout: 8000 });
    };
    for (let n = 1; n < r.series; n++) await apuntar(n, r.usuales, 8);
    check(await p.getByRole('dialog', { name: /Te quedas|Calculas|Te sobraban|Vas más justo/ }).count() === 0, 'en las series de antes no pasa nada');
    await apuntar(r.series, r.usuales + 4, 10);
    const res = p.getByRole('dialog', { name: 'Te quedas algo corto' });
    await res.waitFor({ timeout: 10000 });
    const tR = await res.innerText();
    check(await res.getByRole('button', { name: 'Subir', exact: true }).count() === 1 && await res.getByRole('button', { name: 'Ahora no', exact: true }).count() === 1 && tR.length > 60,
      `al guardar la última serie con cuatro más (${r.usuales + 4}), el resultado: «Te quedas algo corto», con «Subir» y «Ahora no»`);
    await revisar('referencia-resultado');
    await res.getByRole('button', { name: 'Subir', exact: true }).click();
    await p.locator('.toast', { hasText: 'la semana que viene subes un salto' }).waitFor({ timeout: 8000 });
    const fila = await p.evaluate(async (id) => (await window.__fbeDemo.select('series_referencia', { eq: { atleta_id: id } }))[0] || null, r.atletaId);
    check(fila && Number(fila.dicho) === 2 && Number(fila.real) === 4 && Number(fila.hechas) === r.usuales + 4 && fila.subir === true && fila.origen === 'app',
      `«Subir» lo apunta: decía que le sobraban 2 y le sobraban 4 (${JSON.stringify(fila && { dicho: fila.dicho, real: fila.real, subir: fila.subir })})`);
    check(await ej.locator(`section[aria-label="${TITULO}"]`).count() === 0 && await recordatorio.count() === 0, 'y, hecha, ni la tarjeta ni el recordatorio');

    // ---------------------------------------------------------------- su coach, en Datos
    await entrar(/Coach\s*Panel de atletas/i);
    if (!(await p.getByText('Tomás Rey').first().isVisible().catch(() => false))) await irASeccion(p, 'Atletas');
    await p.getByText('Tomás Rey').first().click();
    await p.getByRole('tab', { name: 'Datos' }).click().catch(async () => { await p.getByRole('button', { name: 'Datos' }).first().click(); });
    const filaC = p.locator('.referencia-coach');
    await filaC.waitFor({ timeout: 15000 });
    await filaC.scrollIntoViewIfNeeded();
    const tC = await filaC.innerText();
    check(/Se queda corto unas 2/.test(tC) && /apuntaba que le sobraban 2 y le sobraban 4/.test(tC) && new RegExp(r.nombre.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(tC.toLowerCase()),
      'su coach, en Datos: «Se queda corto unas 2», con la última serie de referencia');
    const seg = filaC.getByRole('group', { name: '¿Puede hacer la serie de referencia?' });
    check(await seg.getByRole('button', { name: /^Según su cuestionario \(sí\)$/ }).getAttribute('aria-pressed') === 'true', 'y si puede hacerla: según su cuestionario (sí)');
    await revisar('referencia-coach');
    await seg.getByRole('button', { name: 'No', exact: true }).click();
    await p.waitForFunction(() => document.querySelector('.referencia-coach [data-v="no"]')?.getAttribute('aria-pressed') === 'true', null, { timeout: 8000 });
    const permiso = await p.evaluate(async (id) => (await window.__fbeDemo.select('referencia_permisos', { eq: { atleta_id: id } }))[0] || null, r.atletaId);
    check(permiso && permiso.permitido === false, 'su coach lo puede poner a mano: «No»');
  } catch (e) {
    if (process.env.FBE_CAPTURAS) await p.screenshot({ path: `${process.env.FBE_CAPTURAS}/referencia-parada.png` }).catch(() => {});
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  check(errores.length === 0, `la serie de referencia: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
  await ctx.close();
}

// Suelto: node test/e2e-referencia.mjs [puerto] (con dist/ ya construido)
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const puerto = Number(process.argv[2]) || 4174;
  const srv = await servir(new URL('../dist', import.meta.url).pathname, puerto);
  const navegador = await chromium.launch();
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  await probarReferencia({ navegador, check, base: `http://localhost:${puerto}` });
  await navegador.close(); srv.close();
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  process.exit(fallos ? 1 : 0);
}
