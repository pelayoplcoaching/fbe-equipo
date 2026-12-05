// (4/12/2026, capítulo de distribución y frecuencia, lo que quedaba) En la demo de FBE Equipo, a 390 px. Lo llama
// e2e.test.mjs y se puede lanzar suelto (npm run build && node test/e2e-frecuencia.mjs).
//   · Ana se dejó sin hacer la última sesión de la semana pasada: en Hoy, «La semana pasada se te quedó … sin hacer. Hoy
//     puedes empezar por ella.»; con «Empezar por ella», pasa a ser la de hoy y la propuesta no vuelve a salir;
//   · Pelayo, en la ficha de Ana (Seguimiento): «La semana pasada, en cuatro luces»;
//   · y en Plantillas, el reparto de cada plantilla en una línea;
//   · sin errores de consola, sin desbordes y sin fallos de accesibilidad.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { irASeccion } from './secciones.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarFrecuencia({ navegador, check, base = 'http://localhost:4174' }) {
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  const hasta = async (fn, ms = 10000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(150); } return !!(await fn().catch(() => false)); };
  async function revisar(paso) {
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[data-saltada] *, [data-luces-coach] *, [data-reparto-plantilla]')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1); }).length, vista);
    if (fuera) errores.push(`${paso}: ${fuera} elementos se salen de la pantalla`);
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
  try {
    await p.goto(`${base}/?demo`);
    await p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor();
    await p.waitForFunction(() => !document.getElementById('portada'));
    await entrarComo('Ana López');

    // ---------------------------------------------------------------- la sesión que se saltó, la primera
    // la semana pasada, todas hechas menos la última; esta, ninguna hecha y sin días previstos
    const prep = await p.evaluate(async () => {
      const d = window.__fbeDemo;
      const ana = (await d.select('atletas', {})).find((a) => /^Ana L/.test(a.nombre));
      const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
      const lunes = new Date(hoy); lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
      const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      const bloques = (await d.select('bloques', {})).filter((b) => b.atleta_id === ana.id && !b.es_plantilla).map((b) => b.id);
      const semanas = (await d.select('semanas', {})).filter((w) => bloques.includes(w.bloque_id));
      const actual = semanas.find((w) => w.fecha_inicio === iso(lunes));
      if (!actual) return { error: 'sin semana en curso' };
      const previa = semanas.find((w) => w.bloque_id === actual.bloque_id && Number(w.numero) === Number(actual.numero) - 1);
      if (!previa) return { error: `sin semana anterior en su bloque (va por la ${actual.numero})` };
      const fuerza = (s) => (s.tipo || 'fuerza') !== 'carrera' && !s.cardio;
      const todas = await d.select('sesiones', {});
      const antes = todas.filter((s) => s.semana_id === previa.id && fuerza(s)).sort((a, b) => a.orden - b.orden);
      const estas = todas.filter((s) => s.semana_id === actual.id && fuerza(s)).sort((a, b) => a.orden - b.orden);
      if (antes.length < 3 || estas.length < 3) return { error: `con menos de tres sesiones (${antes.length} y ${estas.length})` };
      const ayer = new Date(lunes); ayer.setDate(lunes.getDate() - 3);
      for (const [i, s] of antes.entries()) {
        const ultima = i === antes.length - 1;
        await d.update('sesiones', { completada: !ultima, fecha_realizada: ultima ? null : (s.fecha_realizada || iso(ayer)) }, { eq: { id: s.id } });
      }
      for (const s of estas) await d.update('sesiones', { completada: false, fecha_realizada: null, dia_previsto: null }, { eq: { id: s.id } });
      const saltada = antes[antes.length - 1];
      const esta = estas.find((s) => s.nombre === saltada.nombre) || null;
      return { hoy: iso(hoy), semana: actual.id, saltada: saltada.nombre, saltadaId: saltada.id, hechas: antes.filter((s) => s.id !== saltada.id).map((s) => s.id), esta: esta?.id || null, primera: estas[0].nombre, microciclos: !!ana.dias_semana };
    });
    // la demo se guarda en el navegador un momento después de escribir: esperar a que esté guardado antes de recargar
    if (!prep.error) await hasta(() => p.evaluate(({ saltadaId, hechas }) => { const d = JSON.parse(localStorage.getItem('fbe-demo-v2') || '{}'); const s = d.sesiones || []; const de = (id) => s.find((x) => x.id === id); return de(saltadaId)?.completada === false && hechas.every((id) => de(id)?.completada === true); }, prep));
    if (prep.error || !prep.esta || prep.microciclos) {
      check(false, `la demo no sirve para probar la sesión saltada: ${prep.error || (prep.microciclos ? 'Ana va por microciclos' : 'esta semana no tiene una sesión igual')}`);
    } else {
      await p.reload();
      await p.locator('nav.tabs').waitFor();
      await p.waitForTimeout(800);
      await cerrarDialogos();
      const caja = p.locator('[data-saltada]');
      const sale = await caja.waitFor({ timeout: 12000 }).then(() => true).catch(() => false);
      const t = sale ? ((await caja.textContent()) || '').replace(/\s+/g, ' ').trim() : '';
      check(sale && t.includes(`La semana pasada se te quedó ${prep.saltada} sin hacer. Hoy puedes empezar por ella.`) && (await caja.getByRole('button', { name: 'Empezar por ella', exact: true }).count()) === 1 && (await caja.getByRole('button', { name: 'Hacer la de hoy', exact: true }).count()) === 1,
        `Ana, que se dejó ${prep.saltada} la semana pasada: en Hoy, la propuesta de empezar por ella, con sus dos botones [${t.slice(0, 120)}]`);
      if (sale) {
        // (5/12/2026) los dos botones se leen: su letra no es del color de su fondo (el principal salió en blanco sobre blanco)
        const leen = await caja.evaluate((c) => [...c.querySelectorAll('button')].map((b) => {
          const s = getComputedStyle(b); const n = (x) => (x.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
          const f = n(s.backgroundColor), l = n(s.color); const alfa = (s.backgroundColor.match(/[\d.]+/g) || [])[3];
          return { t: b.textContent.trim(), d: alfa !== undefined && Number(alfa) < 0.5 ? 999 : Math.abs(f[0] - l[0]) + Math.abs(f[1] - l[1]) + Math.abs(f[2] - l[2]) };
        }));
        check(leen.length === 2 && leen.every((x) => x.d > 200), `y los dos botones se leen sobre su fondo (${leen.map((x) => `${x.t}: ${x.d}`).join(' · ')})`);
        await caja.scrollIntoViewIfNeeded();
        await revisar('la sesión que se saltó, en Hoy');
        await p.emulateMedia({ colorScheme: 'dark' });
        await revisar('la sesión que se saltó, en oscuro');
        await p.emulateMedia({ colorScheme: 'light' });
        await caja.getByRole('button', { name: 'Empezar por ella', exact: true }).click();
        const puesta = await hasta(async () => (await p.evaluate(async (id) => (await window.__fbeDemo.select('sesiones', {})).find((s) => s.id === id)?.dia_previsto, prep.esta)) === prep.hoy);
        const titular = await hasta(async () => ((await p.locator('.hero-dia h2').first().textContent()) || '').includes(prep.saltada));
        check(puesta && titular && (await caja.count()) === 0, `con «Empezar por ella», ${prep.saltada} pasa a ser la de hoy (en lugar de ${prep.primera}) y la propuesta se va`);
        await hasta(() => p.evaluate(({ esta, hoy }) => (JSON.parse(localStorage.getItem('fbe-demo-v2') || '{}').sesiones || []).find((x) => x.id === esta)?.dia_previsto === hoy, prep));
        await p.reload();
        await p.locator('nav.tabs').waitFor();
        await p.waitForTimeout(1200);
        await cerrarDialogos();
        const tit2 = ((await p.locator('.hero-dia h2').first().textContent().catch(() => '')) || '').trim();
        const otraVez = await p.locator('[data-saltada]').count();
        check(otraVez === 0 && tit2.includes(prep.saltada), `y al volver a abrir la app sigue siendo la de hoy, sin preguntar otra vez [${tit2.slice(0, 60)}${otraVez ? ' · vuelve a preguntar' : ''}]`);
      }
    }

    // ---------------------------------------------------------------- Pelayo: las cuatro luces en la ficha y el reparto de las plantillas
    await entrarComo('Pelayo');
    await p.locator('.tab', { hasText: 'Atletas' }).first().click();
    await p.locator('.tarjeta-atleta', { hasText: 'Ana López' }).first().click();
    await p.getByRole('tab', { name: 'Seguimiento' }).click();
    const luces = p.locator('[data-luces-coach]').first();
    const hayLuces = await luces.waitFor({ state: 'attached', timeout: 15000 }).then(() => true).catch(() => false);
    const tLuces = hayLuces ? ((await luces.textContent()) || '').replace(/\s+/g, ' ').trim() : '';
    const marcas = hayLuces ? await luces.getAttribute('data-luces-coach') : '';
    check(hayLuces && /^[va]{4}$/.test(marcas || '') && tLuces.length > 20, `en la ficha de Ana, su semana pasada en cuatro luces [${marcas} · ${tLuces.slice(0, 110)}]`);
    if (hayLuces) { await luces.scrollIntoViewIfNeeded(); await revisar('las cuatro luces, en la ficha'); }

    await irASeccion(p, 'Plantillas');
    const linea = p.locator('[data-reparto-plantilla]').first();
    const hayLinea = await linea.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    const tLinea = hayLinea ? ((await linea.textContent()) || '').trim() : '';
    check(hayLinea && /por semana|veces|día/.test(tLinea), `en Plantillas, el reparto de cada plantilla en una línea [${tLinea.slice(0, 110)}]`);
    if (hayLinea) { await linea.scrollIntoViewIfNeeded(); await revisar('el reparto de las plantillas'); }
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  await ctx.close().catch(() => {});
  check(errores.length === 0, `distribución y frecuencia, el resto: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  const srv = await servir(new URL('../dist', import.meta.url).pathname, 4181);
  const navegador = await chromium.launch();
  console.log('Distribución y frecuencia, el resto');
  await probarFrecuencia({ navegador, check, base: 'http://localhost:4181' });
  await navegador.close(); srv.close();
  console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
  if (fallos) process.exit(1);
}
