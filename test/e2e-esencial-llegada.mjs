// (La llegada a FBE Esencial, 16/12/2026; propuesta aprobada por Pelayo a las 07:30) Quien abre la app de iPhone sin cuenta,
// con la app simulada (Capacitor de mentira, con los precios de Apple y «Continuar con Apple»), en la demo de FBE Esencial:
//   · la portada (qué es, tres capturas, quién está detrás, «Empezar», «Ya tengo cuenta», «Tengo una invitación»);
//   · las cuatro preguntas (lo que falta en cada paso) y «Tu plan está listo» (su rutina, su porqué, su lunes);
//   · la cuenta «para guardar tu plan», con su plan; al volver a abrir, «Tu plan te espera»;
//   · con el correo: «Revisa tu correo» con el código (el que no vale, y el bueno); y los planes con «Tu plan» arriba;
//   · con Apple: un toque, y su nombre de Apple en su perfil;
//   · en el navegador, la entrada de siempre;
//   · después de pagar (Marina, suscrita con Apple, con su plan visto): «Ya eres de FBE Esencial», su cuestionario abierto en
//     «Tu salud» y, al elegir rutina, la de su plan la primera.
//   Dentro de e2e.test.mjs:  const { probarEsencialLlegada } = await import('./e2e-esencial-llegada.mjs'); await probarEsencialLlegada({ navegador, check });

function capacitor() {
  const vacio = async () => ({});
  const oyente = async () => ({ remove: vacio });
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
        comprasActivas: async () => ({ compras: [] }), comprasRestaurar: async () => ({ compras: [] }), comprasGestionar: vacio,
        comprasComprar: async () => ({ estado: 'cancelada' }),
        entrarConApple: async () => ({ estado: 'hecha', token: 'pruebaapple1', nonce: 'n0nce', nombre: 'Lucía', apellidos: 'Prueba' }),
      },
      FbeWidgets: { guardar: vacio, recoger: async () => ({ marcas: [] }), borrar: vacio, descansoEstado: async () => ({ activo: false }), seriesHechas: async () => ({ lista: [] }), addListener: oyente },
      App: { addListener: oyente },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), schedule: vacio, cancel: vacio, addListener: oyente },
      PushNotifications: { checkPermissions: async () => ({ receive: 'granted' }), addListener: oyente, getDeliveredNotifications: async () => ({ notifications: [] }), removeDeliveredNotifications: vacio },
      StatusBar: { setStyle: vacio }, SplashScreen: { hide: vacio }, Health: { isAvailable: async () => ({ available: false }) },
    },
  };
}

export async function probarEsencialLlegada({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  async function abrir({ app = true, llegada = true, confirmar = false, sembrar = null } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    if (app) await p.addInitScript(capacitor);
    await p.addInitScript(({ llegada: ll, confirmar: cf, sembrar: s }) => {
      try {
        if (ll) localStorage.setItem('fbe-probar-llegada', '1');
        if (cf) localStorage.setItem('fbe-probar-confirmar', '1');
        if (s && !sessionStorage.getItem('fbe-sembrado')) { localStorage.setItem('fbe-llegada-esencial', JSON.stringify(s)); sessionStorage.setItem('fbe-sembrado', '1'); }
      } catch { /* */ }
    }, { llegada, confirmar, sembrar });
    await p.goto(`${base}/?demo=esencial`);
    return { ctx, p };
  }
  const desborda = (p) => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

  // ---------------------------------------------------------------- la portada, las preguntas y su plan
  {
    const { ctx, p } = await abrir();
    const portada = p.locator('.lle-portada');
    const hay = await portada.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
    const t = hay ? await portada.textContent() : '';
    check(hay && /FBE Esencial/.test(t) && (await portada.locator('.lle-tres-l').count()) === 3 && (await portada.locator('.lle-tres-img').count()) === 3
      && /Pelayo Fernández Cidón/.test(t) && /Médico internista/.test(t) && /Ya tengo cuenta/.test(t) && /Tengo una invitación/.test(t) && !(await p.locator('#ent-email, input[type="password"]').count()),
    'sin cuenta, en la app que trae la compra: la portada (tres capturas, quién está detrás, «Ya tengo cuenta» y «Tengo una invitación»), sin formulario');
    check(!(await desborda(p)), 'la portada no se sale de la pantalla (390 px)');
    await portada.getByRole('button', { name: 'Empezar', exact: true }).click();
    const form = p.locator('form.lle-preguntas');
    await form.waitFor();
    await form.getByRole('button', { name: 'Siguiente' }).click();
    check(/Elige al menos un objetivo/.test(await form.locator('.error').textContent().catch(() => '')), 'sin contestar no se pasa: dice qué falta');
    check((await form.locator('.lle-paso').count()) === 4 && /Cuatro preguntas rápidas/.test(await form.textContent()), 'cuatro pasos a la vista');
    await form.getByRole('button', { name: /Ganar músculo/ }).click();
    await form.getByRole('button', { name: 'Siguiente' }).click();
    await form.locator('[data-paso="tiempo"]').waitFor().catch(() => {});
    await p.getByRole('button', { name: 'De 1 a 3 años' }).click();
    await p.getByRole('group', { name: 'Días a la semana' }).getByRole('button', { name: '4', exact: true }).click();
    await p.getByRole('group', { name: 'Minutos por sesión' }).getByRole('button', { name: '60', exact: true }).click();
    await p.getByRole('button', { name: 'Siguiente' }).click();
    await p.getByRole('button', { name: 'Gimnasio completo' }).click();
    await p.getByRole('button', { name: 'Siguiente' }).click();
    const gustos = p.locator('form.lle-preguntas[data-paso="gustos"] fieldset.lle-pregunta');
    await gustos.first().waitFor();
    check((await gustos.count()) === 6 && !/enfermedad|lesi[oó]n|medicaci|s[ií]ntoma|consentimiento/i.test(await p.locator('form.lle-preguntas').textContent()), 'y sus gustos: seis preguntas, y ninguna pregunta de salud en ningún paso');
    for (const g of await gustos.all()) await g.locator('.opciones button').first().click();
    await p.getByRole('button', { name: 'Ver mi plan' }).click();
    const plan = p.locator('.lle-plan');
    await plan.getByRole('heading', { name: 'Esta es tu rutina' }).waitFor({ timeout: 15000 });
    const tp = await plan.textContent();
    check(/Tu plan está listo/.test(tp) && /Torso y pierna/.test(tp) && /4 días/.test(tp) && /Empiezas el lunes/.test(tp) && (await plan.locator('.lle-porque-l').count()) >= 1,
      '«Tu plan está listo»: su rutina (con 4 días en el gimnasio, torso y pierna), su porqué y su lunes');
    check(/Lo que hará la app cada semana/.test(tp) && /Las preguntas de salud van después, con tu permiso/.test(tp), 'lo que hará la app cada semana y que lo de salud va después');
    const guardado = await p.evaluate(() => JSON.parse(localStorage.getItem('fbe-llegada-esencial') || 'null'));
    check(guardado?.rutina && /Torso-pierna/.test(guardado.rutina) && guardado.respuestas?.objetivos?.[0] === 'musculo' && !('activo' in (guardado.respuestas || {})), 'lo que ha visto se queda en su iPhone (sin nada de salud)');
    check(!(await desborda(p)), '«Tu plan está listo» no se sale de la pantalla');
    await plan.getByRole('button', { name: 'Crear mi cuenta y guardar mi plan' }).click();
    await p.getByRole('heading', { name: 'Crea tu cuenta para guardar tu plan' }).waitFor();
    const tc = await p.locator('.acceso-caja').textContent();
    check(/Torso y pierna.*4 días.*Gimnasio/.test(tc) && (await p.getByRole('button', { name: /Continuar con Apple/ }).count()) === 1 && /o con tu email/.test(tc),
      'la cuenta, «para guardar tu plan», con su plan y «Continuar con Apple»');
    // Al volver a abrir: «Tu plan te espera»
    await p.reload();
    const espera = p.locator('.lle-espera');
    const hayEspera = await espera.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
    check(hayEspera && /Tu plan te espera/.test(await espera.textContent()) && /Torso y pierna/.test(await espera.textContent()), 'si se va sin comprar, al volver: «Tu plan te espera», con su plan');
    await ctx.close();
  }

  // ---------------------------------------------------------------- con el correo: el código, y los planes con su plan
  {
    const plan = { respuestas: { objetivos: ['musculo'], experiencia: '1_3', dias_semana: 4, minutos_sesion: 60, lugar: 'gimnasio',
      gustos: { ahora: 'si', tecnica: 'si', barra: 'si', prioridad: 'equilibrado', otro: 'no', mayor: 'no' } },
    rutina: '4 días · Torso-pierna · B · Máquinas y mancuernas', primeras: false, titulo: 'Torso y pierna · Máquinas y mancuernas', dias: 4, sitio: 'Gimnasio', usada: false, t: Date.now() };
    const { ctx, p } = await abrir({ confirmar: true, sembrar: plan });
    await p.locator('.lle-espera').waitFor({ timeout: 30000 });
    await p.getByRole('button', { name: 'Seguir con mi plan' }).click();
    await p.getByRole('heading', { name: 'Crea tu cuenta para guardar tu plan' }).waitFor();
    await p.getByLabel('Tu nombre').fill('Rocío');
    await p.getByLabel('Email').fill(`rocio${Date.now()}@ejemplo.com`);
    await p.getByLabel('Crea una contraseña').fill('una-clave-larga-1');
    await p.locator('.casilla input').nth(0).check();
    await p.locator('.casilla input').nth(1).check();
    await p.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
    const codigo = p.locator('#lle-codigo');
    const hayCodigo = await codigo.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    check(hayCodigo && (await codigo.getAttribute('autocomplete')) === 'one-time-code' && /Escríbelo aquí/.test(await p.locator('.acceso-caja').textContent()),
      'con el correo, «Revisa tu correo» pide el código en la propia app (con el autocompletar del iPhone)');
    await codigo.fill('000000');
    await p.getByRole('button', { name: 'Confirmar mi cuenta' }).click();
    check(/no vale o ha caducado/.test(await p.locator('.acceso-caja .error').textContent({ timeout: 8000 }).catch(() => '')), 'el código que no vale: lo dice y deja pedir otro');
    await codigo.fill('123456');
    await p.getByRole('button', { name: 'Confirmar mi cuenta' }).click();
    const planes = p.locator('.esc-planes');
    const hayPlanes = await planes.waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
    // (18/12/2026) los planes y «Qué pasa al suscribirte» llegan un momento después que la pantalla (se cargan los precios):
    // leerla antes era lo que hacía fallar esta parte a la primera una de cada pocas veces
    await p.locator('.esc-pasos').waitFor({ timeout: 15000 }).catch(() => {});
    const tpl = hayPlanes ? await planes.textContent() : '';
    check(hayPlanes && /Tu plan\s*Torso y pierna · Máquinas y mancuernas · 4 días · Gimnasio/.test(tpl) && /empiezas el lunes/.test(tpl), 'con el código bueno, los planes, con «Tu plan» arriba (y su lunes)');
    check(/Tus preguntas de salud\./.test(tpl) && /La de tu plan sale la primera/.test(tpl) && !/Unos minutos: tu experiencia/.test(tpl), '«Qué pasa al suscribirte», a su medida: solo le queda lo de salud');
    check(/Encaja con tu objetivo: ganar músculo/.test(tpl), 'en «Entrenamiento y nutrición», que encaja con su objetivo');
    check(!(await desborda(p)), 'los planes no se salen de la pantalla');
    await ctx.close();
  }

  // ---------------------------------------------------------------- con Apple: un toque, y su nombre
  {
    const plan = { respuestas: { objetivos: ['fuerza'], experiencia: '1_3', dias_semana: 3, minutos_sesion: 60, lugar: 'gimnasio',
      gustos: { ahora: 'si', tecnica: 'si', barra: 'si', prioridad: 'equilibrado', otro: 'no', mayor: 'no' } },
    rutina: '3 días · Full body · B · Máquinas y mancuernas', primeras: false, titulo: 'Cuerpo entero · Máquinas y mancuernas', dias: 3, sitio: 'Gimnasio', usada: false, t: Date.now() };
    const { ctx, p } = await abrir({ sembrar: plan });
    await p.locator('.lle-espera').waitFor({ timeout: 30000 });
    await p.getByRole('button', { name: 'Seguir con mi plan' }).click();
    await p.getByRole('button', { name: /Continuar con Apple/ }).click();
    check(/aceptar la política de privacidad/.test(await p.locator('.acceso-caja .error').textContent({ timeout: 5000 }).catch(() => '')), 'con Apple también hace falta aceptar la política antes');
    await p.locator('.casilla input').nth(0).check();
    await p.locator('.casilla input').nth(1).check();
    await p.getByRole('button', { name: /Continuar con Apple/ }).click();
    const hayPlanes = await p.locator('.esc-planes').waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
    await p.waitForTimeout(800);
    const nombre = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('fbe-demo-esencial-v2') || '{}'); const u = (d.auth_users || []).find((x) => /privaterelay/.test(x.email)); return (d.perfiles || []).find((x) => x.id === u?.id)?.nombre || null; });
    check(hayPlanes && nombre === 'Lucía Prueba', `con Apple, un toque: los planes, y su nombre de Apple en su perfil («${nombre}»)`);
    await ctx.close();
  }

  // ---------------------------------------------------------------- en el navegador, la entrada de siempre
  {
    const { ctx, p } = await abrir({ app: false });
    const form = await p.locator('input[type="password"]').first().waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
    check(form && !(await p.locator('.lle-portada').count()), 'en el navegador (sin la app de iPhone), la entrada de siempre, sin portada');
    await ctx.close();
  }

  // ---------------------------------------------------------------- después de pagar: Marina, suscrita con Apple, con su plan
  {
    const plan = { respuestas: { objetivos: ['musculo'], experiencia: '1_3', dias_semana: 4, minutos_sesion: 60, lugar: 'gimnasio', material: [],
      gustos: { ahora: 'si', tecnica: 'si', barra: 'si', prioridad: 'equilibrado', otro: 'no', mayor: 'no' } },
    rutina: '4 días · Torso-pierna · B · Máquinas y mancuernas', primeras: false, titulo: 'Torso y pierna · Máquinas y mancuernas', dias: 4, sitio: 'Gimnasio', usada: false, t: Date.now() };
    const { ctx, p } = await abrir({ llegada: false, sembrar: plan });
    // (entra una vez para que la demo guarde su copia; se le pone «suscrita con Apple», como lo deja el servidor, y se vuelve a abrir)
    await p.getByRole('button', { name: /Marina/ }).first().click({ timeout: 30000 });
    await p.locator('.bienvenida.prm').waitFor({ timeout: 30000 }).catch(() => {});
    // (lo contestado ya ha pasado a su cuestionario: si no, la demo guardaría después su copia sin lo de Apple)
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('fbe-llegada-esencial') || '{}').usada === true, null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(1200);
    await p.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('fbe-demo-esencial-v2') || 'null');
      const a = (d?.atletas || []).find((x) => /^Marina/.test(x.nombre));
      if (!a) return;
      a.esencial_apple = true;
      localStorage.setItem('fbe-demo-esencial-v2', JSON.stringify(d));
    });
    await p.reload();
    const bienv = p.locator('.bienvenida.prm');
    const hayB = await bienv.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
    const tb = hayB ? await bienv.textContent() : '';
    check(hayB && /Ya eres de FBE Esencial/.test(tb) && /Tu plan: Torso y pierna · Máquinas y mancuernas · 4 días · Gimnasio/.test(tb) && /Lo que te queda/.test(tb) && /Tu salud y tus lesiones/.test(tb),
      `tras pagar: «Ya eres de FBE Esencial», con su plan y lo que le queda${hayB && /Ya eres/.test(tb) ? '' : ` (sale: ${hayB ? tb.slice(0, 160) : 'nada'})`}`);
    await bienv.getByRole('button', { name: 'Saltar' }).click();
    const fila = await p.waitForFunction(() => { const d = JSON.parse(localStorage.getItem('fbe-demo-esencial-v2') || '{}'); const a = (d.atletas || []).find((x) => /^Marina/.test(x.nombre)); return (d.cuestionarios || []).find((c) => c.atleta_id === a?.id) || null; }, null, { timeout: 15000 })
      .then((h) => h.jsonValue()).catch(() => null);
    check(fila && fila.objetivos?.[0] === 'musculo' && fila.dias_semana === 4 && fila.lugar === 'gimnasio' && fila.gustos?.prioridad === 'equilibrado' && !fila.completado_en && fila.activo == null,
      'lo que contestó pasa a su cuestionario (sin salud y sin darlo por terminado)');
    const usada = await p.evaluate(() => JSON.parse(localStorage.getItem('fbe-llegada-esencial') || '{}').usada);
    check(usada === true, 'y su llegada queda como usada (no vuelve a pasar)');
    // su cuestionario se abre en «Tu salud»
    for (let i = 0; i < 5; i++) { const d = p.locator('[aria-modal="true"]').last(); if (!(await d.isVisible().catch(() => false))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
    const hero = p.locator('section.hero-espera');
    await hero.first().waitFor({ timeout: 15000 }).catch(() => {});
    await hero.getByRole('button', { name: /Empezar|Seguir/ }).first().click();
    const hoja = p.locator('[aria-modal="true"]').last();
    await hoja.getByRole('button', { name: 'Siguiente' }).waitFor({ timeout: 15000 }).catch(() => {});
    const th = await hoja.textContent().catch(() => '');
    check(/Paso 4 de 5/.test(th) && /Sigues donde lo dejaste/.test(th), 'su cuestionario se abre en «Tu salud» (paso 4 de 5): lo demás ya está');
    await ctx.close();
  }
  check(!errores.length, `sin errores en la página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}
