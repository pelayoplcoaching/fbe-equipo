// (4/12/2026, capítulo de esfuerzo, punto 20) «Pedir serie de referencia», en la demo de FBE Equipo. Lo llama e2e.test.mjs y
// se puede lanzar suelto (npm run build && node test/e2e-referencia-coach.mjs).
//   · Pelayo, en el editor de Ana: el botón «Pedir serie de referencia» en un ejercicio que vale para una (ni básico ni
//     por tiempo) deja la frase en su nota; otro toque la quita;
//   · Ana, en su sesión: la tarjeta de siempre, que empieza por «Tu coach te pide una serie de referencia.»; «Vale», hace
//     la última serie con más repeticiones y lee el resultado, sin que la app le proponga subir;
//   · Pelayo, en la revisión semanal: «Serie de referencia en…» con lo que haría el motor;
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarReferenciaCoach({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  let p = null;
  const hay = async (loc, n, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await loc.count() === n) return true; await p.waitForTimeout(100); } return (await loc.count()) === n; };
  const hasta = async (fn, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(120); } return !!(await fn().catch(() => false)); };
  const foto = async (nombre) => { if (capturas) await p.screenshot({ path: `${capturas}/${nombre}.png` }); };
  async function revisar(paso) {
    const vista = p.viewportSize()?.width || 1280;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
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
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { await b.click(); hecho = true; break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
    }
  };
  async function abrir(ctx) {
    p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Pelayo/ }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos();
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: /Programa/ }).first().click();
    await p.locator('.semanas-tabs').waitFor();
    await p.locator('section.editor-sesion').first().waitFor();
  }
  const sesion = () => p.locator('section.editor-sesion').first();
  const filas = () => sesion().locator('table.tabla-pauta > tbody > tr[data-fila]');
  const fila = (i) => filas().nth(i);
  const nombreDe = async (i) => (await fila(i).locator('.btn-ejercicio').textContent()).trim();
  const guardado = () => hasta(async () => (await p.locator('.guardado').first().textContent()).trim() === 'Guardado');
  const deshacer = () => p.getByRole('button', { name: 'Deshacer', exact: true });
  const kg = (i) => fila(i).locator('td[data-col="Kilos"] input');

  const sesiones = () => p.locator('section.editor-sesion');
  const menu = (loc, valor) => loc.selectOption(valor);
  const mas = (i) => fila(i).locator('select.mas-ejercicio');
  const semanaTab = (n) => p.locator('.semanas-tabs button', { hasText: new RegExp(`^S${n}`) }).first();
  const rehacer = () => p.getByRole('button', { name: 'Rehacer', exact: true });

  const TITULO = 'Tu serie de referencia';
  const MARCA = 'Serie de referencia en la última serie.';
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  try {
    // ---------------------------------------------------------------- el coach la pide en el editor
    p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Pelayo/ }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos();
    // (que pueda hacerlas no dependa de su cuestionario de la demo: su coach se lo activa, como en su ficha)
    await p.waitForFunction(() => !!window.__fbeDemo, null, { timeout: 15000 });
    await p.evaluate(async () => { const d = window.__fbeDemo; const ana = (await d.select('atletas', {})).find((a) => /Ana López/.test(a.nombre)); await d.upsert('referencia_permisos', [{ atleta_id: ana.id, permitido: true }], 'atleta_id'); });
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: /Programa/ }).first().click();
    await p.locator('.semanas-tabs').waitFor();
    await p.locator('section.editor-sesion').first().waitFor();
    const botones = sesion().locator('button[data-pedir-referencia]');
    const hayBoton = await hasta(async () => (await botones.count()) >= 1);
    const total = await filas().count();
    const nombres = [];
    for (let i = 0; i < total; i++) nombres.push(await nombreDe(i));
    const conBoton = [];
    for (let i = 0; i < total; i++) if (await fila(i).locator('button[data-pedir-referencia]').count()) conBoton.push(i);
    const basicos = nombres.map((n, i) => (/sentadilla|press banca|peso muerto|press militar|dominadas/i.test(n) && !/máquina|maquina|mancuerna|goblet|rumano/i.test(n) ? i : -1)).filter((i) => i >= 0);
    check(hayBoton && conBoton.length >= 1 && basicos.every((i) => !conBoton.includes(i)), `«Pedir serie de referencia» sale en los ejercicios que valen para una (${conBoton.map((i) => nombres[i]).join(', ')}) y no en los básicos`);
    if (!conBoton.length) throw new Error(`ningún ejercicio de la primera sesión vale para una serie de referencia: ${nombres.join(', ')}`);
    const i0 = conBoton[0];
    const boton = fila(i0).locator('button[data-pedir-referencia]');
    const nota = (i) => fila(i).locator('input[aria-label="Nota para el atleta"]');
    const notaAntes = (await nota(i0).count()) ? await nota(i0).inputValue() : '';
    check((await boton.textContent()).trim() === 'Pedir serie de referencia' && await boton.getAttribute('aria-pressed') === 'false', 'con su nombre aprobado, sin pedir todavía');
    await boton.click();
    await guardado();
    check(await hasta(async () => (await nota(i0).inputValue().catch(() => '')) === [notaAntes, MARCA].filter(Boolean).join(' ') && (await boton.getAttribute('aria-pressed')) === 'true' && (await boton.textContent()).trim() === 'Serie de referencia pedida'),
      `un toque la deja pedida en la nota de ${nombres[i0]}`);
    await boton.scrollIntoViewIfNeeded();
    await revisar('pedir serie de referencia');
    await boton.click();
    await guardado();
    check(await hasta(async () => ((await nota(i0).count()) ? await nota(i0).inputValue() : '') === notaAntes && (await boton.getAttribute('aria-pressed')) === 'false'), 'y otro toque la quita, dejando la nota como estaba');

    // ---------------------------------------------------------------- se le pide (como su coach) en un ejercicio de cada sesión de su semana
    const puesta = await p.evaluate(async (marca) => {
      const d = window.__fbeDemo;
      const ana = (await d.select('atletas', {})).find((a) => /Ana López/.test(a.nombre));
      const bloques = (await d.select('bloques', { eq: { atleta_id: ana.id } })).filter((b) => !b.es_plantilla && b.estado === 'activo');
      const hoy = new Date().toISOString().slice(0, 10);
      const semanas = (await d.select('semanas', {})).filter((w) => bloques.some((b) => b.id === w.bloque_id) && w.programacion === 'programada' && String(w.fecha_inicio || '').slice(0, 10) <= hoy)
        .sort((a, b) => String(b.fecha_inicio).localeCompare(String(a.fecha_inicio)));
      if (!semanas.length) return { error: 'Ana no tiene semana publicada' };
      const sesiones = await d.select('sesiones', { eq: { semana_id: semanas[0].id } });
      const ejercicios = await d.select('ejercicios', {});
      const nombres = [];
      for (const s of sesiones) {
        const pautas = (await d.select('sesion_ejercicios', { eq: { sesion_id: s.id } })).sort((a, b) => a.orden - b.orden);
        const x = pautas.find((q) => { const e = ejercicios.find((y) => y.id === q.ejercicio_id) || {}; const t = Array.isArray(e.tipo) ? e.tipo : []; return t.length && !t.includes('basico') && !e.por_tiempo && q.series >= 2 && !/sentadilla|peso muerto|press (de )?banca|press militar|dominadas?|fondos|hip thrust con barra|zancadas?|b[uú]lgara/i.test(e.nombre || ''); });
        if (!x) continue;
        await d.update('sesion_ejercicios', { notas_coach: [String(x.notas_coach || '').replace(marca, '').trim(), marca].filter(Boolean).join(' ') }, { eq: { id: x.id } });
        nombres.push(ejercicios.find((y) => y.id === x.ejercicio_id).nombre);
      }
      // (decisión E) lo que marcó en su cuestionario puede dejarla sin series de referencia: su coach se la activa en su ficha
      const c = (await d.select('cuestionarios', { eq: { atleta_id: ana.id } }))[0] || null;
      await d.delete('referencia_permisos', { eq: { atleta_id: ana.id } }).catch(() => {});
      await d.insert('referencia_permisos', [{ atleta_id: ana.id, permitido: true }]);
      return { atletaId: ana.id, nombres, cuestionario: c ? { otras: c.otras || null, resultado: c.resultado || null } : null };
    }, MARCA);
    if (puesta.error) throw new Error(puesta.error);
    // la demo guarda en el navegador un momento después: se espera a que estén todas antes de recargar
    await hasta(async () => (await p.evaluate((marca) => (JSON.parse(localStorage.getItem('fbe-demo-v2') || '{}').sesion_ejercicios || []).filter((q) => String(q.notas_coach || '').includes(marca)).length, MARCA)) >= puesta.nombres.length);
    await p.waitForTimeout(300);

    // ---------------------------------------------------------------- Ana, en su sesión
    await p.setViewportSize({ width: 390, height: 844 });
    await p.goto(`${base}/?demo`);
    if (!(await p.getByRole('heading', { name: 'Entra en tu cuenta' }).isVisible().catch(() => false))) {
      await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/-sesion$/.test(k) && /^fbe-demo/.test(k)) localStorage.removeItem(k); });
      await p.goto(`${base}/?demo`);
    }
    await p.getByRole('button', { name: /Ana/ }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.waitForTimeout(800);
    await cerrarDialogos();
    await p.getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).first().click();
    const portada = p.locator('.portada-vista');
    if (await portada.waitFor({ timeout: 8000 }).then(() => true).catch(() => false)) await portada.getByRole('button', { name: /^\s*Empezar\s*$/ }).last().click();
    await p.locator('.ejercicio').first().waitFor({ timeout: 15000 });
    if (await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).count()) await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).click();
    await cerrarDialogos();
    // el ejercicio pedido: se abre su tarjeta
    // (un mismo ejercicio puede estar en dos sesiones de la semana y pedido solo en la otra: se abre cada candidato de esta
    // sesión hasta dar con el que lleva la tarjeta)
    const candidatos = await p.evaluate((ns) => [...document.querySelectorAll('.ejercicio')].map((el, i) => (ns.some((n) => (el.querySelector('.ejercicio-cab .nombre')?.textContent || '').includes(n)) ? i : -1)).filter((i) => i >= 0), puesta.nombres);
    if (!candidatos.length) throw new Error(`en la sesión de hoy de Ana no está ninguno de los pedidos (${puesta.nombres.join(', ')})`);
    let ej = p.locator('.ejercicio').nth(candidatos[0]);
    let tarjeta = ej.locator(`section[aria-label="${TITULO}"]`);
    let sale = false;
    for (const i of candidatos) {
      ej = p.locator('.ejercicio').nth(i);
      if (!(await ej.locator('.serie').count())) { await ej.locator('.ejercicio-cab').first().click(); await ej.locator('.serie').first().waitFor({ timeout: 8000 }); }
      tarjeta = ej.locator(`section[aria-label="${TITULO}"]`);
      sale = await tarjeta.waitFor({ timeout: 6000 }).then(() => true).catch(() => false);
      if (sale) break;
    }
    const tT = sale ? (await tarjeta.innerText()).replace(/\s+/g, ' ') : '';
    check(sale && /Tu coach te pide una serie de referencia\. Hoy, en la última serie de /.test(tT) && await tarjeta.getByRole('button', { name: 'Vale', exact: true }).count() === 1 && await tarjeta.getByRole('button', { name: 'Hoy no', exact: true }).count() === 1,
      `Ana, en su sesión: la tarjeta «${TITULO}», que empieza por «Tu coach te pide una serie de referencia.» [${tT.slice(0, 140)}]`);
    const pistaRef = sale ? null : await p.evaluate(async (marca) => {
      const d = window.__fbeDemo;
      const ps = (await d.select('sesion_ejercicios', {})).filter((q) => String(q.notas_coach || '').includes(marca));
      const ss = await d.select('sesiones', {}); const es = await d.select('ejercicios', {});
      return { marcadas: ps.map((q) => `${ss.find((s) => s.id === q.sesion_id)?.nombre}/${es.find((e) => e.id === q.ejercicio_id)?.nombre}/${q.series}/${JSON.stringify(es.find((e) => e.id === q.ejercicio_id)?.tipo)}`), enPantalla: [...document.querySelectorAll('.ejercicio-cab .nombre')].map((e) => e.textContent.trim()), titulo: document.querySelector('h1, h2')?.textContent || '', permisos: await d.select('referencia_permisos', {}), claves: Object.keys(localStorage).filter((k) => /referencia/.test(k)) };
    }, MARCA);
    if (!sale) throw new Error(`la tarjeta de la serie de referencia no sale en la sesión de Ana [${JSON.stringify(pistaRef)} · su cuestionario: ${JSON.stringify(puesta.cuestionario)} · pedidos: ${puesta.nombres.join(', ')} · en pantalla: ${((await ej.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 200)}]`);
    await tarjeta.scrollIntoViewIfNeeded();
    await revisar('la tarjeta, pedida por su coach');
    await tarjeta.getByRole('button', { name: 'Vale', exact: true }).click();
    await ej.locator('.nota-coach', { hasText: 'En la última serie, haz tus repeticiones y sigue' }).waitFor({ timeout: 8000 });
    const teclado = p.locator('.teclado-serie');
    const despejar = async () => {
      const t = p.locator('.temporizador');
      if (await t.count()) { await t.getByRole('button', { name: /^(Saltar|Cerrar)$/ }).first().click({ timeout: 4000 }).catch(() => {}); await t.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}); }
      if (await teclado.count()) { await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {}); await teclado.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}); }
      await p.locator('.toast').waitFor({ state: 'detached', timeout: 9000 }).catch(() => {});
    };
    const series = await ej.locator('.serie[data-n]').count();
    for (let n = 1; n <= series; n++) {
      await despejar();
      await ej.locator(`.serie[data-n="${n}"]`).scrollIntoViewIfNeeded();
      const kgC = ej.getByLabel(new RegExp(`^(Kilos|Libras)[^·]* de la serie ${n}`)).first();
      if (await kgC.count() && !(await kgC.inputValue())) await kgC.fill('20');
      await ej.getByLabel(`Repeticiones de la serie ${n}`).fill(n < series ? '10' : '15');
      if (await teclado.count()) await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {});
      await ej.getByRole('button', { name: `Marcar la serie ${n} como hecha` }).click();
      if (n < series) await ej.getByRole('button', { name: `Quitar la serie ${n}` }).waitFor({ timeout: 8000 });
    }
    const res = p.getByRole('dialog', { name: /Te quedas algo corto|Te sobraban muchas más|Calculas bien|Vas más justo/ });
    const conRes = await res.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
    const tR = conRes ? (await res.innerText()).replace(/\s+/g, ' ') : '';
    check(conRes && /te sobraban 5, no [\d,]+\. Tu coach lo verá en su revisión\./.test(tR) && await res.getByRole('button', { name: 'Subir', exact: true }).count() === 0 && await res.getByRole('button', { name: 'Vale', exact: true }).count() === 1,
      `al acabar la última serie con cinco más, el resultado se lo dice y lo deja en manos de su coach, sin «Subir» [${tR.slice(0, 160)}]`);
    if (conRes) { await revisar('el resultado, con coach'); await res.getByRole('button', { name: 'Vale', exact: true }).click(); }
    const filaRef = await p.evaluate(async (id) => (await window.__fbeDemo.select('series_referencia', { eq: { atleta_id: id } })).find((x) => x.origen === 'app') || null, puesta.atletaId);
    check(filaRef && Number(filaRef.real) === 5 && Number(filaRef.hechas) === 15 && Number(filaRef.usuales) === 10, `queda apuntada como una serie de referencia suya (${JSON.stringify(filaRef && { usuales: filaRef.usuales, hechas: filaRef.hechas, dicho: filaRef.dicho, real: filaRef.real })})`);
    check(await ej.locator(`section[aria-label="${TITULO}"]`).count() === 0, 'y, hecha, la tarjeta no vuelve');

    // ---------------------------------------------------------------- su coach, en la revisión semanal
    await p.setViewportSize({ width: 1280, height: 900 });
    await p.goto(`${base}/?demo`);
    if (!(await p.getByRole('heading', { name: 'Entra en tu cuenta' }).isVisible().catch(() => false))) {
      await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/-sesion$/.test(k) && /^fbe-demo/.test(k)) localStorage.removeItem(k); });
      await p.goto(`${base}/?demo`);
    }
    await p.getByRole('button', { name: /Pelayo/ }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await cerrarDialogos();
    await irASeccion(p, 'Revisión semanal');
    await p.locator('.revision-fila').first().waitFor();
    const anaFila = p.locator('.revision-lista > .revision-fila', { hasText: 'Ana López' }).first();
    await anaFila.getByRole('button', { name: 'Ver su semana aquí' }).click();
    await anaFila.locator('.rev-detalle').waitFor();
    const linea = anaFila.locator('[data-rev-referencia]').first();
    const llega = await linea.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
    const tL = llega ? (await linea.textContent()).trim() : '';
    check(llega && /^Serie de referencia en .+: apuntaba que le sobraban [\d,]+ y le sobraban 5\. (El motor subiría un salto|El motor recalcularía el peso)\.$/.test(tL), `a su coach le llega en la revisión, con lo que haría el motor: «${tL}»`);
    if (llega) await linea.scrollIntoViewIfNeeded();
    await revisar('la serie de referencia en Revisar');
    await ctx.close();
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
    await ctx.close().catch(() => {});
  }
  check(errores.length === 0, `pedir una serie de referencia: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4181);
  const navegador = await chromium.launch();
  console.log('Pedir serie de referencia');
  await probarReferenciaCoach({ navegador, check, base: 'http://localhost:4181' });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
