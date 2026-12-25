// Las mejoras nativas de la app de iPhone (11/12/2026): la valoración en un buen momento, el buscador del iPhone
// (Spotlight), los minutos de atención plena en Salud, los enlaces de la web que abren la app (y el archivo de Apple que
// los permite), Siri y Atajos, el icono oscuro y tintado y el iPad.
//   node test/mejoras-nativas.test.mjs
import { readFileSync, existsSync } from 'node:fs';
import { pantallaDeEnlace } from '../web/src/ui/widgets-app.js';
import { aasa } from '../scripts/aasa.mjs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

// Un localStorage y un Capacitor de mentira
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const llamadas = [];
const plugins = {
  FbeApp: { pedirValoracion: async () => { llamadas.push('valorar'); return { ok: true }; }, indexar: async ({ items }) => { llamadas.push(['indexar', items.length]); return { indexados: items.length }; }, borrarIndice: async () => { llamadas.push('borrar'); return { ok: true }; } },
  FbeSalud: { guardarAtencionPlena: async (o) => { llamadas.push(['atencion', o.minutos]); return { ok: true }; } },
};
globalThis.Capacitor = { isNativePlatform: () => true, Plugins: plugins };
globalThis.window = new EventTarget();
const X = await import('../web/src/ui/app-extra.js');
const DIA = 86400000, T0 = Date.UTC(2026, 11, 1, 10);

console.log('\n1 · La valoración, en un buen momento');
{
  X.marcarPrimeraVez(T0);
  check(!X.tocaValorar(T0 + 3 * DIA), 'la primera semana con la app, no se pide');
  check(X.tocaValorar(T0 + 8 * DIA), 'pasada la primera semana, sí');
  check(await X.pedirValoracionSiToca(T0 + 8 * DIA) === true && llamadas.includes('valorar'), 'la pide a Apple (FbeApp.pedirValoracion)');
  llamadas.length = 0;
  check(await X.pedirValoracionSiToca(T0 + 40 * DIA) === false && !llamadas.includes('valorar'), 'como mucho una vez cada 120 días');
  check(await X.pedirValoracionSiToca(T0 + 130 * DIA) === true, 'a los 120 días, otra vez');
  const fin = leer('web/src/ui/atleta/EscenaFinal.jsx');
  check(fin.includes('pedirValoracionSiToca') && /\(records \|\| semana\) && esApp\(\)/.test(fin), 'se pide al cerrar un récord o la semana completa, solo en la app');
}

console.log('\n2 · El buscador del iPhone (Spotlight)');
{
  const items = X.itemsBuscador({ pestanas: [['hoy', 'Hoy'], ['semana', 'Semana'], ['', 'nada']], protocolos: [{ id: 'meditar', titulo: 'Meditar', corto: 'Diez minutos' }, { id: 'x' }] });
  check(items.length === 3 && items[0].ruta === '#hoy' && items[2].ruta === '#protocolo/meditar' && items[2].texto === 'Diez minutos', 'las pantallas de cada uno y los protocolos (cada uno con su ficha)');
  llamadas.length = 0;
  check(await X.indexarBuscador({ pestanas: [['hoy', 'Hoy']] }, T0) === 1 && await X.indexarBuscador({ pestanas: [['hoy', 'Hoy']] }, T0 + 3600000) === 0, 'una vez al día como mucho (si no cambia lo que hay)');
  check(await X.indexarBuscador({ pestanas: [['hoy', 'Hoy'], ['comidas', 'Comidas']] }, T0 + 7200000) === 2, 'si cambian las pantallas, se vuelve a indexar');
  await X.borrarBuscador();
  check(llamadas.includes('borrar') && mem.get('fbe-indice') === undefined, 'al cerrar sesión se borra');
  check(leer('web/src/ui/widgets-app.js').includes("import('./app-extra.js').then((m) => m.borrarBuscador())") && leer('web/src/ui/App.jsx').includes('olvidarWidgetsApp();') && leer('web/src/ui/atleta/AtletaApp.jsx').includes("import('../app-extra.js').then((m) => m.alEntrar({ api, id: atleta?.id,") && leer('web/src/ui/app-extra.js').includes('indexarBuscador({ pestanas, protocolos: P?.PROTOCOLOS || [] })'), 'la app indexa al entrar (desde su trozo, no en el arranque) y borra al salir');
  const sw = leer('nativa/ios/App/App/FbeAppPlugin.swift');
  check(sw.includes('CSSearchableIndex') && sw.includes('fbeequipo://ir/') && sw.includes('requestReview'), 'el plugin nativo indexa, abre cada resultado en su pantalla y pide la valoración');
  const sc = leer('nativa/ios/App/App/SceneDelegate.swift');
  check(sc.includes('CSSearchableItemActionType') && sc.includes('SceneDelegateProxy.shared.scene(scene, continue: userActivity)'), 'un resultado del buscador abre su pantalla; los enlaces de la web siguen yendo a Capacitor');
}

console.log('\n3 · Respirar y meditar, a Salud como minutos de atención plena');
{
  const ATL = 'a1';
  llamadas.length = 0;
  check(await X.atencionPlena('meditar', ATL, T0) === false && !llamadas.length, 'sin «Apuntar en Salud» encendido, nada');
  const { ponerApuntarSolo } = await import('../web/src/ui/salud-nativa.js');
  ponerApuntarSolo(ATL, true);
  check(await X.atencionPlena('meditar', ATL, T0) === true && llamadas.some((l) => l[0] === 'atencion' && l[1] === 5), 'con él, meditar apunta cinco minutos');
  check(await X.atencionPlena('meditar', ATL, T0 + 60000) === false, 'una vez al día por protocolo (desmarcar y volver a marcar no lo apunta dos veces)');
  check(await X.atencionPlena('descanso-guiado', ATL, T0) === true && llamadas.some((l) => l[0] === 'atencion' && l[1] === 10), 'el descanso guiado, diez');
  check(await X.atencionPlena('caminar', ATL, T0) === false, 'los protocolos que no son de respirar o meditar, nada');
  check(await X.atencionPlena('meditar', 'otro', T0 + DIA) === false, 'solo el atleta que lo encendió en este iPhone');
  const pl = leer('nativa/ios/App/App/FbeSaludPlugin.swift'), info = leer('nativa/ios/App/App/Info.plist');
  check(pl.includes('guardarAtencionPlena') && pl.includes('.mindfulSession'), 'el plugin de Salud guarda la sesión de atención plena');
  check(info.includes('minutos de atención plena'), 'el permiso de Salud lo dice');
  const tp = leer('web/src/ui/TarjetaProtocolos.jsx');
  check(tp.includes('atencionPlena') && tp.includes('esApp()'), 'al marcar el protocolo, en la app');
}

console.log('\n4 · Enlaces de la web que abren la app, y las contraseñas del Llavero');
{
  check(pantallaDeEnlace('fbeequipo://ir/hoy') === '#hoy' && pantallaDeEnlace('fbeequipo://ir/protocolo/meditar') === '#protocolo/meditar', 'el buscador abre fbeequipo://ir/<pantalla>');
  check(pantallaDeEnlace('fbeequipo://ir/hoy%22onload') === null && pantallaDeEnlace('fbeequipo://ir/a/b/c') === null, 'y nada raro');
  check(pantallaDeEnlace('https://atletas.fuerzabasadaenevidencia.com/#mensajes') === '#mensajes' && pantallaDeEnlace('https://atletas.fuerzabasadaenevidencia.com/') === '#hoy'
    && pantallaDeEnlace('https://atletas.fuerzabasadaenevidencia.com/#<script>') === '#hoy', 'un enlace de la web abre su pantalla (o Hoy)');
  check(pantallaDeEnlace('https://otra.com/#hoy') === null, 'los de otras webs, no');
  const a = aasa('ABCDE12345');
  const comp = a.applinks.details[0].components;
  check(a.applinks.details[0].appIDs[0] === 'ABCDE12345.com.fuerzabasadaenevidencia.equipo' && a.webcredentials.apps[0] === 'ABCDE12345.com.fuerzabasadaenevidencia.equipo', 'el archivo de Apple con la app y las contraseñas');
  check(comp.some((c) => c.exclude && c['#'] === '*access_token*') && comp.some((c) => c.exclude && c['#'] === '*type=recovery*') && comp.some((c) => c.exclude && c['/'] === '/app/*'), 'los enlaces de entrar y de cambiar la contraseña siguen en la web');
  check(comp.findIndex((c) => c['/'] === '/') > comp.findIndex((c) => c['/'] === '/modelos/*'), 'las exclusiones van antes que la página de la app');
  const ent = leer('nativa/ios/App/App/App.entitlements');
  check(ent.includes('applinks:atletas.fuerzabasadaenevidencia.com') && ent.includes('webcredentials:atletas.fuerzabasadaenevidencia.com'), 'la app lo pide (associated domains)');
  check(leer('.github/workflows/publicar.yml').includes('node scripts/aasa.mjs dist') && leer('.github/workflows/ios-testflight.yml').includes('ASSOCIATED_DOMAINS'), 'la publicación escribe el archivo y TestFlight activa la capacidad');
  check(leer('web/src/ui/Entrada.jsx').includes('id="acc-email" etiqueta="Email" icono="sobre" type="email" autoComplete="username"'), 'el email de entrar se marca como usuario (el Llavero lo rellena)');
}

console.log('\n5 · Siri, Atajos y el botón de acción');
{
  const at = leer('nativa/ios/App/App/Atajos.swift');
  check(at.includes('AppShortcutsProvider') && at.includes('AbrirSesionHoy') && at.includes('QueMeTocaHoy') && at.includes('ApuntarCosaHoy') && at.includes('AppShortcut(intent: EscribirACoach()') && /ControlWidgetButton\(action: EmpezarDescanso\(\)\)/.test(leer('nativa/ios/App/FBEWidgets/FBEWidgets.swift')), 'empezar la sesión, qué toca hoy, apuntar un suplemento o protocolo y escribir a tu coach (el descanso, en el Centro de control)');
  check((at.match(/\\\(\.applicationName\)/g) || []).length >= 6, 'cada frase lleva el nombre de la app (lo pide Apple)');
  // (IA del iPhone, 13/12/2026) «Apunta mi peso» (aprobado por Pelayo): se le dice a Siri, pero Siri nunca lo dice en voz alta
  check(!at.split('\n').some((l) => /\.result\(dialog|IntentDialog\(stringLiteral/.test(l) && /\bkg\b|\\\((kg|redondo)/.test(l)), 'Siri no dice el peso');
  check(leer('nativa/ios/App/App/FbeWidgetsPlugin.swift').includes('updateAppShortcutParameters'), 'al cambiar lo de hoy, Siri se entera de las cosas que se pueden apuntar');
  const pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  check(pbx.includes('Atajos.swift in Sources') && pbx.includes('FbeAppPlugin.swift in Sources'), 'los archivos nuevos están en el proyecto');
  check(leer('nativa/ios/App/App/ViewController.swift').includes('FbeAppPlugin()'), 'el plugin nuevo se registra');
}

console.log('\n6 · El icono oscuro y tintado, y el iPad');
{
  const c = JSON.parse(leer('nativa/ios/App/App/Assets.xcassets/AppIcon.appiconset/Contents.json'));
  const ap = c.images.map((i) => i.appearances?.[0]?.value || 'claro');
  check(ap.includes('dark') && ap.includes('tinted') && c.images.every((i) => existsSync(new URL(`../nativa/ios/App/App/Assets.xcassets/AppIcon.appiconset/${i.filename}`, import.meta.url))), 'tres versiones del icono (normal, oscuro y tintado) y sus imágenes');
  const info = leer('nativa/ios/App/App/Info.plist');
  check(info.includes('UISupportedInterfaceOrientations~ipad') && /TARGETED_DEVICE_FAMILY = "1,2"/.test(leer('nativa/ios/App/App.xcodeproj/project.pbxproj')), 'sigue para iPad (quitarlo de una app publicada no se puede), en las cuatro orientaciones');
}

console.log('\n7 · Los botones de los avisos');
{
  const { categoriaApns, cuerpoApns } = await import('../supabase/functions/enviar-notificaciones/apns.js');
  const U = '0b0e6f2a-1111-4222-8333-444455556666';
  check(categoriaApns({ tipo: 'respuesta', url: '#mensajes' }) === 'fbe-mensaje' && categoriaApns({ tipo: 'mensaje', url: `#mensajes/${U}` }) === 'fbe-mensaje', 'los mensajes del chat, «Responder» (al coach y al atleta)');
  check(categoriaApns({ tipo: 'respuesta', url: `#videos/${U}` }) === null, 'la corrección de un vídeo no se responde desde el aviso');
  check(categoriaApns({ tipo: 'suplementos' }) === 'fbe-hecho' && categoriaApns({ tipo: 'protocolos' }) === 'fbe-hecho', 'suplementos y protocolos, «Hecho»');
  check(categoriaApns({ tipo: 'nutricion', titulo: 'Te toca: Avena con yogur' }) === 'fbe-comida' && categoriaApns({ tipo: 'nutricion', titulo: '¿Te pesas hoy?' }) === null, 'la comida de su hora, «Me lo he comido» (pesarse, no)');
  check(categoriaApns({ tipo: 'sesion_hoy' }) === 'fbe-sesion' && categoriaApns({ tipo: 'checkin' }) === null, 'la sesión, «Empezar»; el resto, sin botones');
  check(cuerpoApns({ tipo: 'suplementos', titulo: 'x' }).aps.category === 'fbe-hecho' && !('category' in cuerpoApns({ tipo: 'checkin', titulo: 'x' }).aps), 'va en el aviso (aps.category)');
  const r = leer('nativa/ios/App/App/AvisosRouter.swift');
  check(['fbe-mensaje', 'fbe-hecho', 'fbe-comida', 'fbe-sesion'].every((c) => r.includes(`identifier: "${c}"`)), 'el iPhone conoce las cuatro categorías');
  check(r.includes('UNTextInputNotificationAction') && /responder.*options: \[\.foreground\]/s.test(r) && /hecho = UNNotificationAction\(identifier: Self\.hecho, title: "Hecho", options: \[\]/.test(r), '«Responder» abre la app (la web lo manda); «Hecho», sin abrirla');
  check(leer('nativa/ios/App/App/AppDelegate.swift').includes('AvisosRouter.instalar()') && leer('nativa/ios/App/App/ViewController.swift').includes('AvisosRouter.engancharCapacitor(bridge?.notificationRouter)'), 'va delante del de Capacitor desde el arranque');
  check(r.includes('pendientes.append(response)') && r.includes('AlmacenWidgets.marcar'), 'lo que llega antes que Capacitor no se pierde; lo marcado va como lo de los widgets');

  // Qué sabe el iPhone para marcar (lo que la web deja para los widgets)
  const W = await import('../web/src/logica/widgets.js');
  const s = W.piezaSuplementos([{ id: 'a', nombre: 'Creatina monohidrato de muy buena calidad y pura', tomado: false, aviso: '08:30:00' }, { id: 'b', nombre: 'Omega 3', tomado: false, aviso: null }]);
  check(s[0].h === '08:30' && s[0].t.length === 40 && s[1].h === undefined, 'cada suplemento, con la hora de su aviso y su nombre como lo corta el aviso (40)');
  const p = W.piezaProtocolos([{ p: { id: 'meditar', titulo: 'Meditar' }, st: {}, hecho: false, nombre: 'Meditar diez minutos', aviso: '21:00' }]);
  check(p[0].h === '21:00' && p[0].t === 'Meditar diez minutos', 'cada protocolo, con su nombre (el del aviso) y su hora');
  const m = W.piezaMenu({ deHoy: [{ id: 1, toma: 'comida', texto: 'Arroz', hecho: false }, { id: 2, toma: 'comida', texto: 'Fruta', hecho: false }, { id: 3, toma: 'cena', texto: 'X', hecho: false, fuera: true }, { id: 4, toma: 'desayuno', texto: 'Y', hecho: true }], tomaAhora: 'comida' });
  check(m.pend.length === 2 && m.pend[0].toma === 'comida' && m.pend.every((e) => e.id !== '3' && e.id !== '4'), 'lo que queda por comer hoy (sin lo de fuera ni lo comido)');
  const sw = leer('nativa/ios/App/Compartido/WidgetsDatos.swift');
  check(/var h: String\? = nil/.test(sw) && /var pend: \[Plato\]\? = nil/.test(sw), 'y el iPhone lo lee');
  check(r.includes('" y \\\\d+ más$"') || r.includes('#" y \\d+ más$"#'), '«Te toca: Avena y 2 más» se queda en «Avena»');

  // La web: responder, empezar y lo marcado
  const R = await import('../web/src/ui/respuesta-aviso.js');
  check(R.ponerRespuesta('  Perfecto, mañana lo hago ', '#mensajes', 1000) && R.tomarRespuesta({ atletaId: 'x', yo: 'coach' }, 2000) === null && R.tomarRespuesta({ atletaId: 'x', yo: 'atleta' }, 2000) === 'Perfecto, mañana lo hago', 'la respuesta del atleta la manda su chat (y no otro)');
  check(R.ponerRespuesta('Vale', `#mensajes/${U}`, 0) && R.tomarRespuesta({ atletaId: 'otro', yo: 'coach' }, 1) === null && R.tomarRespuesta({ atletaId: U, yo: 'coach' }, 1) === 'Vale', 'la del coach, el chat de ese atleta');
  check(R.ponerRespuesta('Tarde', '#mensajes', 0) && R.tomarRespuesta({ yo: 'atleta' }, 11 * 60000) === null && !R.ponerRespuesta('   ', '#mensajes') && !R.ponerRespuesta('x', '#hoy'), 'pasados diez minutos, nada; vacía o fuera del chat, nada');
  const av = leer('web/src/datos/avisos-app.js'), chat = leer('web/src/ui/Chat.jsx');
  check(av.includes("accion === 'fbe-responder'") && chat.includes('tomarRespuesta({ atletaId, yo })') && chat.includes('salida.encolar({ atletaId, autor: yo, texto: t'), 'sale por la bandeja de salida del chat (con o sin cobertura)');
  check(av.includes("accion === 'fbe-hecho' || accion === 'fbe-comido'") && av.includes("import('../ui/widgets-app.js').then((m) => m.aplicarMarcasOtraVez())") && leer('web/src/ui/widgets-app.js').includes('export const aplicarMarcasOtraVez = () => conQue && aplicarMarcas(conQue);'), 'con la app abierta, lo marcado desde el aviso se apunta al momento');
  check(av.includes("if (accion === 'fbe-empezar') { location.hash = '#empezar'; return; }") && leer('web/src/ui/atleta/AtletaApp.jsx').includes("if (h === 'empezar') { accion.current = 'sesion'; setPideSesion((n) => n + 1); setTab('hoy'); ponerRuta('#hoy'); return; }") && pantallaDeEnlace('fbeequipo://empezar') === '#empezar' && leer('nativa/ios/App/App/Atajos.swift').includes('fbeequipo://empezar'), '«Empezar» y «Empieza mi sesión» abren la sesión que toca');
}

console.log('\n8 · El final del descanso como una alarma (iOS 26)');
{
  const a = leer('nativa/ios/App/Compartido/Alarma.swift'), info = leer('nativa/ios/App/App/Info.plist'), pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  check(a.includes('AlarmManager.shared') && a.includes('#available(iOS 26.0, *)') && a.includes('canImport(AlarmKit)'), 'AlarmKit, solo en iOS 26 (en los de antes, el aviso de siempre)');
  check(info.includes('NSAlarmKitUsageDescription') && (pbx.match(/\tAlarmKit,/g) || []).length === 4, 'pide permiso y no rompe la app en iPhones de antes');
  check(leer('nativa/ios/App/Compartido/Descanso.swift').includes('AlarmaDescanso.hayUna()') && leer('nativa/ios/App/Compartido/Descanso.swift').includes('AlarmaDescanso.cancelar()'), '«+30 s» y «Saltar» en la pantalla bloqueada mueven o quitan la alarma');
  const av = leer('web/src/datos/avisos-app.js');
  check(av.includes("alarmaProgramar({ fin: t + 1000") && /cancelarDescanso\(\) \{[\s\S]*alarmaCancelar/.test(av), 'la sesión la programa (un segundo después, como el aviso) y la quita');
  check(leer('web/src/ui/NotificacionesHoja.jsx').includes('id="nt-alarma"'), 'se enciende en Notificaciones, solo en este iPhone');
  // Sin permiso de alarmas, sigue el aviso
  plugins.FbeApp.alarmaProgramar = async () => ({ ok: false });
  const L = []; plugins.LocalNotifications = { schedule: async (o) => { L.push(o); }, cancel: async () => {} };
  const A = await import('../web/src/datos/avisos-app.js');
  const nat = await import('../web/src/ui/nativo.js');
  nat.ponerPermisoAvisos('granted');
  A.ponerAlarma(true);
  const api = { preferenciasNotificaciones: async () => ({ desactivados: [] }) };
  check(await A.programarDescanso(api, Date.now() + 60000, 'Sentadilla') === 'ok' && L.length === 1, 'si la alarma no se puede programar, sale el aviso de siempre');
  plugins.FbeApp.alarmaProgramar = async () => ({ ok: true });
  check(await A.programarDescanso(api, Date.now() + 60000, 'Sentadilla') === 'ok' && L.length === 1, 'con la alarma, no sale además el aviso');
  A.ponerAlarma(false);
}

console.log('\n9 · La sesión entera en la pantalla bloqueada y la isla dinámica');
{
  const vivo = [];
  plugins.FbeWidgets = {
    sesionVivo: async (e) => { vivo.push(['sesion', e]); return { ok: true }; },
    descansoEmpezar: async (e) => { vivo.push(['descanso', e]); return { ok: true }; },
    descansoTerminar: async () => { vivo.push(['fuera']); },
  };
  const EC = await import('../web/src/ui/en-curso.js');
  const WA = await import('../web/src/ui/widgets-app.js');
  const ATL = 'atl-1', desde = Date.now() - 20 * 60000;
  await WA.seguirSesion(ATL);
  check(!vivo.length, 'sin sesión a medias, nada');
  EC.guardarEnCurso(ATL, { id: 's1', nombre: 'Pierna A', ejercicio: 'Sentadilla', siguiente: 'Serie 2 de 4: 80 kg × 6', hechas: 1, total: 20, desde });
  const u = vivo.at(-1);
  check(u?.[0] === 'sesion' && u[1].sesion === 'Pierna A' && u[1].desde === desde && u[1].hechas === 1 && u[1].total === 20 && u[1].siguiente === 'Serie 2 de 4: 80 kg × 6', 'tras la primera serie: el nombre, el reloj de la sesión, lo que toca y las series');
  const n = vivo.length;
  EC.guardarEnCurso(ATL, { id: 's1', nombre: 'Pierna A', ejercicio: 'Sentadilla', siguiente: 'Serie 2 de 4: 80 kg × 6', hechas: 1, total: 20, desde, descanso: { fin: Date.now() + 90000, total: 90 } });
  WA.descansoVivo({ fin: Date.now() + 90000, serie: 'Serie 2 de 4', ejercicio: 'Sentadilla', ahora: '80 kg × 6' });
  check(vivo.length === n + 1 && vivo.at(-1)[0] === 'descanso' && vivo.at(-1)[1].sesion === 'Pierna A' && vivo.at(-1)[1].hechas === 1, 'en el descanso, la cuenta atrás de siempre (con la sesión)');
  EC.guardarEnCurso(ATL, { id: 's1', nombre: 'Pierna A', ejercicio: 'Sentadilla', siguiente: 'Serie 2 de 4: 80 kg × 6', hechas: 2, total: 20, desde, descanso: null });
  WA.descansoFuera();
  check(vivo.at(-1)[0] === 'sesion' && vivo.at(-1)[1].hechas === 2 && !vivo.some((x) => x[0] === 'fuera'), 'al acabar el descanso no se quita: vuelve la sesión');
  EC.borrarEnCurso(ATL, 's1');
  check(vivo.at(-1)[0] === 'fuera', 'al terminar la sesión, se quita');
  const sw = leer('nativa/ios/App/FBEWidgets/DescansoVivo.swift'), d = leer('nativa/ios/App/Compartido/Descanso.swift');
  check(d.includes('var modo: String? = nil') && d.includes('var enSerie: Bool { modo == "serie" }') && sw.includes('if ctx.state.enSerie { SesionBloqueada'), 'el iPhone pinta la sesión entre descansos (y el descanso como siempre)');
  check(sw.includes('Text(estado.inicio, style: .timer)') && !/peso corporal|kg de peso/i.test(sw), 'el reloj de la sesión cuenta hacia arriba; nada de salud');
  check(leer('web/src/ui/atleta/Sesion.jsx').includes('m.seguirSesion(atleta.id)') && leer('web/src/ui/atleta/Sesion.jsx').includes('desde: Number.isFinite(inicio) ? inicio : null'), 'la sesión lo enciende y guarda cuándo empezó');
}

console.log('\n10 · La comida: escáner de Apple, leer la etiqueta y con tus palabras');
{
  const { etiquetaDeTexto } = await import('../web/src/logica/etiqueta.js');
  const avena = etiquetaDeTexto(['INFORMACIÓN NUTRICIONAL', 'Por 100 g  Por ración (40 g)', 'Valor energético  1559 kJ / 372 kcal  624 kJ / 149 kcal', 'Grasas  7,0 g  2,8 g', 'de las cuales saturadas  1,2 g  0,5 g', 'Hidratos de carbono  58,7 g  23,5 g', 'de los cuales azúcares  1,0 g  0,4 g', 'Fibra alimentaria  10 g  4,0 g', 'Proteínas  13,5 g  5,4 g', 'Sal  0,01 g  0 g']);
  check(avena && avena.por100.kcal === 372 && avena.por100.proteina_g === 13.5 && avena.por100.carbos_g === 58.7 && avena.por100.grasa_g === 7 && avena.por100.fibra_g === 10 && !avena.dudoso, 'una etiqueta de la UE: la columna de 100 g (sin las «de las cuales» ni la ración)');
  const partida = etiquetaDeTexto(['Valor energético', '62 kcal', 'Grasas', '1,5 g', 'Saturadas', '1,0 g', 'Hidratos de carbono', '7,1 g', 'Azúcares', '7,1 g', 'Proteínas', '4,8 g']);
  check(partida?.por100.kcal === 62 && partida.por100.grasa_g === 1.5 && partida.por100.carbos_g === 7.1 && partida.por100.proteina_g === 4.8, 'con la tabla leída en dos columnas (cada valor en la línea de abajo)');
  check(etiquetaDeTexto(['Energy 1680kJ/400kcal', 'Fat 9.5g', 'of which saturates 2g', 'Carbohydrate 60g', 'Protein 15g'])?.por100.grasa_g === 9.5, 'en inglés');
  check(etiquetaDeTexto(['Por 100 ml', 'Valor energético 192 kJ / 46 kcal', 'Proteínas 1,0 g'])?.unidad === 'ml' && etiquetaDeTexto(['Energía 418 kJ', 'Proteínas 20 g'])?.por100.kcal === 100, 'las bebidas, por 100 ml; solo con kJ, pasa a kcal');
  check(etiquetaDeTexto(['Ingredientes: agua, sal']) === null && etiquetaDeTexto([]) === null, 'sin energía o sin proteínas, nada (se busca por nombre)');
  check(etiquetaDeTexto(['Valor energético 100 kcal', 'Proteínas 80 g', 'Grasas 50 g', 'Hidratos de carbono 20 g'])?.dudoso === true, 'si las cuentas no cuadran, avisa antes de sumar');
  const pr = leer('web/src/ui/atleta/Productos.jsx'), cm = leer('nativa/ios/App/App/Comida.swift');
  check(pr.includes('P.escanearCodigo()') && cm.includes('DataScannerViewController') && cm.includes('.ean13, .ean8, .upce'), 'en la app, el escáner de códigos de Apple (en la web, el de siempre)');
  check(pr.includes('leerEtiqueta?.()') && cm.includes('VNDocumentCameraViewController') && cm.includes('VNRecognizeTextRequest') && cm.includes('"es-ES", "en-US"'), 'la etiqueta: el escáner de documentos y el texto leído en el propio iPhone');
  check(pr.includes("nativa?.ia === 'si'") && cm.includes('LanguageModelSession') && cm.includes('func leerLineas') && cm.includes('.appleIntelligenceNotEnabled'), 'con tus palabras: el modelo de Apple Intelligence del iPhone, solo si lo hay');
  check(pr.includes('buscarBasicos(filas, a.nombre, 1)[0]') && pr.includes('macrosDeCantidad(x.p, x.gramos)'), 'lo entendido se busca en los alimentos básicos (con sus valores) y los gramos se pueden cambiar');
  check((leer('nativa/ios/App/App.xcodeproj/project.pbxproj').match(/FoundationModels/g) || []).length === 2, 'sin romper la app en iPhones de antes');
}

console.log('\n11 · El pulso de una banda de pecho en la sesión');
{
  const pu = leer('nativa/ios/App/App/Pulso.swift'), info = leer('nativa/ios/App/App/Info.plist'), ps = leer('web/src/ui/atleta/PulsoSesion.jsx');
  check(pu.includes('CBUUID(string: "180D")') && pu.includes('CBUUID(string: "2A37")') && pu.includes('(b[0] & 0x01) == 0'), 'el servicio estándar de frecuencia cardiaca (8 o 16 bits)');
  check(info.includes('NSBluetoothAlwaysUsageDescription') && leer('nativa/ios/App/App/PrivacyInfo.xcprivacy').includes('NSPrivacyAccessedAPICategoryUserDefaults'), 'pide el Bluetooth y declara lo que guarda (solo qué banda es)');
  check(ps.includes("addListener('pulso'") && ps.includes('pulsoUltima') && ps.includes('no se guarda') && leer('web/src/ui/atleta/Sesion.jsx').includes('<PulsoSesion />'), 'en la cabecera de la sesión; la de siempre se conecta sola; no se guarda');
  check(!/pulsoGuardar|guardarPulso/.test(ps), 'no se manda a ningún sitio');
}

console.log('\n12 · Los widgets al día sin abrir la app (pasada la medianoche)');
{
  const W = await import('../web/src/logica/widgets.js');
  const m = W.piezaManana({ fecha: '2026-12-12', tipo: 'entreno', nombre: 'Torso B', semanaN: 3, bloque: 'Fuerza base', semana: { diasHechos: ['2026-12-08'], diasPrevistos: ['2026-12-12'], hechas: 2, total: 4, racha: null } });
  check(m.fecha === '2026-12-12' && m.hoy.titulo === 'Torso B' && m.hoy.dia === 'sábado 12' && m.semana.dias.some((d) => d.e === 'hoy'), 'mañana: la sesión que toca y la semana con mañana como hoy');
  check(W.piezaManana({ fecha: 'x', tipo: 'entreno', nombre: 'A' }) === null && W.piezaManana({ fecha: '2026-12-12', tipo: 'sin' }) === null, 'sin fecha o sin nada que enseñar, nada');
  const s = W.piezaSuplementos([{ id: 'a', nombre: 'Creatina', tomado: true }]);
  const p = W.piezaProtocolos([{ p: { id: 'luz', titulo: 'Luz' }, st: {}, hecho: true }, { p: { id: 'sem', titulo: 'Dos veces' }, st: {}, hecho: false, listo: true }]);
  const d = W.datosWidgets({ s, p, manana: m }, { fecha: '2026-12-11' });
  check(d.manana.falta.length === 3 && !d.manana.falta[0].hecho && !d.manana.falta[1].hecho && d.manana.falta[2].hecho, 'lo de hoy, mañana sin marcar (lo ya cumplido de la semana, como está)');
  // De punta a punta: Hoy deja la sesión de hoy, la semana y lo de mañana (solo la fecha y la sesión); a los widgets llega lo
  // de mañana con la semana, su número y el bloque, sin la racha
  {
    const enviados = [];
    plugins.FbeWidgets = { guardar: async ({ json }) => { enviados.push(JSON.parse(json)); } };
    const WA = await import('../web/src/ui/widgets-app.js');
    const { fechaMadrid, sumarDias: mas } = await import('../web/src/logica/fechas.js');
    const hoyF = fechaMadrid(), mananaF = mas(hoyF, 1);
    WA.ponerPieza('hoy', { hoy: hoyF, tipo: 'entreno', nombre: 'Torso A', semanaN: 3, bloque: 'Fuerza base' });
    WA.ponerPieza('semana', { hoy: hoyF, diasHechos: [], diasPrevistos: [hoyF, mananaF], hechas: 1, total: 4, racha: 5 });
    WA.ponerPieza('manana', { fecha: mananaF, tipo: 'entreno', nombre: 'Torso B' });
    WA.widgetsDe('u-prueba');
    await new Promise((r) => setTimeout(r, 1800));
    const mm = enviados.at(-1)?.manana;
    check(mm?.fecha === mananaF && mm.hoy?.titulo === 'Torso B' && /Fuerza base/.test(JSON.stringify(mm.hoy)) && mm.semana?.dias?.some((d) => d.e === 'hoy') && !/"racha":5/.test(JSON.stringify(mm)),
      `lo de mañana llega con la semana y el bloque de las piezas de hoy, sin la racha${mm ? '' : ' (no llegó nada)'}`);
    WA.olvidarWidgets(); delete plugins.FbeWidgets;
  }
  const sw = leer('nativa/ios/App/Compartido/WidgetsDatos.swift'), pv = leer('nativa/ios/App/FBEWidgets/Proveedor.swift'), hoy = leer('web/src/ui/atleta/Hoy.jsx');
  check(sw.includes('func alDia(_ hoy: String) -> DatosWidgets') && sw.includes('.alDia(hoy)') && pv.includes('AlmacenWidgets.datos(FechaMadrid.dia(medianoche.addingTimeInterval(1)))'), 'a medianoche el widget pasa a lo de mañana (y lo marcado desde el widget, también)');
  check(sw.includes('d.menu = nil') && sw.includes('d.llegas = nil'), 'sin el menú ni «Cómo llegas» (dependen del día)');
  check(hoy.includes("usePiezaWidget('manana'") && hoy.includes('!dias &&') && leer('web/src/ui/widgets-app.js').includes('semana: P.semana?.e ? { ...P.semana.e, racha: null } : null'), 'solo si mañana sigue en esta semana del plan; con la semana de su pieza de hoy, sin la racha');
}

console.log('\n13 · Los mensajes del coach, con su foto en el aviso');
{
  const { cuerpoApns } = await import('../supabase/functions/enviar-notificaciones/apns.js');
  check(cuerpoApns({ tipo: 'respuesta', url: '#mensajes', titulo: 'Pelayo te ha escrito' }).aps['mutable-content'] === 1 && !('mutable-content' in cuerpoApns({ tipo: 'suplementos', titulo: 'x' }).aps), 'solo los mensajes pasan por la extensión (mutable-content)');
  const ns = leer('nativa/ios/App/FBEAvisos/NotificationService.swift'), info = leer('nativa/ios/App/FBEAvisos/Info.plist'), pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  check(ns.includes('UNNotificationServiceExtension') && ns.includes('serviceExtensionTimeWillExpire') && ns.includes('AlmacenWidgets.remitente()'), 'la extensión pone la foto que dejó la app (y si tarda, sale como llegó)');
  check(info.includes('com.apple.usernotifications.service') && info.includes('<key>FBEComunicacion</key>\n\t<true/>') && ns.includes('INSendMessageIntent'), 'como en las apps de mensajes («Avisos de comunicación», activado por Pelayo el 21/12/2026 para la 1.0.9): la foto redonda a la izquierda');
  check(pbx.includes('FBEAvisos.appex in Embed Foundation Extensions') && pbx.includes('PRODUCT_BUNDLE_IDENTIFIER = com.fuerzabasadaenevidencia.equipo.avisos;') && leer('.github/workflows/ios-testflight.yml').includes('com.fuerzabasadaenevidencia.equipo.avisos'), 'va dentro de la app, con su identificador y su perfil');
  check(leer('nativa/ios/App/Compartido/WidgetsDatos.swift').includes('borrar(cuentaRemitente)') && leer('web/src/ui/app-extra.js').includes(".guardarRemitente({ foto, nombre })"), 'la app la deja al abrirse y se borra al cerrar sesión');
}

console.log('\n14 · Subir con la app de fondo');
{
  const llam = [];
  plugins.FbeApp.fondoEmpezar = async () => { llam.push('empieza'); return { id: 7 }; };
  plugins.FbeApp.fondoTerminar = async ({ id }) => { llam.push(`termina ${id}`); };
  const { tareaEnFondo } = await import('../web/src/ui/fondo.js');
  const soltar = tareaEnFondo();
  soltar();
  await new Promise((r) => setTimeout(r, 10));
  check(llam.join() === 'empieza,termina 7', 'pide un rato más a iOS y lo suelta al acabar');
  const bs = leer('web/src/datos/backend-supabase.js');
  check(bs.includes("import { tareaEnFondo } from '../ui/fondo.js';") && !leer('web/src/ui/nativo.js').includes('tareaEnFondo') && bs.includes('const soltar = tareaEnFondo();') && bs.includes('finally { soltar(); }') && leer('nativa/ios/App/App/FbeAppPlugin.swift').includes('beginBackgroundTask(withName: "Subida")'), 'todas las subidas (fotos, vídeos, voz) lo piden');
}

console.log('\n15 · La política de privacidad (2026-12.54, aprobada el 11/12/2026)');
{
  const legal = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const i = legal.PRIVACIDAD.findIndex(([t]) => t === 'La app de iPhone');
  const sec = legal.PRIVACIDAD[i]?.[1] || '';
  check(legal.VERSION_LEGAL === '2026-12.88' && legal.PRIVACIDAD[i - 1]?.[0] === 'Salud del iPhone, calendario y WhatsApp'
    && sec.startsWith('En la app de iPhone, algunas cosas se hacen solo en tu móvil y no nos llegan: leer con la cámara la etiqueta de un envase o el nombre de una máquina,')
    && sec.includes('(con Apple Intelligence, en el propio iPhone)') && sec.includes('(solo se ve mientras entrenas; no nos llega)')
    && sec.includes('se apuntan en Salud como minutos de atención plena.') && sec.includes('nunca le dice nada tuyo.') && sec.includes('no sale de su móvil.') && sec.includes('Sin el iPhone cerca, el Apple Watch guarda las series que marcas y se las pasa al iPhone al volver a tenerlo cerca.') && sec.endsWith('para enseñarla en los avisos de tus mensajes. Se borra al cerrar sesión.'), '«La app de iPhone», el párrafo aprobado, detrás de «Salud del iPhone»');
  check(PN.NOVEDADES_PRIVACIDAD[34][3] === '2026-12.54' && PN.NOVEDADES_PRIVACIDAD[34][2].length <= 260 && PN.novedadesDesde('2026-12.53', '2026-12.54').length === 1,
    'su novedad en el aviso, corta (solo lo nuevo para quien vio la 2026-12.53)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
