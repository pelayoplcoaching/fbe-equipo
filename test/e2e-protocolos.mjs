// (115) Los protocolos FBE, en la demo, a tamaño de móvil. Lo llama e2e.test.mjs.
//   · Iván: abre Protocolos desde «Más», ve las seis secciones (Luz con su protocolo, el resto «Pronto»), abre «Luz natural
//     por la mañana» (cómo hacerlo, por qué, sus preguntas plegadas, cuándo consultar y sus fuentes), lo activa con su
//     recordatorio (se levanta a las 7:00 → 7:30), lo marca hoy y, en Hoy, lo ve en su tarjeta y lo desmarca y lo vuelve a
//     marcar; la flecha le lleva a su ficha; cambia la hora del recordatorio;
//   · el coach: en la ficha de Iván (Seguimiento), sus protocolos, solo para mirar; y en su modo atleta, los suyos (activar,
//     marcar y su tarjeta en Hoy);
//   · sin fallos de accesibilidad en lo nuevo, ni nada que se salga de la pantalla (también en oscuro).
//   Suelta:  npm run build && FBE_PARTES=<n> node test/e2e.test.mjs
import { createRequire } from 'node:module';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarProtocolos({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  async function revisar(paso) {
    // (para repasar el diseño: FBE_CAPTURAS=<carpeta> guarda una captura de cada paso)
    if (process.env.FBE_CAPTURAS) await p.screenshot({ path: `${process.env.FBE_CAPTURAS}/${paso.replace(/[^a-z0-9áéíóúñ]+/gi, '-')}.png`, fullPage: true }).catch(() => {});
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
  const toast = (texto) => p.locator('.toast', { hasText: texto }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);

  try {
    await p.goto(`${base}/?demo`);
    await entrarComo('Iván');

    // ---------------------------------------------------------------- Las secciones
    await irASeccion(p, 'Protocolos');
    await p.getByRole('heading', { name: 'Protocolos', level: 1 }).waitFor();
    const tarjetas = p.locator('.prot-secciones .prot-tarjeta');
    await tarjetas.first().waitFor();
    const chips = await p.locator('.prot-secciones .prot-tarjeta .chip').allTextContents();
    check(await tarjetas.count() === 6 && chips.join() === '9 protocolos,4 protocolos,3 protocolos,4 protocolos,7 protocolos,2 protocolos'
      && await p.locator('.prot-secciones li[data-ancha] .prot-tarjeta').count() === 6 && await p.locator('.prot-secciones-pronto .prot-tarjeta').count() === 0
      && /Motivación y concentración/.test(await p.locator('.prot-tarjeta[data-seccion="motivacion"]').textContent()),
      'Protocolos, desde «Más»: seis secciones, todas a todo el ancho: Sueño (nueve), Luz (cuatro), Control del estrés (tres), Movimiento (cuatro), Alimentación (siete) y Motivación y concentración (dos)');
    check(await p.locator('.prot-guia').count() === 1 && await p.locator('.prot-buscar input[type=search]').count() === 1, '(otras mejoras) el primer uso, en tres pasos, y el buscador');
    await p.locator('.prot-buscar input[type=search]').fill('pantallas');
    await p.locator('.prot-lista-larga .prot-tarjeta').first().waitFor();
    check(await p.locator('.prot-lista-larga .prot-tarjeta').count() === 3, '(21) buscar «pantallas»: los tres protocolos que hablan de pantallas');
    await revisar('buscar un protocolo');
    await p.locator('.prot-buscar input[type=search]').fill('');
    await p.locator('.prot-guia').getByRole('button', { name: 'Saltar' }).click();
    check(await p.locator('.prot-guia').count() === 0, '(33) el primer uso se puede saltar');
    await revisar('las secciones');
    await p.locator('.prot-tarjeta[data-seccion="luz"]').click();

    // ---------------------------------------------------------------- (9/12/2026) Luz: su entrada (tu día de luz) y el sol en la piel
    const luz = p.locator('.luz-entrada');
    await luz.waitFor();
    check(await luz.locator('.luz-tramo').count() === 4 && (await luz.locator('.luz-tramo-cab .num').allTextContents()).join() === '07:00–08:00,08:00–20:30,20:30–23:30,23:30–07:00'
      && await luz.locator('.luz-tramo[aria-current="time"]').count() === 1 && /Ahora te toca/.test(await luz.locator('.luz-ahora').textContent())
      && await luz.locator('#luz-levantar').inputValue() === '07:00' && await luz.locator('#luz-acostar').inputValue() === '23:30',
      '(9/12) Luz: tu día de luz, con tus horas (7:00 y 23:30 de entrada), sus cuatro tramos y lo que te toca ahora');
    check(/Amanece a las \d\d:\d\d/.test(await luz.locator('.luz-leyenda').textContent()) && await luz.locator('.luz-barra .luz-marca').count() === 2 && await luz.locator('.luz-barra .luz-marca-ahora').count() === 1
      && await luz.locator('.luz-tramo[data-t="dia"] .luz-ir').count() === 2 && await luz.locator('.luz-dia-fuente a').count() === 1,
      'con el amanecer y la puesta de sol de hoy en su línea; cada tramo lleva a sus protocolos, y su fuente');
    check(await luz.locator('.prot-tarjeta[data-protocolo]').count() === 4 && await luz.locator('.luz-sabe').count() === 6 && await luz.locator('.luz-dicho').count() === 10 && await luz.locator('.luz-dicho a').count() === 15
      && await luz.locator('.prot-dudas > .prot-duda').count() === 6 && await luz.locator('.luz-consulta li').count() === 6 && await luz.locator('a.prot-escucha').count() === 4
      && /Ver las 21 fuentes/.test(await luz.locator('.prot-fuentes-pl summary').textContent()),
      'sus cuatro protocolos, lo que sabemos (seis), lo que se dice revisado (diez, con sus fuentes), seis preguntas, cuándo consultar antes (seis casos), lo de escuchar y sus 21 fuentes');
    check(/Falso en la vida real/.test(await luz.locator('.luz-dicho', { hasText: 'crema solar' }).textContent()) && /Sin pruebas claras/.test(await luz.locator('.luz-dicho', { hasText: 'luz azul' }).textContent()),
      'la crema: «Falso en la vida real»; las gafas de luz azul: «Sin pruebas claras»');
    check(await luz.locator('.luz-sabe img').count() === 6 && await luz.locator('.luz-bloque .mov-consejo-img img').count() === 1 && await luz.locator('.prot-tarjeta[data-protocolo] img').count() === 4,
      '(9/12) sus ilustraciones: las seis de lo que sabemos, la de lo que se dice y las portadas de los cuatro protocolos');
    await revisar('la entrada de Luz');
    await luz.locator('#luz-levantar').fill('06:30');
    await luz.locator('.luz-tramo[data-t="primera"]', { hasText: '06:30–07:30' }).waitFor({ timeout: 5000 }).catch(() => {});
    check(/06:30–07:30/.test(await luz.locator('.luz-tramo[data-t="primera"]').textContent()) && JSON.parse(await p.evaluate(() => localStorage.getItem('fbe-luz-horas'))).levantar === '06:30',
      'cambia la hora de levantarse y se mueve su día (la hora se queda en el móvil)');
    await p.emulateMedia({ colorScheme: 'dark' });
    await p.waitForTimeout(300);
    await revisar('la entrada de Luz, en oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
    await luz.locator('.prot-tarjeta[data-protocolo="sol-piel"]').click();
    await p.getByRole('heading', { name: 'Sol en la piel, sin quemarte', level: 1 }).waitFor();
    const fichaS = p.locator('.prot-ficha');
    check(/Evidencia prometedora/.test(await fichaS.locator('.prot-sello').textContent()) && await fichaS.locator('.prot-pasos > li').count() === 5 && await fichaS.locator('.prot-duda').count() === 8
      && /De día, al sol/.test(await fichaS.locator('.prot-chips-ficha .prot-chip-momento').textContent()) && /fotosensibilidad/.test(await fichaS.locator('.prot-consulta').textContent()),
      '(9/12) el 27, «Sol en la piel, sin quemarte»: sello prometedora, de día al sol, 5 pasos, 8 preguntas y cuándo consultar (la medicación que da fotosensibilidad)');
    const uv = fichaS.locator('.luz-uv a');
    check(await uv.count() === 1 && (await uv.getAttribute('href')) === 'https://www.aemet.es/es/eltiempo/prediccion/radiacionuv' && (await uv.getAttribute('target')) === '_blank' && /Índice UV de hoy/.test(await uv.textContent()),
      '(9/12) el botón «Índice UV de hoy», a la predicción de AEMET (fuera de la app)');
    check(await fichaS.locator('.prot-portada img').count() === 1 && await fichaS.locator('.prot-pasos .prot-par img').count() === 2 && await fichaS.locator('.prot-pasos .prot-apoyo img').count() === 1
      && await fichaS.locator('.prot-dudas .prot-apoyo img').count() === 1 && await fichaS.locator('.prot-fuentes > li').count() === 11,
      '(9/12) sus ilustraciones (la portada, la pareja de sombras, el monte y tras el cristal) y sus 11 fuentes');
    await revisar('la ficha del sol en la piel');
    await fichaS.getByRole('button', { name: 'Volver', exact: true }).click();
    await luz.waitFor();
    await p.locator('.prot-tarjeta[data-protocolo="luz-manana"]').click();

    // ---------------------------------------------------------------- La ficha
    await p.getByRole('heading', { name: 'Luz natural por la mañana', level: 1 }).waitFor();
    const ficha = p.locator('.prot-ficha');
    check(await ficha.locator('.prot-pasos > li').count() === 5 && await ficha.locator('.prot-duda').count() === 8 && await ficha.locator('.prot-fuentes a[href^="https://doi.org/10."]').count() === 6
      && /bipolar/.test(await ficha.locator('.prot-consulta').textContent()) && /Evidencia sólida/.test(await ficha.locator('.prot-sello').textContent()),
      'la ficha: cómo hacerlo (5 pasos), 8 preguntas, cuándo consultar antes, el sello y sus 6 fuentes (a doi.org)');
    check(await ficha.locator('.prot-cielo > li img').count() === 3 && /Con sol\s*5-10 min/.test(await ficha.locator('.prot-cielo').innerText())
      && await ficha.locator(':scope > section .prot-apoyo img').count() === 4 && await ficha.locator('.prot-estado img.prot-marco-img').count() === 1,
      'las ilustraciones de apoyo: el cielo en el paso 2 (con su rato), el paseo, el reloj, la ventana y la de madrugar (en su pregunta), y la del «¿Lo pruebas?»');
    const duda = ficha.locator('.prot-duda').first();
    await duda.locator('summary').click();
    check(await duda.evaluate((d) => d.open) && /luces de casa/.test(await duda.textContent()) && await duda.locator('.prot-apoyo img').waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false), 'las preguntas se abren al tocarlas (la de madrugar, con su ilustración)');
    await revisar('la ficha');

    // ---------------------------------------------------------------- Activarlo
    await ficha.getByRole('button', { name: 'Activar', exact: true }).click();
    const hoja = p.getByRole('dialog', { name: 'Activar: Luz natural por la mañana' });
    await hoja.waitFor();
    check(await hoja.locator('img.prot-marco-img').count() === 1, 'la hoja de activar, con la ilustración del recordatorio');
    const hora = hoja.getByLabel('¿A qué hora te levantas?');
    check(await hora.inputValue() === '07:00' && /Recordatorio a las 07:30 \(o al amanecer, si aún es de noche\)/.test(await hoja.textContent()), 'al activarlo: «¿A qué hora te levantas?» (7:00) y el recordatorio, media hora después');
    await hora.fill('06:45');
    check(/a las 07:15/.test(await hoja.textContent()), 'cambia la hora y se ve el recordatorio que tendrá');
    await revisar('la hoja de activar');
    await hoja.getByRole('button', { name: 'Activar', exact: true }).click();
    check(await toast('Activado: recordatorio a las 07:15'), 'activado, con su aviso');
    await hoja.waitFor({ state: 'detached' });
    const estado = ficha.locator('.prot-estado');
    await estado.getByText('Lo tienes activado').waitFor();
    check(await estado.locator('.prot-dia').count() === 7 && /07:15/.test(await estado.textContent()), 'en la ficha: activado, su recordatorio y los 7 días de la semana');
    await estado.getByRole('button', { name: 'Marcar hecho hoy' }).click();
    await estado.getByRole('button', { name: 'Hecho hoy' }).waitFor();
    check(await estado.locator('.prot-dia[data-marcado]').count() === 1 && await estado.locator('.prot-dia[data-marcado][data-hoy]').count() === 1, 'lo marca hoy: se ve al momento en su semana');
    await revisar('activado y marcado');

    // ---------------------------------------------------------------- En Hoy
    await irASeccion(p, 'Hoy');
    const tarjeta = p.locator('.tarjeta-protocolos');
    await tarjeta.waitFor({ timeout: 10000 });
    check(/hecho por hoy/i.test(await tarjeta.textContent()) && await p.locator('button.prot-hoy-plegada').count() === 1, '(137) en Hoy, con todo hecho, su tarjeta en una línea');
    await p.locator('button.prot-hoy-plegada').click();
    await tarjeta.locator('.suplemento-fila').first().waitFor();
    check(/Hecho por hoy/.test(await tarjeta.textContent()) && await tarjeta.locator('.suplemento-fila[aria-pressed="true"]').count() === 1, 'al tocarla se despliega: «Luz natural por la mañana», hecho por hoy');
    await tarjeta.locator('.suplemento-fila').first().click();
    await tarjeta.getByText('Te queda 1').waitFor();
    await tarjeta.locator('.suplemento-fila').first().click();
    await tarjeta.getByText('Hecho por hoy').waitFor();
    check(true, 'se desmarca y se vuelve a marcar con un toque');
    check(await toast('¡Todos los de hoy, hechos!'), '(mejoras) al marcar el último de hoy, lo celebra');
    await tarjeta.scrollIntoViewIfNeeded();
    await revisar('la tarjeta de Hoy');
    await tarjeta.getByRole('button', { name: 'Ver «Luz natural por la mañana»' }).click();
    await p.getByRole('heading', { name: 'Luz natural por la mañana', level: 1 }).waitFor();
    check(true, 'la flecha de la tarjeta lleva a su ficha');

    // ---------------------------------------------------------------- Cambiar el recordatorio
    await p.locator('.prot-estado').getByRole('button', { name: 'Cambiar el recordatorio' }).click();
    const hoja2 = p.getByRole('dialog', { name: 'Cambiar el recordatorio' });
    await hoja2.waitFor();
    check(await hoja2.getByLabel('¿A qué hora te levantas?').inputValue() === '06:45', 'al cambiarlo, sale la hora a la que dijo que se levanta');
    await hoja2.getByLabel('Recordármelo').uncheck();
    await hoja2.getByRole('button', { name: 'Guardar', exact: true }).click();
    check(await toast('Guardado: sin recordatorio'), 'y lo deja sin recordatorio (sigue activado, para marcarlo en Hoy)');
    await p.locator('.prot-estado', { hasText: 'Sin recordatorio' }).waitFor();

    // ---------------------------------------------------------------- El segundo: la luz por la tarde
    await p.locator('.prot-ficha').getByRole('button', { name: 'Volver', exact: true }).click();
    await p.locator('.prot-tarjeta[data-protocolo="luz-tarde"]').click();
    await p.getByRole('heading', { name: 'Luz de día por la tarde', level: 1 }).waitFor();
    const ficha2 = p.locator('.prot-ficha');
    check(/Evidencia prometedora/.test(await ficha2.locator('.prot-sello').textContent()) && await ficha2.locator('.prot-pasos > li').count() === 5 && await ficha2.locator('.prot-duda').count() === 8
      && await ficha2.locator('.prot-portada img').count() === 1 && await ficha2.locator(':scope > section .prot-apoyo img').count() === 3 && await ficha2.locator('.prot-par img').count() === 2,
      'el segundo, «Luz de día por la tarde»: sello prometedora, sus pasos y preguntas, y sus ilustraciones (la mañana y la tarde juntas)');
    await revisar('la ficha de la luz por la tarde');
    await ficha2.getByRole('button', { name: 'Activar', exact: true }).click();
    const hoja3 = p.getByRole('dialog', { name: 'Activar: Luz de día por la tarde' });
    const hora3 = hoja3.getByLabel('¿A qué hora sueles poder salir por la tarde?');
    check(await hora3.inputValue() === '17:00' && /Recordatorio a las 17:00 \(o antes, si para entonces ya se ha puesto el sol\)/.test(await hoja3.textContent()), 'al activarlo: a qué hora sueles poder salir (17:00) y su recordatorio');
    await hora3.fill('23:00');
    check(/Hoy se pone el sol a las \d\d:\d\d \(en Madrid\): te llegaría a las \d\d:\d\d\./.test(await hoja3.textContent()), 'con una hora ya de noche, dice a qué hora se pone hoy el sol y cuándo le llegaría');
    await hoja3.getByRole('button', { name: 'Activar', exact: true }).click();
    check(await toast('Activado: recordatorio a las 23:00'), 'y lo activa');
    await hoja3.waitFor({ state: 'detached' });

    // ---------------------------------------------------------------- El tercero: luz baja por la noche
    await p.locator('.prot-ficha').getByRole('button', { name: 'Volver', exact: true }).click();
    await p.locator('.prot-tarjeta[data-protocolo="luz-baja"]').click();
    await p.getByRole('heading', { name: 'Luz baja por la noche', level: 1 }).waitFor();
    const ficha3 = p.locator('.prot-ficha');
    const tira3 = ficha3.locator('.prot-cielo[aria-label="De más luz a menos"]');
    check(/Evidencia sólida/.test(await ficha3.locator('.prot-sello').textContent()) && await ficha3.locator('.prot-pasos > li').count() === 5 && await ficha3.locator('.prot-duda').count() === 8
      && await ficha3.locator('.prot-fuentes a[href^="https://doi.org/10."]').count() === 8 && await ficha3.locator('.prot-portada img').count() === 1,
      'el tercero, «Luz baja por la noche»: sello sólida, 5 pasos, 8 preguntas y 8 fuentes');
    check(await tira3.locator('img').count() === 3 && /Luz de techo, blanca\s*La que más frena/.test(await tira3.innerText()) && /Al dormir\s*A oscuras/.test(await tira3.innerText())
      && await ficha3.locator(':scope > section .prot-apoyo img').count() === 3, 'sus ilustraciones: de la luz del techo a oscuras en el paso 1, el móvil, el pasillo y el entreno');
    const esc = ficha3.locator('.prot-escuchar a.prot-escucha');
    check(await esc.count() === 2 && (await esc.first().getAttribute('target')) === '_blank' && /Hicimos la luz y perdimos la noche/.test(await esc.first().textContent())
      && (await esc.nth(1).getAttribute('href')) === 'https://www.youtube.com/watch?v=mPEMAS5oBFA', 'y «Para escuchar mientras entrenas»: el pódcast de la luz de noche y el vídeo de Pelayo, fuera de la app');
    await revisar('la ficha de la luz baja por la noche');
    await ficha3.getByRole('button', { name: 'Activar', exact: true }).click();
    const hoja4 = p.getByRole('dialog', { name: 'Activar: Luz baja por la noche' });
    const hora4 = hoja4.getByLabel('¿A qué hora te acuestas?');
    check(await hora4.inputValue() === '23:30' && /Recordatorio a las 21:30 \(dos horas antes de acostarte\)/.test(await hoja4.textContent()) && !/Hoy (amanece|se pone)/.test(await hoja4.textContent()),
      'al activarlo: a qué hora te acuestas (23:30) y el recordatorio, dos horas antes');
    const atajos4 = hoja4.locator('.prot-atajo');
    check((await atajos4.allTextContents()).join() === '23:00,23:30,00:00,00:30' && /Te toca: Luz baja por la noche/.test(await hoja4.textContent()), '(mejoras) las horas rápidas y el aviso dibujado, como le llegará');
    await atajos4.nth(2).click();
    check(await hora4.inputValue() === '00:00' && /Recordatorio a las 22:00 \(dos horas antes/.test(await hoja4.textContent()), '(mejoras) una hora rápida cambia la hora y su recordatorio');
    await hora4.fill('01:00');
    check(/Recordatorio a las 23:00 \(dos horas antes de acostarte\)/.test(await hoja4.textContent()), 'si te acuestas a la 1:00, a las 23:00 (da la vuelta a la medianoche)');
    await hoja4.getByRole('button', { name: 'Activar', exact: true }).click();
    check(await toast('Activado: recordatorio a las 23:00 (dos horas antes de acostarte)'), 'y lo activa');
    await hoja4.waitFor({ state: 'detached' });
    await ficha3.getByRole('button', { name: 'Cambiar el recordatorio' }).click();
    const hoja5 = p.getByRole('dialog', { name: 'Cambiar el recordatorio' });
    check(await hoja5.getByLabel('¿A qué hora te acuestas?').inputValue() === '01:00', 'al cambiarlo, vuelve a enseñar su hora de acostarse (la 1:00)');
    await hoja5.getByRole('button', { name: 'Cerrar' }).first().click().catch(() => p.keyboard.press('Escape'));
    await hoja5.waitFor({ state: 'detached' });

    // ---------------------------------------------------------------- Las mejoras (2/12/2026)
    const est3 = ficha3.locator('.prot-estado');
    check(/Próximo recordatorio: (hoy|mañana) a las \d\d:\d\d/.test(await est3.textContent()) && await est3.locator('.prot-mapa-dia').count() === 35 && await est3.locator('.prot-mapa-dia[data-marcado]').count() === 0
      && await est3.locator('button.prot-dia:not([disabled])').count() === 1, '(mejoras) lo suyo: el próximo recordatorio, sus 5 semanas y solo se toca hoy (lo activó hoy)');
    await est3.locator('button.prot-dia[data-hoy]').click();
    await est3.getByRole('button', { name: 'Hecho hoy' }).waitFor();
    check(await est3.locator('.prot-mapa-dia[data-marcado]').count() === 1, '(mejoras) tocar el día lo marca, y se ve en sus 5 semanas');
    await ficha3.getByRole('button', { name: 'Abrir todas' }).click();
    check(await ficha3.locator('.prot-duda[open]').count() === 8, '(mejoras) abrir todas las preguntas de una vez');
    await ficha3.getByRole('button', { name: 'Cerrar todas' }).click();
    await ficha3.locator('.prot-indice').getByRole('button', { name: 'Fuentes' }).click();
    check(await p.evaluate(() => document.activeElement?.id) === 'prot-fuentes-t', '(mejoras) el índice salta a cada parte (aquí, a las fuentes)');
    await est3.getByRole('button', { name: 'Quitar' }).click();
    const deshacer = p.locator('.toast .toast-accion', { hasText: 'Deshacer' });
    await deshacer.waitFor();
    await deshacer.click();
    check(await toast('Vuelve a estar activado'), '(mejoras) quitarlo tiene «Deshacer»');
    await est3.getByText('Lo tienes activado').waitFor();
    check(/23:00/.test(await est3.textContent()), '(mejoras) y vuelve con su mismo recordatorio');
    await ficha3.locator('.prot-siguiente').click();
    await p.getByRole('heading', { name: 'Luz natural por la mañana', level: 1 }).waitFor();
    check(true, '(mejoras) «Siguiente» lleva al siguiente de su sección (da la vuelta)');
    await p.locator('.prot-ficha').getByRole('button', { name: 'Volver', exact: true }).click();
    // (9/12/2026) tu día de luz, con la hora de acostarte de tu protocolo (la luz baja: recordatorio a las 23:00, te acuestas a la 1:00)
    const horaB = luz.locator('.luz-hora[data-de]');
    await horaB.waitFor();
    check(/01:00/.test(await horaB.textContent()) && /De «Luz baja por la noche»/.test(await horaB.textContent()) && await luz.locator('#luz-acostar').count() === 0
      && /22:00–01:00/.test(await luz.locator('.luz-tramo[data-t="baja"]').textContent()) && await luz.locator('#luz-levantar').inputValue() === '06:30',
      '(9/12) en tu día de luz, la hora de acostarte sale de tu protocolo (la 1:00) y tus últimas horas, desde las 22:00');
    await p.getByRole('button', { name: 'Todos los protocolos' }).click();
    const act = p.locator('.prot-activos');
    await act.waitFor();
    check(/3 de 3/.test(await act.textContent()) && await act.locator('.prot-anillo').count() === 1 && await act.locator('.prot-fila-activa').count() === 3
      && await p.locator('.prot-tarjeta[data-seccion="luz"] .prot-nuevo').count() === 0, '(mejoras) en la portada: los 3 activados con su anillo de la semana, y sin «Nuevo» (ya los ha abierto)');
    await revisar('la portada de protocolos, con los tres activados');

    // ---------------------------------------------------------------- El cuarto: horario fijo para dormir (cambiando uno, con 3)
    await p.locator('.prot-tarjeta[data-seccion="sueno"]').click();
    await p.locator('.prot-tarjeta[data-protocolo="horario-sueno"]').click();
    await p.getByRole('heading', { name: 'Horario fijo para dormir', level: 1 }).waitFor();
    const ficha4 = p.locator('.prot-ficha');
    check(/Evidencia sólida/.test(await ficha4.locator('.prot-sello').textContent()) && await ficha4.locator('.prot-pasos > li').count() === 5 && await ficha4.locator('.prot-duda').count() === 8
      && await ficha4.locator('.prot-fuentes a[href^="https://doi.org/10."]').count() === 12 && await ficha4.locator('.prot-portada img').count() === 1 && await ficha4.locator(':scope > section .prot-apoyo img').count() === 4,
      'el cuarto, «Horario fijo para dormir» (en Sueño): sello sólida, 5 pasos, 8 preguntas, 12 fuentes y sus ilustraciones');
    await revisar('la ficha del horario fijo para dormir');
    await ficha4.getByRole('button', { name: 'Cambiar uno por este' }).click();
    const hojaC = p.getByRole('dialog', { name: 'Cambiar uno por «Horario fijo para dormir»' });
    await hojaC.locator('.prot-fila', { hasText: 'Luz de día por la tarde' }).click();
    const hoja6 = p.getByRole('dialog', { name: 'Activar: Horario fijo para dormir' });
    await hoja6.waitFor();
    check(await hoja6.getByLabel('¿A qué hora quieres acostarte?').inputValue() === '01:00' && /Te proponemos la misma hora de acostarte que en «Luz baja por la noche»/.test(await hoja6.textContent())
      && /Recordatorio a las 23:30 \(media hora antes de acostarte\)/.test(await hoja6.textContent()), 'propone la hora de acostarse que ya dio en «Luz baja por la noche» (la 1:00; el aviso, como mucho a las 23:30)');
    await hoja6.getByLabel('¿A qué hora quieres acostarte?').fill('23:00');
    check(/Recordatorio a las 22:30 \(media hora antes de acostarte\)/.test(await hoja6.textContent()), 'a las 23:00, el aviso a las 22:30');
    await hoja6.getByRole('button', { name: 'Cambiar y activar' }).click();
    check(await toast('Cambiado: «Luz de día por la tarde» por «Horario fijo para dormir»'), 'y lo cambia por el de la tarde');
    await hoja6.waitFor({ state: 'detached' });
    await p.locator('.prot-estado').getByText('Lo tienes activado').waitFor();

    // ---------------------------------------------------------------- (2/12/2026) los ocho que cierran Sueño: el café
    await p.locator('.prot-ficha').getByRole('button', { name: 'Volver', exact: true }).click();
    await p.locator('.prot-tarjeta[data-protocolo="cafe-cierre"]').click();
    await p.getByRole('heading', { name: 'Café con hora de cierre', level: 1 }).waitFor();
    const fichaC = p.locator('.prot-ficha');
    check(/Evidencia sólida/.test(await fichaC.locator('.prot-sello').textContent()) && await fichaC.locator('.prot-pasos > li').count() === 5 && await fichaC.locator('.prot-duda').count() === 7
      && await fichaC.locator('.prot-fuentes a[href^="https://doi.org/10."]').count() === 5 && /Gardiner 2023/.test(await fichaC.locator('.prot-cifra').textContent()),
      'los de Sueño: «Café con hora de cierre», sello sólida, 5 pasos, 7 preguntas, 5 fuentes y su cifra');
    await revisar('la ficha del café con hora de cierre');
    await fichaC.getByRole('button', { name: 'Cambiar uno por este' }).click();
    await p.getByRole('dialog', { name: 'Cambiar uno por «Café con hora de cierre»' }).locator('.prot-fila', { hasText: 'Luz natural por la mañana' }).click();
    const hojaCafe = p.getByRole('dialog', { name: 'Activar: Café con hora de cierre' });
    await hojaCafe.waitFor();
    check(await hojaCafe.getByLabel('¿A qué hora te acuestas?').inputValue() === '23:00' && /Te proponemos la misma hora de acostarte que en «Horario fijo para dormir»/.test(await hojaCafe.textContent())
      && /Recordatorio a las 14:00 \(nueve horas antes de acostarte: tu último café\)/.test(await hojaCafe.textContent()), 'propone la hora de acostarse del horario (23:00) y el aviso de su hora de cierre, a las 14:00');
    await p.keyboard.press('Escape');
    await hojaCafe.waitFor({ state: 'detached' });
    await fichaC.getByRole('button', { name: 'Volver', exact: true }).click();
    await p.locator('.prot-tarjeta[data-protocolo="suplementos-sueno"]').click();
    await p.getByRole('heading', { name: 'Suplementos para dormir, uno a uno', level: 1 }).waitFor();
    check(/Evidencia débil/.test(await p.locator('.prot-ficha .prot-sello').textContent()) && await p.locator('.prot-ficha .prot-fuentes a[href="https://pubmed.ncbi.nlm.nih.gov/21669584/"]').count() === 1,
      'el de los suplementos: sello débil, y la fuente sin DOI (el kiwi) enlaza a PubMed');
    await p.locator('.prot-ficha').getByRole('button', { name: 'Volver', exact: true }).click();

    // ---------------------------------------------------------------- En oscuro
    await p.emulateMedia({ colorScheme: 'dark' });
    await p.waitForTimeout(300);
    await revisar('la ficha, en oscuro');
    await p.emulateMedia({ colorScheme: 'light' });

    // ---------------------------------------------------------------- (8/12/2026) Movimiento y entrenamiento: su entrada y el 13
    await p.locator('.prot-volver').click();
    await p.locator('.prot-tarjeta[data-seccion="movimiento"]').click();
    const ent = p.locator('.mov-entrada');
    await ent.waitFor();
    await ent.locator('.smb-piezas').waitFor({ timeout: 15000 });
    check(await ent.locator('.smb-pieza').count() === 4 && await ent.locator('.smb-pieza img').count() === 4 && /Tu fuerza la lleva tu plan/.test(await ent.locator('.mov-intro').textContent())
      && /Tu semana base/.test(await ent.locator('.smb-panel').textContent()),
      '(8/12) Movimiento: su entrada (no es un protocolo), con «Tu semana base» y sus cuatro piezas con su ilustración');
    check(await ent.locator('.mov-ben').count() === 6 && await ent.locator('.mov-ben img').count() === 6 && await ent.locator('.mov-consejo').count() === 10
      && await ent.locator('.mov-consejo[data-v="cambia"]').count() === 3 && await ent.locator('.prot-duda').count() === 7 && await ent.locator('.prot-escucha').count() === 6,
      'lo que hace por ti (seis tarjetas), el consejo clásico (diez; tres cambian), siete preguntas y los seis vídeos');
    await ent.locator('.mov-ben[data-ben="memoria"] > summary').click();
    const abierta = await ent.locator('.mov-ben[data-ben="memoria"][open]').waitFor({ timeout: 5000 }).then(() => true, () => false);
    check(abierta && /zona del cerebro/.test(await ent.locator('.mov-ben[data-ben="memoria"]').textContent()) && await ent.locator('.mov-ben[data-ben="memoria"] .mov-fuentes a').count() === 2,
      'cada tarjeta se abre con su texto y sus fuentes');
    await revisar('la entrada de Movimiento');
    await ent.locator('.mov-consejo', { hasText: 'Tres días por semana' }).locator('.mov-concepto-b').click();
    const hojaConcepto = p.locator('[role=dialog]').last();
    await hojaConcepto.waitFor();
    check(/concepto/.test(await hojaConcepto.innerHTML()), 'cada consejo abre su concepto de «Entrenar con cabeza»');
    await revisar('un concepto desde el consejo clásico');
    await p.keyboard.press('Escape');
    await hojaConcepto.waitFor({ state: 'detached' });
    await p.emulateMedia({ colorScheme: 'dark' });
    await p.waitForTimeout(300);
    await revisar('la entrada de Movimiento, en oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
    await p.locator('.prot-tarjeta[data-protocolo="caminar"]').click();
    await p.getByRole('heading', { name: 'Caminar cada día', level: 1 }).waitFor();
    const fichaM = p.locator('.prot-ficha');
    check(/Evidencia sólida/.test(await fichaM.locator('.prot-sello').textContent()) && await fichaM.locator('.prot-pasos > li').count() === 5 && await fichaM.locator('.prot-duda').count() === 8
      && await fichaM.locator('.prot-portada img').count() === 1 && await fichaM.locator('.prot-pasos img').count() === 5 && /Después de comer/.test(await fichaM.locator('.prot-chips-ficha').textContent()),
      'el 13, «Caminar cada día»: sello sólida, después de comer, 5 pasos con sus ilustraciones (y la pareja de huellas) y 8 preguntas');
    await revisar('la ficha de caminar cada día');
    await fichaM.getByRole('button', { name: 'Volver', exact: true }).click();
    // (8/12/2026) el 14, la fuerza: Iván ya la lleva programada, así que la ficha es para leer
    await p.locator('.prot-tarjeta[data-protocolo="fuerza"]').click();
    await p.getByRole('heading', { name: 'Fuerza bien hecha', level: 1 }).waitFor();
    check(/Tu entrenamiento ya lo llevas programado/.test(await fichaM.locator('.prot-solo-lee').textContent()) && await fichaM.getByRole('button', { name: 'Activar', exact: true }).count() === 0
      && await fichaM.locator('.prot-portada img').count() === 1 && await fichaM.locator('.prot-pasos img').count() === 4,
      '(8/12) el 14, «Fuerza bien hecha»: con su entrenamiento programado, solo para leer (sin «Activar»), con su portada y sus cuatro pasos ilustrados');
    await revisar('la ficha de la fuerza, para leer');
    await fichaM.getByRole('button', { name: 'Volver', exact: true }).click();
    // el 15, el cardio: la tira de cómo hablas en cada una
    await p.locator('.prot-tarjeta[data-protocolo="cardio"]').click();
    await p.getByRole('heading', { name: 'Cardio en tres tiempos', level: 1 }).waitFor();
    check(await fichaM.locator('.prot-cielo li img').count() === 3 && /Cómo hablas en cada una/.test(await fichaM.locator('.prot-cielo').getAttribute('aria-label')),
      'el 15, «Cardio en tres tiempos»: la tira de suave, media e intensa, con sus tres ilustraciones');
    await fichaM.getByRole('button', { name: 'Volver', exact: true }).click();
    // el 16, la movilidad: «Hazlo conmigo»
    await p.locator('.prot-tarjeta[data-protocolo="movilidad"]').click();
    await p.getByRole('heading', { name: 'Diez minutos de movilidad', level: 1 }).waitFor();
    check(await fichaM.locator('.prot-pasos img').count() === 5, 'el 16, «Diez minutos de movilidad»: sus cinco pasos ilustrados');
    await fichaM.getByRole('button', { name: /Hazlo conmigo · \d+ min/ }).click();
    const hojaHc = p.getByRole('dialog', { name: 'Hazlo conmigo' });
    await hojaHc.waitFor();
    check(await hojaHc.locator('.prot-hc-lista li').count() === 4, '«Hazlo conmigo»: los cuatro movimientos, con sus tandas');
    await revisar('hazlo conmigo, antes de empezar');
    await hojaHc.getByRole('button', { name: 'Empezar' }).click();
    await hojaHc.locator('.prot-hc-cuenta').waitFor();
    check(await hojaHc.locator('.prot-hc-punto').count() === 12 && await hojaHc.locator('img.prot-hc-img').count() === 1 && /Colócate/.test(await hojaHc.locator('.prot-hc-que').textContent()),
      'en marcha: doce tandas, la ilustración del movimiento y primero «Colócate»');
    await hojaHc.getByRole('button', { name: 'Pausa' }).click();
    check(await hojaHc.getByRole('button', { name: 'Seguir' }).getAttribute('aria-pressed') === 'true', 'se puede pausar');
    await hojaHc.getByRole('button', { name: 'Saltar esta tanda' }).click();
    check(await hojaHc.locator('.prot-hc-punto').nth(1).getAttribute('data-ahora') === '', 'y saltar a la tanda siguiente');
    await revisar('hazlo conmigo, en marcha');
    await p.keyboard.press('Escape');
    await hojaHc.waitFor({ state: 'detached' });
    await fichaM.getByRole('button', { name: 'Volver', exact: true }).click();

    // ---------------------------------------------------------------- (8/12/2026) Control del estrés: su entrada y el 17
    await p.locator('.prot-volver').click();
    await p.locator('.prot-tarjeta[data-seccion="estres"]').click();
    const est = p.locator('.estr-entrada');
    await est.waitFor();
    check(await est.locator('.estr-escala li').count() === 7 && await est.locator('.estr-punto').count() === 6 && await est.locator('.estr-mueve-t').count() === 4 && await est.locator('.estr-mueve-t img').count() === 4
      && await est.locator('.estr-sabe').count() === 7 && await est.locator('.estr-sabe img').count() === 7 && await est.locator('.estr-dicho').count() === 9 && await est.locator('.estr-dicho a').count() === 7
      && await est.locator('.estr-dia-t').count() === 2 && await est.locator('.estr-dia-t img').count() === 2 && await est.locator('.prot-dudas > .prot-duda').count() === 6
      && await est.locator('.estr-ayuda a[href="tel:112"]').count() === 1 && await est.locator('.estr-ayuda a[href="tel:024"]').count() === 1,
      '(8/12, 9/12) Control del estrés: su entrada, con el balancín (siete puntos, se eligen seis), qué lo mueve, tu día en dos tiempos, lo que sabemos (siete), los dichos (nueve), sus preguntas (seis) y cuándo pedir ayuda (112 y 024)');
    // (9/12/2026) los tres protocolos de la sección y, debajo, el descanso guiado (de Sueño)
    check(await est.locator('.estr-tambien .prot-tarjeta[data-protocolo="descanso-guiado"]').count() === 1 && /De Sueño, también para el estrés/.test(await est.textContent())
      && await est.locator('.prot-tarjeta[data-protocolo="meditar"]').count() === 1, '(9/12) en la sección, el 19 (meditar) y el descanso guiado, «De Sueño, también para el estrés»');
    await est.locator('.prot-duda', { hasText: 'suplementos para el estrés' }).locator('summary').click();
    check(/hígado/.test(await est.locator('.prot-duda', { hasText: 'suplementos para el estrés' }).textContent()) && await est.locator('.estr-duda-ir').count() === 1,
      '(9/12) la pregunta de los suplementos: el aviso del hígado y el enlace a cómo probar uno');
    await revisar('tu día en dos tiempos y el descanso guiado en Estrés');
    await est.locator('.estr-punto[data-p="leve"]').click();
    check(await est.locator('.estr-punto[data-p="leve"]').getAttribute('aria-checked') === 'true' && /Uno o dos suspiros/.test(await est.locator('.estr-dice').textContent())
      && await est.locator('.estr-balancin[data-punto="leve"]').count() === 1, 'al tocar «Estrés leve», el balancín se inclina y propone el suspiro');
    await revisar('la entrada de Control del estrés');
    await est.getByRole('button', { name: 'Suspiro ahora' }).click();
    const hojaSp = p.getByRole('dialog', { name: 'Ahora: tres suspiros' });
    await hojaSp.waitFor();
    check(await hojaSp.locator('.prot-sp-tiempos li').count() === 3, '«Suspiro ahora»: los tres tiempos de cada suspiro');
    await hojaSp.getByRole('button', { name: 'Empezar' }).click();
    await hojaSp.locator('.prot-sp-circulo').waitFor();
    check(/Coge aire por la nariz/.test(await hojaSp.locator('.prot-sp-que').textContent()) && /Suspiro 1 de 3/.test(await hojaSp.locator('.prot-sp-cuenta').textContent()), 'en marcha: coge aire por la nariz, suspiro 1 de 3');
    await hojaSp.getByRole('button', { name: 'Pausa' }).click();
    check(await hojaSp.getByRole('button', { name: 'Seguir' }).getAttribute('aria-pressed') === 'true', 'se puede pausar');
    await revisar('el suspiro guiado');
    await p.keyboard.press('Escape');
    await hojaSp.waitFor({ state: 'detached' });
    await est.locator('.estr-punto[data-p="panico"]').click();
    check(await est.locator('.estr-dice .estr-ayuda a[href="tel:112"]').count() === 1, 'en «Pánico», también cuándo pedir ayuda');
    await p.emulateMedia({ colorScheme: 'dark' });
    await p.waitForTimeout(300);
    await revisar('la entrada de Control del estrés, en oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
    await p.locator('.prot-tarjeta[data-protocolo="suspiro"]').click();
    await p.getByRole('heading', { name: 'El suspiro que calma', level: 1 }).waitFor();
    check(/prometedora/i.test(await fichaM.locator('.prot-sello').textContent()) && await fichaM.locator('.prot-pasos > li').count() === 5 && await fichaM.locator('.prot-duda').count() === 8
      && await fichaM.locator('.prot-pasos img').count() === 4 && await fichaM.locator('.prot-sp-b').count() === 2 && /Cuando lo necesites/.test(await fichaM.locator('.prot-chips-ficha').textContent()),
      'el 17, «El suspiro que calma»: sello prometedora, cuando lo necesites, 5 pasos (con la pareja y dos ilustraciones), 8 preguntas, «Calma en 30 s» y los cinco minutos');
    await revisar('la ficha del suspiro');
    await fichaM.getByRole('button', { name: 'Volver', exact: true }).click();
    // (9/12/2026) el 18, «Agua fría a propósito»: como experimento, con su «Hazlo conmigo» (de 30 s a 3 min)
    await p.locator('.prot-tarjeta[data-protocolo="frio"]').click();
    await p.getByRole('heading', { name: 'Agua fría a propósito', level: 1 }).waitFor();
    check(/débil/i.test(await fichaM.locator('.prot-sello').textContent()) && await fichaM.locator('.prot-pasos > li').count() === 5 && await fichaM.locator('.prot-duda').count() === 8
      && await fichaM.locator('.prot-pasos img').count() === 4 && await fichaM.locator('.prot-frio-b').count() === 1 && /Por la mañana/.test(await fichaM.locator('.prot-chips-ficha').textContent()),
      '(9/12) el 18, «Agua fría a propósito»: sello débil, por la mañana, 5 pasos (con la pareja y dos ilustraciones), 8 preguntas y «Hazlo conmigo»');
    await revisar('la ficha del agua fría');
    await fichaM.locator('.prot-frio-b').click();
    const hojaFr = p.getByRole('dialog', { name: 'Agua fría, conmigo' });
    await hojaFr.waitFor();
    check(await hojaFr.locator('.prot-frio-rato').count() === 5 && await hojaFr.locator('.prot-frio-rato[aria-checked="true"]').textContent() === '30 s',
      '«Hazlo conmigo»: de 30 s a 3 min, con 30 s de partida');
    await revisar('el agua fría guiada: cuánto rato');
    await hojaFr.getByRole('button', { name: 'Empezar' }).click();
    await hojaFr.locator('.prot-frio-cuenta').waitFor();
    check(/0:(30|29)/.test(await hojaFr.locator('.prot-frio-cuenta').textContent()) && /Entra despacio/.test(await hojaFr.locator('.prot-frio-que').textContent()), 'en marcha: la cuenta atrás y «Entra despacio»');
    await hojaFr.locator('.prot-frio-ganas').click();
    await hojaFr.locator('.prot-frio-ganas').click();
    check(/Ganas de salir · 2/.test(await hojaFr.locator('.prot-frio-ganas').textContent()), '«Ganas de salir» las cuenta');
    await revisar('el agua fría guiada, en marcha');
    await hojaFr.getByRole('button', { name: 'Salir ya' }).click();
    check(/la próxima, un poco más/.test(await hojaFr.textContent()) && /2 veces con ganas de salir/.test(await hojaFr.textContent()) && await hojaFr.getByRole('button', { name: 'Marcar hecho hoy' }).count() === 0,
      'al salir antes de 30 s: «la próxima, un poco más», las veces que se quedó y sin marcar');
    await hojaFr.getByRole('button', { name: 'Cerrar' }).last().click();
    await fichaM.getByRole('button', { name: 'Volver', exact: true }).click();
    // (9/12/2026) el 19, «Meditar cinco minutos», con su «Hazlo conmigo» de 5 o 10 minutos
    await p.locator('.prot-tarjeta[data-protocolo="meditar"]').click();
    await p.getByRole('heading', { name: 'Meditar cinco minutos', level: 1 }).waitFor();
    check(/prometedora/i.test(await fichaM.locator('.prot-sello').textContent()) && await fichaM.locator('.prot-pasos > li').count() === 5 && await fichaM.locator('.prot-duda').count() === 8
      && await fichaM.locator('.prot-pasos img').count() === 4 && await fichaM.locator('.prot-md-b').count() === 1 && /Por la mañana/.test(await fichaM.locator('.prot-chips-ficha').textContent()),
      '(9/12) el 19, «Meditar cinco minutos»: sello prometedora, por la mañana, 5 pasos (con la pareja y dos ilustraciones), 8 preguntas y «Hazlo conmigo»');
    await revisar('la ficha de meditar');
    await fichaM.locator('.prot-md-b').click();
    const hojaMd = p.getByRole('dialog', { name: 'Meditar, conmigo' });
    await hojaMd.waitFor();
    check(await hojaMd.locator('.prot-md-rato').count() === 2 && await hojaMd.locator('.prot-md-rato[aria-checked="true"]').textContent() === '5 min', '«Hazlo conmigo»: 5 o 10 minutos, con 5 de partida');
    await hojaMd.getByRole('button', { name: 'Empezar' }).click();
    await hojaMd.locator('.prot-md-cuenta').waitFor();
    check(/[45]:\d\d/.test(await hojaMd.locator('.prot-md-cuenta').textContent()) && /atención a la respiración/.test(await hojaMd.locator('.prot-md-que').textContent()), 'en marcha: la cuenta atrás y «Lleva la atención a la respiración»');
    await revisar('meditar guiado, en marcha');
    await hojaMd.getByRole('button', { name: 'Terminar' }).click();
    check(/mañana, un poco más/.test(await hojaMd.textContent()) && await hojaMd.getByRole('button', { name: 'Marcar hecho hoy' }).count() === 0, 'al terminar enseguida: «mañana, un poco más» y sin marcar');
    await hojaMd.getByRole('button', { name: 'Cerrar' }).last().click();
    await fichaM.getByRole('button', { name: 'Volver', exact: true }).click();

    // ---------------------------------------------------------------- (9/12/2026) Alimentación: su entrada y sus siete protocolos
    await p.locator('.prot-volver').click();
    await p.locator('.prot-tarjeta[data-seccion="alimentacion"]').click();
    const ali = p.locator('.ali-entrada');
    await ali.waitFor();
    // (la ración llega aparte: su plan, su peso y sus comidas)
    await ali.locator('.ali-trozo-racion', { hasText: '35 g' }).waitFor({ timeout: 10000 }).catch(() => {});
    check(await ali.locator('.ali-trozo').count() === 3 && await ali.locator('.ali-junto-b').count() === 3 && await ali.locator('.ali-plato-fuentes a').count() === 3
      && /Tu ración: 35 g de proteína/.test(await ali.locator('.ali-trozo[data-p="proteina"]').textContent()) && /tu plan manda/.test(await ali.locator('.ali-manda').textContent()),
      '(9/12) Alimentación: tu plato, con sus tres partes, lo de junto al plato, sus fuentes, «tu plan manda» y tu ración (Iván, 81,9 kg: 35 g de proteína)');
    check(await ali.locator('.prot-tarjeta[data-protocolo]').count() === 7 && await ali.locator('.ali-sabe').count() === 6 && await ali.locator('.ali-dicho').count() === 10 && await ali.locator('.ali-dicho a').count() === 13
      && await ali.locator('.prot-dudas > .prot-duda').count() === 6 && await ali.locator('.ali-consulta li').count() === 6 && await ali.locator('a.prot-escucha').count() === 2,
      'sus siete protocolos, lo que sabemos (seis), lo que se dice revisado (diez, con sus fuentes), seis preguntas, cuándo consultar antes (seis casos) y dos vídeos');
    check(/Falso en riñones sanos/.test(await ali.locator('.ali-dicho', { hasText: 'riñón' }).textContent()), 'el dicho del riñón: «Falso en riñones sanos»');
    check(await ali.locator('.ali-plato img').count() === 1 && await ali.locator('.ali-sabe img').count() === 6 && await ali.locator('.ali-bloque .mov-consejo-img img').count() === 1
      && await ali.locator('.prot-tarjeta[data-protocolo] img').count() === 7,
      '(9/12) sus ilustraciones: el plato, las seis de lo que sabemos, la de lo que se dice y las portadas de seis protocolos (y la de los fermentados)');
    await revisar('la entrada de Alimentación');
    await ali.locator('.ali-dia[data-d="entreno"]').click();
    check(await ali.locator('.ali-plato-panel[data-dia="entreno"]').count() === 1 && await ali.locator('.ali-dia[data-d="entreno"]').getAttribute('aria-checked') === 'true'
      && /Algo más de hidratos sin procesar/.test(await ali.locator('.ali-trozo[data-p="hidratos"]').textContent()) && /35 %/.test(await ali.locator('.ali-trozo[data-p="hidratos"]').textContent()),
      'con un toque, el plato del día de entreno duro: algo más de hidratos (35 %)');
    await ali.locator('.prot-duda', { hasText: '¿Y los suplementos?' }).locator('summary').click();
    await ali.locator('.prot-duda', { hasText: '¿Y los suplementos?' }).getByRole('button', { name: 'Ver la lista de suplementos' }).click();
    const hojaSu = p.getByRole('dialog', { name: 'Tus suplementos' });
    await hojaSu.waitFor();
    check(/Añadir de la lista de FBE/.test(await hojaSu.textContent()), 'la pregunta de los suplementos abre su lista, la de la app');
    await p.keyboard.press('Escape');
    await hojaSu.waitFor({ state: 'detached' });
    await p.emulateMedia({ colorScheme: 'dark' });
    await p.waitForTimeout(300);
    await revisar('la entrada de Alimentación, en oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
    // el agua, desde lo de junto al plato: su contador de vasos
    await ali.locator('.ali-junto-b[data-j="agua"]').click();
    await p.getByRole('heading', { name: 'Agua repartida en el día', level: 1 }).waitFor();
    const fichaA = p.locator('.prot-ficha');
    const vasos = fichaA.locator('.prot-agua');
    await vasos.waitFor();
    check(/prometedora/i.test(await fichaA.locator('.prot-sello').textContent()) && await fichaA.locator('.prot-pasos > li').count() === 5 && await fichaA.locator('.prot-duda').count() === 8
      && /0 vasos de 6-8/.test(await vasos.textContent()) && await vasos.locator('.prot-agua-vasos i').count() === 8 && await fichaA.locator('.prot-pasos img').count() === 4,
      '(9/12) «Agua repartida en el día»: sus pasos (con sus cuatro ilustraciones) y preguntas, y tus vasos de hoy (0 de 6-8)');
    await vasos.getByRole('button', { name: '1 vaso' }).click();
    await vasos.getByRole('button', { name: '1 vaso' }).click();
    check(/2 vasos de 6-8/.test(await vasos.textContent()) && await vasos.locator('.prot-agua-vasos i[data-lleno]').count() === 2, '«+1 vaso» suma (2 de 6-8)');
    await vasos.getByRole('button', { name: 'Quitar un vaso' }).click();
    check(/1 vaso de 6-8/.test(await vasos.textContent()), 'y se puede quitar uno');
    await revisar('los vasos de agua');
    await fichaA.getByRole('button', { name: 'Volver', exact: true }).click();
    // la proteína: tu ración y «Recetas con tu ración»
    await p.locator('.prot-tarjeta[data-protocolo="proteina"]').click();
    await p.getByRole('heading', { name: 'Proteína en cada comida', level: 1 }).waitFor();
    const racion = fichaA.locator('.ali-ficha');
    await racion.waitFor();
    await racion.locator('.ali-racion', { hasText: '35 g' }).waitFor({ timeout: 10000 }).catch(() => {});
    await racion.getByRole('button', { name: 'Recetas con tu ración' }).waitFor({ timeout: 10000 }).catch(() => {});
    check(/sólida/i.test(await fichaA.locator('.prot-sello').textContent()) && /Tu ración: 35 g de proteína/.test(await racion.textContent()) && await fichaA.locator('.prot-escuchar a').count() === 1
      && await fichaA.locator('.prot-pasos img').count() === 3 && await fichaA.locator('.prot-par img').count() === 2,
      '(9/12) «Proteína en cada comida»: sello sólida, tu ración arriba (35 g), su vídeo y sus ilustraciones (la pareja y el orden en el plato)');
    await racion.getByRole('button', { name: 'Recetas con tu ración' }).click();
    const banda = p.locator('.rec-racion');
    await banda.waitFor({ timeout: 10000 });
    const recetas = await p.locator('.recetario-equipo .tarjeta-equipo .nombre').allTextContents();
    check(/Con tu ración: 35 g de proteína o más/.test(await banda.textContent()) && recetas.length === 3 && /curry/.test(recetas[0]),
      '«Recetas con tu ración» lleva a Recetas con las que llegan a tu ración, de más a menos (el curry primero)');
    await revisar('recetas con tu ración');
    await banda.getByRole('button', { name: 'Ver todas' }).click();
    check(await p.locator('.rec-racion').count() === 0 && await p.locator('.recetario-equipo .tarjeta-equipo').count() === 10, 'y «Ver todas» vuelve al recetario entero');
    await irASeccion(p, 'Protocolos');
    await p.locator('.prot-tarjeta[data-seccion="alimentacion"]').click();
    await p.locator('.ali-entrada').waitFor();
    // comida de verdad: «¿Es ultraprocesado?»
    await p.locator('.prot-tarjeta[data-protocolo="comida-real"]').click();
    await p.getByRole('heading', { name: 'Comida de verdad, casi siempre', level: 1 }).waitFor();
    check(/prometedora/i.test(await fichaA.locator('.prot-sello').textContent()) && /Casi siempre/.test(await fichaA.locator('.prot-chips-ficha').textContent())
      && await fichaA.locator('.prot-pasos img').count() === 4 && await fichaA.locator('.prot-par img').count() === 2, '(9/12) «Comida de verdad, casi siempre»: sello prometedora y sus ilustraciones (la pareja, la etiqueta y el capricho)');
    await fichaA.locator('.ali-nova-b').click();
    const hojaNova = p.getByRole('dialog', { name: '¿Es ultraprocesado?' });
    await hojaNova.waitFor();
    await hojaNova.getByLabel('Código de barras').fill('2000000000022');
    await hojaNova.getByRole('button', { name: 'Ver', exact: true }).click();
    await hojaNova.locator('.ali-nova-res').waitFor();
    check(await hojaNova.locator('.ali-nova-res[data-g="4"]').count() === 1 && /Ultraprocesado/.test(await hojaNova.locator('.ali-nova-grupo').textContent()) && /dextrosa/.test(await hojaNova.locator('.ali-nova-ing').textContent())
      && await hojaNova.locator('.ali-nova-escala li').count() === 4 && await hojaNova.locator('.ali-nova-escala li[aria-current="true"]').count() === 1,
      '«¿Es ultraprocesado?»: con el código, el grupo NOVA (4, ultraprocesado) en su escala y sus ingredientes');
    await revisar('¿es ultraprocesado?');
    await hojaNova.getByRole('button', { name: 'Otro producto' }).click();
    await hojaNova.getByLabel('Código de barras').fill('2000000000015');
    await hojaNova.getByRole('button', { name: 'Ver', exact: true }).click();
    await hojaNova.locator('.ali-nova-res[data-g="1"]').waitFor();
    check(/Sin procesar o poco procesado/.test(await hojaNova.locator('.ali-nova-grupo').textContent()), 'y el yogur natural, sin procesar o poco procesado (1)');
    await p.keyboard.press('Escape');
    await hojaNova.waitFor({ state: 'detached' });
    // el pescado, por semanas; y los fermentados, como experimento
    await fichaA.getByRole('button', { name: 'Volver', exact: true }).click();
    await p.locator('.prot-tarjeta[data-protocolo="pescado"]').click();
    await p.getByRole('heading', { name: 'Pescado azul dos veces por semana', level: 1 }).waitFor();
    check(/Dos días a la semana/.test(await fichaA.locator('.prot-chips-ficha').textContent()) && await fichaA.locator('.prot-duda').count() === 8
      && await fichaA.locator('.prot-pasos img').count() === 4 && await fichaA.locator('.prot-par img').count() === 2, '(9/12) el pescado, dos días a la semana, con sus ilustraciones (las latas, la pareja del mercurio y el congelador)');
    await revisar('la ficha del pescado');
    await fichaA.getByRole('button', { name: 'Volver', exact: true }).click();
    await p.locator('.prot-tarjeta[data-protocolo="fermentados"]').click();
    await p.getByRole('heading', { name: 'Un fermentado al día', level: 1 }).waitFor();
    check(/débil/i.test(await fichaA.locator('.prot-sello').textContent()) && /tiramina|IMAO/i.test(await fichaA.locator('.prot-consulta').textContent()), '(9/12) los fermentados: sello débil (un experimento) y el aviso de los IMAO');
    check(await fichaA.locator('.prot-portada img').count() === 1 && await fichaA.locator('.prot-pasos .prot-apoyo img').count() === 1 && await fichaA.locator('.prot-pasos .prot-par img').count() === 2
      && await fichaA.locator('.prot-dudas .prot-apoyo img').count() === 1,
      '(9/12) y sus cinco ilustraciones: la portada, el yogur, la pareja de nevera y de estantería y el tarro casero');
    await revisar('la ficha de los fermentados');
    await fichaA.getByRole('button', { name: 'Volver', exact: true }).click();

    // ---------------------------------------------------------------- El coach
    await entrarComo('Pelayo');
    await p.locator('nav.tabs .tab', { hasText: 'Atletas' }).first().click();
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Iván Prieto' }).first().click();
    await p.getByRole('tab', { name: 'Seguimiento' }).first().click();
    const sec = p.locator('section.protocolos-coach');
    await sec.waitFor({ timeout: 15000 });
    await sec.scrollIntoViewIfNeeded();
    check(/Luz natural por la mañana/.test(await sec.textContent()) && /Sin recordatorio/.test(await sec.textContent()) && /1\/7/.test(await sec.textContent())
      && await sec.getByRole('button').count() === 1 && await sec.getByRole('button', { name: 'Recomendarle uno' }).count() === 1 && await sec.locator('.prot-coach-rejilla i').count() === 105,
      'el coach, en la ficha de Iván: su protocolo, su recordatorio, los días de esta semana y sus 5 semanas (solo para mirar; el único botón, recomendarle uno)');
    await sec.locator('.prot-coach-base .smb-pieza').first().waitFor({ timeout: 10000 }).catch(() => {});
    check(await sec.locator('.prot-coach-base .smb-pieza').count() === 4 && /Su semana base/.test(await sec.locator('.prot-coach-base').textContent()),
      '(8/12) y «Su semana base»: fuerza, cardio, pasos y movilidad de esta semana, solo para mirar');
    await sec.getByRole('button', { name: 'Recomendarle uno' }).click();
    const hojaRec = p.getByRole('dialog', { name: /Recomendar un protocolo/ });
    await hojaRec.waitFor();
    check(await hojaRec.locator('.prot-coach-op').count() === 29 && await hojaRec.locator('.prot-coach-op:disabled').count() === 4 && /Ya lo tiene activado/.test(await hojaRec.textContent())
      && /Lleva entrenamiento programado/.test(await hojaRec.locator('.prot-coach-op', { hasText: 'Fuerza bien hecha' }).textContent()),
      '(23) recomendar: los veintiséis protocolos; los tres que ya tiene y la fuerza (lleva entrenamiento programado), sin poder mandarlos');
    await revisar('recomendar un protocolo');
    await hojaRec.locator('.prot-coach-op:not(:disabled)', { hasText: 'Luz de día por la tarde' }).click();
    check(await toast('Enviado a Iván por el chat'), '(23) le manda el que no tiene (la luz por la tarde) por el chat');
    await revisar('la ficha del coach');

    // ---------------------------------------------------------------- El coach, en su modo atleta: los suyos
    await irASeccion(p, 'Modo atleta');
    const crear = p.getByRole('button', { name: 'Crear mi ficha y entrar' });
    await Promise.race([crear.waitFor({ timeout: 8000 }).catch(() => {}), p.locator('.banda-modo-atleta').waitFor({ timeout: 8000 }).catch(() => {})]);
    if (await crear.isVisible().catch(() => false)) await crear.click();
    await p.locator('.banda-modo-atleta').waitFor();
    await cerrarDialogos();
    await irASeccion(p, 'Protocolos');   // (3/12/2026) con Aprende en su modo atleta, las dos van en «Más»
    await p.locator('.prot-empieza').waitFor({ timeout: 10000 });
    check(/Luz natural por la mañana/.test(await p.locator('.prot-empieza').textContent()), '(mejoras) sin ninguno activado: «Por dónde empezar», con el primero');
    await p.locator('.prot-tarjeta[data-seccion="luz"]').click();
    await p.locator('.prot-tarjeta[data-protocolo="luz-manana"]').click();
    await p.locator('.prot-ficha').getByRole('button', { name: 'Activar', exact: true }).click();
    const hojaYo = p.getByRole('dialog', { name: 'Activar: Luz natural por la mañana' });
    await hojaYo.getByRole('button', { name: 'Activar', exact: true }).click();
    check(await toast('Activado: recordatorio a las 07:30'), 'el coach, en su modo atleta: abre Protocolos en su barra y activa el suyo');
    await hojaYo.waitFor({ state: 'detached' });
    await p.locator('.prot-estado').getByRole('button', { name: 'Marcar hecho hoy' }).click();
    await p.locator('.prot-estado').getByRole('button', { name: 'Hecho hoy' }).waitFor();
    await p.locator('nav.tabs .tab', { hasText: 'Hoy' }).click();
    const tarjetaYo = p.locator('.tarjeta-protocolos');
    await tarjetaYo.waitFor({ timeout: 10000 });
    check(/hecho por hoy/i.test(await tarjetaYo.textContent()), 'y lo marca, y en su Hoy le sale su tarjeta (con todo hecho, en una línea)');
    await tarjetaYo.scrollIntoViewIfNeeded();
    await revisar('el coach, en su modo atleta');
    // (8/12/2026, 128) el cardio por su cuenta: cuál y cuántos minutos, y su semana (meta, 3)
    await irASeccion(p, 'Protocolos');
    await p.locator('.prot-tarjeta[data-seccion="movimiento"]').click();
    await p.locator('.prot-tarjeta[data-protocolo="cardio"]').click();
    await p.locator('.prot-ficha').getByRole('button', { name: 'Activar', exact: true }).click();
    const hojaCa = p.getByRole('dialog', { name: 'Activar: Cardio en tres tiempos' });
    await hojaCa.getByRole('button', { name: 'Activar', exact: true }).click();
    check(await toast('Activado'), '(8/12) activa el cardio');
    await hojaCa.waitFor({ state: 'detached' });
    check(/de 3 esta semana/.test(await p.locator('.prot-semanal').textContent()), 'el cardio va por semanas: «0 de 3 esta semana»');
    await p.locator('.prot-estado').getByRole('button', { name: 'Marcar hecho hoy' }).click();
    const hojaCm = p.getByRole('dialog', { name: 'Tu cardio de hoy' });
    await hojaCm.waitFor();
    await revisar('el cardio de hoy');
    await hojaCm.locator('.prot-cardio-tipo[data-t="intensa"]').click();
    check(await hojaCm.locator('.prot-min-campo').inputValue() === '30' && /cuenta doble/.test(await hojaCm.textContent()), 'al marcarlo, cuál ha sido (intensa: 30 min de partida, y cuenta doble)');
    await hojaCm.getByRole('button', { name: '5 minutos menos' }).click();
    await hojaCm.getByRole('button', { name: 'Guardar' }).click();
    check(await toast('Guardado: intensa, 25 min'), 'lo guarda con sus minutos');
    await hojaCm.waitFor({ state: 'detached' });
    check(/Intensa · 25 min/.test(await p.locator('.prot-cardio-hoy').textContent()) && (await p.locator('.prot-semanal-n').textContent()).startsWith('1'),
      'y lo ve en la ficha: hoy, intensa, 25 min; 1 de 3 esta semana');
    await revisar('el cardio marcado');
    // (8/12/2026) el suspiro: activado, en Hoy sale «Calma en 30 s»
    await p.locator('.prot-ficha').getByRole('button', { name: 'Volver', exact: true }).click();
    await p.locator('.prot-volver').click();
    await p.locator('.prot-tarjeta[data-seccion="estres"]').click();
    await p.locator('.prot-tarjeta[data-protocolo="suspiro"]').click();
    await p.locator('.prot-ficha').getByRole('button', { name: 'Activar', exact: true }).click();
    const hojaSa = p.getByRole('dialog', { name: 'Activar: El suspiro que calma' });
    await hojaSa.getByRole('button', { name: 'Activar', exact: true }).click();
    check(await toast('Activado'), '(8/12) activa el suspiro (el tercero)');
    await hojaSa.waitFor({ state: 'detached' });
    await p.locator('nav.tabs .tab', { hasText: 'Hoy' }).click();
    const calma = p.locator('.tarjeta-protocolos .prot-sp-hoy');
    await calma.waitFor({ timeout: 10000 });
    check(/Calma en 30 s/.test(await calma.textContent()), 'y en su Hoy, «Calma en 30 s»');
    await calma.click();
    const hojaCalma = p.getByRole('dialog', { name: 'Ahora: tres suspiros' });
    await hojaCalma.waitFor();
    await revisar('calma en 30 s desde Hoy');
    await p.keyboard.press('Escape');
    await hojaCalma.waitFor({ state: 'detached' });
    // (9/12/2026) el agua, en lugar del cardio (ya tiene tres): en su Hoy, los vasos con «+1 vaso»
    await irASeccion(p, 'Protocolos');
    await p.locator('.prot-tarjeta[data-seccion="alimentacion"]').click();
    await p.locator('.prot-tarjeta[data-protocolo="agua"]').click();
    await p.getByRole('heading', { name: 'Agua repartida en el día', level: 1 }).waitFor();
    await p.locator('.prot-ficha').getByRole('button', { name: 'Cambiar uno por este' }).click();
    const hojaCb = p.getByRole('dialog', { name: 'Cambiar uno por «Agua repartida en el día»' });
    await hojaCb.locator('.prot-fila', { hasText: 'Cardio en tres tiempos' }).click();
    const hojaAg = p.getByRole('dialog', { name: 'Activar: Agua repartida en el día' });
    await hojaAg.getByRole('button', { name: 'Cambiar y activar' }).click();
    check(await toast('Cambiado: «Cardio en tres tiempos» por «Agua repartida en el día»'), '(9/12) cambia el cardio por el agua');
    await hojaAg.waitFor({ state: 'detached' });
    await p.locator('nav.tabs .tab', { hasText: 'Hoy' }).click();
    const aguaHoy = p.locator('.tarjeta-protocolos .prot-agua-hoy');
    await aguaHoy.waitFor({ timeout: 10000 });
    check(/0 vasos de 6-8/.test(await aguaHoy.textContent()), 'en su Hoy, los vasos de agua (0 de 6-8)');
    await aguaHoy.getByRole('button', { name: '1 vaso' }).click();
    check(/1 vaso de 6-8/.test(await aguaHoy.textContent()), '«+1 vaso» desde Hoy');
    await aguaHoy.scrollIntoViewIfNeeded();
    await revisar('los vasos de agua en Hoy');
    // (9/12/2026) Motivación y concentración: su entrada (cómo se aprende algo difícil), el bloque de concentración desde su
    // paso y tu plan por escrito (solo en el móvil: se guarda, se ve al volver y se borra tras confirmarlo)
    await irASeccion(p, 'Protocolos');
    await p.locator('.prot-tarjeta[data-seccion="motivacion"]').click();
    const mot = p.locator('.mot-entrada');
    await mot.waitFor();
    check(await mot.locator('.mot-paso').count() === 5 && await mot.locator('.mot-paso-ir .mot-ir').count() === 7 && await mot.locator('.prot-tarjeta[data-protocolo]').count() === 2
      && await mot.locator('.mot-sabe').count() === 6 && await mot.locator('.mot-dicho').count() === 10 && await mot.locator('.prot-dudas > .prot-duda').count() === 7
      && await mot.locator('.mot-consulta li').count() === 5 && await mot.locator('.mot-consulta a[href="tel:024"]').count() === 1 && await mot.locator('a.prot-escucha').count() === 2
      && /Ver las 29 fuentes/.test(await mot.locator('.prot-fuentes-pl summary').textContent()),
      '(9/12) Motivación y concentración: cómo se aprende algo difícil (cinco pasos), sus dos protocolos, lo que sabemos (seis), diez dichos, siete preguntas, cuándo consultar antes (con el 024), dos vídeos y 29 fuentes');
    check(/No compensa/.test(await mot.locator('.mot-dicho', { hasText: 'nicotina' }).textContent()) && /Sin pruebas claras/.test(await mot.locator('.mot-dicho', { hasText: 'binaurales' }).textContent()),
      'la nicotina: «No compensa»; los sonidos binaurales: «Sin pruebas claras»');
    check(await mot.locator('.mot-sabe img').count() === 6 && await mot.locator('.mot-bloque .mov-consejo-img img').count() === 1 && await mot.locator('.prot-tarjeta[data-protocolo] img').count() === 2,
      '(9/12) sus ilustraciones: las seis de lo que sabemos, la de lo que se dice y las portadas de sus dos protocolos');
    await revisar('la entrada de Motivación y concentración');
    await p.emulateMedia({ colorScheme: 'dark' });
    await p.waitForTimeout(300);
    await revisar('la entrada de Motivación y concentración, en oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
    await mot.locator('.mot-paso[data-p="una"] .mot-ir', { hasText: 'Un bloque de concentración' }).click();
    await p.getByRole('heading', { name: 'Un bloque de concentración', level: 1 }).waitFor();
    const fichaBc = p.locator('.prot-ficha');
    check(/Evidencia prometedora/.test(await fichaBc.locator('.prot-sello').textContent()) && await fichaBc.locator('.prot-pasos > li').count() === 5 && await fichaBc.locator('.prot-duda').count() === 8
      && /Cuando trabajas o estudias/.test(await fichaBc.locator('.prot-chips-ficha .prot-chip-momento').textContent()) && await fichaBc.locator('.prot-fuentes > li').count() === 7,
      '(9/12) el 28, «Un bloque de concentración» (desde su paso de la entrada): prometedora, cuando trabajas o estudias, 5 pasos, 8 preguntas y 7 fuentes');
    check(await fichaBc.locator('.prot-portada img').count() === 1 && await fichaBc.locator('.prot-pasos .prot-par img').count() === 2 && await fichaBc.locator('.prot-pasos .prot-apoyo img').count() === 2,
      'sus ilustraciones: la portada, la pareja del móvil (a mano y fuera), moverte antes y ponerte a prueba');
    await revisar('la ficha del bloque de concentración');
    await fichaBc.getByRole('button', { name: 'Volver', exact: true }).click();
    await mot.waitFor();
    await mot.locator('.prot-tarjeta[data-protocolo="meta-plan"]').click();
    await p.getByRole('heading', { name: 'Meta, obstáculo y plan', level: 1 }).waitFor();
    const fichaMp = p.locator('.prot-ficha');
    const planMp = fichaMp.locator('.mot-plan');
    check(/Evidencia sólida/.test(await fichaMp.locator('.prot-sello').textContent()) && /Una vez a la semana/.test(await fichaMp.locator('.prot-chips-ficha .prot-chip-momento').textContent())
      && await planMp.locator('textarea').count() === 4 && await planMp.getByRole('button', { name: 'Guardar' }).isDisabled(),
      '(9/12) el 29, «Meta, obstáculo y plan»: sólida, una vez a la semana, y sus cuatro huecos para escribirlo (sin nada escrito, no se guarda)');
    check(await fichaMp.locator('.prot-portada img').count() === 1 && await fichaMp.locator('.prot-pasos .prot-par img').count() === 2 && await fichaMp.locator('.prot-pasos .prot-apoyo img').count() === 2,
      'sus ilustraciones: la portada, lo que te frena, la pareja (si pasa esto, haré esto) y la libreta');
    await planMp.getByLabel('Tu deseo').fill('No saltarme ningún entrenamiento este mes');
    await planMp.getByLabel('Tu plan: si pasa esto, haré esto').fill('Si llego sin ganas, me cambio y hago el calentamiento');
    await planMp.getByRole('button', { name: 'Guardar' }).click();
    await planMp.getByText('Guardado en este móvil.').waitFor({ timeout: 5000 });
    const guardadoMp = await p.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.startsWith('fbe-meta-plan:')); return k ? JSON.parse(localStorage.getItem(k)) : null; });
    check(guardadoMp?.deseo === 'No saltarme ningún entrenamiento este mes' && /calentamiento/.test(guardadoMp.plan) && guardadoMp.obstaculo === '', 'lo guarda solo en el móvil, aparte para este atleta');
    await revisar('tu plan por escrito');
    await fichaMp.getByRole('button', { name: 'Volver', exact: true }).click();
    await mot.waitFor();
    await mot.locator('.prot-tarjeta[data-protocolo="meta-plan"]').click();
    const planMp2 = p.locator('.prot-ficha .mot-plan');
    await planMp2.waitFor();
    check(await planMp2.getByLabel('Tu deseo').inputValue() === 'No saltarme ningún entrenamiento este mes' && /Guardado el/.test(await planMp2.locator('.mot-plan-estado').textContent()), 'al volver, ahí está, con su fecha');
    await planMp2.getByRole('button', { name: 'Borrar' }).click();
    await planMp2.getByRole('button', { name: 'Sí, borrar' }).click();
    check(await planMp2.getByLabel('Tu deseo').inputValue() === '' && await p.evaluate(() => !Object.keys(localStorage).some((x) => x.startsWith('fbe-meta-plan:'))), 'y se borra tras confirmarlo, del móvil también');
  } finally {
    check(!errores.length, errores.length ? `sin errores: ${errores.slice(0, 6).join(' // ')}` : 'sin errores en la consola, sin desbordes y sin fallos de accesibilidad');
    await ctx.close();
  }
}
