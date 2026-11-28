// v0.295 (belleza 471 a 477): la primera vez. En la demo, en un iPhone de Playwright. Lo llama e2e.test.mjs.
//   · las pantallas de la primera vez van en su trozo; el dibujo, a sangre; «Saltar», con 44 px de toque;
//   · los pasos se pasan con el dedo (con rebote en el primero) y cada paso entra por tiempos, sin opacidad;
//   · al acabar (con sesión hoy), «Tu primera sesión te espera»: su ficha, «Empezar …» y «Ver mi día»;
//   · 360 px en oscuro, sin fallos de accesibilidad ni desbordes.
import { createRequire } from 'node:module';
import { devices } from 'playwright';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarPrimera({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  async function abrir(opts = {}, antes = null) {
    const ctx = await navegador.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, locale: 'es-ES', bypassCSP: true, ...opts });
    if (antes) await ctx.addInitScript(antes);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    return { ctx, p };
  }
  const quieta = (p) => p.evaluate(() => Promise.race([
    Promise.all(document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
    new Promise((r) => setTimeout(r, 1500)),
  ]));
  async function revisar(p, paso) {
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    await quieta(p);
    // (el texto de cada paso no se monta sobre los puntos ni los botones)
    const pisa = await p.evaluate(() => { const c = document.querySelector('.prm .prm-cuerpo'); const pie = document.querySelector('.prm .bienvenida-pie'); if (!c || !pie) return 0; const fin = Math.max(...[...c.children].map((el) => el.getBoundingClientRect().bottom)); return Math.round(fin - pie.getBoundingClientRect().top); });
    if (pisa > 1) errores.push(`${paso}: el paso se monta sobre el pie (${pisa} px)`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' ; ')}`);
  }
  const dedo = async (ctx, p, x0, x1, y = 520, pasos = 8) => {
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
    for (let i = 1; i <= pasos; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / pasos, y }] }); await p.waitForTimeout(20); }
    return cdp;
  };

  // ---------- FBE Esencial: Marina entra por primera vez
  {
    const { ctx, p } = await abrir();
    await p.goto(`${base}/?demo=esencial`);
    await p.getByRole('button', { name: /Marina Ortega/ }).click();
    const bv = p.getByRole('dialog', { name: 'Bienvenida a FBE Esencial' });
    await bv.waitFor({ timeout: 20000 });
    await p.evaluate(() => { window.__entra = []; document.addEventListener('animationstart', (e) => { if (/^prm-entra/.test(e.animationName)) window.__entra.push(e.animationName); }); });
    await quieta(p);
    const d = await p.evaluate(() => {
      const img = document.querySelector('.prm .prm-sangre img')?.getBoundingClientRect(); const s = document.querySelector('.prm-saltar')?.getBoundingClientRect();
      return { prm: !!document.querySelector('.bienvenida.prm[data-sin-deslizar]'), img: img ? [Math.round(img.left), Math.round(img.top), Math.round(img.right)] : null, saltar: s ? [Math.round(s.width), Math.round(s.height)] : null,
        marco: getComputedStyle(document.querySelector('.prm .bienvenida-dibujo')).backgroundColor, trozo: [...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => /PrimeraVez/.test(l.href)) };
    });
    check(d.prm && d.img && d.img[0] <= 0 && d.img[1] <= 0 && d.img[2] >= 390 && /rgba\(0, 0, 0, 0\)|transparent/.test(d.marco), `(472) el dibujo, a sangre: de borde a borde y hasta arriba, sin marco (${JSON.stringify(d.img)})`);
    check(d.saltar && d.saltar[0] >= 44 && d.saltar[1] >= 44, `(475) «Saltar», con 44 px de toque (${d.saltar?.join(' × ')})`);
    check(d.trozo, 'las pantallas de la primera vez, con sus estilos en su trozo');
    await revisar(p, 'la primera vez (FBE Esencial), paso 1');
    // (473) con el dedo: en el primero, hacia la derecha cede y vuelve; hacia la izquierda, pasa al siguiente
    let cdp = await dedo(ctx, p, 120, 300);
    const cede = await p.evaluate(() => document.querySelector('.prm .prm-cuerpo').style.transform);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(450);
    const vuelve = await p.evaluate(() => ({ t: document.querySelector('.prm .prm-cuerpo').style.transform, h2: document.querySelector('.prm h2').textContent }));
    const px = Number(/translateX\((-?\d+)px\)/.exec(cede)?.[1] || 0);
    check(px > 20 && px < 80 && vuelve.t === '' && /^Hola, Marina/.test(vuelve.h2), `(473) en el primer paso, tirar hacia atrás cede un poco (${px} px de 180) y vuelve a su sitio`);
    cdp = await dedo(ctx, p, 320, 120);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(250);
    const paso2 = await p.evaluate(() => ({ h2: document.querySelector('.prm h2').textContent, punto: [...document.querySelectorAll('.bienvenida-puntos span')].findIndex((s) => s.classList.contains('actual')), entra: [...new Set(window.__entra)], opaco: [...document.querySelectorAll('.prm .prm-cuerpo > *')].every((el) => getComputedStyle(el).opacity === '1') }));
    check(paso2.h2 !== vuelve.h2 && paso2.punto === 1, `(473) con el dedo hacia la izquierda, el paso siguiente («${paso2.h2}»)`);
    check(paso2.entra.includes('prm-entra') && paso2.opaco, '(474) el paso entra por tiempos, desplazándose (nunca por opacidad)');
    await p.evaluate(() => { window.__entra = []; });
    cdp = await dedo(ctx, p, 120, 320);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(250);
    const atras = await p.evaluate(() => ({ h2: document.querySelector('.prm h2').textContent, entra: [...new Set(window.__entra)] }));
    check(/^Hola, Marina/.test(atras.h2) && atras.entra.includes('prm-entra-atras'), 'y hacia la derecha, el anterior, que entra por el otro lado');
    // con los botones, hasta el final: el botón pasa de «Siguiente» a «Empezar»
    let pasos = 0;
    while (await bv.getByRole('button', { name: 'Siguiente' }).count() && pasos < 8) { await bv.getByRole('button', { name: 'Siguiente' }).click(); pasos++; await quieta(p); if (pasos === 1) await revisar(p, 'la primera vez (FBE Esencial), paso 2'); }
    check(pasos >= 2 && await bv.getByRole('button', { name: 'Empezar' }).count() === 1, `en el último paso, «Empezar» (${pasos + 1} pasos)`);
    await revisar(p, 'la primera vez (FBE Esencial), último paso');
    await bv.getByRole('button', { name: 'Empezar' }).click();
    await bv.waitFor({ state: 'detached' });
    check(await p.getByRole('dialog', { name: 'Tu primera sesión te espera' }).count() === 0, 'en FBE Esencial (antes va su cuestionario), sin «Tu primera sesión te espera»');
    await ctx.close();
  }

  // ---------- FBE Equipo: «Tu primera sesión te espera» (con Ana, que hoy entrena: la prueba la pide)
  {
    const { ctx, p } = await abrir({}, () => { try { localStorage.setItem('fbe-probar-primera', '1'); } catch { /* */ } });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Ana López/ }).click();
    const d = p.getByRole('dialog', { name: 'Tu primera sesión te espera' });
    await d.waitFor({ timeout: 20000 });
    const f = await p.evaluate(() => ({ t: document.querySelector('.prm-sesion-t')?.textContent, m: document.querySelector('.prm-sesion-m')?.textContent || '', arte: !!document.querySelector('.prm-sesion svg.prm-arte'), botones: [...document.querySelectorAll('.prm-fin .bienvenida-pie button')].map((b) => b.textContent.trim()) }));
    check(!!f.t && f.arte && f.botones[0] === `Empezar ${f.t}` && f.botones[1] === 'Ver mi día', `(476) al acabar: «Tu primera sesión te espera», con la ficha de la sesión («${f.t}»${f.m ? `, ${f.m}` : ''}), «Empezar ${f.t}» y «Ver mi día»`);
    await p.waitForTimeout(2800);
    await revisar(p, 'tu primera sesión te espera');
    await d.getByRole('button', { name: 'Ver mi día' }).click();
    await d.waitFor({ state: 'detached' });
    check(await p.locator('.hero-dia').count() === 1 && !(await p.evaluate(() => !!document.querySelector('.confeti-lienzo'))), '«Ver mi día» la cierra y deja Hoy (sin restos del confeti)');
    await ctx.close();
  }
  {
    const { ctx, p } = await abrir({ viewport: { width: 360, height: 640 }, colorScheme: 'dark', reducedMotion: 'reduce' }, () => { try { localStorage.setItem('fbe-probar-primera', '1'); } catch { /* */ } });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Ana López/ }).click();
    const d = p.getByRole('dialog', { name: 'Tu primera sesión te espera' });
    await d.waitFor({ timeout: 20000 });
    await revisar(p, 'tu primera sesión te espera, a 360 px, en oscuro y sin movimiento');
    const titulo = await p.locator('.prm-sesion-t').textContent();
    await d.getByRole('button', { name: `Empezar ${titulo}` }).click();
    await d.waitFor({ state: 'detached' });
    check(await p.locator('.portada-sesion, .sesion').first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false), `«Empezar ${titulo}» lleva a la sesión`);
    await ctx.close();
  }
  // ---------- a 360 × 640 y en oscuro, las pantallas de FBE Esencial caben (el texto no se monta sobre los botones)
  {
    const { ctx, p } = await abrir({ viewport: { width: 360, height: 640 }, colorScheme: 'dark' });
    await p.goto(`${base}/?demo=esencial`);
    await p.getByRole('button', { name: /Marina Ortega/ }).click();
    const bv = p.getByRole('dialog', { name: 'Bienvenida a FBE Esencial' });
    await bv.waitFor({ timeout: 20000 });
    for (let i = 0; i < 6; i++) {
      await revisar(p, `la primera vez a 360 × 640, paso ${i + 1}`);
      const sig = bv.getByRole('button', { name: 'Siguiente' });
      if (await sig.count()) await sig.click(); else break;
    }
    await ctx.close();
  }

  check(errores.length === 0, errores.length ? `la primera vez, sin errores: ${errores.slice(0, 6).join(' || ')}` : 'la primera vez, sin errores');
}
