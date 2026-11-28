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

  // ---------- (486) Tras un mes o más sin abrir, «Cuánto tiempo, Ana»; (487) el día que se cumple un año, su ficha y «Ver tu año»
  {
    const { ctx, p } = await abrir({}, () => { try { localStorage.setItem('fbe-probar-bienvenida', '1'); } catch { /* */ } });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Ana López/ }).click();
    await p.locator('[data-bv]').waitFor({ timeout: 20000 });
    await p.locator('.bdia-empezar:not([disabled])').waitFor({ timeout: 15000 });
    await p.getByRole('button', { name: 'Ver mi día' }).click();
    await p.locator('[data-bv]').waitFor({ state: 'detached' });
    const alta = await p.evaluate(() => { for (const k of Object.keys(localStorage)) { const m = /"email":"ana@fbe\.demo","estado":"activo","fecha_alta":"(\d{4}-\d\d-\d\d)"/.exec(localStorage.getItem(k) || ''); if (m) return m[1]; } return null; });
    // la última vez que vio la bienvenida en este móvil fue hace 40 días
    await p.evaluate(() => { const d = new Date(Date.now() - 40 * 864e5).toISOString().slice(0, 10); Object.keys(localStorage).filter((k) => /^fbe-bienvenida-[0-9a-f-]{20,}$/.test(k)).forEach((k) => localStorage.setItem(k, d)); });
    await p.reload();
    await p.locator('[data-bv]').waitFor({ timeout: 20000 });
    await p.locator('.bdia-empezar:not([disabled])').waitFor({ timeout: 15000 });
    const t = await p.evaluate(() => ({ h1: document.querySelector('#bdia-titulo')?.textContent, m: document.querySelector('#bdia-mensaje')?.textContent, img: !!document.querySelector('img.ini-tiempo'), cifras: document.querySelectorAll('.bdia-cifras > *, .ini-semana, .ini-doce').length, sobre: document.querySelector('.bdia-sesion:not(.ini-record) .bdia-sobre')?.textContent }));
    check(t.h1 === 'Cuánto tiempo, Ana' && t.m === 'Qué bien verte de vuelta. Tu plan te espera donde lo dejaste.' && t.img && t.cifras === 0 && t.sobre === 'Te espera',
      `(486) tras un mes o más sin abrir: «Cuánto tiempo, Ana», su dibujo, lo que le espera y ninguna cifra (${JSON.stringify(t)})`);
    await revisar(p, 'cuánto tiempo');
    await p.getByRole('button', { name: 'Ver mi día' }).click();
    await p.locator('[data-bv]').waitFor({ state: 'detached' });
    // un año después de su alta
    check(!!alta, `la fecha de alta de Ana en la demo (${alta})`);
    if (alta) {
      const [a, m, d] = alta.split('-').map(Number);
      await p.clock.setFixedTime(new Date(a + 1, m - 1, d, 10, 30));
      await p.evaluate(() => { Object.keys(localStorage).filter((k) => /^fbe-bienvenida-[0-9a-f-]{20,}$/.test(k)).forEach((k) => localStorage.removeItem(k)); });
      await p.reload();
      await p.locator('[data-bv]').waitFor({ timeout: 20000 });
      await p.locator('.bdia-empezar:not([disabled])').waitFor({ timeout: 15000 });
      const an = await p.evaluate(() => ({ t: document.querySelector('.ini-anio strong')?.textContent, b: document.querySelector('.ini-anio-b')?.textContent.trim() }));
      check(an.t === 'Hoy hace un año que entrenas con FBE.' && an.b === 'Ver tu año', `(487) el día que se cumple un año: su ficha dorada y «Ver tu año» (${JSON.stringify(an)})`);
      await revisar(p, 'un año en FBE');
      await p.getByRole('button', { name: 'Ver tu año' }).click();
      const llega = await p.waitForFunction(() => { const el = document.getElementById('perfil-anio-t'); if (!el) return false; const r = el.getBoundingClientRect(); return r.top >= 0 && r.top < window.innerHeight; }, null, { timeout: 10000 }).then(() => true).catch(() => false);
      check(llega && await p.locator('[data-bv]').count() === 0, '«Ver tu año» cierra la bienvenida y lleva a «Tu año», en tu perfil');
    }
    await ctx.close();
  }

  // ---------- (484) Volver donde estabas: la misma pestaña y el mismo punto si se abre antes de 15 minutos; (483) con un
  // enlace, a su sitio (también si antes hay que pasar por la puerta)
  {
    // (con «&tarde» en la dirección, antes de que arranque la app pasan 16 minutos desde que se dejó)
    const { ctx, p } = await abrir({}, () => { try { localStorage.setItem('fbe-probar-donde', '1'); if (/[?&]tarde/.test(location.search)) { const d = JSON.parse(localStorage.getItem('fbe-donde') || 'null'); if (d) { d.t -= 16 * 60000; localStorage.setItem('fbe-donde', JSON.stringify(d)); } } } catch { /* */ } });
    await p.goto(`${base}/?demo#progreso`);
    await p.getByRole('button', { name: /Ana López/ }).click();
    await p.locator('nav.tabs').waitFor({ timeout: 20000 });
    await p.waitForTimeout(600);
    check(await p.locator('.tab[aria-current="page"]', { hasText: 'Progreso' }).count() === 1, '(483) con un enlace a una pestaña y sin haber entrado: tras la puerta, a su sitio (Progreso)');
    await p.locator('.tab', { hasText: 'Semana' }).click();
    await p.waitForTimeout(700);
    await p.evaluate(() => window.scrollTo(0, 420));
    await p.waitForTimeout(200);
    const dejado = await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return { y: Math.round(window.scrollY), d: JSON.parse(localStorage.getItem('fbe-donde') || 'null') }; });
    check(dejado.d?.tab === 'semana' && Math.abs(dejado.d.y - dejado.y) <= 2 && dejado.y > 100 && Object.keys(dejado.d).sort().join() === 'de,t,tab,y' && /^[\w-]{1,8}$/.test(dejado.d.de), `(484) al dejar la app se apunta la pestaña, la altura, la hora y de qué cuenta es (el final de su identificador), y nada más (${JSON.stringify(dejado.d)})`);
    // se abre de nuevo, sin dirección (como la app instalada): donde estaba
    await p.goto(`${base}/?demo`);
    await p.locator('nav.tabs').waitFor({ timeout: 20000 });
    await p.waitForFunction((y) => Math.abs(window.scrollY - y) <= 4, dejado.y, { timeout: 6000 }).catch(() => {});
    const vuelta = await p.evaluate(() => ({ tab: document.querySelector('.tab[aria-current="page"]')?.textContent.trim(), y: Math.round(window.scrollY) }));
    check(/Semana/.test(vuelta.tab || '') && Math.abs(vuelta.y - dejado.y) <= 4, `(484) al abrirla antes de 15 minutos: la misma pestaña y el mismo punto (${JSON.stringify(vuelta)})`);
    // pasados 15 minutos, en Hoy y arriba
    await p.goto(`${base}/?demo&tarde`);
    await p.locator('nav.tabs').waitFor({ timeout: 20000 });
    await p.waitForTimeout(900);
    const tarde = await p.evaluate(() => ({ tab: document.querySelector('.tab[aria-current="page"]')?.textContent.trim(), y: Math.round(window.scrollY) }));
    check(/Hoy/.test(tarde.tab || '') && tarde.y === 0, `pasados 15 minutos, en Hoy y arriba (${JSON.stringify(tarde)})`);
    // y de un atajo o de un aviso, a lo que iba (no donde estaba)
    // (en Hoy, a Ana le sale la hoja de sus medallas nuevas encima de la barra: se cambia de pestaña por la dirección)
    await p.evaluate(() => { location.hash = '#semana'; });
    await p.locator('.tab[aria-current="page"]', { hasText: 'Semana' }).waitFor({ timeout: 8000 });
    await p.waitForTimeout(300);
    await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await p.goto(`${base}/?demo&v=3#mensajes`);
    await p.locator('nav.tabs').waitFor({ timeout: 20000 });
    await p.waitForTimeout(700);
    check(await p.locator('.tab[aria-current="page"]', { hasText: 'Mensajes' }).count() === 1, 'de un aviso o de un enlace, a lo que iba (Mensajes), no donde estaba');
    await p.evaluate(() => { location.hash = '#hoy'; });
    await p.locator('.banda-demo').waitFor({ timeout: 8000 });
    // al cerrar sesión, se olvida
    await p.evaluate(() => [...document.querySelectorAll('.banda-demo button')].find((b) => b.textContent === 'Cambiar de cuenta')?.click());
    await p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor({ timeout: 15000 });
    check(await p.evaluate(() => localStorage.getItem('fbe-donde')) === null, 'y al cerrar sesión, este móvil lo olvida');
    await ctx.close();
  }

  check(errores.length === 0, errores.length ? `la primera vez, sin errores: ${errores.slice(0, 6).join(' || ')}` : 'la primera vez, sin errores');
}
