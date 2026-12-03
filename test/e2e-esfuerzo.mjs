// (3/12/2026, capítulo de esfuerzo, entrega 1) «Cuánto apretar» en la sesión, en la demo, a tamaño de móvil. Lo llama
// e2e.test.mjs y se puede lanzar suelto (node test/e2e-esfuerzo.mjs, con dist/ ya construido).
//   · Ana (FBE Equipo, RIR 2 pautado): en el teclado del esfuerzo de una serie, el «?» abre «La escala del esfuerzo» (los
//     cuatro escalones, los medios puntos y la pista), con su imagen; en el de los kilos no sale;
//   · en un ejercicio de serie tope y series más ligeras, la app no compara la primera serie con la última;
//   · al límite donde tocaba RIR 2: manda la frase de su coach (una vez por sesión) y la app no añade la suya;
//   · en dominadas (tres series iguales): la primera algo por debajo de lo pautado, «Es normal que la última serie cueste
//     más…»; al límite, «En los ejercicios grandes, deja margen…» (una vez por ejercicio); y en uno que no es grande, antes
//     de la última serie, «El límite, mejor en la última serie…» (una vez por sesión);
//   · en el modo enfoque, el mismo «?» abre la escala por encima;
//   · sin fallos de accesibilidad ni nada que se salga de la pantalla (también en oscuro).
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const ULTIMA = 'Es normal que la última serie cueste más que la primera';
const LIMITE = 'El límite, mejor en la última serie';
const GRANDES = 'En los ejercicios grandes, deja margen';
const NUESTRAS = new RegExp(`${ULTIMA}|${LIMITE}|${GRANDES}`);

export async function probarEsfuerzo({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location()?.url || ''}`); });
  async function revisar(paso) {
    if (process.env.FBE_CAPTURAS) await p.screenshot({ path: `${process.env.FBE_CAPTURAS}/${paso.replace(/[^a-z0-9áéíóúñ]+/gi, '-')}.png` }).catch(() => {});
    const vista = p.viewportSize()?.width || 390;
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > vista) errores.push(`${paso}: la página se desborda en horizontal (${ancho} > ${vista})`);
    const fuera = await p.evaluate((w) => [...document.querySelectorAll('[role=dialog] img, [role=dialog] .btn, [role=dialog] li')]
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
  const teclado = p.locator('.teclado-serie');
  const tostada = (texto) => p.locator('.toast', { hasText: texto });
  // Fuera lo que tape: el descanso, el teclado y la tostada anterior
  const despejar = async () => {
    const t = p.locator('.temporizador');
    if (await t.count()) { await t.getByRole('button', { name: /^(Saltar|Cerrar)$/ }).first().click({ timeout: 4000 }).catch(() => {}); await t.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}); }
    if (await teclado.count()) { await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {}); await teclado.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}); }
    await p.locator('.toast').waitFor({ state: 'detached', timeout: 9000 }).catch(() => {});
  };
  // Apunta una serie de un ejercicio (por su posición) con ese esfuerzo; kilos y repeticiones bajos, para que nunca sea récord
  const apuntar = async (ej, n, rpe) => {
    await despejar();
    const fila = ej.locator(`.serie[data-n="${n}"]`);
    await fila.scrollIntoViewIfNeeded();
    const kg = ej.getByLabel(new RegExp(`^(Kilos|Libras|Lastre)[^·]* de la serie ${n}`));
    if (await kg.count()) await kg.first().fill('5');
    await ej.getByLabel(`Repeticiones de la serie ${n}`).fill('3');
    await ej.getByRole('button', { name: new RegExp(`^RPE de la serie ${n}`) }).click();
    await p.locator('.teclado-serie[data-campo="rpe"]').getByRole('button', { name: String(rpe).replace('.', ','), exact: true }).click();
    const v = String(rpe).replace('.', ',');
    for (let i = 0; i < 40 && !new RegExp(`: ${v}$`).test(await fila.locator('.rpe-boton').getAttribute('aria-label').catch(() => '') || ''); i++) await p.waitForTimeout(100);
    if (await teclado.count()) await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {});
    await ej.getByRole('button', { name: `Marcar la serie ${n} como hecha` }).click();
    await ej.getByRole('button', { name: `Quitar la serie ${n}` }).waitFor({ timeout: 8000 });
  };

  try {
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Ana López/ }).first().click();
    const cod = p.getByLabel('Código', { exact: true });
    await Promise.race([cod.waitFor({ timeout: 8000 }).catch(() => {}), p.locator('nav.tabs').waitFor()]);
    if (await cod.isVisible().catch(() => false)) { await cod.fill('123456'); await p.getByRole('button', { name: 'Entrar' }).click(); }
    await p.locator('nav.tabs').waitFor();
    await p.waitForTimeout(800);
    await cerrarDialogos();
    await p.locator('.tab', { hasText: 'Hoy' }).click();
    await p.locator('.hero-dia').getByRole('button', { name: /Empezar sesión|Continuar sesión/ }).click();
    await p.locator('.portada-sesion, .ejercicio').first().waitFor();
    if (await p.locator('.portada-sesion').count()) await p.locator('.portada-empezar').getByRole('button', { name: 'Empezar', exact: true }).click();
    await p.locator('.ejercicio').first().waitFor();
    if (await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).count()) await p.locator('.preparacion').getByRole('button', { name: 'Ahora no' }).click();
    const pista = p.locator('.pista', { hasText: 'Desliza una serie a la derecha' });
    if (await pista.count()) await pista.getByRole('button', { name: 'Entendido' }).click();
    const ej = (i) => p.locator('.ejercicio').nth(i);
    const abrir = async (i) => {
      await despejar();
      if (!(await ej(i).locator('.serie').count())) { await ej(i).locator('summary, .ejercicio-cab, h3, h2').first().click(); await ej(i).locator('.serie').first().waitFor({ timeout: 8000 }); }
    };

    // ---------------------------------------------------------------- 1. la escala, a mano en el teclado del esfuerzo
    const e0 = ej(0);
    await e0.getByRole('button', { name: /^RPE de la serie 1/ }).click();
    await p.locator('.teclado-serie[data-campo="rpe"]').waitFor();
    const ayuda = teclado.getByRole('button', { name: 'La escala del esfuerzo' });
    check(await ayuda.count() === 1, 'en el teclado del esfuerzo de una serie hay un «?»: «La escala del esfuerzo»');
    await ayuda.click();
    const hoja = p.getByRole('dialog', { name: 'La escala del esfuerzo' });
    await hoja.waitFor();
    const lineas = await hoja.locator('li').allTextContents();
    const textoHoja = await hoja.innerText();
    check(lineas.length === 4 && /^10: no salía otra\.$/.test(lineas[0]) && /^7: tres\.$/.test(lineas[3]) && /medio punto/.test(textoHoja) && /tan rápido como la primera/.test(textoHoja),
      `la escala entera: del 10 («no salía otra») al 7, los medios puntos y la pista de la velocidad (${JSON.stringify(lineas)})`);
    const img = hoja.locator('img').first();
    check(await img.count() === 1 && await img.evaluate((el) => el.decode().then(() => el.naturalWidth > 0, () => false)), 'con su imagen, que carga');
    await revisar('escala-esfuerzo');
    await p.emulateMedia({ colorScheme: 'dark' });
    await revisar('escala-esfuerzo-oscuro');
    await p.emulateMedia({ colorScheme: 'light' });
    await hoja.getByRole('button', { name: 'Cerrar' }).first().click();
    await hoja.waitFor({ state: 'detached' });
    // en los kilos no sale
    const kg1 = e0.getByLabel(/^(Kilos|Libras) de la serie 1/);
    await kg1.click();
    await p.locator('.teclado-serie[data-campo="kg"]').waitFor();
    check(await teclado.getByRole('button', { name: 'La escala del esfuerzo' }).count() === 0, 'y en el teclado de los kilos no sale');

    // ---------------------------------------------------------------- 2. las líneas al apuntar
    // el primero es de serie tope y series más ligeras: ahí las series no se comparan
    await apuntar(e0, 1, 7);
    await p.waitForTimeout(1500);
    check(/−10 %/.test(await e0.innerText()) && await p.locator('.toast', { hasText: NUESTRAS }).count() === 0, 'con una serie tope y las demás más ligeras, la app no compara la primera con la última');
    await apuntar(e0, 2, 10);
    const delCoach = p.locator('.toast', { hasText: /Eso no estaba pautado|Un poco más de lo pautado/ });
    await delCoach.waitFor({ timeout: 8000 });
    await p.waitForTimeout(700);
    check(await p.locator('.toast', { hasText: NUESTRAS }).count() === 0, 'al límite donde tocaba RIR 2 manda la frase de su coach, y la app no añade la suya');
    // dominadas, tres series iguales con RIR 2: la primera, medio punto por debajo
    await abrir(1);
    const nombre1 = (await ej(1).innerText()).split('\n')[0];
    await apuntar(ej(1), 1, 7.5);
    await tostada(ULTIMA).waitFor({ timeout: 8000 });
    check(true, 'la primera serie algo por debajo de lo pautado: «Es normal que la última serie cueste más que la primera…»');
    await revisar('linea-ultima');
    await apuntar(ej(1), 2, 10);
    await tostada(GRANDES).waitFor({ timeout: 8000 });
    check(/Dominadas/.test(nombre1), `en un ejercicio grande (${nombre1}), al límite: «En los ejercicios grandes, deja margen…»`);
    await apuntar(ej(1), 3, 10);
    await p.waitForTimeout(1500);
    check(await p.locator('.toast', { hasText: NUESTRAS }).count() === 0, 'la de los grandes, una vez por ejercicio: no se repite en la serie siguiente');
    // otro que no lo es, al límite antes de la última serie
    await abrir(2);
    const nombre2 = (await ej(2).innerText()).split('\n')[0];
    await apuntar(ej(2), 1, 10);
    await tostada(LIMITE).waitFor({ timeout: 8000 });
    check(true, `y en uno que no lo es (${nombre2}), antes de la última serie: «El límite, mejor en la última serie…»`);
    await apuntar(ej(2), 2, 10);
    await p.waitForTimeout(1500);
    check(await p.locator('.toast', { hasText: NUESTRAS }).count() === 0, 'y esa, una vez por sesión');

    // ---------------------------------------------------------------- 3. en el modo enfoque, la escala sale por encima
    await despejar();
    await p.getByRole('button', { name: 'Modo enfoque' }).click();
    const enf = p.getByRole('dialog', { name: 'Modo enfoque' });
    await enf.waitFor();
    await enf.getByLabel('Kilos', { exact: true }).click();
    await enf.locator('.teclado-serie').waitFor();
    for (let i = 0; i < 2; i++) { await enf.locator('.teclado-serie').getByRole('button', { name: /^Siguiente/ }).click(); await p.waitForTimeout(250); }
    await enf.locator('.teclado-serie[data-campo="rpe"]').waitFor();
    await enf.locator('.teclado-serie').getByRole('button', { name: 'La escala del esfuerzo' }).click();
    const hoja2 = p.getByRole('dialog', { name: 'La escala del esfuerzo' });
    await hoja2.waitFor();
    await p.waitForTimeout(500);
    const encima = await hoja2.evaluate((el) => { const t = el.querySelector('h2, h3') || el; const r = t.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); });
    check(encima, 'en el modo enfoque, el mismo «?» abre la escala por encima');
    await revisar('escala-esfuerzo-enfoque');
    await hoja2.getByRole('button', { name: 'Cerrar' }).first().click();
    await hoja2.waitFor({ state: 'detached' });
    check(await enf.isVisible(), 'y al cerrarla sigue en el modo enfoque');
  } catch (e) {
    errores.push(`se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
  check(errores.length === 0, `«Cuánto apretar» en la sesión: sin errores, sin desbordes y sin fallos de accesibilidad${errores.length ? `: ${errores.slice(0, 6).join(' ;; ')}` : ''}`);
  await ctx.close();
}

// Suelto: node test/e2e-esfuerzo.mjs [puerto] (con dist/ ya construido)
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { servir } = await import('./servidor.mjs');
  const puerto = Number(process.argv[2]) || 4174;
  const srv = await servir(new URL('../dist', import.meta.url).pathname, puerto);
  const navegador = await chromium.launch();
  let ok = 0, fallos = 0;
  const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
  await probarEsfuerzo({ navegador, check, base: `http://localhost:${puerto}` });
  await navegador.close(); srv.close();
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  process.exit(fallos ? 1 : 0);
}
