// Ajustes y seguimiento (17/12/2026; «claude/propuesta-esencial-siguiente.md», puntos 1-4 y 7-10, aprobados por Pelayo a las
// 15:06), en la demo de FBE Esencial con Tomás (semana 5):
//   · Perfil → Tú: «Lo que la app sabe de ti» (sus tres apartados, con sus respuestas; «Cambiar mis días» abre su hoja en
//     Hoy) y, en lugar de sus cifras repetidas, el camino a Progreso;
//   · Ajustes: «Este móvil» en cuatro apartados con su acceso arriba, el buscador que sigue encontrando cada ajuste, «Tu
//     suscripción» arriba de Cuenta, sin directos en «Guías y recursos» y el resumen de las notificaciones sin «tu»;
//   · Progreso: tu semana base en Resumen y tus pruebas en Cuerpo;
//   · la imagen de «Lo que llevas» (su dibujo, de 1080 × 1350);
//   · y en la app de iPhone simulada, el reloj solo por «Tu iPhone y tu reloj».
//   Dentro de e2e.test.mjs:  const { probarAjustesSeguimiento } = await import('./e2e-ajustes-seguimiento.mjs'); await probarAjustesSeguimiento({ navegador, check });
import { readdirSync } from 'node:fs';
import { irAAjustes, irASeccion } from './secciones.mjs';

export async function probarAjustesSeguimiento({ navegador, check, base = 'http://localhost:4174' }) {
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
  const entrar = async (ctx) => {
    await ctx.addInitScript(() => { try { localStorage.setItem('fbe-escena-200', '1'); localStorage.setItem('fbe-avisos-apilados', '0'); } catch { /* */ } });
    const p = await ctx.newPage();
    p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => errores.push(String(e.message)));
    await p.goto(`${base}/?demo=esencial`);
    await p.getByRole('button', { name: /Tomás/ }).first().click();
    await p.locator('nav.tabs, .bienvenida').first().waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar|Empezar/ }).first().click({ timeout: 2500 }).catch(() => {});
    await cerrar(p);
    return p;
  };

  // ---------------------------------------------------------------- en el navegador
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce' });
  const p = await entrar(ctx);

  // Perfil → Tú: «Lo que la app sabe de ti» y el camino a Progreso
  await irASeccion(p, 'Perfil');
  await p.locator('.perfil').first().waitFor();
  await cerrar(p);
  const sabe = p.getByRole('button', { name: 'Lo que la app sabe de ti' });
  check(await sabe.waitFor({ timeout: 8000 }).then(() => true, () => false), '(4) en Perfil → Tu plan, «Lo que la app sabe de ti»');
  await sabe.click();
  const hs = p.getByRole('dialog', { name: 'Lo que la app sabe de ti' });
  await hs.waitFor();
  await hs.locator('[data-sabe="rutina"] [data-dato="dias"]').waitFor();
  const apartados = await hs.locator('[data-sabe]').evaluateAll((xs) => xs.map((x) => x.dataset.sabe));
  const dias = (await hs.locator('[data-sabe="rutina"] [data-dato="dias"]').textContent()) || '';
  check(apartados.join() === 'rutina,semana,nada' && /2 días/.test(dias) && /como mucho 4/.test(dias), `(4) sus tres apartados, con sus respuestas y lo que cambia cada una («${dias.slice(0, 80)}…»)`);
  check(/No quita ejercicios de tu rutina/.test(await hs.locator('[data-dato="evitar"]').textContent()), '(4) y lo que no cambia su plan, dicho claro');
  await hs.getByRole('button', { name: /^Cambiar mis días/ }).click();
  const dDias = p.getByRole('dialog', { name: 'Elige tus días' });
  check(await dDias.waitFor({ timeout: 10000 }).then(() => true, () => false), '(4) «Cambiar mis días» abre su hoja en Hoy');
  await cerrar(p);

  await irASeccion(p, 'Perfil');
  await p.locator('.perfil').first().waitFor();
  await cerrar(p);
  const camino = p.locator('.sgm-a-progreso');
  await camino.waitFor({ timeout: 10000 }).catch(() => {});
  check(await camino.count() === 1 && await p.locator('#perfil-constancia-t').count() === 0 && await p.locator('#perfil-cifras-t').count() === 0,
    '(10) en su Perfil, ni sus cifras ni su constancia: el camino a Progreso');
  await camino.click();
  check(await p.getByRole('heading', { name: 'Tu progreso' }).waitFor({ timeout: 8000 }).then(() => true, () => false), '(10) que lleva a Progreso');

  // Progreso: tu semana base en Resumen y tus pruebas en Cuerpo
  await cerrar(p);
  const smb = p.locator('.smb-progreso');
  check(await smb.waitFor({ timeout: 12000 }).then(() => true, () => false) && await smb.locator('.smb-pieza').count() === 4, '(7) en Progreso → Resumen, tu semana base con sus cuatro piezas');
  await p.getByRole('tab', { name: 'Cuerpo' }).first().click();
  const pr = p.locator('.sgm-pruebas');
  await pr.waitFor({ timeout: 12000 }).catch(() => {});
  const filas = await pr.locator('.sgm-pr-fila').evaluateAll((xs) => xs.map((x) => x.dataset.prueba));
  check(filas.join() === 'silla,equilibrio,cintura' && /14 veces/.test(await pr.textContent()) && /no cambian tu plan/.test(await pr.textContent()),
    `(8) en Progreso → Cuerpo, sus pruebas de partida (${filas.join(', ')})`);

  // Ajustes
  await irAAjustes(p);
  const grupos = ['Apariencia', 'Lectura y accesibilidad', 'Durante la sesión', 'Privacidad y vídeos'];
  await p.locator('#grupo-apariencia').waitFor();
  const chips = await p.locator('.ajustes-indice .chip').allTextContents();
  check(grupos.every((g) => chips.includes(g)), `(1) «Este móvil», en cuatro apartados con su acceso arriba (${chips.join(' · ')})`);
  check(await p.locator('#grupo-lectura').locator('xpath=ancestor::section[1]').locator('#aj-zurdo').count() === 1
    && await p.locator('#grupo-en-sesion').locator('xpath=ancestor::section[1]').getByRole('switch', { name: /Modo gimnasio/ }).count() === 1, '(1) cada ajuste en su apartado (el modo zurdo en Lectura; el gimnasio, en Durante la sesión)');
  await p.getByRole('searchbox', { name: 'Buscar en tu perfil' }).fill('libras');
  const res = p.locator('.indice-resultados .indice-resultado', { hasText: 'Unidad de las cargas' }).first();
  check(await res.waitFor({ timeout: 6000 }).then(() => true, () => false) && /Durante la sesión/.test(await res.textContent()), '(1) el buscador sigue encontrando cada ajuste («libras»: Unidad de las cargas, en Durante la sesión)');
  await p.getByRole('searchbox', { name: 'Buscar en tu perfil' }).fill('');
  const notis = (await p.locator('#grupo-este-movil').locator('xpath=ancestor::section[1]').textContent()) || '';
  check(/cuestionario/.test(notis) && !/,\s*tu,/.test(notis), '(3) el resumen de las notificaciones dice «cuestionario», no «tu»');
  check(!/Directo de dudas/.test((await p.locator('#grupo-guias').locator('xpath=ancestor::section[1]').textContent().catch(() => '')) || ''), '(3) sin directos en «Guías y recursos»');
  const sus = p.getByRole('button', { name: 'Tu suscripción', exact: true });
  check(await sus.isVisible().catch(() => false), '(3) «Tu suscripción», en Cuenta');
  await sus.click();
  check(await p.getByRole('dialog', { name: 'Tu suscripción' }).waitFor({ timeout: 8000 }).then(() => true, () => false), '(3) que abre la hoja de su suscripción');
  await cerrar(p);

  // (9) la imagen de lo que llevas: el dibujo de verdad (su trozo, como lo carga la app al pulsar «Compartirlo en una imagen»;
  // en la demo nadie lleva aún dos semanas con la misma rutina, así que la hoja dice «Aún no hay bastante que comparar»)
  const trozo = readdirSync(new URL('../dist/chunks/', import.meta.url)).find((f) => /^TarjetaLlevas-.*\.js$/.test(f));
  const tam = trozo ? await p.evaluate(async (u) => {
    const m = await import(u);
    const blob = await m.dibujarLlevas({ titulo: 'Mis 12 semanas', cifras: [[24, 'sesiones'], [12, 'semanas']], lineas: [{ nombre: 'Prensa de piernas', texto: '+25 kg', detalle: 'de 60 a 85 kg' }], suben: 4, de: 5 });
    const bm = await createImageBitmap(blob);
    return [bm.width, bm.height, blob.type];
  }, `${base}/chunks/${trozo}`).catch((e) => [0, 0, String(e.message)]) : [0, 0, 'sin trozo'];
  check(tam[0] === 1080 && tam[1] === 1350 && tam[2] === 'image/png', `(9) la imagen de lo que llevas: un PNG de 1080 × 1350 (${tam.join(' · ')})`);
  check(!errores.length, `sin errores en la página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
  await ctx.close();

  // ---------------------------------------------------------------- en la app de iPhone simulada: el reloj
  const app = await navegador.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce' });
  await app.addInitScript(() => {
    const vacio = async () => ({});
    const oyente = async () => ({ remove: vacio });
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {
      FbeApp: {
        accesosRapidos: vacio, iaEstado: async () => ({ modelo: 'no', fotos: false, voz: 'no' }), indexar: vacio, borrarIndice: vacio, pedirValoracion: vacio,
        comidaEstado: async () => ({ codigos: false, etiquetas: false, ia: 'no' }), addListener: oyente,
        comprasEntorno: async () => ({ entorno: 'sandbox' }), comprasProductos: async () => ({ productos: [] }),
        comprasActivas: async () => ({ compras: [] }), comprasRestaurar: async () => ({ compras: [] }), comprasGestionar: vacio, comprasComprar: async () => ({ estado: 'cancelada' }),
      },
      FbeWidgets: { guardar: vacio, recoger: async () => ({ marcas: [] }), borrar: vacio, descansoEstado: async () => ({ activo: false }), seriesHechas: async () => ({ lista: [] }), addListener: oyente },
      App: { addListener: oyente }, StatusBar: { setStyle: vacio }, SplashScreen: { hide: vacio }, Health: { isAvailable: async () => ({ available: false }) },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), schedule: vacio, cancel: vacio, addListener: oyente },
      PushNotifications: { checkPermissions: async () => ({ receive: 'granted' }), addListener: oyente, getDeliveredNotifications: async () => ({ notifications: [] }), removeDeliveredNotifications: vacio },
    } };
  });
  const q = await entrar(app);
  await irAAjustes(q);
  await q.locator('#grupo-apariencia').waitFor();
  check(await q.getByRole('button', { name: 'Tu iPhone y tu reloj' }).isVisible().catch(() => false) && await q.locator('#grupo-reloj').count() === 0,
    '(2) en la app, el reloj solo por «Tu iPhone y tu reloj» (sin el atajo de antes)');
  await app.close();
}
