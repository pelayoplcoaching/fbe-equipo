// La 1.0.10 (mensajes con la app oficial, lo que quedó tras la 1.0.9; decisiones de Pelayo del 21/12/2026 en el doc del
// proyecto «claude/tanda-1-0-10-estado.md»). Uso: node test/mensajes-1010.test.mjs
import { readFileSync } from 'node:fs';
import { nuevoPendiente, conPendientes, esNotaVideo, NOTA_VIDEO, NOTA_VIDEO_MAX_SEG } from '../web/src/logica/chat.js';
import { esMarcador } from '../web/src/logica/mensajes.js';
import { crearSalida } from '../web/src/datos/salida.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const wappF13 = () => leer('web/src/ui/widgets-app.js');
const chat = leer('web/src/ui/Chat.jsx');
const api = leer('web/src/datos/api.js');
const hoja = leer('web/src/ui/NotificacionesHoja.jsx');
const permisos = leer('nativa/ios/App/App/App.entitlements');
const apns = leer('supabase/functions/enviar-notificaciones/apns.js');
const m153 = leer('supabase/migraciones/153_mensajes_desde_aviso.sql');

console.log('F9, el mensaje importante (solo el coach)');
const p1 = nuevoPendiente({ perfil: 'c', atletaId: 'a', autor: 'coach', texto: 'Mañana no entrenes, que tienes fiebre', importante: true });
const p2 = nuevoPendiente({ perfil: 'a', atletaId: 'a', autor: 'atleta', texto: 'Hola', importante: true });
check(p1.importante === true && !('importante' in p2), 'en la bandeja de salida: solo el del coach se queda como importante');
const v = conPendientes([], [p1], { perfil: 'c', atletaId: 'a' });
check(v.length === 1 && v[0].importante === true && v[0].pendiente, 'mientras sale (⏱), la burbuja ya lleva su marca');
{
  const enviados = [];
  const almacen = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, x) { this.d[k] = x; }, removeItem(k) { delete this.d[k]; } };
  const s = crearSalida({ uid: () => 'c', enviarMensaje: async (atleta, x) => { enviados.push(x); return { id: 'm1' }; } }, { almacen, clave: 'prueba' });
  s.encolar({ atletaId: 'a', autor: 'coach', texto: 'Urgente', importante: true });
  s.encolar({ atletaId: 'a', autor: 'coach', texto: 'Normal' });
  await new Promise((r) => setTimeout(r, 30));
  check(enviados.length === 2 && enviados[0].importante === true && enviados[1].importante === false, 'la bandeja lo manda a la base con «importante» (y el siguiente, ya no)');
}
check(/if \(importante && autor === 'coach'\) fila\.importante = true;/.test(api), 'api.comentar: «importante» solo si escribe el coach (la base lo impone también)');
check(/if \(fila\.importante && \/importante\/\.test/.test(api), 'sin la 153 en la base, sale como un mensaje normal (no se pierde)');
check(/importante: delChat && importante/.test(api) && /importante: i === 0 && yo === 'coach' && importante/.test(chat), 'con fotos, vídeos o un PDF, lo lleva el primero (el del pie)');
check(/setImportante\(true\)/.test(chat) && /<strong>Mensaje importante<\/strong>/.test(chat) && /yo === 'coach' && !editando && <li>/.test(chat), 'el coach lo elige en «Adjuntar» → «Mensaje importante»');
check(/class="chat-importante-compositor"/.test(chat) && /aria-label="Que no sea importante"/.test(chat), 'una ficha encima de la caja lo recuerda, con la cruz para quitarlo');
check(/setImportante\(false\);/.test(chat.slice(chat.indexOf('const limpiarCompositor'), chat.indexOf('const limpiarCompositor') + 400)), 'tras enviar (o vaciar la caja), lo siguiente ya no es importante');
check(/c\.importante && !eliminado && <span class="chat-imp-burbuja">/.test(chat), 'en el chat, los dos ven «Importante» en esa burbuja');
check(/const conImportante = !coach && esApp\(\) && !esAppAndroid\(\);/.test(hoja) && /<AvisosMensajes coach=\{coach \|\| suyo\} \/>/.test(hoja), 'al atleta (en la app de iPhone; no a FBE Esencial), en Avisos → Mensajes: qué es y cómo quitarlo');
check(/usernotifications\.time-sensitive<\/key>\s*<true\/>/.test(permisos), 'la app lleva el permiso «Time Sensitive Notifications» (activado por Pelayo el 21/12/2026)');
check(/if \(n\.urgente\) aps\['interruption-level'\] = 'time-sensitive';/.test(apns) && /update public\.notificaciones n set urgente = true/.test(m153), 'el servidor ya lo manda urgente (153 y apns.js)');

console.log('F22, la nota de vídeo (Pelayo la quiere, 21/12/2026)');
const nv = readFileSync(new URL('../web/src/ui/chat/NotaVideo.jsx', import.meta.url), 'utf8');
const css = leer('web/src/mensajes-a.css');
check(NOTA_VIDEO === 'Nota de vídeo' && NOTA_VIDEO_MAX_SEG === 60, 'hasta un minuto');
check(esNotaVideo({ tipo: 'adjunto', mime: 'video/mp4', nombre: 'Nota de vídeo' }) && !esNotaVideo({ tipo: 'adjunto', mime: 'video/mp4', nombre: null }) && !esNotaVideo({ tipo: 'video_tecnica', mime: 'video/mp4', nombre: 'Nota de vídeo' }) && !esNotaVideo({ tipo: 'adjunto', mime: 'image/jpeg', nombre: 'Nota de vídeo' }) && !esNotaVideo(null),
  'es un vídeo del chat con su marca en el nombre (sin migración; en una app más antigua, un vídeo normal)');
check(esMarcador({ archivo: {}, texto: 'Nota de vídeo' }), 'su texto («Nota de vídeo») no sale como pie');
check(/\.\.\.\(notaVideo && esVideo && tipo === 'adjunto' \? \{ nombre: NOTA_VIDEO \} : \{\}\)/.test(api) && /tipo === 'adjunto' && nombre === NOTA_VIDEO && \/\^video/.test(api), 'al subirla, el archivo lleva la marca (solo un vídeo del chat)');
check(/notaVideo && tipo === 'adjunto' \? NOTA_VIDEO : 'Vídeo'/.test(api), 'y el mensaje dice «Nota de vídeo» (así sale en la lista y en las notificaciones)');
check(/importante: !!a\.importante, notaVideo: !!a\.notaVideo/.test(chat) && /notaVideo: !!x\.notaVideo/.test(chat), 'la cola de subidas lleva «importante» y «nota de vídeo» hasta el final');
check(/puedeNotaVideo\(\) && !editando && <li>/.test(chat) && /<strong>Nota de vídeo<\/strong>/.test(chat), 'se graba desde «Adjuntar» → «Nota de vídeo» (si el navegador o el iPhone pueden grabar)');
check(/facingMode: frontal \? 'user' : 'environment'/.test(nv) && /if \(s >= NOTA_VIDEO_MAX_SEG\) parar\(\);/.test(nv), 'la cámara de delante de entrada (se puede cambiar) y para sola al minuto');
check(/videoBitsPerSecond: 1200000/.test(nv), 'ligera: 1,2 Mb/s (un minuto, unos 9 MB)');
check(/soltar\(\);\n\s*setGrabado/.test(nv) && /return \(\) => \{ vivo = false; soltar\(\); \};/.test(nv), 'la cámara se suelta al parar y al cerrar');
check(/> Repetir</.test(nv) && /> Enviar</.test(nv) && /Así se verá en el chat\./.test(nv), 'al parar: cómo se verá, «Repetir» y «Enviar»');
check(/new IntersectionObserver/.test(nv) && /threshold: 0\.6/.test(nv) && /sinMovimiento\(\) \|\| ahorroDatos\(\)/.test(nv), 'en el chat se mueve sin sonido solo a la vista (nada con «reducir movimiento» o ahorro de datos)');
check(/el\.muted = false; el\.currentTime = 0;/.test(nv), 'un toque: desde el principio, con sonido');
check(/notaVideo \? <NotaVideoChat archivo=\{c\.archivo\} (?:mio=\{mio\} )?\/>/.test(chat) && /notaVideo \? 'nvc-burbuja'/.test(chat), 'en la burbuja, redonda (también mientras sube)');
check(/\.nvc-nota:not\(#m/.test(css) && /border-radius: 50%/.test(css) && /prefers-reduced-motion: reduce\) \{ \.nv-grabar/.test(css), 'sus estilos, con «reducir movimiento»');

console.log('F21, «Guardar en Archivos» desde el visor');
const plugin = leer('nativa/ios/App/App/FbeAppPlugin.swift');
const visor = leer('web/src/ui/chat/Visor.jsx');
check(/CAPPluginMethod\(name: "guardarEnArchivos"/.test(plugin) && /UIDocumentPickerViewController\(forExporting: \[archivo\], asCopy: true\)/.test(plugin), 'el iPhone saca su hoja de Archivos para elegir dónde (una copia)');
check(/url\.scheme == "https"/.test(plugin.slice(plugin.indexOf('func guardarEnArchivos'))) && /removeItem\(at: archivo\.deletingLastPathComponent\(\)\)/.test(plugin), 'solo https; la copia temporal se borra siempre');
check(/conArchivos && <button type="button" class="visor-accion" aria-label="Guardar en Archivos"/.test(visor) && /aviso\('Guardado en Archivos', 'ok'\)/.test(visor), 'en el visor, «Archivos» junto a «Guardar» (solo con la 1.0.10)');

console.log('F4, al coach, la foto del atleta en el aviso');
const widgetsDatos = leer('nativa/ios/App/Compartido/WidgetsDatos.swift');
const nse = leer('nativa/ios/App/FBEAvisos/NotificationService.swift');
const wapp = leer('web/src/ui/widgets-app.js');
const coachApp = leer('web/src/ui/coach/CoachApp.jsx');
check(/foto: AlmacenWidgets\.fotoAtleta\(atleta\)/.test(nse), 'la extensión de avisos busca la foto del atleta por su id (sin ella, sus iniciales)');
check(/static func guardarFotosAtletas/.test(widgetsDatos) && /value\.count <= 40_000/.test(widgetsDatos) && /\.prefix\(200\)/.test(widgetsDatos) && /for id in antes where !ids\.contains\(id\) \{ borrar/.test(widgetsDatos), 'en el llavero compartido, cada una de 40 KB como mucho; las de quien ya no está se borran');
check(/_ = guardarFotosAtletas\(\[:\]\)/.test(widgetsDatos.slice(widgetsDatos.indexOf('static func borrarTodo()'))), 'al cerrar sesión, fuera');
check(/20 \* 3600 \* 1000/.test(wapp) && /if \(!P\?\.guardarFotosAtletas\) return false;/.test(wapp) && /guardarFotosAtletas\(as, \{ uid: api\.uid\(\) \}\)/.test(coachApp), 'la app del coach las deja una vez al día (con la 1.0.9 o antes, nada)');

console.log('F13, «Nota de voz a mi coach» (atajo y botón de Acción)');
const atajos = leer('nativa/ios/App/App/Atajos.swift');
const fbew = leer('nativa/ios/App/FBEWidgets/FBEWidgets.swift');
check(/struct NotaVozACoach: AppIntent/.test(atajos) && /fbeequipo:\/\/ir\/grabar/.test(atajos) && /openAppWhenRun: Bool = true/.test(atajos.slice(atajos.indexOf('struct NotaVozACoach'))), 'el atajo abre la app en fbeequipo://ir/grabar');
check(!/NotaVozACoach\(\)/.test(atajos.slice(atajos.indexOf('struct AtajosFBE'))), 'no ocupa una de las 10 frases de Siri (está en Atajos, sin frase)');
check(/struct ControlNotaVoz/.test(fbew) && /"fbe\.control\.voz"/.test(fbew) && /ControlNotaVoz\(\)/.test(fbew.slice(fbew.indexOf('iOSApplicationExtension 18.0'))), 'el control (Centro de control y botón de Acción), en el bloque de iOS 18');
check(/__fbeGrabarAlAbrir = Date\.now\(\)/.test(wappF13()) && /fbe-grabar-voz/.test(wappF13()), 'el enlace lleva al chat o, si ya está abierto, le avisa');
check(/Date\.now\(\) - t < 8000/.test(chat) && /grabRef\.current\.empezar\(\{ manos: true \}\)/.test(chat) && /if \(!editandoRef\.current\)/.test(chat), 'en el chat: graba sin el dedo, solo si el aviso es de hace menos de 8 s y no estás editando un mensaje');
check(chat.indexOf('const grabRef = useRef(grab)') > chat.indexOf('const grab = useGrabadora('), 'usa la grabadora de cada momento (no la del primer pintado)');

console.log('F28, el widget «Tu coach»');
const { piezaChat, datosWidgets } = await import('../web/src/logica/widgets.js');
check(piezaChat({}) === null && piezaChat({ sinLeer: 0, ultimo: null }) === null, 'si tu coach nunca te ha escrito, nada (el widget dice que lo verás ahí)');
const pc = piezaChat({ sinLeer: 3, ultimo: '2026-12-21T10:30:00.123+00:00', nombre: '  Pelayo Fernández Cidón ' });
check(pc && pc.n === 3 && pc.u === '2026-12-21T10:30:00.123Z' && pc.c === 'Pelayo', 'sin leer, la hora en ISO y solo el nombre de pila');
check(Object.keys(pc).sort().join() === 'c,n,u', 'nunca el texto de un mensaje');
check(piezaChat({ sinLeer: 250, ultimo: 'no es fecha' }).n === 99 && !('u' in piezaChat({ sinLeer: 2, ultimo: 'x' })), 'hasta 99, y una fecha mala no va');
const dw = datosWidgets({ chat: pc }, { fecha: '2026-12-21' });
check(dw.rol === 'atleta' && dw.chat === pc, 'va en los datos de los widgets del atleta (d.chat)');
check(/chat: \(L, e\) => L\.piezaChat\(e\)/.test(wappF13()), 'widgets-app convierte la pieza «chat»');
const piezaChatUi = leer('web/src/ui/atleta/PiezaChat.jsx');
const atletaApp = leer('web/src/ui/atleta/AtletaApp.jsx');
check(/usePiezaWidget\('chat'/.test(piezaChatUi) && /sinLeer: noLeidos\.length/.test(piezaChatUi), 'la app deja cuántos tienes sin leer (lo mismo que la insignia del chat)');
check(/!propio && !esPorSuCuenta\(atleta\) && esApp\(\) && noLeidos\.datos && <PiezaChat/.test(atletaApp), 'solo con coach y en la app (ni FBE Esencial ni el modo atleta del coach)');
check(/async ultimaVezDeTuCoach\(atletaId\)/.test(api) && /cols: 'creado_en,eliminado_en'/.test(api), 'la hora del último mensaje del coach se pide sin el texto');
const equipoW = leer('nativa/ios/App/FBEWidgets/EquipoWidget.swift');
const prov = leer('nativa/ios/App/FBEWidgets/Proveedor.swift');
check(/struct CoachWidget: Widget/.test(equipoW) && /"fbe\.tucoach"/.test(equipoW) && /ProveedorFBE\(tipo: \.chat\)/.test(equipoW) && /CoachWidget\(\)/.test(fbew), 'el widget, registrado, con su proveedor');
check(/\.systemSmall, \.systemMedium, \.accessoryCircular, \.accessoryRectangular, \.accessoryInline/.test(equipoW), 'pantalla de inicio (pequeño y mediano) y pantalla bloqueada');
check(/"ir\/mensajes"/.test(equipoW) && /"ir\/grabar"/.test(equipoW), 'botones: «Escribir» y «Nota de voz»');
check(!/\.texto|\.body|mensaje\.t\b/.test(equipoW.slice(equipoW.indexOf('struct CoachVista'))), 'la vista no tiene de dónde sacar el texto de un mensaje');
check(/case \.chat:/.test(prov) && /d\.chat = \.init\(n: 2/.test(prov), 'relevancia propia (arriba si hay algo sin leer) y datos de ejemplo para la galería');
check(/var chat: Chat\? = nil/.test(widgetsDatos) && /static func sumarMensajeCoach/.test(widgetsDatos) && /d\.rol == "atleta"/.test(widgetsDatos.slice(widgetsDatos.indexOf('static func sumarMensajeCoach'))), 'en el llavero: d.chat, y sumar uno solo si eres atleta');
check(/if tipo == "respuesta", AlmacenWidgets\.sumarMensajeCoach\(\) \{ WidgetCenter\.shared\.reloadAllTimelines\(\) \}/.test(nse), 'al llegar un mensaje del coach con la app cerrada, el widget suma uno al momento');

console.log('F14, los mensajes en el buscador del iPhone (apagado de serie)');
const { itemsBuscadorMensajes } = await import('../web/src/logica/mensajes.js');
{
  const u = (n) => `00000000-0000-4000-8000-00000000000${n}`;
  const lista = [
    { id: u(1), autor: 'coach', texto: 'Mañana, pierna', creado_en: '2026-12-21T10:00:00Z' },
    { id: u(2), autor: 'atleta', texto: 'Perfecto' },
    { id: u(3), autor: 'coach', texto: 'Foto', archivo_id: 'x' },
    { id: u(4), autor: 'coach', texto: 'lo borré', eliminado_en: '2026-12-21T11:00:00Z' },
    { id: 'tmp-1', autor: 'atleta', texto: 'saliendo', pendiente: true },
    { id: u(5), autor: 'coach', texto: '   ' },
  ];
  const it = itemsBuscadorMensajes(lista, { yo: 'atleta', nombreOtro: 'Pelayo' });
  check(it.length === 2 && it[0].id === u(2) && it[1].id === u(1), 'solo mensajes con texto (ni marcas de foto, ni eliminados, ni los que aún no han salido), del más nuevo al más viejo');
  check(it[0].texto === 'Tú: Perfecto' && it[1].texto === 'Mañana, pierna' && it.every((x) => x.titulo === 'Pelayo'), 'título: con quién hablas; lo tuyo, con «Tú:»');
  check(Object.keys(it[1]).sort().join() === 'fecha,id,texto,titulo', 'nada más que eso (ni adjuntos ni reacciones)');
  const muchos = Array.from({ length: 300 }, (_, i) => ({ id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`, autor: 'coach', texto: `m${i}` }));
  check(itemsBuscadorMensajes(muchos, { yo: 'coach' }).length === 200 && itemsBuscadorMensajes(muchos, { yo: 'coach' })[0].texto === 'Tú: m299', 'como mucho los 200 últimos');
}
const plugin2 = leer('nativa/ios/App/App/FbeAppPlugin.swift');
const bm = leer('web/src/ui/buscador-mensajes.js');
check(/CAPPluginMethod\(name: "indexarMensajes"/.test(plugin2) && /CAPPluginMethod\(name: "borrarMensajes"/.test(plugin2), 'el plugin tiene indexarMensajes y borrarMensajes');
check(/dominioMensajes = "com\.fuerzabasadaenevidencia\.equipo\.mensajes"/.test(plugin2) && !/equipo\.buscador\.mensajes/.test(plugin2), 'en su propio dominio (reindexar el buscador no los toca, y al apagarlo se borran solos)');
check(/withDomainIdentifiers: \[Self\.dominio, Self\.dominioMensajes\]/.test(plugin2), 'al cerrar sesión, también se borran');
check(/ruta == "#mensajes" \|\| ruta == "#mensajes\/" \+ conv/.test(plugin2) && /\.prefix\(200\)/.test(plugin2.slice(plugin2.indexOf('func indexarMensajes'))) && /90 \* 86400/.test(plugin2), 'solo lleva a la propia conversación; 200 como mucho; caducan a los 90 días');
check(/fbeequipo:\/\/ir\/mensaje\//.test(plugin2) && /ir\\\/mensaje\\\//.test(wappF13()) && /irAlMensaje\(/.test(wappF13()), 'tocar un resultado abre la app en ese mensaje');
check(/localStorage\.getItem\(clave\(uid\)\) === '1'/.test(bm) && /`fbe-buscador-mensajes:\$\{uid\}`/.test(bm), 'apagado de serie, y por persona (quien entre después en ese iPhone no lo hereda)');
check(/if \(!si\) await Promise\.resolve\(F\(\)\?\.borrarMensajes\?\.\(\)\)/.test(bm), 'al apagarlo, se borran todos');
check(/!esAppAndroid\(\)/.test(bm) && /typeof F\(\)\?\.indexarMensajes === 'function'/.test(bm), 'solo en el iPhone con la 1.0.10');
check(/texto="Mensajes en el buscador del iPhone"/.test(hoja) && /Se guarda solo en este iPhone/.test(hoja), 'el interruptor, en Notificaciones → Mensajes');
check(/b\.indexarChat\(\{ uid: miId, atletaId, yo,/.test(chat) && /2500\)/.test(chat), 'el chat lo manda un rato después de cargar (solo si está encendido)');

console.log('F15, tu coach en la fila de arriba de «Compartir»');
{
  const ext = leer('nativa/ios/App/FBECompartir/ShareViewController.swift');
  const extPlist = leer('nativa/ios/App/FBECompartir/Info.plist');
  const cd = leer('nativa/ios/App/Compartido/CompartirDatos.swift');
  const comp = leer('nativa/ios/App/App/Compartir.swift');
  const compWeb = leer('web/src/ui/Compartido.jsx');
  const compNat = leer('web/src/ui/compartido-nativo.js');
  const sug = leer('web/src/ui/compartir-sugerencias.js');
  check(/<key>IntentsSupported<\/key>\s*<array>\s*<string>INSendMessageIntent<\/string>/.test(extPlist), 'la extensión de compartir acepta conversaciones (INSendMessageIntent)');
  check(/extensionContext\?\.intent as\? INSendMessageIntent/.test(ext) && /id == "coach" \|\|/.test(ext) && /x\.para = destino\?\.id/.test(ext), 'lee a quién se ha tocado («coach» o el id del atleta) y lo apunta en lo compartido');
  check(/var para: String\? = nil/.test(cd) && /extra\["para"\] = para/.test(comp), 'la app lo recibe con lo compartido');
  check(/out\.para = String\(a\.para\)/.test(compNat) && /paraFuera = nativos\.para \|\| null/.test(compWeb), 'la web lo lee');
  check(/const alCoach = paraFuera === 'coach'/.test(compWeb) && /!alCoach\) setArchivo\(fs\[0\]\)/.test(compWeb), 'el atleta: directo al chat (sin preguntar si es un vídeo de técnica)');
  check(/lista\.find\(\(x\) => x\.id === paraFuera\)/.test(compWeb) && compWeb.indexOf("paraFuera === 'coach' || !atletas.datos") < compWeb.indexOf('if (!archivos) return null;'), 'el coach: directo al chat de ese atleta (y el hook, antes de salir)');
  check(/CAPPluginMethod\(name: "donarConversacion"/.test(plugin2) && /interaccion\.direction = \.outgoing/.test(plugin2) && /content: nil/.test(plugin2.slice(plugin2.indexOf('func donarConversacion'))), 'al enviar, la app le cuenta al iPhone con quién habla (sin el texto)');
  check(/INInteraction\.deleteAll/.test(plugin2.slice(plugin2.indexOf('func borrarIndice'))), 'al cerrar sesión, se borra');
  const { conversacionDe } = await import('../web/src/ui/compartir-sugerencias.js');
  check(conversacionDe('atleta', 'X') === 'coach' && conversacionDe('coach', 'ABC') === 'abc', 'la conversación: «coach» para el atleta (como en los avisos) y el id del atleta para el coach');
  check(/6 \* 3600 \* 1000/.test(sug) && /!esAppAndroid\(\)/.test(sug), 'como mucho una vez cada 6 horas por conversación; solo iPhone');
  check(/s\.donarConversacion\(\{ conversacion: s\.conversacionDe\(yo, atletaId\)/.test(chat), 'el chat lo hace al enviar un mensaje');
}

console.log('F23, «Subiendo tu vídeo» en la pantalla bloqueada');
{
  const sub = leer('nativa/ios/App/App/Subidas.swift');
  const desc = leer('nativa/ios/App/Compartido/Descanso.swift');
  const vivo = leer('nativa/ios/App/FBEWidgets/DescansoVivo.swift');
  check(/struct SubidaAtributos: ActivityAttributes/.test(desc) && desc.indexOf('struct SubidaAtributos') < desc.lastIndexOf('#endif', desc.indexOf('#if canImport(AppIntents) && canImport(ActivityKit)')), 'los datos de la actividad, en lo compartido (dentro de «canImport(ActivityKit)»)');
  check(/var p: Double/.test(desc) && /var estado: String/.test(desc) && /var n: Int/.test(desc) && !/nombre|archivo|para quien/i.test(desc.slice(desc.indexOf('struct SubidaAtributos'), desc.indexOf('var titulo: String', desc.indexOf('struct SubidaAtributos')))), 'solo el progreso (ni el nombre del archivo ni para quién)');
  check(/if comprimir, #available\(iOS 16\.2, \*\)/.test(sub) && /static let minimo: Int64 = 15 \* 1024 \* 1024/.test(sub), 'solo vídeos, y de 15 MB o más');
  check(/abs\(s\.p - ultimoP\) >= 0\.04/.test(sub) && /SubidaVivo\.shared\.progreso\(/.test(sub) && /SubidaVivo\.shared\.acabar\(id: id, resultado:/.test(sub), 'se actualiza cada 4 % o 5 s y se cierra al acabar');
  check(/\.after\(Date\(\)\.addingTimeInterval\(300\)\)/.test(sub) && /\.after\(Date\(\)\.addingTimeInterval\(60\)\)/.test(sub) && /: \.immediate/.test(sub), '«Vídeo subido» un minuto; si falla, cinco; si se cancela, nada');
  check(/struct SubidaEnVivo: Widget/.test(vivo) && /SubidaEnVivo\(\)/.test(fbew) && /"Subiendo tu vídeo"/.test(vivo) && /"No se ha podido subir"/.test(vivo), 'la vista (pantalla bloqueada e isla), registrada');
}

console.log('F26, las notas de voz al oído');
{
  const voz = leer('web/src/ui/chat/NotaVoz.jsx');
  const al = plugin2.slice(plugin2.indexOf('final class AlOido'));
  check(/CAPPluginMethod\(name: "alOido"/.test(plugin2) && /isProximityMonitoringEnabled = true/.test(al) && /proximityStateDidChangeNotification/.test(al), 'el sensor de proximidad, solo mientras suena una nota');
  check(/\$0\.portType == \.builtInSpeaker/.test(al) && /guard d\.isProximityMonitoringEnabled else \{ return false \}/.test(al), 'con auriculares o Bluetooth, o sin sensor (iPad), nada');
  check(/antes = \(s\.category, s\.mode, s\.categoryOptions\)/.test(al) && /try\? s\.setCategory\(a\.0, mode: a\.1, options: a\.2\)/.test(al), 'deja la sesión de audio como estaba al apartar el iPhone');
  check(/alReproducir\?\.\(\); alOido\(true\);/.test(voz) && /alCallar\(\); alOido\(false\);/.test(voz) && /setSonando\(false\); alOido\(false\); sesionAudio\('auto'\)/.test(voz) && /sonandoAhora = null; alOido\(false\);/.test(voz), 'el reproductor lo enciende al sonar y lo apaga al parar, al acabar y al irse');
  check(/typeof F\?\.alOido === 'function'/.test(voz), 'con la 1.0.9 o antes, nada');
}

console.log('Belleza G 83, «A quién escribir» con la foto de cada atleta');
{
  const cw = leer('nativa/ios/App/FBEWidgets/CoachWidgets.swift');
  check(/if pleno, let datos = AlmacenWidgets\.fotoAtleta\(p\.id\), let foto = UIImage\(data: datos\)/.test(cw) && /\} else if pleno \{/.test(cw), 'con su foto (la de los avisos); sin ella o en modo tintado, sus iniciales');
}

console.log('La política (2026-12.80, aprobada por Pelayo el 21/12 a las 14:54)');
{
  const LV = await import('../web/src/legal-version.js');
  const LG = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const sec = (t) => (LG.PRIVACIDAD.find((x) => x[0] === t) || [])[1] || '';
  check(LV.VERSION_LEGAL === '2026-12.91' && LV.VERSION_LEGAL_SIN_153 === '2026-12.78', 'la vigente (2026-12.80 sin migración, después la 2026-12.83); sin la 153, la de siempre');
  check(PN.NOVEDADES_PRIVACIDAD[11][3] === '2026-12.80' && PN.NOVEDADES_PRIVACIDAD[11][2].length <= 260 && PN.novedadesDesde('2026-12.79', '2026-12.80').length === 1, 'y su aviso corto');
  const m = sec('Los mensajes desde el aviso'), a = sec('La app de iPhone');
  check(m.includes('Tu coach puede marcar un mensaje como importante: en el iPhone, su aviso te llega aunque tengas puesto un modo Concentración. Si no lo quieres, lo quitas en Ajustes del iPhone → Notificaciones → FBE Equipo.'), 'F9, tal cual');
  check(m.includes('Si enciendes «Mensajes en el buscador del iPhone» (en Avisos, apartado Mensajes), los últimos mensajes con texto de los chats que abres se guardan en el buscador de ese iPhone, no en nuestro servidor. Al apagarlo o al cerrar sesión, se borran.'), 'F14, tal cual');
  check(m.includes('Cuando envías un mensaje, la app le dice a tu iPhone con quién hablas (el nombre, nunca el texto) para que te sugiera esa conversación al compartir algo desde otra app. Se borra al cerrar sesión.'), 'F15, tal cual');
  check(a.includes('El widget «Tu coach» enseña cuántos mensajes suyos tienes sin leer y cuándo te escribió, nunca lo que dice.'), 'F28, tal cual');
  check(a.includes('En el iPhone de tu coach, tu foto de perfil se guarda en el propio móvil para enseñarla en los avisos de tus mensajes. Se borra al cerrar sesión.'), 'F4, tal cual');
}

console.log('F16, un texto o un enlace, directo a tu coach desde «Compartir»');
{
  const ext = leer('nativa/ios/App/FBECompartir/ShareViewController.swift');
  const ent = leer('nativa/ios/App/FBECompartir/FBECompartir.entitlements');
  const pl = leer('nativa/ios/App/FBECompartir/Info.plist');
  const pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  check(/r\.nuevos\.allSatisfy\(\{ \$0\.archivo\.isEmpty \}\), destino == nil \|\| destino\?\.id == "coach",\s*AjustesChat\.actual\(\)\.llaveViva != nil/.test(ext), 'solo textos o enlaces, en el iPhone de un atleta (con la llave del móvil)');
  check(/ChatAviso\.pedir\(llave, \["accion": "responder", "texto": String\(t\.prefix\(4000\)\), "cliente": UUID\(\)\.uuidString\.lowercased\(\)\]\)/.test(ext), 'se manda como «Escribir a mi coach» de Siri');
  check(/"Enviar a tu coach"/.test(ext) && /"Dejarlo para la app"/.test(ext) && /CompartirDatos\.sumar\(\[p\]\)/.test(ext), 'se puede cambiar antes; si no sale, se queda en la app con lo escrito');
  check(/keychain-access-groups/.test(ent) && /FBEGrupoLlavero/.test(pl) && /FBE5A1D10000000000000F16 \/\* WidgetsDatos\.swift in Sources \*\/,/.test(pbx), 'la extensión lee la llave del llavero compartido (permiso y WidgetsDatos.swift)');
}

console.log('F27, los mensajes en el Apple Watch (apagado de serie; Pelayo, 21/12 a las 15:19)');
{
  const { mensajesReloj } = await import('../web/src/logica/mensajes.js');
  const u = (n) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
  const lista = [
    { id: u(1), autor: 'coach', texto: 'Hola', creado_en: '2026-12-21T09:00:00Z' },
    { id: u(2), autor: 'atleta', texto: 'Buenas', creado_en: '2026-12-21T09:05:00Z' },
    { id: u(3), autor: 'coach', texto: 'Buen press', creado_en: '2026-12-21T09:10:00Z', sesion_id: 'x' },
    { id: u(4), autor: 'coach', texto: 'Foto', archivo_id: 'y', adjunto: true, creado_en: '2026-12-21T09:11:00Z' },
    { id: u(5), autor: 'coach', texto: 'borrado', eliminado_en: 'z', creado_en: '2026-12-21T09:12:00Z' },
    { id: u(6), autor: 'coach', texto: 'mañana', enviar_en: '2999-01-01T00:00:00Z', creado_en: '2026-12-21T09:13:00Z' },
  ];
  const r = mensajesReloj(lista, { ahora: Date.parse('2026-12-21T10:00:00Z') });
  check(r.length === 2 && r[0].id === u(1) && r[1].id === u(2) && r[0].de === 'c' && r[1].de === 'a' && r[0].f === Date.parse('2026-12-21T09:00:00Z') / 1000, 'solo los del chat con texto (ni respuestas a una sesión, ni marcas de foto, ni lo borrado o programado), del más viejo al nuevo');
  const muchos = Array.from({ length: 25 }, (_, i) => ({ id: u(i + 10), autor: 'coach', texto: `m${i}`, creado_en: new Date(Date.UTC(2026, 11, 21, 8, i)).toISOString() }));
  check(mensajesReloj(muchos).length === 10 && mensajesReloj(muchos)[9].t === 'm24', 'como mucho los 10 últimos');
  check(Object.keys(r[0]).sort().join() === 'de,f,id,t', 'solo quién, el texto y cuándo');
  const rm = leer('web/src/ui/reloj-mensajes.js');
  const wp = leer('nativa/ios/App/App/FbeWidgetsPlugin.swift');
  const rp = leer('nativa/ios/App/App/RelojPuente.swift');
  const rc = leer('nativa/ios/App/FBEReloj/RelojConexion.swift');
  const rv = leer('nativa/ios/App/FBEReloj/RelojVistas.swift');
  check(/`fbe-reloj-mensajes:\$\{uid\}`/.test(rm) && /localStorage\.getItem\(clave\(uid\)\) === '1'/.test(rm) && /relojMensajes\?\.\(\{ mensajes: \[\] \}\)/.test(rm), 'apagado de serie, por persona; al apagarlo, se borran del reloj');
  check(/texto="Mensajes en el Apple Watch"/.test(hoja) && /const conReloj = !coach &&/.test(hoja), 'el interruptor, en Notificaciones → Mensajes (el atleta)');
  check(/CAPPluginMethod\(name: "relojMensajes"/.test(wp) && /\.suffix\(10\)/.test(wp.slice(wp.indexOf('func relojMensajes'))) && /RelojPuente\.shared\.mandarMensajes\(\[\], coach: nil\)/.test(wp.slice(wp.indexOf('func borrar('))), 'el iPhone los pasa al reloj (10 como mucho) y los borra al cerrar sesión');
  check(/if let m = mensajes \{ c\["mensajes"\] = m \}/.test(rp) && /if let t = message\["responder"\] as\? String/.test(rp) && /ChatAviso\.pedir\(llave, \["accion": "responder"/.test(rp), 'van en el contexto del reloj; lo que se contesta lo manda el iPhone con la llave del móvil');
  check(/UserDefaults\.standard\.removeObject\(forKey: Self\.claveMensajes\)/.test(rc) && /func responder\(_ texto: String\) async -> Bool/.test(rc), 'el reloj los guarda (y los borra con la lista vacía) y contesta por el iPhone');
  check(/struct MensajesReloj: View/.test(rv) && /TextFieldLink/.test(rv) && /static let rapidas = \["👍", "💪", "¡Gracias!", "Hecho ✅", "Ahora te escribo"\]/.test(rv) && /if !conexion\.mensajes\.isEmpty \{ EntradaMensajes\(\) \}/.test(rv), 'en el reloj: en Hoy, la entrada; dentro, las burbujas y contestar dictando o con una respuesta rápida');
  const LG = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const m = (LG.PRIVACIDAD.find((x) => x[0] === 'Los mensajes desde el aviso') || [])[1] || '';
  check(m.includes('Si enciendes «Mensajes en el Apple Watch», la app le pasa a tu reloj los últimos mensajes de tu chat (como mucho 10, solo el texto) para que los leas y contestes desde él. Se quedan en el reloj y se borran al apagarlo o al cerrar sesión.'), 'la frase aprobada, tal cual');
  check(PN.NOVEDADES_PRIVACIDAD[10][3] === '2026-12.81' && PN.NOVEDADES_PRIVACIDAD[10][2].length <= 260, 'su aviso corto (2026-12.81)');
}

console.log('F18, el coach: lo compartido, también a una lista de difusión');
{
  const comp = leer('web/src/ui/Compartido.jsx');
  const coachApp = leer('web/src/ui/coach/CoachApp.jsx');
  const dif = leer('web/src/ui/coach/Difusion.jsx');
  check(/export function HojaEscribirDifusion\(\{ lista, atletas, alCerrar, alEnviado, inicial = null \}\)/.test(dif) && /useState\(inicial\?\.texto \|\| ''\)/.test(dif), 'la hoja de difusión acepta lo compartido (un archivo y el texto)');
  check(/const aLista = !!HojaLista && archivos\.length <= 1 && \(listas\.datos \|\| \[\]\)\.length > 0;/.test(comp) && /A una lista de difusión/.test(comp), 'con un solo archivo (o solo un texto), en «Enviar a…» salen sus listas');
  check(!/listasDifusion|coach\/Difusion/.test(comp) && /cargarListas=\{\(\) => api\.listasDifusion\(\)\} HojaLista=\{HojaEscribirDifusion\}/.test(coachApp), 'lo del coach lo pone CoachApp (el atleta no lo descarga)');
}

console.log('F24 (en pruebas), seguir grabando la nota de voz con el móvil bloqueado');
{
  const voz = leer('web/src/ui/chat/NotaVoz.jsx');
  const vn = leer('web/src/ui/chat/voz-nativa.js');
  const aj = leer('web/src/ui/Ajustes.jsx');
  const ajs = leer('web/src/ui/ajustes.js');
  const pl = leer('nativa/ios/App/App/FbeAppPlugin.swift');
  const vz = pl.slice(pl.indexOf('final class VozNativa'));
  check((pl.match(/CAPPluginMethod\(name: "vozParar"/g) || []).length === 1 && (pl.match(/func vozParar\(/g) || []).length === 1, 'sin chocar con el dictado (VozFBE usa los voz*)');
  check(/vozFondo: false/.test(ajs) && /leerAjustes\(\)\.vozFondo === true/.test(vn), 'apagado de serie (Ajustes)');
  check(/\{puedeVozNativa\(\) && \(/.test(aj) && /texto="Seguir grabando con el móvil bloqueado \(en pruebas\)"/.test(aj), 'el interruptor sale solo en el iPhone con la 1.0.10');
  check(/if \(usarVozNativa\(\)\) \{/.test(voz) && /x\.nativa = n\.rec; stream = n\.stream;/.test(voz) && /if \(x\.nativa\) \{ rec = x\.nativa; f = \{ tipo: 'audio\/mp4', ext: 'm4a' \}; x\.conNivel = true; \}/.test(voz), 'con él, la grabadora del iPhone hace de grabadora de la web (lo demás, igual)');
  check(/!x\.nativa && document\.visibilityState === 'hidden'/.test(voz), 'al bloquear el móvil o cambiar de app, no se para');
  check(/x\.niveles\.push\(x\.nativa \? x\.nativa\.nivel \|\| 0 : 0\)/.test(voz) && /P\.notaNivel\(\)/.test(vn), 'la onda, con el nivel del micro del iPhone');
  check(/if \(x\.rec\.cancelar\) x\.rec\.cancelar\(\); else x\.rec\.stop\(\);/.test(voz) && /P\.notaCancelar\(\)/.test(vn), 'al cancelar, el iPhone borra el archivo');
  check(/new Blob\(\[b\], \{ type: 'audio\/mp4' \}\)/.test(vn) && /'notaCortada'/.test(vn), 'al parar, el archivo del iPhone (m4a); una llamada lo corta y lo grabado se queda');
  check(/CAPPluginMethod\(name: "notaEmpezar"/.test(pl) && /g\.record\(forDuration: max\)/.test(vz) && /AVEncoderBitRateKey: 32_000/.test(vz) && /antes = \(s\.category, s\.mode, s\.categoryOptions\)/.test(vz), 'en el iPhone: AAC a 32 kb/s, con el límite de la nota, y la sesión de audio como estaba al acabar');
  check(/case \.undetermined:/.test(vz) && /"motivo": "pedido"/.test(vz) && /"motivo": "denegado"/.test(vz), 'el permiso del micro: la primera vez se pide y se graba al volver a tocar');
}

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
