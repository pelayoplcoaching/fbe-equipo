// (141) La comunidad, tanda del 19/12, primera parte con base, en la demo (que hace lo mismo que la migración) y a 390 px: la llama
// del equipo y la temporada en Ranking, un reto entre amigos con su código (Rubén lo crea y Carlos entra), «Mis personas» y su
// filtro del muro, el gimnasio y el estado, una competición con «Desear suerte» y «Me ha servido» en un comentario.
//   node test/e2e-comunidad-141.mjs   (con dist/ ya construido)
import { createRequire } from 'node:module';
import { irASeccion, subProgreso } from './secciones.mjs';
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
const cerrarHojas = async (p) => { for (let i = 0; i < 6; i++) { if (!(await p.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(250); } };

export async function probarComunidad141({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', colorScheme: process.env.OSCURO ? 'dark' : 'light', bypassCSP: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  const entrar = async (quien) => {
    await p.evaluate(() => { try { localStorage.removeItem('fbe-demo-v2-sesion'); } catch { /* */ } }).catch(() => {});
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: quien }).first().click();
    await p.locator('nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200);
    await cerrarHojas(p);
    await irASeccion(p, 'Equipo');
    await p.locator('.equipo').waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200);
    await cerrarHojas(p);
  };
  try {
    await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
    await p.goto(`${base}/?demo`);
    await entrar(/Rubén/);
    // La llama y la temporada, en Ranking
    await p.getByRole('tab', { name: /Ranking/ }).click();
    const llama = p.locator('.c41-llama');
    await llama.waitFor({ timeout: 15000 });
    check(/La llama del equipo: \d+ semanas?/.test(await llama.textContent()) && /al menos el 60 % del equipo/.test(await llama.textContent()), 'en Ranking, la llama del equipo, con su porcentaje');
    const temp = p.locator('.c41-temporada');
    const tt = (await temp.textContent()).replace(/\s+/g, ' ');
    check(/Temporada: (invierno|primavera|verano|otoño) \d{4}/.test(tt) && /Rubén M\. \(tú\)\s*\d+ semanas?/.test(tt) && !/\bkg\b|kilos/.test(tt), `y la temporada: semanas completas y sesiones de cada uno («${tt.slice(0, 50)}…»)`);
    await axe(p, errores, 'ranking con la llama y la temporada');
    await foto(p, 'b-llama', llama); await foto(p, 'b-temporada', temp);
    // Un reto entre amigos
    await p.getByRole('tab', { name: /Retos/ }).click();
    const amigos = p.locator('.c41-amigos');
    await amigos.waitFor({ timeout: 15000 });
    await amigos.getByRole('button', { name: /Crear uno/ }).click();
    const h = p.getByRole('dialog', { name: 'Reto entre amigos' });
    await h.locator('#c41-ra-titulo').fill('Diciembre sin fallar');
    await axe(p, errores, 'crear un reto entre amigos');
    await foto(p, 'b-reto-crear', h);
    await h.getByRole('button', { name: 'Crear el reto' }).click();
    const codigo = ((await h.locator('.c41-codigo-grande').textContent({ timeout: 10000 })) || '').trim();
    await foto(p, 'b-reto-codigo', h);
    check(/^[A-HJ-NP-Z2-9]{6}$/.test(codigo), `Rubén crea un reto de meta común y la app le da su código (${codigo})`);
    await h.getByRole('button', { name: 'Hecho' }).click();
    const reto = amigos.locator('.c41-reto', { hasText: 'Diciembre sin fallar' });
    await reto.waitFor({ timeout: 10000 });
    check(/Meta común/.test(await reto.textContent()) && /de 20 sesiones entre todos/.test(await reto.textContent()) && (await reto.locator('.c41-persona').count()) === 1, 'y lo ve en «Entre amigos», con lo que lleva');
    await foto(p, 'b-amigos', amigos);
    // Su gimnasio y su estado, en los ajustes
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.getByRole('button', { name: 'Ajustes de la comunidad' }).click();
    const aj = p.getByRole('dialog', { name: 'Ajustes de la comunidad' });
    await aj.locator('#c41-gim').fill('Gimnasio Central');
    await aj.getByRole('button', { name: 'Guardar el gimnasio' }).click();
    await aj.getByRole('button', { name: /De guardias/ }).click();
    await p.waitForTimeout(500);
    await axe(p, errores, 'ajustes con el gimnasio y el estado');
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    // Una competición
    const plegable = p.locator('details[data-plegable-eq="competiciones"]');
    await plegable.locator('> summary').click();
    await plegable.getByRole('button', { name: /Apuntar una competición/ }).click();
    const hc = p.getByRole('dialog', { name: 'Apuntar una competición' });
    await hc.locator('#c41-co-t').fill('Campeonato regional');
    const en20 = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
    await hc.locator('#c41-co-f').fill(en20);
    await hc.getByRole('button', { name: 'Apuntarla' }).click();
    await plegable.locator('.c41-comp-fila', { hasText: 'Campeonato regional' }).waitFor({ timeout: 10000 });
    check(/Tú · Powerlifting/.test(await plegable.textContent()), 'Rubén apunta su competición: el equipo la ve en «Competiciones»');

    await p.waitForTimeout(1200);   // (la demo guarda con un pequeño retraso: que la competición quede guardada antes de cambiar de persona)
    // Carlos: entra en el reto con el código, ve el gimnasio de Rubén, le sigue de cerca y le desea suerte
    await entrar(/Carlos/);
    await p.getByRole('tab', { name: /Retos/ }).click();
    await p.locator('.c41-amigos').getByRole('button', { name: 'Tengo un código' }).click();
    const hk = p.getByRole('dialog', { name: 'Entrar en un reto' });
    await hk.locator('#c41-cod').fill(codigo.toLowerCase());
    await hk.getByRole('button', { name: 'Entrar' }).click();
    const reto2 = p.locator('.c41-reto', { hasText: 'Diciembre sin fallar' });
    await reto2.waitFor({ timeout: 10000 });
    check((await reto2.locator('.c41-persona').count()) === 2 && /Salir del reto/.test(await reto2.textContent()), 'Carlos entra con el código: ya son dos en el reto');
    await foto(p, 'b-reto-dos', reto2);
    await p.evaluate(() => window.scrollTo(0, 0));
    const pl2 = p.locator('details[data-plegable-eq="competiciones"]');
    if (!(await pl2.evaluate((d) => d.open))) await pl2.locator('> summary').click();
    await pl2.getByRole('button', { name: /Desear suerte/ }).click();
    await pl2.getByRole('button', { name: /Suerte deseada/ }).waitFor({ timeout: 10000 });
    check(/1 persona le desea suerte/.test(await pl2.textContent()), 'y le desea suerte a Rubén en su competición');
    await foto(p, 'b-competiciones', pl2);
    await p.getByRole('tab', { name: /Ranking/ }).click();
    // (29/12/2026) los primeros días del trimestre aún no ha sumado nada y no sale en la temporada: por el ranking de la semana
    const enTemp = p.locator('.c41-temporada').getByRole('button', { name: /Rubén/ });
    await p.locator('.c41-temporada').waitFor({ timeout: 15000 });
    await ((await enTemp.count()) ? enTemp : p.locator('.podio-persona', { hasText: /Rubén/ })).first().click();
    const hp = p.getByRole('dialog', { name: 'Perfil en el equipo' });
    await hp.locator('.c41-ficha-perfil').waitFor({ timeout: 15000 });
    const ficha = (await hp.locator('.c41-ficha-perfil').textContent()).replace(/\s+/g, ' ');
    check(/De guardias/.test(ficha) && /Entrena en Gimnasio Central/.test(ficha), 'en el perfil de Rubén: su estado y dónde entrena');
    await hp.getByRole('button', { name: /Añadir a «Mis personas»/ }).click();
    await hp.getByRole('button', { name: /En «Mis personas»/ }).waitFor({ timeout: 10000 });
    await hp.getByLabel('Avisarme cuando publique').check();
    await p.waitForTimeout(400);
    await axe(p, errores, 'perfil con la ficha y «Mis personas»');
    await foto(p, 'b-perfil', hp);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await p.getByRole('tab', { name: /Muro/ }).click();
    const chip = p.locator('.filtros-muro [data-filtro="personas"]');
    await chip.waitFor({ timeout: 15000 });
    await chip.click();
    await p.waitForTimeout(1200);
    const autores = await p.locator('.muro article.post').evaluateAll((l) => l.map((a) => /Rubén M\./.test(a.textContent)));
    check(autores.length >= 1 && autores.every(Boolean), `el filtro «Mis personas» del muro: solo lo de Rubén (${autores.length})`);
    check(!(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), 'todo cabe a 390 px');
    // Un vídeo de técnica, en el muro: Rubén comparte el suyo (con su corrección) y Carlos lo ve
    await entrar(/Rubén/);
    await p.locator('nav.tabs .tab', { hasText: 'Progreso' }).first().click();
    await subProgreso(p, 'fuerza');
    await p.locator('.diario-item').first().click();
    const det = p.getByRole('dialog').filter({ has: p.locator('video.medio') }).last();
    await det.locator('video.medio').first().waitFor({ timeout: 15000 });
    const compartir = det.getByRole('button', { name: 'Compartir en el equipo' });
    await compartir.scrollIntoViewIfNeeded();
    await compartir.click();
    const hcv = p.getByRole('dialog', { name: 'Compartir en el equipo' });
    await hcv.locator('#cve-texto').fill('Por fin sale la sentadilla');
    const queSale = (await hcv.locator('.cve-que').textContent()).replace(/\s+/g, ' ');
    check(/No salen los kilos/.test(queSale) && /Lo quitas cuando quieras/.test(queSale), 'antes de compartir un vídeo, la app dice qué se ve y qué no');
    await axe(p, errores, 'compartir un vídeo en el equipo');
    await foto(p, 'v1-hoja');
    await hcv.getByRole('button', { name: 'Compartir el vídeo' }).click();
    await det.getByText('Este vídeo está compartido en el equipo.').waitFor({ timeout: 10000 });
    check(await det.getByRole('button', { name: 'Quitarlo del equipo' }).count() === 1, 'Rubén comparte su vídeo de técnica desde su corrección, y puede quitarlo');
    await p.waitForTimeout(1200);
    await entrar(/Carlos/);
    await p.getByRole('tab', { name: /Muro/ }).click();
    const todo = p.locator('.filtros-muro [data-filtro="todo"]');
    if (await todo.count()) await todo.click();
    const tarjeta = p.locator('.muro article.post', { hasText: 'Por fin sale la sentadilla' }).first();
    await tarjeta.waitFor({ timeout: 15000 });
    await tarjeta.scrollIntoViewIfNeeded();
    const tv = (await tarjeta.locator('.c41-video').textContent({ timeout: 10000 })).replace(/\s+/g, ' ');
    check(/Ver el vídeo de Sentadilla/.test(tv) && /La corrección del coach · técnica 3 de 5/.test(tv) && /Bien: Pie entero apoyado/.test(tv) && /A mejorar: Cadera y pecho suben a la vez/.test(tv) && !/\bkg\b|kilos|tempo/i.test(tv),
      `Carlos lo ve en el muro con la corrección del coach, sin kilos («${tv.slice(0, 90)}…»)`);
    await axe(p, errores, 'el muro con un vídeo de técnica');
    await foto(p, 'b-video-muro', tarjeta.locator('.c41-video'));
    await foto(p, 'v2-muro');
    await tarjeta.getByRole('button', { name: /Ver el vídeo de Sentadilla/ }).click();
    await tarjeta.locator('video.c41-video-v').waitFor({ timeout: 10000 });
    check(/^blob:|^https?:/.test(await tarjeta.locator('video.c41-video-v').getAttribute('src') || ''), 'y al tocarlo, se reproduce ahí mismo');
    await foto(p, 'v3-muro-video');
    check(!(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), 'y cabe a 390 px');
    // El coach propone compartir otro vídeo de Rubén, y Rubén decide
    await p.evaluate(() => { try { localStorage.removeItem('fbe-demo-v2-sesion'); } catch { /* */ } });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Pelayo/ }).first().click();
    await p.locator('nav.tabs').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200);
    await cerrarHojas(p);
    await p.locator('.tab', { hasText: 'Atletas' }).first().click();
    await p.locator('.tarjeta-atleta', { hasText: 'Rubén' }).first().click();
    await p.getByRole('tab', { name: 'Vídeos y fotos' }).click();
    const abrirSinCompartir = async () => {
      await p.locator('.diario-item').first().waitFor({ timeout: 15000 });   // (la lista tarda un poco en salir)
      const n = await p.locator('.diario-item').count();
      for (let k = 0; k < n; k++) {
        await p.locator('.diario-item').nth(k).click();
        const d = p.getByRole('dialog').filter({ has: p.locator('video.medio') }).last();
        await d.locator('video.medio').first().waitFor({ timeout: 15000 });
        await d.locator('.cve').waitFor({ timeout: 10000 }).catch(() => {});
        if (!(await d.getByText(/ompartido en el equipo\./).count())) return d;
        await cerrarHojas(p);
      }
      return null;
    };
    const dc = await abrirSinCompartir();
    await dc.getByRole('button', { name: 'Proponer compartirlo en el equipo' }).click();
    await dc.getByText('Le has propuesto compartirlo en el equipo: falta su respuesta.').waitFor({ timeout: 10000 });
    check(true, 'el coach propone compartir otro vídeo de Rubén: queda a la espera de su respuesta');
    await axe(p, errores, 'la corrección con la propuesta de compartir');
    await foto(p, 'v4-coach');
    await p.waitForTimeout(1200);
    await cerrarHojas(p);
    await entrar(/Rubén/);
    await p.locator('nav.tabs .tab', { hasText: 'Progreso' }).first().click();
    await subProgreso(p, 'fuerza');
    const dr = await abrirSinCompartir();
    const prop = dr.locator('.cve-propuesta');
    await prop.scrollIntoViewIfNeeded();
    check(/Tu coach propone compartir este vídeo en el equipo\./.test(await prop.textContent()) && await prop.getByRole('button', { name: 'No, gracias' }).count() === 1, 'Rubén ve la propuesta en su vídeo, con «Compartirlo» y «No, gracias»');
    await axe(p, errores, 'la propuesta de compartir, vista por el atleta');
    await foto(p, 'v5-propuesta');
    await prop.getByRole('button', { name: 'Compartirlo' }).click();
    await p.getByRole('dialog', { name: 'Compartir en el equipo' }).getByRole('button', { name: 'Compartir el vídeo' }).click();
    await dr.getByText('Este vídeo está compartido en el equipo.').waitFor({ timeout: 10000 });
    check(true, 'y al decir que sí, queda compartido');
    // «Me ha servido», en la respuesta del coach a una pregunta
    await cerrarHojas(p);
    await irASeccion(p, 'Equipo');
    await p.getByRole('tab', { name: /Muro/ }).click();
    const preg = p.locator('.muro article.post', { hasText: /cardio mejor antes o después/ }).first();
    await preg.waitFor({ timeout: 15000 });
    await preg.scrollIntoViewIfNeeded();
    await preg.getByRole('button', { name: /comentario/i }).first().click();
    const sv = p.locator('.c41-servido').first();
    await sv.waitFor({ timeout: 10000 });
    await sv.click();
    await p.locator('.c41-servido[aria-pressed="true"]').first().waitFor({ timeout: 10000 });
    check(/Me ha servido\s*1/.test(await p.locator('.c41-servido[aria-pressed="true"]').first().textContent()), '«Me ha servido» en la respuesta del coach: queda marcado y cuenta');
    await foto(p, 'b-servido', p.locator('.comentario-equipo', { has: p.locator('.c41-servido') }).first());
    await axe(p, errores, 'los comentarios con «Me ha servido»');
  } catch (e) { await p.screenshot({ path: '/tmp/claude-0/-home-claude/487fec0d-58c9-5b31-a1bd-b8463dc638a0/scratchpad/dbg-141-fallo.png' }).catch(() => {}); check(false, `comunidad 141: ${e.message.split('\n').slice(0, 4).join(' / ')}`); } finally { await ctx.close(); }
  check(errores.length === 0, `sin errores de página ni de accesibilidad${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4174);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nComunidad, migración 141');
  try { await probarComunidad141({ navegador, check }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
