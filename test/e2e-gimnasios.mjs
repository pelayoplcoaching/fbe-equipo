// (24/12/2026) El directorio de gimnasios, de punta a punta en la demo (/?demo&bloque): Ana busca el suyo desde el cuestionario del
// bloque y marca qué hay, lo cambia en su perfil por uno que no está en la lista; y Pelayo ve dónde entrena, qué no hay allí al
// programarle y el directorio con su mapa. Suelta: node test/e2e-gimnasios.mjs [puerto], con dist/ ya construido.
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarGimnasios({ navegador, check, base = 'http://localhost:4174', capturas = process.env.FBE_CAPTURAS || null }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: capturas ? 2 : 1, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', bypassCSP: true });
  await ctx.clock.install({ time: new Date('2026-12-28T10:00:00+01:00') });
  await ctx.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  let n = 0;
  async function revisar(paso) {
    if (capturas) await p.screenshot({ path: `${capturas}/gimnasios-${++n}-${paso.replace(/[^a-z0-9]+/gi, '-')}.png` }).catch(() => {});
    const vista = p.viewportSize().width, ancho = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('[role=dialog]')].map((x) => (x.scrollWidth > x.clientWidth ? 9999 : 0))));
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document.querySelector('[role=dialog]') || document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }, rules: { region: { enabled: false } } }))
      .violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((x) => x.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
  }
  const entrar = async (quien) => {
    await p.waitForTimeout(600);   // (la demo guarda lo suyo 150 ms después del último cambio)
    await p.goto(`${base}/?demo&bloque`);
    const cambiar = p.getByRole('button', { name: 'Cambiar de cuenta' }), persona = p.locator('button.persona', { hasText: quien });
    await cambiar.or(persona).first().waitFor({ timeout: 20000 });
    for (let i = 0; i < 8 && !(await persona.isVisible().catch(() => false)); i++) { await p.keyboard.press('Escape'); await cambiar.first().click({ timeout: 2500 }).catch(() => {}); await p.waitForTimeout(400); }
    await persona.click();
    await persona.waitFor({ state: 'detached', timeout: 15000 });
    await p.waitForTimeout(1500);
    for (let i = 0; i < 4 && (await p.locator('[role=dialog]').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); }
  };
  try {
    await entrar('Ana L');
    await p.locator('[data-bloque-nuevo]').getByRole('button').click();
    await p.getByRole('dialog').getByRole('button', { name: 'Empezar' }).click();
    const f = p.locator('form[data-paso]'), paso = (k) => p.locator(`form[data-paso="${k}"]`).waitFor({ timeout: 8000 }), sigue = () => f.locator('.bqn-pie .btn-primario').click();
    await paso('dias');
    const min = f.getByRole('group', { name: 'Minutos por sesión' }).getByRole('button', { name: '75' }); if ((await min.getAttribute('aria-pressed')) !== 'true') await min.click();
    await sigue(); await paso('objetivo'); await sigue(); await paso('musculos'); await f.getByRole('button', { name: 'Ninguno en especial' }).click(); await sigue(); await paso('lugar');
    await f.getByRole('button', { name: 'En casa' }).click();
    check(!(await f.getByRole('button', { name: 'Buscar mi gimnasio' }).count()), 'en casa no se le pregunta por su gimnasio');
    await f.getByRole('button', { name: 'Gimnasio completo' }).click();
    await f.getByRole('button', { name: 'Buscar mi gimnasio' }).click();
    const h = p.getByRole('dialog').last(), q = h.getByRole('searchbox', { name: 'Buscar gimnasio' });
    await h.getByText(/gimnasios de toda España/).waitFor({ timeout: 15000 });
    check(await q.evaluate((x) => x === document.activeElement) && /1\d\.\d{3} gimnasios/.test(await h.textContent()), 'en un gimnasio, sí: se abre el buscador, listo para escribir, con más de diez mil');
    await revisar('buscar');
    await q.fill('zzzz'); check(/No sale ninguno/.test(await h.textContent()) && await h.getByRole('button', { name: /lo escribo yo$/ }).count() === 1, 'si no sale, lo puede escribir');
    await q.fill('vivagym leganes'); const primero = h.locator('.gim-fila').first(); await primero.waitFor();
    const nombre = (await primero.locator('strong').textContent()).trim();
    check(/^VivaGym/.test(nombre) && /Leganés/.test(await primero.textContent()), `busca por cadena y ciudad, sin tildes [${nombre}]`);
    await revisar('resultados');
    await primero.click(); await h.getByRole('button', { name: 'Entreno aquí' }).waitFor(); await h.getByText('Horario', { exact: true }).waitFor({ timeout: 10000 });
    const ficha = await h.textContent(), mapas = await h.getByRole('link', { name: 'Fotos y opiniones en Google Maps' }).getAttribute('href');
    check(/Lunes a viernes/.test(ficha) && /Horario/.test(ficha) && mapas.startsWith('https://www.google.com/maps/search/?api=1&query=VivaGym'), 'su ficha: dirección, horario y el enlace a Google Maps');
    await revisar('ficha');
    await h.getByRole('button', { name: 'Entreno aquí' }).click();
    const todo = h.getByRole('button', { name: 'Hay de todo' }); await todo.waitFor(); await todo.click();
    for (const x of ['Hack squat', 'Péndulo', 'Belt squat', 'GHD', 'Prensa']) await h.getByRole('button', { name: x, exact: true }).click();
    await h.getByRole('button', { name: '40', exact: true }).click(); await h.locator('textarea').fill('Solo hay un rack.');
    await revisar('marcar');
    await h.getByRole('button', { name: 'Guardar', exact: true }).click();
    const suyo = f.locator('.gim-suyo'); await suyo.waitFor();
    check((await p.getByRole('dialog').count()) === 1 && (await suyo.textContent()).includes(nombre) && /Has marcado qué hay/.test(await suyo.textContent()), 'marca lo que hay en un minuto, se cierra solo y sigue donde estaba');
    await revisar('lugar');
    await sigue(); await paso('ejercicios'); await sigue(); await paso('mas'); await f.getByRole('button', { name: 'Bien', exact: true }).click(); await sigue(); await paso('resumen');
    check((await f.textContent()).includes(nombre), 'su gimnasio sale en lo que recibe su coach');
    await sigue(); await p.getByRole('heading', { name: '¡Enviado!' }).waitFor({ timeout: 10000 });

    // Pelayo: el bloque preparado sin lo que no hay, su ficha, el editor y el directorio
    await entrar('Pelayo');
    await p.locator('.bqc-tarjeta').getByRole('button', { name: 'Verlos' }).click();
    const deAna = p.locator('.bqc-fila', { hasText: 'Ana L' }); await deAna.waitFor({ timeout: 20000 }); await p.waitForFunction(() => ![...document.querySelectorAll('.bqc-fila')].some((x) => /Preparando/.test(x.textContent)), null, { timeout: 15000 }); await deAna.click();
    const d = p.getByRole('dialog').last(); await d.getByText('Su gimnasio').waitFor({ timeout: 8000 });
    check((await d.textContent()).includes(nombre), 'a Pelayo, en el bloque de Ana, su gimnasio');
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await p.evaluate(() => { location.hash = '#biblioteca'; }); await p.getByRole('tab', { name: 'Gimnasios' }).click();
    const de = p.locator('.gim-de > li').first(); await de.waitFor({ timeout: 10000 });
    check(/Ana L/.test(await de.textContent()) && /No hay prensa, hack squat, péndulo, belt squat, GHD\./.test(await de.textContent()), `en la biblioteca, los gimnasios de sus atletas y qué no hay [${(await de.textContent()).slice(-60)}]`);
    await revisar('coach-suyos');
    await p.getByRole('button', { name: 'Directorio' }).click(); await p.locator('.gim-mapa svg').waitFor({ timeout: 15000 });
    check((await p.locator('.gim-mapa path').count()) === 52, 'y el directorio, con el mapa de las 52 provincias');
    await revisar('coach-mapa');
    await p.getByRole('combobox', { name: 'Provincia' }).selectOption({ index: 1 + (await p.getByRole('combobox', { name: 'Provincia' }).locator('option').allTextContents()).slice(1).findIndex((t) => /^Asturias/.test(t)) });
    const lista = p.locator('.gim-lista .gim-fila'); await lista.first().waitFor();
    check((await lista.allTextContents()).every((t) => /Asturias/.test(t)), 'una provincia, sus gimnasios');
    await p.getByRole('button', { name: 'Parques y pistas' }).click(); await p.getByRole('searchbox', { name: 'Dónde' }).fill('oviedo'); await p.locator('[data-fuera]').first().waitFor({ timeout: 10000 }); await revisar('coach-fuera'); await p.getByRole('button', { name: 'Directorio' }).click(); await p.locator('.gim-mapa svg').waitFor({ timeout: 15000 });
    await p.getByRole('searchbox', { name: 'Buscar gimnasio' }).fill('mieres'); await lista.first().click(); await p.getByRole('dialog').getByRole('link', { name: /Google Maps/ }).waitFor(); await revisar('coach-ficha'); await p.keyboard.press('Escape');
    await p.evaluate(() => { location.hash = '#atletas'; }); await p.getByText('Ana López').first().click(); await p.waitForTimeout(800);
    const pest = p.getByRole('tab', { name: 'Objetivos' }); if (await pest.count()) await pest.click(); else await p.getByRole('button', { name: 'Objetivos' }).first().click();
    const sec = p.getByRole('region', { name: 'Su gimnasio' }); await sec.waitFor({ timeout: 10000 });
    check((await sec.textContent()).includes(nombre) && /«Solo hay un rack\.»/.test(await sec.textContent()) && /Mancuernas hasta 40 kg/.test(await sec.textContent()), 'y en la ficha de Ana, qué hay, qué no y su nota');

    // Ana lo cambia en su perfil por uno que no está en la lista
    await entrar('Ana L');
    await p.evaluate(() => { location.hash = '#perfil'; }); const fila = p.locator('[data-fila="Abrir tu gimnasio"]');
    if (!(await fila.waitFor({ timeout: 6000 }).then(() => true, () => false))) { await p.getByRole('button', { name: /perfil/i }).first().click(); await fila.waitFor({ timeout: 8000 }); }
    check(await fila.filter({ hasText: nombre }).waitFor({ timeout: 8000 }).then(() => true, () => false), 'en su perfil, «Tu gimnasio»');
    await fila.click(); const g = p.getByRole('dialog').last(); await g.getByRole('button', { name: 'Cambiar qué hay' }).waitFor({ timeout: 8000 }); await revisar('mio');
    // (25/12/2026) y si va a estar fuera: gimnasios, parques con barras y pistas de atletismo de donde sea
    await g.getByRole('button', { name: 'Voy a estar fuera unos días' }).click(); const fu = p.getByRole('dialog', { name: 'Entrenar fuera de casa' }); await fu.waitFor(); await fu.getByRole('button', { name: 'Parques', exact: true }).click(); await fu.getByRole('searchbox', { name: 'Dónde' }).fill('salamanca'); await fu.locator('[data-fuera]').first().waitFor({ timeout: 10000 });
    check(await fu.locator('[data-fuera]').first().getAttribute('data-fuera') === 'b' && /Barras/.test(await fu.locator('[data-fuera]').first().textContent()) && /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=4\d/.test(await fu.locator('[data-fuera]').first().getAttribute('href')), 'si va a estar fuera: los parques de allí, delante los que tienen barras, y se abren en el mapa'); await revisar('fuera-parques');
    // (25/12/2026) «Cerca de mí»: sin permiso lo dice; con él, por distancia (la Puerta del Sol), y nada de eso sale del móvil
    const metros = (t) => { const m = /a ([\d,]+) (m|km)\b/.exec(t); return m ? Number(m[1].replace(',', '.')) * (m[2] === 'km' ? 1000 : 1) : NaN; }, salen = [], apunta = (r) => { if (/40[.,]41|3[.,]70/.test(r.url() + (r.postData() || ''))) salen.push(r.url()); };
    p.on('request', apunta); const cerca = fu.getByRole('button', { name: 'Cerca de mí' });
    await cerca.click(); await fu.getByRole('alert').waitFor(); check(/escribir la ciudad/.test(await fu.getByRole('alert').textContent()), '«Cerca de mí» sin permiso: lo dice y se puede escribir'); await revisar('cerca-sin-permiso');
    await ctx.grantPermissions(['geolocation']); await ctx.setGeolocation({ latitude: 40.4169, longitude: -3.7035 }); await cerca.click(); await fu.getByText('más cercanos, en línea recta').waitFor();
    const lejos = (await fu.locator('[data-fuera]').allTextContents()).map(metros);
    check(lejos.length === 40 && lejos.every((m, i) => m > 0 && (!i || m >= lejos[i - 1])) && lejos[0] < 3000 && await cerca.getAttribute('aria-pressed') === 'true' && await fu.getByRole('searchbox').inputValue() === '', `y con permiso, los 40 parques más cercanos, por distancia (el primero, a ${lejos[0]} m)`); await revisar('cerca-parques');
    await fu.getByRole('button', { name: 'Gimnasios', exact: true }).click(); await fu.locator('[data-gim]').first().waitFor(); check(metros(await fu.locator('[data-gim]').first().textContent()) < 1000, 'los gimnasios, igual'); await revisar('cerca-gimnasios');
    await fu.getByRole('button', { name: 'Parques', exact: true }).click(); await fu.getByRole('searchbox', { name: 'Dónde' }).fill('salamanca'); await fu.getByText(/^Salen /).waitFor(); check(await cerca.getAttribute('aria-pressed') === 'false' && !salen.length, `al escribir, deja de ir por distancia; y la ubicación no sale del móvil${salen.length ? `: ${salen[0]}` : ''}`); p.off('request', apunta);
    await fu.getByRole('button', { name: 'Pistas', exact: true }).click(); await fu.locator('[data-fuera=p]').first().waitFor(); check(/pista|municipal/i.test(await fu.textContent()), 'y las pistas de atletismo, con el aviso de mirar si se puede entrar'); await revisar('fuera-pistas'); await p.keyboard.press('Escape'); await fu.waitFor({ state: 'detached' });
    await g.getByRole('button', { name: 'Entreno en otro' }).click(); await g.getByRole('button', { name: 'Cerca de mí' }).click(); await g.getByText('más cercanos, en línea recta').waitFor(); check(metros(await g.locator('[data-gim]').first().textContent()) < 1000, 'y al buscar el suyo, los de cerca'); await revisar('cerca-el-suyo'); await g.getByRole('searchbox').fill('Box del garaje'); await g.getByRole('button', { name: /lo escribo yo$/ }).click();
    check((await g.getByLabel('Cómo se llama').inputValue()) === 'Box del garaje', 'al escribirlo a mano, empieza por lo que ha buscado');
    await g.getByLabel(/^Ciudad \(y país/).fill('Mieres'); await revisar('a-mano'); await g.getByRole('button', { name: 'Guardar' }).click();
    await g.getByRole('button', { name: 'Ahora no' }).click(); check(/Box del garaje/.test(await g.textContent()) && await g.getByRole('button', { name: 'Marcar qué hay (un minuto)' }).count() === 1, 'lo guarda sin marcar nada, y puede marcarlo luego');
    await g.getByRole('button', { name: 'Quitar mi gimnasio' }).click(); await g.getByRole('searchbox').waitFor(); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    check(/Búscalo y marca qué hay/.test(await fila.textContent()), 'y lo puede quitar');
    // Quien entrena fuera de España: lo escribe sin tener que buscar antes, y marca qué hay como los demás
    await fila.click(); await g.getByRole('searchbox').waitFor(); await g.getByRole('button', { name: /lo escribo yo$/ }).click();
    await g.getByLabel('Cómo se llama').fill('Eisenhalle'); await g.getByLabel(/^Ciudad \(y país/).fill('Berlín, Alemania'); await g.getByRole('button', { name: 'Guardar' }).click();
    await g.getByRole('button', { name: 'Hay de todo' }).click(); await g.getByRole('button', { name: 'Guardar' }).click(); await p.waitForTimeout(500);
    check(/Eisenhalle/.test(await g.textContent()) && /Berlín, Alemania/.test(await g.textContent()) && /Hack squat/.test(await g.textContent()), 'uno de fuera de España, con su ciudad, su país y lo que hay');
    await g.getByRole('button', { name: 'Quitar mi gimnasio' }).click(); await g.getByRole('searchbox').waitFor(); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    // En un móvil de 320 puntos con la letra al 130 %
    await p.setViewportSize({ width: 320, height: 640 }); await p.evaluate(() => { document.documentElement.style.fontSize = '20.8px'; });
    await fila.click(); await p.getByRole('dialog').last().getByRole('searchbox').fill('basic fit madrid'); await p.locator('.gim-fila').first().waitFor(); await revisar('pequeno-resultados');
    await p.locator('.gim-fila').first().click(); await p.getByRole('button', { name: 'Entreno aquí' }).waitFor(); await revisar('pequeno-ficha');
    // un horario partido («9:30 a 14:00 y 17:00 a 20:30») no puede pisar el día (pasó el 24/12/2026)
    await p.getByRole('button', { name: 'Buscar otro' }).click(); await p.getByRole('dialog').last().getByRole('searchbox').fill('vivagym leganes'); await p.locator('.gim-fila').first().click(); await p.locator('.gim-horario').waitFor();
    const horas = await p.evaluate(() => [...document.querySelectorAll('.gim-horario > div')].map((f) => { const caja = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }; const [d, h] = [caja(f.querySelector('dt')), caja(f.querySelector('dd'))]; return { texto: f.textContent, pisa: d.right > h.left + 1 && d.left < h.right - 1 && d.bottom > h.top + 1 && d.top < h.bottom - 1 }; }));
    check(horas.some((h) => / y \d/.test(h.texto)) && !horas.some((h) => h.pisa), `con la letra grande las horas no pisan el día${horas.some((h) => h.pisa) ? `: ${horas.filter((h) => h.pisa).map((h) => h.texto).join(' | ')}` : ''}`);
    check(errores.length === 0, `sin errores, sin desbordes y accesible${errores.length ? `: ${errores.slice(0, 4).join(' ## ')}` : ''}`);
  } finally { await ctx.close(); }
}

// Suelta
if (process.argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const puerto = Number(process.argv[2]) || 4197, srv = await servir(new URL('../dist', import.meta.url).pathname, puerto);
  const navegador = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  let ok = 0, mal = 0;
  try { await probarGimnasios({ navegador, base: `http://localhost:${puerto}`, check: (c, m) => { if (c) ok++; else mal++; console.log(`  ${c ? '✓' : '✗'} ${m}`); } }); } catch (e) { mal++; console.log('  ✗', e.message.split('\n').slice(0, 8).join('\n    ')); }
  console.log(`\n${ok} correctas, ${mal} fallidas`);
  await navegador.close(); srv.close(); process.exit(mal ? 1 : 0);
}
