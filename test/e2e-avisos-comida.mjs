// (10/12/2026, v0.314, migración 129) Nutrición, suelta 10: los recordatorios que enciende cada atleta. En la demo, con Lucía
// (solo nutrición; para la prueba, con «no» en el antecedente de TCA de su cuestionario) y con Ana (que no lo ha contestado):
//   · en Ajustes → Avisos, «Tus comidas, a su hora»: encender el de una comida, cambiarle la hora y apagarlo;
//   · «Pesarte»: los días y la hora; solo se ofrece a quien consta que no tiene antecedente de TCA;
//   · con «Nutrición» apagado, no salen.
// Los avisos en sí los crea la base (test/nutricion-129.test.mjs). A 390 px en claro y a 360 px en oscuro, sin errores de
// consola, sin desbordes y sin fallos de accesibilidad.
//   Suelta:  npm run build && node test/e2e-avisos-comida.mjs   (CHROME_PATH si Chrome no está en /opt/google/chrome/chrome)
//   Dentro de e2e.test.mjs:  const { probarAvisosComida } = await import('./e2e-avisos-comida.mjs'); await probarAvisosComida({ navegador, check });
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irAAjustes } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarAvisosComida({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  async function abrir({ ancho = 390, alto = 844, oscuro = false } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, hasTouch: true, colorScheme: oscuro ? 'dark' : 'light' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    // (en el navegador de las pruebas no hay hoja de compartir ni impresora: se apunta lo que se les manda)
    await p.addInitScript(() => {
      navigator.share = async (d) => { window.__compartido = d; };
      window.print = () => { window.__impreso = document.querySelector('body > .papel-imprimir')?.textContent || ''; window.__conMarca = document.documentElement.hasAttribute('data-imprimir-papel'); window.dispatchEvent(new Event('afterprint')); };
    });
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
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[role=dialog] .btn, [role=dialog] .chip, [role=dialog] .panel, [role=dialog] li, .avc-fila, .avc-fila *, .avc-dia')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1) && !el.closest('.selector-chips'); }).length, vista);
    if (fuera) errores.push(`${paso}: ${fuera} elementos se salen de la pantalla`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
    if (capturas) await p.screenshot({ path: `${capturas}/avisos-comida-${paso}.png` });
  }
  const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  // Lucía, con «no» en el antecedente de TCA y sin avisos guardados (la demo recuerda lo suyo en el navegador)
  const preparar = (p, quien, tca) => p.evaluate(([n, t]) => {
    const d = JSON.parse(localStorage.getItem('fbe-demo-v2') || '{}');
    const a = (d.atletas || []).find((x) => new RegExp(n).test(x.nombre));
    d.cuestionarios = d.cuestionarios || [];
    let c = d.cuestionarios.find((x) => x.atleta_id === a.id);
    if (!c) { c = { id: crypto.randomUUID(), atleta_id: a.id }; d.cuestionarios.push(c); }
    if (t === undefined) delete c.tca; else c.tca = t;
    d.esencial_arbol = (d.esencial_arbol || []).filter((x) => !(x.atleta_id === a.id && x.clave === 'comida:avisos'));
    localStorage.setItem('fbe-demo-v2', JSON.stringify(d));
    return a.id;
  }, [quien, tca]);
  const guardado = (p, quien) => p.evaluate((n) => {
    try {
      const d = JSON.parse(localStorage.getItem('fbe-demo-v2') || '{}');
      const a = (d.atletas || []).find((x) => new RegExp(n).test(x.nombre));
      return (d.esencial_arbol || []).find((x) => x.atleta_id === a.id && x.clave === 'comida:avisos')?.valor ?? null;
    } catch { return undefined; }
  }, quien);
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const abrirAvisos = async (p) => {
    await irAAjustes(p);
    await p.locator('.fila-notificaciones').waitFor({ timeout: 20000 });
    await p.locator('.fila-notificaciones').getByRole('button', { name: /^Notificaciones/ }).click();
    const h = p.getByRole('dialog', { name: 'Notificaciones' });
    await h.getByRole('switch', { name: /^Nutrición/ }).waitFor({ timeout: 20000 });
    return h;
  };
  const entrarCon = async (p, quien, tca) => {
    await entrar(p, quien);
    await p.waitForTimeout(800);   // (la demo guarda con algo de retraso)
    await hasta(p, async () => !!(await p.evaluate(() => localStorage.getItem('fbe-demo-v2'))));
    await preparar(p, quien, tca);
    await p.reload();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await cerrarDialogos(p);
  };

  // 1. Lucía: sus comidas y pesarse. A 390 px en claro
  let { ctx, p } = await abrir();
  try {
    await entrarCon(p, 'Lucía', false);
    console.log('  Tus comidas, a su hora');
    const h = await abrirAvisos(p);
    const sec = h.locator('[data-avisos-comida]');
    await sec.waitFor({ timeout: 15000 });
    const filas = sec.locator('[data-aviso-comida]');
    const nFilas = await filas.count();
    check(nFilas >= 3 && /Tus comidas, a su hora/.test(limpio(await sec.textContent())) && (await sec.locator('input[type=time]').count()) === 0 && /Sin nada en el menú, no llega/.test(limpio(await sec.textContent())),
      `en Ajustes → Avisos, sus ${nFilas} comidas del día, todas apagadas, y dice cuándo llega`);
    await sec.scrollIntoViewIfNeeded();
    await revisar(p, 'apagados');
    const comida = sec.getByRole('switch', { name: 'Comida', exact: true });
    await comida.check();
    const horaComida = sec.locator('#avc-h-comida');
    await horaComida.waitFor({ timeout: 8000 });
    check(await horaComida.inputValue() === '14:00' && await hasta(p, async () => igual(await guardado(p, 'Lucía'), { comidas: { comida: '14:00' } })), 'al encender «Comida», su hora de partida (14:00), y queda guardado');
    await horaComida.fill('14:45');
    await horaComida.blur();
    check(await hasta(p, async () => igual(await guardado(p, 'Lucía'), { comidas: { comida: '14:45' } })), 'se le cambia la hora (14:45)');
    await sec.getByRole('switch', { name: 'Cena', exact: true }).check();
    check(await hasta(p, async () => igual(await guardado(p, 'Lucía'), { comidas: { comida: '14:45', cena: '21:00' } })) && (await sec.locator('[data-aviso-comida] input[type=time]').count()) === 2, 'y se enciende otro, el de la cena');

    console.log('  Pesarte');
    const filaPeso = sec.locator('[data-aviso-peso]');
    check((await filaPeso.count()) === 1 && (await sec.locator('.avc-dia').count()) === 0, 'a Lucía, que contestó que no tiene antecedente de TCA, se le ofrece «Pesarte» (apagado)');
    await sec.getByRole('switch', { name: 'Pesarte', exact: true }).check();
    const dias = sec.locator('.avc-dia');
    await dias.first().waitFor({ timeout: 8000 });
    const puestos = async () => (await sec.locator('.avc-dia[aria-pressed="true"]').evaluateAll((xs) => xs.map((x) => Number(x.getAttribute('data-dia-peso')))));
    check((await dias.count()) === 7 && igual(await puestos(), [1]) && await sec.locator('#avc-h-peso').inputValue() === '07:30'
      && await hasta(p, async () => igual((await guardado(p, 'Lucía'))?.peso, { dias: [1], hora: '07:30' })), 'al encenderlo: los lunes a las 7:30, y queda guardado');
    await sec.getByRole('button', { name: 'jueves', exact: true }).click();
    check(await hasta(p, async () => igual(await puestos(), [1, 4]) && igual((await guardado(p, 'Lucía'))?.peso?.dias, [1, 4])), 'se le añade el jueves');
    await sec.getByRole('button', { name: 'lunes', exact: true }).click();
    await hasta(p, async () => igual(await puestos(), [4]));
    await sec.getByRole('button', { name: 'jueves', exact: true }).click();
    await p.waitForTimeout(600);
    check(igual(await puestos(), [4]) && igual((await guardado(p, 'Lucía'))?.peso?.dias, [4]), 'se le quita el lunes; el último día que queda no se quita');
    await filaPeso.scrollIntoViewIfNeeded();
    await revisar(p, 'encendidos');
    const bajos = await sec.evaluate((el) => [...el.querySelectorAll('.avc-dia, .avc-fila input[type=time], .avc-fila .interruptor')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && (r.height < 43.5 && !x.classList.contains('interruptor')); }).length);
    check(bajos === 0, `los días y las horas, con toques de 44 px (${bajos} por debajo)`);

    console.log('  Con «Nutrición» apagado');
    await h.getByRole('switch', { name: /^Nutrición/ }).uncheck();
    check(await hasta(p, async () => (await h.locator('[data-avisos-comida]').count()) === 0), 'con «Nutrición» apagado, no se ofrecen (la base tampoco los mandaría)');
    await h.getByRole('switch', { name: /^Nutrición/ }).check();
    await h.locator('[data-avisos-comida]').waitFor({ timeout: 10000 });
    check(await h.locator('#avc-h-comida').inputValue() === '14:45' && igual(await puestos(), [4]), 'y al volver a encenderlo, siguen como estaban');
    // apagarlos todos quita lo guardado
    await sec.getByRole('switch', { name: 'Comida', exact: true }).uncheck();
    await sec.getByRole('switch', { name: 'Cena', exact: true }).uncheck();
    await sec.getByRole('switch', { name: 'Pesarte', exact: true }).uncheck();
    check(await hasta(p, async () => (await guardado(p, 'Lucía')) === null) && (await sec.locator('input[type=time]').count()) === 0 && (await sec.locator('.avc-dia').count()) === 0, 'al apagarlos todos, no queda nada guardado');
  } catch (e) {
    check(false, `Nutrición, los recordatorios: ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  // 2. Ana no ha contestado lo del TCA: sus comidas sí, pesarse no. En oscuro, a 360 px
  ({ ctx, p } = await abrir({ ancho: 360, alto: 760, oscuro: true }));
  try {
    await entrarCon(p, 'Ana', undefined);
    console.log('  Sin contestar lo del TCA, y en oscuro');
    const h = await abrirAvisos(p);
    const sec = h.locator('[data-avisos-comida]');
    await sec.waitFor({ timeout: 15000 });
    check((await sec.locator('[data-aviso-comida]').count()) >= 3 && (await sec.locator('[data-aviso-peso]').count()) === 0, 'a quien no consta que no tiene antecedente de TCA, sus comidas sí y «Pesarte» no');
    await sec.getByRole('switch', { name: 'Desayuno', exact: true }).check();
    await sec.locator('#avc-h-desayuno').waitFor({ timeout: 8000 });
    await sec.scrollIntoViewIfNeeded();
    await revisar(p, 'oscuro');
    check(await hasta(p, async () => igual(await guardado(p, 'Ana'), { comidas: { desayuno: '08:00' } })), 'y lo suyo queda guardado');
  } catch (e) {
    check(false, `Nutrición, los recordatorios (sin TCA contestado): ${e.message.split('\n')[0]}`);
  } finally { await ctx.close(); }

  check(errores.length === 0, `sin errores de consola, desbordes ni fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 5).join(' ## ')}` : ''}`);
}

// Suelta
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4185);
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome', args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] });
  console.log('Nutrición, los recordatorios');
  await probarAvisosComida({ navegador, check, base: 'http://localhost:4185', capturas: process.env.CAPTURAS || null });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
