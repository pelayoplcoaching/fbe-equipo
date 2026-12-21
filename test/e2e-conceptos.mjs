// (3/12/2026, 119) «Entrenar con cabeza», en la demo, a tamaño de móvil. Lo llama e2e.test.mjs.
//   · Ana (FBE Equipo, ya estaba antes): en Hoy, el aviso de una vez «Nuevo en Aprende»; «Verlas» la lleva a Aprende, donde
//     la estantería tiene las 26 fichas; abre el marco (con su etapa, «De 2 a 5 años», por su experiencia), lo marca como
//     leído y lo ve marcado; abre «Recuperarte» (la pareja de imágenes y sus 4 fuentes a PubMed);
//   · el coach: en Datos de Ana, «Entrenar con cabeza: ha leído 1 de 26»;
//   · sin fallos de accesibilidad en lo nuevo, ni nada que se salga de la pantalla (también en oscuro).
//   Suelta:  npm run build && FBE_PARTES=<n> node test/e2e.test.mjs
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarConceptos({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  async function revisar(paso) {
    if (process.env.FBE_CAPTURAS) await p.screenshot({ path: `${process.env.FBE_CAPTURAS}/${paso.replace(/[^a-z0-9áéíóúñ]+/gi, '-')}.png`, fullPage: true }).catch(() => {});
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[role=dialog] img, [role=dialog] .btn, .tarjeta-guia')]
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
    await entrarComo('Ana');
    // (21/12/2026) La demo empieza el bloque de Ana 3 semanas antes del lunes de esta semana: desde el 21/12 ya no empieza antes
    // del 30/11 (NUEVOS_DESDE) y dejaba de ser «de antes». Un bloque suyo anterior, ya acabado, como si llevara más tiempo
    // (solo si hace falta, y antes de mirar Hoy)
    await p.waitForTimeout(600);
    const masAntigua = await p.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('fbe-demo-v2') || 'null');
      const ana = d?.atletas?.find((a) => /^Ana\b/.test(a.nombre || ''));
      const suyos = (d?.bloques || []).filter((b) => b.atleta_id === ana?.id && !b.es_plantilla && b.fecha_inicio);
      if (!suyos.length || suyos.some((b) => b.fecha_inicio < '2026-11-30')) return false;
      d.bloques.push({ ...suyos[0], id: crypto.randomUUID(), numero: 0, nombre: 'Bloque de antes', fecha_inicio: '2026-11-02', fecha_fin: '2026-11-29', estado: 'finalizado' });
      localStorage.setItem('fbe-demo-v2', JSON.stringify(d));
      return true;
    });
    if (masAntigua) { await p.reload(); await p.locator('nav.tabs').waitFor(); await p.waitForTimeout(800); await cerrarDialogos(); }

    // ---------------------------------------------------------------- Hoy: el aviso de una vez
    const aviso = p.locator('section[aria-label="Nuevo en Aprende"]');
    await aviso.waitFor({ timeout: 15000 });
    check(/Entrenar con cabeza/.test(await aviso.textContent()) && await p.locator('section.conceptos-semana').count() === 0,
      'Ana (ya estaba antes): en Hoy, «Nuevo en Aprende», sin la tarjeta semanal de los nuevos');
    await revisar('el aviso de Hoy');
    await aviso.getByRole('button', { name: 'Verlas' }).click();

    // ---------------------------------------------------------------- Aprende: la estantería
    const estante = p.locator('section.estante[data-estante="cabeza-fbe"]');
    await estante.waitFor({ timeout: 15000 });
    check(await estante.locator('.tarjeta-guia').count() === 26 && await estante.locator(".tarjeta-guia img").count() === 26,
      '«Verlas» la lleva a Aprende: la estantería con las 26 fichas, cada una con su portada');
    await revisar('la estantería');
    await estante.locator('.tarjeta-guia', { hasText: 'Lo que más pesa en tu progreso' }).click();
    let hoja = p.getByRole('dialog', { name: 'Lo que más pesa en tu progreso' });
    await hoja.waitFor();
    check(await hoja.locator('ol > li').count() >= 5 && /De 2 a 5 años/.test(await hoja.textContent()) && await hoja.locator('a[href^="https://pubmed.ncbi.nlm.nih.gov/"]').count() === 3,
      'el marco: lo que más pesa, de más a menos, y su etapa (De 2 a 5 años, por su experiencia), con sus fuentes en PubMed');
    await revisar('el marco');
    await hoja.getByRole('button', { name: 'Marcar como leída' }).click();
    await hoja.waitFor({ state: 'detached' });
    await estante.locator('.tarjeta-guia', { hasText: 'Lo que más pesa en tu progreso' }).locator('.lec-chip').waitFor({ timeout: 8000 });
    check(/1 de 26 leídas/.test(await estante.locator('.estante-cab').textContent()), 'la marca como leída: «Leída» en su tarjeta y «1 de 26 leídas»');
    await estante.locator('.tarjeta-guia', { hasText: 'Recuperarte' }).click();
    hoja = p.getByRole('dialog', { name: 'Recuperarte' });
    await hoja.waitFor();
    check(await hoja.locator('.concepto-pareja').count() === 2 && await hoja.locator('a[href^="https://pubmed.ncbi.nlm.nih.gov/"]').count() === 4 && /49 ensayos/.test(await hoja.textContent()),
      '«Recuperarte»: la pareja de imágenes (el ejercicio pequeño y el grande), por qué funciona y sus 4 fuentes');
    await p.emulateMedia({ colorScheme: 'dark' });
    await revisar('una ficha, en oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
    await p.keyboard.press('Escape');
    await hoja.waitFor({ state: 'detached' });
    // (capítulo de carga y repeticiones) la ficha 20
    await estante.locator('.tarjeta-guia', { hasText: 'Qué peso y cuántas repeticiones' }).click();
    hoja = p.getByRole('dialog', { name: 'Qué peso y cuántas repeticiones' });
    await hoja.waitFor();
    const tCarga = await hoja.textContent();
    check(/entre 6 y 15/.test(tCarga) && /49 hombres entrenados/.test(tCarga) && /una zona, no una diana/.test(tCarga) && /¿Tengo que saber cuál es mi máximo a una repetición\?/.test(tCarga)
      && await hoja.locator('a[href^="https://pubmed.ncbi.nlm.nih.gov/"]').count() === 4,
      '«Qué peso y cuántas repeticiones»: su idea, sus pasos, su porqué, su pregunta y sus 4 fuentes');
    check(await hoja.locator('img').count() >= 6 && (await hoja.locator('img').evaluateAll((els) => Promise.all(els.map((el) => { el.loading = 'eager'; return el.decode().then(() => el.naturalWidth > 0, () => false); })))).every(Boolean),
      'con sus imágenes, que cargan');
    await revisar('la ficha de carga y repeticiones');
    await p.keyboard.press('Escape');
    await hoja.waitFor({ state: 'detached' });
    // (capítulo de descansos entre series) la ficha 21
    await estante.locator('.tarjeta-guia', { hasText: 'Cuánto descansar entre series' }).click();
    hoja = p.getByRole('dialog', { name: 'Cuánto descansar entre series' });
    await hoja.waitFor();
    const tPausas = await hoja.textContent();
    check(/Descansar poco no hace crecer más/.test(tPausas) && /entre un 15 y un 55 %/.test(tPausas) && /El ardor y el sudor no miden nada/.test(tPausas) && /¿Y si tengo poco tiempo\?/.test(tPausas)
      && await hoja.locator('a[href^="https://pubmed.ncbi.nlm.nih.gov/"]').count() === 5,
      '«Cuánto descansar entre series»: su idea, sus pasos, su porqué, su pregunta y sus 5 fuentes');
    check(await hoja.locator('img').count() >= 6 && (await hoja.locator('img').evaluateAll((els) => Promise.all(els.map((el) => { el.loading = 'eager'; return el.decode().then(() => el.naturalWidth > 0, () => false); })))).every(Boolean),
      'con sus imágenes, que cargan');
    await revisar('la ficha de descansos entre series');
    await p.keyboard.press('Escape');
    await hoja.waitFor({ state: 'detached' });
    // (capítulo de técnicas avanzadas) la ficha 22
    await estante.locator('.tarjeta-guia', { hasText: 'Técnicas avanzadas: la guinda' }).click();
    hoja = p.getByRole('dialog', { name: 'Técnicas avanzadas: la guinda' });
    await hoja.waitFor();
    const tAvz = await hoja.textContent();
    check(/Es un extra pequeño para quien ya lleva tiempo/.test(tAvz) && /seis estudios con 142 personas/.test(tAvz) && /Una técnica por músculo y sesión/.test(tAvz) && /¿Y un poco de impulso al final\?/.test(tAvz)
      && await hoja.locator('a[href^="https://pubmed.ncbi.nlm.nih.gov/"]').count() === 3,
      '«Técnicas avanzadas: la guinda»: su idea, sus pasos, su porqué, su pregunta y sus 3 fuentes');
    check(await hoja.locator('img').count() >= 6 && (await hoja.locator('img').evaluateAll((els) => Promise.all(els.map((el) => { el.loading = 'eager'; return el.decode().then(() => el.naturalWidth > 0, () => false); })))).every(Boolean),
      'con sus imágenes, que cargan');
    await revisar('la ficha de técnicas avanzadas');
    await p.keyboard.press('Escape');
    await hoja.waitFor({ state: 'detached' });

    // ---------------------------------------------------------------- El coach
    await entrarComo('Pelayo');
    await p.locator('nav.tabs .tab', { hasText: 'Atletas' }).first().click();
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: 'Datos' }).first().click();
    const chip = p.locator('.cuestionario-coach .chip', { hasText: 'Entrenar con cabeza' });
    await chip.waitFor({ timeout: 15000 });
    check(/ha leído 1 de 26/.test(await chip.textContent()), 'el coach, en Datos de Ana: «Entrenar con cabeza: ha leído 1 de 26»');
    check(await p.locator('.cuestionario-coach h3', { hasText: 'Plantillas que encajan' }).count() === 1, 'y su ficha inicial, con las plantillas que encajan');
    await revisar('la ficha del coach');
  } finally {
    check(!errores.length, errores.length ? `sin errores: ${errores.slice(0, 6).join(' // ')}` : 'sin errores en la consola, sin desbordes y sin fallos de accesibilidad');
    await ctx.close();
  }
}
