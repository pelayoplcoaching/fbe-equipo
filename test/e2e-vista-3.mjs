// (v0.276) Vista (251-300), tercera vuelta, en el navegador (un móvil de 390 px): los primeros días y leer a gusto.
//   · Marina (FBE Esencial, acaba de entrar). En Progreso, la silueta de lo que vendrá: la fuerza y el tonelaje, su
//     primera semana dibujada y los marcos de sus primeros récords.
//   · Ana (FBE Equipo). En «Aprende», la guía con su barra de lectura (los minutos que quedan bajan al leer), el modo
//     lectura (letra un punto mayor e interlineado amplio) y, al acabar, «Guía leída» y la siguiente, que se abre al
//     tocarla; en la lista, la leída lleva su «Leída».
//   · Tomás (FBE Esencial). Su revisión semanal, con su barra de lectura en la hoja.
//   Sin errores, sin desbordes y con accesibilidad.
//   Suelta:  npm run build && node test/e2e-vista-3.mjs
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion, subProgreso } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');


// (belleza 306) «Leer mi revisión» abre antes la historia de tres tarjetas, si hay qué contar en ella: se pasa hasta
// «Leer entera», que abre la hoja de siempre (si no hay historia, la hoja sale directamente y esto no hace nada)
async function pasarHistoriaRevision(p) {
  const h = p.locator('.historia-rev');
  for (let k = 0; k < 20; k++) {
    if (await p.locator('[aria-modal="true"] .ayu-rev-t').count()) return;
    if (await h.count()) {
      const entera = h.getByRole('button', { name: /Leer entera/ });
      if (await entera.count()) await entera.click().catch(() => {});
      else if (await h.locator('.historia-pantalla h2').count()) await h.locator('.historia-zona.siguiente').click().catch(() => {});
    }
    await p.waitForTimeout(400);
  }
}
// «Tu semana de un vistazo» solo sale con el check-in de esa semana por enviar. El lunes, el check-in se abre en la semana que
// acaba de terminar, y en la demo ese ya está enviado: se pasa a «Esta semana»
async function vistazo(p) {
  const v = p.locator('.ck-vistazo li').first();
  if (await v.waitFor({ timeout: 5000 }).then(() => true, () => false)) return;
  await p.getByRole('button', { name: 'Esta semana', exact: true }).first().click();
  await v.waitFor();
}

export async function probarVista3({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  let p = null;
  const hasta = async (fn, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(100); } return !!(await fn().catch(() => false)); };
  async function revisar(paso) {
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    // Con las hojas aún entrando (o el velo a medias), axe mide el color a medio camino: se espera a que acaben
    await p.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 2500)),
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
      const b = p.locator('[aria-modal="true"] button:has-text("Vale"), [aria-modal="true"] button:has-text("Seguir"), [aria-modal="true"] button:has-text("Ahora no"), [aria-modal="true"] button:has-text("Entendido"), .bienvenida button:has-text("Saltar")').first();
      if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await p.waitForTimeout(350); } else break;
    }
  };
  const nuevo = async () => {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    p = await ctx.newPage();
    p.setDefaultTimeout(10000);
    p.on('pageerror', (e) => errores.push(`error de página: ${String(e.message).slice(0, 200)}`));
    await p.addInitScript(() => { try { localStorage.setItem('fbe-escena-200', '1'); localStorage.setItem('fbe-bienvenida-vista', '1'); } catch { /* */ } });
    return ctx;
  };
  const entrar = async (url, quien) => {
    await p.goto(`${base}${url}`);
    const b = p.getByRole('button', { name: quien }).first();
    if (await b.waitFor({ timeout: 6000 }).then(() => true).catch(() => false)) await b.click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.waitForTimeout(1500);
    await cerrarDialogos();
  };

  // ------------------------------------------------------------ Marina: el primer día en Progreso
  {
    const ctx = await nuevo();
    try {
      await entrar('/?demo=esencial', /Marina/);
      await irASeccion(p, 'Progreso');
      await p.waitForTimeout(1500);
      await cerrarDialogos();
      await subProgreso(p, 'resumen');
      const semanas = p.locator('.sfa-fila');
      check(await hasta(async () => (await semanas.count()) === 1, 6000) && /Cuando acabe tu primera semana/.test(await p.locator('.sfa-txt').textContent()), '(269) en «Tus semanas», su primera semana dibujada y lo que saldrá');
      await subProgreso(p, 'fuerza');
      await p.waitForTimeout(1000);
      // (orden 952 y 953) sin ninguna serie, una sola portada en Fuerza: ni el vacío de antes, ni la silueta del tonelaje, ni los marcos
      const portada = p.locator('section.seccion:has(h2:text-is("Fuerza (1RM estimado)")) .pdia');
      check(await portada.count() === 1 && await portada.locator('.pdia-silueta circle').count() === 3 && await portada.locator('.pdia-pasos li').count() === 3
        && (await portada.locator('.pdia-t').textContent()) === 'Tu progreso empieza con tu primera sesión'
        && (await portada.locator('.pdia-pasos li').allTextContents()).join('|') === '1Con tu primera sesiónTu 1RM estimado de cada ejercicio.|2A las dos semanasLa gráfica de tu fuerza y la de las toneladas que mueves.|3Con tu primer récordTu vitrina, con cada marca que superes.',
        '(orden 952) el primer día, en Fuerza, una sola portada: la silueta con sus tres momentos y qué sale en cada uno, tal cual');
      check(await p.locator('section.seccion:has(h2:text-is("Tonelaje por semana"))').count() === 0 && await p.locator('.vit-hueco').count() === 0 && await p.locator('section.seccion:has(h2:text-is("Fuerza (1RM estimado)")) .vacio').count() === 0
        && await p.getByRole('button', { name: /Ir a tu sesión de hoy/ }).count() === 1, '(orden 952) y no tres vacíos seguidos: sin la silueta del tonelaje ni los marcos de la vitrina (con el camino a su sesión)');
      await revisar('Progreso de Marina, el primer día');
      await subProgreso(p, 'logros');
      check(await hasta(async () => /sin medalla/i.test(await p.locator('main').textContent()), 5000), '(270) el álbum de medallas ya tenía sus huecos («Sin medalla», con lo que falta): ya estaba');
      // (orden 955) con «Favoritas» vacío, tres recetas del recetario para empezar
      await irASeccion(p, 'Recetas');
      await p.getByRole('button', { name: 'Favoritas', exact: true }).first().click();
      const tres = p.locator('section[aria-labelledby="cap-empezar"]');
      check(await hasta(async () => (await tres.locator('.rejilla-recetas > *').count()) === 3, 6000) && (await tres.locator('h2').textContent()) === 'Tres para empezar' && /Aún no has guardado ninguna/.test(await p.locator('.vacio').first().textContent()),
        '(orden 955) «Favoritas» vacío: debajo del aviso, «Tres para empezar» con tres recetas');
      await p.getByRole('button', { name: 'Todas', exact: true }).first().click();
      check(await hasta(async () => (await tres.count()) === 0, 4000), '(orden 955) y con la lista entera, no salen');
      // (orden 954) la semana vacía de quien va por su cuenta lleva a lo que falta (la tarjeta grande de Hoy)
      await irASeccion(p, 'Semana');
      const falta = p.getByRole('button', { name: 'Ver qué falta', exact: true });
      check(await hasta(async () => (await falta.count()) === 1, 6000) && /Aún sin semana/.test(await p.locator('.vacio').first().textContent()), '(orden 954) «Aún sin semana», con «Ver qué falta»');
      await falta.click();
      check(await hasta(async () => (await p.locator('.hero-dia').count()) === 1 && await p.locator('.hero-dia').isVisible(), 6000), '(orden 954) que lleva a Hoy, donde la tarjeta grande dice el paso pendiente');
      // (orden 951) la tarjeta grande no se puede desplazar por dentro (sus brillos de fondo sobresalen por abajo)
      const dentro = await p.evaluate(() => { const h = document.querySelector('.hero-dia'); h.scrollTop = 120; h.querySelector('button')?.scrollIntoView({ block: 'start' }); const r = { arriba: h.scrollTop, alto: h.scrollHeight - h.clientHeight }; window.scrollTo(0, 0); return r; });
      check(dentro.arriba === 0, `(orden 951) la tarjeta grande de Hoy no se desplaza por dentro (${JSON.stringify(dentro)})`);
    } finally { await ctx.close(); }
  }

  // ------------------------------------------------------------ Ana: una guía de «Aprende»
  {
    const ctx = await nuevo();
    try {
      await entrar('/?demo', /Ana/);
      await irASeccion(p, 'Aprende');
      await p.waitForTimeout(1200);
      await cerrarDialogos();
      const primera = p.locator('.estante:not([data-estante="cabeza-fbe"]) .tarjeta-guia').first(); // (3/12/2026) una guía, no una ficha de «Entrenar con cabeza»
      const titulo = (await primera.locator('strong').first().textContent()).trim();
      await primera.click();
      const barra = p.locator('.lec-barra');
      await barra.waitFor({ timeout: 10000 });
      await p.waitForTimeout(500);
      const t0 = await barra.getAttribute('aria-valuetext');
      const tam = await p.evaluate(() => { const q = document.querySelector('.lec-modo .guia-seccion > p'); if (!q) return null; const c = getComputedStyle(q); return { f: parseFloat(c.fontSize), l: parseFloat(c.lineHeight) / parseFloat(c.fontSize) }; });
      check(/^Te queda/.test(t0 || '') && (await barra.getAttribute('aria-valuenow')) === '0', `(271) la guía, con su barra de lectura arriba («${t0}»)`);
      check(!!tam && tam.f >= 16.5 && tam.l >= 1.6, `(272) en modo lectura: un punto más de letra e interlineado amplio (${tam?.f} px, ${tam?.l?.toFixed(2)})`);
      await p.evaluate(() => document.querySelector('.lec-fin').scrollIntoView({ block: 'center' }));
      const leida = p.locator('.lec-leida[data-si]');
      const alFinal = await hasta(async () => (await leida.count()) === 1 && (await barra.getAttribute('aria-valuetext')) === 'Leído', 4000);
      check(alFinal && (await barra.getAttribute('aria-valuenow')) === '100',
        `(273) al llegar al final: «Guía leída» y la barra, entera (${await leida.count()}, «${await barra.getAttribute('aria-valuetext')}», ${await barra.getAttribute('aria-valuenow')})`);
      const pegada = await p.evaluate(() => { const b = document.querySelector('.lec-barra'); const c = document.querySelector('main .cabecera'); return Math.abs(b.getBoundingClientRect().top - c.getBoundingClientRect().bottom) <= 2; });
      check(pegada, 'y la barra va pegada justo debajo de la cabecera');
      const sig = p.locator('.lec-sig .tarjeta-guia');
      const nombreSig = (await sig.locator('strong').first().textContent().catch(() => '')).trim();
      check(nombreSig.length > 2 && nombreSig !== titulo, `la siguiente guía asoma debajo («${nombreSig}»)`);
      await revisar('una guía, al final');
      await sig.click();
      check(await hasta(async () => (await p.locator('main .cabecera h1').first().textContent()).trim() === nombreSig, 4000) && (await p.evaluate(() => scrollY)) < 50, 'al tocarla se abre, desde arriba');
      await p.getByRole('button', { name: 'Todas las guías' }).click();
      const chip = p.locator('.tarjeta-guia', { hasText: titulo }).locator('.lec-chip');
      check(await hasta(async () => (await chip.count()) === 1, 4000) && JSON.parse(await p.evaluate(() => localStorage.getItem('fbe-guias-leidas'))).length >= 1, 'en la lista, la leída lleva su «Leída» (en el móvil, solo su clave)');
    } finally { await ctx.close(); }
  }

  // ------------------------------------------------------------ Ana: una sola barra abajo, y las pistas que se van solas
  // (22/12/2026, belleza 966 y 968, «la tanda de ordenar», bloque 3)
  {
    const ctx = await nuevo();
    try {
      await entrar('/?demo', /Ana/);
      // (ojo: el aro de «Tu día» lleva un círculo que también se llama «pista»; la pista de la primera vez es la nota)
      const pistaDia = p.locator('.tu-dia .pista[role="note"]');
      const txtDia = (await pistaDia.locator('p').first().textContent().catch(() => '')).trim();
      check(txtDia === 'Esta lista es lo que te toca hoy. Lo demás es detalle.', `(orden 968) la pista de «Tu día», en una línea («${txtDia}»)`);
      await p.evaluate(() => window.scrollTo(0, 900));
      await p.locator('.hoy-a-mano').waitFor({ timeout: 8000 });
      await p.waitForFunction(() => !document.querySelector('.hoy-a-mano').getAnimations().some((x) => x.playState === 'running'), null, { timeout: 4000 }).catch(() => {});
      const b = await p.evaluate(() => {
        const r = (q) => document.querySelector(q).getBoundingClientRect(), c = (q) => getComputedStyle(document.querySelector(q));
        const m = r('.hoy-a-mano'), t = r('nav.tabs');
        return { hueco: Math.round((t.top - m.bottom) * 10) / 10, dx: Math.round((Math.abs(m.left - t.left) + Math.abs(m.right - t.right)) * 10) / 10, rm: c('.hoy-a-mano').borderBottomLeftRadius, rt: c('nav.tabs').borderTopLeftRadius, rb: parseFloat(c('nav.tabs').borderBottomLeftRadius) };
      });
      check(Math.abs(b.hueco) <= 1 && b.dx <= 2 && b.rm === '0px' && b.rt === '0px' && b.rb >= 20,
        `(orden 966) al bajar por Hoy, «Tu sesión» y las pestañas son una sola pieza: sin hueco (${b.hueco} px), del mismo ancho (${b.dx}) y con las esquinas de una tarjeta (${b.rm}, ${b.rt}, ${b.rb})`);
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.locator('.hoy-a-mano').waitFor({ state: 'detached', timeout: 6000 }).catch(() => {});
      check(parseFloat(await p.evaluate(() => getComputedStyle(document.querySelector('nav.tabs')).borderTopLeftRadius)) >= 20, 'y arriba del todo, sin «Tu sesión», la barra vuelve a ser una cápsula');
      // la pista de «Tu día» queda apuntada al tocar una fila de la lista (aquí, los hábitos: no saca de Hoy), sin
      // quitarse en el momento: lo de debajo no sube bajo el dedo. Ya no sale la próxima vez (se mira más abajo)
      await p.evaluate(() => document.querySelector('.tu-dia .fila-dia[data-tipo="habitos"]').click());
      check(await hasta(() => p.evaluate(() => localStorage.getItem('fbe-pista-tu-dia') === 'true'), 3000) && await pistaDia.count() === 1, '(orden 968) al tocar algo de la lista queda apuntada, sin quitarse bajo el dedo');
      // (orden 967) Hoy, tres niveles: «El detalle de hoy» es una sola tarjeta con todo plegado, y lo demás va sin caja
      for (let y = 0; y < 4200; y += 600) { await p.evaluate((v) => window.scrollTo(0, v), y); await p.waitForTimeout(250); }
      const niveles = () => p.evaluate(() => {
        const pila = [...document.querySelectorAll('.tramo-pila')].find((x) => x.querySelector('.plegable-hoy')), c = (e) => (e ? getComputedStyle(e) : null);
        const filas = [...pila.querySelectorAll('.plegable-hoy:not([hidden]) > summary')];
        const caja = (e) => { const s = c(e); return !!s && (s.boxShadow !== 'none' || !/rgba?\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor)); };
        return { pila: caja(pila), filas: filas.length, conCaja: filas.filter(caja).length, frase: caja(document.querySelector('.a-medida-hoy')), aprende: [...document.querySelectorAll('.conceptos-semana, .nota-coach[aria-label="Nuevo en Aprende"]')].filter((e) => !e.hasAttribute('data-cima') && e.getClientRects().length).map(caja) };
      });
      // (la fila de hábitos de «Tu día», tocada arriba, dejó abierto su plegable: se pliega todo antes de mirar)
      await p.evaluate(() => document.querySelectorAll('details.plegable-hoy[open] > summary').forEach((x) => x.click()));
      await p.waitForTimeout(600);
      const n0 = await niveles();
      check(n0.pila && n0.filas >= 3 && n0.conCaja === 0, `(orden 967) «El detalle de hoy», plegado: una sola tarjeta para sus ${n0.filas} filas (con caja propia: ${n0.conCaja})`);
      check(n0.frase === false && n0.aprende.every((x) => x === false), `(orden 967) la frase del día de tu coach y los avisos de Aprende (${n0.aprende.length}), sin caja propia`);
      await p.evaluate(() => document.querySelector('details.plegable-hoy:not([hidden]) > summary').click());
      await p.waitForTimeout(600);
      const n1 = await niveles();
      check(!n1.pila && n1.conCaja === n1.filas - 1, `(orden 967) con una fila abierta, cada una de las demás con su caja, como antes (${n1.conCaja} de ${n1.filas})`);
      await p.evaluate(() => { document.querySelector('details.plegable-hoy[open] > summary').click(); window.scrollTo(0, 0); });
      await p.waitForTimeout(400);
      await irASeccion(p, 'Semana');
      await p.waitForTimeout(900);
      const pistaSem = p.locator('.pista[role="note"]');
      const txtSem = (await pistaSem.locator('p').first().textContent().catch(() => '')).trim();
      const tiraY = () => p.evaluate(() => Math.round(document.querySelector('.semanas-tabs').getBoundingClientRect().top + scrollY));
      const tira0 = await tiraY();
      await p.evaluate(() => { const x = [...document.querySelectorAll('.semanas-tabs button')]; (x.find((e) => e.getAttribute('aria-pressed') !== 'true') || x[0])?.click(); });
      const apuntada = await hasta(() => p.evaluate(() => localStorage.getItem('fbe-pista-semana') === 'true'), 3000);
      await p.waitForTimeout(400);
      const tira1 = await tiraY();
      check(txtSem === 'Tu bloque entero. Para entrenar, vuelve a Hoy y toca «Empezar».' && apuntada && await pistaSem.count() === 1 && Math.abs(tira1 - tira0) <= 1,
        `(orden 968) la de Semana, corta («${txtSem}»): al cambiar de semana queda apuntada y la tira de semanas no se mueve (${tira0} → ${tira1} px)`);
      // (orden 974) cada sesión de la semana: los aparatos y una línea de texto (sin fichas con borde)
      const ses = await p.evaluate(() => { const d = document.querySelector('.semana-dias .dia.con-resumen, .dia.con-resumen'); if (!d) return null; const ch = d.querySelector('.dia-chips'); const c = (e) => getComputedStyle(e);
        return { txt: ch.textContent.trim(), cajas: [...ch.children].filter((x) => c(x).borderTopWidth !== '0px' || !/rgba?\(0, 0, 0, 0\)|transparent/.test(c(x).backgroundColor)).length, pictos: d.querySelectorAll('.dia-pictos .picto').length, alto: Math.round(ch.getBoundingClientRect().height) }; });
      check(!!ses && ses.cajas === 0 && ses.pictos >= 1 && /unos \d+ min$/.test(ses.txt) && ses.alto <= 40, `(orden 974) en Semana, cada sesión con sus aparatos y una línea de texto («${ses?.txt}»: ${ses?.cajas} fichas con caja, ${ses?.alto} px)`);
      // y a la vuelta ya no están: ni la de «Tu día» ni la de Semana
      await irASeccion(p, 'Hoy');
      await p.locator('.tu-dia').first().waitFor();
      await p.waitForTimeout(500);
      const sinDia = await pistaDia.count() === 0;
      await irASeccion(p, 'Semana');
      await p.locator('.semanas-tabs').waitFor();
      await p.waitForTimeout(500);
      check(sinDia && await pistaSem.count() === 0, '(orden 968) y la próxima vez que abres la pantalla ya no salen (ni la de «Tu día» ni la de Semana)');
      await revisar('una sola barra y pistas que se van solas');
      // ---- bloque 4 (orden 975 y 978): la misma letra para las cifras grandes, y el vistazo del check-in en una fila de cifras
      await irASeccion(p, 'Progreso');
      await subProgreso(p, 'resumen');
      await p.locator('.cifra-objetivo-v > .num').first().waitFor();
      const letraDe = (q) => p.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length); if (!e) return ''; const c = getComputedStyle(e); return `${c.fontStretch} ${c.fontWeight} ${c.fontSize}`; }, q);
      const letraObjetivo = await letraDe('.cifra-objetivo-v > .num');
      await subProgreso(p, 'cuerpo');
      await p.locator('.seccion-peso .cifra .v').first().waitFor();
      const letraCuerpo = await letraDe('.seccion-peso .cifra .v');
      check(!!letraObjetivo && letraObjetivo === letraCuerpo, `(orden 975) la cifra de tu objetivo (Resumen) y la del peso (Cuerpo), con la misma letra (${letraObjetivo} y ${letraCuerpo})`);
      await irASeccion(p, 'Check-in');
      await vistazo(p);
      await p.waitForTimeout(400);
      const vz = await p.evaluate(() => { const lis = [...document.querySelectorAll('.ck-vistazo li.ck-vc')]; const c = (x) => getComputedStyle(x);
        return { n: lis.length, filas: new Set(lis.map((li) => Math.round(li.getBoundingClientRect().top))).size, cajas: lis.filter((li) => c(li).borderTopWidth !== '0px' || !/rgba?\(0, 0, 0, 0\)|transparent/.test(c(li).backgroundColor)).length,
          letra: lis[0] ? `${c(lis[0].querySelector('.ck-vc-n')).fontStretch} ${c(lis[0].querySelector('.ck-vc-n')).fontWeight}` : '', cifras: lis.map((li) => li.querySelector('.ck-vc-n').textContent + (li.querySelector('.ck-vc-u') ? ' ' + li.querySelector('.ck-vc-u').textContent : '') + ' · ' + li.querySelector('.ck-vc-pie').textContent).join(' | '),
          leido: lis.map((li) => li.querySelector('.sr')?.textContent || '').join(' | '), ancho: document.documentElement.scrollWidth, alto: Math.round(document.querySelector('.ck-vistazo').getBoundingClientRect().height) }; });
      check(vz.n >= 2 && vz.filas === 1 && vz.cajas === 0 && vz.letra === letraCuerpo.split(' ').slice(0, 2).join(' ') && vz.ancho <= 390 && /^\d+ de \d+ sesiones hechas \| /.test(vz.leido),
        `(orden 978) el vistazo del check-in, una fila de cifras sin caja (${vz.n} en ${vz.filas} fila, ${vz.cajas} con caja, ${vz.alto} px): «${vz.cifras}»; el lector de pantalla oye «${vz.leido.slice(0, 60)}…»`);
      await revisar('el vistazo del check-in en cifras');
    } finally { await ctx.close(); }
  }

  // ------------------------------------------------------------ Tomás: su revisión semanal
  {
    const ctx = await nuevo();
    try {
      await p.addInitScript(() => { try { localStorage.setItem('fbe-avisos-apilados', '0'); } catch { /* */ } });
      await entrar('/?demo=esencial', /Tomás/);
      const leer = p.getByRole('button', { name: 'Leer mi revisión' });
      if (await leer.waitFor({ timeout: 15000 }).then(() => true).catch(() => false)) {
        await leer.click();
        await pasarHistoriaRevision(p);
        const hoja = p.locator('[aria-modal="true"]').last();
        await hoja.locator('.ayu-rev-t').waitFor({ timeout: 15000 });
        const barra = hoja.locator('.lec-barra');
        check(await barra.count() === 1 && (await barra.getAttribute('data-en')) === 'hoja' && /^Te queda|^Leído/.test(await barra.getAttribute('aria-valuetext')), `(271) su revisión semanal, con su barra de lectura en la hoja («${await barra.getAttribute('aria-valuetext')}»)`);
        await revisar('la revisión, con su barra');
      } else check(false, 'la revisión de Tomás en Hoy');
    } finally { await ctx.close(); }
  }
  // ------------------------------------------------------------ Los dos vigilantes (orden 984): una pista por pantalla y lo tuyo, arriba
  {
    const ctx = await nuevo();
    try {
      await entrar('/?demo', /Ana/);
      // (una cuenta que lo ve todo por primera vez: en cada pantalla, una pista de caja como mucho)
      const pistas = () => p.evaluate(() => [...document.querySelectorAll('.pista[role="note"]')].filter((x) => x.getClientRects().length).map((x) => x.querySelector('p')?.textContent.trim().slice(0, 22) || '?'));
      const arriba = (q) => p.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : -1; }, q);
      const vistas = [];
      const mirar = async (nombre) => { await p.waitForTimeout(700); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(250); vistas.push([nombre, await pistas()]); };
      await mirar('Hoy');
      await irASeccion(p, 'Semana');
      await p.locator('.semana-vista').waitFor();
      await mirar('Semana');
      const ySemana = await arriba('.semana-vista');
      await irASeccion(p, 'Progreso');
      await subProgreso(p, 'resumen');
      await mirar('Progreso');
      await subProgreso(p, 'fuerza');
      await p.locator('.grafica-tactil:visible').first().waitFor();
      await mirar('Fuerza');
      const yFuerza = { cifra: await arriba('.amb-cab-prog-v'), grafica: await arriba('.grafica-tactil') };
      await subProgreso(p, 'cuerpo');
      await p.locator('.seccion-peso:visible').first().waitFor();
      await mirar('Cuerpo');
      const yCuerpo = await arriba('.amb-cab-prog-v');
      await irASeccion(p, 'Comidas');
      await p.locator('.contenido .pestanas').first().waitFor();
      await mirar('Comidas');
      await irASeccion(p, 'Check-in');
      await vistazo(p);
      await mirar('Check-in');
      const yCheckin = { vistazo: await arriba('.ck-vistazo'), pregunta: await arriba('.ck-paso') };
      await irASeccion(p, 'Hoy');
      await p.locator('.hero-dia').getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).click();
      await p.locator('.portada-sesion, .ejercicio').first().waitFor();
      if (await p.locator('.portada-sesion').count()) await p.locator('.portada-empezar').getByRole('button', { name: 'Empezar', exact: true }).click();
      await p.locator('.ejercicio').first().waitFor();
      if (await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).count()) await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).click();
      await mirar('Sesión');
      // (orden 969) «¿Dónde entrenas hoy?», en el gimnasio, en una fila: el dibujo y las tres opciones; en casa, la tarjeta entera
      const donde = () => p.evaluate(() => { const d = document.querySelector('.donde-entrenas'); if (!d) return null; const r = (e) => e.getBoundingClientRect(); const img = d.querySelector('.franja-pegada'), seg = d.querySelector('.segmentos'), tit = d.querySelector('#donde-entrenas');
        return { alto: Math.round(r(d).height), fila: !!img && Math.abs((r(img).top + r(img).height / 2) - (r(seg).top + r(seg).height / 2)) <= 2 && r(seg).left > r(img).right, titulo: Math.round(r(tit).width), nombre: d.getAttribute('aria-labelledby') === 'donde-entrenas' && tit.textContent.trim(),
          cortados: [...seg.querySelectorAll('button')].filter((b) => b.scrollWidth > b.clientWidth + 1).length, imagenes: d.querySelectorAll('.franja-cruce img').length, ancho: document.documentElement.scrollWidth }; });
      const dGim = await donde();
      check(!!dGim && dGim.fila && dGim.alto <= 84 && dGim.titulo <= 2 && dGim.nombre === '¿Dónde entrenas hoy?' && dGim.cortados === 0 && dGim.imagenes >= 1 && dGim.ancho <= 390,
        `(orden 969) en la sesión, «¿Dónde entrenas hoy?» va en una fila en el gimnasio: el dibujo y las tres opciones, sin cortar ninguna (${dGim?.alto} px de alto; la pregunta sigue nombrando la tarjeta)`);
      await p.evaluate(() => [...document.querySelectorAll('.donde-entrenas .segmentos button')].find((b) => /Casa/.test(b.textContent)).click());
      await p.waitForFunction(() => !document.querySelector('.donde-entrenas').classList.contains('donde-fila'), null, { timeout: 5000 }).catch(() => {});
      await p.waitForTimeout(700);
      const dCasa = await donde();
      check(!!dCasa && !dCasa.fila && dCasa.titulo > 60 && dCasa.alto > dGim.alto + 40 && await p.locator('.donde-entrenas').getByRole('button', { name: /Tu material/ }).count() === 1,
        `y en casa, la tarjeta entera, con su pregunta, «Tu material» y lo que cambia (${dCasa?.alto} px)`);
      await p.evaluate(() => [...document.querySelectorAll('.donde-entrenas .segmentos button')].find((b) => /Gimnasio/.test(b.textContent)).click());
      await p.waitForFunction(() => document.querySelector('.donde-entrenas').classList.contains('donde-fila'), null, { timeout: 5000 }).catch(() => {});
      await p.waitForTimeout(500);
      await cerrarDialogos();
      await revisar('la sesión, con «¿Dónde entrenas hoy?» en una fila');
      const deMas = vistas.filter(([, ps]) => ps.length > 1);
      check(vistas.length === 8 && deMas.length === 0 && vistas.filter(([, ps]) => ps.length === 1).length >= 6,
        `(orden 984) la primera vez, una pista por pantalla como mucho (${vistas.map(([n, ps]) => `${n}: ${ps.length}`).join(', ')})${deMas.length ? ` · de más: ${JSON.stringify(deMas)}` : ''}`);
      check((vistas.find(([n]) => n === 'Sesión') || [0, []])[1].join().startsWith('Apunta los kilos'), '(orden 984) en la sesión, la primera vez, la de la sesión (la de deslizar espera a la siguiente)');
      // Lo tuyo empieza arriba: en un móvil de 844 px de alto, sin tener que bajar (y con la pista de la primera vez puesta)
      check(ySemana > 0 && ySemana <= 420 && yFuerza.cifra > 0 && yFuerza.cifra <= 360 && yFuerza.grafica > 0 && yFuerza.grafica <= 640 && yCuerpo > 0 && yCuerpo <= 360 && yCheckin.vistazo > 0 && yCheckin.vistazo <= 300 && yCheckin.pregunta > 0 && yCheckin.pregunta <= 640,
        `(orden 984) lo tuyo empieza arriba: tu semana a ${ySemana} px; la cifra de Fuerza a ${yFuerza.cifra} y su gráfica a ${yFuerza.grafica}; la del peso a ${yCuerpo}; en el check-in, tu semana a ${yCheckin.vistazo} y la primera pregunta a ${yCheckin.pregunta}`);
    } finally { await ctx.close(); }
  }
  // ------------------------------------------------------------ Pelayo (coach): su barra, flotante como la del atleta (orden 981)
  {
    const ctx = await nuevo();
    try {
      await entrar('/?demo', /Pelayo/);
      const barraCoach = () => p.evaluate(() => { const n = document.querySelector('.app.coach nav.tabs'); if (!n) return null; const r = n.getBoundingClientRect(), c = getComputedStyle(n);
        return { flota: n.classList.contains('tabs-flota'), marca: document.documentElement.classList.contains('barra-flota'), izq: Math.round(r.left), der: Math.round(innerWidth - r.right), abajo: Math.round(innerHeight - r.bottom), alto: Math.round(r.height), radio: parseFloat(c.borderTopLeftRadius), filtro: c.backdropFilter || c.webkitBackdropFilter || '', pestanas: n.querySelectorAll('.tab').length, visibles: [...n.querySelectorAll('.tab')].filter((b) => b.getClientRects().length).length }; });
      const bc = await barraCoach();
      check(!!bc && bc.flota && bc.marca && bc.izq >= 8 && bc.der >= 8 && bc.abajo >= 8 && bc.radio >= 20 && /blur/.test(bc.filtro) && bc.visibles >= 2 && bc.visibles <= 5,
        `(orden 981) en el móvil, la barra del coach flota: una cápsula de cristal separada de los bordes (${bc?.izq}, ${bc?.der} y ${bc?.abajo} px), con ${bc?.visibles} pestañas`);
      // al final de la lista, lo último queda por encima de la barra (no debajo)
      const finLista = await p.evaluate(async () => { for (let k = 0; k < 6; k++) { window.scrollTo(0, document.documentElement.scrollHeight); await new Promise((r) => setTimeout(r, 350)); }
        const nav = document.querySelector('nav.tabs').getBoundingClientRect(); let b = 0; for (const e of document.querySelectorAll('.contenido *')) { if (!e.getClientRects().length) continue; if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue; b = Math.max(b, e.getBoundingClientRect().bottom); }
        return { ultimo: Math.round(b), barra: Math.round(nav.top) }; });
      check(finLista.ultimo > 0 && finLista.ultimo <= finLista.barra, `al final de Atletas, lo último queda por encima de la barra (${finLista.ultimo} ≤ ${finLista.barra} px)`);
      // en un chat, la caja de escribir va por encima de la barra, sin pisarse
      await p.evaluate(() => [...document.querySelectorAll('nav.tabs .tab')].find((b) => /Mensajes/.test(b.textContent))?.click());
      await p.locator('.conversacion').first().waitFor();
      await p.evaluate(() => document.querySelector('.conversacion').click());
      await p.locator('form.chat-barra').waitFor();
      await p.waitForTimeout(700);
      // (lo que se mira es el campo y sus botones: el margen de abajo de la caja sí puede rozar la cápsula, como en el atleta)
      const chat = await p.evaluate(() => { const f = document.querySelector('form.chat-barra'), n = document.querySelector('nav.tabs').getBoundingClientRect(); const piezas = [...f.querySelectorAll('textarea, input, [contenteditable="true"], button')].filter((x) => x.getClientRects().length);
        return { campo: Math.round(Math.max(...piezas.map((x) => x.getBoundingClientRect().bottom))), barra: Math.round(n.top), piezas: piezas.length }; });
      check(chat.piezas >= 2 && chat.campo <= chat.barra, `en un chat, el campo de escribir y sus botones quedan por encima de la barra (${chat.campo} ≤ ${chat.barra} px)`);
      await revisar('la barra del coach, flotante');
      // en el ordenador no cambia: el menú de la izquierda, sin cápsula
      await p.setViewportSize({ width: 1280, height: 800 });
      await p.waitForTimeout(700);
      const bo = await barraCoach();
      check(!!bo && !bo.flota && !bo.marca && bo.izq === 0 && bo.alto >= 700, `y en el ordenador sigue siendo el menú de la izquierda (sin cápsula; ${bo?.alto} px de alto)`);
    } finally { await ctx.close(); }
  }
  check(errores.length === 0, `los primeros días y leer a gusto, sin errores${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4197);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
  console.log('Vista, tercera vuelta: los primeros días y leer a gusto (v0.276)');
  try { await probarVista3({ navegador, check, base: 'http://localhost:4197' }); } catch (e) { fallos++; console.log('  ✗ se ha cortado:', String(e?.message || e).split('\n').slice(0, 5).join(' / ')); }
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
