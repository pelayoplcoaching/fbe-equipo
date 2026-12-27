// (27/12/2026) FBE Esencial para dos y de regalo, en el navegador y con la demo («?previa=1», aunque está encendido desde el 27/12/2026). Tomás paga un plan para
// dos: invita desde Hoy, manda el enlace, quita la invitación e invita otra vez; Andrés abre ese enlace con su cuenta iniciada y se
// une con su historial. Rosa entrena de regalo y se le acaba. Y la tarjeta para imprimir (regalo.html), con su QR.
//   Dentro de e2e.test.mjs:  const { probarDosEsencial } = await import('./e2e-dos-esencial.mjs'); await probarDosEsencial({ navegador, check });
import { mkdirSync } from 'node:fs';

export async function probarDosEsencial({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  const contexto = (ancho = 360) => navegador.newContext({ viewport: { width: ancho, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, serviceWorkers: 'block' });
  const cerrarHojas = async (p) => { for (let i = 0; i < 4 && (await p.locator('[aria-modal="true"]').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(350); } };
  const abrir = async (ctx, ruta) => {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    await p.goto(`${base}/${ruta}`);
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 4000 }).catch(() => {});
    await p.waitForTimeout(800);
    await cerrarHojas(p);
    return p;
  };
  const foto = async (p, n) => { if (!capturas) return; mkdirSync(capturas, { recursive: true }); await p.waitForTimeout(400); await p.screenshot({ path: `${capturas}/${n}.png` }); };
  const cabe = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  {
    const ctx = await contexto();
    const p = await abrir(ctx, '?demo=esencial&como=tomas');
    check(await p.locator('[data-dos]').first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false), 'encendido para todos: en Hoy, «Tu plan para dos»');
    await ctx.close();
  }
  {
    const ctx = await contexto();
    let p = await abrir(ctx, '?demo=esencial&previa=1&como=tomas');
    const caja = p.locator('[data-dos="invitar"]');
    await caja.waitFor({ timeout: 15000 });
    check(/Tu plan para dos/.test(await caja.textContent()) && /Falta la otra persona/.test(await caja.textContent()), 'quien paga un plan para dos ve en Hoy que falta la otra persona');
    await caja.scrollIntoViewIfNeeded(); await foto(p, 'dos-1');
    await caja.getByRole('button', { name: 'Invitar a la otra persona' }).click();
    const hoja = p.getByRole('dialog', { name: 'Tu plan para dos' });
    await hoja.getByLabel('Su nombre').fill('Andrés Mora');
    await foto(p, 'dos-2');
    await hoja.getByRole('button', { name: 'Hacer su enlace' }).click();
    const msj = hoja.locator('[data-dos-mensaje]');
    await msj.waitFor({ timeout: 8000 });
    const texto = await msj.textContent();
    const viejo = texto.match(/FBE-[A-Z2-9]{5}-[A-Z2-9]{5}/)?.[0];
    check(/^Hola, Andrés\. Tienes tu sitio en mi plan/.test(texto) && !!viejo && /Empiezas el lunes \d+ de/.test(texto), 'con su nombre, el mensaje con el enlace y el día en que empieza');
    check(await cabe(p), 'no se sale de la pantalla');
    await foto(p, 'dos-3');
    await p.keyboard.press('Escape');
    const espera = p.locator('[data-dos="esperando"]');
    await espera.waitFor({ timeout: 8000 });
    check(/Andrés aún no ha entrado\. Su enlace vale hasta el/.test(await espera.textContent()), 'en Hoy, que aún no ha entrado y hasta cuándo vale');
    await espera.getByRole('button', { name: 'Ver su invitación' }).click();
    await hoja.getByRole('button', { name: 'Hacer otro enlace' }).click();
    await msj.waitFor({ timeout: 8000 });
    const codigo = (await msj.textContent()).match(/FBE-[A-Z2-9]{5}-[A-Z2-9]{5}/)?.[0];
    check(!!codigo && codigo !== viejo, 'otro enlace, otro código');
    await p.waitForTimeout(700);
    await p.evaluate(() => localStorage.removeItem('fbe-demo-esencial-v2-sesion'));   // (Tomás sale: «?como=» solo entra sin sesión)
    await p.close();
    // Andrés, que ya tiene su cuenta, abre el enlace en el mismo navegador (la demo guarda lo suyo ahí)
    p = await abrir(ctx, `?demo=esencial&previa=1&como=andresm&codigo=${codigo}&plan=esencial`);
    const suyo = p.locator('[data-dos="codigo"]');
    const sale = await suyo.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    check(sale, 'quien ya tiene cuenta abre el enlace y la app se lo ofrece en Hoy');
    if (sale) {
      check(!/codigo=/.test(p.url()), 'el código no se queda en la dirección');
      await suyo.scrollIntoViewIfNeeded(); await foto(p, 'dos-4');
      await suyo.getByRole('button', { name: 'Usarlo en mi cuenta' }).click();
      const h2 = p.getByRole('dialog', { name: 'Usar un código' });
      check((await h2.getByLabel('Código').inputValue()) === codigo, 'con el código ya puesto');
      await h2.getByRole('button', { name: 'Usarlo en mi cuenta' }).click();
      await h2.getByText('Listo: ya estás en el plan para dos.').waitFor({ timeout: 8000 });
      await foto(p, 'dos-5');
      await h2.getByRole('button', { name: 'Vale' }).click();
      check(!(await suyo.count()), 'y ya no lo ofrece más');
      await p.waitForTimeout(700);
      await p.evaluate(() => { location.hash = '#perfil'; });
      await p.getByRole('button', { name: /Ajustes, guías y cuenta/ }).click({ timeout: 10000 }).catch(() => {});
      const grupo = p.locator('section', { has: p.locator('#grupo-esencial-dos') });
      const hay = await grupo.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
      check(hay && /En el plan de Tomás/.test(await grupo.textContent()), 'en Ajustes, de quién es el plan');
      if (hay) {
        await grupo.scrollIntoViewIfNeeded(); await foto(p, 'dos-6');
        await grupo.getByRole('button', { name: 'Tu plan para dos' }).click();
        const h3 = p.getByRole('dialog', { name: 'Tu plan para dos' });
        check(/Tu plan es solo tuyo/.test(await h3.textContent()), 'y lo que se ve de él: solo si ha cumplido la semana');
        await h3.getByRole('button', { name: 'Salir del plan de Tomás' }).click();
        check(/Tu FBE Esencial se para hoy/.test(await h3.textContent()), 'salir pide confirmarlo y dice qué pasa');
        await foto(p, 'dos-7');
        await h3.getByRole('button', { name: 'No', exact: true }).click();
      }
    }
    await ctx.close();
  }
  {
    const ctx = await contexto();
    const p = await abrir(ctx, '?demo=esencial&previa=1&como=rosa');
    const r = p.locator('[data-dos="regalo-acaba"]');
    await r.waitFor({ timeout: 15000 });
    const t = await r.textContent();
    check(/Tu regalo se acaba/.test(t) && /no se te cobra nada/.test(t) && /Ver FBE Esencial/.test(t), 'el regalo que se acaba: hasta cuándo, que no se cobra nada y cómo seguir');
    await r.scrollIntoViewIfNeeded(); await foto(p, 'regalo-1');
    const suave = p.locator('[data-descarga-ofrecida] .peq').first();
    check(!(await suave.count()) || (await suave.boundingBox()).width > 200, 'la semana suave que se le ofrece, a todo el ancho (no en la columna del icono)');
    await r.getByRole('button', { name: 'Vale' }).click();
    check(!(await r.count()), 'con «Vale», no vuelve a salir');
    await ctx.close();
  }
  {
    const ctx = await contexto(375);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    await p.goto(`${base}/regalo.html#codigo=FBE-ABCDE-23456&meses=3&para=${encodeURIComponent('<b>Mamá</b>')}&de=Ana&hasta=2027-12-27`);
    await p.locator('#qr svg path').waitFor({ timeout: 8000 });
    check((await p.locator('h1').textContent()) === 'Para <b>Mamá</b>' && !(await p.locator('h1 b').count()) && /3 meses de FBE Esencial/.test(await p.locator('#que').textContent()) && /27 de diciembre de 2027/.test(await p.locator('#pie').textContent()), 'la tarjeta: para quién (solo texto), qué es y hasta cuándo vale el código');
    check(await cabe(p) && (await p.locator('#codigo').textContent()) === 'FBE-ABCDE-23456', 'con su código y su QR, y cabe en el móvil');
    check(await p.locator('#foto').evaluate((i) => i.decode().then(() => !i.hidden && i.naturalWidth === 1080 && /regalo-tarjeta-3-/.test(i.src)).catch(() => false)), 'con la imagen de los 3 meses');
    await p.goto(`${base}/regalo.html#nada`); await p.reload();
    check(await p.locator('#falta').isVisible() && !(await p.locator('#tarjeta').isVisible()), 'sin un código de verdad, lo dice');
    await ctx.close();
  }
  check(!errores.length, `sin errores en la página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}
