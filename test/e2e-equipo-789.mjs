// (27/12/2026) Las tres de FBE Equipo, en la demo, con Pelayo:
//   · la revisión por excepción: qué es «sin novedad», el grupo, por qué los demás van uno a uno, darlos por revisados (con la semana
//     preparada, si se marca), «Deshacer» y el mensaje; y desde el grupo, a uno con calma;
//   · «Qué le ha funcionado» en el informe del bloque de Ana y «Qué ha funcionado en el equipo» desde Atletas;
//   · «Preparar una fecha»: el camino de una competición de fuerza, la descarga con sus días, los intentos y mandárselos; y las marcas de
//     una oposición. Ana ve las fases y la fecha; los intentos, no.
//   Dentro de e2e.test.mjs:  const { probarEquipo789 } = await import('./e2e-equipo-789.mjs'); await probarEquipo789({ navegador, check });
import { createRequire } from 'node:module';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarEquipo789({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  let p = null;
  const hasta = async (fn, ms = 12000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(120); } return !!(await fn().catch(() => false)); };
  const foto = async (nombre) => { if (capturas) await p.screenshot({ path: `${capturas}/${nombre}.png` }); };
  async function revisar(paso) {
    const vista = p.viewportSize()?.width || 1280;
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
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { await b.click(); hecho = true; break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
    }
  };
  async function entrar(ctx, quien) {
    p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: quien }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos();
  }
  const dialogo = () => p.locator('[role=dialog]').last();
  const abrirAna = async (pestana) => {
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: pestana }).first().click();
  };

  // ---------------------------------------------------------------- la revisión por excepción, en el ordenador
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  await entrar(ctx, /Pelayo/);
  await irASeccion(p, 'Revisión semanal');
  const g = p.locator('[data-grupo-sin-novedad]');
  await g.waitFor({ timeout: 20000 });
  check(/Nadie va sin novedad/.test(await g.innerText()) && (await g.locator('.sng-resto li').count()) >= 5, 'con la norma de siempre, en la demo todos tienen algo, y dice qué a cada uno');
  await g.locator('.sng-resto summary').click();
  check(/Molestia 2 de 5/.test(await g.locator('.sng-resto').textContent()) && !/Programa la semana/.test(await g.textContent()), 'el porqué de cada uno (y lo que es trabajo del coach no cuenta)');
  await revisar('la revisión, sin nadie en el grupo');
  check((await g.locator('img.sng-foto').getAttribute('data-imagen')) === 'coach-sin-novedad-nadie', 'con su imagen, según haya grupo o no');
  await foto('equipo789-nadie');
  await g.getByRole('button', { name: 'Qué es «sin novedad»' }).click();
  const nor = p.locator('.sng-norma');
  await nor.waitFor();
  check((await nor.getByRole('button', { name: 'Normal' }).getAttribute('aria-pressed')) === 'true', 'parte de la norma «Normal»');
  await revisar('qué es sin novedad');
  await nor.getByRole('group', { name: 'Sus sesiones de la semana' }).getByRole('button', { name: 'Da igual' }).click();
  await nor.getByRole('group', { name: 'Su progreso' }).getByRole('button', { name: 'Da igual' }).click();
  for (const t of [/Ha mandado el check-in/, /Sin avisos en tu panel/, /Sin mensajes por leer/]) await nor.getByRole('checkbox', { name: t }).uncheck();
  check(await nor.getByText('A tu medida').isVisible(), 'al cambiar algo, va «A tu medida»');
  await nor.getByText('Siempre uno a uno').click();
  await nor.getByRole('checkbox', { name: 'Marta Gil' }).check();
  await nor.getByRole('button', { name: 'Guardar' }).click();
  await hasta(async () => (await g.locator('.sng-lista > li').count()) >= 3);
  const nombres = await g.locator('.sng-lista > li strong').allTextContents();
  check(nombres.includes('Ana López') && !nombres.includes('Rubén Martín') && !nombres.includes('Marta Gil'), 'el grupo cambia al momento: entra quien cumple, y no quien tiene molestias ni quien va siempre uno a uno');
  check(/me ha costado bastante/.test(await g.locator('[data-sng]', { hasText: 'Ana López' }).innerText().catch(() => '')) && !(await p.locator('.revision-lista > .revision-fila', { hasText: 'Ana López' }).count()), 'lo que ha escrito se lee en el propio grupo, y en la lista de abajo ya no se repite');
  await revisar('la revisión, con el grupo');
  check((await g.locator('img.sng-foto').getAttribute('data-imagen')) === 'coach-sin-novedad', 'y con grupo, la de las luces verdes');
  await foto('equipo789-grupo');
  const antes = nombres.length;
  await g.locator('[data-sng]', { hasText: 'Lucía Ferrer' }).getByRole('checkbox').uncheck();
  const casilla = g.locator('.sng-publicar input');
  if (await casilla.count()) await casilla.check();
  const publica = await casilla.count();
  await g.getByRole('button', { name: new RegExp(`Dar por revisados a los ${antes - 1}`) }).click();
  await g.locator('.sng-hecho').waitFor();
  check(new RegExp(`${antes - 1} de \\d+ revisados`).test(await p.locator('.revision-progreso').innerText()) && (await g.locator('.sng-lista > li').count()) === 1, 'dados por revisados de una vez; quien se quitó, se queda');
  check(publica ? /semanas? publicadas?/.test(await p.locator('.aviso-flotante, [role=status], .toast').allInnerTexts().then((x) => x.join(' '))) : true, 'y publica la semana que ya estaba preparada, porque se ha marcado');
  await g.getByRole('button', { name: 'Escribirles' }).click();
  check(/\{nombre\}/.test(await dialogo().locator('textarea').inputValue()) && /Enviar a \d+ atletas/.test(await dialogo().innerText()), 'el mensaje para los del grupo, para cambiarlo antes de mandarlo');
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Deshacer' }).click();
  check(await hasta(async () => (await g.locator('.sng-lista > li').count()) === antes && /^0 de|^\s*0 de/.test(await p.locator('.revision-progreso .fila-entre').innerText())), '«Deshacer» los devuelve al grupo');
  await g.locator('[data-sng]', { hasText: 'Ana López' }).getByRole('button', { name: 'Ver a Ana López con calma' }).click();
  await p.locator('.rev-uno').waitFor();
  check(/Ana López/.test(await p.locator('.rev-uno').innerText()) && /^1 de/.test(await p.locator('.rev-uno-barra strong').innerText()), 'desde el grupo, a uno con calma');
  await p.getByRole('button', { name: 'Ver la lista' }).click();

  // ---------------------------------------------------------------- qué le ha funcionado
  await irASeccion(p, 'Atletas');
  await abrirAna(/Seguimiento/);
  await p.locator('button.fila-semana', { hasText: 'Bloque' }).first().click();
  const q = p.locator('[data-que-funciona]');
  await q.waitFor({ timeout: 20000 });
  const tq = await q.innerText();
  check(/Qué le (está funcionando|ha funcionado)/.test(tq) && /De \d+ ejercicios con datos/.test(tq) && /series a la semana/.test(tq) && /Orienta, no demuestra/.test(tq), 'en el informe del bloque de Ana: qué sube, con cuántas series, y que orienta pero no demuestra');
  check((await q.locator('.qf-tabla tbody tr').count()) >= 3, 'y por músculo');
  await q.getByText('Cómo se calcula').click();
  check(/10\.1186\/s40798-020-00260-z/.test(await q.textContent()), 'cómo se calcula, con su fuente');
  await q.scrollIntoViewIfNeeded();
  await revisar('qué le ha funcionado');
  check((await q.locator('img[data-imagen=coach-que-funciona]').count()) === 1, 'con su imagen');
  await foto('equipo789-funciona');
  if (capturas) { await q.locator('img').first().scrollIntoViewIfNeeded(); await foto('equipo789-funciona-arriba'); }
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  await irASeccion(p, 'Atletas');
  await p.getByRole('button', { name: 'Más de la lista' }).click();
  await p.locator('[data-funciona-abrir]').click();
  await dialogo().locator('.qf-lista').first().waitFor({ timeout: 20000 });
  check(/Uno a uno/.test(await dialogo().innerText()) && /Ana López/.test(await dialogo().innerText()), 'y el equipo entero, desde Atletas');
  const comun = dialogo().locator('.qf-abrir').first();
  if (await comun.count()) { await comun.click(); check((await dialogo().locator('.qf-dentro li').count()) >= 3, 'un ejercicio que comparten tres: quién sube y con cuántas series'); }
  await revisar('qué ha funcionado en el equipo');
  await foto('equipo789-equipo');
  await p.keyboard.press('Escape');
  await ctx.close();

  // ---------------------------------------------------------------- preparar una fecha, en el móvil y a oscuras
  const ctx2 = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, colorScheme: 'dark' });
  await entrar(ctx2, /Pelayo/);
  await abrirAna(/Programa/);
  const plan = p.locator('[data-plan-anual]');
  await plan.waitFor({ timeout: 20000 });
  const dia = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  await plan.getByRole('button', { name: 'Preparar una fecha' }).click();
  await p.locator('#pq-fecha').fill(dia(84));
  await p.locator('#pq-que').fill('el campeonato');
  check(await hasta(async () => /lo ideal son 22: se acorta el principio/.test(await dialogo().innerText())) && /Descarga final/.test(await dialogo().locator('.plan-previa').innerText()), 'el camino se ve antes de guardar, y si falta tiempo se acorta por el principio');
  await revisar('preparar una fecha');
  check((await dialogo().locator('img[data-imagen=coach-fecha-fuerza]').count()) === 1, 'con la imagen de lo que prepara');
  await foto('equipo789-camino');
  await dialogo().getByRole('button', { name: 'Crear el camino' }).click();
  await p.locator('[data-prueba-abrir]').waitFor();
  check(/Faltan 12 semanas para el campeonato/.test(await plan.innerText()) && /Series pesadas/.test(await plan.innerText()) && /Intentos sin poner/.test(await plan.innerText()), 'quedan las fases, la cuenta atrás y lo que falta por poner');
  await p.locator('[data-prueba-abrir]').click();
  const hp = p.locator('[data-hoja-prueba=fuerza]');
  await hp.waitFor();
  check((await hp.locator('.pq-pasos > li').count()) === 6 && /Último día pesado de banca/.test(await hp.innerText()) && /La app no cambia sus semanas/.test(await hp.innerText()), 'las dos últimas semanas, con sus días');
  await hp.getByRole('button', { name: /^Usar/ }).first().waitFor({ timeout: 15000 });
  await hp.getByRole('button', { name: 'Categoría femenina' }).click();
  await p.getByLabel('Press banca, objetivo en kilos').fill('60');
  const kilos = async (n) => p.getByLabel(`Press banca, ${n} intento en kilos`).inputValue();
  check((await kilos('1.º')) === '55' && (await kilos('2.º')) === '57,5' && (await kilos('3.º')) === '60', 'con el objetivo, los tres intentos');
  await p.getByLabel('Press banca, 1.º intento en kilos').fill('50');
  check(await hasta(async () => /Con más de 4 se falla más/.test(await hp.innerText())), 'si un salto es grande, avisa');
  await revisar('los intentos');
  await p.getByLabel('Press banca, 1.º intento en kilos').fill('55');
  await foto('equipo789-intentos');
  await hp.getByRole('button', { name: 'Mandárselos por el chat' }).click();
  check(/Press banca: 55, 57,5 y 60 kg/.test(await p.locator('#mandar-texto').inputValue()), 'y se los puede mandar por el chat, con sus palabras');
  await revisar('mandar los intentos');
  await dialogo().getByRole('button', { name: 'Enviar por el chat' }).click();
  await hasta(async () => !(await p.locator('#mandar-texto').count()));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  // la misma fecha, ahora de oposición: las fases de antes se cambian, y dice cuáles
  await plan.getByRole('button', { name: 'Preparar una fecha' }).click();
  await dialogo().getByRole('button', { name: 'Oposición' }).click();
  await p.locator('#pq-fecha').fill(dia(120));
  await p.locator('#pq-que').fill('las físicas');
  check(await hasta(async () => /se cambian por estas/.test(await dialogo().innerText())), 'si ya tiene fases en esas fechas, dice cuáles se cambian');
  await dialogo().getByRole('button', { name: 'Crear el camino' }).click();
  await hasta(async () => /Marcas sin poner/.test(await plan.innerText()));
  await p.locator('[data-prueba-abrir]').click();
  const ho = p.locator('[data-hoja-prueba=oposicion]');
  await ho.waitFor();
  await p.locator('#pm-nombre').fill('Mil metros');
  await p.locator('#pm-unidad').selectOption('tiempo');
  await p.locator('#pm-hoy').fill('3:45');
  await p.locator('#pm-meta').fill('3:30');
  await ho.getByRole('button', { name: 'Añadir', exact: true }).click();
  check(await hasta(async () => /Le sobran 15 s/.test(await ho.innerText())), 'cada prueba con su marca de hoy y la que necesita: cuánto le falta');
  await p.getByLabel('Marca nueva en Mil metros').fill('3:28');
  await ho.getByRole('button', { name: 'Apuntar hoy' }).click();
  check(await hasta(async () => /La tiene, con 2 s de margen/.test(await ho.innerText())), 'y al apuntar otra, se actualiza');
  await revisar('las marcas');
  await foto('equipo789-marcas');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  check(/Faltan 1\d semanas para las físicas/.test(await plan.innerText()) && !/Series pesadas/.test(await plan.innerText()), 'las fases de la competición ya no están: solo las nuevas');
  await ctx2.close();
  check(!errores.length, `sin errores, desbordes ni fallos de accesibilidad${errores.length ? `: ${[...new Set(errores)].slice(0, 5).join(' /// ')}` : ''}`);
}
