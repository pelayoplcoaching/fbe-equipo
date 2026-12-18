// (3/12/2026, migración 123, el árbol) En la demo de FBE Esencial, a tamaño de móvil y con el reloj del navegador puesto
// trece semanas atrás, para poder vivir varias semanas seguidas. Lo llama e2e.test.mjs y se puede lanzar suelto
// (node test/e2e-arbol.mjs [puerto], con dist/ ya construido).
//   · Tomás repite lo mismo semana tras semana (se apunta por debajo, como si lo hubiera hecho) y cada lunes la app le
//     prepara sola la semana siguiente;
//   · cuando se atasca, su revisión trae «El siguiente paso en…» con la frase de bajar despacio y sus dos salidas: «Vale»
//     (se queda vista) y «Prefiero cambiarlo» (le ofrece el cambio, o le dice dónde probarlo);
//   · en la sesión, esos ejercicios llevan la nota de bajar en tres segundos;
//   · sin fallos de accesibilidad ni nada que se salga de la pantalla (también en oscuro).
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const DIA = 864e5;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const mas = (fecha, n) => iso(Date.parse(`${fecha}T12:00:00Z`) + n * DIA);
const alas = (fecha) => new Date(`${fecha}T10:30:00Z`);

export async function probarArbol({ navegador, check, base = 'http://localhost:4174' }) {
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
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[role=dialog] img, [role=dialog] .btn, section[data-paso] *, section[aria-label="Un ejercicio atascado"] *, [data-arbol-lento]')]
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
  // (belleza 306) «Leer mi revisión» abre antes la historia de tres tarjetas: se pasa hasta «Leer entera»
  const pasarHistoria = async () => {
    const h = p.locator('.historia-rev');
    for (let k = 0; k < 20; k++) {
      if (await p.locator('[aria-modal="true"] .ayu-rev-t').count()) return;
      if (await h.count()) {
        const entera = h.getByRole('button', { name: /Leer entera/ });
        if (await entera.count()) await entera.click().catch(() => {});
        else if (await h.locator('.historia-pantalla h2').count()) await h.locator('.historia-zona.siguiente').click().catch(() => {});
      }
      await p.waitForTimeout(400);
    }
  };
  // Su última semana y lo que el árbol recuerda de él
  const ahora = () => p.evaluate(async () => {
    const d = window.__fbeDemo;
    const yo = (await d.select('atletas', {})).find((x) => /Tomás/.test(x.nombre));
    const bloques = (await d.select('bloques', { eq: { atleta_id: yo.id } })).filter((b) => !b.es_plantilla);
    const semanas = (await d.select('semanas', {})).filter((w) => bloques.some((b) => b.id === w.bloque_id) && w.fecha_inicio)
      .sort((x, y) => String(y.fecha_inicio).localeCompare(String(x.fecha_inicio)));
    const arbol = await d.select('esencial_arbol', { eq: { atleta_id: yo.id } }).catch(() => []);
    return { id: semanas[0].id, inicio: String(semanas[0].fecha_inicio).slice(0, 10), peldanos: arbol.map((x) => x.valor?.peldano).sort().join('') };
  });
  // Apunta su semana entera: siempre los mismos kilos y repeticiones (los de la primera vez), sin margen
  const hacer = (semanaId, fecha, fijos) => p.evaluate(async ({ semanaId, fecha, fijos }) => {
    const d = window.__fbeDemo;
    const yo = (await d.select('atletas', {})).find((x) => /Tomás/.test(x.nombre));
    const sesiones = await d.select('sesiones', { eq: { semana_id: semanaId } });
    const pautas = await d.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((s) => s.id) } });
    const ejercicios = await d.select('ejercicios', {});
    for (const x of pautas) {
      const e = ejercicios.find((y) => y.id === x.ejercicio_id) || {};
      if (!(x.ejercicio_id in fijos)) fijos[x.ejercicio_id] = { kg: e.por_tiempo ? null : Number(x.carga_sugerida_kg) || 20, reps: e.por_tiempo ? 30 : x.reps_min || 8, rpe: e.por_tiempo ? null : 10 };
      const f = fijos[x.ejercicio_id];
      for (let n = 1; n <= x.series; n++) {
        await d.upsert('series', [{ sesion_ejercicio_id: x.id, numero: n, kg: f.kg, reps: f.reps, rpe: f.rpe, rir: null, nota: null, sustituto_id: null, atleta_id: yo.id, registrada_en: new Date().toISOString() }], 'sesion_ejercicio_id,numero');
      }
    }
    for (const s of sesiones) await d.update('sesiones', { completada: true, fecha_realizada: fecha }, { eq: { id: s.id } });
    return fijos;
  }, { semanaId, fecha, fijos });

  try {
    // Trece semanas atrás, en miércoles
    let t0 = mas(iso(Date.now()), -91);
    t0 = mas(t0, 3 - new Date(`${t0}T12:00:00Z`).getUTCDay());
    await p.clock.setFixedTime(alas(t0));
    await entrar(/Tomás/);
    let fijos = {};
    let ult = await ahora();
    let vueltas = 0;
    for (; vueltas < 8 && !/1/.test(ult.peldanos); vueltas++) {
      const martes = mas(ult.inicio, 1), lunes = mas(ult.inicio, 7);
      await p.clock.setFixedTime(alas(martes));
      fijos = await hacer(ult.id, martes, fijos);
      await p.clock.setFixedTime(alas(lunes));
      await p.waitForTimeout(500);
      await p.goto(`${base}/?demo=esencial`);
      await p.locator('nav.tabs').waitFor({ timeout: 30000 });
      let nueva = null;
      for (let i = 0; i < 60 && !nueva; i++) { await p.waitForTimeout(500); const u = await ahora(); if (u.inicio === lunes) nueva = u; }
      if (!nueva) throw new Error(`la semana del ${lunes} no se ha preparado sola (vuelta ${vueltas + 1})`);
      ult = nueva;
    }
    check(/1/.test(ult.peldanos), `tras ${vueltas} semanas haciendo lo mismo, la app lo da por atascado y empieza por el primer peldaño [${ult.peldanos}]`);
    await p.waitForTimeout(800);
    await cerrar();

    // Su revisión de la semana
    const tarjeta = p.locator('.ayu-rev-tarjeta');
    // (si hay más avisos, van apilados y la revisión puede quedar debajo: se abre la pila)
    await tarjeta.waitFor({ state: 'attached', timeout: 15000 });
    if (!(await tarjeta.isVisible())) await p.locator('.pav-pie:not(.pav-mas) > .pav-ver[aria-expanded="false"]').first().click().catch(() => {});
    // (y si espera en «Ver N avisos más», también)
    if (!(await tarjeta.isVisible()) && await p.locator('.pav-mas > .pav-ver[aria-expanded="false"]').count()) await p.locator('.pav-mas > .pav-ver[aria-expanded="false"]').first().click();
    await tarjeta.waitFor({ timeout: 15000 });
    await tarjeta.getByRole('button', { name: 'Leer mi revisión' }).click();
    await pasarHistoria();
    const hoja = p.locator('[aria-modal="true"]').last();
    await hoja.locator('.ayu-rev-t').waitFor({ timeout: 15000 });
    const pasos = hoja.locator('section[data-paso="lento"]');
    await pasos.first().waitFor({ timeout: 8000 }).catch(() => {});
    const cuantos = await pasos.count();
    // (4/12/2026, capítulo de volumen) antes de bajar más despacio, la pregunta: ¿lo haces igual cada semana?
    const tPaso = cuantos ? await pasos.first().textContent() : '';
    // (v0.330.1, 16/12/2026) con la serie de referencia encendida, el ejercicio del que hay dudas sobre su esfuerzo (aquí, la
    // prensa) no entra aún en el árbol: primero, su serie de referencia (como mucho dos semanas esperándola)
    const ref = hoja.locator('section[data-paso="referencia"]');
    const nRef = await ref.count();
    const tRef = nRef ? (await ref.first().textContent()) || '' : '';
    check(nRef >= 1 && /El siguiente paso en /.test(tRef) && /Antes de darlo por atascado, vamos a comprobar cuánto te sobra: hoy, serie de referencia en /.test(tRef) && (await ref.first().getByRole('button', { name: 'Vale', exact: true }).count()) === 1,
      `con dudas sobre su esfuerzo, antes del árbol, su serie de referencia [${nRef} · ${tRef.slice(0, 110)}]`);
    check(cuantos >= 1 && cuantos + nRef >= 2 && /El siguiente paso en /.test(tPaso) && /Antes de añadir trabajo: ¿haces .+ igual cada semana, con el mismo recorrido y sin impulso\?/.test(tPaso)
      && (await pasos.first().getByRole('button', { name: 'Sí, siempre igual', exact: true }).count()) === 1 && (await pasos.first().getByRole('button', { name: 'No siempre', exact: true }).count()) === 1,
      `su revisión trae «El siguiente paso en…» por cada ejercicio atascado y, antes de nada, le pregunta si lo hace siempre igual [${cuantos} · ${tPaso.slice(0, 110)}]`);
    await pasos.first().scrollIntoViewIfNeeded();
    await revisar('la revisión con la pregunta de la técnica');
    // (4/12/2026, capítulo de distribución y frecuencia) las cuatro luces de la semana, con su frase
    {
      const luces = hoja.locator('[data-luces]');
      const hay = await luces.waitFor({ state: 'attached', timeout: 8000 }).then(() => true).catch(() => false);
      const chips = hay ? await luces.locator('[data-luz]').evaluateAll((l) => l.map((e) => e.getAttribute('data-luz'))) : [];
      const frase = hay ? ((await luces.locator('[data-luces-frase]').textContent()) || '').trim() : '';
      check(hay && chips.join() === 'constancia,recuperacion,esfuerzo,series' && frase.length > 10, `y las cuatro luces de la semana (constancia, recuperación, esfuerzo y series), con una frase [${chips.join()} · ${frase.slice(0, 90)}]`);
      if (hay) { await luces.scrollIntoViewIfNeeded(); await revisar('las cuatro luces de la semana'); await pasos.first().scrollIntoViewIfNeeded(); }
    }
    if (cuantos >= 3) {
      await pasos.nth(2).getByRole('button', { name: 'Sí, siempre igual', exact: true }).click();
      const sabe = pasos.nth(2).locator('[data-paso-sabe]');
      const dicho = await sabe.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      check(dicho && (await sabe.textContent()) === 'Bien: entonces sigue como siempre. Si la semana que viene sigue igual, toca el siguiente paso.' && (await pasos.nth(2).getByRole('button').count()) === 0,
        '«Sí, siempre igual»: ese ejercicio no baja más despacio; sigue como siempre');
      const guardado = await p.evaluate(async () => (await window.__fbeDemo.select('esencial_arbol', {})).filter((x) => String(x.clave).startsWith('tecnica:') || (String(x.clave).startsWith('atasco:') && x.valor?.sabe === true)).map((x) => x.clave.split(':')[0]).sort().join());
      check(guardado === 'atasco,tecnica', `y queda apuntado, para pasar la semana que viene al paso siguiente [${guardado}]`);
    }
    await pasos.first().getByRole('button', { name: 'No siempre', exact: true }).click();
    if (cuantos >= 2) await pasos.nth(1).getByRole('button', { name: 'No siempre', exact: true }).click();
    await pasos.first().getByRole('button', { name: 'Vale', exact: true }).waitFor({ timeout: 8000 }).catch(() => {});
    const t1 = cuantos ? await pasos.first().textContent() : '';
    check(/Llevas tres semanas igual en .+\. Estas dos semanas, mismo peso y mismas repeticiones, pero baja en tres segundos las dos últimas de cada serie\./.test(t1),
      `«No siempre»: su tarjeta, con la frase de bajar despacio [${t1.slice(0, 90)}]`);
    check((await pasos.first().getByRole('button', { name: 'Vale', exact: true }).count()) === 1 && (await pasos.first().getByRole('button', { name: 'Prefiero cambiarlo', exact: true }).count()) === 1
      && (await hoja.locator('section[aria-label="Un ejercicio atascado"]').count()) === 0, 'con sus dos salidas, y sin proponerle cambiar nada todavía');
    await pasos.first().scrollIntoViewIfNeeded();
    await revisar('la revisión con el siguiente paso');
    await p.emulateMedia({ colorScheme: 'dark' });
    await revisar('la revisión con el siguiente paso, en oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
    await pasos.first().getByRole('button', { name: 'Vale', exact: true }).click();
    await p.waitForTimeout(300);
    check((await pasos.count()) === cuantos && (await pasos.first().getByRole('button').count()) === 0, '«Vale»: la tarjeta se queda, ya sin botones');
    // (con un solo ejercicio en el árbol, porque el otro espera su serie de referencia, «Prefiero cambiarlo» se queda en
    // test/arbol.test.mjs)
    if (cuantos >= 2) {
      await pasos.nth(1).getByRole('button', { name: 'Prefiero cambiarlo', exact: true }).click();
      const cambio = hoja.locator('section[aria-label="Un ejercicio atascado"]');
      const sale = await cambio.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
      const t2 = sale ? await cambio.textContent() : '';
      check(sale && (await pasos.count()) === cuantos - 1 && /tres semanas igual/.test(t2) && (/Cambiar por /.test(t2) || /Puedes probarlo en tu próxima sesión desde «Cambiar»/.test(t2)),
        `«Prefiero cambiarlo»: su tarjeta deja paso al cambio por otro del mismo movimiento (o le dice dónde probarlo) [${t2.slice(0, 140)}]`);
      await cambio.scrollIntoViewIfNeeded().catch(() => {});
      await revisar('la revisión con el cambio pedido');
    }
    await hoja.locator('.cerrar-hoja').click().catch(() => {});
    await cerrar();

    // En la sesión: la nota de bajar despacio
    await abrirSesion();
    // (v0.330.1) con un solo ejercicio en el árbol, puede no ser el primero de la sesión: se abre el suyo
    const nombreLento = (tPaso.match(/El siguiente paso en (.+?)Antes de/) || [])[1]?.trim() || '';
    if (nombreLento) {
      const ejL = p.locator('.ejercicio', { hasText: new RegExp(nombreLento.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }).first();
      if (await ejL.count() && !(await ejL.locator('.serie').count())) { await ejL.locator('summary, .ejercicio-cab, h3, h2, button').first().click().catch(() => {}); await ejL.locator('.serie').first().waitFor({ timeout: 8000 }).catch(() => {}); }
    }
    const notas = p.locator('[data-arbol-lento]');
    const hay = await notas.first().waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
    check(hay && (await notas.first().textContent()) === 'Estas dos semanas, baja en tres segundos las dos últimas repeticiones de cada serie.', `en la sesión, el ejercicio atascado lleva su nota [${hay ? await notas.count() : 0}]`);
    if (hay) await notas.first().scrollIntoViewIfNeeded();
    await revisar('la sesión con la nota de bajar despacio');
  } catch (e) {
    if (process.env.FBE_CAPTURAS) await p.screenshot({ path: `${process.env.FBE_CAPTURAS}/arbol-parado.png` }).catch(() => {});
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  check(errores.length === 0, `el árbol: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
  await ctx.close();
}

// Suelto: node test/e2e-arbol.mjs [puerto] (con dist/ ya construido)
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const puerto = Number(process.argv[2]) || 4174;
  const srv = await servir(new URL('../dist', import.meta.url).pathname, puerto);
  const navegador = await chromium.launch();
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  await probarArbol({ navegador, check, base: `http://localhost:${puerto}` });
  await navegador.close(); srv.close();
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  process.exit(fallos ? 1 : 0);
}
