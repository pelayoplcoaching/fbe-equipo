// (19/12/2026) Las mejoras de comunidad del 19/12, tanda A (sin migración), en la demo y con el reloj en diciembre: «El año del
// equipo», las preguntas ya contestadas al escribir, el aviso de peso y calorías, «Sin comparaciones» y, en el coach, las
// preguntas por contestar.
//   node test/e2e-comunidad-1219.mjs   (con dist/ ya construido)
import { foto } from './fotos.mjs';
import { createRequire } from 'node:module';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
// Accesibilidad de lo que hay en pantalla (como en las otras pruebas de la comunidad)
const axe = async (p, errores, paso) => {
  if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
  const v = await p.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { region: { enabled: false } },
  })).violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
  if (v.length) errores.push(`${paso}: accesibilidad: ${v.join(' || ')}`);
};

const entrar = async (p, base, quien) => {
  await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  await p.goto(`${base}/?demo`);
  await p.getByRole('button', { name: quien }).first().click();
  await p.locator('.app.coach, nav.tabs').first().waitFor({ timeout: 30000 });
  await p.waitForTimeout(1200);
  for (let i = 0; i < 6; i++) { if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(250); }
};
const cerrarHojas = async (p) => { for (let i = 0; i < 6; i++) { if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(250); } };

export async function probarComunidad1219({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', colorScheme: process.env.OSCURO ? 'dark' : 'light', bypassCSP: true });
  await ctx.clock.install({ time: new Date('2026-12-19T10:00:00+01:00') });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  try {
    await entrar(p, base, /Rubén/);
    await irASeccion(p, 'Equipo');
    await p.locator('.equipo').waitFor({ timeout: 30000 });
    await p.waitForTimeout(1500);
    await cerrarHojas(p);
    // 1. El año del equipo
    const t = p.locator('.tarjeta-anio', { hasText: 'del equipo' });
    await t.waitFor({ timeout: 30000 });
    const txt = (await t.textContent()).replace(/\s+/g, ' ');
    check(/El 2026 del equipo/.test(txt) && /[\d.]+ sesiones entre todos/.test(txt), `en diciembre, arriba del muro: «El 2026 del equipo» («${txt.slice(0, 70)}»)`);
    await t.locator('.tarjeta-semana-abrir').click();
    const h = p.getByRole('dialog', { name: 'El 2026 del equipo' });
    await h.waitFor({ timeout: 10000 });
    const vistas = [];
    for (let k = 0; k < 9; k++) {
      vistas.push((await h.locator('.historia-pantalla').textContent()).replace(/\s+/g, ' '));
      if (await h.getByRole('button', { name: 'Compartir' }).count()) break;
      await h.getByRole('button', { name: 'Pantalla siguiente' }).click();
      await p.waitForTimeout(250);
    }
    const todo = vistas.join(' | ');
    check(/Este ha sido el año del equipo/.test(vistas[0]) && /personas? en el equipo/.test(vistas[0]), 'la portada: cuántas personas hay en el equipo');
    check(/Entre todos[\d.]+ ?sesiones/.test(todo), 'las sesiones de todos, mes a mes');
    check(/Tu parte \(solo la ves tú\)/.test(todo), 'y «Tu parte», que solo ve cada uno');
    check(!/\bkg\b|kilos/.test(todo), 'sin kilos');
    await h.getByRole('button', { name: 'Compartir' }).click();
    const hoja = p.getByRole('dialog', { name: /Compartir el 2026 del equipo/ });
    await hoja.waitFor({ timeout: 15000 });
    check(await hoja.getByText(/ningún nombre/).first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false), 'compartir: la imagen solo lleva los recuentos del equipo («ningún nombre»)');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    check((await p.locator('.tarjeta-anio', { hasText: 'del equipo' }).count()) === 0, 'vista, la tarjeta ya no vuelve a salir en el muro');

    // 2. Antes de preguntar y el aviso de peso y calorías
    const caja = p.locator('#eq-texto');
    await caja.click();
    await caja.fill('Esta semana he bajado 2 kilos, qué alegría');
    const av = p.locator('.c19-aviso-cuerpo');
    await av.waitFor({ timeout: 5000 });
    check(/El peso corporal y las calorías, mejor con/.test(await av.textContent()), 'al escribir de peso corporal, el aviso antes de publicar');
    await caja.fill('Hoy 100 kg en sentadilla, récord');
    await p.waitForTimeout(200);
    check((await av.count()) === 0, 'los kilos de la barra no avisan');
    await caja.fill('He bajado 2 kilos');
    await av.getByRole('button', { name: /Pasarlo a «Pregunta para el coach»/ }).click();
    check((await p.locator('#eq-tema').inputValue()) === 'pregunta' && (await av.count()) === 0, '«Pasarlo a Pregunta para el coach» cambia el tema (y el aviso se va)');
    await caja.fill('¿Hago el cardio antes de las pesas o al acabar?');
    const par = p.locator('.c19-parecidas');
    await par.waitFor({ timeout: 5000 });
    check((await par.locator('details').count()) === 1 && /cardio mejor antes o después/.test(await par.textContent()), 'con el tema «Pregunta para el coach», sale la pregunta ya contestada que se parece');
    await par.locator('summary').first().click();
    check(/Después, salvo que ese día/.test((await par.locator('details[open] .c19-par-r').first().textContent()) || ''), 'y se abre con la respuesta del coach');
    await axe(p, errores, 'preguntas parecidas');
    await foto(p, 'a-parecidas', par);
    await caja.fill('');

    // 2b. (A2) «#sentadilla»: al escribir «#», las fichas de técnica; la etiqueta publicada abre su ficha
    await p.locator('#eq-tema').selectOption('tecnica');
    await caja.fill('Hoy toca #sent');
    const sugE = p.getByRole('group', { name: 'Fichas de técnica' });
    await sugE.waitFor({ timeout: 10000 });
    check(/Sentadilla con barra alta/.test(await sugE.textContent()) && /#sentadilla-barra-alta/.test(await sugE.textContent()), 'al escribir «#sent», propone la ficha de técnica de la sentadilla');
    await axe(p, errores, 'fichas de técnica al escribir');
    await foto(p, 'a2-tag-sug', p.locator('.area-menciones').first());
    await sugE.getByRole('button', { name: /Sentadilla con barra alta/ }).click();
    check((await caja.inputValue()) === 'Hoy toca #sentadilla-barra-alta ', `y al elegirla, se pone su etiqueta («${await caja.inputValue()}»)`);
    await caja.pressSequentially('con calma, que la #dominada no me sale');
    await p.getByRole('button', { name: /^Publicar$/ }).click();
    const conTag = p.locator('.muro article.post', { hasText: 'Hoy toca #sentadilla-barra-alta' }).first();
    await conTag.waitFor({ timeout: 15000 });
    const tags = conTag.locator('.c19-tag');
    check((await tags.count()) === 1 && (await tags.first().textContent()) === '#sentadilla-barra-alta', 'publicada, la etiqueta con ficha es un enlace (y «#dominada», sin ficha en la demo, se queda como texto)');
    await foto(p, 'a2-tag-post', conTag);
    await tags.first().click();
    const hf = p.getByRole('dialog', { name: 'Sentadilla con barra alta' });
    await hf.waitFor({ timeout: 15000 });
    check(true, 'y al tocarla, se abre su ficha de técnica');
    await axe(p, errores, 'la ficha desde una etiqueta');
    await p.keyboard.press('Escape');
    await hf.waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
    await cerrarHojas(p);

    // 3. Sin comparaciones
    await p.getByRole('tab', { name: /Ranking/ }).click();
    await p.locator('.ranking').waitFor({ timeout: 15000 });
    // (la fila del año se pinta cuando llegan sus cifras: en un servidor lento, un poco después que el ranking)
    await p.locator('.ranking .c19-fila-anio').first().waitFor({ timeout: 15000 }).catch(() => {});
    check((await p.locator('.ranking .c19-fila-anio').count()) === 1, 'en Ranking sigue «El 2026 del equipo», para volver a verlo');
    await p.getByRole('button', { name: 'Ajustes de la comunidad' }).click();
    const aj = p.getByRole('dialog', { name: 'Ajustes de la comunidad' });
    await aj.locator('#eq-sin-comparar').check();
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    check((await p.locator('.c19-sin-comparar').count()) === 1 && (await p.locator('.ranking .podio, .ranking .fila-ranking').count()) === 0, 'con «Sin comparaciones», en Ranking no hay podio ni lista: solo tu semana');
    await axe(p, errores, 'sin comparaciones');
    await foto(p, 'a-sin-comparar', p.locator('.c19-sin-comparar'));
    await p.getByRole('button', { name: 'Ajustes de la comunidad' }).click();
    await aj.locator('#eq-sin-comparar').uncheck();
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    check((await p.locator('.c19-sin-comparar').count()) === 0, 'y al apagarlo, el ranking vuelve');
    // 3b. Tú y otra persona, en su perfil: lo que tenéis en común y la constancia de los dos
    await p.locator('.ranking').getByRole('button', { name: /Carlos/ }).first().click();
    const hp = p.getByRole('dialog', { name: 'Perfil en el equipo' });
    const cmp = hp.locator('.c19-comparar');
    await cmp.waitFor({ timeout: 15000 });
    await cmp.getByRole('button', { name: 'Comparar constancia' }).click();
    const tabla = (await cmp.locator('.c19-tabla').textContent()).replace(/\s+/g, ' ');
    check(/Tú\s*Carlos V\./.test(tabla) && /Esta semana\s*\d+ de \d+/.test(tabla) && /Racha/.test(tabla) && /Insignias\s*\d+\s*\d+/.test(tabla), `en el perfil de un compañero, «Comparar constancia»: la semana, la racha y las insignias de los dos («${tabla.slice(0, 60)}…»)`);
    check(!/\bkg\b|kilos/.test(tabla) && /ni kilos ni nada de salud/.test(await cmp.textContent()), 'solo constancia: ni kilos ni salud');
    await axe(p, errores, 'comparar constancia');
    await foto(p, 'a-comparar', cmp);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    // 3c. El canal de avisos del coach
    await p.getByRole('tab', { name: /Avisos/ }).click();
    const canal = p.locator('.c19-avisos');
    await canal.waitFor({ timeout: 15000 });
    await canal.locator('article.post').first().waitFor({ timeout: 15000 });
    const autores = await canal.locator('article.post').evaluateAll((l) => l.map((a) => /Aviso del coach|Encuesta/.test(a.textContent)));
    check(autores.length >= 1 && autores.every(Boolean), `la pestaña «Avisos»: solo lo que publica el coach (${autores.length}), sin el resto del muro`);
    await axe(p, errores, 'canal de avisos');
    await foto(p, 'a-avisos');
    // 4. «A este ritmo…» en los retos de equipo
    await p.getByRole('tab', { name: /Retos/ }).click();
    const ritmo = p.locator('.reto-de-equipo .c19-ritmo').first();
    await ritmo.waitFor({ timeout: 15000 });
    check(/A este ritmo(, el equipo llega el | no se llega a tiempo: harían falta \d+ )/.test(await ritmo.textContent()), `en un reto «Entre todos» en marcha: «${(await ritmo.textContent()).slice(0, 60)}…»`);
    await foto(p, 'a-ritmo', ritmo);
    check((await p.locator('.reto:not(.reto-de-equipo) .c19-ritmo').count()) === 0, 'en los retos de cada uno, no');
    // 5. Lo que va de mes y «Mientras no estabas»
    await p.getByRole('tab', { name: /Muro/ }).click();
    await p.locator('.muro').waitFor({ timeout: 15000 });
    const mes = p.locator('details[data-plegable-eq="mes-curso"] > summary');
    await mes.waitFor({ timeout: 15000 });
    await mes.click();
    check(/Lo que va de diciembre, entre todos.*sesi(ón|ones)\s*\d+/.test(await p.locator('.c19-mes-curso').textContent()), 'pasado el día 7, «Lo que va de diciembre, entre todos» (plegado hasta que se abre)');
    await foto(p, 'a-mes-curso', p.locator('.c19-mes-curso'));
    check((await p.locator('.c19-ausencia').count()) === 0, 'sin haber faltado, no sale «Mientras no estabas»');
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('fbe-equipo-visita:')) localStorage.setItem(k, new Date(Date.now() - 20 * 864e5).toISOString()); });
    await p.reload();
    await p.locator('nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200);
    await cerrarHojas(p);
    await irASeccion(p, 'Equipo');
    const aus = p.locator('.c19-ausencia');
    await aus.waitFor({ timeout: 30000 });
    const ta = (await aus.textContent()).replace(/\s+/g, ' ');
    check(/Hace 20 días que no pasabas por aquí/.test(ta) && /\d+ avisos? del coach/.test(ta) && /\d+ publicaci(ón|ones) del equipo/.test(ta), `al volver tras 20 días: «Mientras no estabas» («${ta.slice(20, 110)}…»)`);
    await axe(p, errores, 'mientras no estabas');
    await foto(p, 'a-ausencia', p.locator('.c19-ausencia'));
    await aus.getByRole('button', { name: /avisos? del coach/ }).click();
    await p.waitForTimeout(800);
    check((await p.locator('.filtros-muro [aria-pressed="true"]').textContent().catch(() => '')).includes('Avisos'), 'y «avisos del coach» pone el filtro de avisos');
    check(!(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), 'todo cabe a 390 px');
  } catch (e) { check(false, `comunidad del 19/12 (atleta): ${e.message.split('\n')[0]}`); } finally { await ctx.close(); }

  // El coach: las preguntas por contestar
  const ctx2 = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', colorScheme: process.env.OSCURO ? 'dark' : 'light', bypassCSP: true });
  // (A2 #45) con la misma fecha que el resto, para que el calendario del mes tenga siempre los mismos retos
  await ctx2.clock.install({ time: new Date('2026-12-19T10:30:00+01:00') });
  const p2 = await ctx2.newPage();
  p2.on('pageerror', (e) => errores.push(e.message));
  try {
    await entrar(p2, base, /Ana López/);
    await irASeccion(p2, 'Equipo');
    await p2.getByRole('button', { name: 'Leer las normas' }).click();
    await p2.getByRole('dialog', { name: 'Normas del equipo' }).getByRole('button', { name: 'He leído las normas' }).click();
    await p2.getByRole('button', { name: 'Sí, quiero entrar' }).click();
    await p2.locator('.equipo').waitFor({ timeout: 30000 });
    await p2.waitForTimeout(1200);
    await cerrarHojas(p2);
    // Ana acaba de entrar: su primera semana y la presentación guiada
    const ps = p2.locator('.c19-primera');
    await ps.waitFor({ timeout: 20000 });
    check((await ps.locator('.c19-paso').count()) === 4 && /Tu primera semana en el equipo/.test(await ps.textContent()), 'recién llegada: «Tu primera semana en el equipo», con sus cuatro pasos');
    await axe(p2, errores, 'primera semana');
    await foto(p2, 'a-primera-semana', ps);
    await ps.getByRole('button', { name: 'Empezar: preséntate' }).click();
    const hp = p2.getByRole('dialog', { name: 'Preséntate al equipo' });
    await hp.waitFor({ timeout: 10000 });
    await hp.locator('#c19-pr-entrena').fill('Fuerza tres días por semana');
    await hp.locator('#c19-pr-busca').fill('Compañía para no fallar');
    await axe(p2, errores, 'presentación');
    await foto(p2, 'a-presentacion');
    await hp.getByRole('button', { name: 'Ver cómo queda' }).click();
    const escrito = await hp.locator('#c19-pr-texto').inputValue();
    check(/^¡Hola! Soy Ana y acabo de entrar en el equipo\. Entreno fuerza tres días por semana\. Aquí busco compañía para no fallar\.$/.test(escrito), `las respuestas, hechas un texto que se puede retocar («${escrito.slice(0, 60)}…»)`);
    await hp.getByRole('button', { name: 'Publicar en el muro' }).click();
    await hp.waitFor({ state: 'detached', timeout: 10000 });
    await p2.waitForTimeout(800);
    check((await p2.locator('.c19-paso.c19-hecho').count()) >= 1 && (await p2.locator('article.post', { hasText: 'acabo de entrar en el equipo' }).count()) >= 1, 'publicada: sale en el muro y el paso «Preséntate» queda hecho');
    await ps.getByRole('button', { name: 'Ir: di cuándo entrenas' }).click();
    await p2.waitForTimeout(600);
    check(await p2.locator('.hoy-entrenan').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < window.innerHeight; }).catch(() => false), '«Ir» en «Di cuándo entrenas» lleva a «Hoy entreno a las…»');
    await p2.evaluate(() => window.scrollTo(0, 0));
    await p2.locator('#eq-texto').click();
    await p2.locator('#eq-tema').selectOption('pregunta');
    await p2.locator('#eq-texto').fill('¿Puedo cambiar el día de pierna si tengo guardia?');
    await p2.getByRole('button', { name: 'Preguntar' }).click();
    await p2.waitForTimeout(1200);
    await p2.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); });
    await p2.goto(`${base}/?demo`);
    await p2.getByRole('button', { name: /Pelayo/ }).first().click();
    await p2.locator('.app.coach').first().waitFor({ timeout: 30000 });
    await p2.waitForTimeout(1200);
    await cerrarHojas(p2);
    await irASeccion(p2, 'Equipo');
    const pend = p2.locator('.c19-pendientes');
    await pend.waitFor({ timeout: 30000 });
    const fila = pend.locator('li', { hasText: 'día de pierna' });
    check((await fila.count()) === 1, 'el coach ve la pregunta nueva en «Preguntas por contestar»');
    await axe(p2, errores, 'preguntas por contestar');
    await foto(p2, 'a-pendientes', p2.locator('.c19-pendientes'));
    await fila.getByRole('button', { name: /Contestar/ }).click();
    const hc = p2.locator('[role=dialog]').last();
    await hc.waitFor({ timeout: 10000 });
    check(/día de pierna/.test((await hc.textContent()) || ''), '«Contestar» abre la pregunta con sus comentarios');
    await p2.keyboard.press('Escape'); await p2.waitForTimeout(400);
    await cerrarHojas(p2);
    // (A2 #45) El calendario del mes: los eventos, lo programado, los retos y las competiciones, en una sola vista
    const prox = p2.locator('details[data-plegable-eq="proximos"]');
    if (await prox.count() && (await prox.getAttribute('open')) == null) await prox.locator('summary').click();
    await p2.getByRole('button', { name: 'Ver el calendario del mes' }).click();
    const hcal = p2.getByRole('dialog', { name: 'Calendario del mes' });
    await hcal.locator('.ceq-tabla').waitFor({ timeout: 15000 });
    await hcal.locator('.c19-cal-leyenda').waitFor({ timeout: 15000 });
    const ley = (await hcal.locator('.c19-cal-leyenda').textContent()).replace(/\s+/g, ' ');
    check(/Eventos y quedadas \d+/.test(ley) && /Retos \d+/.test(ley), `el coach: «Calendario del mes», con la leyenda de lo que hay («${ley.trim()}»)`);
    check((await hcal.locator('.c19-cal-cosa.c19-cal-reto', { hasText: /^Empieza el reto «/ }).count()) >= 1 && (await hcal.locator('.ceq-puntos i.c19-cal-reto').count()) >= 1,
      'los retos del equipo, el día que empiezan (con su punto dorado en el calendario)');
    await axe(p2, errores, 'calendario del mes');
    await foto(p2, 'a2-calendario-mes');
    const diaReto = hcal.locator('.ceq-dia', { has: p2.locator('i.c19-cal-reto') }).first();
    await diaReto.click();
    check(/en el calendario/.test((await diaReto.getAttribute('aria-label')) || '') && (await hcal.locator('.c19-cal-cosa').count()) >= 1
      && (await hcal.locator('.c19-cal-cosa').evaluateAll((l) => l.every((x) => !/\d+ dic/.test(x.textContent)))), 'al tocar un día, lo de ese día (sin repetir la fecha)');
  } catch (e) { check(false, `comunidad del 19/12 (coach): ${e.message.split('\n')[0]}`); } finally { await ctx2.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4174);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nComunidad del 19/12 (tanda A)');
  try { await probarComunidad1219({ navegador, check }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
