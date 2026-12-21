// (19/12/2026) El análisis automático de los vídeos de técnica, en la demo con puntos del cuerpo de prueba (el modelo de
// verdad no encontraría a nadie en el vídeo de ejemplo, que es un dibujo): una sentadilla corta, dos repeticiones.
//   · El coach abre el vídeo de Ana en Revisar: «Análisis automático» sale solo, con las repeticiones, el ritmo y, como «Para la
//     próxima», «Baja algo más»; tocar una repetición lleva el vídeo allí.
//   · El coach guarda en la corrección los ángulos de cada repetición y los ve, vídeo a vídeo, en «Su técnica».
//   · Ana, en su propio vídeo: «Tu análisis» con lo medido y sin correcciones (se las hace su coach).
//   · La cámara guiada comprueba el encuadre antes de grabar (y en la cuenta atrás); al grabar, se para.
//   · Sin los puntos de prueba (en la demo), no sale nada ni se pide el modelo.
//   Dentro de e2e.test.mjs:  const { probarVideoAuto } = await import('./e2e-video-auto.mjs'); await probarVideoAuto({ navegador, check });

// Los puntos de prueba: un monigote de lado que hace dos medias sentadillas en 3 s (lo mismo que test/tecnica-auto.test.mjs)
function posePrueba() {
  const W = 360, H = 640;
  const IDX = { nariz: [0, 0], boca: [9, 10], oreja: [7, 8], hombro: [11, 12], codo: [13, 14], muneca: [15, 16], cadera: [23, 24], rodilla: [25, 26], tobillo: [27, 28], talon: [29, 30], pie: [31, 32] };
  const arriba = { nariz: [165, 200], boca: [167, 206], oreja: [158, 198], hombro: [152, 225], codo: [150, 250], muneca: [159, 220], cadera: [150, 350], rodilla: [156, 450], tobillo: [150, 550], talon: [141, 555], pie: [181, 556] };
  const abajo = { nariz: [190, 274], boca: [192, 280], oreja: [183, 272], hombro: [170, 300], codo: [167, 325], muneca: [175, 296], cadera: [135, 415], rodilla: [186, 456], tobillo: [150, 550], talon: [141, 555], pie: [181, 556] };
  const fase = (t) => { const x = t - 0.2; if (x < 0 || x >= 2.6) return 0; const c = x % 1.3; return c < 0.25 ? 0 : c < 0.75 ? (c - 0.25) / 0.5 : c < 0.85 ? 1 : 1 - (c - 0.85) / 0.45; };
  window.__fbePosePrueba = (t) => {
    const u = fase(t);
    const kp = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.02 }));
    for (const [n, [i, d]] of Object.entries(IDX)) {
      const x = arriba[n][0] + (abajo[n][0] - arriba[n][0]) * u, y = arriba[n][1] + (abajo[n][1] - arriba[n][1]) * u;
      kp[i] = { x: x / W, y: y / H, visibility: 0.95 };
      if (d !== i) kp[d] = { x: (x + 3) / W, y: (y - 2) / H, visibility: 0.3 };
    }
    return kp;
  };
}

export async function probarVideoAuto({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  async function abrir(conPrueba = true) {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    const pedidas = [];
    p.on('request', (r) => pedidas.push(r.url()));
    if (conPrueba) await p.addInitScript(posePrueba);
    await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
    await p.goto(`${base}/?demo`);
    return { ctx, p, pedidas };
  }
  const cerrarDialogos = async (p) => {
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Empezar', 'Saltar']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 4000 }).catch(() => {}); hecho = true; break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
  };
  const entrar = async (p, quien) => {
    await p.getByRole('button', { name: new RegExp(quien) }).first().click();
    await p.locator('nav.tabs, .app.coach').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1500);
    await cerrarDialogos(p);
  };
  // El vídeo de Ana por revisar (el más reciente de los de la sentadilla de ejemplo)
  const videoAna = (p) => p.evaluate(async () => {
    const b = globalThis.__fbeDemo;
    const ana = (await b.select('atletas', {})).find((a) => /^Ana\b/.test(a.nombre || ''));
    const vs = (await b.select('archivos', {})).filter((a) => a.tipo === 'video_tecnica' && a.atleta_id === ana?.id && /ejemplo-sentadilla\.mp4$/.test(a.ruta)).sort((x, y) => (x.fecha < y.fecha ? 1 : -1));
    return vs[0]?.id || null;
  });

  // 1. El coach, en Revisar
  let { ctx, p, pedidas } = await abrir();
  try {
    await entrar(p, 'Pelayo');
    await p.locator('.tab', { hasText: 'Revisar' }).first().click();
    await p.getByRole('heading', { name: 'Revisar' }).waitFor();
    const det = p.locator('.tarjeta-revisar', { hasText: 'Ana' }).filter({ hasText: 'Vídeo:' }).first();
    await det.waitFor({ timeout: 20000 });
    await det.getByRole('button', { name: 'Ver y comentar' }).click();
    await det.locator('video.medio').waitFor({ timeout: 20000 });
    const aa = det.locator('.aa-tarjeta');
    await aa.locator('.aa-resumen').waitFor({ timeout: 60000 });
    const resumen = await aa.locator('.aa-resumen').textContent();
    check(/^2 repeticiones · bajada \d,\d s · subida \d,\d s$/.test(resumen) && (await aa.getByRole('heading', { name: 'Análisis automático' }).count()) === 1 && (await aa.locator('.chip', { hasText: 'Experimental' }).count()) === 1,
      `el coach abre el vídeo y el análisis sale solo, sin tocar nada («${resumen}»), marcado «Experimental»`);
    const proxima = await aa.locator('.aa-proxima').textContent().catch(() => '');
    check(/Para la próxima/.test(proxima) && /Baja algo más/.test(proxima), `con una sola cosa como «Para la próxima»: la profundidad («${proxima.slice(0, 60)}…»)`);
    check(await aa.locator('.aa-bien li').count() >= 1 && /se calcula en tu móvil: el vídeo no sale de aquí/i.test(await aa.textContent()), 'lo que está bien, en su lista, y que se calcula en el móvil sin que el vídeo salga');
    check(!pedidas.some((u) => /\/modelos\//.test(u)), 'con los puntos de prueba no se pide el modelo de verdad');
    await aa.getByRole('button', { name: 'Repetición 2' }).click();
    await p.waitForTimeout(400);
    const t = await det.locator('video.medio').evaluate((v) => v.currentTime);
    check(t > 1.2 && t < 1.8, `tocar la repetición 2 lleva el vídeo a donde empieza (${t.toFixed(2)} s)`);
    // (punto 7) La palanca: la frase de abajo y, al abrirla, el fotograma con la línea de la carga y las dos palancas
    const pl = aa.locator('.aa-pl');
    const frase = await pl.locator('.aa-pl-frase').textContent().catch(() => '');
    check(/^Abajo, la línea de la carga pasa /.test(frase) && /(le exige más a la (cadera|rodilla)|se reparte entre las dos)\.$/.test(frase), `«La palanca», en una frase («${frase}»)`);
    await pl.getByRole('button', { name: 'Ver la palanca' }).click();
    const svg = pl.getByRole('img', { name: /^Repetición 1: Abajo, la línea de la carga/ });
    await svg.waitFor({ timeout: 10000 });
    check((await pl.locator('.aa-pl-carga').count()) === 1 && (await pl.locator('.aa-pl-cadera').count()) === 1 && (await pl.locator('.aa-pl-rodilla').count()) === 1 && /Línea de la carga/.test(await pl.textContent()),
      'al abrirla: la línea de la carga y las palancas de la cadera y de la rodilla, con su leyenda');
    await p.waitForFunction(() => !!document.querySelector('.aa-pl-con-foto'), null, { timeout: 10000 }).catch(() => {});
    check((await pl.locator('.aa-pl-con-foto').count()) === 1, 'sobre el fotograma de ese momento del vídeo');
    await pl.getByRole('button', { name: 'Palanca de la repetición 2' }).click();
    await pl.getByRole('img', { name: /^Repetición 2:/ }).waitFor({ timeout: 5000 });
    check((await pl.getByRole('button', { name: 'Palanca de la repetición 2' }).getAttribute('aria-pressed')) === 'true', 'y se cambia de repetición');
    await pl.getByRole('button', { name: 'Ver este momento en el vídeo' }).click();
    await p.waitForTimeout(400);
    const t2 = await det.locator('video.medio').evaluate((v) => v.currentTime);
    check(t2 > 1.8 && t2 < 2.8, `«Ver este momento en el vídeo» lleva a abajo de la repetición 2 (${t2.toFixed(2)} s)`);
    // (19/12/2026, puntos 6 y 8) «Guardar en la corrección»: los ángulos de cada repetición, nunca los puntos del cuerpo
    const idVid = await videoAna(p);
    await aa.getByRole('button', { name: 'Guardar en la corrección' }).click();
    await aa.getByText('Los ángulos de cada repetición ya están en la corrección.').waitFor({ timeout: 15000 });
    const an = await p.evaluate(async (id) => (await globalThis.__fbeDemo.select('video_revisiones', { eq: { archivo_id: id } }))[0]?.analisis || null, idVid);
    const repsG = an?.pose?.reps || [];
    check(repsG.length === 2 && repsG.every((r) => Number.isInteger(r.rodilla) && Array.isArray(r.t) && r.t.length === 2) && ['izq', 'der'].includes(an.pose.lado) && !/kp|fotos/.test(JSON.stringify(an)) && JSON.stringify(an).length < 600,
      `«Guardar en la corrección»: quedan los ángulos de las 2 repeticiones (rodilla ${repsG.map((r) => r.rodilla).join(' y ')}°), nunca el vídeo ni los puntos del cuerpo`);
    check((await aa.getByRole('button', { name: 'Guardar en la corrección' }).count()) === 0, 'y el botón deja paso a «ya están en la corrección»');
    // «Su técnica», vídeo a vídeo: con otro vídeo de la sentadilla analizado (el de hace 28 días), la gráfica del ángulo de la rodilla
    await p.evaluate(async (id) => {
      const b = globalThis.__fbeDemo;
      const [v] = await b.select('archivos', { eq: { id } });
      const otro = (await b.select('archivos', {})).find((a) => a.tipo === 'video_tecnica' && a.atleta_id === v.atleta_id && a.id !== id && a.ejercicio_id === v.ejercicio_id);
      await b.update('video_revisiones', { analisis: { v: 1, pose: { lado: 'izq', reps: [{ t: [0.5, 2.5], rodilla: 104, tronco: 30 }, { t: [3, 5], rodilla: 100, tronco: 32 }] } } }, { eq: { archivo_id: otro.id } });
    }, idVid);
    await p.keyboard.press('Escape').catch(() => {});
    await p.locator('.tab', { hasText: 'Atletas' }).first().click();
    // (21/12/2026) la tarjeta de Ana por su id: «hasText: 'Ana'» también encontraba la de otro atleta que la nombra (la de Carlos,
    // los lunes, con lo de su compañera de entreno)
    const anaId = await p.evaluate(async () => (await globalThis.__fbeDemo.select('atletas', {})).find((a) => /^Ana\b/.test(a.nombre || ''))?.id);
    await p.locator(`.tarjeta-atleta[data-atleta="${anaId}"]`).first().click();
    await p.getByRole('tab', { name: 'Vídeos y fotos' }).click();
    const mt = p.locator('.mi-tecnica');
    await mt.waitFor({ timeout: 15000 });
    const chipS = mt.locator('.selector-chips button', { hasText: 'Sentadilla' });
    if (await chipS.count()) await chipS.first().click();
    const ang = mt.locator('.pila-xs', { hasText: 'Ángulo de la rodilla abajo' });
    await ang.waitFor({ timeout: 10000 });
    const htmlA = await ang.evaluate((e) => e.outerHTML);
    check(/Experimental/.test(htmlA) && /Menos grados es bajar más/.test(htmlA) && /de lado/.test(htmlA) && /2 puntos/.test(htmlA),
      '«Su técnica»: con dos vídeos analizados, el ángulo de la rodilla abajo vídeo a vídeo (experimental, comparable si se graba igual, de lado)');
  } catch (e) { check(false, `el coach: ${e.message.split('\n')[0]}`); } finally { await ctx.close(); }

  // 2. Ana, en su propio vídeo: lo medido, sin correcciones
  ({ ctx, p, pedidas } = await abrir());
  try {
    await entrar(p, 'Ana');
    const id = await videoAna(p);
    await p.evaluate((h) => { location.hash = h; }, `#videos/${id}`);
    const det = p.getByRole('dialog').filter({ has: p.locator('video.medio') }).last();
    await det.locator('video.medio').waitFor({ timeout: 20000 });
    const aa = det.locator('.aa-tarjeta');
    await aa.locator('.aa-resumen').waitFor({ timeout: 60000 });
    check((await aa.getByRole('heading', { name: 'Tu análisis' }).count()) === 1 && /2 repeticiones/.test(await aa.locator('.aa-resumen').textContent())
      && (await aa.locator('.aa-proxima').count()) === 0 && (await aa.locator('.aa-bien').count()) === 0 && /La técnica te la corrige tu coach/.test(await aa.textContent()),
      'Ana, en su vídeo: «Tu análisis» con las repeticiones y el ritmo, sin correcciones (se las hace su coach)');
    check((await aa.locator('.aa-pl-frase').count()) === 1, 'y la palanca, que explica y no corrige, también para ella');
  } catch (e) { check(false, `Ana: ${e.message.split('\n')[0]}`); } finally { await ctx.close(); }

  // 3. La cámara guiada: antes de grabar, el encuadre con los puntos del cuerpo (aquí, los de prueba: de lado y entero)
  ({ ctx, p, pedidas } = await abrir());
  try {
    await entrar(p, 'Ana');
    const id = await p.evaluate(async () => {
      const b = globalThis.__fbeDemo;
      const ana = (await b.select('atletas', {})).find((a) => /^Ana\b/.test(a.nombre || ''));
      const vs = (await b.select('archivos', {})).filter((a) => a.tipo === 'video_tecnica' && a.atleta_id === ana?.id && a.revisado_en);
      return vs[0]?.id || null;
    });
    await p.evaluate((h) => { location.hash = h; }, `#videos/${id}`);
    const det = p.getByRole('dialog').filter({ has: p.locator('video.medio') }).last();
    await det.locator('video.medio').waitFor({ timeout: 20000 });
    await det.getByRole('button', { name: 'Grabar de nuevo con la corrección' }).click();
    const cam = p.getByRole('dialog', { name: /^Repetir:/ });
    await cam.waitFor();
    await cam.locator('.camara-espera', { hasText: 'Abriendo' }).waitFor({ state: 'detached', timeout: 15000 });
    const chip = cam.locator('.aa-encuadre');
    await chip.waitFor({ timeout: 15000 });
    check((await chip.textContent()).includes('Bien encuadrado') && (await chip.getAttribute('role')) === 'status', `la cámara comprueba el encuadre antes de grabar («${(await chip.textContent()).trim()}»)`);
    const deContar = cam.getByRole('button', { name: 'Contar las repeticiones' });
    check(await deContar.getAttribute('aria-pressed') === 'false', '«Contar las repeticiones» se puede encender (de serie, apagado)');
    await deContar.click();
    await cam.getByRole('button', { name: /^Grabar en \d+ segundos/ }).click();
    await cam.locator('.camara-cuenta').waitFor();
    check(await chip.count() === 1, 'durante la cuenta atrás (cuando uno se coloca) sigue comprobándolo');
    await cam.locator('.camara-rec').waitFor({ timeout: 15000 });
    await p.waitForTimeout(500);
    check(await cam.locator('.aa-encuadre').count() === 0, 'y al empezar a grabar se para');
    // (21/12/2026) contar las repeticiones mientras se graba: aquí, encendido a mano (de serie, apagado)
    await p.waitForFunction(() => Number(document.querySelector('.camara-reps')?.textContent) === 2, null, { timeout: 15000 }).catch(() => {});
    check((await cam.locator('.camara-reps').textContent().catch(() => '')).trim() === '2', 'mientras graba, cuenta las repeticiones en grande (2)');
    await cam.getByRole('button', { name: 'Parar la grabación' }).click();
    await cam.locator('.camara-contadas').waitFor({ timeout: 15000 });
    check(/^2 repeticiones contadas$/.test((await cam.locator('.camara-contadas').textContent()).trim()), 'y al parar dice cuántas ha contado');
    await cam.getByRole('button', { name: 'Cerrar la cámara' }).click();
  } catch (e) { check(false, `la cámara: ${e.message.split('\n')[0]}`); } finally { await ctx.close(); }

  // 4. Sin puntos de prueba, en la demo: nada (ni se pide el modelo)
  ({ ctx, p, pedidas } = await abrir(false));
  try {
    await entrar(p, 'Ana');
    const id = await videoAna(p);
    await p.evaluate((h) => { location.hash = h; }, `#videos/${id}`);
    const det = p.getByRole('dialog').filter({ has: p.locator('video.medio') }).last();
    await det.locator('video.medio').waitFor({ timeout: 20000 });
    await p.waitForTimeout(2500);
    check((await det.locator('.aa-tarjeta').count()) === 0 && !pedidas.some((u) => /\/modelos\//.test(u)), 'en la demo, sin los puntos de prueba, no sale ni se descarga el modelo');
  } catch (e) { check(false, `sin puntos: ${e.message.split('\n')[0]}`); } finally { await ctx.close(); }

  // 4 bis. (21/12/2026) «Buscar el disco»: el coach no tiene que tocarlo (el vídeo de muestra: un monigote con un disco rojo)
  ({ ctx, p, pedidas } = await abrir(false));
  try {
    await entrar(p, 'Pelayo');
    await p.locator('.tab', { hasText: 'Revisar' }).first().click();
    const t = p.locator('.tarjeta-revisar').filter({ hasText: 'Vídeo:' }).first();
    await t.getByRole('button', { name: 'Ver y comentar' }).click();
    await p.waitForFunction(() => [...document.querySelectorAll('.tarjeta-revisar video.medio')].some((v) => v.readyState >= 1 && v.videoWidth > 0));
    await t.getByRole('button', { name: 'Analizar el vídeo' }).click();
    await t.getByRole('button', { name: 'Buscar el disco' }).click();
    await t.locator('.capa-circulo circle').waitFor({ timeout: 20000 });
    const d = await t.locator('.capa-circulo circle').evaluate((c) => { const b = c.ownerSVGElement.getBoundingClientRect(), r = c.getBoundingClientRect(); return [(r.left + r.width / 2 - b.left) / b.width, (r.top + r.height / 2 - b.top) / b.height]; });
    check(Math.abs(d[1] - 0.27) < 0.06 && Math.abs(d[0] - 0.5) < 0.12 && /Lo ha encontrado la app/.test(await t.locator('.analisis-cuerpo').textContent()), `«Buscar el disco» lo rodea sin tocar nada (en ${d.map((x) => x.toFixed(2)).join(', ')}) y pide comprobarlo`);
  } catch (e) { check(false, `buscar el disco: ${e.message.split('\n')[0]}`); } finally { await ctx.close(); }

  // 5. FBE Esencial (Tomás, sin coach): en el descanso, «Grábate y compáralo» con su vídeo: «Tu análisis» con correcciones
  {
    const ctx5 = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    const p5 = await ctx5.newPage();
    p5.on('pageerror', (e) => errores.push(e.message));
    try {
      await p5.addInitScript(posePrueba);
      await p5.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-escena-200', '1'); } catch { /* */ } });
      await p5.goto(`${base}/?demo=esencial`);
      await entrar(p5, 'Tomás');
      await p5.locator('.hero-dia .btn-hero').click();
      await p5.getByRole('button', { name: 'Empezar', exact: true }).click();
      const ej = p5.locator('.sesion-vista .ejercicio').first();
      await ej.waitFor();
      await cerrarDialogos(p5);
      for (const b of await p5.locator('.pista').getByRole('button', { name: 'Entendido' }).all()) await b.click().catch(() => {});
      const antes = ej.locator('.antes-de-empezar');
      if (await antes.count()) await antes.getByRole('button', { name: 'Vale, a por ello' }).click().catch(() => {});
      await ej.getByLabel('Repeticiones de la serie 1').fill('6');
      await p5.keyboard.press('Escape');
      await ej.getByRole('button', { name: 'Marcar la serie 1 como hecha' }).click();
      const reloj = p5.locator('.temporizador');
      await reloj.waitFor();
      await reloj.getByRole('button', { name: 'Aprender' }).click();
      const hoja = p5.locator('.apuntes'), tarjeta = hoja.locator('article.apunte');
      await tarjeta.waitFor();
      let sheet = null;
      for (let i = 0; i < 14 && !sheet; i++) {
        const b = tarjeta.getByRole('button', { name: 'Grábate y compáralo' });
        if (await b.count()) { await b.click(); sheet = p5.locator('.hoja-dialogo', { hasText: 'Grábate y compáralo' }); break; }
        if (await hoja.locator('.apunte-recordar').count()) { await hoja.locator('.apunte-recordar').click(); await hoja.getByRole('button', { name: /^Bien/ }).click(); }
        else if (await tarjeta.locator('.apunte-destapar').count()) { await tarjeta.locator('.apunte-destapar').click(); await hoja.getByRole('button', { name: 'Lo sabía', exact: true }).click(); }
        else if (await tarjeta.locator('.apunte-opcion').count() && !(await tarjeta.locator('.apunte-opcion[disabled]').count())) { await tarjeta.locator('.apunte-opcion').first().click(); await hoja.locator('.apuntes-pie .btn-primario').click(); }
        else await hoja.locator('.apuntes-pie .btn').last().click();
        await p5.waitForTimeout(380);
      }
      if (!sheet) throw new Error('no salió «Grábate y compáralo» en el descanso');
      await sheet.waitFor();
      const { readFileSync } = await import('node:fs');
      const fuente = readFileSync(new URL('../web/src/datos/video-demo.js', import.meta.url), 'utf8');
      const b64 = fuente.match(/base64,([A-Za-z0-9+/=]+)/)[1];
      await sheet.locator('input[type=file]').first().setInputFiles({ name: 'serie.mp4', mimeType: 'video/mp4', buffer: Buffer.from(b64, 'base64') });
      const aa = sheet.locator('.aa-tarjeta');
      await aa.locator('.aa-resumen').waitFor({ timeout: 60000 });
      const txt = await aa.textContent();
      if (process.env.FBE_CAPTURA_AA) await aa.screenshot({ path: process.env.FBE_CAPTURA_AA });
      check((await aa.getByRole('heading', { name: 'Tu análisis' }).count()) === 1 && /repeticiones?/.test(await aa.locator('.aa-resumen').textContent())
        && ((await aa.locator('.aa-proxima').count()) === 1 || /Nada que corregir/.test(txt)) && !/te la corrige tu coach/.test(txt),
        `FBE Esencial (Tomás, sin coach): «Grábate y compáralo» y su vídeo se analiza solo, con «Para la próxima» («${(await aa.locator('.aa-proxima').textContent().catch(() => txt)).replace(/\s+/g, ' ').slice(0, 70)}»)`);
      const desborda = await p5.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      check(!desborda, 'y todo cabe a 390 px');
    } catch (e) { check(false, `FBE Esencial: ${e.message.split('\n')[0]}`); } finally { await ctx5.close(); }
  }

  check(errores.length === 0, `sin errores de página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4174);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  console.log('\nVídeos: el análisis automático');
  try { await probarVideoAuto({ navegador, check }); } finally { await navegador.close(); srv.close(); }
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  process.exit(fallos ? 1 : 0);
}
