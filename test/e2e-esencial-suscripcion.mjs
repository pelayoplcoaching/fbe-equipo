// (FBE Esencial en el App Store, tanda de la noche del 15 al 16/12/2026) La suscripción de Apple dentro de la app, con la app
// de iPhone simulada (Capacitor de mentira, con los precios de Apple) y Tomás (la demo de FBE Esencial) suscrito con Apple:
//   · al día, con Entrenamiento al mes: en Hoy, «¿Le añades la nutrición?» (lleva ya cuatro semanas); «Ver el plan» abre la
//     pantalla de los planes con «Entrenamiento y nutrición» ya elegido; «Ahora no» la quita para siempre;
//   · en Ajustes, «Tu suscripción»: su plan y cuándo se renueva, añadir la nutrición, pasarse al anual (con lo que ahorra,
//     con los precios de Apple), gestionar y restaurar;
//   · si falla el cobro (en el periodo de gracia): en Hoy, la tarjeta con la fecha límite y «Revisar mi pago en Apple»;
//   · si quitó la renovación y acaba en cinco días: «Tu plan acaba el …» y «Seguir con FBE Esencial» (la hoja de Apple);
//   · en el navegador, nada de esto.
//   Dentro de e2e.test.mjs:  const { probarEsencialSuscripcion } = await import('./e2e-esencial-suscripcion.mjs'); await probarEsencialSuscripcion({ navegador, check });
import { irAAjustes } from './secciones.mjs';

function capacitor() {
  const vacio = async () => ({});
  const oyente = async () => ({ remove: vacio });
  window.__gestionar = 0;
  const prod = (id, nombre, importe, periodo) => ({ id, nombre, descripcion: nombre, precio: `${String(importe).replace('.', ',')} €`, importe, moneda: 'EUR', periodo });
  window.Capacitor = {
    isNativePlatform: () => true,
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

export async function probarEsencialSuscripcion({ navegador, check, base = 'http://localhost:4174' }) {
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
    a.esencial_apple = true;
    const dia = (n) => new Date(Date.now() + n * 864e5).toISOString();
    d.apple_suscripciones = [{ original_id: '2000000123', usuario_id: a.perfil_id, producto: f.producto, estado: f.estado, caduca_en: dia(f.caduca), renueva: f.renueva,
      entorno: 'Sandbox', transaccion_id: '2000000999', aviso: null, creada_en: dia(-30), actualizada_en: dia(-1) }];
    localStorage.setItem('fbe-demo-esencial-v2', JSON.stringify(d));
    try { localStorage.removeItem(`fbe-suscripcion-vistas-${a.id}`); } catch { /* */ }
  }, fila);
  async function abrir({ app = true, fila }) {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    if (app) await p.addInitScript(capacitor);
    await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); } catch { /* */ } });
    await p.goto(`${base}/?demo=esencial`);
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
    } finally { await ctx.close(); }
  }
  check(!errores.length, `sin errores${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}
