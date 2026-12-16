// (Tanda de diciembre, 14/12/2026) Lo nuevo con la app de iPhone simulada (Capacitor y los plugins FbeApp y FbeWidgets de
// mentira, que apuntan lo que reciben):
//   · Ana: al entrar, los accesos rápidos del icono; en la sesión, la serie que toca va a la pantalla bloqueada con su
//     marca, y «Hecha» (desde allí o desde el reloj) la apunta al volver a la app, con lo que se cambió en el reloj;
//     «Escuchar la guía» en Aprende (con sus partes y sus mandos, y al acabar vuelve el botón).
//   · (Pelayo, 14/12 a las 13:22: «Opción B») «Tu medicación y el ejercicio» en Perfil para FBE Equipo: Ana, en la app,
//     la trae de Salud y la guarda; Rubén, en el navegador, ve reconocido lo que escribió; Ana, en el navegador, no la ve.
//   · En el navegador: «Tu año» acaba en «Mis objetivos para el año que viene», que abre el cuestionario de objetivos (en
//     diciembre y enero).
//   Dentro de e2e.test.mjs:  const { probarTandaDic } = await import('./e2e-tanda-dic.mjs'); await probarTandaDic({ navegador, check });
import { irASeccion } from './secciones.mjs';

function capacitor() {
  const vacio = async () => ({});
  window.__oyentes = {};
  window.__accesos = [];
  window.__vivo = [];
  window.__hechas = [];
  window.__lectura = [];
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      FbeApp: {
        accesosRapidos: async ({ items }) => { window.__accesos.push(items); return { puestos: items.length }; },
        leerEnVoz: async (o) => { window.__lectura.push(o); return { total: o.partes.length }; },
        lecturaMando: async ({ accion }) => { window.__lectura.push({ accion }); return { leyendo: accion !== 'parar' }; },
        lecturaEstado: async () => ({ leyendo: true, pausa: false, parte: 0 }),
        iaEstado: async () => ({ modelo: 'no', fotos: false, voz: 'no' }),
        indexar: vacio, borrarIndice: vacio, pedirValoracion: vacio, recetasVisual: async () => ({ guardadas: 0 }), pantallaReceta: vacio,
        comidaEstado: async () => ({ codigos: false, etiquetas: false, ia: 'no' }),
        addListener: async (n, f) => { window.__oyentes[`a:${n}`] = f; return { remove: vacio }; },
      },
      FbeWidgets: {
        guardar: vacio, recoger: async () => ({ marcas: [] }), borrar: vacio,
        descansoEmpezar: async () => ({ ok: true }), descansoTerminar: vacio, descansoEstado: async () => ({ activo: false }),
        sesionVivo: async (e) => { window.__vivo.push(e); return { ok: true }; },
        seriesHechas: async () => { const l = window.__hechas; window.__hechas = []; return { lista: l }; },
        addListener: async (n, f) => { window.__oyentes[`w:${n}`] = f; return { remove: vacio }; },
      },
      App: { addListener: async (n, f) => { window.__oyentes[`app:${n}`] = f; return { remove: vacio }; } },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), schedule: vacio, cancel: vacio, addListener: vacio },
      PushNotifications: { checkPermissions: async () => ({ receive: 'granted' }), addListener: vacio, getDeliveredNotifications: async () => ({ notifications: [] }), removeDeliveredNotifications: vacio },
      StatusBar: { setStyle: vacio }, SplashScreen: { hide: vacio }, Health: { isAvailable: async () => ({ available: false }) },
      FbeSalud: { medicacionDisponible: async () => ({ si: true }), medicacionSalud: async () => ({ estado: 'si', lista: [{ nombre: 'Atorvastatina 20 mg', apodo: 'la del colesterol' }] }) },
    },
  };
}

export async function probarTandaDic({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  async function abrir({ app = true } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    if (app) await p.addInitScript(capacitor);
    await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); } catch { /* */ } });
    await p.goto(`${base}/?demo`);
    return { ctx, p };
  }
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
  const entrar = async (p, quien) => {
    await p.getByRole('button', { name: new RegExp(quien) }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 1500 }).catch(() => {});
    await cerrar(p);
  };
  const espera = async (p, fn, arg, ms = 10000) => p.waitForFunction(fn, arg, { timeout: ms }).then(() => true).catch(() => false);

  // ---------------------------------------------------------------- Ana, con la app de iPhone
  {
    const { ctx, p } = await abrir();
    try {
      await entrar(p, 'Ana');
      // (3) los accesos rápidos del icono
      const conAccesos = await espera(p, () => window.__accesos.length > 0);
      const ids = conAccesos ? await p.evaluate(() => window.__accesos.at(-1).map((a) => a.id)) : [];
      check(conAccesos && ids[0] === 'sesion' && ids.includes('buscar') && ids.length <= 4, `al entrar, los accesos rápidos del icono (${ids.join(', ')})`);

      // (1) la sesión: la serie que toca, con su marca, a la pantalla bloqueada
      await p.locator('.tab', { hasText: 'Hoy' }).first().click().catch(() => {});
      await p.getByRole('button', { name: /Empezar sesión|Continuar sesión|Empezar la sesión/ }).first().click({ timeout: 15000 });
      const portada = p.locator('.portada-vista');
      const conPortada = await portada.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      if (conPortada) await portada.getByRole('button', { name: /^\s*Empezar\s*$/ }).last().click();
      await p.locator('.ejercicio').first().waitFor({ timeout: 15000 });
      // (16/12/2026) desde «Empezar», sin apuntar nada en el móvil, el reloj ya tiene la sesión con la primera serie lista
      if (conPortada) {
        const yaEnReloj = await espera(p, () => window.__vivo.some((v) => v.hechas === 0 && v.marca && /:1$/.test(v.marca)), null, 12000);
        const v0 = yaEnReloj ? await p.evaluate(() => window.__vivo.find((v) => v.hechas === 0 && v.marca)) : null;
        check(yaEnReloj && Number.isInteger(v0.reps) && v0.reps > 0 && v0.desde > 0 && !(await p.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('fbe-en-curso-') && localStorage.getItem(k)))),
          `al pulsar «Empezar», el reloj y la pantalla bloqueada ya tienen la sesión con la primera serie para «Hecha» (${v0 ? `${v0.kg ?? '—'} × ${v0.reps}` : 'nada'}), sin la píldora`);
      }
      await cerrar(p);
      const ej = p.locator('.ejercicio').first();
      if (!(await ej.locator('.serie').count())) { await ej.locator('summary, .ejercicio-cab, h3, h2, button').first().click(); await ej.locator('.serie').first().waitFor({ timeout: 8000 }); }
      const kg = ej.getByLabel(/^(Kilos|Libras)[^·]* de la serie 1/).first();
      if (await kg.count()) { const v = await kg.inputValue(); if (!v) await kg.fill('40'); }
      const reps = ej.getByLabel('Repeticiones de la serie 1');
      if (!(await reps.inputValue())) await reps.fill('8');
      const teclado = p.locator('.teclado-serie');
      if (await teclado.count()) await teclado.getByRole('button', { name: 'Ocultar el teclado' }).click({ timeout: 4000 }).catch(() => {});
      await ej.getByRole('button', { name: 'Marcar la serie 1 como hecha' }).click();
      await ej.getByRole('button', { name: 'Quitar la serie 1' }).waitFor({ timeout: 8000 });
      const t = p.locator('.temporizador');
      if (await t.waitFor({ timeout: 6000 }).then(() => true).catch(() => false)) await t.getByRole('button', { name: /^(Saltar|Cerrar)$/ }).first().click({ timeout: 4000 }).catch(() => {});
      const conMarca = await espera(p, () => window.__vivo.some((v) => v.marca && /:2$/.test(v.marca)), null, 12000);
      const vivo = conMarca ? await p.evaluate(() => window.__vivo.filter((v) => v.marca).at(-1)) : null;
      check(conMarca && Number.isInteger(vivo.reps) && vivo.reps > 0 && vivo.descanso >= 0 && ['kg', 'lb'].includes(vivo.unidad) && vivo.paso > 0,
        `entre series, la pantalla bloqueada y el reloj saben qué serie toca, con lo propuesto y su descanso (${vivo ? `${vivo.kg ?? '—'} × ${vivo.reps}, ${vivo.descanso} s` : 'nada'})`);
      // «Hecha» desde el reloj (con 9 repeticiones): llega como aviso y se apunta la serie 2, a la hora en que se marcó
      if (vivo) {
        await p.evaluate((m) => { window.__hechas = [{ marca: m, t: Date.now() - 4000, reps: 9 }]; window.dispatchEvent(new CustomEvent('fbe-descanso', { detail: { accion: 'hecha', marca: m } })); }, vivo.marca);
        const apuntada = await ej.getByRole('button', { name: 'Quitar la serie 2' }).waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
        check(apuntada && (await ej.getByLabel('Repeticiones de la serie 2').inputValue().catch(() => '')) === '9', '«Hecha» fuera de la app: al volver, la serie 2 queda apuntada (con las 9 repeticiones del reloj)');
        // una que ya no toca (otra marca), no se apunta
        await p.evaluate(() => { window.__hechas = [{ marca: 'otra:9', t: Date.now() }]; window.dispatchEvent(new CustomEvent('fbe-descanso', { detail: { accion: 'hecha' } })); });
        await p.waitForTimeout(800);
        check(await ej.getByRole('button', { name: 'Quitar la serie 3' }).count() === 0, 'una serie que ya no toca no se apunta');
      }
      await p.locator('.temporizador').getByRole('button', { name: /^(Saltar|Cerrar)$/ }).first().click({ timeout: 3000 }).catch(() => {});

      // (4) escuchar una guía
      await p.goto(`${base}/?demo`);
      await p.locator('nav.tabs').waitFor({ timeout: 30000 });
      await cerrar(p);
      await irASeccion(p, 'Aprende');
      await p.locator('.tarjeta-guia', { hasText: 'Pectoral' }).first().click();
      await p.locator('.lector-guia .guia-seccion').first().waitFor({ timeout: 10000 });
      const boton = p.getByRole('button', { name: 'Escuchar la guía' });
      check(await boton.count() === 1, 'en la guía, «Escuchar la guía» (en la app de iPhone)');
      await boton.click();
      const leida = await espera(p, () => window.__lectura.some((x) => x.partes));
      const pedida = leida ? await p.evaluate(() => window.__lectura.find((x) => x.partes)) : null;
      check(!!pedida && pedida.de === 'Guía' && pedida.partes.length >= 4 && pedida.partes.every((x) => !/\*\*|https?:\/\//.test(x.texto)) && pedida.partes.some((x) => x.titulo === 'Para llevarte a casa'),
        `la voz del iPhone la lee por partes, sin marcas ni enlaces (${pedida?.partes.length || 0} partes)`);
      const mandos = p.getByRole('group', { name: /^Escuchando/ });
      check(await mandos.waitFor({ timeout: 5000 }).then(() => true).catch(() => false) && /Parte 1 de \d+/.test(await mandos.innerText()), 'mientras suena: la parte, pausa, siguiente y parar');
      await p.evaluate(() => window.__oyentes['a:lectura']?.({ estado: 'leyendo', parte: 2, total: 6 }));
      check(await espera(p, () => /Parte 3 de 6/.test(document.querySelector('.escuchar-mandos')?.textContent || ''), null, 4000), 'lo que se toca en la pantalla de bloqueo se ve en la app (parte 3 de 6)');
      await p.evaluate(() => window.__oyentes['a:lectura']?.({ estado: 'fin', parte: 5, total: 6 }));
      check(await boton.waitFor({ timeout: 4000 }).then(() => true).catch(() => false), 'al acabar, vuelve «Escuchar la guía»');
    } catch (e) {
      errores.push(`Ana (app) se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
    }
    await ctx.close();
  }

  // ---------------------------------------------------------------- (Opción B) «Tu medicación y el ejercicio» en FBE Equipo
  const filaMed = (p) => p.locator('section[aria-labelledby="grupo-asesoria"] li', { hasText: 'Tu medicación y el ejercicio' }); // (#grupo-asesoria es el título; la lista va al lado)
  {
    const { ctx, p } = await abrir();
    try {
      await entrar(p, 'Ana');
      await irASeccion(p, 'Perfil');
      await p.locator('#grupo-asesoria').waitFor({ timeout: 15000 });
      const fila = filaMed(p);
      check(await fila.waitFor({ timeout: 8000 }).then(() => true).catch(() => false), 'FBE Equipo, en la app de iPhone: «Tu medicación y el ejercicio» en Perfil (aunque no marcara medicación)');
      await fila.getByRole('button', { name: 'Ver' }).click();
      const h = p.getByRole('dialog', { name: 'Tu medicación y el ejercicio' });
      await h.waitFor({ timeout: 8000 });
      check(/Si tomas medicación a diario, puedes traerla de la app Salud/.test(await h.innerText()), 'sin medicación en su cuestionario: «Si tomas medicación a diario, puedes traerla de la app Salud…»');
      await h.getByRole('button', { name: 'Traer de Salud' }).click();
      const rec = h.locator('#mde-rec-t');
      const traida = await h.getByText(/^De la app Salud: Atorvastatina 20 mg \(«la del colesterol»\)/).waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      check(traida && /Atorvastatina/i.test(await h.innerText()) && await rec.count() > 0, 'trae de Salud y lo reconoce con los nombres de Pauta Activa');
      check(/la ves tú y la ve tu coach\./.test(await h.innerText()), 'quien la ve además de él: «tu coach» (no Pelayo)');
      const guardar = h.getByRole('button', { name: 'Guardar mi lista' });
      if (await guardar.count()) {
        await guardar.click();
        check(await h.getByText(/^Tu lista está guardada en tu ficha desde el/).waitFor({ timeout: 8000 }).then(() => true).catch(() => false), 'y se guarda en su ficha si confirma su lista');
      } else check(false, 'con su consentimiento de salud, «Guardar mi lista»');
    } catch (e) {
      errores.push(`la medicación en la app se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
    }
    await ctx.close();
  }
  {
    const { ctx, p } = await abrir({ app: false });
    try {
      await entrar(p, 'Rubén');
      await irASeccion(p, 'Perfil');
      await p.locator('#grupo-asesoria').waitFor({ timeout: 15000 });
      const fila = filaMed(p);
      check(await fila.waitFor({ timeout: 8000 }).then(() => true).catch(() => false), 'en el navegador, a quien marcó medicación también le sale (Rubén)');
      await fila.getByRole('button', { name: 'Ver' }).click();
      const h = p.getByRole('dialog', { name: 'Tu medicación y el ejercicio' });
      await h.waitFor({ timeout: 8000 });
      await h.locator('#mde-rec-t').waitFor({ timeout: 8000 });
      const t = await h.innerText();
      check(/Enalapril/.test(t) && /En tus preguntas de salud escribiste/.test(t) && await h.getByRole('button', { name: 'Traer de Salud' }).count() === 0, 'reconoce lo que escribió (enalapril) y, fuera de la app, sin «Traer de Salud»');
    } catch (e) {
      errores.push(`la medicación de Rubén se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
    }
    await ctx.close();
  }

  // ---------------------------------------------------------------- en el navegador: «Tu año» y los objetivos
  {
    const { ctx, p } = await abrir({ app: false });
    try {
      await entrar(p, 'Ana');
      check(await p.evaluate(() => !document.querySelector('.escuchar-b')), 'en el navegador no sale nada de la voz del iPhone');
      await irASeccion(p, 'Perfil');
      await p.locator('#grupo-asesoria').waitFor({ timeout: 15000 });
      await p.waitForTimeout(1500);
      check(await filaMed(p).count() === 0, 'en el navegador, a quien no marcó medicación no le sale (Ana)');
      const mes = new Date().toLocaleString('en-CA', { timeZone: 'Europe/Madrid', month: '2-digit' });
      if (mes === '12' || mes === '01') {
        await irASeccion(p, 'Progreso');
        const fila = p.locator('.fila-anio');
        if (await fila.waitFor({ timeout: 12000 }).then(() => true).catch(() => false)) {
          await fila.scrollIntoViewIfNeeded();
          await fila.click();
          const h = p.locator('.historia-anio');
          await h.waitFor({ timeout: 8000 });
          for (let k = 0; k < 14; k++) {
            const sig = h.locator('.historia-zona.siguiente');
            if ((await sig.getAttribute('aria-label')) === 'Cerrar tu año') break;
            await sig.click();
            await p.waitForTimeout(150);
          }
          const etq = await h.locator('.historia-etq').first().innerText();
          check(/^Para \d{4}$/.test(etq.trim()) && await h.locator('.anio-objetivos').count() === 1, `«Tu año» acaba en tus objetivos para el siguiente («${etq.trim()}»)`);
          await h.locator('.anio-objetivos').click();
          check(await p.getByRole('dialog', { name: 'Tus objetivos' }).waitFor({ timeout: 6000 }).then(() => true).catch(() => false), '«Mis objetivos para …» abre el cuestionario de objetivos (a su coach)');
        } else check(false, 'en Progreso no sale «Tu año» en diciembre');
      }
    } catch (e) {
      errores.push(`navegador se ha parado: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
    }
    await ctx.close();
  }
  check(errores.length === 0, `la tanda de diciembre, sin errores${errores.length ? `: ${errores.slice(0, 5).join(' ;; ')}` : ''}`);
}
