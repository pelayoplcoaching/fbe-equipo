// (FBE Esencial en el App Store, tanda de la noche del 15 al 16/12/2026) La suscripción de Apple dentro de la app, con la app
// de iPhone simulada (Capacitor de mentira, con los precios de Apple) y Tomás (la demo de FBE Esencial) suscrito con Apple:
//   · al día, con Entrenamiento al mes: en Hoy, «¿Le añades la nutrición?» (lleva ya cuatro semanas); «Ver el plan» abre la
//     pantalla de los planes con «Entrenamiento y nutrición» ya elegido; «Ahora no» la quita para siempre;
//   · en Ajustes, «Tu suscripción»: su plan y cuándo se renueva, añadir la nutrición, pasarse al anual (con lo que ahorra,
//     con los precios de Apple), gestionar y restaurar;
//   · si falla el cobro (en el periodo de gracia): en Hoy, la tarjeta con la fecha límite y «Revisar mi pago en Apple»;
//   · si quitó la renovación y acaba en cinco días: «Tu plan acaba el …» y «Seguir con FBE Esencial» (la hoja de Apple);
//   · en el navegador, nada de esto.
//   (16/12/2026, v0.331.3) «Tu suscripción» (la hoja de «¿Puedo darme de baja?»): en la app de iPhone, a quien pagó con Apple,
//   la hoja de Apple y nunca el portal de Stripe; en el navegador, dónde se cancela en el iPhone. Y la app de Android, «solo
//   para usar»: en la entrada, a quien no tiene cuenta, dónde hacerse (sin botón ni enlace); quien compró en la web la usa
//   entera, y en «Tu suscripción», cómo llegar desde el navegador, sin el portal de Stripe.
//   Dentro de e2e.test.mjs:  const { probarEsencialSuscripcion } = await import('./e2e-esencial-suscripcion.mjs'); await probarEsencialSuscripcion({ navegador, check });
import { irAAjustes, irASeccion } from './secciones.mjs';

function capacitor(plataforma = 'ios') {
  const vacio = async () => ({});
  const oyente = async () => ({ remove: vacio });
  window.__gestionar = 0;
  const prod = (id, nombre, importe, periodo) => ({ id, nombre, descripcion: nombre, precio: `${String(importe).replace('.', ',')} €`, importe, moneda: 'EUR', periodo });
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => plataforma,
    Plugins: {
      FbeApp: {
        accesosRapidos: vacio, iaEstado: async () => ({ modelo: 'no', fotos: false, voz: 'no' }), indexar: vacio, borrarIndice: vacio, pedirValoracion: vacio,
        comidaEstado: async () => ({ codigos: false, etiquetas: false, ia: 'no' }), addListener: oyente,
        comprasEntorno: async () => ({ entorno: 'sandbox' }),
        comprasProductos: async () => ({ productos: [
          prod('fbe.esencial.entrenamiento.mensual', 'Esencial Entreno', 19.99, 'mes'), prod('fbe.esencial.entrenamiento.anual', 'Esencial Entreno anual', 199.99, 'año'),
          prod('fbe.esencial.nutricion.mensual', 'Esencial Entreno y nutrición', 29.99, 'mes'), prod('fbe.esencial.nutricion.anual', 'Esencial Entreno y nutrición anual', 299.99, 'año'),
        ] }),
        comprasActivas: async () => ({ compras: [] }), comprasRestaurar: async () => ({ compras: [] }),
        comprasGestionar: async () => { window.__gestionar++; return {}; },
        comprasComprar: async () => ({ estado: 'cancelada' }),
      },
      FbeWidgets: { guardar: vacio, recoger: async () => ({ marcas: [] }), borrar: vacio, descansoEstado: async () => ({ activo: false }), seriesHechas: async () => ({ lista: [] }), addListener: oyente },
      App: { addListener: oyente },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), schedule: vacio, cancel: vacio, addListener: oyente },
      PushNotifications: { checkPermissions: async () => ({ receive: 'granted' }), addListener: oyente, getDeliveredNotifications: async () => ({ notifications: [] }), removeDeliveredNotifications: vacio },
      StatusBar: { setStyle: vacio }, SplashScreen: { hide: vacio }, Health: { isAvailable: async () => ({ available: false }) },
    },
  };
}

export async function probarEsencialSuscripcion({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  const cerrar = async (p) => {
    for (let i = 0; i < 8; i++) {
      const d = p.locator('[role=dialog], [aria-modal="true"]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Saltar', 'Vale']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { hecho = await b.click({ timeout: 4000 }).then(() => true, () => false); break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
  };
  // Tomás, suscrito con Apple: su ficha y su fila de apple_suscripciones (como las deja el servidor)
  const sembrar = (p, fila) => p.evaluate((f) => {
    const d = JSON.parse(localStorage.getItem('fbe-demo-esencial-v2') || '{}');
    const a = (d.atletas || []).find((x) => /^Tomás/.test(x.nombre));
    a.esencial_apple = !!f;
    const dia = (n) => new Date(Date.now() + n * 864e5).toISOString();
    // (sin fila: pagó en la web, con Stripe)
    d.apple_suscripciones = !f ? [] : [{ original_id: '2000000123', usuario_id: a.perfil_id, producto: f.producto, estado: f.estado, caduca_en: dia(f.caduca), renueva: f.renueva,
      entorno: 'Sandbox', transaccion_id: '2000000999', aviso: null, creada_en: dia(-30), actualizada_en: dia(-1) }];
    localStorage.setItem('fbe-demo-esencial-v2', JSON.stringify(d));
    try { localStorage.removeItem(`fbe-suscripcion-vistas-${a.id}`); } catch { /* */ }
  }, fila);
  async function abrir({ app = true, fila, plataforma = 'ios', alEntrar = null }) {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    if (app) await p.addInitScript(capacitor, plataforma);
    // («¿Qué necesitas?» con todas a la vista: «Otra cosa», para llegar a «Tu suscripción»)
    await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); localStorage.setItem('fbe-nec-todas', '1'); } catch { /* */ } });
    await p.goto(`${base}/?demo=esencial`);
    await p.getByRole('button', { name: /Tomás/ }).first().waitFor({ timeout: 30000 });
    if (alEntrar) await alEntrar(p);
    await p.getByRole('button', { name: /Tomás/ }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.waitForTimeout(1500);
    await sembrar(p, fila);
    await p.reload();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 1500 }).catch(() => {});
    await cerrar(p);
    return { ctx, p };
  }
  const tarjeta = (p) => p.locator('.susc-tarjeta');
  // «¿Puedo darme de baja?» → «Tu suscripción»: la hoja (Hoy → «¿Qué necesitas?» → «Otra cosa» → «Tu suscripción»)
  async function hojaSuscripcion(p) {
    await irASeccion(p, 'Hoy');
    await cerrar(p);
    const nec = p.locator('.ayu-necesitas');
    await nec.waitFor({ timeout: 15000 });
    await nec.getByRole('button', { name: 'Otra cosa' }).click();
    const h = p.locator('[aria-modal="true"]').last();
    await h.locator('.ayu-cat', { hasText: 'Tu suscripción' }).first().click();
    const pb = h.locator('.ayu-p[data-id="baja"]');
    await pb.waitFor({ timeout: 10000 });
    await pb.locator('summary').click();
    await pb.getByRole('button', { name: /Tu suscripción/ }).click();
    const hb = p.locator('[aria-modal="true"]').filter({ hasText: '¿nos dices por qué?' }).last();
    await hb.waitFor({ timeout: 10000 });
    return hb;
  }
  const sinStripe = async (hb) => (await hb.locator('a[href*="stripe.com"]').count()) === 0 && (await hb.getByRole('link', { name: /Ir a mi suscripción/ }).count()) === 0;

  // ---------- Al día, con Entrenamiento al mes (lleva cuatro semanas): la nutrición
  {
    const { ctx, p } = await abrir({ fila: { producto: 'fbe.esencial.entrenamiento.mensual', estado: 'activa', caduca: 20, renueva: true } });
    try {
      const t = tarjeta(p);
      const hay = await t.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
      check(hay && (await t.getAttribute('data-suscripcion')) === 'nutricion' && /¿Le añades la nutrición\?/.test(await t.textContent()), 'en Hoy, «¿Le añades la nutrición?» (tiene Entrenamiento y lleva cuatro semanas)');
      await t.getByRole('button', { name: 'Ver el plan' }).click();
      const hoja = p.locator('[aria-modal="true"]').last();
      await hoja.getByRole('button', { name: 'Cambiar a este plan' }).waitFor({ timeout: 10000 });
      const elegidos = await hoja.locator('[role=radio][aria-checked="true"]').allTextContents();
      check(elegidos.some((x) => /Entrenamiento y nutrición/.test(x)) && elegidos.some((x) => /^Mensual/.test(x.trim())) && /Ahora tienes Entrenamiento · Mensual\./.test(await hoja.textContent())
        && /El cambio es inmediato y Apple te devuelve la parte que no has usado del plan de ahora\./.test(await hoja.textContent()) && await hoja.locator('.esc-capturas').count() === 0
        && await hoja.getByRole('button', { name: 'Restaurar compras' }).count() === 0 && /29,99 €/.test(await hoja.locator('.esc-precio').textContent()),
        `«Ver el plan»: los planes con «Entrenamiento y nutrición» ya elegido, lo que tiene, lo que hace Apple y su precio (${elegidos.join(' | ').replace(/\s+/g, ' ')})`);
      const ent = hoja.locator('.esc-nivel').first();
      await ent.scrollIntoViewIfNeeded().catch(() => {});
      await ent.click({ timeout: 8000 }).catch(async (e) => { console.log('    (no se pudo tocar «Entrenamiento»:', e.message.split('\n')[0], await ent.evaluate((x) => x.outerHTML.slice(0, 160)).catch(() => '?'), ')'); throw e; });
      check(await hoja.getByRole('button', { name: 'Cambiar a este plan' }).isDisabled() && /Es el plan que ya tienes\./.test(await hoja.textContent()), 'el que ya tiene no se puede «cambiar»');
      await p.keyboard.press('Escape');
      await hoja.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
      await t.getByRole('button', { name: 'Ahora no' }).click();
      check(await t.waitFor({ state: 'detached', timeout: 5000 }).then(() => true).catch(() => false), '«Ahora no» la quita');
      await p.reload(); await p.locator('nav.tabs').waitFor({ timeout: 30000 }); await cerrar(p); await p.waitForTimeout(2500);
      check(await tarjeta(p).count() === 0, 'y no vuelve (el anual, aún no: lleva un mes)');

      // Ajustes, «Tu suscripción»
      await irAAjustes(p);
      const g = p.locator('#grupo-suscripcion').locator('xpath=..');
      await g.locator('.susc-estado').waitFor({ timeout: 10000 });
      // (lo que ahorra sale cuando llegan los precios de Apple: se espera a ellos, como mucho 8 s)
      await g.getByText(/Ahorras \d/).first().waitFor({ timeout: 8000 }).catch(() => {});
      const txt = (await g.textContent()).replace(/\s+/g, ' ');
      check(/FBE Esencial · Entrenamiento/.test(txt) && /Mensual\. Se renueva el \d{1,2} de [a-z]+/.test(txt), `«Tu suscripción»: su plan y cuándo se renueva (${txt.slice(0, 120)}…)`);
      check(/Añade la nutrición/.test(txt) && /Pásate al anual/.test(txt) && /Ahorras 39,89 € al año\. El cambio se hace en tu próxima renovación\./.test(txt) && /Gestionar la suscripción/.test(txt) && /Restaurar compras/.test(txt),
        'y añadir la nutrición, pasarse al anual (con lo que ahorra, con los precios de Apple), gestionar y restaurar');
      await g.getByRole('button', { name: 'Pásate al anual' }).click();
      const h2 = p.locator('[aria-modal="true"]').last();
      await h2.getByRole('button', { name: 'Cambiar a este plan' }).waitFor({ timeout: 10000 });
      const el2 = await h2.locator('[role=radio][aria-checked="true"]').allTextContents();
      check(el2.some((x) => /^Entrenamiento(?! y)/.test(x.trim())) && el2.some((x) => /^Anual/.test(x.trim())) && /El cambio se hace en tu próxima renovación, el \d{1,2} de [a-z]+/.test(await h2.textContent()),
        '«Pásate al anual»: su mismo nivel en anual, y que el cambio es en la próxima renovación');
      await p.keyboard.press('Escape');
      await h2.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
      await g.getByRole('button', { name: 'Gestionar la suscripción' }).click();
      check(await p.waitForFunction(() => window.__gestionar > 0, null, { timeout: 5000 }).then(() => true).catch(() => false), '«Gestionar la suscripción» abre la hoja de Apple');

      // (v0.331.3) «¿Puedo darme de baja?» → «Tu suscripción»: la hoja de Apple, nunca el portal de Stripe
      const antes = await p.evaluate(() => window.__gestionar);
      const hb = await hojaSuscripcion(p);
      const ht = (await hb.textContent()).replace(/\s+/g, ' ');
      check(/Se cobra en tu cuenta de Apple\. Si la cancelas, sigues dentro hasta el final del periodo pagado\./.test(ht) && await sinStripe(hb),
        'en la app de iPhone, quien pagó con Apple: «Tu suscripción» dice que se cobra en Apple, sin el portal de Stripe');
      await hb.getByRole('button', { name: 'Gestionar la suscripción' }).click();
      check(await p.waitForFunction((n) => window.__gestionar > n, antes, { timeout: 5000 }).then(() => true).catch(() => false), 'y su «Gestionar la suscripción» abre la hoja de Apple');
    } finally { await ctx.close(); }
  }

  // ---------- Falla el cobro (Apple, en el periodo de gracia)
  {
    const { ctx, p } = await abrir({ fila: { producto: 'fbe.esencial.nutricion.anual', estado: 'en_gracia', caduca: 9, renueva: true } });
    try {
      const t = tarjeta(p);
      const hay = await t.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
      const txt = hay ? (await t.textContent()).replace(/\s+/g, ' ') : '';
      check(hay && (await t.getAttribute('data-suscripcion')) === 'cobro' && /No se ha podido cobrar tu suscripción/.test(txt) && /revisa tu forma de pago antes del \d{1,2} de [a-z]+/.test(txt)
        && (await t.getByRole('link', { name: 'Revisar mi pago en Apple' }).getAttribute('href')) === 'https://apps.apple.com/account/billing',
        `si falla el cobro: la tarjeta, con la fecha límite y «Revisar mi pago en Apple» (${txt.slice(0, 90)}…)`);
      await irAAjustes(p);
      const g = p.locator('#grupo-suscripcion').locator('xpath=..');
      await g.locator('.susc-estado').waitFor({ timeout: 10000 });
      const gt = (await g.textContent()).replace(/\s+/g, ' ');
      check(/No se ha podido cobrar: revisa tu forma de pago antes del/.test(gt) && /Revisar mi pago en Apple/.test(gt) && !/Añade la nutrición|Pásate al anual/.test(gt),
        'y en «Tu suscripción», lo mismo, sin ofertas');
    } finally { await ctx.close(); }
  }

  // ---------- Quitó la renovación y le quedan cinco días
  {
    const { ctx, p } = await abrir({ fila: { producto: 'fbe.esencial.entrenamiento.anual', estado: 'activa', caduca: 5, renueva: false } });
    try {
      const t = tarjeta(p);
      const hay = await t.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
      if (!hay) console.log('    (Hoy, sin tarjeta:', JSON.stringify(await p.evaluate(async () => ({ notas: [...document.querySelectorAll('.nota-coach')].map((x) => x.textContent.slice(0, 60)), demo: (JSON.parse(localStorage.getItem('fbe-demo-esencial-v2') || '{}').apple_suscripciones || []) }))), ')');
      check(hay && (await t.getAttribute('data-suscripcion')) === 'fin' && /Tu plan acaba el \d{1,2} de [a-z]+/.test(await t.textContent()), 'si quitó la renovación: «Tu plan acaba el …» la última semana');
      await t.getByRole('button', { name: 'Seguir con FBE Esencial' }).click();
      check(await p.waitForFunction(() => window.__gestionar > 0, null, { timeout: 5000 }).then(() => true).catch(() => false), '«Seguir con FBE Esencial» abre la hoja de Apple');
      await t.getByRole('button', { name: 'Ahora no' }).click();
      await p.reload(); await p.locator('nav.tabs').waitFor({ timeout: 30000 }); await cerrar(p); await p.waitForTimeout(2500);
      check(await tarjeta(p).count() === 0, 'con «Ahora no», no vuelve para ese final');
    } finally { await ctx.close(); }
  }

  // ---------- En el navegador, nada
  {
    const { ctx, p } = await abrir({ app: false, fila: { producto: 'fbe.esencial.entrenamiento.mensual', estado: 'en_gracia', caduca: 9, renueva: true } });
    try {
      await p.waitForTimeout(3000);
      check(await tarjeta(p).count() === 0, 'en el navegador, ninguna tarjeta (es de la compra de Apple, en el iPhone)');
      const hb = await hojaSuscripcion(p);
      check(/Se cambia o se cancela en tu iPhone: Ajustes > tu nombre > Suscripciones\./.test(await hb.textContent()) && await sinStripe(hb),
        'y en «Tu suscripción», dónde se cancela en el iPhone, sin el portal de Stripe (no le serviría)');
    } finally { await ctx.close(); }
  }

  // ---------- (v0.331.3) La app de Android, «solo para usar»: Tomás pagó en la web
  {
    let entrada = null;
    const { ctx, p } = await abrir({ plataforma: 'android', fila: null, alEntrar: async (q) => {
      const b = q.locator('.esc-android');
      entrada = await b.isVisible().catch(() => false)
        ? { texto: `${await b.locator('strong').textContent()} ${await b.locator('span').textContent()}`, enlaces: await b.locator('a, button').count() } : null;
    } });
    try {
      check(entrada?.texto === '¿Aún no tienes cuenta? Hazte de FBE Esencial en fuerzabasadaenevidencia.com.' && entrada.enlaces === 0,
        `en la entrada de Android, a quien no tiene cuenta, dónde hacerse, solo texto (${JSON.stringify(entrada)})`);
      check(await p.locator('nav.tabs').isVisible() && !(await p.getByText('FBE Esencial se usa desde la app web').count()), 'quien compró en la web usa la app de Android entera (sin el aviso de «solo en la web»)');
      check(await tarjeta(p).count() === 0 && await p.locator('#grupo-suscripcion').count() === 0, 'sin nada de la compra de Apple');
      const hb = await hojaSuscripcion(p);
      const ht = (await hb.textContent()).replace(/\s+/g, ' ');
      check(/Desde la app no se puede abrir\. Entra en atletas\.fuerzabasadaenevidencia\.com desde el navegador, con tu cuenta, y en Respuestas busca «baja»\./.test(ht)
        && await hb.locator('a[href^="mailto:"]').count() === 1 && await sinStripe(hb),
        '«Tu suscripción»: cómo llegar desde el navegador y el correo de contacto, sin el portal de Stripe');
    } finally { await ctx.close(); }
  }
  // ---------- (25/12/2026) El coach: en la ficha de Tomás, «Se da de baja el…» si ya ha puesto la baja en Stripe
  for (const [ancho, alto] of [[390, 844], [1280, 860]]) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, isMobile: ancho < 600, hasTouch: ancho < 600, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    const entrar = async (baja) => {
      await p.goto(`${base}/?demo=esencial`);
      const coach = p.getByRole('button', { name: /Coach\s*Panel de atletas/i }).first(), titulo = p.getByRole('heading', { name: 'Atletas' }).first();
      await coach.or(titulo).first().waitFor({ timeout: 30000 });
      if (await coach.isVisible().catch(() => false)) await coach.click();
      await titulo.waitFor({ timeout: 30000 });
      await p.waitForTimeout(1200);
      await p.evaluate((b) => {
        const d = JSON.parse(localStorage.getItem('fbe-demo-esencial-v2') || '{}'), a = (d.atletas || []).find((x) => /^Tomás/.test(x.nombre));
        d.stripe_suscripciones = [{ id: 'sub_prueba123', atleta_id: a.id, estado: 'activa', baja_al_final: b, fin_periodo: new Date(Date.now() + 17 * 864e5).toISOString() }];
        d.apple_suscripciones = [];
        localStorage.setItem('fbe-demo-esencial-v2', JSON.stringify(d));
      }, baja);
      await p.reload();
      await titulo.waitFor({ timeout: 30000 });
      await cerrar(p);
      await p.getByText('Tomás Rey').first().click();
      await p.locator('.ficha-chips .estado-chip').waitFor({ timeout: 20000 });
      await p.waitForTimeout(800);
    };
    try {
      await entrar(true);
      const chip = p.locator('.ficha-chips .chip-baja');
      const sale = await chip.waitFor({ timeout: 8000 }).then(() => true, () => false);
      const dia = await p.evaluate(() => new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: 'numeric', month: 'long' }).format(new Date(Date.now() + 17 * 864e5)));
      const t = sale ? (await chip.textContent()).trim() : '';
      check(t === `Se da de baja el ${dia}`, `(${ancho}) el coach, en la cabecera de su ficha: «${t}»`);
      check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `(${ancho}) y nada se sale de la pantalla`);
      if (capturas) await p.screenshot({ path: `${capturas}/baja-${ancho}.png` });
      await entrar(false);
      check(await chip.count() === 0, `(${ancho}) si se arrepiente, ya no sale`);
    } finally { await ctx.close(); }
  }
  check(!errores.length, `sin errores${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}
