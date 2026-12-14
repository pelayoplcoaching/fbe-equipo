// (IA del iPhone, tercera tanda, 14/12/2026) Lo nuevo con la app de iPhone simulada (Capacitor y el plugin FbeApp de
// mentira: el «modelo» contesta según sus instrucciones, la «voz» devuelve una frase fija y la «foto» unas recetas):
//   · Carlos: «Pregunta a las guías» en «Buscar en la app» (y abrir su párrafo), la pregunta que llega de Siri, el check-in
//     hablando (rellena lo dicho y lleva al repaso, sin enviar), las recetas parecidas a una foto y «¿Qué ceno?» desde Siri.
//   · Pelayo: «Elegir de tus respuestas» en el chat de Rubén (va al cuadro, sin enviar) e «Importar» una rutina en «Nuevo
//     bloque» de Ana (lo dudoso, marcado; el bloque, en borrador, con sus sesiones y ejercicios).
//   · En el navegador (sin la app), nada de esto sale.
//   Dentro de e2e.test.mjs:  const { probarIA3 } = await import('./e2e-ia3.mjs'); await probarIA3({ navegador, check });
import { irASeccion } from './secciones.mjs';

function capacitor() {
  const vacio = async () => ({});
  window.__oyentes = {};
  window.__ia = [];
  window.__slugs = [];
  const responde = (i, t) => {
    if (/respuestas que el entrenador ya tiene escritas/.test(i)) return '2, 1';
    if (/p\u00e1rrafos numerados de esas gu\u00edas/.test(i)) return '1';
    if (/check-in semanal/.test(i)) return 'energia: 2\nmotivacion: 5\nnotas: El martes me molestó el hombro en el press.';
    if (/dictado al terminar su entrenamiento/.test(i)) return t;
    if (/ejercicio de gimnasio, tal como lo escribi\u00f3/.test(i)) return '1';
    return '0';
  };
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      FbeApp: {
        iaEstado: async () => ({ modelo: 'si', fotos: false, voz: 'si' }),
        iaResponder: async ({ instrucciones, texto }) => { window.__ia.push(String(instrucciones).slice(0, 50)); return { texto: responde(String(instrucciones), String(texto)) }; },
        vozPermiso: async () => ({ voz: 'si' }),
        vozEscuchar: async () => ({ texto: 'He dormido unas seis horas y media, bastante cansado, y el martes me molestó el hombro en el press', motivo: null }),
        vozParar: vacio,
        recetasDeFoto: async () => ({ recetas: window.__slugs, etiquetas: ['salmon'] }),
        leerTextoFoto: async () => ({ lineas: ['Día 1', 'Press banca 4x6-8'] }),
        recetasVisual: async () => ({ guardadas: 0 }), pantallaReceta: vacio, indexar: vacio, borrarIndice: vacio, pedirValoracion: vacio,
        comidaEstado: async () => ({ codigos: false, etiquetas: false, ia: 'no' }),
        addListener: async () => ({ remove: vacio }),
      },
      FbeWidgets: { guardar: vacio, recoger: async () => ({ marcas: [] }), borrar: vacio, descansoEstado: async () => ({ activo: false }), addListener: async () => ({ remove: vacio }) },
      App: { addListener: async (n, f) => { window.__oyentes[`app:${n}`] = f; return { remove: vacio }; } },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), schedule: vacio, cancel: vacio, addListener: vacio },
      PushNotifications: { checkPermissions: async () => ({ receive: 'granted' }), addListener: vacio, getDeliveredNotifications: async () => ({ notifications: [] }), removeDeliveredNotifications: vacio },
      StatusBar: { setStyle: vacio }, SplashScreen: { hide: vacio }, Health: { isAvailable: async () => ({ available: false }) },
    },
  };
}
// Una foto de 1 × 1 (PNG), para elegirla como si fuera la del plato
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

export async function probarIA3({ navegador, check, base = 'http://localhost:4174' }) {
  const errores = [];
  async function abrir({ app = true } = {}) {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    if (app) await p.addInitScript(capacitor);
    await p.addInitScript(() => { try { localStorage.setItem('fbe-primeros-pasos-oculto', 'true'); } catch { /* */ } });
    await p.goto(`${base}/?demo`);
    return { ctx, p };
  }
  const cerrarDialogos = async (p) => {
    for (let i = 0; i < 6; i++) {
      const d = p.locator('[role=dialog]').last();
      if (!(await d.isVisible().catch(() => false))) break;
      let hecho = false;
      for (const nombre of ['Entendido', 'Cerrar', 'Ahora no', 'Seguir', 'Empezar', 'Saltar', 'Vale']) {
        const b = d.getByRole('button', { name: nombre, exact: true }).first();
        if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 4000 }).catch(() => {}); hecho = true; break; }
      }
      if (!hecho) await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
  };
  const entrar = async (p, quien) => {
    await p.getByRole('button', { name: new RegExp(quien) }).first().click();
    await p.locator('nav.tabs, .app.coach').first().waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 1500 }).catch(() => {});
    await p.waitForTimeout(600);
    await cerrarDialogos(p);
  };
  const abrirBuscador = async (p) => {
    await p.locator('nav.tabs .tab-mas').click();
    await p.locator('.hoja-mas .mas-buscar').waitFor();
    await p.locator('.hoja-mas .mas-buscar').locator('xpath=descendant-or-self::*[self::button or self::a][1]').click();
    await p.locator('.bus-raiz input').waitFor();
  };

  // ============================================================ Carlos, con la app de iPhone simulada
  let { ctx, p } = await abrir();
  try {
    await entrar(p, 'Carlos');
    // ---- Pregunta a las guías
    await abrirBuscador(p);
    await p.locator('.bus-raiz input').fill('¿cómo respiro en la sentadilla?');
    const bGuias = p.getByRole('button', { name: 'Buscar la respuesta en las guías' });
    await bGuias.waitFor({ timeout: 8000 });
    await bGuias.click();
    const resp = p.locator('.bus-guia');
    await resp.waitFor({ timeout: 8000 });
    const txt = (await resp.locator('.bus-guia-texto').textContent()).trim();
    check(txt.length >= 30 && /tal cual/.test(await resp.innerText()) && await p.evaluate(() => window.__ia.some((x) => /Ayudas a un atleta a encontrar/.test(x))),
      `«Pregunta a las guías»: el iPhone elige un párrafo y sale tal cual, con su aviso («${txt.slice(0, 60)}…»)`);
    await resp.locator('.bus-ficha').click();
    await p.locator('[role=dialog]').nth(1).waitFor({ timeout: 8000 });
    check(await p.locator('[role=dialog]').count() >= 2, 'y abre su guía o su ficha encima del buscador');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await cerrarDialogos(p);
    // ---- La pregunta que llega de Siri: abre «Buscar en la app» con ella y la pregunta sola
    await p.evaluate(() => window.__oyentes['app:appUrlOpen']?.({ url: `fbeequipo://ir/buscar?q=${encodeURIComponent('¿cómo respiro en la sentadilla?')}` }));
    await p.locator('.bus-raiz input').waitFor({ timeout: 8000 });
    await p.locator('.bus-guia').waitFor({ timeout: 8000 }).catch(() => {});
    check(await p.locator('.bus-raiz input').inputValue() === '¿cómo respiro en la sentadilla?' && await p.locator('.bus-guia').count() === 1, '«Oye Siri, pregunta a FBE Equipo»: abre «Buscar en la app» con la pregunta y la contesta sola');
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await cerrarDialogos(p);

    // ---- El check-in, hablando
    await irASeccion(p, 'Check-in');
    const ckh = p.locator('.ck-hablado');
    await ckh.waitFor({ timeout: 8000 });
    await ckh.getByRole('button', { name: 'Contestar hablando' }).click();
    await ckh.getByRole('button', { name: 'Rellenar el check-in' }).waitFor({ timeout: 8000 });
    check(/seis horas y media/.test(await ckh.locator('.ck-hablado-texto').textContent()), 'se ve lo que ha oído antes de rellenar');
    await ckh.getByRole('button', { name: 'Rellenar el check-in' }).click();
    await p.locator('h2#ck-titulo', { hasText: 'Repasa y envía' }).waitFor({ timeout: 8000 });
    const repaso = await p.locator('.ck-repaso').innerText();
    check(/6\u20137 h/.test(repaso) && /2: Cansancio que afecta al rendimiento/.test(repaso) && /El martes me molest\u00f3 el hombro en el press/.test(repaso) && !/5: Muy motivado/.test(repaso),
      'rellena lo dicho (sueño, energía y la nota) y no lo que no dijo (la motivación); lleva al repaso, sin enviar');
    check(await p.locator('.ck-enviado').count() === 0, 'nada se envía solo');

    // ---- Recetas con una foto
    await irASeccion(p, 'Recetas');
    await p.locator('.recetario-equipo .tarjeta-equipo').first().waitFor({ timeout: 10000 });
    const nombre = (await p.locator('.recetario-equipo .tarjeta-equipo').first().locator('.nombre').first().textContent()).replace(/^Guardada/, '').trim();
    await p.evaluate((n) => { window.__slugs = [n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '')]; }, nombre);
    check(await p.locator('[data-receta-foto]').isVisible(), '«Buscar con una foto» sale en el recetario (con la app que lo trae)');
    await p.locator('.recetario-equipo input[type=file]').setInputFiles({ name: 'plato.png', mimeType: 'image/png', buffer: PNG });
    await p.locator('#cap-foto').waitFor({ timeout: 8000 });
    const deFoto = await p.locator('section:has(#cap-foto) .tarjeta-equipo').count();
    check(deFoto === 1 && /sin enviarla a ning\u00fan sitio/.test(await p.locator('section:has(#cap-foto)').innerText()), `«Parecidas a tu foto»: las recetas que reconoce el iPhone (${deFoto}: ${nombre})`);
    await p.locator('section:has(#cap-foto)').getByRole('button', { name: 'Ver todas' }).click();
    check(await p.locator('#cap-foto').count() === 0, '«Ver todas» vuelve al recetario entero');
    // ---- «¿Qué ceno?» desde Siri
    await irASeccion(p, 'Hoy');
    await p.waitForTimeout(400);
    await p.evaluate(() => window.__oyentes['app:appUrlOpen']?.({ url: 'fbeequipo://ir/que-ceno' }));
    const qc = p.locator('[role=dialog]:has(.qc-raiz)');
    await qc.waitFor({ timeout: 10000 }).catch(() => {});
    check(await qc.count() === 1 && /^\u00bfQu\u00e9 (ceno|como)\?/.test(await qc.locator('h2').first().textContent()), '«Oye Siri, ¿qué ceno hoy en FBE Equipo?»: abre el recetario con «¿Qué ceno?»');
  } catch (e) {
    if (process.env.FBE_CAPTURAS) await p.screenshot({ path: `${process.env.FBE_CAPTURAS}/ia3-carlos-parado.png` }).catch(() => {});
    check(false, `Carlos con la app: ${e.message.split('\n').slice(0, 3).join(' / ')}`);
  } finally { await ctx.close(); }

  // ============================================================ Pelayo, con la app de iPhone simulada
  ({ ctx, p } = await abrir());
  try {
    // ---- Elegir de tus respuestas, en el chat de Rubén (en la demo, lo último es suyo y está sin contestar)
    await entrar(p, 'Pelayo');
    await irASeccion(p, 'Mensajes');
    await p.locator('main li button, .conv-fila, .fila-conversacion', { hasText: 'Rubén' }).first().click();
    await p.getByRole('button', { name: 'Volver a mensajes' }).waitFor();
    const b = p.locator('.tf-ia-b');
    await b.waitFor({ timeout: 8000 });
    await b.click();
    await p.locator('.tf-ia-r').first().waitFor({ timeout: 8000 });
    const n = await p.locator('.tf-ia-r').count();
    await p.locator('.tf-ia-r').first().click();
    const escrito = await p.locator('textarea.chat-area').inputValue();
    check(n === 2 && escrito.length > 10 && !/\{nombre\}/.test(escrito) && await p.locator('.tf-ia').count() === 0, `«Elegir de tus respuestas»: dos de las suyas, y la elegida va al cuadro con su nombre puesto, sin enviarse («${escrito.slice(0, 50)}…»)`);
    await p.locator('textarea.chat-area').fill('');
    await p.getByRole('button', { name: 'Volver a mensajes' }).click();

    // ---- Importar una rutina en «Nuevo bloque»
    await irASeccion(p, 'Atletas');
    await p.locator('tr:visible, button.tarjeta-atleta:visible', { hasText: 'Ana López' }).first().dispatchEvent('click');
    await p.getByRole('button', { name: 'Volver a atletas' }).waitFor();
    await p.getByRole('button', { name: 'Nuevo bloque' }).first().click();
    const hoja = p.locator('[role=dialog]').last();
    await hoja.getByRole('button', { name: 'Importar', exact: true }).click();
    await hoja.locator('textarea.imp-texto').fill('Torso\nPress banca 4x6-8 RIR 2 descanso 3 min\nRemo con barra 4x8-10\nPierna\nHip thrust 4x10\nSentadilla trasera 3x8\nNotas: calentar bien');
    await hoja.getByRole('button', { name: 'Leer la rutina' }).click();
    await hoja.locator('.imp-sesion').first().waitFor({ timeout: 8000 });
    await hoja.locator('text=Elegido por tu iPhone entre los parecidos').first().waitFor({ timeout: 8000 }).catch(() => {});
    const sesiones = await hoja.locator('.imp-sesion').count();
    const filas = await hoja.locator('.imp-ej').count();
    const deIA = await hoja.locator('text=Elegido por tu iPhone entre los parecidos').count();
    check(sesiones === 2 && filas === 4 && deIA >= 1 && /L\u00edneas que no he entendido \(1\)/.test(await hoja.innerText()), `lee dos sesiones y cuatro ejercicios; lo que no reconoce lo elige el iPhone entre los parecidos y queda marcado (${deIA}); lo demás, aparte`);
    await hoja.getByRole('button', { name: 'Usar esta rutina' }).click();
    await hoja.locator('.imp-lista-ok').waitFor();
    await hoja.locator('#nb-nombre').fill('Importado de prueba');
    await hoja.getByRole('button', { name: 'Crear bloque' }).click();
    await p.locator('[role=dialog]').last().waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
    await p.waitForTimeout(800);
    const editor = await p.locator('main').innerText();
    check(/Importado de prueba/.test(editor) && /Torso/.test(editor) && /Press banca/.test(editor) && /Remo con barra/.test(editor), 'crea el bloque en borrador con las sesiones (sus nombres) y sus ejercicios');
  } catch (e) {
    if (process.env.FBE_CAPTURAS) await p.screenshot({ path: `${process.env.FBE_CAPTURAS}/ia3-pelayo-parado.png` }).catch(() => {});
    check(false, `Pelayo con la app: ${e.message.split('\n').slice(0, 3).join(' / ')}`);
  } finally { await ctx.close(); }

  // ============================================================ En el navegador: nada de esto
  ({ ctx, p } = await abrir({ app: false }));
  try {
    await entrar(p, 'Carlos');
    await irASeccion(p, 'Check-in');
    await p.waitForTimeout(800);
    check(await p.locator('.ck-hablado').count() === 0, 'en el navegador no sale «Contestar hablando»');
    await abrirBuscador(p);
    await p.locator('.bus-raiz input').fill('¿cómo respiro en la sentadilla?');
    await p.waitForTimeout(600);
    check(await p.getByRole('button', { name: 'Buscar la respuesta en las guías' }).count() === 0, 'ni «Buscar la respuesta en las guías»');
  } catch (e) {
    if (process.env.FBE_CAPTURAS) await p.screenshot({ path: `${process.env.FBE_CAPTURAS}/ia3-navegador-parado.png` }).catch(() => {});
    check(false, `en el navegador: ${e.message.split('\n').slice(0, 3).join(' / ')}`);
  } finally { await ctx.close(); }

  check(!errores.length, `sin errores en la página${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
}
