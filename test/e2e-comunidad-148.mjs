// (148, 20/12/2026) La comunidad, tanda B2 (sexta parte), de punta a punta en la demo (a 390 px, con accesibilidad):
//   · Pelayo, en el Panel: elige la guía y la receta de la semana; y crea una quedada para hoy a las 10:15.
//   · Carlos: ve arriba del muro la guía de la semana (y la abre) y «Cocinamos la misma»: sube su foto; comparte una guía desde
//     Aprende; se apunta a la quedada y, cuando empieza, sube una foto a su álbum.
//   · Rubén ve en el muro la guía compartida (con su tarjeta) y la foto de Carlos con su marca.
//   Dentro de e2e.test.mjs:  const { probarComunidad148 } = await import('./e2e-comunidad-148.mjs'); await probarComunidad148({ navegador, check });
//   Suelta:  node test/e2e-comunidad-148.mjs  (con dist/ hecho)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { irASeccion } from './secciones.mjs';
import { foto } from './fotos.mjs';

const PNG = readFileSync(new URL('../web/iconos/icono-180.png', import.meta.url));
const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const axe = async (p, errores, paso) => {
  if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
  const v = await p.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { region: { enabled: false } },
  })).violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
  if (v.length) errores.push(`${paso}: accesibilidad: ${v.join(' || ')}`);
};
const ancho = async (p, errores, paso) => {
  const w = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  if (w[0] > w[1]) errores.push(`${paso}: la página se desborda en horizontal (${w[0]} > ${w[1]})`);
};

export async function probarComunidad148({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', colorScheme: process.env.OSCURO ? 'dark' : 'light', bypassCSP: true });
  await ctx.clock.install({ time: new Date('2026-12-21T10:00:00+01:00') });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  const cerrar = async () => { for (let i = 0; i < 6; i++) { if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(250); } };
  let primera = true;
  const entrar = async (quien, seccion = 'Equipo') => {
    if (primera) { await p.goto(`${base}/?demo`); primera = false; } else { await p.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); }); await p.goto(`${base}/?demo`); }
    await p.getByRole('button', { name: quien }).first().click();
    await p.locator('.app.coach, nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
    if (!seccion) return;
    await irASeccion(p, seccion);
    await p.locator('.equipo').waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200); await cerrar();
  };
  const tarjeta = () => p.locator('article.evento-equipo', { hasText: 'Pierna y fotos' }).first();
  const abrirTarjeta = async () => {
    if (await tarjeta().isVisible().catch(() => false)) return;
    const enLista = p.getByRole('button', { name: /Pierna y fotos/ }).first();
    if (await enLista.isVisible().catch(() => false)) await enLista.click();
    await tarjeta().waitFor({ timeout: 20000 });
  };
  const subirEnHoja = async (texto, boton = 'Compartir la foto') => {
    const h = p.locator('[role=dialog]').last();
    await h.locator('input[type=file]').setInputFiles([{ name: 'plato.png', mimeType: 'image/png', buffer: PNG }]);
    await h.locator('img.c48-grande').waitFor({ timeout: 10000 });
    if (texto) await h.locator('textarea').fill(texto);
    return h.getByRole('button', { name: boton }).click();
  };
  try {
    // 1. Pelayo: la guía y la receta de la semana, y una quedada para hoy a las 10:15
    await entrar(/Pelayo/);
    await p.getByRole('tab', { name: 'Panel' }).click();
    const panel = p.locator('section.c48-panel');
    await panel.waitFor({ timeout: 20000 });
    await panel.locator('#c48-guia').selectOption({ label: 'Pectoral' });
    await panel.locator('#c48-porque').fill('Esta semana hablamos del pecho: ¿qué ejercicio os funciona?');
    await panel.getByRole('button', { name: 'Ponerla' }).first().click();
    await p.getByText(/Guía de la semana puesta/).first().waitFor({ timeout: 10000 });
    const receta = await panel.locator('#c48-receta option').nth(1).textContent();
    await panel.locator('#c48-receta').selectOption({ index: 1 });
    await panel.locator('#c48-palabras').fill('La hacemos todos y subimos la foto');
    await panel.getByRole('button', { name: 'Ponerla' }).last().click();
    await p.getByText('Receta de la semana puesta').first().waitFor({ timeout: 10000 });
    check((await panel.locator('.c48-actual').count()) === 2 && /Pectoral/.test(await panel.textContent()), `el coach pone la guía (Pectoral) y la receta de la semana (${receta})`);
    await axe(p, errores, 'la semana del equipo (coach)');
    await foto(p, 'b2f-panel', panel);
    await p.getByRole('tab', { name: 'Muro' }).click();
    await p.locator('.c48-guia-sem').waitFor({ timeout: 20000 });
    check(/Pectoral/.test(await p.locator('.c48-guia-sem').textContent()) && /Cocinamos la misma/.test(await p.locator('.c48-receta-sem').textContent()), 'arriba del muro, la guía de la semana y «Cocinamos la misma»');
    await p.getByRole('button', { name: /Nuevo evento/ }).first().click();
    const he = p.locator('[role=dialog]').last();
    await he.locator('#ev-titulo').fill('Pierna y fotos');
    await he.locator('#ev-fecha').fill('2026-12-21');
    await he.locator('#ev-hora').fill('10:15');
    await he.locator('#ev-lugar').fill('Gimnasio Central');
    await he.getByRole('button', { name: 'Crear el evento' }).click();
    await p.getByText(/Evento creado/).first().waitFor({ timeout: 10000 });
    await p.waitForTimeout(1500);
    // 2. Carlos: la guía de la semana y su foto de la receta
    await entrar(/Carlos/);
    const gs = p.locator('.c48-guia-sem');
    await gs.waitFor({ timeout: 20000 });
    check(/hablamos del pecho/.test(await gs.textContent()), 'Carlos ve la guía de la semana y por qué la ha elegido el coach');
    await gs.getByRole('button', { name: 'Abrir la guía' }).click();
    await p.locator('[role=dialog]').last().getByText('Pectoral').first().waitFor({ timeout: 15000 });
    check(true, 'la abre en su hoja, sin salir del muro');
    await cerrar();
    const rs = p.locator('.c48-receta-sem');
    await rs.getByRole('button', { name: 'La he hecho' }).click();
    await axe(p, errores, 'la hoja de «La he hecho»');
    await subirEnHoja('Me ha salido de diez');
    await p.getByText('Foto compartida: el equipo ya la ve').first().waitFor({ timeout: 15000 });
    await rs.locator('.c48-tira-b').first().waitFor({ timeout: 15000 });
    check(/La has hecho tú: la primera/.test(await rs.textContent()) && (await rs.getByRole('button', { name: 'La he hecho' }).count()) === 0, 'sube su foto de la receta: «La has hecho tú: la primera.»');
    await axe(p, errores, 'la semana del equipo (atleta)');
    await ancho(p, errores, 'la semana del equipo');
    await foto(p, 'b2f-semana', p.locator('.c48-semana'));
    // 3. Carlos comparte una guía desde Aprende
    await irASeccion(p, 'Aprende');
    await p.getByText('Tipos de rutina').first().click();
    const bot = p.getByRole('button', { name: 'Compartir en el equipo' }).first();
    await bot.waitFor({ timeout: 20000 });
    await bot.click();
    const hc = p.locator('[role=dialog]').last();
    await hc.locator('textarea').fill('Me ha aclarado cómo repartir la semana');
    await axe(p, errores, 'compartir una guía en el equipo');
    await hc.getByRole('button', { name: 'Compartir' }).click();
    await p.getByText('Guía compartida en el muro del equipo').first().waitFor({ timeout: 10000 });
    check(true, 'comparte «Tipos de rutina» desde Aprende');
    await p.waitForTimeout(800);
    // 4. La quedada: se apunta, empieza y sube una foto a su álbum
    await irASeccion(p, 'Equipo');
    await p.locator('.equipo').waitFor({ timeout: 30000 });
    await abrirTarjeta();
    await tarjeta().getByRole('button', { name: 'Me apunto' }).click();
    await p.waitForTimeout(1500);
    await p.clock.fastForward('00:20:00');
    await p.waitForTimeout(500);
    await irASeccion(p, 'Equipo');
    await abrirTarjeta();
    await tarjeta().getByRole('button', { name: 'Añadir una foto' }).click();
    await subirEnHoja('¡Qué buena quedada!');
    await p.getByText('Foto subida al álbum de la quedada').first().waitFor({ timeout: 15000 });
    await tarjeta().locator('.c48-tira-b').first().waitFor({ timeout: 15000 });
    check(/1 foto/.test(await tarjeta().locator('.c48-album').textContent()), 'cuando empieza la quedada, sube una foto a su álbum');
    await axe(p, errores, 'el álbum de la quedada');
    await ancho(p, errores, 'el álbum de la quedada');
    await foto(p, 'b2f-album', tarjeta());
    await p.waitForTimeout(1500);
    // 5. Rubén: la guía compartida con su tarjeta y la foto de Carlos con su marca
    await entrar(/Rubén/);
    const adj = p.locator('article', { has: p.locator('.c48-adjunto') }).first();
    await adj.waitFor({ timeout: 20000 });
    check(/Guía de Aprende/.test(await adj.textContent()) && /Tipos de rutina/.test(await adj.textContent()) && /cómo repartir la semana/.test(await adj.textContent()), 'Rubén ve en el muro la guía que ha compartido Carlos, con su tarjeta');
    check((await p.locator('.c48-marca').count()) >= 2, 'y las fotos de Carlos, con su marca (la receta de la semana y la quedada)');
    await axe(p, errores, 'el muro con lo compartido');
    await ancho(p, errores, 'el muro con lo compartido');
    await foto(p, 'b2f-muro', adj);
  } catch (e) {
    check(false, `comunidad 148: ${e.message.split('\n')[0]}`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/b2f-fallo.png`, fullPage: true }).catch(() => {});
  } finally { await ctx.close(); }
  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4180);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nLa comunidad, tanda B2 (148)');
  try { await probarComunidad148({ navegador, check, base: 'http://localhost:4180' }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
