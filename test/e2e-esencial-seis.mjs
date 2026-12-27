// (27/12/2026) Las seis mejoras de FBE Esencial, en el navegador y con la demo (encendidas desde la v0.373):
//   · 2: «?miplan»: las cuatro preguntas sin cuenta, su rutina y el botón a la página de FBE Esencial; sin «miplan», la de siempre;
//   · 6: Andrés (ya entrena) trae sus pesos del archivo de otra app: lo mismo y reciente, marcado; lo viejo, sin marcar; se
//     ponen en «Tus kilos de partida» y los guarda él. Un archivo que no es, y uno que no dice la unidad.
//   Dentro de e2e.test.mjs:  const { probarEsencialSeis } = await import('./e2e-esencial-seis.mjs'); await probarEsencialSeis({ navegador, check });
import { mkdirSync } from 'node:fs';

export async function probarEsencialSeis({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  const abrir = async (ruta, ancho = 390) => {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    await p.goto(`${base}/${ruta}`);
    return { ctx, p };
  };
  // Andrés, en Hoy: sin la bienvenida ni lo que salga encima, hasta «Mis kilos»
  const misKilos = async (p) => {
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 6000 }).catch(() => {});
    await p.waitForTimeout(800);
    for (let i = 0; i < 4 && (await p.locator('[aria-modal="true"]').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); }
    await p.locator('.lun-tarjeta').getByRole('button', { name: 'Mis kilos' }).click({ timeout: 20000 });
    await p.locator('.lun-kilos .lun-kg').first().waitFor({ timeout: 15000 });
  };
  const desborda = (p) => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  const foto = async (p, n) => { if (!capturas) return; mkdirSync(capturas, { recursive: true }); await p.waitForTimeout(500); await p.screenshot({ path: `${capturas}/${n}.png` }); };

  // ---------------------------------------------------------------- 2: su plan antes de reservar
  {
    const { ctx, p } = await abrir('?demo=esencial&miplan', 320);
    const form = p.locator('form.lle-preguntas');
    const hay = await form.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
    check(hay && (await form.locator('.lle-paso').count()) === 4 && !(await p.locator('input[type="password"]').count()), 'con «miplan», en el navegador: las cuatro preguntas, sin cuenta');
    await form.getByRole('button', { name: /Ganar músculo/ }).click();
    await form.getByRole('button', { name: 'Siguiente' }).click();
    await p.getByRole('button', { name: 'De 1 a 3 años' }).click();
    await p.getByRole('group', { name: 'Días a la semana' }).getByRole('button', { name: '3', exact: true }).click();
    await p.getByRole('group', { name: 'Minutos por sesión' }).getByRole('button', { name: '60', exact: true }).click();
    await p.getByRole('button', { name: 'Siguiente' }).click();
    await p.getByRole('button', { name: 'Gimnasio completo' }).click();
    await p.getByRole('button', { name: 'Siguiente' }).click();
    const gustos = p.locator('form.lle-preguntas[data-paso="gustos"] fieldset.lle-pregunta');
    await gustos.first().waitFor();
    for (const g of await gustos.all()) await g.locator('.opciones button').first().click();
    await p.getByRole('button', { name: 'Ver mi plan' }).click();
    const plan = p.locator('.lle-plan');
    await plan.getByRole('heading', { name: 'Esta es tu rutina' }).waitFor({ timeout: 15000 });
    const a = plan.getByRole('link', { name: 'Ver FBE Esencial y reservar' });
    check((await a.count()) === 1 && (await a.getAttribute('href')) === 'https://fuerzabasadaenevidencia.com/esencial' && !(await plan.getByRole('button', { name: /Crear mi cuenta/ }).count()),
      'su rutina y el botón a la página de FBE Esencial (sin nada suyo en la dirección), en lugar de crear la cuenta');
    check(/se queda guardado en este navegador/.test(await plan.textContent()) && /salud van después/.test(await plan.textContent()), 'dice dónde se queda y que lo de salud va después');
    check((await plan.locator('img[data-imagen="esencial-plan-guardado"], .lle-franja img').count()) === 1, 'con la imagen del plan guardado');
    const g = await p.evaluate(() => JSON.parse(localStorage.getItem('fbe-llegada-esencial') || 'null'));
    check(!!g?.rutina && g.respuestas?.dias_semana === 3 && !g.usada, 'y queda guardado para su cuestionario');
    check(!(await desborda(p)), 'no se sale de la pantalla a 320 px');
    await foto(p, 'plan-arriba');
    await a.scrollIntoViewIfNeeded(); await foto(p, 'plan-boton');
    await ctx.close();
    const n = await abrir('?demo=esencial');
    await n.p.locator('.acceso-caja').waitFor({ timeout: 30000 });
    check(!(await n.p.locator('.lle-preguntas').count()), 'sin «miplan», la entrada de siempre');
    await n.ctx.close();
  }

  // ---------------------------------------------------------------- 6: sus pesos, de otra app
  {
    const { ctx, p } = await abrir('?demo=esencial&como=andresm');
    await misKilos(p);
    const kilos = p.locator('.lun-kilos');
    await kilos.locator('.lun-fila-c').first().waitFor();
    const nombres = await kilos.locator('.lun-fila-c > span').allTextContents();
    await p.getByRole('button', { name: 'Traerlos' }).click();
    const hoja = p.locator('[data-traer-pesos]');
    await hoja.waitFor();
    check(/no se manda a ningún sitio/.test(await hoja.textContent()), 'la hoja dice qué archivo es y que no sale del móvil');
    check((await hoja.locator('img[data-imagen="esencial-traer-pesos"]').count()) === 1, 'con su imagen');
    await foto(p, 'traer-1');
    const subir = (texto, nombre = 'entrenos.csv') => hoja.locator('input[type="file"]').setInputFiles({ name: nombre, mimeType: 'text/csv', buffer: Buffer.from(texto) });
    await subir('esto no es\nuna tabla de entrenos');
    check(/No encuentro las columnas/.test(await hoja.locator('.error').textContent({ timeout: 8000 }).catch(() => '')), 'un archivo que no es: lo dice');
    const dia = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    const de = nombres.map((x) => x.trim());
    const filas = [['Date', 'Workout Name', 'Exercise Name', 'Set Order', 'Weight', 'Reps', 'RPE'],
      [`${dia(6)} 18:00:00`, 'A', de[0], '1', '60', '10', '8'], [`${dia(6)} 18:00:00`, 'A', de[0], '2', '62.5', '9', '9'], [`${dia(300)} 18:00:00`, 'A', de[1], '1', '40', '10', '']];
    await subir(filas.map((f) => f.map((c) => `"${c}"`).join(',')).join('\n'));
    const lista = p.locator('[data-traer-pesos="lista"]');
    await lista.waitFor({ timeout: 8000 });
    const f0 = lista.locator('[data-traido]').nth(0), f1 = lista.locator('[data-traido]').nth(1);
    check(/62,5 kg/.test(await f0.textContent()) && (await f0.locator('input[type="checkbox"]').isChecked()), `lo mismo y reciente, marcado con su peso (${de[0]})`);
    check(/40 kg/.test(await f1.textContent()) && !(await f1.locator('input[type="checkbox"]').isChecked()) && /más de tres meses/.test(await f1.textContent()), 'lo de hace mucho, sin marcar y avisado');
    check(/No lo encuentro/.test(await lista.locator('[data-traido]').nth(2).textContent()), 'lo que no estaba, a mano');
    check((await lista.getByText('¿Cómo apuntabas el peso?').count()) === 1, 'el archivo no dice la unidad: la pregunta');
    await foto(p, 'traer-2');
    check(!(await desborda(p)), 'no se sale de la pantalla');
    await lista.getByRole('group', { name: 'Unidad del archivo' }).getByRole('button', { name: 'Libras' }).click();
    check(/27,5 kg/.test(await f0.textContent()), 'en libras, los pasa a kilos (62,5 lb: 27,5 kg, hacia abajo)');
    await lista.getByRole('group', { name: 'Unidad del archivo' }).getByRole('button', { name: 'Kilos' }).click();
    await lista.getByRole('button', { name: 'Poner este peso' }).click();
    await lista.waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    check((await kilos.locator('input').first().inputValue()) === '62,5' && (await kilos.locator('input').nth(1).inputValue()) === '', 'el peso queda puesto en su casilla, sin guardar todavía');
    await foto(p, 'traer-3');
    await kilos.getByRole('button', { name: 'Guardar' }).click();
    await kilos.waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await p.getByRole('button', { name: 'Mis kilos' }).click();
    await p.locator('.lun-kilos input').first().waitFor();
    await p.waitForFunction(() => document.querySelector('.lun-kilos input')?.value === '62,5', null, { timeout: 8000 }).catch(() => {});
    check((await p.locator('.lun-kilos input').first().inputValue()) === '62,5', 'y al guardar, se queda');
    // con dos mancuernas hay quien apunta la suma: hasta que lo dice, ese no se marca
    const con = de.findIndex((x) => /mancuernas/i.test(x));
    if (con >= 0) {
      await p.getByRole('button', { name: 'Traerlos' }).click();
      await hoja.waitFor();
      await subir(['Date,Exercise,Weight (kg),Reps', `${dia(5)},"${de[con]}",40,10`].join('\n'));
      const fm = lista.locator('[data-traido]').nth(con);
      await fm.waitFor({ timeout: 8000 });
      check(!(await fm.locator('input[type="checkbox"]').isChecked()) && (await fm.locator('input[type="checkbox"]').isDisabled()) && /Dime arriba/.test(await fm.textContent()), `con dos mancuernas (${de[con]}), primero pregunta qué peso apuntaba`);
      check((await lista.locator('img').count()) === 1 && (await lista.locator('img[data-imagen="esencial-una-o-dos"]').count()) === 1, 'y solo la imagen de la pregunta: una o las dos');
      await foto(p, 'traer-4');
      await lista.getByRole('group', { name: 'Peso con dos mancuernas' }).getByRole('button', { name: 'La suma' }).click();
      check(/: 20 kg/.test(await fm.textContent()) && /40 kg entre las dos/.test(await fm.textContent()) && (await fm.locator('input[type="checkbox"]').isChecked()), 'si sumaba las dos, propone la mitad');
      check(!(await desborda(p)), 'y tampoco se sale de la pantalla');
      await foto(p, 'traer-5');
    } else check(false, 'su rutina tiene algún ejercicio con dos mancuernas para probarlo');
    await ctx.close();
  }
  check(errores.length === 0, `sin errores de la página${errores.length ? `: ${errores.join(' | ')}` : ''}`);
}
