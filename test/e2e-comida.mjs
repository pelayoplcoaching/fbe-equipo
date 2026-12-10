// (belleza 501-650, v0.303) La comida, la semana y el perfil, de punta a punta, en un móvil de 390 px (demo de FBE Equipo):
//   · (577) la barra de kcal del menú se abre por comidas y se recoge; (585) el plato vacío; (584) al «Rellenar la
//     semana», el punto de cada día cae en su sitio;
//   · (754) el vacío de una búsqueda del recetario ofrece quitarla;
//   · (534) mantener pulsado «RIR 2» o «RPE 8» lo explica; (638) las tres cifras del perfil suben; (618) la sesión hecha hoy recibe su sello en Semana, una vez.
//   Suelta:  npm run build && FBE_PARTES=138 node test/e2e.test.mjs
import { irASeccion } from './secciones.mjs';

export async function probarComida({ navegador, check, base = 'http://localhost:4174' }) {
  const abrir = async (antes = null) => {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    if (antes) await ctx.addInitScript(antes);
    const p = await ctx.newPage();
    const errores = [];
    p.on('pageerror', (e) => errores.push(String(e).slice(0, 200)));
    const cerrar = async () => { for (let i = 0; i < 5; i++) { const dlg = p.locator('[role=dialog]').last(); if (!(await dlg.isVisible().catch(() => false))) break; const b = dlg.getByRole('button', { name: /^(Entendido|Cerrar|Ahora no)$/ }).first(); if (await b.isVisible().catch(() => false)) await b.click(); else await p.keyboard.press('Escape'); await p.waitForTimeout(250); } };
    const entrar = async () => {
      await p.goto(`${base}/?demo`);
      const quien = p.getByRole('button', { name: /Ana López/ }).first();
      await Promise.race([quien.waitFor({ timeout: 30000 }), p.locator('nav.tabs').waitFor({ timeout: 30000 })]).catch(() => {});
      if (await quien.isVisible().catch(() => false)) await quien.click();
      await p.locator('nav.tabs').waitFor({ timeout: 30000 });
      await p.waitForTimeout(900);
      await cerrar();
    };
    await entrar();
    return { ctx, p, errores, entrar, cerrar };
  };
  const hasta = async (p, fn, ms = 8000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(100); } return !!(await fn().catch(() => false)); };

  console.log('  La comida');
  {
    const { ctx, p, errores } = await abrir();
    await irASeccion(p, 'Comidas');
    // (10/12/2026, belleza) los totales del día llegan plegados en una línea; al tocarla, la barra y los medidores
    const linea = p.locator('.menu-semana [data-totales-ver]');
    await linea.waitFor({ timeout: 20000 });
    const plegada = await linea.evaluate((b) => { const r = b.getBoundingClientRect(), w = document.documentElement.clientWidth; return { exp: b.getAttribute('aria-expanded'), texto: b.textContent.replace(/\s+/g, ' ').trim(), alto: Math.round(r.height), cabe: r.left >= 0 && r.right <= w, barras: document.querySelectorAll('.menu-semana .kcal-barra').length }; });
    check(plegada.exp === 'false' && /^[\d.]+ de [\d.]+ kcal ?P \d+/.test(plegada.texto) && plegada.alto >= 44 && plegada.alto <= 60 && plegada.cabe && plegada.barras === 0,
      `los totales del día, plegados en una línea que se toca: las kcal frente al plan y los macros («${plegada.texto}», ${plegada.alto} px)`);
    await linea.click();
    await p.locator('.menu-semana .kcal-barra').waitFor({ timeout: 20000 });
    check(await linea.getAttribute('aria-expanded') === 'true' && await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('fbe-menu-totales')) === 1; } catch { return false; } }), 'al tocarla salen la barra y los medidores, y se recuerda abierta');
    const barra = p.locator('.menu-semana .kd-barra');
    const antes = await p.evaluate(() => { const b = document.querySelector('.menu-semana .kd-barra'), k = document.querySelector('.menu-semana .kcal-barra'), o = document.querySelector('.menu-semana .kcal-dia-obj'); const r = b?.getBoundingClientRect(), rk = k?.getBoundingClientRect(), ro = o?.getBoundingClientRect(); return { n: document.querySelectorAll('.menu-semana .kd-barra').length, exp: b?.getAttribute('aria-expanded'), nombre: b?.getAttribute('aria-label') || '', alto: r ? Math.round(r.height) : 0, barra: rk ? Math.round(rk.height) : 0, hueco: rk && ro ? Math.round(ro.top - rk.bottom) : null, cortes: document.querySelectorAll('.kd-corte').length, lista: document.querySelectorAll('.kd-tomas').length }; });
    check(antes.n === 1 && antes.exp === 'false' && /^Kcal: .+\. Ver por comidas$/.test(antes.nombre) && antes.alto >= 44 && antes.barra === 12 && antes.cortes === 0 && antes.lista === 0 && antes.hueco != null && antes.hueco >= 0 && antes.hueco <= 12,
      `(577) la barra de kcal del menú es un botón de 44 px que no mueve nada de su sitio (la barra sigue en 12 px) ${JSON.stringify(antes)}`);
    await barra.click();
    const tomasMenu = await p.evaluate(() => [...document.querySelectorAll('.menu-semana .tomas-dia .toma-dia')].map((li) => ({ t: li.querySelector('.etq')?.textContent.trim(), kcal: [...li.querySelectorAll('.entrada-menu .mini')].reduce((n, x) => n + (Number((x.textContent.match(/([\d.]+)\s*kcal/) || [])[1]?.replace('.', '')) || 0), 0) })).filter((x) => x.kcal > 0));
    const abierta = await p.evaluate(() => { const b = document.querySelector('.menu-semana .kd-barra'), rb = b.querySelector('.kcal-barra').getBoundingClientRect(); return { exp: b.getAttribute('aria-expanded'), cortes: [...b.querySelectorAll('.kd-corte')].map((c) => { const r = c.getBoundingClientRect(); return Math.round(((r.left + r.width / 2 - rb.left) / rb.width) * 100); }), tomas: [...document.querySelectorAll('.kd-tomas li')].map((li) => [li.querySelector('span').textContent, Number(li.querySelector('b').textContent.replace(/\D/g, ''))]), total: Number((document.querySelector('.menu-semana .kcal-dia-cifras b')?.textContent || '').replace(/\D/g, '')), ancho: document.documentElement.scrollWidth, cabe: [...document.querySelectorAll('.kd-tomas li')].every((li) => li.getBoundingClientRect().right <= 390) }; });
    const suma = abierta.tomas.reduce((n, x) => n + x[1], 0);
    check(abierta.exp === 'true' && abierta.tomas.length >= 2 && abierta.cortes.length === abierta.tomas.length - 1 && abierta.cortes.every((c, i) => c > 0 && c < 100 && (i === 0 || c > abierta.cortes[i - 1])) && Math.abs(suma - abierta.total) <= abierta.tomas.length
      && abierta.tomas.map((x) => x[0]).join() === tomasMenu.map((x) => x.t).join() && abierta.ancho <= 390 && abierta.cabe,
      `(577) al tocarla se parte en sus comidas, en su orden, y debajo sale cada una con sus kcal, que suman las del día (${abierta.tomas.map((x) => x.join(' ')).join(' · ')}; cortes en ${abierta.cortes.join(', ')} %)`);
    await barra.click();
    check(await barra.getAttribute('aria-expanded') === 'false' && await p.locator('.kd-corte, .kd-tomas').count() === 0, '(577) otro toque la recoge');
    // la semana que viene, vacía: el plato y «Rellenar la semana»
    await p.getByRole('button', { name: 'Semana siguiente' }).click();
    await p.locator('.nav-semana', { hasText: 'La semana que viene' }).waitFor();
    const platos = await hasta(p, async () => (await p.locator('.menu-semana .toma-dia .kd-plato svg').count()) >= 3);
    const plato = await p.evaluate(() => { const x = document.querySelector('.menu-semana .kd-plato'); const s = x?.querySelector('svg')?.getBoundingClientRect(); return { texto: x?.textContent.trim(), w: s ? Math.round(s.width) : 0, oculto: x?.querySelector('svg')?.getAttribute('aria-hidden') }; });
    check(platos && plato.texto === 'Nada todavía' && plato.w === 22 && plato.oculto === 'true', `(585) la comida sin nada lleva su plato vacío dibujado junto a «Nada todavía» ${JSON.stringify(plato)}`);
    check(await p.locator('.menu-semana .kd-barra').count() === 0, '(577) sin comidas con kcal, la barra no se abre (ni sale)');
    await p.getByRole('button', { name: 'Rellenar la semana' }).click();
    const hoja = p.getByRole('dialog', { name: 'Rellenar la semana' });
    await hoja.locator('.toma-dia').first().waitFor({ timeout: 20000 });
    await hoja.getByRole('button', { name: /^Apuntar \d+ comidas/ }).click();
    const cae = await hasta(p, async () => p.evaluate(() => { const d = document.querySelector('.menu-semana .dias-menu.kd-rellena'); if (!d) return false; const ps = [...d.querySelectorAll('.cumple .punto-dia')]; if (ps.length < 5) return false; const a = ps.map((x) => getComputedStyle(x)); window.__cae = { n: ps.length, anim: a.every((c) => c.animationName === 'kd-cae'), esperas: a.map((c) => Math.round(parseFloat(c.animationDelay) * 1000)) }; return true; }), 12000);
    const datosCae = await p.evaluate(() => window.__cae || null);
    check(cae && datosCae?.anim && datosCae.esperas.every((e, i) => i === 0 || e > datosCae.esperas[i - 1]), `(584) al apuntar lo rellenado, el punto de cada día cae en su sitio, uno detrás de otro ${JSON.stringify(datosCae)}`);
    check(await hasta(p, async () => (await p.locator('.menu-semana .dias-menu.kd-rellena').count()) === 0, 5000) && await p.locator('.menu-semana .dias-menu .cumple').count() >= 5, '(584) y es una vez: la tira se queda como siempre, con sus días ya con comidas');
    check(errores.length === 0, `(577, 584 y 585) sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    await ctx.close();
  }

  console.log('  El vacío de una búsqueda');
  {
    const { ctx, p, errores } = await abrir();
    await irASeccion(p, 'Comidas');
    await p.getByRole('tab', { name: 'Recetario' }).click();
    const tarjetas = p.locator('.recetario-equipo .tarjeta-eq, .recetario-equipo .receta-eq, .recetario-equipo article');
    await p.getByRole('searchbox', { name: 'Buscar en el recetario' }).waitFor({ timeout: 20000 });
    await p.waitForTimeout(600);
    const antes = await p.locator('.recetario-equipo [role="status"]').first().textContent();
    await p.getByRole('searchbox', { name: 'Buscar en el recetario' }).fill('zzzqqq');
    const vacio = p.locator('.recetario-equipo .vacio');
    await vacio.waitFor();
    const quitar = vacio.getByRole('button', { name: 'Quitar la búsqueda' });
    const alto = await quitar.evaluate((b) => Math.round(b.getBoundingClientRect().height)).catch(() => 0);
    check(/Nada con eso/.test(await vacio.textContent()) && await quitar.count() === 1 && alto >= 44, `(754) el vacío de una búsqueda en el recetario ofrece «Quitar la búsqueda» allí mismo (${alto} px de alto)`);
    await quitar.click();
    check(await hasta(p, async () => (await vacio.count()) === 0 && (await p.getByRole('searchbox', { name: 'Buscar en el recetario' }).inputValue()) === '' && (await p.locator('.recetario-equipo [role="status"]').first().textContent()) === antes), `(754) y al tocarlo vuelve el recetario entero («${(antes || '').trim()}»)`);
    await p.locator('.recetario-equipo .selector-chips').first().getByRole('button', { name: /^Favoritas/ }).click();
    await p.getByRole('searchbox', { name: 'Buscar en el recetario' }).fill('zzzqqq');
    await vacio.waitFor();
    check(await vacio.getByRole('button', { name: 'Quitar los filtros' }).count() === 1, '(754) con un filtro puesto, «Quitar los filtros»');
    await vacio.getByRole('button', { name: 'Quitar los filtros' }).click();
    check(await hasta(p, async () => (await vacio.count()) === 0 && (await p.locator('.recetario-equipo .selector-chips').first().getByRole('button', { name: 'Todas' }).getAttribute('aria-pressed')) === 'true'), '(754) que deja el recetario en «Todas» y sin búsqueda');
    void tarjetas;
    check(errores.length === 0, `(754) sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    await ctx.close();
  }

  console.log('  La pauta se explica');
  {
    const { ctx, p, errores, cerrar } = await abrir();
    await irASeccion(p, 'Hoy');
    await p.locator('.hero-dia').getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).click();
    await p.locator('.portada-sesion, .ejercicio').first().waitFor({ timeout: 20000 });
    if (await p.locator('.portada-sesion').count()) await p.locator('.portada-empezar').getByRole('button', { name: 'Empezar', exact: true }).click();
    await p.locator('.ejercicio').first().waitFor();
    await p.waitForTimeout(900);
    await cerrar();
    const ejer = p.locator('.ejercicio', { has: p.locator('.pauta [data-sj-explica]') }).first();
    const esf = ejer.locator('.pauta [data-sj-explica]');
    const hay = await esf.count();
    const texto = hay ? (await esf.textContent()).trim() : '';
    const tarjeta = ejer.locator('.ejercicio-cab');
    await esf.scrollIntoViewIfNeeded();
    const antes = await tarjeta.getAttribute('aria-expanded');
    const c = await esf.boundingBox();
    await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
    await p.mouse.down();
    const frase = /^RIR/.test(texto) ? 'El RIR son las repeticiones que te quedaban en recámara al terminar.' : 'El RPE va del 1 al 10, y 10 es no poder hacer ni una más.';
    const sale = await hasta(p, async () => (await p.locator('.toast', { hasText: frase }).count()) === 1, 6000);
    await p.mouse.up();
    await p.waitForTimeout(400);
    check(hay > 0 && /^(RIR|RPE) /.test(texto) && sale && await tarjeta.getAttribute('aria-expanded') === antes, `(534) mantener pulsado «${texto}» lo explica con la frase de «Preguntas frecuentes», y al soltar el ejercicio se queda como estaba`);
    await esf.click();
    check(await hasta(p, async () => (await tarjeta.getAttribute('aria-expanded')) !== antes, 4000), '(534) el toque corto sigue siendo del ejercicio: lo abre o lo pliega');
    check(errores.length === 0, `(534) sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    await ctx.close();
  }

  console.log('  El perfil y la semana');
  {
    const { ctx, p, errores, entrar } = await abrir(() => { try { localStorage.setItem('fbe-probar-sello', '1'); } catch { /* */ } });
    await irASeccion(p, 'Perfil');
    await p.locator('.perfil-cifras dd.num:not(:has(.sil))').nth(2).waitFor({ timeout: 20000 });
    const cifras = await p.evaluate(() => [...document.querySelectorAll('.perfil-cifras > div')].map((x) => ({ k: x.dataset.k, odo: x.querySelectorAll('dd .odometro').length, texto: x.querySelector('dd .sr')?.textContent || '' })));
    check(cifras.length === 3 && cifras.every((c) => c.odo === 1 && /^\d+$/.test(c.texto)), `(638) las tres cifras del perfil suben hasta su valor (su texto de verdad, desde el principio) ${JSON.stringify(cifras)}`);
    // (618) una sesión pasa a estar hecha hoy; al volver a abrir la app, Semana le pone su sello (una vez)
    await irASeccion(p, 'Semana');
    await p.locator('.tira-semana .tira-chip.hecha').first().waitFor({ timeout: 20000 });
    await p.waitForTimeout(300);
    // (las de hoy o ayer sí lo llevan: según el día de la semana, la demo tiene alguna hecha hoy o ayer. Antes se contaba
    // cualquier sello y la prueba solo pasaba de viernes a domingo: falló el lunes 30/11/2026)
    const viejos = await p.evaluate(() => {
      const h = document.querySelector('.tira-semana .tira-dia.hoy')?.dataset.d;
      if (!h) return null;
      const d = new Date(`${h}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1);
      const ayer = d.toISOString().slice(0, 10);
      return [...document.querySelectorAll('.tira-chip.tl-sello')].filter((c) => !(String(c.closest('.tira-dia')?.dataset.d || '') >= ayer)).length;
    });
    check(viejos === 0, `(618) las sesiones de hace días no llevan golpe (ya estaban hechas) ${viejos}`);
    // (la que queda pendiente esta semana pasa a estar hecha hoy. Antes se movía a hoy una ya hecha, y un martes, si lo
    // primero que se veía era la copia del móvil, la de ayer recibía el sello en su día, antes de llegar lo de la base)
    const movida = await p.evaluate(async () => {
      const b = globalThis.__fbeDemo; if (!b) return null;
      const hecha = document.querySelector('.tira-semana .tira-chip.hecha[data-ses]')?.dataset.ses;
      const hoy = document.querySelector('.tira-semana .tira-dia.hoy')?.dataset.d;
      if (!hecha || !hoy) return null;
      const [s] = await b.select('sesiones', { eq: { id: hecha } });
      const pendiente = (await b.select('sesiones', { eq: { semana_id: s?.semana_id } })).filter((x) => !x.completada && x.tipo !== 'cardio').sort((x, y) => x.orden - y.orden)[0];
      if (!pendiente) return null;
      await b.update('sesiones', { completada: true, fecha_realizada: hoy }, { eq: { id: pendiente.id } });
      return { id: pendiente.id, hoy };
    });
    await p.waitForTimeout(400);
    await entrar();
    // (lo apuntado se quita ya en la app recién abierta, antes de volver a Semana. En la anterior, Semana podía seguir
    // mirando -un lunes, la sesión de ayer cae fuera de la tira y lo reintenta unos segundos- y volver a apuntarla, y
    // entonces no había sello: falló así el lunes 30/11/2026)
    await p.evaluate((id) => { localStorage.setItem('fbe-sellos', JSON.stringify(JSON.parse(localStorage.getItem('fbe-sellos') || '[]').filter((x) => x !== id))); }, movida?.id || '');
    await p.evaluate(() => { window.__vib = []; Object.defineProperty(navigator, 'vibrate', { value: (x) => { window.__vib.push(x); return true; }, configurable: true }); });
    await irASeccion(p, 'Semana');
    const sello = await hasta(p, async () => (await p.locator('.tira-semana .tira-dia.hoy .tira-chip.hecha.tl-sello').count()) === 1, 15000);
    const dSello = await p.evaluate((id) => ({ n: document.querySelectorAll('.tira-chip.tl-sello').length, suyo: document.querySelector('.tira-chip.tl-sello')?.dataset.ses === id, anim: getComputedStyle(document.querySelector('.tira-chip.tl-sello') || document.body).animationName, vib: JSON.stringify(window.__vib || []), guardado: JSON.parse(localStorage.getItem('fbe-sellos') || '[]').includes(id) }), movida?.id || '');
    check(!!movida && sello && dSello.n === 1 && dSello.suyo && dSello.anim === 'tl-sello' && /14/.test(dSello.vib) && dSello.guardado, `(618) la sesión hecha hoy recibe su sello en la tira, con su toque, y queda apuntado ${JSON.stringify(dSello)}`);
    await irASeccion(p, 'Hoy');
    await p.locator('.hero-dia, .tu-dia').first().waitFor();
    await irASeccion(p, 'Semana');
    await p.locator('.tira-semana .tira-chip.hecha').first().waitFor();
    await p.waitForTimeout(500);
    check(await p.locator('.tira-chip.tl-sello').count() === 0, '(618) una vez: al volver a Semana ya no hay golpe');
    check(errores.length === 0, `(618 y 638) sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    await ctx.close();
  }
}
