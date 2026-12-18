// (113) La comunidad a tu medida, en la demo, a tamaño de móvil. Lo llama e2e.test.mjs.
//   · Lucía: el borrador que vuelve, editar lo suyo en sus 15 minutos («editado»), seguir una publicación, fijarla en su perfil,
//     bloquear a Carlos (y desbloquearle en los ajustes), los avisos a su medida y pausar la comunidad (con su línea arriba);
//     avisa al coach de una publicación;
//   · el coach: la participación en el panel (solo números), sus normas del equipo en «Normas», y en Revisar el aviso con
//     «Silenciar» y «Escribir a» quien avisó;
//   · Lucía, al volver: acepta las normas nuevas antes de ver el muro;
//   · sin fallos de accesibilidad en las hojas nuevas;
//   · y las 50 de belleza: la pizarra del coach, los iconos de las reacciones, la barra con su porcentaje, el reloj del reto, la
//     corona del podio, la letra «Muy grande», el oscuro y «reducir movimiento».
//   Suelta:  npm run build && FBE_PARTES=<n> node test/e2e.test.mjs
import { createRequire } from 'node:module';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarComunidad113({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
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
  // (la de alguien: por su nombre en la etiqueta de la tarjeta, no por quien reacciona)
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

    // ---------------- 3. El borrador vuelve
    const area = p.locator('#eq-texto');
    await area.click();
    await area.fill('Hoy he vuelto a la sentadilla');
    await p.waitForTimeout(700);
    await p.locator('.tab', { hasText: 'Hoy' }).first().click();
    await p.waitForTimeout(500);
    await irAEquipo();
    check((await p.locator('#eq-texto').inputValue()) === 'Hoy he vuelto a la sentadilla' && await p.locator('.linea-borrador').isVisible(), 'lo que empezó a escribir sigue ahí al volver (con «Tu borrador, como lo dejaste»)');
    await p.locator('.linea-borrador').getByRole('button', { name: 'Descartarlo' }).click();
    check((await p.locator('#eq-texto').inputValue()) === '', 'y se puede descartar');

    // ---------------- Publicar y 2. editar en sus 15 minutos
    await p.locator('#eq-texto').click();
    await p.locator('#eq-texto').fill('Semana dura, pero hecha');
    await p.locator('form.compositor').getByRole('button', { name: 'Publicar', exact: true }).click();
    await toast('Publicado en el equipo');
    let h = await opciones('Semana dura, pero hecha');
    const editar = h.getByRole('button', { name: /Editar/ });
    check(/quedan 1[45] min/.test(await editar.textContent()), `en sus opciones, «${(await editar.textContent()).trim()}»`);
    await editar.click();
    const hojaEd = p.getByRole('dialog', { name: 'Editar la publicación' });
    await hojaEd.waitFor();
    await revisar('editar-113');
    await hojaEd.getByLabel('El texto').fill('Semana dura, pero hecha 💪');
    await hojaEd.getByRole('button', { name: 'Guardar los cambios' }).click();
    await toast('Cambios guardados');
    await post('Semana dura, pero hecha 💪').locator('.post-editado').waitFor();
    check(true, 'la edita: sale con «editado»');

    // ---------------- 16. Fijarla en su perfil
    h = await opciones('Semana dura, pero hecha 💪');
    await h.getByRole('button', { name: 'Fijar en mi perfil' }).click();
    await toast('Fijada en tu perfil del equipo');
    await post('Semana dura, pero hecha 💪').locator('.post-autor').click();
    const perfil = p.getByRole('dialog', { name: 'Perfil en el equipo' });
    await perfil.locator('.fijadas-perfil').waitFor();
    check((await perfil.locator('.fijadas-perfil').textContent()).includes('Semana dura, pero hecha'), 'sale en «Tus mejores momentos» de su perfil');
    await revisar('perfil-fijadas-113');
    await cerrarDialogos();

    // ---------------- 4. Seguir una publicación de otro
    h = await opciones(null, 'Rubén M.');
    await h.getByRole('button', { name: 'Seguir esta publicación' }).click();
    await toast('Te avisaremos de cada comentario nuevo');
    h = await opciones(null, 'Rubén M.');
    check(await h.getByRole('button', { name: 'Dejar de seguir' }).isVisible(), 'sigue la de Rubén (y ya puede dejar de seguirla)');
    // y avisa al coach de ella (para Revisar)
    await h.getByRole('button', { name: 'Avisar al coach' }).click();
    const hojaAv = p.getByRole('dialog', { name: 'Avisar al coach' });
    await hojaAv.getByLabel('Por qué (si quieres)').fill('Prueba de la 113');
    await hojaAv.getByRole('button', { name: 'Avisar al coach' }).click();
    await p.waitForTimeout(600);
    await cerrarDialogos();

    // ---------------- 1. Bloquear a Carlos
    h = await opciones(null, 'Carlos V.');
    await h.getByRole('button', { name: 'Bloquear a Carlos V.' }).click();
    const hojaBl = p.getByRole('dialog', { name: 'Bloquear a Carlos V.' });
    await hojaBl.waitFor();
    await revisar('bloquear-113');
    await hojaBl.getByRole('button', { name: 'Bloquear', exact: true }).click();
    await toast('Has bloqueado a Carlos V.');
    await p.waitForTimeout(800);
    check(await p.locator('article.post[aria-label$="de Carlos V."]').count() === 0, 'bloquea a Carlos: deja de ver lo suyo');

    // ---------------- Los ajustes: 6 y 7, y las personas bloqueadas
    await p.getByRole('button', { name: 'Ajustes de la comunidad' }).click();
    const aj = p.getByRole('dialog', { name: 'Ajustes de la comunidad' });
    await aj.locator('.avisos-equipo').waitFor();
    await aj.getByRole('radio', { name: /Solo menciones y respuestas/ }).check();
    await toast('Guardado');
    check(await aj.getByRole('radio', { name: /Solo menciones y respuestas/ }).isChecked(), 'elige «Solo menciones y respuestas»');
    await aj.locator('.bloq-lista').waitFor();
    check((await aj.locator('.bloq-lista').textContent()).includes('Carlos V.'), 'Carlos sale en «Personas bloqueadas»');
    await revisar('ajustes-113');
    await aj.locator('.bloq-fila', { hasText: 'Carlos V.' }).getByRole('button', { name: 'Desbloquear' }).click();
    await toast('Has desbloqueado a Carlos V.');
    await aj.getByRole('button', { name: /Una semana/ }).click();
    await toast('Comunidad en pausa: una semana');
    await cerrarDialogos();
    await p.locator('.linea-pausa').waitFor();
    check(true, 'pausa la comunidad una semana: arriba, la línea de la pausa');
    await p.locator('.linea-pausa').getByRole('button', { name: 'Quitar la pausa' }).click();
    await toast('Pausa quitada');
    await p.locator('.linea-pausa').waitFor({ state: 'detached' });
    check(await p.locator('article.post[aria-label$="de Carlos V."]').count() > 0, 'la quita; y, desbloqueado, Carlos vuelve al muro');

    // ---------------- El coach: la participación, sus normas y Revisar
    await entrarComo('Pelayo');
    await irAEquipo();
    await p.getByRole('tab', { name: 'Panel' }).click();
    const part = p.locator('section.part-panel');
    await part.waitFor();
    const cifras = await part.locator('dd').allTextContents();
    check(cifras.length === 3 && cifras.every((x) => /^\d+$/.test(x.trim())) && /Solo números, sin nombres/.test(await part.textContent()), `la participación en el panel, solo números (${cifras.join(', ')})`);
    await revisar('panel-participacion-113');
    await p.getByRole('tab', { name: 'Normas' }).click();
    const nc = p.locator('section.normas-coach');
    await nc.waitFor();
    await nc.getByRole('button', { name: 'Escribirlas' }).click();
    const hojaN = p.getByRole('dialog', { name: 'Las normas del equipo' });
    await hojaN.getByLabel('Tus normas').fill('Los domingos no hay avisos del coach.\n\nLas fotos, mejor sin más gente en el espejo.');
    await revisar('normas-coach-113');
    await hojaN.getByRole('button', { name: 'Guardar las normas' }).click();
    await toast('Normas guardadas');
    await nc.getByText('Los domingos no hay avisos del coach.').waitFor();
    check(true, 'el coach escribe las normas de su equipo (debajo de las de siempre)');
    await p.getByRole('tab', { name: 'Muro' }).click();
    await p.locator('.tab', { hasText: 'Revisar' }).click();
    await p.getByRole('button', { name: /^Equipo \(\d+\)$/ }).click();
    const rep = p.locator('.tarjeta-reporte', { hasText: 'Prueba de la 113' });
    await rep.waitFor();
    check(await rep.getByRole('button', { name: /Silenciar 24 h: a Rubén M\./ }).isVisible() && await rep.getByRole('button', { name: 'Escribir a Lucía F.' }).isVisible(),
      'en Revisar, el aviso con «Silenciar» a su autor y «Escribir a» quien avisó');
    await revisar('revisar-aviso-113');
    await rep.getByRole('button', { name: 'Resuelto' }).click();
    await rep.waitFor({ state: 'detached' });

    // ---------------- Lucía vuelve: las normas nuevas, antes del muro
    await entrarComo('Lucía');
    await irASeccion(p, 'Equipo');
    const gate = p.locator('.aceptar-normas-equipo');
    await gate.waitFor();
    check((await gate.textContent()).includes('Los domingos no hay avisos del coach.'), 'al entrar en Equipo, las normas nuevas de su coach');
    await revisar('aceptar-normas-113');
    await gate.getByRole('button', { name: 'Las he leído y las acepto' }).click();
    await toast('Normas aceptadas');
    await p.locator('.post').first().waitFor();
    check(true, 'las acepta y ve el muro');

    // ---------------- Las 50 de belleza (primera tanda): lo que se puede comprobar sin mirar
    await cerrarDialogos();
    const pizarra = p.locator('article.post.post-pizarra').first();
    await pizarra.waitFor();
    check(/coach/i.test(await pizarra.getAttribute('aria-label')) && await pizarra.evaluate((el) => getComputedStyle(el).colorScheme === 'dark'),
      '(5) el aviso del coach, sobre su pizarra morada');
    const reacc = p.locator('article.post .reacciones .reaccion').first();
    check(await reacc.locator('svg.ir-ico').count() === 1, '(13) las reacciones, con los iconos de la app');
    await revisar('muro-belleza');
    // (50) con la letra «Muy grande» de la app, el muro crece con ella y nada se sale
    const letraAntes = await p.locator('article.post .post-texto').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    await p.evaluate(() => document.documentElement.setAttribute('data-letra', 'muy-grande'));
    await p.waitForTimeout(300);
    const letraDespues = await p.locator('article.post .post-texto').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    check(letraDespues >= letraAntes * 1.2, `(50) con «Muy grande», el texto de las publicaciones crece (${letraAntes} → ${letraDespues} px)`);
    await revisar('muro-muy-grande');
    await p.getByRole('tab', { name: 'Retos' }).click();
    await p.locator('article.reto').first().waitFor();
    await cerrarDialogos();
    check(await p.locator('.reto .barra-grande .barra-pct').count() >= 1 && await p.locator('.reto-cab .reto-reloj').count() >= 1,
      '(19 y 26) los retos: el porcentaje en la barra grande y la cuenta atrás como un reloj');
    await revisar('retos-muy-grande');
    await p.getByRole('tab', { name: 'Ranking' }).click();
    await p.locator('.ranking').first().waitFor();
    await p.waitForTimeout(400);
    if (await p.locator('.podio').count()) check(await p.locator('.podio-sitio.m1 .podio-corona').count() >= 1, '(20) el primero del podio, con su corona');
    await revisar('ranking-muy-grande');
    // En oscuro y con «reducir movimiento»: la búsqueda se abre sin animarse y todo se sigue leyendo
    await p.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await p.getByRole('tab', { name: 'Retos' }).click();
    await p.locator('article.reto').first().waitFor();
    await revisar('retos-oscuro');
    await p.getByRole('tab', { name: 'Muro' }).click();
    await p.locator('.post').first().waitFor();
    await p.locator('.filtros-muro').getByRole('button', { name: 'Buscar en el muro' }).click();
    await p.locator('.buscar-muro').waitFor();
    check(await p.locator('.buscar-muro').evaluate((el) => el.getAnimations().length === 0), '(41 y 46) con «reducir movimiento», la búsqueda se abre sin animarse');
    await revisar('muro-oscuro');
    await p.evaluate(() => document.documentElement.removeAttribute('data-letra'));
    await p.emulateMedia({ colorScheme: null, reducedMotion: null });
    check(errores.length === 0, `sin errores ${JSON.stringify(errores.slice(0, 6))}`);
  } finally {
    await ctx.close();
  }
}
