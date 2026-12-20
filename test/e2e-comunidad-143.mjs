// (143, 20/12/2026) La comunidad, tanda B2 (segunda parte), de punta a punta en la demo (a 390 px, con accesibilidad):
//   · Rubén contesta la pregunta del día, contesta el pulso, da las gracias a Carlos, mira las horas del equipo y su bingo.
//   · Pelayo, en el Panel: quita su pregunta de hoy (vuelve el ritual del lunes), ve el pulso (sin media con una respuesta), las
//     horas y las gracias; publica un aviso solo para los corredores y crea un evento que se repite cada semana.
//   · Carlos (corredor) ve el aviso; Rubén, no, y ve ya el ritual del lunes.
//   Dentro de e2e.test.mjs:  const { probarComunidad143 } = await import('./e2e-comunidad-143.mjs'); await probarComunidad143({ navegador, check });
//   Suelta:  node test/e2e-comunidad-143.mjs  (con dist/ hecho)
import { createRequire } from 'node:module';
import { irASeccion } from './secciones.mjs';
import { foto } from './fotos.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const axe = async (p, errores, paso) => {
  if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
  const v = await p.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { region: { enabled: false } },
  })).violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
  if (v.length) errores.push(`${paso}: accesibilidad: ${v.join(' || ')}`);
};

export async function probarComunidad143({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', colorScheme: process.env.OSCURO ? 'dark' : 'light', bypassCSP: true });
  // Un lunes: la del día es la que ha puesto el coach (la demo); al quitarla, vuelve el ritual del lunes
  await ctx.clock.install({ time: new Date('2026-12-21T10:00:00+01:00') });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  const cerrar = async () => { for (let i = 0; i < 6; i++) { if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(250); } };
  let primera = true;
  const entrar = async (quien) => {
    if (primera) { await p.goto(`${base}/?demo`); primera = false; } else { await p.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); }); await p.goto(`${base}/?demo`); }
    await p.getByRole('button', { name: quien }).first().click();
    await p.locator('.app.coach, nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
    await irASeccion(p, 'Equipo');
    await p.locator('.equipo').waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
  };
  const pd = () => p.locator('section.c43-pd').first();
  const plegable = async (id) => {
    const d = p.locator(`details[data-plegable-eq="${id}"]`);
    await d.waitFor({ timeout: 20000 });
    if (!(await d.evaluate((x) => x.open))) await d.locator('summary').click();
    return d;
  };
  try {
    // 1. Rubén: la pregunta del día (la del coach), con lo que han contestado Carlos y Lucía
    await entrar(/Rubén/);
    await pd().waitFor({ timeout: 20000 });
    check((await pd().locator('.c43-pd-q').textContent()) === '¿Qué vais a entrenar hoy?' && (await pd().locator('.c43-pd-mosaico > li').count()) === 2,
      'Rubén ve la pregunta del día y las dos respuestas del equipo');
    await pd().getByRole('button', { name: 'Contestar en una línea' }).click();
    await pd().locator('#c43-pd-r').fill('Espalda y bíceps');
    await axe(p, errores, 'contestar la pregunta del día');
    await pd().getByRole('button', { name: 'Contestar' }).click();
    await pd().locator('.c43-pd-burbuja.c43-yo').waitFor({ timeout: 10000 });
    check(/Espalda y bíceps/.test(await pd().locator('.c43-pd-burbuja.c43-yo').textContent()), 'contesta en una línea: su respuesta, resaltada');
    await foto(p, 'b2a-pregunta-dia', pd());
    // 2. El pulso: una pregunta al mes, anónima
    const pulso = p.locator('section.c43-pulso');
    await pulso.waitFor({ timeout: 20000 });
    await axe(p, errores, 'el pulso del equipo');
    await foto(p, 'b2a-pulso', pulso);
    await pulso.getByRole('button', { name: '4: A gusto' }).click();
    await pulso.waitFor({ state: 'detached', timeout: 10000 });
    check(true, 'contesta el pulso (4, «A gusto») y la tarjeta se va');
    // 3. Las gracias
    const gr = await plegable('gracias');
    check((await gr.locator('.c43-gr-item').count()) >= 1, 've las gracias de la semana');
    await gr.getByRole('button', { name: /Dar las gracias/ }).click();
    const hoja = p.locator('[role=dialog]').last();
    await hoja.locator('#c43-gr-para').selectOption({ label: 'Carlos V.' });
    await hoja.locator('#c43-gr-txt').fill('por la idea del rodaje del domingo');
    await axe(p, errores, 'dar las gracias');
    await hoja.getByRole('button', { name: 'Dar las gracias' }).click();
    await gr.getByText('«por la idea del rodaje del domingo»').waitFor({ timeout: 10000 });
    check(/Tú/.test(await gr.locator('.c43-gr-item', { hasText: 'rodaje del domingo' }).textContent()), 'da las gracias a Carlos: sale en la lista');
    await foto(p, 'b2a-gracias', gr);
    // 4. Cuándo entrena el equipo
    const hr = await plegable('horas');
    check((await hr.locator('.c43-hr-graf, .c43-hr-pocos').count()) === 1, 'cuándo entrena el equipo (la gráfica, o «hacen falta 3»)');
    await axe(p, errores, 'las horas del equipo');
    await foto(p, 'b2a-horas', hr);
    await p.waitForTimeout(1500);   // (la demo guarda con un poco de retraso)
    // 5. El bingo, en Retos
    await p.getByRole('tab', { name: 'Retos' }).click();
    const bingo = p.locator('section.c43-bingo');
    await bingo.waitFor({ timeout: 20000 });
    check((await bingo.locator('.c43-bg-c').count()) === 9 && (await bingo.locator('.c43-bg-c.c43-hecha').count()) >= 2, 'el bingo de diciembre: nueve casillas, las de la pregunta y las gracias ya marcadas');
    await axe(p, errores, 'el bingo del mes');
    await foto(p, 'b2a-bingo', bingo);
    // 6. Pelayo, en el Panel
    await entrar(/Pelayo/);
    await p.getByRole('tab', { name: 'Panel' }).click();
    const rit = p.locator('section.c43-rituales');
    await rit.waitFor({ timeout: 20000 });
    const hoyFila = rit.locator('.c43-rt-dia').first();
    await hoyFila.getByRole('button', { name: /^Quitar la mía/ }).click();
    await hoyFila.getByText('¿Cuál es tu objetivo de esta semana?').waitFor({ timeout: 10000 });
    check(true, 'el coach quita su pregunta de hoy: vuelve el ritual del lunes');
    check(/1 respuesta: la media sale con 3 o más/.test(await p.locator('.c43-pu-coach').textContent()), 'el pulso: una respuesta, sin media (sale con 3 o más)');
    check(/Rubén M\./.test(await p.locator('section', { has: p.locator('#c43-gr-t') }).textContent()), 'el coach ve las gracias');
    await axe(p, errores, 'el panel del coach con lo de la 143');
    await foto(p, 'b2a-panel-coach', rit);
    await p.waitForTimeout(1500);
    // 7. Un aviso solo para los corredores
    await p.getByRole('tab', { name: 'Muro' }).click();
    await p.locator('#c43-grupo').waitFor({ timeout: 20000 });
    await p.locator('#c43-grupo').selectOption('corredores');
    await p.locator('.compositor textarea').first().fill('Domingo, rodaje largo en grupo');
    await axe(p, errores, 'publicar para un grupo');
    await p.locator('.compositor').getByRole('button', { name: /^Publicar/ }).first().click();
    const avisoC = p.locator('article', { hasText: 'Domingo, rodaje largo en grupo' }).first();
    await avisoC.waitFor({ timeout: 10000 });
    check(/Para los corredores/.test(await avisoC.textContent()), 'el aviso sale con «Para los corredores»');
    // 8. Un evento que se repite cada semana
    await p.getByRole('button', { name: /Nuevo evento/ }).first().click();
    const he = p.locator('[role=dialog]').last();
    await he.locator('#ev-titulo').fill('Rodaje del sábado');
    await he.locator('#ev-lugar').fill('El Retiro');
    await he.locator('#ev-repetir').selectOption('4');
    await axe(p, errores, 'un evento que se repite');
    await he.getByRole('button', { name: 'Crear el evento' }).click();
    await p.getByText(/Evento creado, y 4 semanas más/).first().waitFor({ timeout: 10000 });
    check(true, 'crea un evento que se repite cuatro semanas más');
    await p.waitForTimeout(1500);
    // 9. Carlos ve el aviso; Rubén no, y ve el ritual del lunes
    await entrar(/Carlos/);
    await p.locator('article', { hasText: 'Domingo, rodaje largo en grupo' }).first().waitFor({ timeout: 20000 });
    check(true, 'Carlos (corredor) ve el aviso para los corredores');
    await entrar(/Rubén/);
    await pd().waitFor({ timeout: 20000 });
    check((await pd().locator('.c43-pd-q').textContent()) === '¿Cuál es tu objetivo de esta semana?' && (await p.locator('article', { hasText: 'Domingo, rodaje largo en grupo' }).count()) === 0,
      'Rubén no ve el aviso de los corredores y ve el ritual del lunes');
    await foto(p, 'b2a-ritual-lunes', pd());
  } catch (e) {
    check(false, `comunidad 143: ${e.message.split('\n')[0]}`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/b2a-fallo.png`, fullPage: true }).catch(() => {});
  } finally { await ctx.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4177);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nLa comunidad, tanda B2 (143)');
  try { await probarComunidad143({ navegador, check, base: 'http://localhost:4177' }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
