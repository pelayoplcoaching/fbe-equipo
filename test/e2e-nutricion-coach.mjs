// (9/12/2026, v0.311) Nutrición, tanda 5: para el coach. En la demo, como Pelayo:
//   · «Nutrición del equipo» (en «Más» de la lista de atletas): quién necesita algo, con su plan y su semana; al tocar a
//     alguien, su ficha en Nutrición;
//   · en el menú de un atleta, «La semana, de un vistazo»;
//   · bajo la foto de un plato, contestarle de un toque (le llega por el chat);
//   · «Traer el menú de otro atleta», ajustado a sus kcal.
// A 1280 px en claro y a 390 px en oscuro, sin errores de consola, sin desbordes y sin fallos de accesibilidad.
//   Suelta:  npm run build && node test/e2e-nutricion-coach.mjs   (CHROME_PATH si Chrome no está en /opt/google/chrome/chrome)
//   Dentro de e2e.test.mjs:  const { probarNutricionCoach } = await import('./e2e-nutricion-coach.mjs'); await probarNutricionCoach({ navegador, check });
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarNutricionCoach({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  async function abrir({ ancho = 390, alto = 844, oscuro = false } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, hasTouch: true, colorScheme: oscuro ? 'dark' : 'light' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    await p.goto(`${base}/?demo`);
    return { ctx, p };
  }
  const cerrarDialogos = async (p) => {
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Empezar']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 4000 }).catch(() => {}); hecho = true; break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
  };
  const entrar = async (p, quien) => {
    await p.getByRole('button', { name: new RegExp(quien) }).first().click();
    await p.locator('nav.tabs').waitFor();
    await cerrarDialogos(p);
  };
  const hasta = async (p, fn, ms = 8000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(100); } return !!(await fn().catch(() => false)); };
  async function revisar(p, paso) {
    await p.evaluate(async () => {
      const enMarcha = () => document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity && a.playState === 'running');
      const fin = Date.now() + 3000;
      while (Date.now() < fin) {
        const en = enMarcha();
        if (en.length) { await Promise.race([Promise.all(en.map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 700))]); continue; }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        if (!enMarcha().length) return;
      }
    });
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[role=dialog] .btn, [role=dialog] .chip, [role=dialog] .panel, [role=dialog] li, .nutri-eq-fila, .calidad-semana, .contestar-plato, .contestar-plato .compra-chip')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1) && !el.closest('.selector-chips'); }).length, vista);
    if (fuera) errores.push(`${paso}: ${fuera} elementos se salen de la pantalla`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
    if (capturas) await p.screenshot({ path: `${capturas}/nutricion-coach-${paso}.png` });
  }
  const numero = (t) => Number(String(t || '').replace(/[^\d]/g, '')) || 0;

  const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const CLAVE = 'fbe-demo-v2';
  const fichaDe = async (p, nombre) => {
    await irASeccion(p, 'Atletas');
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: nombre }).first().click();
    await p.getByRole('tab', { name: 'Nutrición' }).click();
  };
  const menuDe = async (p, nombre) => {
    await fichaDe(p, nombre);
    await p.getByRole('tab', { name: 'Su menú' }).click();
    await p.locator('.menu-semana').waitFor({ timeout: 20000 });
  };
  const deLaDemo = (p, fn, arg) => p.evaluate(([k, f, a]) => { const d = JSON.parse(localStorage.getItem(k) || '{}'); return new Function('d', 'a', `return (${f})(d, a)`)(d, a); }, [CLAVE, fn.toString(), arg]);

  // 1. La nutrición del equipo, la semana de un vistazo y contestar a un plato. A 1280 px en claro
  let { ctx, p } = await abrir({ ancho: 1280, alto: 900 });
  try {
    await entrar(p, 'Pelayo');
    console.log('  Nutrición del equipo');
    await irASeccion(p, 'Atletas');
    await p.getByRole('button', { name: 'Más de la lista' }).click();
    await p.locator('[data-nutri-equipo-abrir]').click();
    const h = p.getByRole('dialog', { name: 'Nutrición del equipo' });
    await h.locator('[data-nutri-atleta]').first().waitFor({ timeout: 20000 });
    const filas = h.locator('[data-nutri-atleta]');
    const n = await filas.count();
    const estados = await filas.evaluateAll((xs) => xs.map((x) => x.getAttribute('data-estado')));
    const orden = ['sin_plan', 'cambio', 'poco', 'sin_peso', 'bien'];
    check(n >= 2 && estados.every((e, i) => i === 0 || orden.indexOf(estados[i - 1]) <= orden.indexOf(e)), `quien lleva la nutrición con su coach (${n}), delante quien necesita algo (${estados.join(', ')})`);
    const lucia = h.locator('[data-nutri-atleta]', { hasText: 'Lucía Ferrer' });
    const tLucia = limpio(await lucia.textContent());
    check(await lucia.getAttribute('data-estado') === 'cambio' && /Pide un cambio/.test(tLucia) && /Pide cambiar 1 receta/.test(tLucia) && /Perder grasa · [\d.]+ kcal · P \d+ g/.test(tLucia) && /Apuntado: \d de 7 días/.test(tLucia),
      `Lucía: pide cambiar una receta, con su plan y lo apuntado (${tLucia.slice(0, 150)})`);
    await revisar(p, 'equipo');
    await h.locator('[data-nutri-filtro="cambio"]').click();
    check(await hasta(p, async () => (await filas.count()) >= 1 && (await filas.evaluateAll((xs) => xs.every((x) => x.getAttribute('data-estado') === 'cambio')))), 'el filtro deja solo a los de ese grupo');
    await lucia.click();
    await h.waitFor({ state: 'detached' });
    check(await hasta(p, async () => await p.getByRole('tab', { name: 'Nutrición' }).getAttribute('aria-selected') === 'true'), 'al tocarla, su ficha, en Nutrición');

    console.log('  La semana, de un vistazo');
    await p.getByRole('tab', { name: 'Su menú' }).click();
    await p.locator('.menu-semana').waitFor({ timeout: 20000 });
    const cal = p.locator('[data-calidad]');
    const hayCal = await cal.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    const lineas = hayCal ? (await cal.locator('[data-calidad-linea]').allTextContents()).map(limpio) : [];
    check(hayCal && lineas.length >= 4 && /^Verdura ?en \d+ de \d+ comidas y cenas$/.test(lineas[0]) && /^Fruta ?\d de \d días$/.test(lineas[1]) && /No es una nota/.test(await cal.textContent()), `en su menú: ${lineas.join(' | ')}`);
    await cal.scrollIntoViewIfNeeded();
    await revisar(p, 'calidad');

    console.log('  Contestar a la foto de un plato');
    // (la demo no trae fotos de plato: a una comida de hoy de Lucía se le pone la marca, como si la hubiera hecho)
    const marcada = await deLaDemo(p, (d) => {
      const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
      const a = (d.atletas || []).find((x) => /Lucía/.test(x.nombre));
      const e = (d.menu_comidas || []).filter((x) => x.atleta_id === a.id && x.fecha === hoy).sort((x, y) => (x.toma < y.toma ? -1 : 1))[0];
      if (!e) return null;
      e.con_foto = true;
      localStorage.setItem('fbe-demo-v2', JSON.stringify(d));
      return { texto: e.texto, mensajes: (d.comentarios || []).length };
    });
    check(!!marcada, 'Lucía tiene comidas hoy en su menú');
    if (marcada) {
      await p.reload();
      await p.locator('nav.tabs').waitFor({ timeout: 30000 });
      await cerrarDialogos(p);
      await menuDe(p, 'Lucía Ferrer');
      await p.locator('.entrada-menu .entrada-texto', { hasText: marcada.texto }).first().click();
      const he = p.locator('[role=dialog]').last();
      const cp = he.locator('[data-contestar-plato]');
      const sale = await cp.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
      check(sale && (await cp.locator('[data-respuesta-plato]').count()) === 5, 'bajo la foto de su plato, «Contéstale»: cinco respuestas de un toque y un campo para escribirle');
      if (sale) {
        await cp.scrollIntoViewIfNeeded();
        await revisar(p, 'plato');
        await cp.locator('[data-respuesta-plato]').first().click();
        const ok = await cp.locator('[data-plato-enviado]').waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
        const tEnv = ok ? limpio(await cp.locator('[data-plato-enviado]').textContent()) : '';
        await hasta(p, async () => (await deLaDemo(p, (d, antes) => (d.comentarios || []).length > antes, marcada.mensajes)), 6000);
        const enChat = await deLaDemo(p, (d, antes) => (d.comentarios || []).slice(antes).map((m) => `${m.autor}: ${m.texto || ''}`).join(' ## '), marcada.mensajes);
        check(ok && /Le ha llegado por el chat: «Sobre tu [a-záéíóúñ ]+ del .+: Buen plato\.»/.test(tEnv) && /^coach: Sobre tu .+: Buen plato\.$/.test(enChat), `un toque y le llega por el chat, diciendo de qué plato habla (${tEnv.slice(0, 120)})`);
      }
      await he.getByRole('button', { name: 'Cerrar', exact: true }).first().click().catch(() => {});
    }
  } catch (e) {
    check(false, `Nutrición para el coach (el equipo): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 2. Traer el menú de otro atleta. A 390 px en oscuro
  ({ ctx, p } = await abrir({ ancho: 390, alto: 844, oscuro: true }));
  try {
    await entrar(p, 'Pelayo');
    console.log('  Traer el menú de otro atleta');
    await menuDe(p, 'Ana López');
    const cuantas = () => deLaDemo(p, (d) => {
      const hoy = new Date(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date()) + 'T12:00:00Z');
      const lunes = new Date(hoy.getTime() - ((hoy.getUTCDay() + 6) % 7) * 86400000).toISOString().slice(0, 10);
      const fin = new Date(Date.parse(lunes + 'T12:00:00Z') + 6 * 86400000).toISOString().slice(0, 10);
      const a = (d.atletas || []).find((x) => /Ana López/.test(x.nombre));
      return { menu: (d.menu_comidas || []).filter((x) => x.atleta_id === a.id && x.fecha >= lunes && x.fecha <= fin).length, recetas: (d.recetas_atleta || []).filter((x) => x.atleta_id === a.id).length };
    });
    const antes = await cuantas();
    await p.getByRole('button', { name: 'Copiar o vaciar' }).click();
    const hc = p.locator('[role=dialog]').last();
    await hc.locator('[data-traer-de-otro]').click();
    const ho = p.getByRole('dialog', { name: 'Traer el menú de otro atleta' });
    await ho.locator('[data-otro]').first().waitFor({ timeout: 20000 });
    const otros = (await ho.locator('[data-otro]').allTextContents()).map(limpio);
    check(otros.some((t) => /Lucía Ferrer ?\d+ comidas esta semana$/.test(t)) && !otros.some((t) => /Ana López/.test(t)), `quién tiene menú esta semana, sin ella misma (${otros.join(' | ')})`);
    await revisar(p, 'otro');
    await ho.locator('[data-otro]', { hasText: 'Lucía Ferrer' }).click();
    const previa = ho.locator('[data-otro-previa]');
    await hasta(p, async () => /Se traen? \d+ comidas?/.test(await previa.textContent()), 15000);
    const tPrev = limpio(await previa.textContent());
    const nTraer = numero((tPrev.match(/Se traen? (\d+)/) || [])[1]);
    // (cuántas se traen depende del día: las de Lucía que caen en comidas vacías de Ana; nunca más de las que tiene Lucía)
    const nLucia = numero((otros.find((t) => /Lucía Ferrer/.test(t)) || '').match(/(\d+) comidas esta semana/)?.[1]);
    check(nTraer > 3 && nTraer <= nLucia && /del menú de Lucía/.test(tPrev) && /(ajustadas de [\d.]+ a [\d.]+ kcal|tal cual|sin ajustar)/.test(tPrev) && /Traerlo/.test(tPrev) && /Cancelar/.test(tPrev), `antes de traerlo, lo que va a pasar (${tPrev.slice(0, 170)})`);
    await previa.scrollIntoViewIfNeeded();
    await revisar(p, 'otro-previa');
    await previa.getByRole('button', { name: 'Traerlo', exact: true }).click();
    await ho.waitFor({ state: 'detached', timeout: 20000 }).catch(() => {});
    await hasta(p, async () => (await cuantas()).menu === antes.menu + nTraer, 8000);
    const despues = await cuantas();
    check(despues.menu === antes.menu + nTraer && despues.recetas >= antes.recetas, `traído: ${nTraer} comidas más en el menú de Ana (${antes.menu} → ${despues.menu}) y las recetas que no tenía, en su recetario (${antes.recetas} → ${despues.recetas})`);
    check(await hasta(p, async () => (await p.locator('.menu-semana .entrada-menu').count()) > 0), 'y su semana las enseña');
    await revisar(p, 'otro-traido');
  } catch (e) {
    check(false, `Nutrición para el coach (traer el menú): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  check(errores.length === 0, `sin errores de consola, desbordes ni fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 5).join(' ## ')}` : ''}`);
}

// Suelta
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4184);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
  console.log('Nutrición para el coach');
  await probarNutricionCoach({ navegador, check, base: 'http://localhost:4184', capturas: process.env.CAPTURAS || null });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
