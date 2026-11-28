// v0.294 (belleza 451 a 470): la puerta. En la demo, en un iPhone de Playwright. Lo llama e2e.test.mjs.
//   · la noche a toda pantalla, la marca de cada app, la cinta «Demo» y cada persona en su ficha;
//   · los campos con su icono y la etiqueta que sube; el ojo; si la contraseña no es, tiembla y lo escrito se queda;
//   · al entrar, la noche se queda (el telón) y la hoja baja; nada queda puesto después;
//   · «He olvidado mi contraseña»: el dibujo y «Reenviar el enlace» con su cuenta atrás;
//   · con la sesión caducada: «Vuelve a entrar», el email puesto y el cursor en la contraseña; al cerrar sesión, se olvida;
//   · activar la cuenta: los tres tramos, el código que se pone solo en su forma, su ✓, «Hola, Marta» y los diez puntos;
//   · 360 px en oscuro, sin fallos de accesibilidad ni desbordes.
import { createRequire } from 'node:module';
import { devices } from 'playwright';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function probarPuerta({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  async function abrir(opts = {}, antes = null) {
    const ctx = await navegador.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, locale: 'es-ES', bypassCSP: true, ...opts });
    if (antes) await ctx.addInitScript(antes);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
    return { ctx, p };
  }
  async function revisar(p, paso) {
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    await p.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 1500)),
    ]));
    const repetidos = await p.evaluate(() => { const v = new Map(); document.querySelectorAll('[id]').forEach((el) => v.set(el.id, (v.get(el.id) || 0) + 1)); return [...v].filter(([, n]) => n > 1).map(([id]) => id); });
    if (repetidos.length) errores.push(`${paso}: identificadores repetidos: ${repetidos.join(', ')}`);
    const sinFin = await p.evaluate(() => document.getAnimations().filter((a) => a.effect?.getTiming().iterations === Infinity && a.effect?.target?.closest?.('.pta-noche')).map((a) => a.animationName || a.constructor.name));
    if (sinFin.length) errores.push(`${paso}: en la puerta hay algo que se mueve sin parar: ${sinFin.join(', ')}`);
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: AXE });
    const axe = await p.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      rules: { region: { enabled: false } },
    })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    if (axe.length) errores.push(`${paso}: accesibilidad: ${axe.join(' ; ')}`);
  }

  // ---------- FBE Equipo: la puerta de la demo
  {
    const { ctx, p } = await abrir();
    await p.goto(`${base}/?demo`);
    await p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor({ timeout: 20000 });
    const d = await p.evaluate(() => {
      const fondo = document.querySelector('img.pta-fondo'); const caja = document.querySelector('.pta-noche .acceso-caja');
      const rf = fondo?.getBoundingClientRect(); const rc = caja?.getBoundingClientRect();
      return { noche: !!document.querySelector('.app.pta-noche[data-acc="entrar"]'), fondo: rf ? [Math.round(rf.width), Math.round(rf.height)] : null, arriba: rc ? Math.round(rc.top) : -1,
        marca: document.querySelector('.pta-marca')?.textContent.trim(), cinta: document.querySelector('.pta-cinta')?.textContent.trim(),
        personas: document.querySelectorAll('button.persona.pta-persona').length, papeles: [...document.querySelectorAll('.pta-papel')].map((el) => el.textContent), ana: document.querySelector('button.persona')?.textContent || '' };
    });
    check(d.noche && d.fondo && d.fondo[0] >= 390 && d.fondo[1] >= 844 && d.arriba > 200, `(451) la noche, a toda pantalla, y el formulario abajo (el dibujo ${d.fondo?.join(' × ')}, la hoja desde ${d.arriba} px)`);
    check(d.marca === 'FBE Equipo', '(453) la marca, sobre el cielo: «FBE Equipo»');
    check(d.cinta === 'Demo' && d.personas === 7 && d.papeles.includes('Coach') && d.papeles.includes('Atleta'), `(463) la demo, presentable: su cinta y cada persona en su ficha, con su papel (${d.personas} fichas)`);
    // (454) los campos, con su icono y la etiqueta que sube
    const etq = () => p.evaluate(() => { const e = document.querySelector('#acc-email ~ .pta-etq'); const m = new DOMMatrixReadOnly(getComputedStyle(e).transform); return { escala: Math.round(m.a * 100) / 100, hay: !!document.querySelector('#acc-email')?.closest('.pta-marco')?.querySelector('.pta-ico svg') }; });
    const antes = await etq();
    await p.locator('#acc-email').fill('ana@fbe.demo');
    await p.waitForTimeout(250);
    const despues = await etq();
    check(antes.hay && antes.escala === 1 && despues.escala < 0.8 && await p.getByLabel('Email').count() === 1, `(454) los campos, con su icono, y la etiqueta sube al escribir (de ${antes.escala} a ${despues.escala})`);
    // (458) el ojo
    await p.locator('#acc-pass').fill('no-es-esta');
    await p.getByRole('button', { name: 'Mostrar la contraseña' }).click();
    check(await p.locator('#acc-pass').getAttribute('type') === 'text' && await p.locator('.pta-ojo.pta-ojo-vivo').count() === 1, '(458) el ojo enseña la contraseña, con su gesto');
    await p.getByRole('button', { name: 'Ocultar la contraseña' }).click();
    // (457) si la contraseña no es: tiembla, lo dice y lo escrito se queda
    await p.evaluate(() => { window.__tiembla = 0; document.addEventListener('animationstart', (e) => { if (e.animationName === 'pta-tiembla') window.__tiembla++; }); });
    await p.getByRole('button', { name: 'Entrar', exact: true }).click();
    await p.locator('.error', { hasText: 'Email o contraseña incorrectos.' }).waitFor({ timeout: 8000 });
    await p.waitForTimeout(300);
    const mal = await p.evaluate(() => ({ tiembla: window.__tiembla, valor: document.querySelector('#acc-pass').value, foco: document.activeElement?.id, email: document.querySelector('#acc-email').value }));
    check(mal.tiembla >= 1 && mal.valor === 'no-es-esta' && mal.email === 'ana@fbe.demo' && mal.foco === 'acc-pass', `(457) si la contraseña no es: el campo tiembla, lo dice claro, lo escrito se queda y el cursor vuelve a ella (${JSON.stringify(mal)})`);
    await revisar(p, 'la puerta de FBE Equipo');
    // (456) al entrar: la noche se queda, la hoja baja y después no queda nada puesto
    await p.evaluate(() => {
      window.__telon = { visto: false, hoja: false, marca: false, ids: 0 };
      new MutationObserver(() => { const t = document.querySelector('.pta-telon'); if (t) { window.__telon.visto = true; const h = t.querySelector('.pta-baja'); if (h) { window.__telon.hoja = true; window.__telon.ids += h.querySelectorAll('[id]').length; if (h.querySelector('.pta-entrar.pta-hecho svg')) window.__telon.marca = true; } } }).observe(document.body, { childList: true, subtree: true });
    });
    await p.locator('#acc-pass').fill('demo');
    await p.getByRole('button', { name: 'Entrar', exact: true }).click();
    await p.locator('nav.tabs').waitFor({ timeout: 20000 });
    await p.waitForFunction(() => !document.querySelector('.pta-telon'), null, { timeout: 8000 }).catch(() => {});
    const tel = await p.evaluate(() => ({ ...window.__telon, queda: !!document.querySelector('.pta-telon, .pta-cae') }));
    check(tel.visto && tel.hoja && tel.marca && tel.ids === 0 && !tel.queda, `(456) al entrar, la noche se queda hasta que hay algo pintado, la hoja baja con «Entrar» en ✓ y luego no queda nada puesto (${JSON.stringify(tel)})`);
    await ctx.close();
  }

  // ---------- «He olvidado mi contraseña» y la sesión caducada
  {
    const { ctx, p } = await abrir({}, () => { try { if (!sessionStorage.getItem('puesto')) { localStorage.setItem('fbe-ultimo-email', 'ana@fbe.demo'); localStorage.setItem('fbe-ultimo-nombre', 'Ana'); sessionStorage.setItem('puesto', '1'); } } catch { /* */ } });
    await p.goto(`${base}/?demo`);
    await p.getByRole('heading', { name: 'Vuelve a entrar' }).waitFor({ timeout: 20000 });
    await p.waitForTimeout(200);
    const v = await p.evaluate(() => ({ quien: document.querySelector('.pta-quien')?.textContent.trim(), email: document.querySelector('#acc-email').value, foco: document.activeElement?.id }));
    check(v.quien === 'AAna' && v.email === 'ana@fbe.demo' && v.foco === 'acc-pass', `(455 y 464) con la sesión caducada: «Vuelve a entrar», tu nombre, tu email ya puesto y el cursor en la contraseña (${JSON.stringify(v)})`);
    await revisar(p, 'vuelve a entrar');
    await p.getByRole('button', { name: 'He olvidado mi contraseña' }).click();
    await p.getByRole('heading', { name: 'Recupera tu contraseña' }).waitFor();
    check(await p.locator('#rec-email').inputValue() === 'ana@fbe.demo', 'al recuperar la contraseña, el email ya va puesto');
    await p.getByRole('button', { name: 'Enviar enlace' }).click();
    await p.getByRole('heading', { name: 'Revisa tu correo' }).waitFor();
    await p.getByRole('button', { name: 'Reenviar el enlace' }).click();
    await p.locator('.pta-reenviar.pta-espera').waitFor({ timeout: 5000 });
    const r = await p.evaluate(() => ({ dibujo: !!document.querySelector('img.pta-dibujo'), boton: document.querySelector('.pta-reenviar').textContent.trim(), apagado: document.querySelector('.pta-reenviar').disabled, dicho: !!document.querySelector('[role="status"]')?.textContent.includes('Te lo hemos vuelto a enviar.'), aQuien: document.querySelector('.pta-a-quien')?.textContent }));
    check(r.dibujo && /^Reenviar el enlace \((60|59) s\)$/.test(r.boton) && r.apagado && r.dicho && r.aQuien === 'ana@fbe.demo', `(459) «Revisa tu correo»: su dibujo, a quién se ha mandado y «Reenviar el enlace» con su cuenta atrás (${r.boton})`);
    await revisar(p, 'revisa tu correo');
    // entrar y cerrar sesión: se olvida quién entró
    await p.getByRole('button', { name: 'Volver' }).click();
    await p.locator('#acc-pass').fill('demo');
    await p.getByRole('button', { name: 'Entrar', exact: true }).click();
    await p.locator('nav.tabs').waitFor({ timeout: 20000 });
    await p.evaluate(() => { window.__cae = false; new MutationObserver(() => { if (document.querySelector('.pta-cae')) window.__cae = true; }).observe(document.body, { childList: true }); });
    // (a Ana le sale la hoja de sus medallas nuevas encima: el botón de la banda de la demo se toca por debajo)
    await p.getByRole('button', { name: 'Cambiar de cuenta' }).first().waitFor();
    await p.evaluate(() => [...document.querySelectorAll('.banda-demo button')].find((b) => b.textContent === 'Cambiar de cuenta')?.click());
    await p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor({ timeout: 15000 });
    await p.waitForFunction(() => !document.querySelector('.pta-cae'), null, { timeout: 8000 }).catch(() => {});
    const s = await p.evaluate(() => ({ cae: window.__cae, queda: !!document.querySelector('.pta-cae'), email: localStorage.getItem('fbe-ultimo-email'), nombre: localStorage.getItem('fbe-ultimo-nombre') }));
    check(s.cae && !s.queda && s.email === null && s.nombre === null, `(465) al cerrar sesión, la noche cae y vuelve la puerta; y este móvil olvida quién entró (${JSON.stringify(s)})`);
    await ctx.close();
  }

  // ---------- Activar la cuenta (Marta), a 360 px y en oscuro
  {
    const { ctx, p } = await abrir({ viewport: { width: 360, height: 740 }, colorScheme: 'dark' });
    await p.goto(`${base}/?demo`);
    await p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor({ timeout: 20000 });
    await revisar(p, 'la puerta, a 360 px y en oscuro');
    await p.getByRole('button', { name: /Marta Gil/ }).click();
    await p.getByRole('heading', { name: 'Activa tu cuenta' }).waitFor();
    const pasos = () => p.evaluate(() => ({ si: document.querySelectorAll('.pta-paso-si').length, textos: [...document.querySelectorAll('.pta-paso-t')].map((el) => el.textContent).join(' · '), vale: !!document.querySelector('.pta-codigo[data-vale] .pta-vale svg'), gimnasio: !!document.querySelector('.app.pta-noche[data-acc="activar"] img.pta-fondo') }));
    const p0 = await pasos();
    check(p0.textos === 'Código · Contraseña · Listo' && p0.si === 1 && p0.vale && p0.gimnasio, `(466 y 468) al activar: la puerta del gimnasio, los tres tramos (${p0.textos}) y el código de la demo, con su ✓ (${p0.si} de 3)`);
    await p.locator('#act-codigo').fill('');
    await p.locator('#act-codigo').pressSequentially('fbemarta7k3pq', { delay: 5 });
    check(await p.locator('#act-codigo').inputValue() === 'FBE-MARTA-7K3PQ' && (await pasos()).vale, '(466) el código se pone solo en su forma al escribirlo (mayúsculas y guiones) y, al completarlo, su ✓');
    await p.locator('#act-codigo').fill('fbe marta');
    check(await p.locator('#act-codigo').inputValue() === 'FBE-MARTA' && !(await pasos()).vale && (await pasos()).si === 0, 'a medias, sin ✓ y sin tramos');
    await p.locator('#act-codigo').fill('FBE-MARTA-7K3PQ');
    await p.getByLabel('Tu nombre').fill('Marta Gil');
    await p.getByLabel('Email').fill('marta@correo.test');
    await p.waitForTimeout(150);
    check((await p.locator('.pta-hola').textContent().catch(() => '')) === 'Hola, Marta', '(467) «Hola, Marta»: en cuanto el código vale y has escrito tu nombre');
    await p.getByLabel('Crea una contraseña').fill('1234567');
    const d7 = await p.evaluate(() => ({ si: document.querySelectorAll('.pta-punto-si').length, ok: !!document.querySelector('.pta-diez[data-ok]') }));
    await p.getByLabel('Crea una contraseña').fill('una-clave-larga');
    const d10 = await p.evaluate(() => ({ si: document.querySelectorAll('.pta-punto-si').length, ok: !!document.querySelector('.pta-diez[data-ok]'), frase: document.querySelector('.pta-requisito')?.textContent }));
    check(d7.si === 7 && !d7.ok && d10.si === 10 && d10.ok && d10.frase === 'Al menos 10 caracteres.', `(460) el requisito de la contraseña se va marcando: ${d7.si} puntos con 7 letras; con 10 o más, los diez y su marca`);
    check((await pasos()).si === 2, '(468) con el código y la cuenta, dos tramos');
    await p.locator('label.casilla input').nth(0).check();
    check((await pasos()).si === 3, 'y con la privacidad aceptada, los tres');
    await revisar(p, 'activar la cuenta, a 360 px y en oscuro');
    await ctx.close();
  }

  // ---------- FBE Esencial: su nombre y su frase; con «reducir movimiento», sin copia de la hoja
  {
    const { ctx, p } = await abrir({ reducedMotion: 'reduce' });
    await p.goto(`${base}/?demo=esencial`);
    await p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor({ timeout: 20000 });
    const e = await p.evaluate(() => ({ marca: document.querySelector('.pta-marca')?.textContent.trim(), lema: document.querySelector('.acceso-caja .lema')?.textContent }));
    check(e.marca === 'FBE Esencial' && e.lema === 'Tu plan de fuerza y el registro de cada serie.', '(453) la puerta de FBE Esencial dice «FBE Esencial» y su frase');
    await p.evaluate(() => { window.__hoja = false; new MutationObserver(() => { if (document.querySelector('.pta-telon .pta-baja')) window.__hoja = true; }).observe(document.body, { childList: true, subtree: true }); });
    await p.getByRole('button', { name: /Tomás Rey/ }).click();
    await p.locator('nav.tabs').waitFor({ timeout: 20000 });
    check(!(await p.evaluate(() => window.__hoja)), 'con «reducir movimiento», la hoja no baja: solo la noche');
    await ctx.close();
  }

  // ---------- En el ordenador, dos mitades
  {
    const { ctx, p } = await abrir({ ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } });
    await p.goto(`${base}/?demo`);
    await p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor({ timeout: 20000 });
    await p.evaluate(() => Promise.race([Promise.all(document.getAnimations().map((x) => x.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 1500))]));
    const m = await p.evaluate(() => { const f = document.querySelector('img.pta-fondo').getBoundingClientRect(); const c = document.querySelector('.acceso-caja').getBoundingClientRect(); return { fondo: Math.round(f.right), caja: Math.round(c.left) }; });
    check(m.fondo <= 641 && m.caja >= 640, `(462) en el ordenador, dos mitades: la noche a un lado (hasta ${m.fondo} px) y el formulario al otro (desde ${m.caja} px)`);
    await revisar(p, 'la puerta, en el ordenador');
    await ctx.close();
  }

  check(errores.length === 0, errores.length ? `la puerta, sin errores: ${errores.slice(0, 6).join(' || ')}` : 'la puerta, sin errores');
}
