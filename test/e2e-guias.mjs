// «Aprende» (migración 057), en la demo: el atleta abre las guías, lee una, abre la ficha de un ejercicio desde la guía y
// desde el buscador, y ve esa misma ficha en la pestaña «Técnica» del ejercicio (desde Progreso), con el enlace a su guía;
// el coach ve sus guías en Biblioteca, esconde una y enlaza un ejercicio con una ficha. A 390 px en claro, a 360 px en
// oscuro y en escritorio, sin errores de consola, sin desbordes y sin fallos de accesibilidad.
//   Suelta:  npm run build && node test/e2e-guias.mjs   (CHROME_PATH si Chrome no está en /opt/google/chrome/chrome)
//   Dentro de e2e.test.mjs:  const { probarGuias } = await import('./e2e-guias.mjs'); await probarGuias({ navegador, check });
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion, haySeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarGuias({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  async function abrir({ ancho = 390, alto = 844, oscuro = false } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-ES', bypassCSP: true, hasTouch: ancho < 700, colorScheme: oscuro ? 'dark' : 'light' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo`);
    return { ctx, p };
  }
  const cerrarDialogos = async (p) => {
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Empezar']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { await b.click(); hecho = true; break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
    }
  };
  const entrar = async (p, quien) => {
    await p.getByRole('button', { name: new RegExp(quien) }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos(p);
  };
  const hay = async (p, loc, n, ms = 8000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await loc.count() === n) return true; await p.waitForTimeout(100); } return (await loc.count()) === n; };
  async function revisar(p, paso) {
    await p.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 1500)),
    ]));
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[role=dialog] .btn, [role=dialog] li, [role=dialog] table, .guia-caja, .tarjeta-guia, .ideas-guia li, .fila-ficha')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1) && !el.closest('.selector-chips, .tabla-desliza'); }).length, vista);
    if (fuera) errores.push(`${paso}: ${fuera} elementos se salen de la pantalla`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
    if (capturas) await p.screenshot({ path: `${capturas}/guias-${paso}.png` });
  }
  const leer = async (p, anchoMin, { suyo = null } = {}) => {
    await irASeccion(p, 'Aprende');
    await p.locator('.tarjeta-guia').first().waitFor();
    // (3/12/2026) Sin contar la estantería de «Entrenar con cabeza» (la suya, en e2e-conceptos.mjs)
    check(await p.locator('.estante:not([data-estante="cabeza-fbe"]) .tarjeta-guia').count() === 11 && await p.locator('.estante:not([data-estante="cabeza-fbe"])').count() === 6 && /2 ejercicios/.test(await p.locator('.tarjeta-guia', { hasText: 'Pectoral' }).textContent()) && !/ejercicio/.test(await p.locator('.tarjeta-guia', { hasText: 'Tipos de rutina' }).textContent()),
      `«Aprende»: las guías en sus estanterías, con cuántos ejercicios tiene cada una (${anchoMin} px)`);
    await revisar(p, `lista-${anchoMin}`);
    await p.locator('.tarjeta-guia', { hasText: 'Pectoral' }).click();
    await p.locator('.lector-guia .guia-seccion').first().waitFor();
    check(await p.locator('h1', { hasText: /^Pectoral$/ }).count() === 1 && await p.locator('.lector-guia .guia-seccion').count() === 4 && await p.locator('.lector-guia .guia-caja').count() === 3
      && await p.locator('.lector-guia .guia-cita').count() === 1 && await p.locator('.lector-guia .ideas-guia li').count() === 2 && await p.locator('.lector-guia strong', { hasText: 'cómo se hace' }).count() === 1
      && !(await p.locator('.lector-guia').textContent()).includes('**'), 'la guía entera: la cita, las secciones con sus cajas y su negrita, y las ideas clave');
    await revisar(p, `guia-${anchoMin}`);
    await p.locator('.lector-guia .fila-ficha', { hasText: 'Press de banca con barra' }).click();
    const hoja = p.getByRole('dialog', { name: 'Press de banca con barra' });
    await hoja.locator('.ficha-fbe').waitFor();
    check(await hoja.locator('.pasos-guia li').count() === 5 && await hoja.locator('.errores-guia li').count() === 3 && await hoja.locator('.niveles-guia > div').count() === 3
      && await hoja.locator('.tabla-guia tbody tr').count() === 3 && await hoja.getByText('Sí, cuando').count() === 1 && await hoja.getByText('No, cuando').count() === 1, 'la ficha de un ejercicio: cinco pasos, tres errores, tres niveles, cuándo sí y cuándo no, y la tabla por objetivo');
    // (3/12/2026, capítulo de técnica) los detalles por objetivo y «Si te molesta» por zona; con su cuestionario, lo suyo primero
    await hoja.locator('.ficha-detalles li').first().waitFor();
    const detalle0 = (await hoja.locator('.ficha-detalles li').first().textContent()).trim(), molesta0 = (await hoja.locator('.ficha-molesta li').first().textContent()).trim();
    check(await hoja.locator('.ficha-detalles li').count() === 3 && await hoja.locator('.ficha-molesta li').count() === 2
      && (suyo ? detalle0.startsWith(`Si buscas ${suyo.objetivo} (tu objetivo):`) && molesta0.startsWith(`Por tu ${suyo.zona}:`) && await hoja.locator('.lineas-ficha li[data-tuyo], .lineas-ficha li[data-tuya]').count() === 2
        : await hoja.locator('.lineas-ficha li[data-tuyo], .lineas-ficha li[data-tuya]').count() === 0),
      suyo ? `«Detalles que marcan la diferencia» empieza por su objetivo y «Si te molesta», por su ${suyo.zona}` : '«Detalles que marcan la diferencia» y «Si te molesta», sin marcar nada sin cuestionario que lo diga');
    await revisar(p, `ficha-${anchoMin}`);
    await p.keyboard.press('Escape');
    await hoja.waitFor({ state: 'detached' });
    await p.getByRole('button', { name: 'Volver a las guías' }).click();
    await p.locator('.tarjeta-guia').first().waitFor();
  };

  // 1. El atleta: Aprende, una guía, una ficha, el buscador y la pestaña «Técnica» del ejercicio
  let { ctx, p } = await abrir();
  try {
    await entrar(p, 'Ana López');
    check(await haySeccion(p, 'Aprende'), 'quien entrena tiene «Aprende»');
    await leer(p, 390, { suyo: { objetivo: 'fuerza', zona: 'hombro' } });
    await p.getByRole('searchbox', { name: 'Buscar un ejercicio o un tema en las guías' }).fill('sentadilla');
    check(await hay(p, p.locator('.aprende .fila-ficha'), 1) && /Cuádriceps/.test(await p.locator('.aprende .fila-ficha').textContent()), 'el buscador encuentra un ejercicio de cualquier guía y dice de cuál es');
    await p.getByRole('searchbox', { name: 'Buscar un ejercicio o un tema en las guías' }).fill('zzz');
    check(await hay(p, p.getByText('Nada con eso'), 1), 'sin resultados, lo dice');
    // La misma ficha, dentro del ejercicio
    await irASeccion(p, 'Progreso');
    const abierta = await p.evaluate(async () => {
      const b = globalThis.__fbeDemo;
      const e = (await b.select('ejercicios', {})).find((x) => x.nombre === 'Press banca');
      return e?.id || null;
    });
    await p.locator('main button', { hasText: /^Fuerza$/ }).first().click();
    await p.locator('main button:visible', { hasText: /^Press banca$/ }).first().click();
    await p.locator('button:visible', { hasText: 'Gráficas, récords e historial' }).first().click();
    const fichaEj = p.locator('.hoja-dialogo.ficha-ejercicio');
    await fichaEj.waitFor();
    const titulo = (await fichaEj.locator('h2').first().textContent()).trim();
    if (titulo === 'Press banca' && abierta) {
      await fichaEj.getByRole('tab', { name: 'Técnica' }).click();
      await fichaEj.locator('.ficha-fbe').waitFor();
      check(await fichaEj.locator('.pasos-guia li').count() === 5 && await fichaEj.getByRole('button', { name: 'Ver la guía de Pectoral' }).count() === 1, 'en la ficha del ejercicio, la pestaña «Técnica» enseña su ficha de las guías');
      await revisar(p, 'tecnica');
      await fichaEj.getByRole('button', { name: 'Ver la guía de Pectoral' }).click();
      const guia = p.getByRole('dialog', { name: 'Pectoral', exact: true });
      await guia.locator('.lector-guia .guia-seccion').first().waitFor();
      check(await guia.locator('.guia-seccion').count() === 4, 'y desde ahí se abre su guía');
      await p.keyboard.press('Escape');
      await guia.waitFor({ state: 'detached' });
    } else check(false, `no se pudo abrir la ficha de «Press banca» desde Progreso (se abrió «${titulo}»)`);
  } catch (e) {
    check(false, `Aprende, del atleta: ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 2. A 360 px en oscuro: lo mismo, y «por qué entrenas así» y las guías de sus músculos
  ({ ctx, p } = await abrir({ ancho: 360, alto: 760, oscuro: true }));
  try {
    await entrar(p, 'Iván');
    await leer(p, 360);
    await p.locator('.tarjeta-guia', { hasText: 'Tipos de rutina' }).click();
    await p.locator('.lector-guia .tabla-guia-ancha').waitFor();
    check(await p.locator('.lector-guia .tabla-guia-ancha tbody tr').count() === 4 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'la guía de rutinas, con su tabla (que se desliza sin ensanchar la página)');
    await revisar(p, 'rutinas-360');
    await irASeccion(p, 'Semana');
    const porQue = p.locator('.por-que');
    await porQue.waitFor();
    check(/Upper \/ Lower en 4 días/.test(await porQue.textContent()), 'en su semana (torso y pierna, cuatro días): «Cómo está montada tu semana»');
    await porQue.click();
    const hojaR = p.getByRole('dialog', { name: 'Upper / Lower en 4 días' });
    await hojaR.locator('.tabla-guia-ancha').waitFor();
    check(await hojaR.locator('.guia-seccion').count() === 1 && await hojaR.getByRole('button', { name: 'Ver la guía entera' }).count() === 1, 'al tocarlo, solo la parte de su rutina (y un botón para la guía entera)');
    await revisar(p, 'porque-360');
    await hojaR.getByRole('button', { name: 'Ver la guía entera' }).click();
    check(await hay(p, hojaR.locator('.guia-seccion'), 4), 'y de ahí, la guía entera');
    await p.keyboard.press('Escape');
    await hojaR.waitFor({ state: 'detached' });
    await irASeccion(p, 'Progreso');
    await p.locator('main button', { hasText: /^Fuerza$/ }).first().click();
    const chips = p.locator('.guias-de-grupos button');
    await chips.first().waitFor();
    check((await chips.allTextContents()).join() === 'Pectoral,Cuádriceps', 'debajo del mapa muscular, las guías de esos músculos');
    await chips.first().click();
    const hojaG = p.getByRole('dialog', { name: 'Pectoral', exact: true });
    await hojaG.locator('.guia-seccion').first().waitFor();
    check(true, 'que se abren al tocarlas');
    await p.keyboard.press('Escape');
    await hojaG.waitFor({ state: 'detached' });
  } catch (e) {
    check(false, `Aprende a 360 px en oscuro: ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 3. Quien solo lleva la nutrición también tiene «Aprende»; el coach: sus guías, esconder una y enlazar un ejercicio
  ({ ctx, p } = await abrir({ ancho: 1280, alto: 900 }));
  try {
    await entrar(p, 'Lucía');
    check(await haySeccion(p, 'Aprende'), 'quien solo lleva la nutrición también tiene «Aprende» (hay guías de comer)');
    await p.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); });
    await p.goto(`${base}/?demo`);
    await entrar(p, 'Pelayo');
    await irASeccion(p, 'Biblioteca');
    await p.getByRole('tab', { name: 'Guías' }).click();
    await p.locator('.tarjeta-guia').first().waitFor();
    check(await p.locator('.estante:not([data-estante="cabeza-fbe"]) .tarjeta-guia').count() === 11 && /3 ejercicios enlazados/.test(await p.locator('#bib-panel').textContent()), 'el coach ve sus guías en Biblioteca y cuántos ejercicios llevan ficha');
    await revisar(p, 'coach');
    await p.locator('.tarjeta-guia', { hasText: 'Cuádriceps' }).click();
    const hoja = p.getByRole('dialog', { name: 'Cuádriceps' });
    await hoja.locator('.lector-guia').waitFor();
    await revisar(p, 'coach-guia');
    await hoja.getByRole('switch', { name: /Publicada/ }).click();
    await p.getByText('Escondida: tus atletas ya no la ven').waitFor();
    await hoja.getByRole('button', { name: 'Cerrar', exact: true }).first().click();
    await hoja.waitFor({ state: 'detached' });
    check(await hay(p, p.locator('.tarjeta-guia .chip', { hasText: 'Sin publicar' }), 1), 'esconde una guía: queda marcada «Sin publicar»');
    await p.getByRole('tab', { name: 'Ejercicios' }).click();
    await p.getByRole('searchbox').first().fill('Remo con barra');
    await p.locator('#bib-panel button', { hasText: 'Remo con barra' }).first().click();
    const editar = p.getByRole('dialog', { name: 'Editar ejercicio' });
    const selector = editar.getByLabel(/Ficha de técnica/);
    await selector.waitFor();
    check(await selector.inputValue() === '', 'al editar un ejercicio sin ficha, el selector dice «Sin ficha»');
    await selector.selectOption({ label: 'Press de banca con barra (Pectoral)' });
    await p.getByText('Ficha enlazada: sus atletas la ven en «Técnica»').waitFor();
    check(await hay(p, editar.getByRole('button', { name: 'Ver la ficha' }), 1), 'le pone una ficha de sus guías (y la puede ver)');
    await revisar(p, 'coach-enlazar');
    await editar.getByRole('button', { name: 'Cerrar', exact: true }).first().click();
    await editar.waitFor({ state: 'detached' });
    // Al programar: lo que dice la ficha y el aviso por una molestia
    await irASeccion(p, 'Atletas');
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: 'Programa' }).click();
    const ayuda = p.locator('.ayuda-ficha').first();
    await ayuda.waitFor();
    check(/Fuerza 3-6 · Hipertrofia 6-12/.test(await ayuda.textContent()) && await p.locator('.ayuda-ficha .chip.aviso', { hasText: 'Molestia en hombros' }).count() >= 1,
      'en el editor del programa, cada ejercicio con ficha dice sus repeticiones por objetivo y avisa de una molestia que la ficha nombra');
    await revisar(p, 'coach-editor');
    await ayuda.locator('.btn-texto').click();
    const hojaF = p.getByRole('dialog', { name: 'Press de banca con barra' });
    await hojaF.locator('.ficha-fbe').waitFor();
    check(await hojaF.getByText('No, cuando').count() === 1, 'y abre la ficha entera');
  } catch (e) {
    check(false, `Las guías, del coach: ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 4. La filosofía: el mito de la semana en Hoy, buscar dentro de las guías y la guía que viene a cuento
  ({ ctx, p } = await abrir());
  try {
    // (el coach pone la semana en descarga, para ver su guía en la semana de Ana)
    await entrar(p, 'Pelayo');
    const puesta = await p.evaluate(async () => { const b = globalThis.__fbeDemo; if (!b) return -1; return (await b.update('semanas', { foco: 'descarga' }, { eq: { foco: 'intensidad' } })).length; });
    await p.waitForTimeout(500);
    await p.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); });
    await p.goto(`${base}/?demo`);
    await entrar(p, 'Ana López');
    const mito = p.locator('.mito-semana');
    await mito.waitFor();
    check(/El mito de la semana/.test(await mito.textContent()) && /«.+»/.test(await mito.locator('.mito-frase').textContent()), 'en Hoy, el mito de la semana');
    await mito.scrollIntoViewIfNeeded();
    await revisar(p, 'mito-hoy');
    await mito.click();
    const hojaM = p.getByRole('dialog', { name: 'El mito de la semana' });
    await hojaM.locator('.mito-frase').waitFor();
    check(/Lo que se sabe/.test(await hojaM.textContent()) && await hojaM.getByRole('button', { name: 'Ver todos los mitos' }).count() === 1, 'al tocarlo, lo que se sabe de ese mito (y un botón para verlos todos)');
    await revisar(p, 'mito-hoja');
    await hojaM.getByRole('button', { name: 'Cerrar', exact: true }).first().click();
    await hojaM.waitFor({ state: 'detached' });
    check(await hay(p, p.locator('.mito-semana'), 0), 'una vez leído, se recoge hasta la semana siguiente');
    await p.reload();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos(p);
    await p.waitForTimeout(1500);
    check(await p.locator('.mito-semana').count() === 0, 'y al volver a abrir la app sigue recogido');
    // Buscar dentro de las guías
    await irASeccion(p, 'Aprende');
    const buscador = p.getByRole('searchbox', { name: 'Buscar un ejercicio o un tema en las guías' });
    await buscador.fill('cafeina');
    const hallazgo = p.locator('.hallazgo-guia');
    check(await hay(p, hallazgo, 1) && /Dormir mejor/.test(await hallazgo.textContent()) && await hallazgo.locator('mark').textContent() === 'cafeína', 'el buscador también mira dentro del texto de las guías (sin tildes) y enseña el trozo, con lo hallado marcado');
    await revisar(p, 'buscar-texto');
    await buscador.fill('descarga');
    await p.locator('.hallazgo-guia', { hasText: 'La semana de descarga' }).first().waitFor();
    check(await p.locator('.hallazgo-guia').count() >= 2 && /La semana de descarga/.test(await p.locator('.hallazgo-guia').first().textContent()), 'lo hallado en el título va primero');
    await buscador.fill('cafeina');
    await hallazgo.waitFor();
    await hallazgo.click();
    await p.locator('.lector-guia [data-seccion="0"]').waitFor();
    check(/Dormir mejor/.test(await p.locator('h1').first().textContent()) && await p.locator('.lector-guia .guia-lista li').count() === 3, 'al tocar un resultado se abre esa guía');
    await p.getByRole('button', { name: 'Volver a las guías' }).click();
    await p.locator('.tarjeta-guia', { hasText: 'Cómo funciona esto' }).click();
    await p.locator('.lector-guia blockquote.guia-cita').first().waitFor();
    check(await p.locator('.lector-guia .guia-seccion blockquote.guia-cita').count() === 1 && await p.locator('.lector-guia .tabla-guia-ancha').count() === 1, 'una guía de leer, con su tabla y su cita');
    await revisar(p, 'guia-de-leer');
    // La guía que viene a cuento: en la semana de descarga y con la fase de la dieta
    await irASeccion(p, 'Semana');
    const deDescarga = p.locator('.guia-sugerida[data-ocasion="descarga"]');
    check(puesta > 0 && await hay(p, deDescarga, 1) && /Semana de descarga/.test(await deDescarga.textContent()), 'en la semana de descarga, su guía: cómo se hace');
    await deDescarga.click();
    const hojaD = p.getByRole('dialog', { name: 'Cómo hacer una descarga que funcione' });
    await hojaD.locator('.guia-seccion').waitFor();
    check(await hojaD.locator('.guia-seccion').count() === 1 && await hojaD.locator('.guia-caja.tono-aviso').count() === 1 && await hojaD.getByRole('button', { name: 'Ver la guía entera' }).count() === 1, 'se abre solo esa parte de la guía (y un botón para verla entera)');
    await revisar(p, 'a-cuento-descarga');
    await p.keyboard.press('Escape');
    await hojaD.waitFor({ state: 'detached' });
    await irASeccion(p, 'Comidas');
    // (la de la fase, no la de la descarga: con la máquina lenta, Semana aún se ve un momento al cambiar de sección)
    const deFase = p.locator('.guia-sugerida:is([data-ocasion="perder"], [data-ocasion="mantener"], [data-ocasion="ganar"])');
    await deFase.waitFor();
    check(/Tu fase: /.test(await deFase.textContent()), 'en Comidas, la guía de la fase de su dieta');
    await deFase.scrollIntoViewIfNeeded();
    await revisar(p, 'a-cuento-fase');
  } catch (e) {
    check(false, `La filosofía: ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  check(errores.length === 0, `sin errores de consola, desbordes ni fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 5).join(' ## ')}` : ''}`);
}

// Suelta
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4177);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
  console.log('«Aprende»: las guías y la ficha de cada ejercicio');
  await probarGuias({ navegador, check, base: 'http://localhost:4177', capturas: process.env.CAPTURAS || null });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
