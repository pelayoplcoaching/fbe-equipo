// (114) La segunda tanda de la comunidad, en la demo, a tamaño de móvil. Lo llama e2e.test.mjs.
//   · Lucía: el saludo, los filtros con su icono y el muro por días; copia el enlace de una publicación de Rubén y, al abrirlo,
//     la app va a Equipo y la resalta; silencia a Rubén (sin bloquearle) y se lo quita en los ajustes, donde también oculta la
//     charla y ve «Un resumen al día»; en los comentarios, comenta, edita lo suyo, reacciona con el abanico y fija uno de su
//     publicación; propone un reto; mira el calendario del equipo;
//   · el coach: destaca lo de Lucía y ve la participación por semanas;
//   · Lucía, al volver: lo destacado arriba del muro, con su cinta; y en oscuro, el cielo de noche;
//   · sin fallos de accesibilidad en lo nuevo, y sin que nada se salga de la pantalla.
//   Suelta:  npm run build && FBE_PARTES=<n> node test/e2e.test.mjs
import { createRequire } from 'node:module';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarComunidad114({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true,
    permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  async function revisar(paso) {
    const vista = p.viewportSize()?.width || 390;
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
  const irAEquipo = async () => {
    await irASeccion(p, 'Equipo');
    await p.locator('.post').first().waitFor();
    await p.waitForTimeout(800);
    await cerrarDialogos();
  };
  const toast = (texto) => p.locator('.toast', { hasText: texto }).first().waitFor();
  const post = (texto) => p.locator('article.post', { hasText: texto }).first();
  const deAutor = (nombre) => p.locator(`article.post[aria-label$="de ${nombre}"]`).first();
  const opciones = async (texto, autor = null) => {
    await (autor ? deAutor(autor) : post(texto)).getByRole('button', { name: 'Opciones de la publicación' }).click();
    const h = p.getByRole('dialog', { name: 'Publicación' });
    await h.waitFor();
    return h;
  };

  try {
    await p.goto(`${base}/?demo`);
    await entrarComo('Lucía');
    await irAEquipo();

    // ---------------- Belleza 45, 37 y 1: el saludo, los filtros con su icono y el muro por días
    const saludo = (await p.locator('.eq-saludo').textContent()).trim();
    check(/^(Buenos días|Buenas tardes|Buenas noches),/.test(saludo), `(belleza 45) arriba, el saludo según la hora («${saludo.slice(0, 30)}…»)`);
    const iconos = p.locator('.filtros-muro .fm-ico');
    const [an, al] = await iconos.first().evaluate((el) => { const r = el.getBoundingClientRect(); return [r.width, r.height]; });
    check(await iconos.count() >= 3 && an >= 12 && Math.abs(an - al) < 0.5, `(belleza 37) los filtros, con su icono (${await iconos.count()}, de ${an} px)`);
    check(await p.locator('.muro-dia').count() >= 1, '(belleza 1) el muro, separado por días');
    await revisar('muro-114');

    // ---------------- Publica algo (para destacarlo y fijar un comentario después)
    await p.locator('#eq-texto').click();
    await p.locator('#eq-texto').fill('Hoy, pierna y a casa');
    await p.locator('form.compositor').getByRole('button', { name: 'Publicar', exact: true }).click();
    await toast('Publicado en el equipo');

    // ---------------- 2. Copiar el enlace de una publicación de Rubén y llegar por él
    let h = await opciones(null, 'Rubén M.');
    await h.getByRole('button', { name: 'Copiar el enlace' }).click();
    await toast('Enlace copiado');
    const enlace = await p.evaluate(() => navigator.clipboard.readText());
    const id = /#equipo\/([0-9a-f-]{36})$/.exec(enlace)?.[1];
    check(!!id, `(2) copia el enlace de la publicación (…${enlace.slice(-45)})`);
    await p.locator('.tab', { hasText: 'Hoy' }).first().click();
    await p.waitForTimeout(500);
    await p.evaluate((x) => { location.hash = x; }, `#equipo/${id}`);
    await p.locator(`article.post.post-resaltada[data-post-id="${id}"]`).waitFor({ timeout: 8000 });
    check(true, '(2 y belleza 12) al abrir el enlace, la app va a Equipo y la resalta');
    check(await p.evaluate(() => location.hash) === '#equipo', 'y la dirección vuelve a «#equipo» (así el siguiente enlace también llega)');
    await cerrarDialogos();

    // ---------------- 3. Silenciar a Rubén (sin bloquearle)
    h = await opciones(null, 'Rubén M.');
    await h.getByRole('button', { name: 'Silenciar a Rubén M.' }).click();
    const hs = p.getByRole('dialog', { name: 'Silenciar a Rubén M.' });
    await hs.waitFor();
    await revisar('silenciar-114');
    await hs.getByRole('button', { name: 'Silenciar', exact: true }).click();
    await toast('Ya no verás lo que publica Rubén M.');
    await p.waitForTimeout(800);
    check(await p.locator('article.post[aria-label$="de Rubén M."]').count() === 0, '(3) silencia a Rubén: deja de ver lo suyo');

    // ---------------- Los ajustes: 1 (lo que ves), las personas silenciadas y 17 (el resumen diario)
    await p.getByRole('button', { name: 'Ajustes de la comunidad' }).click();
    const aj = p.getByRole('dialog', { name: 'Ajustes de la comunidad' });
    await aj.locator('.lo-que-ves').waitFor();
    check(await aj.getByRole('radio', { name: /Un resumen al día/ }).waitFor({ timeout: 6000 }).then(() => true, () => false), '(17) entre los avisos, «Un resumen al día»');
    const charla = aj.locator('.lqv-tema', { hasText: 'Charla' });
    await charla.click();
    await toast('Ya no ves «Charla» en el muro');
    check(await charla.getAttribute('aria-pressed') === 'true', '(1) oculta la charla del muro');
    await revisar('ajustes-114');
    await aj.getByRole('button', { name: 'Quitar el silencio' }).first().click();
    await toast('Vuelves a ver lo que publica Rubén M.');
    await charla.click();
    await toast('Vuelves a ver «Charla»');
    await cerrarDialogos();
    await p.waitForTimeout(800);
    check(await p.locator('article.post[aria-label$="de Rubén M."]').count() > 0, 'le quita el silencio y vuelve a ver la charla: Rubén vuelve al muro');

    // ---------------- 4, 6 y 7 (y belleza 13-22): los comentarios de su publicación
    await post('Hoy, pierna y a casa').locator('.post-comentar').click();
    const hc = p.getByRole('dialog', { name: 'Comentarios' });
    await hc.waitFor();
    check(await hc.locator('.post-mini').count() === 1, '(belleza 16) la publicación, en pequeño arriba de la hoja');
    await hc.locator('#eq-comentario').fill('Mañana, espalda');
    await hc.getByRole('button', { name: 'Comentar', exact: true }).click();
    const mio = hc.locator('.comentario-equipo', { hasText: 'Mañana, espalda' });
    await mio.waitFor();
    await mio.getByRole('button', { name: /^Editar tu comentario/ }).click();
    await hc.locator('form.hc-editar textarea').fill('Mañana, espalda y bíceps');
    await hc.locator('form.hc-editar').getByRole('button', { name: /Guardar/ }).click();
    await toast('Comentario editado');
    await hc.locator('.comentario-equipo', { hasText: 'Mañana, espalda y bíceps' }).waitFor();
    check(true, '(4) edita su comentario en sus 15 minutos');
    const editado = hc.locator('.comentario-equipo', { hasText: 'Mañana, espalda y bíceps' });
    await editado.getByRole('button', { name: 'Más reacciones' }).click();
    const abanico = editado.locator('.abanico-caja');
    await abanico.locator('.abanico-op').first().waitFor();   // (la caja no ocupa nada: los botones salen alrededor)
    const sitios = await abanico.locator('.abanico-op').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)}`; }));
    check(sitios.length === 4 && new Set(sitios).size === 4, `(6 y belleza 20) el abanico con las cuatro reacciones, cada una en su sitio (${sitios.join(' ')})`);
    await revisar('comentarios-abanico-114');
    await abanico.getByRole('button', { name: 'Fuego' }).click();
    await editado.getByRole('button', { name: /^Fuego: 1/ }).waitFor();
    check(true, '(6) reacciona con 🔥 a un comentario');
    await editado.getByRole('button', { name: /^Fijar arriba el comentario/ }).click();
    await toast('Fijado arriba del hilo');
    await hc.locator('.hc-fijado').waitFor();
    check(true, '(7) fija el comentario arriba del hilo (es su publicación)');
    await revisar('comentarios-114');
    await cerrarDialogos();

    // ---------------- 12. Proponer un reto
    await p.getByRole('tab', { name: 'Retos' }).click();
    await p.getByRole('button', { name: 'Proponer un reto' }).click();
    const hr = p.getByRole('dialog', { name: 'Proponer un reto' });
    await hr.getByLabel('Título').fill('Cien sentadillas');
    await revisar('proponer-reto-114');
    await hr.getByRole('button', { name: 'Enviar la propuesta' }).click();
    await toast('Propuesta enviada');
    await p.locator('.pr-pendiente').waitFor();
    check((await p.locator('.pr-pendiente').textContent()).includes('Cien sentadillas'), '(12) propone un reto: espera al coach');

    // ---------------- 11. El calendario del equipo
    await p.getByRole('tab', { name: 'Muro' }).click();
    await p.locator('.post').first().waitFor();
    const prox = p.locator('details[data-plegable-eq="proximos"]');
    if (!(await prox.getAttribute('open').catch(() => null) != null)) await prox.locator('summary').click();
    const cal = prox.getByRole('button', { name: 'Ver el calendario del equipo' });
    await cal.waitFor();
    await cal.click();
    const hcal = p.getByRole('dialog', { name: 'Calendario del equipo' });
    await hcal.locator('.ceq-tabla').waitFor();
    check(await hcal.locator('.ceq-tabla th').count() === 7 && await hcal.locator('.ceq-dia.hoy').count() === 1, '(11) el calendario del equipo, de lunes a domingo, con hoy marcado');
    await revisar('calendario-114');
    await cerrarDialogos();

    // ---------------- El coach: 15 (destacar) y belleza 44 (la participación por semanas)
    await entrarComo('Pelayo');
    await irAEquipo();
    h = await opciones('Hoy, pierna y a casa');
    await h.getByRole('button', { name: 'Destacar hoy arriba del muro' }).click();
    await toast('Destacada hoy arriba del muro');
    check(true, '(15) el coach destaca lo de Lucía');
    await p.getByRole('tab', { name: 'Panel' }).click();
    await p.locator('section.part-panel').waitFor();
    if (await p.locator('.pc-grafica').count()) check(await p.locator('.pc-grafica .pcg-col').count() >= 2, '(belleza 44) la participación, en barras por semanas');
    await revisar('panel-114');

    // ---------------- Lucía vuelve: lo destacado, arriba; y en oscuro, el cielo de noche
    await entrarComo('Lucía');
    await irAEquipo();
    const primera = p.locator('article.post').first();
    check((await primera.textContent()).includes('Hoy, pierna y a casa') && await primera.locator('.post-destacada-cinta').isVisible(), '(15) lo destacado, arriba del muro con su cinta');
    await p.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await p.waitForTimeout(300);
    check(/radial-gradient/.test(await p.locator('.muro-cielo').evaluate((el) => getComputedStyle(el).backgroundImage)), '(belleza 47) en oscuro, el fondo con un cielo de noche');
    await revisar('muro-oscuro-114');
    await p.emulateMedia({ colorScheme: null, reducedMotion: null });
    check(errores.length === 0, `sin errores ${JSON.stringify(errores.slice(0, 6))}`);
  } finally {
    await ctx.close();
  }
}
