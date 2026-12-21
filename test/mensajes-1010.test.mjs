// La 1.0.10 (mensajes con la app oficial, lo que quedó tras la 1.0.9; decisiones de Pelayo del 21/12/2026 en el doc del
// proyecto «claude/tanda-1-0-10-estado.md»). Uso: node test/mensajes-1010.test.mjs
import { readFileSync } from 'node:fs';
import { nuevoPendiente, conPendientes, esNotaVideo, NOTA_VIDEO, NOTA_VIDEO_MAX_SEG } from '../web/src/logica/chat.js';
import { esMarcador } from '../web/src/logica/mensajes.js';
import { crearSalida } from '../web/src/datos/salida.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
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
check(/c\.importante && !eliminado && <span class="burbuja-importante">/.test(chat), 'en el chat, los dos ven «Importante» en esa burbuja');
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
check(/notaVideo \? <NotaVideoChat archivo=\{c\.archivo\} \/>/.test(chat) && /notaVideo \? 'con-nota-video'/.test(chat), 'en la burbuja, redonda (también mientras sube)');
check(/\.nota-video:not\(#m/.test(css) && /border-radius: 50%/.test(css) && /prefers-reduced-motion: reduce\) \{ \.nv-grabar/.test(css), 'sus estilos, con «reducir movimiento»');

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

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
