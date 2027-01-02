// (2/1/2027) Las cuatro de enero, en la demo: al acabar la última sesión de la semana sale el check-in corto y la mejor marca del
// año; en un vídeo, el coach dice cómo va lo que le corrigió y la atleta ve qué grabar; y Equipo y la ficha se miden hasta que se ve
// lo que se ha ido a ver. Lo llama e2e.test.mjs.   Suelta: npm run build && node test/suelta.mjs e2e-cuatro-enero
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const MOVIL = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true };
const PC = { viewport: { width: 1440, height: 900 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true };

export async function probarCuatroEnero({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const abrir = async (opciones, quien, hora = null) => {
    const ctx = await navegador.newContext(opciones);
    if (hora) await ctx.clock.install({ time: new Date(hora) });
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
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: quien }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 20000 });
    await p.waitForTimeout(1200); await cerrar();
    return { ctx, p, cerrar };
  };
  const limpio = async (p, paso, dentro = null) => {
    const v = p.viewportSize().width, ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > v) errores.push(`${paso}: se desborda (${ancho} > ${v})`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async (sel) => (await window.axe.run(sel || document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }, rules: { region: { enabled: false } } }))
      .violations.map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`), dentro);
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' || ')}`);
  };

  // 1. La última sesión de la semana (un viernes de febrero)
  {
    const { ctx, p, cerrar } = await abrir(MOVIL, /^Ana/, '2027-02-12T18:00:00+01:00');
    const s = await p.evaluate(() => {
      const db = JSON.parse(localStorage.getItem('fbe-demo-v2'));
      const a = db.atletas.find((x) => /^Ana/.test(x.nombre)), bl = new Set(db.bloques.filter((x) => x.atleta_id === a.id && !x.es_plantilla).map((x) => x.id));
      const w = db.semanas.find((x) => bl.has(x.bloque_id) && x.fecha_inicio === '2027-02-08');
      const ss = db.sesiones.filter((x) => x.semana_id === w.id).sort((x, y) => x.orden - y.orden), ult = ss.filter((x) => (x.tipo || 'fuerza') === 'fuerza').at(-1);
      for (const x of ss) { x.completada = x !== ult; x.fecha_realizada = x !== ult ? '2027-02-11' : null; }
      db.checkins = db.checkins.filter((c) => !(c.atleta_id === a.id && c.semana_inicio === '2027-02-08'));
      const qs = db.sesion_ejercicios.filter((q) => q.sesion_id === ult.id).sort((x, y) => x.orden - y.orden), q = qs[0];
      const serie = (se, kg, f) => ({ id: crypto.randomUUID(), atleta_id: a.id, sesion_ejercicio_id: se, numero: 1, kg, reps: 5, rpe: 8, confirmada: true, registrada_en: `${f}T10:00:00.000Z` });
      // de ese ejercicio: el año pasado, 200 kg; este año, tres sesiones a 60 y 62,5
      const mias = new Set(db.sesion_ejercicios.filter((x) => x.ejercicio_id === q.ejercicio_id).map((x) => x.id));
      db.series = db.series.filter((x) => !(x.atleta_id === a.id && mias.has(x.sesion_ejercicio_id)) && !qs.some((k) => k.id === x.sesion_ejercicio_id));
      for (const [f, kg] of [['2026-06-08', 200], ['2027-01-04', 60], ['2027-01-11', 60], ['2027-01-18', 62.5]]) {
        const wid = crypto.randomUUID(), sid = crypto.randomUUID(), se = crypto.randomUUID();
        db.semanas.push({ ...w, id: wid, numero: 90 + db.semanas.length, fecha_inicio: f }); db.sesiones.push({ ...ult, id: sid, semana_id: wid, completada: true, fecha_realizada: f });
        db.sesion_ejercicios.push({ ...q, id: se, sesion_id: sid }); db.series.push(serie(se, kg, f));
      }
      db.series.push(serie(q.id, 65, '2027-02-12'));
      localStorage.setItem('fbe-demo-v2', JSON.stringify(db));
      return ult.id;
    });
    await p.evaluate((id) => { location.hash = `#sesion/${id}`; }, s);
    await p.reload(); await p.waitForTimeout(1500); await cerrar();
    for (const n of [/^Empezar/, /^Seguir/, /^Continuar/]) { const b = p.getByRole('button', { name: n }).first(); if (await b.isVisible().catch(() => false)) { await b.click(); await p.waitForTimeout(600); await p.clock.runFor(3000); await cerrar(); } }
    await p.getByRole('button', { name: 'Terminar sesión' }).click();
    await p.locator('.hoja-dialogo .segmentos button', { hasText: '8' }).first().click();
    await p.getByRole('button', { name: 'Guardar y terminar' }).or(p.locator('.hoja-dialogo').getByRole('button', { name: /^Guardar/ })).first().click();
    await p.clock.runFor(6000); await p.waitForTimeout(800);
    await p.getByRole('heading', { name: 'Sesión terminada' }).waitFor({ timeout: 15000 });
    await cerrar(); await p.clock.runFor(1500); await p.waitForTimeout(500);
    const anio = (await p.locator('.resumen-anio').innerText().catch(() => '')).replace(/\s+/g, ' ');
    check(/mejor marca de 2027/i.test(anio) && /antes/.test(anio), `al acabar, la mejor marca del año, aunque no sea la de siempre (${anio.slice(0, 90)})`);
    const c = p.locator('.checkin-corto');
    await c.scrollIntoViewIfNeeded();
    const enviar = c.getByRole('button', { name: 'Enviar a tu coach' });
    const antes = await enviar.isDisabled();
    await c.getByRole('group', { name: 'Energía' }).getByRole('button', { name: '4' }).click();
    await c.getByRole('group', { name: 'Recuperación' }).getByRole('button', { name: '3' }).click();
    await c.getByRole('button', { name: 'No', exact: true }).click();
    await limpio(p, 'check-in corto', '.checkin-corto');
    await enviar.click(); await p.waitForTimeout(600);
    const g = await p.evaluate(() => { const db = JSON.parse(localStorage.getItem('fbe-demo-v2')); const a = db.atletas.find((x) => /^Ana/.test(x.nombre)); return db.checkins.find((x) => x.atleta_id === a.id && x.semana_inicio === '2027-02-08') || null; });
    check(antes && g?.energia === 4 && g?.recuperacion === 3 && /Enviado a tu coach/.test(await c.innerText()), 'y el check-in de la semana, en tres toques');
    await ctx.close();
  }

  // 2. El coach dice cómo va lo que le corrigió
  let estado = null;
  {
    const { ctx, p, cerrar } = await abrir(PC, /Pelayo/);
    await p.evaluate(() => {
      const db = JSON.parse(localStorage.getItem('fbe-demo-v2')); const a = db.atletas.find((x) => /^Ana/.test(x.nombre));
      const vs = db.archivos.filter((x) => x.atleta_id === a.id && x.tipo === 'video_tecnica').sort((x, y) => (x.fecha < y.fecha ? 1 : -1));
      const v = vs.find((x, i) => i > 0 && x.ejercicio_id === vs[0].ejercicio_id);
      db.comentarios.push({ id: crypto.randomUUID(), atleta_id: a.id, archivo_id: v.id, autor: 'coach', texto: '[0:02] Baja un poco más.', creado_en: `${v.fecha}T20:00:00.000Z` });
      localStorage.setItem('fbe-demo-v2', JSON.stringify(db));
    });
    await p.evaluate(() => { location.hash = '#revisar'; }); await p.reload(); await p.locator('nav.tabs').waitFor(); await p.waitForTimeout(1200); await cerrar();
    await p.getByRole('button', { name: /Revisar los v.deos seguidos/ }).first().click();
    const e = p.locator('.estado-tecnica:visible').first(); await e.waitFor({ timeout: 10000 });
    const caja = p.locator('.responder textarea:visible').first();
    await e.getByRole('button', { name: 'Mejor' }).click();
    const t1 = await caja.inputValue();
    await e.getByRole('button', { name: 'Sigue igual' }).click();
    const t2 = await caja.inputValue();
    await caja.fill('Lo mío, escrito a mano');
    await e.getByRole('button', { name: 'Corregido' }).click();
    check(/Baja un poco más/.test(await e.innerText()) && /^Mejor que/.test(t1) && /^Sigue igual/.test(t2) && (await caja.inputValue()) === 'Lo mío, escrito a mano', 'en el vídeo, lo que le dijo la última vez y cómo va; la respuesta ya escrita, sin tocar lo que escriba él');
    await e.getByRole('button', { name: 'Sigue igual' }).click(); await p.waitForTimeout(300);
    await limpio(p, 'cómo va la corrección', '.estado-tecnica');
    estado = await p.evaluate(() => JSON.parse(localStorage.getItem('fbe-demo-v2')));
    check(estado.video_revisiones.some((r) => r.estado === 'igual' && !r.corregido_en), 'se guarda y no cuenta como corregido hasta que le contesta');
    // La ficha, medida hasta ver su programa
    await p.keyboard.press('Escape'); await p.evaluate(() => { location.hash = '#atletas'; }); await p.waitForTimeout(800); await cerrar();
    const ana = p.locator('[data-atleta]', { hasText: 'Ana L' }).first();
    await ana.hover(); await p.waitForTimeout(300); await ana.click();
    await p.getByRole('textbox', { name: 'Nombre' }).first().waitFor({ timeout: 15000 });
    await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    check(await p.evaluate(() => JSON.parse(localStorage.getItem('fbe-rend-v1') || '{}').datos?.['pantalla:ficha-bloque']?.n >= 1), 'la ficha se mide hasta que se ve su programa');
    await ctx.close();
  }

  // 3. La atleta: qué grabar hoy y qué ya hace bien; y Equipo, primero el muro
  {
    const { ctx, p, cerrar } = await abrir(MOVIL, /^Ana/);
    const s = await p.evaluate(() => {
      const db = JSON.parse(localStorage.getItem('fbe-demo-v2')); const a = db.atletas.find((x) => /^Ana/.test(x.nombre)); const v = db.archivos.find((x) => x.atleta_id === a.id && x.tipo === 'video_tecnica');
      const bl = new Set(db.bloques.filter((x) => x.atleta_id === a.id && !x.es_plantilla).map((x) => x.id)), sem = new Set(db.semanas.filter((w) => bl.has(w.bloque_id)).map((w) => w.id));
      const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`, d = new Date(), lunes = iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)));
      const w = db.semanas.find((x) => sem.has(x.id) && x.fecha_inicio === lunes), ses = db.sesiones.filter((x) => x.semana_id === w.id && (x.tipo || 'fuerza') === 'fuerza').sort((x, y) => x.orden - y.orden).at(-1);
      ses.completada = false; ses.fecha_realizada = null;
      const qs = db.sesion_ejercicios.filter((q) => q.sesion_id === ses.id).sort((x, y) => x.orden - y.orden);
      db.series = db.series.filter((x) => !qs.some((q) => q.id === x.sesion_ejercicio_id));
      const pon = (q, dias, est) => { const f = iso(new Date(Date.now() - dias * 864e5)), id = crypto.randomUUID(); db.archivos.push({ ...v, id, ejercicio_id: q.ejercicio_id, sesion_ejercicio_id: null, fecha: f, creado_en: `${f}T10:00:00.000Z` }); db.video_revisiones.push({ archivo_id: id, atleta_id: a.id, estado: est }); };
      pon(qs[0], 6, 'igual'); pon(qs[1], 5, 'corregido');
      localStorage.setItem('fbe-demo-v2', JSON.stringify(db));
      const n = (q) => db.ejercicios.find((e) => e.id === q.ejercicio_id).nombre;
      return { id: ses.id, mal: n(qs[0]), bien: n(qs[1]) };
    });
    await p.evaluate((id) => { location.hash = `#sesion/${id}`; }, s.id); await p.reload(); await p.locator('nav.tabs').waitFor({ timeout: 20000, state: 'attached' }); await cerrar();
    if (!(await p.locator('.portada-sesion').waitFor({ timeout: 6000 }).then(() => true, () => false))) { await cerrar(); await p.locator('.hero-dia').getByRole('button', { name: /^Empezar/ }).first().click(); }
    const linea = p.locator('.que-grabar').first(); await linea.waitFor({ timeout: 15000 });
    const tl = await linea.innerText();
    check(tl.includes(s.mal) && !tl.includes(s.bien), `antes de empezar, qué grabar hoy (${tl.trim().slice(0, 80)})`);
    await limpio(p, 'portada de la sesión', '.que-grabar');
    await p.locator('.portada-empezar .btn').click();
    const dentro = p.locator('.ejercicio .que-grabar').first(); await dentro.waitFor({ timeout: 15000 });
    check(/quedaba algo por corregir/.test(await dentro.innerText()), 'y en el ejercicio, por qué');
    // Equipo
    await p.evaluate(() => { location.hash = '#hoy'; }); await p.reload(); await p.locator('nav.tabs').waitFor({ timeout: 20000 }); await p.waitForTimeout(1500); await cerrar();
    await p.evaluate(() => { location.hash = '#equipo'; }); await p.locator('.muro article.post, .entrar-equipo').first().waitFor({ timeout: 15000 });
    if (await p.getByRole('button', { name: 'Leer las normas' }).count()) {
      await p.getByRole('button', { name: 'Leer las normas' }).click(); await p.locator('[role=dialog]').last().getByRole('button', { name: 'He leído las normas' }).click();
      await p.getByRole('button', { name: 'Sí, quiero entrar' }).click(); await p.locator('.muro article.post').first().waitFor({ timeout: 15000 }); await p.waitForTimeout(1500);   // (la demo se guarda un momento después)
    }
    await p.evaluate(() => { localStorage.removeItem('fbe-rend-v1'); localStorage.setItem('fbe-demo-retraso', '250'); });
    await p.evaluate(() => { location.hash = '#hoy'; }); await p.reload(); await p.locator('nav.tabs').waitFor({ timeout: 20000 }); await p.waitForTimeout(2500); await cerrar();
    await p.evaluate(() => {
      window.__orden = [];
      const mirar = () => { for (const [k, sel] of [['muro', '.muro article.post'], ['lo demás', '[data-plegable-eq]']]) if (!window.__orden.includes(k) && document.querySelector(sel)) window.__orden.push(k); };
      new MutationObserver(mirar).observe(document.body, { childList: true, subtree: true });
      location.hash = '#equipo';
    });
    await p.locator('.muro article.post').first().waitFor({ timeout: 20000 });
    await p.locator('[data-plegable-eq="semana"]').waitFor({ state: 'attached', timeout: 15000 });
    await p.evaluate(() => { localStorage.removeItem('fbe-demo-retraso'); window.dispatchEvent(new Event('pagehide')); });
    const eq = await p.evaluate(() => ({ orden: window.__orden.join(', '), medido: JSON.parse(localStorage.getItem('fbe-rend-v1') || '{}').datos?.['pantalla:equipo-muro']?.n || 0 }));
    check(eq.orden === 'muro, lo demás' && eq.medido >= 1, `en Equipo, primero el muro y después lo demás (${eq.orden}; medido ${eq.medido})`);
    await ctx.close();
  }
  check(!errores.length, `las cuatro de enero, sin errores, sin desbordes y accesibles${errores.length ? `: ${[...new Set(errores)].slice(0, 6).join(' /// ')}` : ''}`);
}
