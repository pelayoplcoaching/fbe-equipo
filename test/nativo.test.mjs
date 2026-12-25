// (app de iPhone, paso 1) La web dentro de la app de iPhone (Capacitor, carpeta nativa/): cómo sabe que va dentro, la
// vibración nativa, el aullido, Salud sin atajos (leer y apuntar entrenos) y los avisos del propio iPhone; en el
// navegador, nada cambia.
import { readFileSync, existsSync } from 'node:fs';

const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

console.log('Fuera de la app (el navegador), nada cambia');
{
  const { esApp, pluginNativo } = await import('../web/src/ui/nativo.js');
  check(!esApp() && pluginNativo('Haptics') === null, 'sin la carcasa, no es la app y no hay plugins');
  globalThis.Capacitor = { isNativePlatform: () => false, Plugins: { Haptics: {} } };
  check(!esApp() && pluginNativo('Haptics') === null, 'tampoco con Capacitor en la web (no nativo)');
}

console.log('Dentro de la app');
{
  const llamadas = [];
  const H = { impact: (o) => llamadas.push(['impacto', o.style]), notification: (o) => llamadas.push(['aviso', o.type]) };
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { Haptics: H } };
  const { esApp, pluginNativo } = await import('../web/src/ui/nativo.js');
  check(esApp() && pluginNativo('Haptics') === H && pluginNativo('Nada') === null, 'sabe que va dentro y llega a sus plugins');
  // (Android) sin getPlatform (carcasas de antes) o con 'ios', todo igual; con 'android', sin los plugins del iPhone
  const { plataformaApp, esAppAndroid } = await import('../web/src/ui/nativo.js');
  check(plataformaApp() === null && !esAppAndroid() && pluginNativo('Haptics') === H, 'una carcasa sin getPlatform sigue siendo la del iPhone');
  globalThis.Capacitor.getPlatform = () => 'ios';
  globalThis.Capacitor.Plugins.FbeApp = {}; globalThis.Capacitor.Plugins.CapacitorUpdater = {}; globalThis.Capacitor.Plugins.PushNotifications = {}; globalThis.Capacitor.Plugins.Health = {};
  check(plataformaApp() === 'ios' && !esAppAndroid() && pluginNativo('FbeApp') && pluginNativo('PushNotifications') && pluginNativo('Health'), 'en el iPhone, todos sus plugins');
  globalThis.Capacitor.getPlatform = () => 'android';
  check(esAppAndroid() && esApp() && pluginNativo('Haptics') === H && ['FbeApp', 'FbeWidgets'].every((n) => pluginNativo(n) === null) && pluginNativo('CapacitorUpdater') === globalThis.Capacitor.Plugins.CapacitorUpdater && pluginNativo('Health') === globalThis.Capacitor.Plugins.Health,
    'en Android: sigue siendo la app (vibración, avisos del móvil…), sin los plugins del iPhone; se pone al día sola, como la del iPhone, y Salud va con Health Connect');
  check(pluginNativo('PushNotifications') === globalThis.Capacitor.Plugins.PushNotifications, 'los avisos del servidor, si la compilación los trae (solo con Firebase)');
  delete globalThis.Capacitor.getPlatform; delete globalThis.Capacitor.Plugins.FbeApp; delete globalThis.Capacitor.Plugins.CapacitorUpdater; delete globalThis.Capacitor.Plugins.PushNotifications; delete globalThis.Capacitor.Plugins.Health;
  const { comoInstalada } = await import('../web/src/ui/nativo.js');
  check(comoInstalada() && navigator.standalone === true, 'y se porta como instalada (sin avisos de «Añadir a la pantalla de inicio»)');
  const { golpes, vibrarNativo, fuerza } = await import('../web/src/ui/hapticos-nativo.js');
  const { PATRONES } = await import('../web/src/ui/hapticos.js');
  check(JSON.stringify(golpes(PATRONES.checkin)) === JSON.stringify([[0, 'MEDIUM'], [86, 'HEAVY']]), 'cada pulso del patrón, un golpe a su hora y con su fuerza (el check-in: dos)');
  check(golpes(PATRONES.toque)[0][1] === 'LIGHT' && golpes(PATRONES.serie)[0][1] === 'MEDIUM', 'el toque, suave; la serie, medio');
  check(fuerza(14, 'suave') === 0 && fuerza(14, 'marcado') === 2 && fuerza(8, 'suave') === 0 && fuerza(28, 'marcado') === 2, 'la «Intensidad del tacto» sube o baja la fuerza, sin salirse');
  vibrarNativo(PATRONES.error, 'normal', H); vibrarNativo(PATRONES.record, 'normal', H); vibrarNativo(PATRONES.toque, 'normal', H);
  check(JSON.stringify(llamadas) === JSON.stringify([['aviso', 'ERROR'], ['aviso', 'SUCCESS'], ['impacto', 'LIGHT']]), 'el error y el récord, con los avisos del sistema; el resto, golpes');
  delete globalThis.Capacitor;
}

console.log('Salud sin atajos (lo que manda la app, en el formato del atajo)');
{
  const { diasDesdeSalud } = await import('../web/src/logica/salud-nativa.js');
  const { limpiarSalud } = await import('../web/src/logica/integraciones.js');
  const h = (f, hh) => `${f}T${hh}:00+01:00`;
  const dias = diasDesdeSalud({
    pasos: [{ startDate: h('2026-11-27', '00:00'), value: 8432.4 }, { startDate: h('2026-11-28', '00:00'), value: 10210 }],
    fcReposo: [{ startDate: h('2026-11-28', '00:00'), value: 54.6 }],
    vfc: [{ startDate: h('2026-11-28', '03:00'), value: 40 }, { startDate: h('2026-11-28', '05:00'), value: 50 }],
    sueno: [
      { sleepState: 'asleepCore', startDate: h('2026-11-27', '23:30'), endDate: h('2026-11-28', '03:30'), sourceId: 'reloj' },
      { sleepState: 'asleepREM', startDate: h('2026-11-28', '03:30'), endDate: h('2026-11-28', '07:00'), sourceId: 'reloj' },
      { sleepState: 'inBed', startDate: h('2026-11-27', '23:00'), endDate: h('2026-11-28', '07:30'), sourceId: 'iphone' },
      { sleepState: 'asleep', startDate: h('2026-11-28', '00:00'), endDate: h('2026-11-28', '06:30'), sourceId: 'iphone' },
    ],
  });
  const d28 = dias.find((d) => d.fecha === '2026-11-28'), d27 = dias.find((d) => d.fecha === '2026-11-27');
  check(d27?.pasos === 8432 && d28?.pasos === 10210 && d28?.fc_reposo === 55 && d28?.hrv === 45, 'pasos y pulso en reposo por día; la VFC, la media del día');
  check(d28?.sueno_min === 450, 'el sueño: solo lo dormido, apuntado al día en que te despiertas y sin sumar el reloj y el iPhone (7 h 30 min)');
  const limpio = limpiarSalud({ dias }, '2026-11-29');
  check(limpio.length === 2 && limpio[0].fecha === '2026-11-28' && limpio[0].sueno_min === 450 && limpio[1].pasos === 8432, 'y la función lo entiende igual que lo del atajo (limpiarSalud)');
  // (Android) Health Connect: el sueño por sesiones, con sus fases o sin ellas
  const { tramosDeSueno } = await import('../web/src/logica/salud-nativa.js');
  const conFases = { startDate: h('2026-11-29', '00:00'), endDate: h('2026-11-29', '07:30'), sourceName: 'Samsung Health', hasStageData: true, stages: [
    { startDate: h('2026-11-29', '00:00'), endDate: h('2026-11-29', '00:20'), stage: 'awake' },
    { startDate: h('2026-11-29', '00:20'), endDate: h('2026-11-29', '03:20'), stage: 'light' },
    { startDate: h('2026-11-29', '03:20'), endDate: h('2026-11-29', '05:00'), stage: 'deep' },
    { startDate: h('2026-11-29', '05:00'), endDate: h('2026-11-29', '07:00'), stage: 'rem' },
    { startDate: h('2026-11-29', '07:00'), endDate: h('2026-11-29', '07:30'), stage: 'awake' },
  ] };
  const sinFases = { startDate: h('2026-11-29', '23:00'), endDate: h('2026-11-30', '06:00'), sourceName: 'Pixel Watch', hasStageData: false };
  const tramos = tramosDeSueno([conFases, sinFases, { sleepState: 'asleep', startDate: h('2026-11-28', '01:00'), endDate: h('2026-11-28', '02:00') }]);
  check(tramos.length === 7 && tramos[0].sleepState === 'awake' && tramos[0].sourceName === 'Samsung Health' && tramos[5].sleepState === 'asleep' && tramos[6].sleepState === 'asleep',
    '(Android) una sesión de Health Connect con fases pasa a un tramo por fase; una sin fases, entera como dormido; lo del iPhone, tal cual');
  const and = diasDesdeSalud({ sueno: [conFases, sinFases] });
  check(and.find((d) => d.fecha === '2026-11-29')?.sueno_min === 400 && and.find((d) => d.fecha === '2026-11-30')?.sueno_min === 420,
    '(Android) el sueño cuenta las fases dormido (ligero, profundo y REM: 6 h 40), sin los ratos despierto; la sesión sin fases, entera (7 h)');
}

console.log('Salud sin atajos: conectar, mandar y no mezclar cuentas (ui/salud-nativa.js)');
{
  const almacen = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: (k) => (almacen.has(k) ? almacen.get(k) : null), setItem: (k, v) => almacen.set(k, String(v)), removeItem: (k) => almacen.delete(k) } });
  const pedidos = [], http = [];
  let estadoHttp = 200;
  const dia = (f, extra = {}) => ({ startDate: `${f}T00:00:00+01:00`, endDate: `${f}T23:59:59+01:00`, ...extra });
  const Health = {
    isAvailable: async () => ({ available: true }),
    requestAuthorization: async (o) => { pedidos.push(['capgo', o]); },
    queryAggregated: async (o) => ({ samples: [dia('2026-11-28', { value: o.dataType === 'steps' ? 8432 : 52 })] }),
    readSamples: async (o) => ({ samples: o.dataType === 'heartRateVariability' ? [{ startDate: '2026-11-28T07:00:00+01:00', value: 48 }]
      : [{ startDate: '2026-11-27T23:30:00+01:00', endDate: '2026-11-28T07:00:00+01:00', sleepState: 'asleepCore', sourceId: 'reloj' }] }),
  };
  const FbeSalud = { pedirPermisos: async (o) => { pedidos.push(['fbe', o]); return { ok: true }; }, guardarEntreno: async (o) => { pedidos.push(['entreno', o]); return { ok: true }; } };
  const CapacitorHttp = { request: async (o) => { http.push(o); return estadoHttp === 200 ? { status: 200, data: { ok: true, dias: 1 } } : { status: estadoHttp, data: { ok: false, mensaje: 'Falta tu consentimiento de datos de salud' } }; } };
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { Health, FbeSalud, CapacitorHttp } };
  const sn = await import('../web/src/ui/salud-nativa.js');
  let creadas = 0;
  const api = { urlIntegraciones: () => 'https://x.supabase.co', crearIntegracion: async () => { creadas++; return 'a'.repeat(64); } };
  const r = await sn.conectarSaludNativa(api, 'atleta-1');
  check(pedidos[0][0] === 'fbe' && pedidos[0][1].entrenos === true && pedidos[0][1].leer.join() === 'steps,sleep,restingHeartRate,heartRateVariability' && creadas === 1,
    'al conectar: una sola hoja de permisos (leer los cuatro datos y apuntar entrenos) y una clave nueva');
  check(r?.dias === 1 && http.length === 1 && http[0].method === 'POST' && http[0].url === 'https://x.supabase.co/functions/v1/integraciones/salud' && http[0].headers['x-fbe-enlace'] === 'a'.repeat(64),
    'manda los días a la misma función que el atajo, con la clave en su cabecera (no en la dirección)');
  const d0 = http[0].data?.dias?.[0] || {};
  check(d0.fecha === '2026-11-28' && d0.pasos === 8432 && d0.fc_reposo === 52 && d0.hrv === 48 && d0.sueno_min === 450, 'en el formato del atajo: pasos, pulso en reposo, HRV y 7 h 30 de sueño');
  check(sn.saludNativaConectada('atleta-1') && !sn.saludNativaConectada('atleta-2'), 'la clave es de este atleta: si en el mismo iPhone entra otra cuenta, no se usa');
  check(await sn.sincronizarSiToca(api, 'atleta-1') === null && http.length === 1, 'al volver a la app antes de 2 horas, no manda otra vez');
  const luego = new Date(Date.now() + 3 * 3600000);
  check((await sn.sincronizarSiToca(api, 'atleta-1', luego))?.dias === 1 && http.length === 2, 'pasadas 2 horas, sí');
  check(await sn.sincronizarSiToca(api, 'atleta-2', luego) === null && http.length === 2, 'y nunca con la clave de otra cuenta');
  estadoHttp = 403;
  let msg = ''; try { await sn.sincronizarSaludNativa(api, 'atleta-1'); } catch (e) { msg = e.message; }
  check(msg.startsWith('Falta tu consentimiento') && sn.saludNativaConectada('atleta-1'), 'si la función no lo acepta, dice por qué (su mensaje) y sigue conectada');
  estadoHttp = 401;
  try { await sn.sincronizarSaludNativa(api, 'atleta-1'); } catch (e) { msg = e.message; }
  check(/ya no vale/.test(msg) && !sn.saludNativaConectada('atleta-1'), 'si la clave ya no vale (se creó otra), se olvida y vuelve a salir «Conectar con Salud»');
  check(sn.desdeDias(7, new Date(2026, 10, 29, 9, 30)).getTime() === new Date(2026, 10, 23, 0, 0).getTime(), 'los días van enteros: desde las 00:00 de hace 6 días');
  await sn.guardarEntrenoEnSalud({ nombre: 'Pierna A', minutos: 62, tipo: 'fuerza', fin: new Date('2026-11-29T10:00:00Z') });
  const e = pedidos.at(-1);
  check(e[0] === 'entreno' && e[1].tipo === 'fuerza' && e[1].fin === '2026-11-29T10:00:00.000Z' && e[1].inicio === '2026-11-29T08:58:00.000Z' && e[1].nombre === 'Pierna A',
    'el entreno va a Salud con su tipo, su nombre y su duración (62 min)');
  sn.marcarEntrenoEnSalud('s1');
  check(sn.entrenoEnSalud('s1') && !sn.entrenoEnSalud('s2'), 'y se recuerda para no apuntarlo dos veces');
  let enDemo = ''; try { await sn.conectarSaludNativa({ urlIntegraciones: () => null }, 'x'); } catch (e2) { enDemo = e2.message; }
  check(/demo/.test(enDemo), 'en la demo no se conecta nada de verdad');
  // (Android, rama app-android) sin el plugin propio del iPhone: los permisos, con el plugin de Salud y el de leer lo de antes de 30 días
  delete globalThis.Capacitor.Plugins.FbeSalud;
  globalThis.Capacitor.getPlatform = () => 'android';
  pedidos.length = 0;
  await sn.conectarSaludNativa(api, 'atleta-and');
  check(pedidos[0]?.[0] === 'capgo' && pedidos[0][1].requestHistoryAccess === true && pedidos[0][1].read.join() === 'steps,sleep,restingHeartRate,heartRateVariability' && pedidos[0][1].write.length === 0,
    '(Android) al conectar, Health Connect pide leer los cuatro datos y lo de antes de 30 días (para los 60 días de al conectar); nada de apuntar');
  Health.isAvailable = async () => ({ available: false });
  let sinHC = ''; try { await sn.conectarSaludNativa(api, 'atleta-and2'); } catch (e3) { sinHC = e3.message; }
  check(/Health Connect no está en este móvil/.test(sinHC) && /Google Play/.test(sinHC), '(Android) sin Health Connect, dice que la instale desde Google Play');
  Health.isAvailable = async () => ({ available: true });
  globalThis.Capacitor.Plugins.FbeSalud = FbeSalud;
  pedidos.length = 0;
  await sn.conectarSaludNativa(api, 'atleta-and3');
  check(pedidos[0]?.[0] === 'fbe' && pedidos[0][1].entrenos === true, '(Android) con el plugin propio de la app (FbeSaludPlugin.kt), una sola pantalla de permisos: leer y apuntar entrenos');
  await sn.guardarEntrenoEnSalud({ nombre: 'Torso A', minutos: 50, tipo: 'fuerza', fin: new Date('2026-12-12T18:00:00Z') });
  check(pedidos.at(-1)[0] === 'entreno' && pedidos.at(-1)[1].inicio === '2026-12-12T17:10:00.000Z', '(Android) y la sesión se apunta en Health Connect igual que en Salud');
  delete globalThis.Capacitor.Plugins.FbeSalud;
  const kt = leer('nativa/android/app/src/main/java/com/fuerzabasadaenevidencia/equipo/FbeSaludPlugin.kt'), ma = leer('nativa/android/app/src/main/java/com/fuerzabasadaenevidencia/equipo/MainActivity.java');
  const mani = leer('nativa/android/app/src/main/AndroidManifest.xml'), sw = leer('nativa/ios/App/App/FbeSaludPlugin.swift');
  check(kt.includes('@CapacitorPlugin(name = "FbeSalud")') && ['pedirPermisos', 'estadoEntrenos', 'guardarEntreno', 'guardarAtencionPlena'].every((m) => kt.includes(`fun ${m}(call: PluginCall)`) && sw.includes(`name: "${m}"`))
    && ma.includes('registerPlugin(FbeSaludPlugin.class)') && /WRITE_EXERCISE" \/>/.test(mani) && /WRITE_MINDFULNESS" \/>/.test(mani) && !/WRITE_MINDFULNESS" tools:node="remove"/.test(mani),
    '(Android) el plugin propio de Health Connect tiene los mismos métodos que el del iPhone, está registrado y con sus dos permisos de apuntar');
  const t = sn.textosSalud(true), ti = sn.textosSalud(false);
  check(t.hoja === 'Health Connect' && t.movil === 'móvil' && /Health Connect/.test(t.permisos) && ti.hoja === 'Salud del iPhone' && ti.permisos === sn.PERMISOS_SALUD && ti.permisos.startsWith('en la app Salud'),
    '(Android) la hoja se llama Health Connect y dice dónde se cambian los permisos; en el iPhone, igual que antes');
  check(sn.cambiaMovil('Los pasos del día, contando el iPhone y el reloj', true) === 'Los pasos del día, contando el móvil y el reloj' && sn.cambiaMovil('el iPhone', false) === 'el iPhone', '(Android) lo que es cada dato, con «el móvil»');
  const saludApp = leer('web/src/ui/atleta/SaludApp.jsx');
  check(saludApp.includes('explicaSalud(d.k)') && saludApp.includes("conEntrenamiento(atleta) && (!android || pluginNativo('FbeSalud'))") && saludApp.includes('Apuntar en {N}') && saludApp.includes('Abrir Health Connect') && !/'Salud del iPhone'|"Salud del iPhone"/.test(saludApp.replace(/\/\/.*$/gm, '')),
    '(Android) la hoja usa esos textos, «Tus entrenos, en Health Connect» con el plugin propio y «Abrir Health Connect»');
  delete globalThis.Capacitor.getPlatform;
}

console.log('Avisos del propio iPhone: el final del descanso y el permiso (datos/avisos-app.js)');
{
  const prog = [], canc = [];
  let permiso = 'prompt';
  const LocalNotifications = {
    checkPermissions: async () => ({ display: permiso }),
    requestPermissions: async () => { permiso = 'granted'; return { display: 'granted' }; },
    schedule: async (o) => { prog.push(o); }, cancel: async (o) => { canc.push(o); },
  };
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { LocalNotifications } };
  globalThis.window ??= globalThis;
  const nat = await import('../web/src/ui/nativo.js');
  const av = await import('../web/src/datos/avisos-app.js');
  const push = await import('../web/src/datos/push.js');
  nat.ponerPermisoAvisos('prompt');
  const api = { uid: () => 'u1', preferenciasNotificaciones: async () => ({ desactivados: [] }) };
  check(push.estadoPush('supabase') === 'ok' && push.estadoPush('demo') === 'demo', 'en la app, las notificaciones se pueden activar (sin service worker ni «Añadir a la pantalla de inicio»)');
  check(await av.programarDescanso(api, Date.now() + 60000, 'Sentadilla') === 'sin_canal' && !prog.length && !nat.avisaAlMovil(), 'sin el permiso del iPhone, el descanso no programa nada');
  check(await push.activarPush(api) === 'activadas' && nat.permisoAvisos() === 'granted' && nat.avisaAlMovil(), 'al activarlas, el permiso del iPhone: desde entonces avisa del final del descanso');
  check((await push.suscripcionActual())?.endpoint === 'app', 'y la hoja de Notificaciones las ve activadas en este iPhone');
  const fin = Date.now() + 90000;
  check(await av.programarDescanso(api, fin, 'Sentadilla · 100 kg') === 'ok', 'al empezar un descanso, se programa el aviso');
  const n = prog.at(-1)?.notifications?.[0] || {};
  check(n.title === '¡Vamos! Descanso terminado' && n.body === 'Ahora: Sentadilla · 100 kg' && n.schedule?.at?.getTime() === fin + 1000 && n.id === 4101,
    'con el texto del servidor, un segundo después del final y siempre con el mismo número (uno nuevo sustituye al anterior)');
  check(await av.programarDescanso(api, Date.now() + 45 * 60000, '') === null, 'nunca más allá de 30 minutos (como el servidor)');
  const quitado = { uid: () => 'u1', preferenciasNotificaciones: async () => ({ desactivados: ['descanso'] }) };
  const antes = canc.length;
  check(await av.programarDescanso(quitado, Date.now() + 60000, '') === 'desactivado' && canc.length === antes + 1, 'si ha quitado el tipo «Descanso» en Notificaciones, no avisa (y anula el pendiente)');
  await push.desactivarPush(api);
  check(canc.length >= antes + 2 && (await push.suscripcionActual()) === null, 'al desactivarlas (o al cerrar sesión), fuera el aviso pendiente y la marca de esta cuenta');
  nat.ponerPermisoAvisos('denied'); permiso = 'denied';
  check(push.estadoPush('supabase') === 'bloqueado' && !nat.avisaAlMovil(), 'si se quitaron en Ajustes del iPhone, la hoja lo dice');
  globalThis.Capacitor = { isNativePlatform: () => false, Plugins: {} };
  check(!nat.avisaAlMovil() && typeof Notification === 'undefined', 'en la web, el aviso del descanso sigue mirando el permiso del navegador');
}

console.log('Los avisos del servidor en el iPhone: el token de Apple (datos/avisos-app.js)');
{
  const oidos = {}, registrados = [], borradas = [];
  let token = 'ab'.repeat(32), quitados = 0;
  const PushNotifications = {
    addListener: (ev, fn) => { (oidos[ev] ||= []).push(fn); return { remove: () => { oidos[ev] = (oidos[ev] || []).filter((x) => x !== fn); } }; },
    register: async () => { setTimeout(() => (oidos.registration || []).slice().forEach((fn) => fn({ value: token.toUpperCase() })), 5); },
    unregister: async () => { quitados++; },
  };
  const LocalNotifications = { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), schedule: async () => {}, cancel: async () => {} };
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { LocalNotifications, PushNotifications } };
  const eventos = [];
  globalThis.location = { hash: '#hoy' };
  globalThis.window.dispatchEvent = (e) => eventos.push(e.type);
  const av = await import('../web/src/datos/avisos-app.js');
  const push = await import('../web/src/datos/push.js');
  const api = { uid: () => 'u1', registrarIphone: async (t, ant) => { registrados.push([t, ant]); return 'id'; }, borrarSuscripcion: async (e) => { borradas.push(e); } };
  check(await push.activarPush(api) === 'activadas' && registrados.length === 1 && registrados[0][0] === token && registrados[0][1] === null,
    'al activarlas, el iPhone se apunta en Apple y la base guarda su token (en minúsculas)');
  check((await push.suscripcionActual())?.endpoint === `apns:${token}`, 'y la hoja las ve activadas en este iPhone');
  const viejo = token;
  token = 'cd'.repeat(32);
  await push.sincronizarPush(api, 'supabase');
  check(registrados.length === 2 && registrados[1][0] === token && registrados[1][1] === viejo, 'al abrir la app, si Apple le ha cambiado el token, la base cambia el viejo por el nuevo');
  check(await av.sincronizarApp({ ...api, uid: () => 'otra' }) === false && registrados.length === 2, 'con otra cuenta en ese iPhone, no se apunta nada a su nombre');
  (oidos.pushNotificationActionPerformed || []).forEach((fn) => fn({ notification: { data: { url: '#mensajes' } } }));
  check(globalThis.location.hash === '#mensajes', 'al tocar un aviso, la app abre su pantalla (#mensajes)');
  (oidos.pushNotificationActionPerformed || []).forEach((fn) => fn({ notification: { data: { url: 'https://otra.web/' } } }));
  (oidos.pushNotificationReceived || []).forEach((fn) => fn({}));
  check(globalThis.location.hash === '#mensajes' && eventos.filter((t) => t === 'fbe-notificacion').length === 2, 'una dirección rara no se abre; y si llega con la app delante, la app se pone al día');
  check((oidos.pushNotificationActionPerformed || []).length === 1, 'y se escucha una sola vez, aunque se active o se abra la app varias veces');
  const sinApple = { ...PushNotifications, register: async () => { setTimeout(() => (oidos.registrationError || []).slice().forEach((fn) => fn({ error: 'no' })), 5); } };
  globalThis.Capacitor.Plugins.PushNotifications = sinApple;
  check(await av.tokenApns(2000) === null, 'si Apple no da el token (sin conexión, o en el simulador), sigue sin él');
  globalThis.Capacitor.Plugins.PushNotifications = PushNotifications;
  await push.desactivarPush(api);
  check(borradas.includes(`apns:${token}`) && quitados === 1 && (await push.suscripcionActual()) === null, 'al desactivarlas: fuera de la base y de Apple, y sin marca en el móvil');
  // (131, rama app-android) En Android: el token de Google con «fcm:», sin pasarlo a minúsculas, y los canales de avisos
  globalThis.Capacitor.getPlatform = () => 'android';
  const canales = [];
  const tokFcm = 'eXaMpLe:APA91b' + 'Ab_9-'.repeat(30);
  let tokAhora = tokFcm;
  globalThis.Capacitor.Plugins.PushNotifications = { ...PushNotifications,
    createChannel: async (c) => { canales.push(c); },
    register: async () => { setTimeout(() => (oidos.registration || []).slice().forEach((fn) => fn({ value: tokAhora })), 5); } };
  const deAndroid = [];
  const apiA = { ...api, registrarIphone: async () => { throw new Error('no es un iPhone'); }, registrarAndroid: async (t, ant) => { deAndroid.push([t, ant]); return 'id'; } };
  check(await push.activarPush(apiA) === 'activadas' && deAndroid.length === 1 && deAndroid[0][0] === tokFcm && deAndroid[0][1] === null && (await push.suscripcionActual())?.endpoint === `fcm:${tokFcm}`,
    'en Android, al activarlas, la base guarda su token de Google tal cual, con «fcm:»');
  const ids = canales.map((c) => c.id);
  check(['coach', 'entreno', 'recordatorios', 'equipo', 'atletas', 'fbe'].every((id) => ids.includes(id)) && new Set(ids).size === ids.length && canales.find((c) => c.id === 'coach').name === 'De tu coach' && canales.find((c) => c.id === 'atletas').name === 'De tus atletas',
    'y crea un canal por grupo, con los nombres de la hoja de Notificaciones (cada uno los puede silenciar en Ajustes)');
  check(av.tokenValido('ab'.repeat(32), false) === 'ab'.repeat(32) && av.tokenValido('AB'.repeat(32), false) === 'ab'.repeat(32) && av.tokenValido(tokFcm, false) === null && av.tokenValido(tokFcm, true) === tokFcm && av.tokenValido('corto', true) === null && av.tokenValido('con espacio ' + tokFcm, true) === null,
    'cada móvil acepta solo su tipo de token (Apple, en hexadecimal; Google, letras, cifras, «_», «-» y «:»)');
  const viejoA = tokAhora;
  tokAhora = 'nuevo:' + tokFcm;
  await push.sincronizarPush(apiA, 'supabase');
  check(deAndroid.length === 2 && deAndroid[1][0] === tokAhora && deAndroid[1][1] === viejoA, 'al abrir la app, si Google le ha cambiado el token, la base cambia el viejo por el nuevo');
  await push.desactivarPush(apiA);
  check(borradas.includes(`fcm:${tokAhora}`) && (await push.suscripcionActual()) === null, 'y al desactivarlas, fuera de la base');
  delete globalThis.Capacitor.getPlatform;
}

console.log('Descargar y compartir dentro de la app, y la barra de arriba (ui/app-arranque.js)');
{
  const escritos = [], compartidos = [];
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: {
    Filesystem: { writeFile: async (o) => { escritos.push(o); return { uri: `file:///cache/${o.path}` }; } },
    Share: { share: async (o) => { compartidos.push(o); return { activityType: 'com.apple.DocumentManagerUICore.SaveToFiles' }; } },
  } };
  const aa = await import('../web/src/ui/app-arranque.js');
  await aa.compartirEnApp({ archivos: [new File(['{"a":1}'], 'mis-datos.json', { type: 'application/json' })] });
  check(escritos.length === 1 && escritos[0].directory === 'CACHE' && escritos[0].path.endsWith('-mis-datos.json') && Buffer.from(escritos[0].data, 'base64').toString() === '{"a":1}'
    && compartidos[0].files?.[0] === `file:///cache/${escritos[0].path}`, 'lo que la web «descarga» se guarda en la caché de la app y se abre la hoja de compartir del iPhone con el archivo');
  const fetchAntes = globalThis.fetch;
  globalThis.fetch = async () => new Response(new Blob(['id,nombre\n1,Ana'], { type: 'text/csv' }));
  await aa.descargaAlCompartir('blob:capacitor://localhost/1234', 'fbe-esencial-piloto.csv');
  globalThis.fetch = fetchAntes;
  check(escritos.at(-1).path.endsWith('-fbe-esencial-piloto.csv') && Buffer.from(escritos.at(-1).data, 'base64').toString() === 'id,nombre\n1,Ana', 'también un enlace de descarga (blob:), con su nombre');
  check(aa.nombreSeguro('../a/b:c?.json') === 'a-b-c-.json' && aa.nombreSeguro('') === 'archivo', 'con un nombre de archivo sin barras ni signos raros');
  await aa.compartirEnApp({ texto: 'Mi récord', url: 'https://atletas.fuerzabasadaenevidencia.com/' });
  check(compartidos.at(-1).text === 'Mi récord' && compartidos.at(-1).url === 'https://atletas.fuerzabasadaenevidencia.com/' && !compartidos.at(-1).files, 'y texto o un enlace, sin archivo');
  check(aa.estiloBarra('#EEEEF2') === 'LIGHT' && aa.estiloBarra('#1E1548') === 'DARK' && aa.estiloBarra('#0E0D15') === 'DARK' && aa.estiloBarra('raro') === null,
    'la barra de arriba: letras oscuras con el tema claro, claras con el oscuro y en la portada');
  // (1.0.12) y el iPhone hace la misma cuenta con el color de la pantalla, sin esperar a que se lo digan (la hora se quedaba en negro sobre la noche)
  { const vc = readFileSync(new URL('../nativa/ios/App/App/ViewController.swift', import.meta.url), 'utf8');
    check(/override var preferredStatusBarStyle: UIStatusBarStyle \{ letrasDeLaHora \?\? super/.test(vc) && /0\.2126 \* lineal\(r\) \+ 0\.7152 \* lineal\(g\) \+ 0\.0722 \* lineal\(b\) > 0\.4 \? \.darkContent : \.lightContent/.test(vc) && /observe\(\\\.themeColor/.test(vc), 'iPhone: la hora, clara u oscura según el color de la pantalla de ahora'); }
  check(aa.estiloBarraApp('#EEEEF2', { android: true, debajo: false }) === 'DARK' && aa.estiloBarraApp('#EEEEF2', { android: true, debajo: true }) === 'LIGHT' && aa.estiloBarraApp('#EEEEF2', { android: false, debajo: false }) === 'LIGHT',
    '(Android) si la app queda debajo de la barra (motor web viejo), letras claras sobre la noche; si llega hasta arriba, como en el iPhone');
  const nat = leer('web/src/ui/nativo.js'), pkg = JSON.parse(leer('nativa/package.json')), spm = leer('nativa/ios/App/CapApp-SPM/Package.swift');
  check(nat.includes("if (esApp()) import('./app-arranque.js').then((m) => m.arrancar())") && pkg.dependencies['@capacitor/filesystem'] === '8.1.6' && pkg.dependencies['@capacitor/share'] === '8.0.3'
    && spm.includes('CapacitorFilesystem') && spm.includes('CapacitorShare'), 'se pone en marcha al abrir la app (aparte), con los plugins de archivos y de compartir en el proyecto');
}

console.log('Actualizar sin pasar por Apple (opción A; ui/app-arranque.js y scripts/build.mjs)');
{
  const aa = await import('../web/src/ui/app-arranque.js');
  const { NATIVO, versionMayor } = await import('../web/src/logica/version-nativa.js');
  const hechos = [];
  const U = (actual) => ({ current: async () => ({ bundle: { version: actual } }), list: async () => ({ bundles: [] }),
    download: async (o) => { hechos.push(['bajar', o]); return { id: 'b1', version: o.version }; }, next: async (o) => { hechos.push(['siguiente', o]); } });
  const man = (v, extra = {}) => async () => new Response(JSON.stringify({ version: v, nativoMin: NATIVO, archivos: [{ file_name: 'index.html', file_hash: 'ab', download_url: 'https://atletas.fuerzabasadaenevidencia.com/index.html' }], ...extra }));
  check(await aa.buscarActualizacion({ U: U('v1'), traer: man('v1') }) === 'al-dia' && !hechos.length, 'si la publicada es la que ya tiene, no baja nada');
  check(await aa.buscarActualizacion({ U: U('v1'), traer: man('v2', { nativoMin: NATIVO + 1 }) }) === 'no-vale' && !hechos.length, 'si la web nueva necesita una app más nueva (lo nativo), no se la manda');
  check(await aa.buscarActualizacion({ U: U('v1'), traer: man('v2') }) === 'preparada' && hechos[0][0] === 'bajar' && hechos[0][1].version === 'v2' && hechos[0][1].manifest.length === 1 && hechos[1][0] === 'siguiente' && hechos[1][1].id === 'b1',
    'si hay otra, baja con el manifiesto (solo lo que ha cambiado) y la deja para la próxima vez que se abra');
  check(versionMayor('0.306.0', '0.305.9') && !versionMayor('0.305.0', '0.305.0'), 'y compara versiones');
  hechos.length = 0;
  const conApp = (v, app) => man(v, app === undefined ? {} : { app });
  check(await aa.buscarActualizacion({ U: U('v1'), traer: conApp('v2'), esta: '0.319.2' }) === 'mas-vieja' && !hechos.length, 'una web publicada sin su versión (de antes de este aviso) no se baja');
  check(await aa.buscarActualizacion({ U: U('v1'), traer: conApp('v2', '0.319.1'), esta: '0.319.2' }) === 'mas-vieja' && !hechos.length, 'ni una más vieja que la que trae la app (nunca hacia atrás)');
  check(await aa.buscarActualizacion({ U: U('v1'), traer: conApp('v2', '0.319.2'), esta: '0.319.2' }) === 'preparada' && hechos[0][0] === 'bajar', 'la misma versión compilada aparte, sí');
  hechos.length = 0;
  check(await aa.buscarActualizacion({ U: U('v1'), traer: conApp('v2', '0.320.0'), esta: '0.319.2' }) === 'preparada' && hechos[0][0] === 'bajar', 'y una más nueva, también');
  check(leer('scripts/build.mjs').includes('const manifiesto = { version, app, nativoMin: NATIVO'), 'el manifiesto lleva la versión de package.json («app»)');
  const build = leer('scripts/build.mjs'), cfg = JSON.parse(leer('nativa/capacitor.config.json')), pkg = JSON.parse(leer('nativa/package.json')), spm = leer('nativa/ios/App/CapApp-SPM/Package.swift');
  check(build.includes('writeFileSync(join(salida, MANIFIESTO_APP), JSON.stringify(manifiesto));') && cfg.plugins?.CapacitorUpdater?.autoUpdate === false && pkg.dependencies['@capgo/capacitor-updater'] === '8.54.2' && spm.includes('CapgoCapacitorUpdater'),
    'el manifiesto sale con cada publicación, y el plugin va en modo propio (sin su servicio)');
  // (25/12/2026) El plugin manda de serie, en cada arranque, un número al azar del móvil y la versión a los servidores de quien
  // lo hace (plugin.capgo.app), aunque no se use su servicio: con las direcciones vacías no manda nada
  check(['statsUrl', 'updateUrl', 'channelUrl'].every((k) => cfg.plugins.CapacitorUpdater[k] === ''), 'y no manda nada a los servidores del plugin (estadísticas, canales y actualizaciones, sin dirección)');
  check(cfg.android.includePlugins.includes('@capgo/capacitor-updater'), 'la app de Android también lleva el actualizador');
  // (11/12/2026) Dentro de la app la página es capacitor://localhost: 'self' no es la web publicada, y sin su dirección en
  // connect-src el navegador bloqueaba la lectura del manifiesto (la app nunca veía la versión nueva).
  const { WEB_APP } = await import('../web/src/logica/version-nativa.js');
  const csp = (/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(leer('web/index.html')) || [])[1] || '';
  const conectar = (/connect-src ([^;]+)/.exec(csp) || [])[1]?.split(/\s+/) || [];
  check(conectar.includes(new URL(WEB_APP).origin), 'la regla de seguridad de la página deja leer el manifiesto publicado desde la app (connect-src con la dirección de la web)');
  let m = null; try { m = JSON.parse(leer('dist/app/manifiesto.json')); } catch { /* sin compilar */ }
  check(!m || (m.archivos.some((x) => x.file_name === 'index.html') && m.archivos.some((x) => x.file_name === 'config.js') && !m.archivos.some((x) => x.file_name.startsWith('app/') || x.file_name.startsWith('.') || x.file_name === 'sw.js' && false) && m.archivos.every((x) => /^[0-9a-f]{64}$/.test(x.file_hash))),
    'con todos los archivos de la web (index.html y config.js incluidos) y su huella sha256');
}

console.log('Subir a TestFlight (.github/workflows/ios-testflight.yml)');
{
  const wf = leer('.github/workflows/ios-testflight.yml'), asc = leer('nativa/firma/asc.mjs'), pk = JSON.parse(leer('nativa/package.json'));
  check(['APPLE_TEAM_ID', 'ASC_KEY_ID', 'ASC_ISSUER_ID', 'ASC_KEY'].every((v) => wf.includes(`secrets.${v}`)) && wf.includes('rm -rf "$RUNNER_TEMP/asc"') && wf.includes('security delete-keychain')
    && !/console\.log\([^)]*(ASC_KEY\b|token\()/.test(asc), 'la clave de API sale de los secretos, y al acabar se borran la clave y el llavero');
  // (10/12/2026) firma propia: con el nombre del equipo con tilde, lo que Xcode vuelve a firmar al exportar lo rechaza Apple
  const fp = leer('nativa/firma/firmar-proyecto.mjs');
  check(wf.includes('node nativa/firma/asc.mjs preparar') && wf.includes('firma/firmar-proyecto.mjs') && fp.includes('CODE_SIGN_STYLE = Manual') && fp.includes('PROVISIONING_PROFILE_SPECIFIER') && !wf.includes('-exportArchive') && !wf.includes('-allowProvisioningUpdates')
    && asc.includes("certificateType: 'DISTRIBUTION'") && asc.includes("profileType: 'IOS_APP_STORE'") && asc.includes("alg: 'ES256'") && asc.includes("dsaEncoding: 'ieee-p1363'"),
    'cada compilación se firma con un certificado de distribución y un perfil del App Store pedidos a App Store Connect (sin volver a firmar al exportar)');
  check(wf.includes('codesign --verify --strict') && /Authority=\(Apple Distribution\|iPhone Distribution\)/.test(wf) && wf.includes('Set :aps-environment production'),
    'antes de subir se comprueba que la firma es de distribución y que cumple su propio requisito; los avisos, de producción');
  check(/^\d+\.\d+\.\d+$/.test(pk.version) && wf.includes('CURRENT_PROJECT_VERSION="${{ github.run_number }}"') && wf.includes('xcrun altool --upload-app') && wf.includes('UPLOAD FAILED'),
    'se sube a App Store Connect con la versión de la tienda y un número de compilación nuevo cada vez, y si Apple la rechaza, el paso falla');
}

console.log('Cómo va enchufado');
{
  const hap = leer('web/src/ui/hapticos.js'), aul = leer('web/src/ui/aullido.js'), voz = leer('web/src/ui/aullido-voz.js'), aj = leer('web/src/ui/Ajustes.jsx');
  check(hap.includes("export const puedeVibrar = () => esApp() ||") && hap.includes("import('./hapticos-nativo.js')") && !/^import .*hapticos-nativo/m.test(hap),
    'vibrar usa lo nativo dentro de la app, y ese código va aparte (no pesa en el arranque de la web)');
  check(aul.includes('guardada: esApp() || !!navigator.serviceWorker?.controller'), 'el aullido sale también en la app (allí todo va dentro: siempre está guardada)');
  check(voz.includes("pluginNativo('NativeAudio')") && voz.includes('ignoreSilent: false') && voz.includes("assetPath: `public/${SONIDO}`"), 'y suena con el audio nativo, mezclado con la música y respetando el modo silencio');
  check(aj.includes('{(!esIOS() || esApp()) && <Interruptor id="aj-aullido"'), '«Aullido al abrir» sale en la app de iPhone (allí sí puede sonar al abrir)');
  const cfg = JSON.parse(leer('nativa/capacitor.config.json'));
  check(cfg.appId === 'com.fuerzabasadaenevidencia.equipo' && cfg.appName === 'FBE Equipo' && cfg.webDir === '../dist', 'la carcasa: su identificador, su nombre y la web de dist');
  check(existsSync(new URL('../nativa/ios/App/App.xcodeproj/project.pbxproj', import.meta.url)) && leer('nativa/ios/App/CapApp-SPM/Package.swift').includes('CapgoCapacitorHealth'), 'el proyecto de Xcode, con sus plugins por Swift Package Manager');
  const plist = leer('nativa/ios/App/App/Info.plist');
  check(['NSHealthShareUsageDescription', 'NSHealthUpdateUsageDescription', 'NSMicrophoneUsageDescription', 'NSCameraUsageDescription', 'NSPhotoLibraryUsageDescription'].every((k) => plist.includes(`<key>${k}</key>`)) && plist.includes('<key>ITSAppUsesNonExemptEncryption</key>'),
    'los textos de los permisos (aprobados por Pelayo el 29/11) y sin cifrado propio que declarar');
  // (1.0.13) la ubicación: el iPhone la da una vez, al tocar el botón; la web la pide por el mismo sitio en la app y en el navegador
  const fbe = leer('nativa/ios/App/App/FbeAppPlugin.swift'), ubi = leer('web/src/ui/ubicacion.js'), tiempo = leer('web/src/ui/atleta/Tiempo.jsx');
  check(plist.includes('<key>NSLocationWhenInUseUsageDescription</key>') && !plist.includes('NSLocationAlways') && fbe.includes('CAPPluginMethod(name: "ubicacion"') && fbe.includes('g.requestLocation()') && !fbe.includes('startUpdatingLocation'),
    'la ubicación, solo con la app abierta y una lectura cada vez: nunca se sigue a nadie');
  check(ubi.includes("pluginNativo('FbeApp')") && ubi.includes('navigator.geolocation.getCurrentPosition') && tiempo.includes('await pedirUbicacion()') && !tiempo.includes('navigator.geolocation'), 'y «Usar mi ubicación» la pide con lo que haya');
  {
    const antes = globalThis.Capacitor, { pedirUbicacion } = await import('../web/src/ui/ubicacion.js');
    const conApp = (ubicacion) => { globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { FbeApp: ubicacion ? { ubicacion } : {} } }; };
    const motivo = () => pedirUbicacion().then(() => 'bien', (e) => e.motivo);
    conApp(async () => ({ lat: 40.48, lon: -3.69 }));
    const r = await pedirUbicacion();
    conApp(async () => { throw Object.assign(new Error('Sin permiso'), { code: 'permiso' }); });
    const sin = await motivo();
    conApp(async () => ({}));
    const raro = await motivo();
    conApp(null);
    const vieja = await motivo();
    globalThis.Capacitor = antes;
    check(r.lat === 40.48 && r.lon === -3.69 && sin === 'permiso' && raro === 'sin-sitio' && vieja === 'no-hay', 'con permiso, sin permiso, sin sitio y en una app de antes');
  }
  const wf = leer('.github/workflows/ios.yml');
  check(wf.includes('group: ios-${{ github.ref }}') && wf.includes('CODE_SIGNING_ALLOWED=NO') && !wf.includes('group: pages'), 'se compila en un Mac de GitHub, sin firmar, y nunca cancela la publicación de la web');
}

console.log('Salud, entrenos y avisos, enchufados');
{
  const conex = leer('web/src/ui/atleta/Conexiones.jsx'), app = leer('web/src/ui/App.jsx'), push = leer('web/src/datos/push.js'), api = leer('web/src/datos/api.js');
  const sesion = leer('web/src/ui/atleta/Sesion.jsx'), comun = leer('web/src/ui/atleta/sesion-comun.jsx'), encurso = leer('web/src/ui/atleta/EnCurso.jsx'), noti = leer('web/src/ui/NotificacionesHoja.jsx');
  const sn = leer('web/src/ui/salud-nativa.js');
  const saludApp = leer('web/src/ui/atleta/SaludApp.jsx');
  check(conex.includes("if (esApp()) return <EnLaApp nombre=\"HojaSaludApp\"") && conex.includes("if (esApp()) return sesion ? <EnLaApp nombre=\"ApuntarEnSaludApp\"") && conex.includes("import('./SaludApp.jsx')"),
    'en la app de iPhone, la hoja de Salud y «Apuntar en Salud» son las de la app (pedidas aparte); en la de Android, las de la web');
  check(saludApp.includes('Conectar con Salud') && !saludApp.includes('ATAJO_') && saludApp.includes('export function HojaSaludApp') && saludApp.includes('export function ApuntarEnSaludApp') && saludApp.includes('marcarEntrenoEnSalud(sesion.id)'),
    'que conecta con un botón (sin los pasos del atajo) y apunta el entreno directo, una sola vez');
  check(app.includes("import('./salud-nativa.js').then((m) => m.sincronizarSiToca(api, atletaId))") && app.includes("document.addEventListener('visibilitychange', mandar)"),
    'y manda los datos al entrar y al volver a la app');
  check(!/^import .*(salud-nativa|SaludApp)/m.test(app + conex) && !/^import .*avisos-app/m.test(push + api), 'lo de la app se pide aparte: el arranque de la web casi no pesa más');
  check(api.includes("if (esApp()) return (await import('./avisos-app.js')).programarDescanso(api, fin, despues);") && api.includes("if (esApp()) { await (await import('./avisos-app.js')).cancelarDescanso(); return; }"),
    'el aviso del final del descanso, en la app, es un aviso del propio móvil');
  check(sesion.includes('api?.programarDescanso && avisaAlMovil()') && comun.includes('const conAvisoAlMovil = avisaAlMovil;') && encurso.includes('&& avisaAlMovil()) api?.cancelarDescanso'),
    'y lo programan y lo anulan los mismos sitios que en la web');
  // (avisos 76) con los pasos dibujados: Ajustes del iPhone → Notificaciones → FBE Equipo
  check(noti.includes("bloqueado: esApp() ? 'Las has desactivado para la app.") && /\['ajustes', 'Abre Ajustes del iPhone'\], \['campana', 'Notificaciones'\], \['movil', 'FBE Equipo'\]/.test(noti),
    'si se quitaron en el iPhone, la hoja dice dónde volver a darlas, con los pasos dibujados (no habla del navegador)');
  check(leer('web/src/ui/pista-descanso.js').includes('export function plataformaPistaAqui() {\n  if (esApp()) return null;'),
    'en la app no sale «Avisar aunque bloquees el móvil» (la pista de audio): ya avisa el propio iPhone');
  const swift = leer('nativa/ios/App/App/FbeSaludPlugin.swift'), vc = leer('nativa/ios/App/App/ViewController.swift'), escena = leer('nativa/ios/App/App/SceneDelegate.swift');
  const guion = leer('nativa/ios/App/App/Base.lproj/Main.storyboard'), pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  const ent = leer('nativa/ios/App/App/App.entitlements'), priv = leer('nativa/ios/App/App/PrivacyInfo.xcprivacy');
  check(swift.includes('public let jsName = "FbeSalud"') && ['pedirPermisos', 'estadoEntrenos', 'guardarEntreno'].every((m) => swift.includes(`CAPPluginMethod(name: "${m}"`) && swift.includes(`@objc func ${m}(`)),
    'el plugin propio de Salud (FbeSalud), con sus tres órdenes');
  check(['pedirPermisos', 'guardarEntreno'].every((m) => sn.includes(`.${m}(`)) && ['steps', 'sleep', 'restingHeartRate', 'heartRateVariability'].every((t) => swift.includes(`case "${t}":`)),
    'con los mismos nombres que usa la web (órdenes y datos)');
  const tipos = ['fuerza', 'flexibilidad', 'carrera', 'bici', 'remo', 'eliptica', 'natacion', 'caminar', 'cardio'];
  check(tipos.filter((t) => t !== 'fuerza').every((t) => swift.includes(`case "${t}":`)) && swift.includes('default: return .traditionalStrengthTraining') && swift.includes('HKWorkoutBuilder('),
    'cada tipo de entreno de la app tiene el suyo en Salud (la fuerza, de fuerza tradicional), con HKWorkoutBuilder');
  check(vc.includes('class ViewController: CAPBridgeViewController') && vc.includes('bridge?.registerPluginInstance(FbeSaludPlugin())') && escena.includes('window?.rootViewController = ViewController()') && guion.includes('customClass="ViewController" customModule="App"'),
    'se registra al abrir la app (su propia pantalla de Capacitor)');
  const delegado = leer('nativa/ios/App/App/AppDelegate.swift'), config = JSON.parse(leer('nativa/capacitor.config.json'));
  check(delegado.includes('NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)') && delegado.includes('.capacitorDidFailToRegisterForRemoteNotifications')
    && /<key>aps-environment<\/key>\s*<string>development<\/string>/.test(ent) && config.plugins?.PushNotifications?.presentationOptions?.join() === 'badge,sound,alert',
    'los avisos del servidor: el token de Apple llega al plugin, el permiso de avisos remotos y se ven también con la app delante');
  check(['FbeSaludPlugin.swift in Sources', 'ViewController.swift in Sources', 'PrivacyInfo.xcprivacy in Resources'].every((x) => pbx.split(`/* ${x} */`).length === 3) && pbx.split('CODE_SIGN_ENTITLEMENTS = App/App.entitlements;').length === 3,
    'y está en el proyecto de Xcode (código, manifiesto de privacidad y permisos de Salud)');
  check(/<key>com\.apple\.developer\.healthkit<\/key>\s*<true\/>/.test(ent) && /<key>NSPrivacyTracking<\/key>\s*<false\/>/.test(priv) && priv.includes('NSPrivacyCollectedDataTypeHealth') && priv.includes('NSPrivacyCollectedDataTypeFitness'),
    'con el permiso de Salud (HealthKit) y el manifiesto de privacidad: sin rastreo, y los datos que la app guarda');
}

console.log('La app de iPhone, solo para FBE Equipo de momento (10/12/2026)');
{
  const { soloEnLaWeb, AVISO_SOLO_WEB, MODALIDAD_POR_SU_CUENTA } = await import('../web/src/logica/esencial.js');
  const esencial = { id: 'a', modalidad: MODALIDAD_POR_SU_CUENTA }, equipo = { id: 'b', modalidad: 'asesoria' };
  check(soloEnLaWeb(esencial, true) === true && soloEnLaWeb(esencial, false) === false && soloEnLaWeb(equipo, true) === false && soloEnLaWeb(null, true) === false && soloEnLaWeb({ id: 'c' }, true) === false,
    'solo se queda fuera una cuenta de FBE Esencial y solo en la app de iPhone: en la web no cambia nada, y los atletas de la asesoría entran como siempre');
  const frases = Object.values(AVISO_SOLO_WEB).join(' ');
  check(Object.keys(AVISO_SOLO_WEB).join() === 'titulo,texto,nota' && !/€|precio|pag[oa]|compr|suscri|contrat|renov|tarifa|https?:|www\.|\.com/i.test(frases) && /app web/.test(frases),
    `su aviso no habla de dinero ni lleva enlaces: «${AVISO_SOLO_WEB.titulo}»`);
  const app = leer('web/src/ui/App.jsx');
  const bloque = (/else if \(soloWeb\) vista = \(([\s\S]*?)\n  \);/.exec(app) || [])[1] || '';
  check(/const soloWeb = estado\.fase === 'atleta' && soloEnLaWeb\(estado\.atleta, esApp\(\), conCompras, esAppAndroid\(\)\);/.test(app) && soloEnLaWeb(esencial, true, true) === false && /const atletaId = soloWeb \? null :/.test(app) && /const dentro = !soloWeb && /.test(app)
    && app.indexOf('else if (soloWeb) vista = (') < app.indexOf("else if (estado.fase === 'atleta') vista = <AtletaApp />;") && app.indexOf('else if (soloWeb) vista = (') > 0,
    'App.jsx: con esa cuenta (en una app sin la compra de Apple) no se abre su ficha ni se manda nada a Salud ni se apunta el móvil para avisos; con la compra (15/12), entra');
  check(/data-solo-web=""/.test(bloque) && /AVISO_SOLO_WEB\.titulo/.test(bloque) && /onClick=\{ctx\.salir\}>Cerrar sesión</.test(bloque) && !/<a\b|href|window\.open/.test(bloque),
    'la pantalla solo tiene el aviso y «Cerrar sesión»: ningún enlace');
  check(/if \(soloWeb\) return;[^\n]*\n\s*apuntarApp\(appDe\(/.test(app), 'y la app de iPhone no se viste de FBE Esencial (ni lo recuerda para la pantalla de entrada)');
}

console.log('El aviso del App Store, preparado y apagado (10/12/2026)');
{
  const A = await import('../web/src/logica/app-store.js');
  const bueno = 'https://apps.apple.com/es/app/fbe-equipo/id6754321098';
  check(A.APP_STORE === null || A.enlaceValido(A.APP_STORE), `apagado mientras no haya enlace (ahora: ${A.APP_STORE === null ? 'apagado' : A.APP_STORE})`);
  check(A.enlaceValido(bueno) && A.enlaceValido('https://apps.apple.com/app/id6754321098') && !A.enlaceValido('http://apps.apple.com/app/id6754321098')
    && !A.enlaceValido('https://apps.apple.com.ejemplo.com/app/id6754321098') && !A.enlaceValido('https://ejemplo.com/id6754321098') && !A.enlaceValido('javascript:alert(1)') && !A.enlaceValido(null),
    'solo vale un enlace https del App Store con su número de app');
  const equipo = { id: 'a', modalidad: 'asesoria' }, esencial = { id: 'b', modalidad: 'por_su_cuenta' };
  const o = (x) => A.ofrecerAppStore({ enlace: bueno, ios: true, enLaApp: false, atleta: equipo, propio: false, ...x });
  check(o({}) && !o({ enlace: null }) && !o({ ios: false }) && !o({ enLaApp: true }) && !o({ atleta: esencial }) && !o({ propio: true }) && !o({ atleta: null }),
    'se ofrece solo a un atleta de la asesoría, en un iPhone o iPad, fuera de la app y con el enlace puesto (no a FBE Esencial, ni al coach en su ficha)');
  const textos = Object.values(A.AVISO_APP_STORE).join(' ') + ' ' + Object.values(A.PASO_APP_STORE).join(' ');
  check(!/€|precio|grat|pag[oa]|compr|suscri|contrat|https?:/i.test(textos) && /App Store/.test(A.AVISO_APP_STORE.titulo), `sus textos no hablan de dinero: «${A.AVISO_APP_STORE.titulo}»`);
  const hoy = leer('web/src/ui/atleta/Hoy.jsx'), tarjeta = leer('web/src/ui/atleta/AvisoAppStore.jsx');
  check(/perezoso\(\(\) => import\('\.\/AvisoAppStore\.jsx'\)/.test(hoy) && /ofrecerAppStore\(\{ enlace: appStore, ios: esIOS\(\), enLaApp: dentroDeLaApp\(\), atleta, propio \}\)/.test(hoy)
    && /conAppStore\s*\?\s*\{ id: 'instalar', texto: PASO_APP_STORE\.texto/.test(hoy) && /usePreferencia\('fbe-aviso-appstore', false\)/.test(hoy),
    'Hoy: el primer paso pasa a «Descárgala del App Store» y la tarjeta va en su trozo (se cierra con «Ahora no» o al pulsar)');
  check(/href=\{enlace\} target="_blank" rel="noopener noreferrer" onClick=\{alCerrar\}/.test(tarjeta) && /data-aviso-appstore=""/.test(tarjeta), 'la tarjeta abre el App Store fuera de la app');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
