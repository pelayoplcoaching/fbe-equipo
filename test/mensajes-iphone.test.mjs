// Mensajes con la app oficial, tercera parte (la app de iPhone, 1.0.9): el chat desde el aviso sin abrir la app, ver el mensaje
// en el aviso, quitar los avisos al leer en otro dispositivo y la llave del móvil. Aquí no se compila Swift: se comprueba lo
// escrito (como las demás pruebas nativas) y que encaja con lo que manda el servidor (apns.js) y con la web.
// Uso: node test/mensajes-iphone.test.mjs
import { readFileSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

const widgets = leer('nativa/ios/App/Compartido/WidgetsDatos.swift');
const nse = leer('nativa/ios/App/FBEAvisos/NotificationService.swift');
const router = leer('nativa/ios/App/App/AvisosRouter.swift');
const delegado = leer('nativa/ios/App/App/AppDelegate.swift');
const info = leer('nativa/ios/App/App/Info.plist');
const plugin = leer('nativa/ios/App/App/FbeAppPlugin.swift');
const apns = leer('supabase/functions/enviar-notificaciones/apns.js');
const avisosApp = leer('web/src/datos/avisos-app.js');
const appExtra = leer('web/src/ui/app-extra.js');
const nativo = leer('web/src/ui/nativo.js');
const hoja = leer('web/src/ui/NotificacionesHoja.jsx');
const dentro = leer('web/src/ui/AvisoDentro.jsx');

console.log('Avisos de comunicación (1.0.9, activados por Pelayo en developer.apple.com el 21/12/2026)');
const permisos = leer('nativa/ios/App/App/App.entitlements');
const infoAvisos = leer('nativa/ios/App/FBEAvisos/Info.plist');
check(/<key>com\.apple\.developer\.usernotifications\.communication<\/key>\s*<true\/>/.test(permisos), 'la app lleva el permiso «Communication Notifications» (App.entitlements)');
check(/<key>NSUserActivityTypes<\/key>\s*<array>\s*<string>INSendMessageIntent<\/string>/.test(info), 'la app declara INSendMessageIntent (NSUserActivityTypes), como pide Apple para los avisos de comunicación');
check(/<key>FBEComunicacion<\/key>\s*<true\/>/.test(infoAvisos) && /updating\(from: intento\)/.test(nse), 'la extensión de los avisos los pinta como mensaje (FBEComunicacion encendido)');
check(/<key>com\.apple\.developer\.usernotifications\.time-sensitive<\/key>\s*<true\/>/.test(permisos), '(1.0.10, F9) «Time Sensitive Notifications» (activado por Pelayo el 21/12/2026 a las 11:43): el aviso de un mensaje importante pasa el modo Concentración');
check(/^1\.0\.(9|[1-9][0-9])$/.test(JSON.parse(leer('nativa/package.json')).version), 'la versión nativa es la 1.0.9 o una posterior');

console.log('Lo compartido (WidgetsDatos.swift, en la app y en la extensión de los avisos)');
check(/struct AjustesChat: Codable/.test(widgets) && /static let cuenta = "chat"/.test(widgets) && /var contenido: Bool\?/.test(widgets), 'los ajustes del chat, en el llavero compartido (todo opcional: un JSON viejo no rompe nada)');
check(/borrar\(AjustesChat\.cuenta\)/.test(widgets.slice(widgets.indexOf('static func borrarTodo()'), widgets.indexOf('static func borrarTodo()') + 400)), 'al cerrar sesión (borrarTodo) se borran también «Ver el mensaje en el aviso» y la llave');
check(/host\.hasSuffix\("\.supabase\.co"\)/.test(widgets) && /url\.path == "\/functions\/v1\/animar-aviso"/.test(widgets) && /url\.scheme == "https"/.test(widgets), 'los vales solo se mandan a la función «animar-aviso» de Supabase (https)');
check(/v\.hasPrefix\("m\."\)/.test(widgets) && /l\.hasPrefix\("m\."\)/.test(widgets), 'solo vales del chat («m.…»), los del aviso y la llave');
check(/\(hasta \?\? 0\) > Date\(\)\.timeIntervalSince1970/.test(widgets), 'una llave caducada no se usa');
check(/datos\["vale_m"\] = v\.vale/.test(widgets) && /j\["resultado"\]/.test(widgets), 'manda { vale_m, accion, … } y lee el «resultado», como espera animar.js');

console.log('\nLa extensión de los avisos (FBEAvisos)');
check(/let vale = ChatAviso\.vale\(c\.userInfo\)/.test(nse) && /c\.categoryIdentifier = tipo == "mensaje" \? "fbe-mensaje-coach" : "fbe-mensaje-atleta"/.test(nse), 'con el vale, los botones nuevos (al coach y al atleta, los suyos)');
check(/if let v = vale, AjustesChat\.actual\(\)\.verContenido \{/.test(nse) && /\["accion": "contenido"\]/.test(nse), 'lo que dice el mensaje solo se descarga si la persona lo ha encendido');
const tipos = (nse.match(/let tipos = \[([^\]]+)\]/) || [])[1] || '';
check(/"image\/jpeg": "jpg"/.test(tipos) && /"audio\/mp4": "m4a"/.test(tipos) && !/webm|ogg/.test(tipos), 'adjuntos solo en formatos que el iPhone enseña en un aviso (las notas de voz del navegador, webm u ogg, se quedan sin él)');
check(/5_000_000/.test(nse) && /10_000_000/.test(nse), 'con los tamaños máximos de Apple (5 MB de audio, 10 MB de imagen)');
check(/private let cerrojo = NSLock\(\)/.test(nse) && /listo = nil/.test(nse) && /override func serviceExtensionTimeWillExpire\(\) \{\s*if let c = contenido \{ entregar\(c\) \}/.test(nse), 'el aviso se entrega una sola vez (la descarga o el sistema, lo que llegue antes)');
check(/c\.body = "📷 Foto"/.test(nse) && /c\.body = "🎤 Nota de voz"/.test(nse) && /c\.body = String\(t\.prefix\(600\)\)/.test(nse), 'el texto del mensaje (o «📷 Foto», «🎤 Nota de voz»)');

console.log('\nLos botones (AvisosRouter.swift)');
const cat = (id) => (router.match(new RegExp(`identifier: "${id}", actions: \\[([^\\]]*)\\]`)) || [])[1] || '';
check(cat('fbe-mensaje-atleta') === 'responderFondo, corazon, fuerza, leido', 'al atleta: Responder, ❤️, 💪 y Marcar como leído');
check(cat('fbe-mensaje-coach') === 'responderFondo, pulgar, leido, recordar', 'al coach: Responder, 👍, Marcar como leído y Recuérdamelo en 1 hora');
check(cat('fbe-mensaje') === 'responder', 'sin vale (servidor sin la 153 o una app anterior), el «Responder» de siempre, que abre la app');
check([cat('fbe-mensaje-atleta'), cat('fbe-mensaje-coach')].every((x) => x.split(',').length <= 4), 'como mucho cuatro botones por aviso');
check(/UNTextInputNotificationAction\(identifier: Self\.responderFondo, title: "Responder", options: \[\]/.test(router), '«Responder» sin abrir la app (sin .foreground)');
check(/case AvisosRouter\.corazon: cuerpo = \["accion": "reaccion", "emoji": "❤️"\]/.test(router) && /case AvisosRouter\.fuerza: cuerpo = \["accion": "reaccion", "emoji": "💪"\]/.test(router) && /case AvisosRouter\.pulgar: cuerpo = \["accion": "reaccion", "emoji": "👍"\]/.test(router), 'las reacciones, las del chat');
check(/"cliente": UUID\(\)\.uuidString\.lowercased\(\)/.test(router), 'la respuesta lleva su identificador (si se repite, no sale dos veces)');
check(/beginBackgroundTask\(withName: "fbe-chat-aviso"\)/.test(router), 'con el tiempo de fondo que da el sistema');
check(/info\["borrador"\] = String\(texto\.prefix\(4000\)\)/.test(router) && /No se ha podido enviar desde aquí\. Tócalo y se envía desde la app\./.test(router), 'si no sale, un aviso que lo manda desde la app (lo escrito no se pierde)');
check(/quitarDelChat\(url\)/.test(router) && /removeDeliveredNotifications\(withIdentifiers: ids\)/.test(router), 'al responder o marcar como leído, fuera los demás avisos de esa conversación');
check(/UNTimeIntervalNotificationTrigger\(timeInterval: 3600, repeats: false\)/.test(router) && /"recordar": true/.test(router), '«Recuérdamelo en 1 hora»: un aviso del propio móvil que lleva a la conversación');
check(/tipo == "respuesta" \|\| tipo == "mensaje"\), notification\.request\.trigger is UNPushNotificationTrigger/.test(router) && /completionHandler\(\[\.list\]\)/.test(router), 'con la app abierta, el aviso de un mensaje no sale arriba (lo enseña la app; a la web le llega igual)');

console.log('\nLeer en otro dispositivo quita el aviso');
check(/didReceiveRemoteNotification userInfo/.test(delegado) && /userInfo\["quitar"\] as\? String/.test(delegado) && /ChatDesdeAviso\.quitarDelChat\(url\)/.test(delegado), 'el aviso silencioso «quitar» quita los de esa conversación');
check(/<string>remote-notification<\/string>/.test(info), 'la app puede recibir avisos silenciosos (UIBackgroundModes)');
check(/quitar: url/.test(apns) && /'apns-push-type': 'background'/.test(apns), 'y el servidor los manda así (apns.js, quitarApns)');

console.log('\nLo que pide la web (FbeAppPlugin.swift)');
for (const m of ['avisoContenido', 'ponerAvisoContenido', 'avisoPropio', 'ponerLlave', 'quitarLlave']) {
  check(plugin.includes(`CAPPluginMethod(name: "${m}"`) && plugin.includes(`@objc func ${m}(_ call: CAPPluginCall)`), `FbeApp.${m}`);
}
check(/min\(max\(call\.getInt\("dias"\) \?\? 30, 1\), 30\)/.test(plugin) && /llave\.hasPrefix\("m\."\)/.test(plugin), 'la llave: solo del chat y como mucho 30 días');
check(/F\?\.avisoContenido/.test(hoja) && /F\.ponerAvisoContenido/.test(hoja), 'el interruptor «Ver el mensaje en el aviso» usa esos métodos (solo sale con esta app)');
check(/pluginNativo\('FbeApp'\)\?\.avisoPropio/.test(dentro), 'el aviso dentro de la app sale en el iPhone desde esta versión');
check(/F\.ponerLlave\(/.test(appExtra) && /quitarLlave/.test(nativo), 'la web pide la llave con su sesión y la quita al salir');

console.log('\nSiri, Atajos y el Centro de control');
const atajos = leer('nativa/ios/App/App/Atajos.swift');
const fbeW = leer('nativa/ios/App/FBEWidgets/FBEWidgets.swift');
check(/struct EscribirACoach: AppIntent/.test(atajos) && /AjustesChat\.actual\(\)\.llaveViva/.test(atajos) && /requestConfirmation\(/.test(atajos) && /confirmationActionName: \.send/.test(atajos), '«Escribir a mi coach»: con la llave del móvil y pidiendo confirmación antes de enviar');
check((atajos.match(/AppShortcut\(intent:/g) || []).length <= 10 && /AppShortcut\(intent: EscribirACoach\(\)/.test(atajos) && /"Escribe a mi coach en /.test(atajos), '«Oye Siri, escribe a mi coach» (sin pasar de las diez frases de Apple)');
check(/ControlEscribirCoach\(\)/.test(fbeW) && /OpenURLIntent\(Enlace\.url\("ir\/mensajes"\)\)/.test(fbeW), 'el control del Centro de control abre el chat');
check(/mensajes: '#mensajes'|RUTA_SEGURA/.test(leer('web/src/ui/widgets-app.js')), 'y la web sabe abrir fbeequipo://ir/mensajes');

console.log('\nFotos limpias y «Guardar» en Fotos');
const fotosJs = leer('web/src/ui/fotos.js'), visor = leer('web/src/ui/chat/Visor.jsx');
check(/@objc func fotoLimpia/.test(plugin) && /jpegData\(compressionQuality: calidad\)/.test(plugin) && /F\.fotoLimpia\(\{ datos: btoa\(bin\), lado, calidad \}\)/.test(fotosJs), 'la foto que el navegador no sabe limpiar (una HEIC) la vuelve a guardar el iPhone en JPEG, sin sus datos');
check(fotosJs.indexOf('limpiarEnIphone(archivo, hd)') > fotosJs.indexOf('quitarMetadatosJpeg(new Uint8Array'), 'solo cuando el navegador no ha podido (lo de siempre va primero)');
check(/@objc func guardarEnFotos/.test(plugin) && /requestAuthorization\(for: \.addOnly\)/.test(plugin) && /F\.guardarEnFotos\(/.test(visor), '«Guardar» en el visor: a Fotos, pidiendo solo permiso para añadir');
check(/<key>NSPhotoLibraryAddUsageDescription<\/key>\s*<string>[^<]*te mandan en el chat/.test(info), 'con su explicación en el permiso');

console.log('\nCompartir desde otras apps: PDF, enlaces y textos');
const share = leer('nativa/ios/App/FBECompartir/ShareViewController.swift'), shareInfo = leer('nativa/ios/App/FBECompartir/Info.plist');
const compDatos = leer('nativa/ios/App/Compartido/CompartirDatos.swift'), compSwift = leer('nativa/ios/App/App/Compartir.swift');
const compJsx = leer('web/src/ui/Compartido.jsx'), compNat = leer('web/src/ui/compartido-nativo.js'), chatJsx = leer('web/src/ui/Chat.jsx');
check(/UTType\.pdf\.identifier/.test(share) && /maxPdfBytes: Int64 = 20 \* 1024 \* 1024/.test(compDatos) && /"application\/pdf"/.test(share), 'un PDF, tal cual (hasta 20 MB, como en el chat)');
check(/UTType\.url\.identifier/.test(share) && /esquema == "https" \|\| esquema == "http"/.test(share) && /UTType\.plainText\.identifier/.test(share), 'un enlace (solo web) o un texto');
check(/NSExtensionActivationSupportsWebURLWithMaxCount/.test(shareInfo) && /NSExtensionActivationSupportsText/.test(shareInfo) && /NSExtensionActivationSupportsFileWithMaxCount/.test(shareInfo), 'FBE Equipo sale en la hoja de compartir con ellos');
check(/var texto: String\? = nil/.test(compDatos) && /if p\.archivo\.isEmpty \{/.test(compSwift) && /"texto": String\(t\.prefix\(CompartirDatos\.maxTexto\)\)/.test(compSwift), 'el texto viaja sin archivo (lo de antes sigue leyéndose)');
check(/out\.textos\.push/.test(compNat) && /textoFuera = nativos\.textos\.join/.test(compJsx) && /x\?\.texto\) setTexto/.test(chatJsx), 'y la app lo deja escrito en el chat, sin enviarlo');

console.log('\nEscanear un documento');
check(/final class EscanerDocumento: NSObject, VNDocumentCameraViewControllerDelegate/.test(plugin) && /UIGraphicsPDFRenderer\(bounds: a4\)/.test(plugin) && /min\(scan\.pageCount, 30\)/.test(plugin), 'la cámara de documentos del iPhone, en un PDF A4 (hasta 30 páginas)');
check(/F\?|pluginNativo\('FbeApp'\)\?\.escanearDocumento/.test(chatJsx) && /type: 'application\/pdf'/.test(chatJsx) && /PDF_MAX_MB \* 1024 \* 1024\) \{ aviso\(`El documento pasa de/.test(chatJsx), 'en «Adjuntar», solo con esta app; se añade como cualquier PDF (sin enviarlo)');

console.log('\nEncaja con el servidor (apns.js) y la web');
check(/mensaje: \{ u: mensaje\.u, v: mensaje\.v \}/.test(apns) && /m: mensaje\.m/.test(apns) && /aps\['mutable-content'\] = 1/.test(apns), 'el aviso del chat trae «mensaje» { u, v } y «m», y pasa por la extensión (mutable-content)');
check(/x\.borrador && \/\^#mensajes/.test(avisosApp) && /m\.ponerRespuesta\(String\(x\.borrador\), String\(x\.url\)\)/.test(avisosApp), 'al tocar el aviso de «no se ha podido», el chat lo manda al abrirse');

console.log('\nEl teclado del sistema (fluidez, 20/12/2026)');
{
  const pkgN = JSON.parse(leer('nativa/package.json')), cfgN = JSON.parse(leer('nativa/capacitor.config.json')), spmN = leer('nativa/ios/App/CapApp-SPM/Package.swift');
  const lockN = JSON.parse(leer('nativa/package-lock.json'));
  check(pkgN.dependencies['@capacitor/keyboard'] === '8.0.6' && lockN.packages['node_modules/@capacitor/keyboard']?.version === '8.0.6', 'el plugin Keyboard oficial (8.0.6), en package.json y en el package-lock');
  check(/\.package\(name: "CapacitorKeyboard", path: "\.\.\/\.\.\/\.\.\/node_modules\/@capacitor\/keyboard"\)/.test(spmN) && /\.product\(name: "CapacitorKeyboard", package: "CapacitorKeyboard"\)/.test(spmN), 'y en el Package.swift (como lo deja cap sync)');
  check(cfgN.plugins?.Keyboard?.resize === 'none', 'la vista no se encoge hasta que lo pide la web (teclado-nativo.js): una web anterior dentro de esta app sigue como estaba');
  check(!cfgN.android.includePlugins.includes('@capacitor/keyboard'), 'Android, sin el plugin (sigue en espera)');
}

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
