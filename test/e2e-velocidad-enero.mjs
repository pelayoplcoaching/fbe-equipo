// (2/1/2027) Velocidad que se nota, en la demo: la sesión se abre con lo que Hoy ya había traído (sin siluetas) y lo que
// llega por detrás no pisa una serie recién apuntada; la onda del visto y la barra de arriba se mueven sin repintar; los
// toques que tardan se apuntan por pantalla; y Progreso, al volver, sale con lo ya visto.
// Lo llama e2e.test.mjs.   Suelta: npm run build && node test/suelta.mjs e2e-velocidad-enero
const MOVIL = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true };

export async function probarVelocidadEnero({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext(MOVIL);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|vibrate/.test(m.text())) errores.push(m.text()); });
  const cerrar = async () => {
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no']) { const b = d.getByRole('button', { name: nombre, exact: true }).first(); if (await b.isVisible().catch(() => false)) { await b.click(); hecho = true; break; } }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
    }
  };
  const medidas = () => p.evaluate(() => { try { return JSON.parse(localStorage.getItem('fbe-rend-v1') || 'null')?.datos || {}; } catch { return {}; } });
  try {
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /^Ana/ }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 20000 });
    await p.waitForTimeout(1200); await cerrar();

    // 1. Con la base tardando (150 ms por consulta), Hoy trae la sesión de hoy y, al abrirla, no hay nada que esperar
    await p.evaluate(() => localStorage.setItem('fbe-demo-retraso', '150'));
    await p.reload();
    await p.locator('nav.tabs').waitFor({ timeout: 20000 });
    const empezar = p.locator('.hero-dia').getByRole('button', { name: /^(Empezar|Continuar) sesión/ }).first();
    await empezar.waitFor({ timeout: 20000 });
    // (lo de la sesión de hoy ha llegado cuando la tarjeta dice cuántos ejercicios son)
    await p.locator('.hero-dia').getByText(/\d+ ejercicios/).first().waitFor({ timeout: 20000 });
    await p.waitForTimeout(600); await cerrar();
    await p.evaluate(() => {
      window.__sil = 0;
      const mira = () => { if ([...document.querySelectorAll('[aria-busy="true"], .siluetas')].some((e) => /Cargando la sesi/.test(e.getAttribute('aria-label') || e.textContent || ''))) window.__sil++; };
      new MutationObserver(mira).observe(document.body, { childList: true, subtree: true });
    });
    await empezar.click();
    await p.locator('.portada-sesion, .sesion-vista').first().waitFor({ timeout: 6000 });
    const siluetas = await p.evaluate(() => window.__sil);
    check(siluetas === 0, `la sesión de hoy se abre con lo que Hoy ya había traído: sin siluetas de carga (vistas: ${siluetas})`);
    for (const n of [/^Empezar/, /^Seguir/, /^Continuar/]) { const b = p.getByRole('button', { name: n }).first(); if (await b.isVisible().catch(() => false)) { await b.click(); break; } }
    const porMarcar = p.locator('.sesion-vista .serie .hecho-btn[aria-pressed="false"]').first();
    await porMarcar.waitFor({ timeout: 8000 });
    await cerrar();
    await porMarcar.click();
    await p.locator('.sesion-vista .serie.hecha').first().waitFor({ timeout: 8000 });
    await p.waitForTimeout(3500); await cerrar();
    // Y lo que llega por detrás no pisa lo apuntado. Se vuelve a Hoy y se abre otra vez la sesión (ya empezada) como con mala
    // cobertura: la base tarda cinco segundos, así que lo que se pone al día por detrás es la copia del móvil, que sale a
    // los 1,2 s y es de ANTES de la serie que se apunta nada más entrar
    await p.locator('.sesion-vista .cabecera button[aria-label="Volver"]').first().click();
    const seguir = p.locator('.hero-dia').getByRole('button', { name: /^(Empezar|Continuar) sesión/ }).first();
    await seguir.waitFor({ timeout: 20000 });
    await p.waitForTimeout(2500); await cerrar();
    await p.evaluate(() => {
      localStorage.setItem('fbe-demo-retraso', '0');
      const d = globalThis.__fbeDemo, leer = d.select.bind(d);
      window.__lenta = true;
      d.select = async (...a) => { const x = await leer(...a); if (window.__lenta) await new Promise((ok) => { setTimeout(ok, 5000); }); return x; };
      // (como si acabara de llegar una notificación: lo recordado ya no se da por recién cargado y, al abrir la sesión, se pone al día)
      window.dispatchEvent(new Event('fbe-notificacion'));
    });
    const antes = await p.evaluate(() => { window.__abro = performance.now(); return null; });
    await seguir.click();
    const visto = p.locator('.sesion-vista .serie .hecho-btn[aria-pressed="false"]').first();
    await visto.waitFor({ timeout: 8000 });
    const hechasAntes = await p.locator('.sesion-vista .serie .hecho-btn[aria-pressed="true"]').count();
    await visto.click();
    const tardo = await p.evaluate(() => { window.__lenta = false; return Math.round(performance.now() - window.__abro); });
    await p.locator('.sesion-vista .serie .hecho-btn[aria-pressed="true"]').nth(hechasAntes).waitFor({ timeout: 8000 });
    // (la copia, de antes de esta serie, llega a los 1,2 s de abrir; la base, a los 5 s)
    await p.waitForTimeout(6500); await cerrar();
    const despues = await p.locator('.sesion-vista .serie .hecho-btn[aria-pressed="true"]').count();
    check(antes === null && hechasAntes >= 1 && despues === hechasAntes + 1,
      `lo que llega por detrás, de antes de apuntar, no pisa la serie recién apuntada (hechas: ${hechasAntes} → ${despues}; apuntada a los ${tardo} ms de abrir; la copia del móvil, de antes, llega a los 1200)`);

    // 2. La siguiente serie «te llama» con una capa que crece (escala y opacidad), no con una sombra; y la barra de arriba
    // se llena desplazándose, no cambiando de ancho
    const mov = await p.evaluate(() => {
      const b = document.querySelector('.sesion-vista .serie.siguiente:not(.hecha) .hecho-btn');
      const onda = b ? getComputedStyle(b, '::before') : null;
      const lleno = document.querySelector('.sesion-vista .tramo-lleno, .sesion-vista .barra-sesion span');
      const cs = lleno ? getComputedStyle(lleno) : null;
      const reglas = [];
      const anda = (lista) => { for (const r of lista.cssRules || []) { if (r.type === CSSRule.KEYFRAMES_RULE && r.name === 'te-llama') reglas.push([...r.cssRules].map((k) => k.style.cssText).join(' ')); else if (r.cssRules) anda(r); } };
      for (const h of document.styleSheets) { try { anda(h); } catch { /* */ } }
      return { hay: !!b, nombre: onda?.animationName, contenido: onda?.content, deBoton: b ? getComputedStyle(b).animationName : null, pasos: reglas.join(' | '),
        lleno: lleno?.style.transform || '', ancho: lleno?.style.width || '', trans: cs?.transitionProperty || '' };
    });
    check(mov.hay && mov.nombre === 'te-llama' && !/te-llama/.test(mov.deBoton || '') && /transform/.test(mov.pasos) && /opacity/.test(mov.pasos) && !/box-shadow/.test(mov.pasos),
      `la onda de la serie que toca es una capa que crece y se desvanece (escala y opacidad), no una sombra ${JSON.stringify({ ...mov, pasos: mov.pasos.slice(0, 90) })}`);
    check(/^translateX\(-?[\d.]+%\)$/.test(mov.lleno) && !mov.ancho && /transform/.test(mov.trans) && !/width/.test(mov.trans),
      `la barra de arriba se llena desplazándose, no cambiando de ancho («${mov.lleno}», transición: ${mov.trans})`);

    // 3. Los toques que tardan se apuntan también por pantalla, y al abrir, hasta ver la tarjeta de arriba de Hoy
    await p.evaluate(() => { window.addEventListener('pointerup', () => { const t = performance.now(); while (performance.now() - t < 180) { /* un toque lento */ } }, true); });
    await p.locator('.sesion-vista .cabecera h1, .sesion-vista h1').first().click();
    await p.waitForTimeout(400);
    // (se guardan en el móvil a los cinco segundos, o al dejar la app)
    await p.waitForTimeout(5600);
    const m1 = await medidas();
    check((m1['toque-lento']?.n || 0) >= 1 && (m1['toque:sesion']?.n || 0) >= 1,
      `un toque que tarda dentro de la sesión se apunta en «toque-lento» y en «toque:sesion» (${Object.keys(m1).filter((k) => k.startsWith('toque')).map((k) => `${k}=${m1[k].n}`).join(', ')})`);
    check((m1['arranque-portada']?.n || 0) >= 1 && (m1.arranque?.n || 0) >= 1 && m1['arranque-portada'].max >= m1.arranque.max - 50 && !m1['arranque-ligero'],
      `al abrir se apunta cuánto tarda en verse entera la tarjeta de arriba de Hoy (${m1['arranque-portada']?.max} ms; abrir, ${m1.arranque?.max} ms), y «en modo ligero» solo si lo está`);

    // 4. Progreso, al volver: lo ya visto sale al momento (el mapa de constancia no vuelve a cargarse a la vista)
    await p.evaluate(() => localStorage.setItem('fbe-demo-retraso', '200'));
    await p.reload();
    await p.locator('nav.tabs').or(p.locator('.sesion-vista')).first().waitFor({ timeout: 20000 });
    await p.waitForTimeout(800); await cerrar();
    if (await p.locator('.sesion-vista').count()) { await p.locator('.sesion-vista .cabecera button').first().click(); await p.locator('nav.tabs').waitFor({ timeout: 20000 }); }
    await p.evaluate(() => { location.hash = '#progreso'; });
    await p.locator('.mapa-constancia, .mapa').first().waitFor({ timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(3500); await cerrar();
    const hayMapa = await p.locator('.mapa-constancia, .mapa').count();
    await p.evaluate(() => { location.hash = '#semana'; });
    await p.waitForTimeout(900);
    await p.evaluate(() => { window.__t = performance.now(); location.hash = '#progreso'; });
    const tarda = await p.evaluate(() => new Promise((ok) => { const t0 = performance.now(); const mira = () => { if (document.querySelector('.mapa-constancia, .mapa')) ok(Math.round(performance.now() - t0)); else if (performance.now() - t0 > 4000) ok(-1); else requestAnimationFrame(mira); }; mira(); }));
    check(hayMapa > 0 && tarda >= 0 && tarda < 190, `al volver a Progreso, el mapa de constancia sale con lo ya visto, sin esperar a la base (${tarda} ms con la base a 200 ms por consulta)`);
  } finally {
    await p.evaluate(() => localStorage.removeItem('fbe-demo-retraso')).catch(() => {});
    await ctx.close();
  }

  // 5. Al abrir la app, lo de la sesión de hoy sale de la copia del móvil sin esperar a la base (la tarjeta de arriba de Hoy dice
  // enseguida cuántos ejercicios son); y si se entra en la sesión antes de que conteste la base, lo de la base se pone al llegar
  {
    const ctx2 = await navegador.newContext(MOVIL);
    const q = await ctx2.newPage();
    q.on('pageerror', (e) => errores.push(e.message));
    const cerrar2 = async () => { for (let i = 0; i < 5; i++) { if (!(await q.locator('[role=dialog]').last().isVisible().catch(() => false))) break; await q.keyboard.press('Escape'); await q.waitForTimeout(250); } };
    try {
      await q.goto(`${base}/?demo`);
      await q.getByRole('button', { name: /^Ana/ }).first().click();
      await q.locator('nav.tabs').waitFor({ timeout: 20000 });
      await q.locator('.hero-dia').getByText(/\d+ ejercicios/).first().waitFor({ timeout: 20000 });
      // (un momento, para que la copia de la sesión quede guardada en el móvil)
      await q.waitForTimeout(2500); await cerrar2();
      // En la base, la sesión de hoy cambia de nombre (como si el coach la hubiera tocado); la copia del móvil sigue con el de antes
      const nombres = await q.evaluate(() => {
        const db = JSON.parse(localStorage.getItem('fbe-demo-v2'));
        const titulo = document.querySelector('.hero-dia h2, .hero-dia h1, .hero-dia .hero-titulo')?.textContent?.trim() || '';
        const s = db.sesiones.find((x) => x.nombre === titulo && !x.completada) || null;
        if (s) { s.nombre = `${titulo} (base)`; localStorage.setItem('fbe-demo-v2', JSON.stringify(db)); }
        localStorage.setItem('fbe-demo-retraso', '1500');
        return { titulo, hay: !!s };
      });
      await q.addInitScript(() => {
        window.__hero = null; window.__chips = null;
        const mira = () => {
          const h = document.querySelector('.hero-dia');
          if (h && window.__hero == null && h.querySelector('.btn-hero')) window.__hero = performance.now();
          if (h && window.__chips == null && /\d+\s*ejercicios/.test(h.textContent || '')) window.__chips = performance.now();
          if (window.__chips == null) requestAnimationFrame(mira);
        };
        requestAnimationFrame(mira);
      });
      await q.reload();
      await q.locator('.hero-dia .btn-hero').first().waitFor({ timeout: 20000 });
      await q.waitForFunction(() => window.__chips != null, null, { timeout: 20000 });
      const espera = await q.evaluate(() => Math.round(window.__chips - window.__hero));
      check(nombres.hay && espera < 700, `al abrir, la tarjeta de arriba dice cuántos ejercicios son sin esperar a la base (${espera} ms después de salir, con la base a 1,5 s por consulta; antes, 1200 como poco)`);
      await cerrar2();
      await q.locator('.hero-dia .btn-hero').first().click();
      await q.locator('.portada-sesion, .sesion-vista').first().waitFor({ timeout: 6000 });
      const titulo = () => q.evaluate(() => document.querySelector('.portada-sesion h1, .sesion-vista > .cabecera h1, .sesion-vista h1')?.textContent?.trim() || '');
      const deCopia = await titulo();
      const llego = await q.waitForFunction((n) => (document.querySelector('.portada-sesion h1, .sesion-vista > .cabecera h1, .sesion-vista h1')?.textContent || '').includes(n), `${nombres.titulo} (base)`, { timeout: 30000 }).then(() => true, () => false);
      check(deCopia.includes(nombres.titulo) && llego, `la sesión se abre con la copia del móvil («${deCopia}») y lo de la base se pone en su sitio al llegar, sin recargar («${await titulo()}»)`);
    } finally {
      await q.evaluate(() => localStorage.removeItem('fbe-demo-retraso')).catch(() => {});
      await ctx2.close();
    }
  }
  // 6. (2/1/2027) Las lecturas directas: en la app del iPhone, el coach las prueba y las apaga o enciende en su móvil desde
  //    Cuenta → Cómo va la app. Encendidas de entrada. (En la demo no hay base a la que pedir: la prueba dice que no ha salido)
  {
    const ctx3 = await navegador.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, locale: 'es-ES', bypassCSP: true });
    await ctx3.addInitScript(() => {
      const nada = () => Promise.resolve({}); const oir = () => Promise.resolve({ remove() {} });
      const FbeApp = new Proxy({}, { get: (_, k) => (k === 'addListener' ? oir : k === 'then' ? undefined : nada) });
      window.__nativas = 0;
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { FbeApp, App: { addListener: oir, getLaunchUrl: nada, getInfo: nada }, CapacitorHttp: { request: () => { window.__nativas++; return Promise.reject(new Error('sin red en la prueba')); } } } };
    });
    const q = await ctx3.newPage();
    q.on('pageerror', (e) => errores.push(e.message));
    try {
      const { irASeccion } = await import('./secciones.mjs');
      await q.goto(`${base}/?demo`);
      await q.getByRole('button', { name: /Pelayo/ }).first().click();
      await q.locator('nav.tabs').waitFor({ timeout: 20000 });
      await q.waitForTimeout(800);
      for (let i = 0; i < 6; i++) { const d = q.locator('[role=dialog]').last(); if (!(await d.isVisible().catch(() => false))) break; await q.keyboard.press('Escape'); await q.waitForTimeout(300); }
      await irASeccion(q, 'Cuenta');
      const seccion = q.locator('section.seccion', { has: q.getByRole('heading', { name: 'Cómo va la app' }) });
      await seccion.getByText(/Lecturas directas/).waitFor({ timeout: 10000 });
      const interruptor = seccion.locator('#red-nativa');
      // (PLAN B) PARA_TODOS: encendidas en todos (el interruptor sale puesto) o apagadas en todos (sale quitado)
      const { PARA_TODOS } = await import('../web/src/datos/red-nativa.js');
      check((await interruptor.isChecked()) === PARA_TODOS && (await q.evaluate(() => localStorage.getItem('fbe-red-nativa'))) === null,
        `en la app del iPhone, el coach tiene en Cuenta → Cómo va la app las «Lecturas directas», ${PARA_TODOS ? 'encendidas' : 'apagadas'} como en todos los iPhone`);
      await seccion.getByRole('button', { name: /Probar ahora/ }).click();
      const dicho = await seccion.locator('p[role=status]').first().textContent({ timeout: 15000 }).catch(() => '');
      check(/No ha salido por la red del iPhone \(0 directas/.test(dicho) && /Apágalo aquí/.test(dicho) && (await interruptor.isChecked()) === PARA_TODOS && (await q.evaluate(() => localStorage.getItem('fbe-red-nativa'))) === null,
        `«Probar ahora» dice si ha salido por la red del iPhone y deja el interruptor como estaba («${dicho.slice(0, 90)}»)`);
      if (PARA_TODOS) await interruptor.uncheck(); else await interruptor.check();
      const cambiada = await q.evaluate(() => localStorage.getItem('fbe-red-nativa'));
      if (PARA_TODOS) await interruptor.check(); else await interruptor.uncheck();
      check(cambiada === (PARA_TODOS ? '0' : '1') && (await q.evaluate(() => localStorage.getItem('fbe-red-nativa'))) === null, `el interruptor las ${PARA_TODOS ? 'apaga y las vuelve a encender' : 'enciende y las vuelve a apagar'} solo en este móvil`);
      const ancho = await q.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(ancho <= 0, `y nada se sale de la pantalla (${ancho})`);
    } finally { await ctx3.close(); }
  }
  check(errores.length === 0, `sin errores en la consola${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}
