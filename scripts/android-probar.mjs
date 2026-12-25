// (Android, rama app-android) Abre la app de Android en un emulador y la recorre con la demo: arranque, atleta (Hoy, Semana,
// Progreso, Mensajes) y coach (Atletas, Revisar, la ficha). Saca capturas de la pantalla entera (con la barra de estado y la
// de abajo del móvil, para ver que nada queda debajo) y apunta lo que importa: la plataforma, los plugins que hay, los
// márgenes de las barras, los errores de la página y si el botón «atrás» del móvil vuelve sin cerrar la app.
// Lo corre .github/workflows/android.yml con el emulador en marcha:
//   node scripts/android-probar.mjs <apk> <carpeta de salida>
import { _android as android } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const [apk, salida = 'capturas-android'] = process.argv.slice(2);
const PKG = 'com.fuerzabasadaenevidencia.equipo';
mkdirSync(salida, { recursive: true });
const informe = { pasos: [], errores: [], consola: [], fallos: [] };
const paso = (t) => { informe.pasos.push(t); console.log('·', t); };
const fallo = (t) => { informe.fallos.push(t); console.log('✗', t); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const [device] = await android.devices();
if (!device) { console.error('No hay emulador'); process.exit(1); }
paso(`móvil: ${device.model()} (${device.serial()})`);
// Que el sistema termine de arrancar antes de abrir la app (recién encendido, el escritorio se queda colgado un rato) y sin
// ventanas de «no responde» encima de las capturas
await device.shell('settings put global hide_error_dialogs 1').catch(() => {});
await device.shell('input keyevent 3').catch(() => {});
await espera(20000);
paso(`carga del móvil: ${(await device.shell('cat /proc/loadavg')).toString().trim()}`);
await device.installApk(apk);
for (const p of ['POST_NOTIFICATIONS', 'CAMERA', 'RECORD_AUDIO']) await device.shell(`pm grant ${PKG} android.permission.${p}`).catch(() => {});
await device.shell(`am start -W -n ${PKG}/.MainActivity`);
await espera(4000);
// (antes de cada captura, fuera las ventanas de «no responde» del propio Android, que salen con el emulador muy cargado)
const foto = async (n) => {
  await device.shell('am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS').catch(() => {});
  await espera(700);
  writeFileSync(`${salida}/${n}.png`, await device.screenshot());
  paso(`captura ${n}`);
};
await foto('01-arranque');

// La página de dentro de la app. Al navegar (entrar en la demo), Android puede dar otra: se vuelve a enganchar.
let page = null;
async function enganchar() {
  for (let i = 0; i < 12; i++) {
    try {
      const wv = await device.webView({ pkg: PKG }, { timeout: 20000 });
      const p = await wv.page();
      if (p !== page) {
        p.on('pageerror', (e) => informe.errores.push(e.message));
        p.on('console', (m) => { if (m.type() === 'error') informe.consola.push(m.text().slice(0, 300)); });
      }
      page = p;
      await page.waitForLoadState('domcontentloaded', { timeout: 20000 });
      return page;
    } catch { await espera(2500); }
  }
  throw new Error('no encuentro la página de la app');
}
await enganchar();
paso(`página: ${page.url()}`);

const nativo = await page.evaluate(() => ({
  motorWeb: (navigator.userAgent.match(/Chrome\/([0-9.]+)/) || [])[1] || navigator.userAgent.slice(0, 80),
  plataforma: window.Capacitor?.getPlatform?.(),
  nativa: window.Capacitor?.isNativePlatform?.(),
  plugins: Object.keys(window.Capacitor?.Plugins || {}).sort(),
}));
informe.nativo = nativo;
paso(`plataforma ${nativo.plataforma}, motor web ${nativo.motorWeb}, plugins: ${nativo.plugins.join(', ')}`);
if (nativo.plataforma !== 'android' || !nativo.nativa) fallo('no sabe que es la app de Android');

// (Firebase) Si la compilación trae los avisos del servidor, el móvil se apunta en Google y le llega su token (no se
// apunta en la base: es la demo; el token no se escribe en el registro)
if (nativo.plugins.includes('PushNotifications')) {
  informe.fcm = await page.evaluate(() => new Promise((listo) => {
    const P = window.Capacitor.Plugins.PushNotifications;
    const fin = (r) => listo(r);
    setTimeout(() => fin({ token: false, motivo: 'sin respuesta en 40 s' }), 40000);
    P.addListener('registration', (t) => fin({ token: typeof t?.value === 'string' && t.value.length > 30, largo: String(t?.value || '').length }));
    P.addListener('registrationError', (e) => fin({ token: false, motivo: String(e?.error || e).slice(0, 160) }));
    Promise.resolve(P.requestPermissions()).then(() => P.register()).catch((e) => fin({ token: false, motivo: String(e).slice(0, 160) }));
  }));
  paso(`avisos del servidor (Firebase): ${JSON.stringify(informe.fcm)}`);
  if (!informe.fcm?.token) fallo('Firebase no da el token de avisos');
} else paso('compilación sin Firebase: sin avisos del servidor');

const cerrar = async () => {
  for (let i = 0; i < 6; i++) {
    let algo = false;
    // (el saludo del coach al abrir, a pantalla completa, se cierra con «Empezar»)
    for (const n of ['Seguir', 'Entendido', 'Cerrar', 'Ahora no', 'Más tarde', 'Saltar', 'Empezar el día', 'Empezar']) {
      const x = page.getByRole('button', { name: n, exact: true });
      if (await x.count() && await x.first().isVisible()) { await x.first().click().catch(() => {}); algo = true; await espera(300); }
    }
    if (!algo) break;
  }
};
const tab = async (t) => {
  const el = page.locator(`nav.tabs [data-tab="${t}"]`);
  // (con el emulador muy cargado, el clic normal puede no llegar a tiempo: se apunta el motivo y se pulsa directamente)
  if (await el.count() && await el.first().isVisible()) {
    await el.first().click({ timeout: 15000 }).catch(async (e) => {
      paso(`pestaña ${t}: el clic normal no llegó (${e.message.split('\n').slice(0, 6).join(' | ').slice(0, 600)}); se pulsa directamente`);
      await el.first().dispatchEvent('click');
    });
  }
  else {
    await page.locator('nav.tabs .tab-mas').click();
    await espera(500);
    await page.locator('.hoja-mas button').filter({ hasText: { revision: 'Revisión semanal', radar: 'A quién escribir', mensajes: 'Mensajes', perfil: 'Perfil' }[t] || t }).first().click();
  }
  await espera(1500);
  await cerrar();
};
const vivo = async () => !!(await device.shell(`pidof ${PKG}`)).toString().trim();
const entrar = async (quien) => {
  // (como las pruebas de la web: se olvida quién estaba en la demo para poder elegir otro)
  await page.evaluate(() => { localStorage.removeItem('fbe-demo-v2-sesion'); location.href = 'https://localhost/?demo'; }).catch(() => {});
  await espera(5000);
  paso(`tras ir a la demo, la app ${(await vivo()) ? 'sigue abierta' : 'SE HA CERRADO'}`);
  await enganchar();
  await espera(2500);
  await page.getByRole('button', { name: new RegExp(quien) }).first().click();
  await page.locator('nav.tabs').waitFor({ timeout: 30000 });
  await espera(2000);
  await cerrar();
  await foto(`saludo-${quien.toLowerCase()}`);
};
// Si algo falla: el motivo con el detalle de Playwright (qué tapaba el botón, por ejemplo) y una captura de ese momento
const intenta = async (nombre, fn) => {
  try { await fn(); } catch (e) {
    fallo(`${nombre}: ${e.message.split('\n').slice(0, 12).join(' | ').slice(0, 1500)}`);
    try { writeFileSync(`${salida}/error-${nombre}.png`, await device.screenshot()); } catch { /* */ }
    try { paso(`en pantalla: ${await page.evaluate(() => [location.hash, ...[...document.querySelectorAll('[role=dialog], .hoja, .modal, [aria-modal=true]')].filter((x) => x.offsetParent).map((x) => (x.className || x.tagName) + ': ' + (x.innerText || '').slice(0, 80))].join(' || '))}`); } catch { /* */ }
  }
};

// Los márgenes de las barras del móvil: lo que ve la página (env() y lo que pone Capacitor)
const margenes = () => page.evaluate(() => {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);visibility:hidden';
  document.body.appendChild(d);
  const c = getComputedStyle(d);
  const r = { envArriba: c.paddingTop, envAbajo: c.paddingBottom, capArriba: getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top').trim(), alto: innerHeight, ancho: innerWidth };
  d.remove();
  return r;
});

await intenta('atleta', async () => {
  await entrar('Ana');
  informe.margenes = await margenes();
  paso(`márgenes: ${JSON.stringify(informe.margenes)}`);
  await foto('02-atleta-hoy');
  await tab('semana'); await foto('03-atleta-semana');
  await tab('progreso'); await foto('04-atleta-progreso');
  await tab('mensajes'); await foto('05-atleta-mensajes');
  // (Health Connect) el plugin está y Android lo tiene; la hoja de Salud, con su nombre de Android
  informe.salud = await page.evaluate(async () => { try { const H = window.Capacitor?.Plugins?.Health; return { plugin: !!H, disponible: H ? await H.isAvailable() : null }; } catch (e) { return { error: String(e) }; } });
  paso(`Health Connect: ${JSON.stringify(informe.salud)}`);
  if (!informe.salud?.plugin) fallo('falta el plugin de Salud (Health Connect) en Android');
  // (Health Connect) el plugin propio apunta una sesión como entreno (con los permisos dados por adb, sin tocar pantallas)
  for (const p of ['WRITE_EXERCISE', 'READ_EXERCISE']) await device.shell(`pm grant ${PKG} android.permission.health.${p}`).catch(() => {});
  informe.entreno = await page.evaluate(async () => {
    const E = window.Capacitor?.Plugins?.FbeSalud, H = window.Capacitor?.Plugins?.Health;
    if (!E) return { plugin: false };
    try {
      const fin = new Date(), inicio = new Date(fin.getTime() - 45 * 60000);
      const r = await E.guardarEntreno({ nombre: 'Prueba FBE', tipo: 'fuerza', inicio: inicio.toISOString(), fin: fin.toISOString() });
      const w = await H.queryWorkouts({ startDate: new Date(inicio.getTime() - 60000).toISOString(), endDate: new Date(fin.getTime() + 60000).toISOString(), limit: 10 }).catch((e) => ({ error: String(e) }));
      return { plugin: true, ok: r?.ok === true, leidos: (w?.workouts || []).map((x) => `${x.workoutType}|${Math.round(x.duration / 60)}min`), error: w?.error };
    } catch (e) { return { plugin: true, ok: false, error: String(e?.message || e).slice(0, 200) }; }
  });
  paso(`Health Connect, apuntar un entreno: ${JSON.stringify(informe.entreno)}`);
  if (informe.entreno?.plugin && !informe.entreno.ok) fallo('el plugin propio no apunta el entreno en Health Connect');
  await intenta('salud', async () => {
    // (como las pruebas de la web: Perfil → pestaña «Ajustes», donde están las conexiones)
    await page.evaluate(() => { location.hash = '#ajustes'; });
    await espera(2500); await cerrar();
    const aj = page.getByRole('tab', { name: 'Ajustes', exact: true });
    if (await aj.count()) await aj.first().click({ timeout: 10000 }).catch(() => aj.first().dispatchEvent('click'));
    await espera(1500);
    const fila = page.locator('[aria-label$="Health Connect: conectar o ver"]').first();
    await fila.scrollIntoViewIfNeeded();
    await fila.click({ timeout: 15000 }).catch(() => fila.dispatchEvent('click'));
    await page.getByRole('dialog', { name: 'Health Connect' }).waitFor({ timeout: 20000 });
    await foto('05b-health-connect');
    await page.keyboard.press('Escape').catch(() => {});
    await espera(800);
    await tab('mensajes');
  });
  // El botón «atrás» del móvil: vuelve a la pantalla de antes y la app sigue abierta
  const antes = page.url();
  await device.shell('input keyevent 4');
  await espera(1500);
  const abierta = await vivo();
  if (abierta) await enganchar();
  informe.atras = { antes, despues: abierta ? page.url() : null, sigueAbierta: abierta };
  paso(`atrás: ${JSON.stringify(informe.atras)}`);
  if (!abierta) fallo('el botón atrás cierra la app');
  await foto('06-atleta-tras-atras');
});

await intenta('coach', async () => {
  await entrar('Pelayo');
  await foto('07-coach-atletas');
  await tab('revisar'); await foto('08-coach-revisar');
  await tab('atletas');
  await page.locator('.tarjeta-atleta, .atletas-tabla tbody tr').first().click();
  await espera(2000); await cerrar();
  await foto('09-coach-ficha');
});

// (25/12/2026) Ponerse al día sola: baja la web publicada con el actualizador, se cierra y se abre la app, y tiene que seguir
// con ella pasados los 20 segundos en los que, si no arranca bien, vuelve a la que traía
await intenta('actualizar', async () => {
  const bajada = await page.evaluate(async () => {
    const U = window.Capacitor?.Plugins?.CapacitorUpdater;
    if (!U) return { plugin: false };
    const t = Date.now();
    try {
      const url = 'https://atletas.fuerzabasadaenevidencia.com/app/manifiesto.json';
      const m = await fetch(url, { cache: 'no-store' }).then((r) => r.json());
      const b = await U.download({ url, version: `prueba-${m.version}`, manifest: m.archivos });
      await U.next({ id: b.id });
      return { plugin: true, version: b.version, app: m.app, archivos: m.archivos.length, segundos: Math.round((Date.now() - t) / 1000) };
    } catch (e) { return { plugin: true, error: String(e?.message || e).slice(0, 300) }; }
  });
  informe.actualizar = { bajada };
  paso(`actualizador, bajar la publicada: ${JSON.stringify(bajada)}`);
  if (!bajada.plugin || bajada.error) { fallo('la app de Android no puede bajar la web publicada'); return; }
  const cual = () => page.evaluate(async () => { const c = await window.Capacitor.Plugins.CapacitorUpdater.current(); return { version: c?.bundle?.version, estado: c?.bundle?.status, pinta: (document.getElementById('app') || document.body).innerText.length }; });
  // (el actualizador la pone al salir de la app, no al cerrarla de golpe: primero a la pantalla de inicio, como hace todo el mundo)
  await device.shell('input keyevent HOME');
  await espera(8000);
  await device.shell(`am force-stop ${PKG}`);
  await espera(1500);
  await device.shell(`am start -W -n ${PKG}/.MainActivity`);
  await espera(12000); await enganchar();
  informe.actualizar.alAbrir = await cual();
  paso(`al abrirla otra vez: ${JSON.stringify(informe.actualizar.alAbrir)}`);
  await espera(35000); await enganchar();
  informe.actualizar.despues = await cual();
  paso(`un rato después: ${JSON.stringify(informe.actualizar.despues)}`);
  await foto('11-actualizada');
  if (informe.actualizar.despues.version !== bajada.version || !(informe.actualizar.despues.pinta > 40)) fallo('la web bajada no se queda puesta');
});

// Girar el móvil (las capturas en horizontal, para ver los márgenes de la cámara)
await intenta('horizontal', async () => {
  await device.shell('settings put system accelerometer_rotation 0');
  await device.shell('settings put system user_rotation 1');
  await espera(2500);
  informe.margenesHorizontal = await margenes();
  await foto('10-horizontal');
  await device.shell('settings put system user_rotation 0');
});

// Lo que dijo Android (cierres de la app, errores del motor web y de Capacitor)
try {
  const log = (await device.shell('logcat -d -t 3000')).toString().split('\n');
  informe.logcat = log.filter((l) => /AndroidRuntime|FATAL|Capacitor|chromium.*(ERROR|FATAL)|lowmemorykiller|ActivityManager: (Killing|Process .* died)/.test(l)).slice(-80);
  for (const l of informe.logcat.slice(-40)) console.log('  logcat:', l.slice(0, 260));
} catch { /* */ }
writeFileSync(`${salida}/informe.json`, JSON.stringify(informe, null, 2));
console.log(`\nErrores de la página: ${informe.errores.length}; de consola: ${informe.consola.length}; fallos: ${informe.fallos.length}`);
for (const e of informe.errores.slice(0, 10)) console.log('  página:', e.slice(0, 200));
await device.close();
process.exit(informe.fallos.length || informe.errores.length ? 1 : 0);
