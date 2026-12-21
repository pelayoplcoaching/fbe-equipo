// La tanda de diciembre (14/12/2026), antes de la nueva revisión de Apple: marcar la serie desde la pantalla bloqueada,
// apuntar desde el Apple Watch, los accesos rápidos del icono, escuchar guías y apuntes, los vídeos de técnica en segundo
// plano, la medicación de Salud y «Tu año» renovado.
//   node test/tanda-dic.test.mjs
import { readFileSync } from 'node:fs';
import { accesosDe, ponerAccesos } from '../web/src/ui/app-extra.js';
import { preguntaDeEnlace } from '../web/src/ui/buscar-pedido.js';
import { pantallaDeEnlace, tomarHechas } from '../web/src/ui/widgets-app.js';
import { resumenAnio } from '../web/src/logica/anio.js';
import { frenteAnio, tipoDeAtleta } from '../web/src/logica/anio-mas.js';
import { cartaAnio, CARTAS } from '../web/src/logica/historia-cartas.js';
import { textoLimpio, textoDeBloques, partesDeGuia, partesDeProtocolo, partesDeApunte } from '../web/src/logica/escuchar.js';
import { subirEnFondo } from '../web/src/datos/subir-fondo.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('3 · Los accesos rápidos del icono');
const atl = accesosDe('atleta', { pestanas: ['hoy', 'semana', 'checkin', 'progreso'], conPeso: true });
check(igual(atl.map((a) => a.id), ['sesion', 'checkin', 'peso', 'buscar']), 'atleta: Empezar la sesión, Check-in, Apuntar mi peso y Buscar en la app (cuatro, lo que deja el iPhone)');
check(igual(accesosDe('atleta', { pestanas: ['hoy', 'semana'], conPeso: false }).map((a) => a.id), ['sesion', 'buscar']), 'sin pestaña de check-in ni peso en la app (sin consentimiento de salud o con el peso oculto), no salen');
check(igual(accesosDe('coach').map((a) => a.url), ['fbeequipo://ir/revisar', 'fbeequipo://ir/mensajes', 'fbeequipo://ir/radar']), 'coach: Revisar, Mensajes y A quién escribir');
check([...atl, ...accesosDe('coach')].every((a) => /^fbeequipo:\/\/ir\/[a-z]+$/.test(a.url) && a.titulo.length <= 40 && /^[a-z0-9.]+$/.test(a.icono)), 'todos van a la propia app, con título corto e icono del iPhone');
check(['empezar', 'checkin', 'revisar', 'mensajes', 'radar'].every((r) => pantallaDeEnlace(`fbeequipo://ir/${r}`) === `#${r}`), 'cada uno abre su pantalla (las mismas direcciones de los widgets y Siri)');
check(preguntaDeEnlace('fbeequipo://ir/buscar') === '' && preguntaDeEnlace('fbeequipo://ir/buscar?q=sentadilla') === 'sentadilla' && preguntaDeEnlace('fbeequipo://ir/buscarx') === null,
  '«Buscar en la app» abre el buscador vacío; con pregunta (Siri), con ella');
// ponerAccesos: solo en la app, una vez por cambio
const puestos = [];
globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { FbeApp: { accesosRapidos: (o) => { puestos.push(o.items.length); return Promise.resolve({ puestos: o.items.length }); } } } };
ponerAccesos('atleta', { pestanas: ['hoy'], conPeso: false });
ponerAccesos('atleta', { pestanas: ['hoy'], conPeso: false });
ponerAccesos('atleta', { pestanas: ['hoy', 'checkin'], conPeso: false });
check(igual(puestos, [2, 3]), 'se mandan al iPhone solo cuando cambian');
delete globalThis.Capacitor;
const extra = leer('web/src/ui/app-extra.js'), atletaApp = leer('web/src/ui/atleta/AtletaApp.jsx'), coachApp = leer('web/src/ui/coach/CoachApp.jsx'), wapp = leer('web/src/ui/widgets-app.js');
check(/accesosPuestos = '';\s*try \{ await pluginNativo\('FbeApp'\)\?\.accesosRapidos\?\.\(\{ items: \[\] \}\)/.test(extra), 'al cerrar sesión se quitan (borrarBuscador)');
check(/c\.tipo === 'datos_salud'\) && !leerAjustes\(\)\.ocultar\?\.peso/.test(atletaApp) && /m\.ponerAccesos\('atleta', \{ pestanas: TABS\.map/.test(atletaApp) && /esApp\(\) && !propio && consentimientos\.datos/.test(atletaApp),
  'el atleta los pone al entrar (no en su modo propio del coach), con el peso solo si lo apunta');
check(/m\.ponerAccesos\('coach'\)/.test(coachApp), 'y el coach, los suyos');
check(/fbeequipo:\\\/\\\/ir\\\/peso\\\/\?\$/.test(wapp) && /m\.tocarEnHoy\('peso', \{\}\)/.test(wapp) && /export function tocarEnHoy/.test(leer('web/src/ui/atleta/barra-gestos.jsx')),
  '«Apuntar mi peso» va a Hoy y abre el campo del peso (como el atajo de la barra)');
const plug = leer('nativa/ios/App/App/FbeAppPlugin.swift'), escena = leer('nativa/ios/App/App/SceneDelegate.swift');
check(/CAPPluginMethod\(name: "accesosRapidos"/.test(plug) && /\.prefix\(4\)/.test(plug) && /url\.hasPrefix\("fbeequipo:\/\/"\)/.test(plug) && /UIApplication\.shared\.shortcutItems = items/.test(plug),
  'en el iPhone: como mucho cuatro y solo direcciones de la app');
check(/connectionOptions\.shortcutItem/.test(escena) && /performActionFor shortcutItem/.test(escena) && /FbeAppPlugin\.abrir\(url\)/.test(escena), 'con la app cerrada o abierta, el acceso lleva a su pantalla');

console.log('\n1 y 2 · «Hecha» desde la pantalla bloqueada, la isla y el Apple Watch');
{
  const desc = leer('nativa/ios/App/Compartido/Descanso.swift'), vivoS = leer('nativa/ios/App/FBEWidgets/DescansoVivo.swift'), wp = leer('nativa/ios/App/App/FbeWidgetsPlugin.swift');
  const puente = leer('nativa/ios/App/App/RelojPuente.swift'), rcon = leer('nativa/ios/App/FBEReloj/RelojConexion.swift'), rvis = leer('nativa/ios/App/FBEReloj/RelojVistas.swift');
  const ses = leer('web/src/ui/atleta/Sesion.jsx'), wa = leer('web/src/ui/widgets-app.js');
  check(/struct SerieHecha: LiveActivityIntent/.test(desc) && /var marca: String\? = nil\n\s+var descanso: Int\? = nil/.test(desc) && (vivoS.match(/if estado\.marca != nil \{\s*(if let r = estado\.rpe \{ BotonesRPE\(objetivo: r\)[^}]*\} else \{ )?BotonHecha\(\)/g) || []).length === 2,
    'en la pantalla bloqueada y en la isla, «Hecha» con la serie que toca (solo si la sesión dice cuál es; con RPE pautado, sus tres botones, 1.0.7)');
  check(/static func trasHecha\(marca: String(, rpe: Double\? = nil)?\) async -> Date\?/.test(desc) && /AvisoDescanso\.programar\(fin: e\.fin, conservar: false\)/.test(desc) && /guard let d = e\.descanso, d > 0 else \{[\s\S]{0,500}?\} else \{\s*e\.serie = nil\s*\}/.test(desc),
    'al marcarla, el descanso empieza solo (con su aviso al acabar); sin descanso detrás, la siguiente si se sabe (18/12/2026) o la serie sale de la pantalla');
  check(/enum SeriesHechas/.test(desc) && /addingTimeInterval\(-6 \* 3600\)/.test(desc) && /CAPPluginMethod\(name: "seriesHechas"/.test(wp) && /SeriesHechas\.tomar\(\)/.test(wp), 'se guarda en el iPhone hasta que la sesión la recoge (las de más de seis horas se tiran)');
  check(/estado\.marca = marca/.test(wp) && /min\(max\(0, \$0\), 900\)/.test(wp) && /v\["kg"\] = kg/.test(wp), 'la web le pasa la marca, lo propuesto y el descanso (como mucho 15 minutos)');
  check(/private func hecha\(_ m: \[String: Any\]\) -> Bool/.test(puente) && /\(v\["marca"\] as\? String\) != marca/.test(puente) && /guard let p = Self\.pasoDel\(v, marca\) else \{ return false \}/.test(puente) && /SeriesHechas\.anadir\(marca: marca, kg: m\["kg"\] as\? Double, reps: m\["reps"\] as\? Int(, rpe: m\["rpe"\] as\? Double)?\)/.test(puente),
    'desde el reloj: solo la serie que sigue tocando (o la que el reloj puso solo tras el descanso, del plan; 19/12/2026), con los kilos y las repeticiones que se dejaron');
  check(/func mandarHecha\(marca: String, kg: Double\?, reps: Int(, rpe: Double\? = nil)?\)/.test(rcon) && /struct SerieHechaReloj: View/.test(rvis) && /\.digitalCrownRotation\(/.test(rvis) && /if !enDescanso, vivo\.marca != nil, conexion\.alcanzable/.test(rvis),
    'en el reloj, kilos y repeticiones con la corona y «Hecha» (con el iPhone a mano)');
  check(/async function guardar\(e, numero, valoresVista, \{ desde = null \} = \{\}\)/.test(ses) && /registrada_en: previa\?\.registrada_en \|\| new Date\(t0\)\.toISOString\(\)/.test(ses) && /cambiarDescanso\(\{ fin: t0 \+ r\.descanso \* 1000/.test(ses),
    'en la sesión se apunta a la hora en que se marcó, y el descanso cuenta desde entonces');
  // (nativas 5, 14/12/2026) ahora en cola (las del reloj sin el iPhone llegan varias): siguienteFuera de logica/plan-reloj.js
  // solo da la que toca y deja las demás esperando (se prueba en nativas.test.mjs)
  check(/planRelojM\.siguienteFuera\(colaFuera\.current, prox, hechas\)/.test(ses) && leer('web/src/logica/plan-reloj.js').includes('pend.findIndex((h) => h.marca === `${prox.id}:${prox.numero}`)')
    && /marca: `\$\{prox\.id\}:\$\{prox\.numero\}`/.test(ses), 'solo se apunta si sigue siendo la serie que toca');
  check(/Object\.assign\(e, \{ marca: x\.marca\.slice\(0, 80\), reps: x\.reps/.test(wa), 'y la sesión en vivo lleva la marca');
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { FbeWidgets: { seriesHechas: async () => ({ lista: [{ marca: 'a:2', t: 1 }, null, { t: 2 }] }) } } };
  check(igual(await tomarHechas(), [{ marca: 'a:2', t: 1 }]), 'lo que llega del iPhone, limpio');
  delete globalThis.Capacitor;
  check(igual(await tomarHechas(), []), 'y en el navegador, nada');
}

console.log('\n4 · Escuchar guías, apuntes y protocolos con la voz del iPhone');
check(textoLimpio('Mira **esto** y [la ficha](https://x.com/a) o https://youtu.be/abc ya') === 'Mira esto y la ficha o ya', 'se lee el texto tal cual, sin marcas, enlaces ni direcciones');
const bl = [{ t: 'h', x: 'Antes de empezar' }, { t: 'p', x: 'Calienta **diez** minutos' }, { t: 'ul', xs: ['Uno', 'Dos.'] }, { t: 'tabla', cab: ['a'], filas: [['1']] }, { t: 'video', url: 'https://youtu.be/x' }, { t: 'caja', tono: 'aviso', titulo: 'Ojo', bloques: [{ t: 'p', x: 'Sin dolor.' }] }];
check(textoDeBloques(bl) === 'Antes de empezar.\nCalienta diez minutos\nUno.\nDos.\nOjo.\nSin dolor.', 'subtítulos, párrafos, listas y cajas; las tablas y los vídeos no se leen');
const pg = partesDeGuia({ entrada: 'Hola', cita: '', secciones: [{ titulo: 'Uno', subtitulo: '', bloques: [{ t: 'p', x: 'Texto' }] }, { titulo: 'Solo fichas', bloques: [], fichas: [{}] }], ideas: [{ titulo: 'Idea', x: 'Explicación' }] });
check(igual(pg, [{ titulo: '', texto: 'Hola' }, { titulo: 'Uno', texto: 'Texto' }, { titulo: 'Solo fichas', texto: '' }, { titulo: 'Para llevarte a casa', texto: 'Idea. Explicación' }]), 'una guía: la entrada, una parte por sección (se salta de una a otra desde la pantalla de bloqueo) y las ideas clave');
check(igual(partesDeProtocolo({ titulo: 'Respirar', frase: 'Cuatro tiempos', pasos: ['Inspira', 'Espira'], porque: 'Calma', consulta: '' }).map((x) => x.titulo), ['Respirar', 'Cómo hacerlo', 'Por qué funciona']) && partesDeApunte({ titulo: 'T', texto: 'X' }).length === 1,
  'un protocolo, lo mismo que leía la voz del navegador (sin las partes vacías); un apunte, en una parte');
const esc = leer('web/src/ui/Escuchar.jsx'), guiasJsx = leer('web/src/ui/Guias.jsx'), apu = leer('web/src/ui/atleta/Apuntes.jsx'), prot = leer('web/src/ui/Protocolos.jsx');
check(/export const hayEscuchaNativa = \(\) => !!P\(\)\?\.leerEnVoz/.test(esc) && /if \(!hayEscuchaNativa\(\)\) return null;/.test(esc) && /addListener\('lectura'/.test(esc), 'solo en la app de iPhone; la pantalla sabe cómo va (también si se manda desde la pantalla de bloqueo)');
check(/<Escuchar clave=\{`guia:\$\{clave\}`\}[^>]*partes=\{\(\) => partesDeGuia\(g\)\} etiqueta="Escuchar la guía" \/>/.test(guiasJsx), 'en cada guía, «Escuchar la guía»');
check(/if \(hayEscuchaNativa\(\)\) \{ if \(nativo\) mandoEscucha\('parar'\); else escucharNativo\(\{ clave: `apunte:/.test(apu) && /if \(hayEscuchaNativa\(\)\) \{ if \(nativo\) mandoEscucha\('parar'\); else escucharNativo\(\{ clave: `protocolo:/.test(prot), 'en los apuntes y los protocolos, el mismo botón: en la app, con la voz del iPhone');
const lec = leer('nativa/ios/App/App/Lectura.swift'), plugD = leer('nativa/ios/App/App/FbeAppPlugin.swift'), info = leer('nativa/ios/App/App/Info.plist'), pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
check(/<key>UIBackgroundModes<\/key>\s*<array>\s*<string>audio<\/string>\s*(<string>remote-notification<\/string>\s*)?<\/array>/.test(info) && /setCategory\(\.playback, mode: \.spokenAudio/.test(lec) && /setActive\(false, options: \.notifyOthersOnDeactivation\)/.test(lec),
  'sigue con la pantalla bloqueada (audio en segundo plano, como un pódcast) y al acabar devuelve el sonido a lo de antes');
check(['playCommand', 'pauseCommand', 'togglePlayPauseCommand', 'nextTrackCommand', 'previousTrackCommand', 'stopCommand'].every((c) => lec.includes(`c.${c}`)) && /MPNowPlayingInfoCenter\.default\(\)\.nowPlayingInfo = \[/.test(lec) && /\$0\.language == "es-ES"/.test(lec),
  'en la pantalla de bloqueo: su título, pausa, seguir y saltar de parte; con la mejor voz en español de España');
check(/CAPPluginMethod\(name: "leerEnVoz"/.test(plugD) && /notifyListeners\("lectura"/.test(plugD) && (pbx.match(/Lectura\.swift/g) || []).length === 6, 'el puente con la web y el archivo, en el proyecto de Xcode');

console.log('\n6 · Los vídeos que se suben solos');
{
  const sb = (r) => ({ storage: { from: (b) => ({ createSignedUploadUrl: async (ruta) => (r ? r(b, ruta) : { data: { signedUrl: `https://x.supabase.co/storage/v1/object/upload/sign/${b}/${ruta}?token=t` } }) }) } });
  const falso = (fin) => {
    const P = { trozos: [], pedida: null, oir: null };
    Object.assign(P, {
      subidaTrozo: async ({ id, b64, primero }) => { P.trozos.push({ id, n: Buffer.from(b64, 'base64').length, primero }); },
      addListener: async (n, f) => { if (n === 'subida') P.oir = f; return { remove: () => {} }; },
      subirFondo: async (o) => { P.pedida = o; setTimeout(() => { P.oir?.({ id: o.id, estado: 'subiendo', enviado: 50, total: 100 }); P.oir?.({ id: 'otra', estado: 'hecha' }); P.oir?.({ id: o.id, ...fin }); }, 5); return { empezada: true }; },
      subidaCancelar: async () => {}, subidaEstado: async () => ({ estado: 'nada' }),
    });
    return P;
  };
  const video = new Blob([new Uint8Array(3.5 * 1024 * 1024)], { type: 'video/quicktime' });
  const prog = [];
  const P1 = falso({ estado: 'hecha' });
  const r1 = await subirEnFondo({ sb: sb(), bucket: 'archivos', ruta: 'a1/2026-12-14-v.mov', archivo: video, tipo: 'video/quicktime', anonKey: 'anon', alProgreso: (x) => prog.push(x), P: P1 });
  check(r1 === 'hecha' && P1.trozos.length === 3 && P1.trozos[0].primero && !P1.trozos[1].primero && P1.trozos.reduce((t, x) => t + x.n, 0) === video.size, 'el vídeo pasa a la app entero, a trozos de 1,5 MB, y la app lo sube');
  check(P1.pedida.url.startsWith('https://x.supabase.co/storage/v1/object/upload/sign/archivos/') && P1.pedida.ext === 'mov' && P1.pedida.comprimir === true && P1.pedida.apikey === 'anon' && !('token' in P1.pedida),
    'con una subida firmada para su ruta (sin el token de la sesión) y comprimiéndolo si hace falta');
  check(prog.at(-1) === 1 && prog.every((x, i) => i === 0 || x >= prog[i - 1]), 'el progreso solo sube y acaba en 1');
  check(await subirEnFondo({ sb: sb(), bucket: 'archivos', ruta: 'r.mov', archivo: video, tipo: 'video/quicktime', anonKey: 'a', P: falso({ estado: 'fallo', codigo: 400 }) }) === 'otra', 'si Storage no la acepta, sigue por trozos, como siempre');
  let sinRed = null;
  try { await subirEnFondo({ sb: sb(), bucket: 'archivos', ruta: 'r.mov', archivo: video, tipo: 'video/quicktime', anonKey: 'a', P: falso({ estado: 'fallo', sinConexion: true }) }); } catch (e) { sinRed = e; }
  check(sinRed?.sinConexion === true, 'sin cobertura falla como siempre (el envío espera en el móvil y se reintenta)');
  check(await subirEnFondo({ sb: sb(() => ({ error: { message: 'new row violates row-level security' } })), bucket: 'archivos', ruta: 'r.mov', archivo: video, tipo: 'video/quicktime', anonKey: 'a', P: falso({ estado: 'hecha' }) }) === 'otra'
    && await subirEnFondo({ sb: sb(() => ({ error: { message: 'The resource already exists', statusCode: '409' } })), bucket: 'archivos', ruta: 'r.mov', archivo: video, tipo: 'video/quicktime', anonKey: 'a', P: falso({ estado: 'hecha' }) }) === 'hecha'
    && await subirEnFondo({ sb: sb(), bucket: 'archivos', ruta: 'r.mov', archivo: video, tipo: 'video/quicktime', anonKey: 'a', P: null }) === 'otra',
    'sin subida firmada, por trozos; si ya estaba, vale; fuera de la app, por trozos');
  const bs = leer('web/src/datos/backend-supabase.js'), sub = leer('nativa/ios/App/App/Subidas.swift'), ad = leer('nativa/ios/App/App/AppDelegate.swift');
  check(/if \(!urlSubida && \/\^video\\\/\/\.test\(tipo \|\| ''\) && pluginNativo\('FbeApp'\)\?\.subirFondo\)/.test(bs) && /import\('\.\/subir-fondo\.js'\)/.test(bs), 'solo los vídeos, en la app, y en su propio trozo (no pesa al abrir)');
  check(/URLSessionConfiguration\.background\(withIdentifier: Self\.identificador\)/.test(sub) && /handleEventsForBackgroundURLSession/.test(ad) && /AVAssetExportPreset1920x1080/.test(sub) && /guard lado > 1920 \|\| tasa > 12_000_000/.test(sub),
    'en el iPhone: sesión en segundo plano y, si es más de 1080p o muy pesado, comprimido a 1080p (en H.264, que se ve en cualquier navegador)');
}

console.log('\n8 · Tu medicación, desde Salud');
const fsal = leer('nativa/ios/App/App/FbeSaludPlugin.swift'), hm = leer('web/src/ui/atleta/EsencialHerramientas.jsx'), infoS = leer('nativa/ios/App/App/Info.plist');
check(/CAPPluginMethod\(name: "medicacionSalud"/.test(fsal) && /guard #available\(iOS 26\.0, \*\) else \{ call\.resolve\(\["estado": "viejo"/.test(fsal) && /requestPerObjectReadAuthorization\(for: HKObjectType\.userAnnotatedMedicationType\(\), predicate: nil\)/.test(fsal),
  'con iOS 26, Salud pregunta medicamento a medicamento cuáles comparte (antes, se dice que necesita iOS 26)');
check(/CAPPluginMethod\(name: "medicacionDisponible"/.test(fsal) && /func medicacionDisponible\(_ call: CAPPluginCall\) \{\n\s+guard HKHealthStore\.isHealthDataAvailable\(\) else \{ call\.resolve\(\["si": false\]\); return \}\n\s+if #available\(iOS 26\.0, \*\) \{ call\.resolve\(\["si": true\]\) \} else \{ call\.resolve\(\["si": false\]\) \}/.test(fsal),
  'y la app dice, sin preguntar nada, si se puede (iOS 26 y Salud en el móvil)');
check(/filas\.filter \{ !\$0\.isArchived \}/.test(fsal) && /\["nombre": String\(m\.medication\.displayText\.prefix\(160\)\), "apodo": /.test(fsal) && !/doseQuantity|relatedCodings/.test(fsal), 'solo el nombre y el apodo de los que sigue tomando (nada de dosis ni horarios de Salud)');
check(/const todo = \[texto, \.\.\.\(deSalud \|\| \[\]\)\.map\(\(x\) => x\.nombre\)\]\.filter\(Boolean\)\.join\(', '\)/.test(hm) && /reconocer\(todo, base\.datos\)/.test(hm) && /\{conSalud\.datos && \(/.test(hm) && /salud\?\.medicacionDisponible \? salud\.medicacionDisponible\(\)/.test(hm),
  'en «Tu medicación y el ejercicio», «Traer de Salud» (solo en la app de iPhone): se reconoce junto con lo que escribió');
check(/med\.datos\?\.hay && \(texto \|\| deSalud\?\.length > 0\) && rec && \(/.test(hm) && /guardarMedicacion\(backend, lista,/.test(hm), 'y solo se guarda si confirma su lista, como siempre');
check(/si lo pides en «Tu medicación y el ejercicio», los medicamentos que elijas, para reconocerlos con los nombres de Pauta Activa\./.test(infoS), 'el texto del permiso de Salud lo dice');
// (Pelayo, 14/12/2026 a las 13:22: «Opción B») FBE Esencial no entra en la app de iPhone: la hoja va también a FBE Equipo
const pf = leer('web/src/ui/atleta/Perfil.jsx'), cco = leer('web/src/ui/coach/CuestionarioCoach.jsx');
check(/\{!suyo && conEntrenamiento\(atleta\) && <FilaMedicacion salud=\{salud\} \/>\}/.test(pf) && /if \(!toma && !enSalud\.datos\) return null;/.test(pf) && /S\?\.medicacionDisponible \? S\.medicacionDisponible\(\)/.test(pf)
  && /<HojaMedicacion cuestionario=\{c\.datos\} consentimiento=\{!!salud\}/.test(pf), 'FBE Equipo también, en Perfil: si toma medicación o, en la app de iPhone, para traerla de Salud');
check(/la ves tú y la ve \$\{quienLee\(atleta\)\}/.test(hm) && /\{consentimiento && med\.datos\?\.hay && /.test(hm) && /\) : tomaMedicacion\(cuestionario\) \? \(/.test(hm),
  'la ve «tu coach» (o Pelayo); sin consentimiento de salud, no se guarda; quien no marcó medicación lee otra frase');
check(/\{d\.atleta_id && <MedicacionConfirmada atletaId=\{d\.atleta_id\} \/>\}/.test(cco), 'el coach ve su lista confirmada aunque no marcara medicación en el cuestionario');

console.log('\n9 · «Tu año», renovado');
// Dos años: 2025 con 2 sesiones a la semana las 20 primeras semanas; 2026 con 3 de 3 todas las semanas
const lunes = (y, w) => new Date(Date.UTC(y, 0, 5 + 7 * w)).toISOString().slice(0, 10);
const ses = [], ser = [];
for (let w = 0; w < 50; w++) {
  for (const y of [2025, 2026]) {
    const l = lunes(y, w), n = y === 2025 ? (w < 20 ? 2 : 0) : 3;
    for (let k = 0; k < 3; k++) ses.push({ semana_lunes: l, completada: k < n, fecha_realizada: k < n ? lunes(y, w).slice(0, 8) + String(Number(l.slice(8)) + k).padStart(2, '0') : null });
  }
}
const d = { series: ser, sesiones: ses };
const r26 = resumenAnio(d, 2026, '2026-12-14');
const fr = frenteAnio(d, r26);
check(fr && fr.anio === 2025 && fr.tramo && fr.hasta === '2025-12-14', 'frente al año anterior, hasta el mismo día (en diciembre el año aún no ha acabado)');
check(fr.filas[0].id === 'sesiones' && fr.filas[0].antes === 40 && fr.filas[0].ahora === r26.sesiones && fr.filas[0].dif === r26.sesiones - 40, 'sesiones de un año y de otro, y la diferencia');
check(frenteAnio({ series: [], sesiones: ses.filter((x) => x.semana_lunes >= '2026') }, r26) === null, 'sin un año anterior con al menos 4 sesiones, no sale');
check(!frenteAnio(d, resumenAnio(d, 2026, '2027-01-10')).tramo, 'en enero, el año entero frente al año entero');
const tc = tipoDeAtleta(r26);
check(tc?.id === 'constancia' && tc.titulo === 'Constante' && /^Completaste \d+ de tus \d+ semanas con plan\.$/.test(tc.texto), 'tres de cada cuatro semanas completas (y 8 o más): «Constante», con sus semanas');
check(tipoDeAtleta({ sesiones: 50, semanasConPlan: 40, semanasCompletas: 10, records: 14, progreso: null, tonelaje: 1e5, series: 900 })?.id === 'fuerza'
  && /^14 récords\.$/.test(tipoDeAtleta({ sesiones: 50, semanasConPlan: 40, semanasCompletas: 10, records: 14, progreso: null, tonelaje: 1e5, series: 900 }).texto), '12 récords o más (o +10 % en un ejercicio): «De fuerza»');
check(tipoDeAtleta({ sesiones: 50, semanasConPlan: 40, semanasCompletas: 32, records: 40, progreso: null, tonelaje: 1e5, series: 900 })?.id === 'fuerza', 'si cumple dos, el que más pasa de su marca');
const tv = tipoDeAtleta({ sesiones: 20, semanasConPlan: 30, semanasCompletas: 5, records: 3, progreso: { pct: 4, ejercicio: 'X' }, tonelaje: 123456, series: 410 });
check(tv?.id === 'volumen' && tv.texto === '123,5 toneladas en 410 series.', 'si no, «De volumen», con lo que ha movido');
check(tipoDeAtleta({ sesiones: 3 }) === null, 'con menos de 4 sesiones, sin tipo');
const rr = { ...r26, frente: fr, tipo: tc };
check(CARTAS.anio.includes('frente') && CARTAS.anio.includes('tipo') && cartaAnio(rr, 'frente')?.cifra?.v === `+${fr.filas[0].dif}` && cartaAnio(rr, 'tipo')?.nombre === 'Constante' && cartaAnio(r26, 'frente') === null,
  'los dos capítulos nuevos se comparten de uno en uno, como los demás');
const tuAnio = leer('web/src/ui/atleta/TuAnioHistoria.jsx'), tarjetaAnio = leer('web/src/ui/atleta/TuAnio.jsx');
check(/frente: frenteAnio\(d, r\), tipo: tipoDeAtleta\(r\)/.test(tarjetaAnio) && /import \{ HistoriaAnio \} from '\.\/TuAnioHistoria\.jsx'/.test(tarjetaAnio) && /id: 'frente'/.test(tuAnio) && /id: 'tipo'/.test(tuAnio),
  'en la historia: «Frente a 2025» y «Tu tipo de atleta»');
check(/const conCoach = !propio && !esPorSuCuenta\(atleta\) && atleta\?\.estado !== 'baja'/.test(tuAnio) && /conCoach && objetivos\.datos \? \[\{ id: 'objetivos'/.test(tuAnio) && /<HojaObjetivos salud=\{salud\}/.test(tuAnio),
  'y, con coach, «Mis objetivos para 2027», que abre el cuestionario de objetivos');
check(/parada: compartir \|\| !!carta \|\| verObjetivos/.test(tuAnio) && /<TarjetaAnio salud=\{salud\} \/>/.test(leer('web/src/ui/atleta/Hoy.jsx')) && /<FilaTuAnio salud=\{salud\} \/>/.test(leer('web/src/ui/atleta/Progreso.jsx')),
  'con el cuestionario abierto la historia se para; Hoy y Progreso le pasan si apunta datos de salud (para ofrecer el peso)');
check(/\.anio-objetivos \{[^}]*pointer-events: auto;/.test(leer('web/src/personal.css')), 'el botón de los objetivos se puede tocar (las zonas de pasar de pantalla van encima del resto)');

console.log('\nLa política 2026-12.59 y las novedades');
{
  const lv = leer('web/src/legal-version.js'), lg = leer('web/src/legal.js'), PN = await import('../web/src/logica/privacidad-novedades.js'), { NOVEDADES } = await import('../web/src/novedades.js');
  check(/VERSION_LEGAL = '2026-12\.[6-9]\d'/.test(lv) && PN.NOVEDADES_PRIVACIDAD[22][3] === '2026-12.59' && PN.NOVEDADES_PRIVACIDAD[22][2].length <= 260 && PN.novedadesDesde('2026-12.58', '2026-12.59').length === 1, 'la política 2026-12.59, con su novedad corta');
  check(/la app lee solo su nombre y el apodo que les pusiste, los reconoce igual en tu móvil y solo los guardamos si confirmas tu lista\./.test(lg) && /tu iPhone la guarda y la app la apunta en tu sesión al abrirla/.test(lg)
    && /Escuchar una guía, un apunte o un protocolo lo hace la voz de tu iPhone, en el propio móvil\./.test(lg) && /si son muy pesados, tu iPhone los reduce a 1080p/.test(lg), 'cuenta la medicación de Salud, «Hecha» fuera de la app, la voz y la subida en segundo plano');
  check(NOVEDADES['0.324']?.atleta?.length === 1 && NOVEDADES['0.324'].atleta[0].length <= 140, 'en las novedades de la app, «Tu año» (lo del iPhone va con la app de la tienda)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
