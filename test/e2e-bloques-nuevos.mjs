// (23/12/2026) El bloque nuevo de todos, de punta a punta en la demo (/?demo&bloque), un 28 de diciembre: Ana contesta su
// cuestionario en el móvil; Pelayo ve su bloque preparado, lo cambia de plantilla, lo abre en el editor y lo publica; y Ana lo ve en
// Hoy antes de que empiece, sin perder el de ahora. Suelta: node test/e2e-bloques-nuevos.mjs [puerto], con dist/ ya construido.
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarBloquesNuevos({ navegador, check, base = 'http://localhost:4174', capturas = process.env.FBE_CAPTURAS || null }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: capturas ? 2 : 1, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', bypassCSP: true });
  await ctx.clock.install({ time: new Date('2026-12-28T10:00:00+01:00') });
  await ctx.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  let n = 0;
  async function revisar(paso) {
    if (capturas) await p.screenshot({ path: `${capturas}/bloques-${++n}-${paso.replace(/[^a-z0-9]+/gi, '-')}.png` }).catch(() => {});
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
    const tarjeta = p.locator('[data-bloque-nuevo]');
    await tarjeta.waitFor({ timeout: 15000 });
    check((await tarjeta.getAttribute('data-bloque-nuevo')) === 'pendiente' && /empieza el 4 de enero/.test(await tarjeta.textContent()), 'a Ana le sale «Tu próximo bloque empieza el 4 de enero» en Hoy');
    // (28/12/2026) lo primero de Hoy: por encima de la tarjeta de la sesión y sin tener que bajar
    const alto = await tarjeta.evaluate((e) => ({ arriba: e.getBoundingClientRect().top + scrollY, sesion: (document.querySelector('.hero, [class*=hero]')?.getBoundingClientRect().top ?? 0) + scrollY, pantalla: innerHeight }));
    check(alto.arriba < alto.sesion && alto.arriba < alto.pantalla / 2, `la tarjeta va lo primero, encima de la sesión (${Math.round(alto.arriba)} px)`);
    await revisar('hoy');
    await tarjeta.getByRole('button').click();
    const hoja = p.getByRole('dialog');
    await hoja.getByRole('heading', { name: 'Tu próximo bloque' }).last().waitFor({ timeout: 10000 });
    await revisar('portada');
    await hoja.getByRole('button', { name: 'Empezar' }).click();
    const f = p.locator('form[data-paso]');
    const paso = (k) => p.locator(`form[data-paso="${k}"]`).waitFor({ timeout: 8000 });
    const sigue = () => f.locator('.bqn-pie .btn-primario').click();
    const pulsar = async (grupo, nombre) => { const b = f.getByRole('group', { name: grupo }).getByRole('button', { name: nombre, exact: true }); if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click(); };
    const sigueCromo = () => f.locator('.bqn-pie .bqn-seguir').click();
    const discos = () => f.locator('.bqn-disco[data-si]').count();
    await paso('dias');
    check((await discos()) === 0 && (await f.locator('.bqn-lobo').getAttribute('data-si')) === null, 'empieza con la barra vacía y el lobo preguntando');
    await pulsar('Días a la semana', '4'); await pulsar('Días a la semana', '3'); await pulsar('Minutos por sesión', '75');
    check((await f.locator('.bqn-lobo').getAttribute('data-si')) === '' && /3 días, 75 minutos/.test(await f.textContent()), 'al contestar, el lobo reacciona y sale su semana en una línea');
    await revisar('dias'); await sigue(); await paso('objetivo');
    check((await discos()) === 2 && (await p.evaluate(() => document.activeElement?.textContent)) === 'Tu objetivo', 'cada paso mete un disco a cada lado, y el foco va al título del siguiente');
    if (!(await f.locator('.bqn-tarjeta[aria-pressed=true]').count())) await f.getByRole('button', { name: 'Ganar fuerza' }).click();
    await revisar('objetivo'); await sigue(); await paso('musculos');
    // Se elige tocando el cuerpo (la espalda, en la figura de detrás) y se ve también en los botones
    await f.locator('.bqn-cuerpo [data-g="espalda"]').first().click();
    const espalda = f.getByRole('group', { name: '¿Qué músculos quieres priorizar?' }).getByRole('button', { name: 'Espalda', exact: true });
    check((await espalda.getAttribute('aria-pressed')) === 'true' && (await f.locator('.bqn-lobo img').first().getAttribute('data-imagen')) === 'cuest-espalda', 'toca la espalda en el cuerpo: se elige y el lobo la entrena');
    await revisar('musculos'); await sigue(); await paso('lugar');
    await f.getByRole('button', { name: 'En casa' }).click();
    await f.getByRole('group', { name: '¿Qué material tienes a mano?' }).waitFor({ timeout: 4000 });
    await revisar('lugar');
    await f.getByRole('button', { name: 'Gimnasio completo' }).click();
    await sigue(); await paso('ejercicios');
    // En cartas: con el dedo a la derecha, «Quiero»; se deshace; y con su botón
    const carta = f.locator('.bqn-carta:not(.bqn-detras):not(.bqn-sale)'), nombre = async () => (await carta.locator('strong').textContent()).trim();
    const primera = await nombre(), cuantos = f.locator('.bqn-bandeja [role=status]');
    check(/^Espalda, 1 de \d+$/.test((await carta.locator('.mini.num').first().textContent()).trim()), 'las cartas empiezan por su músculo prioritario');
    await carta.scrollIntoViewIfNeeded();
    const c = await carta.boundingBox(), x = c.x + c.width / 2, y = c.y + c.height / 2;
    const deslizar = async (dx) => { await p.mouse.move(x, y); await p.mouse.down(); for (let k = 1; k <= 6; k++) await p.mouse.move(x + (dx * k) / 6, y + 2); await p.mouse.up(); await p.waitForTimeout(150); };
    await deslizar(30);
    check((await nombre()) === primera && !(await cuantos.count()), 'un roce corto no contesta nada');
    await deslizar(150);
    check((await nombre()) !== primera && /^1 que quieres/.test(await cuantos.textContent()), 'deslizar a la derecha: «Quiero», y cae en su fila');
    await f.getByRole('button', { name: 'Deshacer' }).click();
    check((await nombre()) === primera && !(await cuantos.count()), 'y se puede deshacer');
    await deslizar(-150);
    await f.locator('.bqn-votos').getByRole('button', { name: 'Quiero', exact: true }).click();
    check(/^1 que quieres/.test(await cuantos.textContent()), 'a la izquierda, «No quiero»; y con los botones, igual');
    await revisar('cartas');
    await f.getByRole('button', { name: 'Siguiente músculo' }).click();
    check((await f.locator('.bqn-tira [data-cerrado]').textContent()) === 'Espalda' && !/^Espalda/.test(await carta.locator('.mini.num').first().textContent()), 'un músculo terminado se marca en su tira y sale el siguiente');
    // En lista: las mismas marcas
    await f.getByRole('button', { name: 'Verlos en lista' }).click();
    const fila = f.locator('.bqn-musculo[open] .bqn-ej').first(), noQuiere = (await fila.locator('.bqn-nombre').evaluate((n) => n.firstChild.textContent)).trim();
    check(noQuiere === primera && (await fila.getAttribute('data-marca')) === 'n', 'en lista están las mismas marcas');
    // «todos los de ahora»: se marcan de una vez, menos el que acaba de decir que no; y se pueden desmarcar
    const todos = f.getByRole('button', { name: 'Quiero seguir con todos los que hago ahora' });
    await todos.click();
    const marcados = await f.locator('.bqn-musculo summary').allTextContents();
    check((await todos.getAttribute('aria-pressed')) === 'true' && marcados.filter((z) => /que quieres/.test(z)).length > 1 && (await fila.getAttribute('data-marca')) === 'n', 'puede marcar de una vez todos los que hace ahora, menos el que no quiere');
    await todos.click();
    check((await todos.getAttribute('aria-pressed')) === 'false' && !(await cuantos.count()), 'y desmarcarlos igual');
    await revisar('lista-de-ejercicios'); await sigue(); await paso('mas');
    await f.getByRole('button', { name: 'Bien', exact: true }).click();
    await revisar('mas'); await sigue(); await paso('resumen');
    check((await discos()) === 12 && /3 días, 75 minutos/.test(await f.textContent()) && /Prioridad: espalda/.test(await f.textContent()), 'al final, la barra cargada y «Así lo recibe tu coach», con todo lo contestado');
    await revisar('resumen');
    // Cambiar algo desde el resumen vuelve al resumen
    await f.getByRole('button', { name: /^Tus días/ }).click(); await paso('dias');
    await pulsar('Minutos por sesión', '90'); await f.getByRole('button', { name: 'Guardar' }).click(); await paso('resumen');
    check(/3 días, 90 minutos/.test(await f.textContent()), 'desde el resumen cambia una respuesta y vuelve a él');
    await f.getByRole('button', { name: /^Tus días/ }).click(); await paso('dias'); await pulsar('Minutos por sesión', '75'); await f.getByRole('button', { name: 'Guardar' }).click(); await paso('resumen');
    await f.getByRole('button', { name: 'Enviar a tu coach' }).click();
    await hoja.getByRole('heading', { name: '¡Enviado!' }).waitFor({ timeout: 8000 });
    check(/Faltan 7 días/.test(await hoja.textContent()), 'enviado: los días que faltan para empezar');
    await revisar('enviado');
    await p.getByRole('button', { name: 'Hecho', exact: true }).click();
    // Por sorpresa, su cromo: una puerta, dieciséis preguntas que se pueden saltar y el cromo al final
    await hoja.getByRole('heading', { name: /tres minutos más/ }).waitFor({ timeout: 8000 });
    await revisar('puerta');
    await hoja.getByRole('button', { name: 'Venga' }).click();
    const pregunta = (k) => p.locator(`form[data-pregunta="${k}"]`).waitFor({ timeout: 8000 });
    const boton = async () => (await f.locator('.bqn-pie .bqn-seguir').textContent()).trim();
    const escribir = async (nombre, v) => { await f.getByRole('textbox', { name: nombre }).fill(v); };
    await pregunta('apodo'); await escribir('¿Cómo te llaman tus amigos?', 'Anita');
    check((await boton()) === 'Siguiente', 'tras enviarlo, por sorpresa, le ofrece su cromo');
    await revisar('cromo-apodo'); await sigueCromo();
    await pregunta('nacimiento'); await f.locator('#cro-nac').fill('1990-02-30').catch(() => {}); await f.locator('#cro-nac').fill('1990-05-17');
    if (await f.getByRole('switch', { name: /Que el equipo me felicite/ }).count()) await f.getByRole('switch', { name: /Que el equipo me felicite/ }).check();
    await revisar('cromo-nacimiento'); await sigueCromo();
    await pregunta('ciudad'); await f.locator('#cro-ciudad').fill('');
    check((await boton()) === 'Saltar', 'lo que no quiera contar, lo salta');
    await sigueCromo(); await pregunta('oficio'); await sigueCromo();
    await pregunta('plato'); await escribir('¿Cuál es tu plato favorito?', 'hamburguesa con queso'); await escribir('¿Qué no le puede faltar?', 'la cebolla caramelizada');
    check(/Hamburguesa con queso by Anita/.test(await f.textContent()), 've su receta con su nombre: «Hamburguesa con queso by Anita»');
    await f.getByRole('switch', { name: 'Que salga en el recetario con mi nombre' }).check();
    await revisar('cromo-plato'); await sigueCromo(); await pregunta('no_plato'); await sigueCromo();
    await pregunta('musica'); await f.getByRole('button', { name: 'Rock' }).click(); await f.getByRole('button', { name: 'Flamenco' }).click(); await revisar('cromo-musica'); await sigueCromo();
    await pregunta('cancion'); await escribir(/canción pones/, 'Eye of the Tiger'); await sigueCromo();
    await pregunta('ejercicio'); await escribir('Me encanta', 'Peso muerto'); await sigueCromo();
    await pregunta('ritmo'); await f.getByRole('button', { name: 'De trasnochar' }).click();
    check((await f.locator('.bqn-lobo img').first().getAttribute('data-imagen')) === 'cromo-trasnocha', 'el lobo madruga o trasnocha con él');
    await revisar('cromo-ritmo'); await sigueCromo(); await pregunta('tono'); await revisar('cromo-tono'); await sigueCromo();
    await pregunta('porque'); await escribir('¿Por qué entrenas?', 'Porque me sienta bien'); await sigueCromo();
    await pregunta('aficiones'); await f.getByRole('button', { name: 'Montaña' }).click(); await revisar('cromo-aficiones'); await sigueCromo();
    await pregunta('secreto'); await sigueCromo(); await pregunta('equipo'); await f.getByRole('button', { name: 'Una quedada para entrenar' }).click(); await sigueCromo();
    await pregunta('video'); await escribir(/hiciera un vídeo/, 'Cómo respirar en la sentadilla'); await revisar('cromo-video'); await sigueCromo();
    await hoja.getByRole('heading', { name: '¡Aquí está tu cromo!' }).waitFor({ timeout: 8000 });
    const cromo = await hoja.locator('.bqn-cromo').innerText();
    check(/Anita/.test(cromo) && /Eye of the Tiger/.test(cromo) && /De trasnochar/.test(cromo) && !/17|1990|sienta bien/.test(cromo), 'su cromo, con sus gustos y sin su fecha ni lo que solo le cuenta a su coach');
    await revisar('cromo');
    // (en el móvil más pequeño con la letra grande, el cromo se salía por la derecha)
    { await p.setViewportSize({ width: 320, height: 640 }); await p.evaluate(() => { document.documentElement.style.fontSize = '130%'; }); await p.waitForTimeout(200);
      const sobra = await p.evaluate(() => { const h = document.querySelector('[data-paso="cromo-hecho"]').closest('.hoja-dialogo'); return Math.max(h.scrollWidth - h.clientWidth, ...[...h.querySelectorAll('.bqn-cromo, .btn')].map((x) => Math.round(x.getBoundingClientRect().right - innerWidth))); });
      check(sobra <= 0, `en un móvil de 320 puntos con la letra al 130 %, el cromo entra entero (${sobra})`);
      await p.evaluate(() => { document.documentElement.style.fontSize = ''; }); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(200); }
    await hoja.getByRole('button', { name: 'Compartirlo' }).click();
    await p.waitForFunction(() => [...document.querySelectorAll('[role=dialog] img')].some((i) => /^blob:/.test(i.src) && i.naturalWidth >= 1080), null, { timeout: 15000 });
    if (capturas) await p.screenshot({ path: `${capturas}/bloques-compartir-cromo.png` });
    check(true, 'y lo puede compartir como imagen');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await hoja.getByRole('button', { name: 'Listo' }).click();
    await p.locator('[data-bloque-nuevo="enviado"]').waitFor({ timeout: 8000 });
    check(/ya tiene tus respuestas/.test(await tarjeta.textContent()), 'y la tarjeta le dice que su coach ya lo tiene');
    await revisar('hoy-enviado');

    await entrar('Pelayo');
    const suya = p.locator('.bqc-tarjeta');
    await suya.waitFor({ timeout: 15000 });
    check(/1 de \d+ han contestado/.test(await suya.textContent()), `a Pelayo, en Atletas, cuántos han contestado [${(await suya.locator('span').first().textContent()).trim()}]`);
    const d = p.getByRole('dialog');
    await suya.getByRole('button', { name: 'Un atleta te cuenta cosas suyas' }).click();
    await d.getByText('Hamburguesa con queso by Anita').waitFor({ timeout: 8000 });
    await revisar('cromos-coach');
    await d.getByRole('button', { name: 'Vídeos' }).click();
    check(/Cómo respirar en la sentadilla/.test(await d.textContent()), 'y las listas de lo que cuentan: platos, canciones, vídeos y planes');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await suya.getByRole('button', { name: 'Verlos' }).click();
    const deAna = d.locator('.bqc-fila', { hasText: 'Ana' });
    await deAna.waitFor({ timeout: 10000 });
    await p.waitForFunction(() => ![...document.querySelectorAll('.bqc-fila')].some((x) => /Preparando/.test(x.textContent)), null, { timeout: 15000 });
    await revisar('lista');
    check(/Contestado/.test(await deAna.textContent()) && /\d+ → \d+ series/.test(await deAna.textContent()), `el bloque de Ana, ya preparado [${(await deAna.textContent()).slice(0, 90)}]`);
    await deAna.click();
    await d.locator('#bqc-pl').waitFor();
    await revisar('detalle');
    const ejs = await d.locator('.bqc-ejs > li').allTextContents();
    check(ejs.length > 8 && !ejs.some((x) => x.startsWith(noQuiere)) && ejs.some((x) => /RPE 6-7/.test(x)) && ejs.some((x) => /RPE 8/.test(x)), `su primera semana: ${ejs.length} ejercicios, sin «${noQuiere}», los básicos a RPE 6-7 y los accesorios a RPE 8`);
    const total = (await d.locator('.bqc-tabla tfoot td').allTextContents()).map(Number);
    check(total[0] > 0 && Math.abs(total[0] - total[1]) <= 2, `con las series que llevaba (${total.join(' → ')})`);
    const nuevos = () => d.locator('.bqc-ejs .bqc-marca', { hasText: 'Nuevo' }).count(), n0 = await nuevos();
    await d.getByRole('group', { name: 'Accesorios' }).getByRole('button', { name: 'Dejar los suyos' }).click();
    await p.waitForTimeout(300);
    const n1 = await nuevos();
    await d.getByRole('group', { name: 'Accesorios' }).getByRole('button', { name: 'Cambiar la mitad' }).click();
    await p.waitForTimeout(300);
    check(n0 > n1 && (await nuevos()) === n0, `le cambia parte de los accesorios (${n0} nuevos) y Pelayo puede dejarle los suyos (${n1})`);
    await d.locator('#bqc-pl').selectOption({ label: 'Full body 2 días' });
    await p.waitForFunction(() => /Pide 3 días y este bloque tiene 2/.test(document.querySelector('.bqc-avisos')?.textContent || ''), null, { timeout: 5000 });
    check(true, 'puede elegir otra plantilla: se rehace y avisa de que no son sus días');
    await d.locator('#bqc-pl').selectOption({ label: 'Torso-pierna 3 días' });
    await d.getByRole('button', { name: 'Abrir en el editor' }).click();
    const sel = p.getByRole('combobox', { name: 'Bloque', exact: true });
    await sel.waitFor({ timeout: 15000 });
    await p.waitForFunction(() => /Torso-pierna 3 días/.test(document.querySelector('select[aria-label="Bloque"]')?.selectedOptions[0]?.textContent || ''), null, { timeout: 8000 });
    check(await p.locator('.cp-borrador').first().waitFor({ timeout: 8000 }).then(() => true, () => false), '«Abrir en el editor» lo guarda en borrador y lo abre');

    await entrar('Pelayo');
    await suya.waitFor({ timeout: 15000 });
    check(/1 en borrador/.test(await suya.textContent()), 'queda en borrador');
    await suya.getByRole('button', { name: 'Verlos' }).click();
    await d.getByRole('button', { name: /^Publicar los que han contestado \(1\)/ }).click({ timeout: 15000 });
    await d.getByRole('group', { name: 'Confirmar' }).getByRole('button', { name: 'Publicar' }).click();
    await d.locator('.bqc-fila', { hasText: 'Ana' }).filter({ hasText: 'Publicado' }).waitFor({ timeout: 10000 });
    check(true, 'y lo publica, tras confirmarlo con los nombres delante');

    await entrar('Ana L');
    await p.locator('[data-bloque-nuevo="listo"]').waitFor({ timeout: 15000 });
    await p.locator('[data-bloque-nuevo="listo"]').getByRole('button', { name: 'Abrir mi bloque' }).click();
    await d.locator('.bqn-linea').first().waitFor({ timeout: 8000 });
    await revisar('listo');
    check((await d.locator('.bqn-linea').count()) === ejs.length || (await d.locator('.bqn-linea').count()) > 8, 'a Ana le sale «Tu bloque nuevo está listo», lo abre y lo lee antes de que empiece');
    await p.keyboard.press('Escape');
    check(errores.length === 0, `sin errores, sin desbordes y accesible${errores.length ? `: ${errores.slice(0, 4).join(' ## ')}` : ''}`);
  } finally { await ctx.close(); }
}

// Suelta
if (process.argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const puerto = Number(process.argv[2]) || 4196, srv = await servir(new URL('../dist', import.meta.url).pathname, puerto);
  const navegador = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  let ok = 0, mal = 0;
  try { await probarBloquesNuevos({ navegador, base: `http://localhost:${puerto}`, check: (c, m) => { if (c) ok++; else mal++; console.log(`  ${c ? '✓' : '✗'} ${m}`); } }); } catch (e) { mal++; console.log('  ✗', e.message.split('\n').slice(0, 8).join('\n    ')); }
  console.log(`\n${ok} correctas, ${mal} fallidas`);
  await navegador.close(); srv.close(); process.exit(mal ? 1 : 0);
}
