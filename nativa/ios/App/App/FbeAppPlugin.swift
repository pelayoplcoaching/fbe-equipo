import Foundation
import Capacitor
import CoreLocation
import CoreSpotlight
import Intents
import AVFoundation
import Photos
import VisionKit
import StoreKit
import UIKit
import UniformTypeIdentifiers
import WidgetKit

/// (Mejoras nativas, 11/12/2026) Lo del propio iPhone que no tiene que ver con Salud ni con los widgets:
///   · pedirValoracion(): la ventanita de Apple para valorar la app (Apple decide si sale: como mucho tres veces al año)
///   · indexar({ items: [{ id, titulo, texto?, ruta, tipo? }] }): lo que se encuentra desde el buscador del iPhone
///     (Spotlight). Cada búsqueda abre la app en su pantalla (SceneDelegate → fbeequipo://ir/…)
///   · borrarIndice(): al cerrar sesión, que el buscador no enseñe nada de nadie
/// Desde la web: Capacitor.Plugins.FbeApp (ui/app-extra.js). Se registra en ViewController.swift.
@objc(FbeAppPlugin)
public class FbeAppPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FbeAppPlugin"
    public let jsName = "FbeApp"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "pedirValoracion", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "indexar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "borrarIndice", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "alarmaEstado", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "alarmaPedir", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "alarmaProgramar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "alarmaCancelar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "comidaEstado", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "escanearCodigo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "leerEtiqueta", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "entenderComida", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pulsoBuscar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pulsoConectar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pulsoUltima", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pulsoSoltar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "fondoEmpezar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "fondoTerminar", returnType: CAPPluginReturnPromise),
        // (IA del iPhone, 13/12/2026: IA.swift)
        CAPPluginMethod(name: "iaEstado", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "iaResponder", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "iaImagen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "vozPermiso", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "vozEscuchar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "vozParar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "vozTranscribir", returnType: CAPPluginReturnPromise),
        // (1.0.12, 21/12/2026) sus ejercicios, para el widget «Tu ejercicio», Siri y Atajos
        CAPPluginMethod(name: "ejerciciosSiri", returnType: CAPPluginReturnPromise),
        // (1.0.12, 21/12/2026) la barra de abajo con el cristal del iPhone (BarraCristal, en ViewController.swift)
        CAPPluginMethod(name: "barraCristal", returnType: CAPPluginReturnPromise),
        // (1.0.13, 23/12/2026) la cuenta del descanso y el pie del modo enfoque, con el cristal del iPhone (Cristal.swift)
        CAPPluginMethod(name: "cristalPiezas", returnType: CAPPluginReturnPromise),
        // (1.0.13, 25/12/2026) dónde está el móvil, una vez y solo al tocar su botón (Ubicacion, al final de este archivo)
        CAPPluginMethod(name: "ubicacion", returnType: CAPPluginReturnPromise),
        // (1.0.12, 21/12/2026) los subtítulos de un vídeo, en el propio iPhone
        CAPPluginMethod(name: "vozSubtitular", returnType: CAPPluginReturnPromise),
        // (IA del iPhone, segunda tanda, 14/12/2026: Recetas.swift)
        CAPPluginMethod(name: "recetasVisual", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pantallaReceta", returnType: CAPPluginReturnPromise),
        // (IA del iPhone, tercera tanda) recetas parecidas a una foto y el texto de una captura (una rutina)
        CAPPluginMethod(name: "recetasDeFoto", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "leerTextoFoto", returnType: CAPPluginReturnPromise),
        // (tanda de diciembre) los accesos rápidos del icono (mantener pulsado FBE Equipo)
        CAPPluginMethod(name: "accesosRapidos", returnType: CAPPluginReturnPromise),
        // (tanda de diciembre) escuchar guías, apuntes y protocolos con la voz del iPhone (Lectura.swift)
        CAPPluginMethod(name: "leerEnVoz", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lecturaMando", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lecturaEstado", returnType: CAPPluginReturnPromise),
        // (tanda de diciembre) los vídeos que se suben solos, en segundo plano (Subidas.swift)
        CAPPluginMethod(name: "subidaTrozo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "subirFondo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "subidaCancelar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "subidaEstado", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "subidaArchivo", returnType: CAPPluginReturnPromise),
        // (nativas, 14/12/2026) la cámara lenta del iPhone y la de la pantalla bloqueada (Camara.swift)
        CAPPluginMethod(name: "camaraCapacidad", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "camaraGrabar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "camaraRecortar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "camaraBloqueada", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "camaraBorrar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "camaraContexto", returnType: CAPPluginReturnPromise),
        // (19/12/2026) los puntos del cuerpo con Vision, para el análisis automático de los vídeos (Pose.swift)
        CAPPluginMethod(name: "poseImagen", returnType: CAPPluginReturnPromise),
        // (nativas: 9) «Bloquear con Face ID» (Bloqueo.swift)
        CAPPluginMethod(name: "bloqueoEstado", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "bloqueoPoner", returnType: CAPPluginReturnPromise),
        // (1.0.4) tu música de Apple Music en la sesión (Musica.swift)
        CAPPluginMethod(name: "musicaEstado", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "musicaPermiso", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "musicaListas", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "musicaPoner", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "musicaMando", returnType: CAPPluginReturnPromise),
        // (1.0.4) lo compartido desde Fotos con la extensión FBECompartir (Compartir.swift)
        CAPPluginMethod(name: "compartidosHay", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "compartidosTomar", returnType: CAPPluginReturnPromise),
        // (FBE Esencial en el App Store) la compra de Apple (Compras.swift)
        CAPPluginMethod(name: "comprasEntorno", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "comprasProductos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "comprasComprar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "comprasActivas", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "comprasRestaurar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "comprasGestionar", returnType: CAPPluginReturnPromise),
        // (La llegada a FBE Esencial, 16/12/2026) Entrar con Apple (Compras.swift, al final)
        CAPPluginMethod(name: "entrarConApple", returnType: CAPPluginReturnPromise),
        // (App Store, 15/12/2026) el juego de los descansos (Juego.swift) y los iconos de la app (Iconos.swift)
        CAPPluginMethod(name: "juegoPantalla", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "audioDeFuera", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hapticoPatron", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "iconosEstado", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "iconoPoner", returnType: CAPPluginReturnPromise),
        // (mensajes con la app oficial, 153) el chat desde el aviso (AvisosRouter.swift y FBEAvisos)
        CAPPluginMethod(name: "avisoContenido", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ponerAvisoContenido", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "avisoPropio", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ponerLlave", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "quitarLlave", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "fotoLimpia", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "guardarEnFotos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "guardarEnArchivos", returnType: CAPPluginReturnPromise),
        // (1.0.10, F14) los mensajes en el buscador del iPhone
        CAPPluginMethod(name: "indexarMensajes", returnType: CAPPluginReturnPromise),
        // (1.0.10, F15) tu coach (o, al coach, sus atletas) en la fila de arriba de «Compartir»
        CAPPluginMethod(name: "donarConversacion", returnType: CAPPluginReturnPromise),
        // (1.0.10, F26) las notas de voz, al oído
        CAPPluginMethod(name: "alOido", returnType: CAPPluginReturnPromise),
        // (1.0.10, F24, en pruebas) las notas de voz con la grabadora del iPhone (siguen con el móvil bloqueado; los voz* son del dictado)
        CAPPluginMethod(name: "notaEmpezar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "notaNivel", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "notaPausar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "notaSeguir", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "notaParar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "notaCancelar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "borrarMensajes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "escanearDocumento", returnType: CAPPluginReturnPromise),
        // (1.0.11) el chat más como WhatsApp: traducir (W16), la pegatina de una foto (W13) y las pegatinas a WhatsApp (W15)
        CAPPluginMethod(name: "pegatinasPuede", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "traducirTexto", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "recortarSujeto", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pegatinasWhatsApp", returnType: CAPPluginReturnPromise)
    ]

    static let dominio = "com.fuerzabasadaenevidencia.equipo.buscador"
    /// (1.0.10, F14) los mensajes del chat, aparte (al apagarlo se borran sin tocar lo demás); uno por conversación debajo
    static let dominioMensajes = "com.fuerzabasadaenevidencia.equipo.mensajes"

    // MARK: (mensajes con la app oficial, 153) el chat desde el aviso

    /// «Ver el mensaje en el aviso» (Avisos → Mensajes; apagado de serie)
    @objc func avisoContenido(_ call: CAPPluginCall) {
        call.resolve(["si": AjustesChat.actual().verContenido])
    }

    @objc func ponerAvisoContenido(_ call: CAPPluginCall) {
        var a = AjustesChat.actual()
        a.contenido = call.getBool("si") ?? false
        call.resolve(["ok": a.guardar(), "si": a.verContenido])
    }

    /// Desde esta versión, con la app abierta el aviso de un mensaje no sale arriba (AvisosRouter): lo enseña la web
    /// (ui/AvisoDentro.jsx). Que exista el método es la señal.
    @objc func avisoPropio(_ call: CAPPluginCall) {
        call.resolve(["si": true])
    }

    /// La llave del móvil (la pide la web con su sesión: ui/app-extra.js, renovarLlave), en el llavero compartido
    @objc func ponerLlave(_ call: CAPPluginCall) {
        guard let llave = call.getString("llave"), llave.hasPrefix("m."), llave.count < 400 else { call.reject("Llave no válida"); return }
        var a = AjustesChat.actual()
        a.llave = llave
        if let u = call.getString("url"), ChatAviso.funcion(u) != nil { a.url = u }
        let dias = min(max(call.getInt("dias") ?? 30, 1), 30)
        // (una hora antes de que caduque en el servidor, para no mandar una que ya no vale)
        a.hasta = Date().addingTimeInterval(Double(dias) * 86400 - 3600).timeIntervalSince1970
        call.resolve(["ok": a.guardar()])
    }

    /// (153) Una foto que el navegador no sabe limpiar (algunas HEIC del iPhone): la abre el iPhone, la reduce y la vuelve a
    /// guardar en JPEG, que ya no lleva la ubicación ni los datos del móvil (ui/fotos.js, prepararFoto)
    @objc func fotoLimpia(_ call: CAPPluginCall) {
        guard let b64 = call.getString("datos"), let datos = Data(base64Encoded: b64), !datos.isEmpty, datos.count < 40_000_000 else {
            call.reject("Sin foto"); return
        }
        let lado = CGFloat(min(max(call.getInt("lado") ?? 1600, 320), 4096))
        let calidad = CGFloat(min(max(call.getDouble("calidad") ?? 0.82, 0.3), 0.95))
        DispatchQueue.global(qos: .userInitiated).async {
            guard let img = UIImage(data: datos), img.size.width > 0, img.size.height > 0 else { call.reject("No se ha podido abrir"); return }
            let escala = min(1, lado / max(img.size.width, img.size.height))
            let tam = CGSize(width: (img.size.width * escala).rounded(), height: (img.size.height * escala).rounded())
            let formato = UIGraphicsImageRendererFormat.default()
            formato.scale = 1
            formato.opaque = true
            let nueva = UIGraphicsImageRenderer(size: tam, format: formato).image { ctx in
                UIColor.white.setFill()
                ctx.fill(CGRect(origin: .zero, size: tam))
                img.draw(in: CGRect(origin: .zero, size: tam))
            }
            guard let jpg = nueva.jpegData(compressionQuality: calidad) else { call.reject("No se ha podido guardar"); return }
            call.resolve(["datos": jpg.base64EncodedString(), "ancho": Int(tam.width), "alto": Int(tam.height)])
        }
    }

    /// (153) «Guardar» en el visor del chat: la foto o el vídeo, a la galería del iPhone (solo pide permiso para añadir)
    @objc func guardarEnFotos(_ call: CAPPluginCall) {
        guard let s = call.getString("url"), let url = URL(string: s), url.scheme == "https" else { call.reject("Sin archivo"); return }
        let validas = ["jpg", "jpeg", "png", "heic", "gif", "webp", "mp4", "mov", "m4v"]
        let ext = (call.getString("ext") ?? "").lowercased()
        guard validas.contains(ext) else { call.reject("Ese archivo no va a Fotos"); return }
        let esVideo = ["mp4", "mov", "m4v"].contains(ext)
        URLSession.shared.downloadTask(with: url) { archivo, respuesta, error in
            guard error == nil, let archivo = archivo, (respuesta as? HTTPURLResponse)?.statusCode == 200 else {
                call.reject("No se ha podido descargar"); return
            }
            let destino = FileManager.default.temporaryDirectory.appendingPathComponent("fbe-guardar-\(UUID().uuidString).\(ext)")
            do { try FileManager.default.moveItem(at: archivo, to: destino) } catch { call.reject("No se ha podido guardar"); return }
            PHPhotoLibrary.requestAuthorization(for: .addOnly) { estado in
                guard estado == .authorized || estado == .limited else {
                    try? FileManager.default.removeItem(at: destino)
                    call.resolve(["ok": false, "permiso": false])
                    return
                }
                PHPhotoLibrary.shared().performChanges({
                    if esVideo {
                        _ = PHAssetChangeRequest.creationRequestForAssetFromVideo(atFileURL: destino)
                    } else {
                        _ = PHAssetChangeRequest.creationRequestForAssetFromImage(atFileURL: destino)
                    }
                }, completionHandler: { ok, _ in
                    try? FileManager.default.removeItem(at: destino)
                    call.resolve(["ok": ok, "permiso": true])
                })
            }
        }.resume()
    }

    /// (1.0.10, F21) «Guardar en Archivos» en el visor del chat y en un PDF: se descarga con su nombre y sale la hoja de Archivos
    /// del iPhone para elegir dónde (GuardarEnArchivos, al final de este archivo). Solo https y nombres sin carpetas.
    @objc func guardarEnArchivos(_ call: CAPPluginCall) {
        guard let s = call.getString("url"), let url = URL(string: s), url.scheme == "https" else { call.reject("Sin archivo"); return }
        let limpio = (call.getString("nombre") ?? "archivo").components(separatedBy: CharacterSet(charactersIn: "/\\:\0")).joined(separator: "-")
        let nombre = String(limpio.prefix(120)).isEmpty ? "archivo" : String(limpio.prefix(120))
        URLSession.shared.downloadTask(with: url) { archivo, respuesta, error in
            guard error == nil, let archivo = archivo, (respuesta as? HTTPURLResponse)?.statusCode == 200 else {
                call.reject("No se ha podido descargar"); return
            }
            let carpeta = FileManager.default.temporaryDirectory.appendingPathComponent("fbe-archivos-\(UUID().uuidString)", isDirectory: true)
            let destino = carpeta.appendingPathComponent(nombre)
            do {
                try FileManager.default.createDirectory(at: carpeta, withIntermediateDirectories: true)
                try FileManager.default.moveItem(at: archivo, to: destino)
            } catch { call.reject("No se ha podido guardar"); return }
            DispatchQueue.main.async { [weak self] in GuardarEnArchivos.abrir(call, archivo: destino, desde: self?.bridge?.viewController) }
        }.resume()
    }

    /// (153) «Escanear un documento» en el chat (EscanerDocumento, al final de este archivo)
    @objc func escanearDocumento(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in EscanerDocumento.abrir(call, desde: self?.bridge?.viewController) }
    }

    // MARK: (1.0.11) el chat más como WhatsApp (Pegatinas.swift)

    /// Qué puede este iPhone: traducir (iOS 17.4), recortar el sujeto de una foto (iOS 17) y si tiene WhatsApp
    @objc func pegatinasPuede(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["traducir": TraducirMensaje.puede, "recortar": RecortarSujeto.puede, "whatsapp": PegatinasWhatsApp.hayWhatsApp]) }
    }

    /// traducirTexto({ texto }): la hoja de traducción del sistema (en el propio iPhone)
    @objc func traducirTexto(_ call: CAPPluginCall) {
        let t = String((call.getString("texto") ?? "").prefix(4000))
        guard !t.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { call.resolve(["ok": false]); return }
        DispatchQueue.main.async { [weak self] in TraducirMensaje.presentar(t, desde: self?.bridge?.viewController) { ok in call.resolve(["ok": ok]) } }
    }

    /// recortarSujeto({ base64 }): { png } (lo de delante, con el fondo transparente) o { error }
    @objc func recortarSujeto(_ call: CAPPluginCall) {
        let b = call.getString("base64") ?? ""
        RecortarSujeto.recortar(b) { png, error in
            if let png { call.resolve(["png": png]) } else { call.resolve(["error": error ?? "No se ha podido recortar"]) }
        }
    }

    /// pegatinasWhatsApp({ paquete }): lo lleva a WhatsApp (que pregunta si quieres añadirlo)
    @objc func pegatinasWhatsApp(_ call: CAPPluginCall) {
        guard let paquete = call.getObject("paquete") as? [String: Any] else { call.resolve(["ok": false, "error": "Falta el paquete"]); return }
        PegatinasWhatsApp.anadir(paquete) { ok, error in
            var r: [String: Any] = ["ok": ok]
            if let error { r["error"] = error }
            call.resolve(r)
        }
    }

    @objc func quitarLlave(_ call: CAPPluginCall) {
        var a = AjustesChat.actual()
        a.llave = nil
        a.url = nil
        a.hasta = nil
        call.resolve(["ok": a.guardar()])
    }

    @objc func pedirValoracion(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let escena = UIApplication.shared.connectedScenes
                .first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene else { call.resolve(["ok": false]); return }
            if #available(iOS 16.0, *) { AppStore.requestReview(in: escena) } else { SKStoreReviewController.requestReview(in: escena) }
            call.resolve(["ok": true])
        }
    }

    @objc func indexar(_ call: CAPPluginCall) {
        let lista = call.getArray("items", JSObject.self) ?? []
        let items: [CSSearchableItem] = lista.prefix(800).compactMap { o in
            guard let id = o["id"] as? String, let titulo = o["titulo"] as? String, let ruta = o["ruta"] as? String,
                  ruta.hasPrefix("#"), ruta.count < 120 else { return nil }
            let a = CSSearchableItemAttributeSet(contentType: UTType.content)
            a.title = titulo
            if let t = o["texto"] as? String, !t.isEmpty { a.contentDescription = String(t.prefix(300)) }
            if let k = o["claves"] as? [String] { a.keywords = Array(k.prefix(12)) }
            // El identificador es la pantalla que abre (SceneDelegate la lee al tocar el resultado)
            return CSSearchableItem(uniqueIdentifier: ruta + "|" + id, domainIdentifier: Self.dominio, attributeSet: a)
        }
        let indice = CSSearchableIndex.default()
        indice.deleteSearchableItems(withDomainIdentifiers: [Self.dominio]) { _ in
            indice.indexSearchableItems(items) { error in
                if let error = error { call.reject(error.localizedDescription); return }
                call.resolve(["indexados": items.count])
            }
        }
    }

    @objc func borrarIndice(_ call: CAPPluginCall) {
        // (también las recetas para la inteligencia visual y Siri, y la que estuviera en pantalla; 1.0.10: y los mensajes)
        AlmacenRecetas.borrar()
        DispatchQueue.main.async { [weak self] in PantallaActual.receta(nil, nombre: nil, en: self?.bridge?.viewController) }
        // (1.0.10, F15) y lo que el iPhone sabe de con quién hablas (las sugerencias de «Compartir»)
        INInteraction.deleteAll(completion: nil)
        CSSearchableIndex.default().deleteSearchableItems(withDomainIdentifiers: [Self.dominio, Self.dominioMensajes]) { _ in call.resolve() }
    }

    /// (1.0.10, F14) indexarMensajes({ conversacion, ruta, items: [{ id, titulo, texto, fecha }] }): los últimos mensajes con
    /// texto de una conversación, en el buscador del iPhone (solo si la persona lo ha encendido; lo decide la web). Se queda en
    /// el iPhone. Cada vez, los de esa conversación se sustituyen enteros (lo eliminado desaparece). Caducan a los 90 días.
    @objc func indexarMensajes(_ call: CAPPluginCall) {
        guard let conv = call.getString("conversacion"), conv.range(of: "^[0-9a-f-]{36}$", options: .regularExpression) != nil,
              let ruta = call.getString("ruta"), ruta == "#mensajes" || ruta == "#mensajes/" + conv else { call.reject("datos"); return }
        let dominio = Self.dominioMensajes + "." + conv
        let iso = ISO8601DateFormatter()
        let isoF = ISO8601DateFormatter()
        isoF.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let caduca = Date().addingTimeInterval(90 * 86400)
        let items: [CSSearchableItem] = (call.getArray("items", JSObject.self) ?? []).prefix(200).compactMap { o in
            guard let id = o["id"] as? String, id.range(of: "^[0-9a-f-]{36}$", options: .regularExpression) != nil,
                  let texto = o["texto"] as? String, !texto.isEmpty else { return nil }
            let a = CSSearchableItemAttributeSet(contentType: UTType.message)
            a.title = String(((o["titulo"] as? String) ?? "FBE Equipo").prefix(60))
            a.contentDescription = String(texto.prefix(300))
            a.textContent = String(texto.prefix(2000))
            if let f = o["fecha"] as? String, let d = isoF.date(from: f) ?? iso.date(from: f) { a.contentCreationDate = d; a.contentModificationDate = d }
            let item = CSSearchableItem(uniqueIdentifier: ruta + "|" + id, domainIdentifier: dominio, attributeSet: a)
            item.expirationDate = caduca
            return item
        }
        let indice = CSSearchableIndex.default()
        indice.deleteSearchableItems(withDomainIdentifiers: [dominio]) { _ in
            guard !items.isEmpty else { call.resolve(["indexados": 0]); return }
            indice.indexSearchableItems(items) { error in
                if let error = error { call.reject(error.localizedDescription); return }
                call.resolve(["indexados": items.count])
            }
        }
    }

    /// (1.0.10, F15) donarConversacion({ conversacion, nombre, foto? }): al enviar un mensaje, se lo cuenta al iPhone (como
    /// hace cualquier app de mensajes) para que sugiera esa conversación en la fila de arriba de «Compartir»; tocarla abre la
    /// extensión FBECompartir con su id. «conversacion»: «coach» (el atleta) o el id del atleta (el coach). Solo el nombre y la
    /// foto de con quién hablas; nunca el texto. Al cerrar sesión se borra todo (borrarIndice).
    @objc func donarConversacion(_ call: CAPPluginCall) {
        guard let conv = call.getString("conversacion")?.lowercased(),
              conv == "coach" || conv.range(of: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", options: .regularExpression) != nil,
              let nombre = call.getString("nombre")?.trimmingCharacters(in: .whitespacesAndNewlines), !nombre.isEmpty else { call.reject("datos"); return }
        let imagen = call.getString("foto").flatMap { Data(base64Encoded: $0) }.flatMap { $0.count <= 200_000 ? INImage(imageData: $0) : nil }
        let persona = INPerson(personHandle: INPersonHandle(value: conv, type: .unknown), nameComponents: nil, displayName: String(nombre.prefix(40)),
                               image: imagen, contactIdentifier: nil, customIdentifier: conv)
        let intento = INSendMessageIntent(recipients: [persona], outgoingMessageType: .outgoingMessageText, content: nil,
                                          speakableGroupName: nil, conversationIdentifier: conv, serviceName: nil, sender: nil, attachments: nil)
        let interaccion = INInteraction(intent: intento, response: nil)
        interaccion.direction = .outgoing
        interaccion.donate { error in call.resolve(["ok": error == nil]) }
    }

    /// (1.0.10, F26) alOido({ si }): mientras suena una nota de voz (lo pide la web al reproducirla y al pararla), el sensor de
    /// proximidad: al acercar el iPhone a la oreja se apaga la pantalla y la nota pasa al auricular; al apartarlo, vuelve al
    /// altavoz. Con auriculares o Bluetooth, nada. En un iPad (sin sensor), nada.
    @objc func alOido(_ call: CAPPluginCall) {
        let si = call.getBool("si") ?? false
        DispatchQueue.main.async { call.resolve(["ok": AlOido.shared.poner(si)]) }
    }

    /// (1.0.10, F24, en pruebas) Las notas de voz con la grabadora del iPhone (si se enciende en Ajustes): siguen grabando con el
    /// móvil bloqueado o en otra app (la app tiene el modo de audio en segundo plano). notaEmpezar({ max }) → { ok } o
    /// { ok: false, motivo: 'pedido' | 'denegado' | 'fallo', permitido? }; notaParar() → { ruta, bytes, seg }. Una llamada u otra
    /// app que coja el micro avisan con el evento «notaCortada». (Los voz* son del dictado, VozFBE.)
    @objc func notaEmpezar(_ call: CAPPluginCall) {
        let max = call.getDouble("max") ?? 0
        VozNativa.shared.alCortar = { [weak self] in self?.notifyListeners("notaCortada", data: [:]) }
        VozNativa.shared.empezar(max: max) { r in call.resolve(r) }
    }
    @objc func notaNivel(_ call: CAPPluginCall) { DispatchQueue.main.async { call.resolve(["n": VozNativa.shared.nivel()]) } }
    @objc func notaPausar(_ call: CAPPluginCall) { DispatchQueue.main.async { call.resolve(["ok": VozNativa.shared.pausar()]) } }
    @objc func notaSeguir(_ call: CAPPluginCall) { DispatchQueue.main.async { call.resolve(["ok": VozNativa.shared.seguir()]) } }
    @objc func notaParar(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let r = VozNativa.shared.parar() else { call.reject("Sin grabación"); return }
            call.resolve(r)
        }
    }
    @objc func notaCancelar(_ call: CAPPluginCall) { DispatchQueue.main.async { VozNativa.shared.cancelar(); call.resolve() } }

    /// (1.0.10, F14) borrarMensajes(): al apagarlo, todos los mensajes fuera del buscador del iPhone
    @objc func borrarMensajes(_ call: CAPPluginCall) {
        CSSearchableIndex.default().deleteSearchableItems(withDomainIdentifiers: [Self.dominioMensajes]) { _ in call.resolve() }
    }

    // MARK: las recetas (Recetas.swift)

    /// recetasVisual({ recetas: [{ s, n, p, k?, g?, i? }] }): las del recetario del equipo, para la inteligencia visual y Siri
    @objc func recetasVisual(_ call: CAPPluginCall) {
        let lista = (call.getArray("recetas") as? [[String: Any]] ?? []).prefix(800).compactMap { o -> RecetaGuardada? in
            guard let s = o["s"] as? String, let n = o["n"] as? String, !s.isEmpty, s.count <= 80, !n.isEmpty else { return nil }
            let num = { (x: Any?) -> Double? in (x as? NSNumber)?.doubleValue }
            let ing = (o["i"] as? [Any])?.compactMap { $0 as? String }.prefix(30).map { String($0.prefix(60)) }
            return RecetaGuardada(s: s, n: String(n.prefix(100)), p: String(((o["p"] as? String) ?? "").prefix(1200)), k: num(o["k"]), g: num(o["g"]), i: ing.map(Array.init))
        }
        AlmacenRecetas.guardar(Array(lista))
        call.resolve(["guardadas": lista.count])
    }

    /// pantallaReceta({ s?, n? }): la receta que se ve (o ninguna), para que el sistema sepa qué hay en pantalla
    @objc func pantallaReceta(_ call: CAPPluginCall) {
        let s = call.getString("s"), n = call.getString("n")
        DispatchQueue.main.async { [weak self] in
            PantallaActual.receta(s, nombre: n, en: self?.bridge?.viewController)
            call.resolve()
        }
    }

    /// (IA del iPhone, tercera tanda) recetasDeFoto({ base64 }) → { recetas: [slug], etiquetas: [en inglés] }: lo que el
    /// iPhone reconoce en la foto (Vision, sin Apple Intelligence) y las recetas guardadas que se le parecen. La foto no sale
    /// del iPhone ni se guarda.
    @objc func recetasDeFoto(_ call: CAPPluginCall) {
        guard let b64 = call.getString("base64"), b64.count <= 12_000_000, let d = Data(base64Encoded: b64), let img = UIImage(data: d)?.cgImage else {
            call.resolve(["recetas": [String](), "etiquetas": [String]()]); return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let etiquetas = AlmacenRecetas.etiquetas(de: img)
            call.resolve(["recetas": AlmacenRecetas.parecidas(etiquetas: etiquetas).map { $0.s }, "etiquetas": Array(etiquetas.prefix(6))])
        }
    }

    /// (IA del iPhone, tercera tanda) leerTextoFoto({ base64 }) → { lineas: [texto] }: el texto de una foto o una captura (una
    /// rutina en Notion, una hoja), de arriba abajo, leído en el iPhone (el mismo lector que las etiquetas)
    @objc func leerTextoFoto(_ call: CAPPluginCall) {
        guard let b64 = call.getString("base64"), b64.count <= 12_000_000, let d = Data(base64Encoded: b64), let img = UIImage(data: d)?.cgImage else {
            call.resolve(["lineas": [String]()]); return
        }
        ComidaNativa.lineas(de: img) { l in call.resolve(["lineas": l]) }
    }

    /// (tanda de diciembre) accesosRapidos({ items: [{ id, titulo, subtitulo?, icono, url }] }): lo que sale al mantener
    /// pulsado el icono de la app. Solo direcciones de la propia app (fbeequipo://); como mucho cuatro; vacío, ninguno.
    /// (tanda de diciembre) leerEnVoz({ titulo, de, partes: [{ titulo, texto }], desde? }): lo lee la voz del iPhone, parte a
    /// parte, también con la pantalla bloqueada (con sus mandos en la pantalla de bloqueo). Avisa con el evento «lectura».
    @objc func leerEnVoz(_ call: CAPPluginCall) {
        let partes: [(String, String)] = (call.getArray("partes") as? [[String: Any]] ?? []).map { ((($0["titulo"] as? String) ?? ""), (($0["texto"] as? String) ?? "")) }
        guard partes.contains(where: { !$0.1.isEmpty }) else { call.reject("Sin texto"); return }
        let titulo = call.getString("titulo") ?? "", de = call.getString("de") ?? "", desde = call.getInt("desde") ?? 0
        DispatchQueue.main.async {
            LecturaFBE.shared.leer(titulo: titulo, de: de, partes: partes, desde: desde)
            call.resolve(["total": min(partes.count, 80)])
        }
    }
    /// lecturaMando({ accion: "pausa" | "seguir" | "siguiente" | "anterior" | "parar" })
    @objc func lecturaMando(_ call: CAPPluginCall) {
        let a = call.getString("accion") ?? ""
        DispatchQueue.main.async {
            let l = LecturaFBE.shared
            switch a {
            case "pausa": l.pausar()
            case "seguir": l.seguir()
            case "siguiente": l.siguiente()
            case "anterior": l.anterior()
            default: l.parar()
            }
            call.resolve(["leyendo": l.leyendo, "pausa": l.enPausa, "parte": l.actual])
        }
    }
    @objc func lecturaEstado(_ call: CAPPluginCall) {
        DispatchQueue.main.async { let l = LecturaFBE.shared; call.resolve(["leyendo": l.leyendo, "pausa": l.enPausa, "parte": l.actual]) }
    }

    /// (tanda de diciembre) subidaTrozo({ id, b64, primero }): el archivo, a trozos (en base64) desde la web
    @objc func subidaTrozo(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), !id.isEmpty, let b = call.getString("b64"), let datos = Data(base64Encoded: b) else { call.reject("Trozo no válido"); return }
        do { try SubidasFondo.shared.anadirTrozo(id: id, datos: datos, primero: call.getBool("primero") ?? false); call.resolve() }
        catch { call.reject(error.localizedDescription) }
    }
    /// subirFondo({ id, url, tipo, ext, apikey, comprimir }): la subida firmada de Supabase, en segundo plano. Avisa con «subida»
    @objc func subirFondo(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let u = call.getString("url"), let url = URL(string: u), url.scheme == "https" else { call.reject("Dirección no válida"); return }
        SubidasFondo.shared.subir(id: id, url: url, tipo: call.getString("tipo") ?? "application/octet-stream", ext: call.getString("ext") ?? "mov",
                                  apikey: call.getString("apikey") ?? "", comprimir: call.getBool("comprimir") ?? false) { ok, motivo in
            if ok { call.resolve(["empezada": true]) } else { call.reject(motivo ?? "No se ha podido empezar la subida") }
        }
    }
    @objc func subidaCancelar(_ call: CAPPluginCall) {
        if let id = call.getString("id") { SubidasFondo.shared.cancelar(id: id) }
        call.resolve()
    }
    @objc func subidaEstado(_ call: CAPPluginCall) {
        call.resolve(SubidasFondo.shared.estado(id: call.getString("id") ?? "") ?? ["estado": "nada"])
    }
    /// subidaArchivo({ id, ruta }): un vídeo que ya está en el iPhone (de la cámara nativa) va a la subida sin pasar a trozos
    @objc func subidaArchivo(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), !id.isEmpty, let u = CamaraNativa.valida(call.getString("ruta") ?? "") else { call.reject("Archivo no válido"); return }
        do { try SubidasFondo.shared.usarArchivo(id: id, desde: u); call.resolve() } catch { call.reject(error.localizedDescription) }
    }

    // MARK: «Bloquear con Face ID» (Bloqueo.swift)

    /// { activo, tras (segundos), tipo: "faceID" | "touchID" | "opticID" | "codigo" | "no" }
    @objc func bloqueoEstado(_ call: CAPPluginCall) {
        call.resolve(["activo": BloqueoApp.shared.activo, "tras": BloqueoApp.shared.tras, "tipo": BloqueoApp.tipo()])
    }
    /// bloqueoPoner({ activo, tras }): para activarlo (o cambiar el rato) se pide Face ID una vez -> { activo, tras }
    @objc func bloqueoPoner(_ call: CAPPluginCall) {
        let activo = call.getBool("activo") ?? false
        let tras = call.getInt("tras")
        guard activo else {
            BloqueoApp.shared.poner(activo: false, tras: tras)
            call.resolve(["activo": false, "tras": BloqueoApp.shared.tras]); return
        }
        BloqueoApp.comprobar(motivo: "Activar el bloqueo de FBE Equipo") { ok in
            if ok { BloqueoApp.shared.poner(activo: true, tras: tras) }
            call.resolve(["activo": BloqueoApp.shared.activo, "tras": BloqueoApp.shared.tras, "cancelado": !ok])
        }
    }

    // MARK: los puntos del cuerpo (Pose.swift)

    /// poseImagen({ base64 }) -> { puntos: [[x, y, visibilidad] × 33] } o { puntos: null } si no se ve a nadie
    @objc func poseImagen(_ call: CAPPluginCall) {
        guard let img = PoseNativa.imagen(base64: call.getString("base64") ?? "") else { call.resolve(["puntos": NSNull()]); return }
        DispatchQueue.global(qos: .userInitiated).async {
            if let p = PoseNativa.puntos(de: img) { call.resolve(["puntos": p]) } else { call.resolve(["puntos": NSNull()]) }
        }
    }

    // MARK: la cámara (Camara.swift)

    /// { fps: lo más que da la cámara de atrás, bloqueada: si hay cámara en la pantalla bloqueada (iOS 18) }
    @objc func camaraCapacidad(_ call: CAPPluginCall) {
        DispatchQueue.global(qos: .userInitiated).async { call.resolve(CamaraNativa.capacidad()) }
    }
    /// camaraGrabar({ fps, cuenta, parar, trasera, titulo }) -> { ruta, fps, segundos, ancho, alto, bytes } o { cancelado: true }
    @objc func camaraGrabar(_ call: CAPPluginCall) {
        var o = GrabadoraVideo.Opciones()
        o.fps = max(30, min(240, call.getInt("fps") ?? 240))
        o.cuenta = max(0, min(10, call.getInt("cuenta") ?? 0))
        o.maximo = 45
        o.parar = max(0, min(o.maximo, call.getInt("parar") ?? 0))
        o.trasera = call.getBool("trasera") ?? true
        o.titulo = call.getString("titulo").map { String($0.prefix(60)) }
        Task { @MainActor in
            guard let vc = self.bridge?.viewController else { call.resolve(["cancelado": true]); return }
            CamaraNativa.grabar(desde: vc, opciones: o) { r in
                if let r { call.resolve(CamaraNativa.describir(r)) } else { call.resolve(["cancelado": true]) }
            }
        }
    }
    /// camaraRecortar({ ruta, inicio, fin }) -> { ruta, bytes } (sin volver a comprimir)
    @objc func camaraRecortar(_ call: CAPPluginCall) {
        guard let u = CamaraNativa.valida(call.getString("ruta") ?? "") else { call.reject("Archivo no válido"); return }
        CamaraNativa.recortar(u, inicio: call.getDouble("inicio") ?? 0, fin: call.getDouble("fin") ?? 0) { r in
            if let r { call.resolve(["ruta": r.path, "bytes": CamaraNativa.tamano(r)]) } else { call.reject("No se ha podido recortar") }
        }
    }
    /// Los vídeos de la pantalla bloqueada que esperan: { lista: [{ ruta, bytes, t, fps, segundos, marca, ejercicio, serie, ejercicioId, sesionEjercicioId }] }
    @objc func camaraBloqueada(_ call: CAPPluginCall) {
        Task { call.resolve(["lista": await CamaraNativa.recoger()]) }
    }
    @objc func camaraBorrar(_ call: CAPPluginCall) {
        CamaraNativa.borrar(call.getString("ruta") ?? "")
        call.resolve()
    }
    /// camaraContexto({ ejercicio, serie, marca, ejercicioId, sesionEjercicioId }) o camaraContexto({}) para quitarlo
    @objc func camaraContexto(_ call: CAPPluginCall) {
        var d: [String: Any] = [:]
        for k in ["ejercicio", "serie", "marca", "ejercicioId", "sesionEjercicioId"] { if let v = call.getString(k), !v.isEmpty { d[k] = v } }
        if let f = call.getInt("fps") { d["fps"] = f }
        let quitar = d["ejercicio"] == nil
        Task { await CamaraNativa.contexto(quitar ? nil : d); call.resolve() }
    }

    @objc func accesosRapidos(_ call: CAPPluginCall) {
        let items: [UIApplicationShortcutItem] = (call.getArray("items") as? [[String: Any]] ?? []).prefix(4).compactMap { o in
            guard let id = o["id"] as? String, let titulo = o["titulo"] as? String, !titulo.isEmpty,
                  let url = o["url"] as? String, url.hasPrefix("fbeequipo://") else { return nil }
            let icono = (o["icono"] as? String).map { UIApplicationShortcutIcon(systemImageName: $0) }
            return UIApplicationShortcutItem(type: "fbe.\(id)", localizedTitle: String(titulo.prefix(40)),
                                             localizedSubtitle: (o["subtitulo"] as? String).map { String($0.prefix(60)) },
                                             icon: icono, userInfo: ["url": url as NSString])
        }
        DispatchQueue.main.async {
            UIApplication.shared.shortcutItems = items
            call.resolve(["puestos": items.count])
        }
    }

    // MARK: la comida (Comida.swift)

    /// Qué se puede en este iPhone: el escáner de códigos, el de etiquetas y Apple Intelligence ("si", "no", "apagado", "preparando")
    @objc func comidaEstado(_ call: CAPPluginCall) {
        Task { @MainActor in
            call.resolve(["codigo": ComidaNativa.escanerDisponible, "etiqueta": ComidaNativa.documentosDisponible, "ia": ComidaNativa.estadoIA()])
        }
    }
    @objc func escanearCodigo(_ call: CAPPluginCall) {
        Task { @MainActor in
            guard let vc = self.bridge?.viewController else { call.resolve(["codigo": NSNull()]); return }
            ComidaNativa.escanearCodigo(desde: vc) { c in call.resolve(["codigo": c ?? NSNull()]) }
        }
    }
    @objc func leerEtiqueta(_ call: CAPPluginCall) {
        Task { @MainActor in
            guard let vc = self.bridge?.viewController else { call.resolve(["cancelado": true]); return }
            ComidaNativa.leerEtiqueta(desde: vc) { l in
                if let l { call.resolve(["lineas": l]) } else { call.resolve(["cancelado": true]) }
            }
        }
    }
    @objc func entenderComida(_ call: CAPPluginCall) {
        let texto = call.getString("texto") ?? ""
        Task {
            if let a = await ComidaNativa.entender(texto) { call.resolve(["alimentos": a]) } else { call.resolve(["alimentos": NSNull()]) }
        }
    }

    // MARK: la IA del iPhone (IA.swift). Lo que se va oyendo llega como evento «vozParcial» ({ texto })

    /// { modelo: "si"|"no"|"apagado"|"preparando", fotos: Bool, voz: "si"|"permiso"|"denegado"|"no" }
    @objc func iaEstado(_ call: CAPPluginCall) {
        let idioma = call.getString("idioma") ?? "es-ES"
        call.resolve(["modelo": IANativa.modelo(), "fotos": IANativa.fotos, "voz": VozFBE.estado(idioma)])
    }
    /// { instrucciones, texto, tope? } → { texto } (null si no se puede)
    @objc func iaResponder(_ call: CAPPluginCall) {
        let ins = String((call.getString("instrucciones") ?? "").prefix(6000))
        let texto = String((call.getString("texto") ?? "").prefix(16000))
        let tope = min(max(call.getInt("tope") ?? 300, 16), 1000)
        Task {
            let r = await IANativa.responder(instrucciones: ins, texto: texto, tope: tope)
            call.resolve(["texto": r ?? NSNull()])
        }
    }
    /// { instrucciones, texto, base64 (JPEG o PNG), tope? } → { texto } (null si no se puede: sin iOS 27, sin modelo…)
    @objc func iaImagen(_ call: CAPPluginCall) {
        let ins = String((call.getString("instrucciones") ?? "").prefix(6000))
        let texto = String((call.getString("texto") ?? "").prefix(4000))
        let tope = min(max(call.getInt("tope") ?? 300, 16), 1000)
        guard let b = call.getString("base64"), b.count < 12_000_000, let d = Data(base64Encoded: b), let img = UIImage(data: d) else {
            call.resolve(["texto": NSNull()]); return
        }
        Task {
            let r = await IANativa.responder(instrucciones: ins, texto: texto, imagen: img, tope: tope)
            call.resolve(["texto": r ?? NSNull()])
        }
    }
    @objc func vozPermiso(_ call: CAPPluginCall) {
        VozFBE.pedirPermisos(idioma: call.getString("idioma") ?? "es-ES") { e in call.resolve(["voz": e]) }
    }
    /// { idioma?, maxSeg? } → { texto, motivo } (texto null si no se ha oído nada)
    @objc func vozEscuchar(_ call: CAPPluginCall) {
        VozFBE.shared.escuchar(idioma: call.getString("idioma") ?? "es-ES", maxSeg: call.getDouble("maxSeg") ?? 20, pausa: call.getDouble("pausa") ?? 1.6) { t, m in
            call.resolve(["texto": t ?? NSNull(), "motivo": m ?? NSNull()])
        }
    }
    @objc func vozParar(_ call: CAPPluginCall) {
        VozFBE.shared.parar()
        call.resolve()
    }
    /// { base64, ext, idioma? } → { texto, motivo }
    @objc func vozTranscribir(_ call: CAPPluginCall) {
        guard let b = call.getString("base64"), b.count < 16_000_000, let d = Data(base64Encoded: b) else {
            call.resolve(["texto": NSNull(), "motivo": "formato"]); return
        }
        VozFBE.transcribir(datos: d, ext: call.getString("ext") ?? "m4a", idioma: call.getString("idioma") ?? "es-ES") { t, trozos, m in
            call.resolve(["texto": t.map { $0 as Any } ?? NSNull(), "motivo": m.map { $0 as Any } ?? NSNull(), "trozos": trozos.map { ["t": $0.t, "s": $0.s, "d": $0.d] }])
        }
    }
    /// (1.0.12) ejerciciosSiri({ ejercicios: [{ s, n, m?, f?, e?, c?, u?, us?, p? }] }): sus ejercicios (EjercicioGuardado), del más
    /// hecho al menos. Se quedan en este iPhone; al cerrar sesión se borran (AlmacenWidgets.borrarTodo)
    @objc func ejerciciosSiri(_ call: CAPPluginCall) {
        guard let l = call.getArray("ejercicios"), JSONSerialization.isValidJSONObject(l), let j = try? JSONSerialization.data(withJSONObject: l), AlmacenEjercicios.guardar(j) else {
            call.resolve(["ok": false]); return
        }
        WidgetCenter.shared.reloadTimelines(ofKind: "fbe.ejercicio")
        if #available(iOS 17.0, *) { AtajosFBE.updateAppShortcutParameters() }
        call.resolve(["ok": true])
    }
    /// (1.0.12) barraCristal({ consulta }) → { ok }: si se puede. barraCristal({ ver, items: [{ id, t, i, n }], activa, color, oscuro })
    @objc func barraCristal(_ call: CAPPluginCall) {
        guard #available(iOS 26.0, *) else { call.resolve(["ok": false]); return }
        if call.getBool("consulta") == true { call.resolve(["ok": true]); return }
        let ver = call.getBool("ver") ?? false
        let l = (call.getArray("items") ?? []).compactMap { $0 as? [String: Any] }.map {
            BarraCristal.Pieza(id: $0["id"] as? String ?? "", titulo: $0["t"] as? String ?? "", icono: $0["i"] as? String ?? "", numero: $0["n"] as? String ?? "")
        }
        let activa = call.getString("activa"), color = call.getString("color").flatMap { Self.colorDe($0) }, oscuro = call.getBool("oscuro") ?? false
        DispatchQueue.main.async { [weak self] in
            let b = BarraCristal.shared
            if b.alTocar == nil { b.alTocar = { [weak self] id in self?.notifyListeners("barraToca", data: ["id": id]) } }
            if ver, !l.isEmpty, let v = self?.bridge?.viewController?.view { b.poner(en: v, piezas: l, activa: activa, color: color, oscuro: oscuro) }
            b.ver(ver && !l.isEmpty)
            call.resolve(["ok": true])
        }
    }
    /// (1.0.13) cristalPiezas({ consulta }) → { ok }: si se puede. cristalPiezas({ descanso, pie }): cada una con lo que dice y dónde
    /// está (PastillaDescanso.Datos y PieEnfoque.Datos, en Cristal.swift), o sin ella para quitarla
    @objc func cristalPiezas(_ call: CAPPluginCall) {
        guard #available(iOS 26.0, *) else { call.resolve(["ok": false]); return }
        if call.getBool("consulta") == true { call.resolve(["ok": true]); return }
        let descanso = call.getObject("descanso"), pie = call.getObject("pie")
        DispatchQueue.main.async { [weak self] in
            let c = PiezasCristal.shared
            if c.alTocar == nil { c.alTocar = { [weak self] id in self?.notifyListeners("cristalToca", data: ["id": id]) } }
            if let v = self?.bridge?.viewController?.view { c.poner(en: v, descanso: descanso, pie: pie) }
            call.resolve(["ok": true])
        }
    }
    /// (1.0.13) ubicacion() → { lat, lon }. Sin permiso, falla con el código «permiso»; si no se sabe, con «sin-sitio»
    @objc func ubicacion(_ call: CAPPluginCall) {
        DispatchQueue.main.async { Ubicacion.shared.pedir(call) }
    }
    private static func colorDe(_ hex: String) -> UIColor? {
        guard hex.count == 7, hex.hasPrefix("#"), let n = UInt32(hex.dropFirst(), radix: 16) else { return nil }
        return UIColor(red: CGFloat((n >> 16) & 255) / 255, green: CGFloat((n >> 8) & 255) / 255, blue: CGFloat(n & 255) / 255, alpha: 1)
    }
    /// (1.0.12) Los subtítulos de un vídeo, hechos en el iPhone: { url, idioma? } → { trozos: [{ t, s, d }], motivo }
    @objc func vozSubtitular(_ call: CAPPluginCall) {
        guard let u = call.getString("url").flatMap({ URL(string: $0) }), u.scheme == "https" || u.isFileURL else {
            call.resolve(["trozos": [Any](), "motivo": "formato"]); return
        }
        VozFBE.subtitular(video: u, idioma: call.getString("idioma") ?? "es-ES") { trozos, m in
            call.resolve(["trozos": trozos.map { ["t": $0.t, "s": $0.s, "d": $0.d] }, "motivo": m.map { $0 as Any } ?? NSNull()])
        }
    }

    // MARK: el pulso de una banda de pecho (Pulso.swift). Llega como eventos «pulso» ({ bpm, nombre }) y «pulsoEstado»

    @objc func pulsoBuscar(_ call: CAPPluginCall) {
        PulsoBLE.shared.buscar { lista in call.resolve(["bandas": lista]) }
    }
    @objc func pulsoConectar(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { call.resolve(["ok": false]); return }
        PulsoBLE.shared.conectar(id: id)
        call.resolve(["ok": true])
    }
    @objc func pulsoUltima(_ call: CAPPluginCall) {
        call.resolve(["ok": PulsoBLE.shared.conectarUltima()])
    }
    @objc func pulsoSoltar(_ call: CAPPluginCall) {
        PulsoBLE.shared.soltar(olvidar: call.getBool("olvidar") ?? false)
        call.resolve()
    }

    // MARK: subir con la app de fondo
    // (mejoras nativas) Mientras sube un vídeo o una foto, si se bloquea el móvil o se cambia de app, iOS deja a la app un
    // rato más (unos segundos, lo que dé el sistema) para que termine; si aun así se corta, la subida sigue por donde iba al
    // volver (TUS, datos/backend-supabase.js)

    private var tareas: [Int: UIBackgroundTaskIdentifier] = [:]
    @objc func fondoEmpezar(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            var id = UIBackgroundTaskIdentifier.invalid
            id = UIApplication.shared.beginBackgroundTask(withName: "Subida") { [weak self] in
                self?.tareas.removeValue(forKey: id.rawValue)
                UIApplication.shared.endBackgroundTask(id)
            }
            if id != .invalid { self.tareas[id.rawValue] = id }
            call.resolve(["id": id == .invalid ? NSNull() : id.rawValue])
        }
    }
    @objc func fondoTerminar(_ call: CAPPluginCall) {
        let n = call.getInt("id") ?? -1
        DispatchQueue.main.async {
            if let id = self.tareas.removeValue(forKey: n) { UIApplication.shared.endBackgroundTask(id) }
            call.resolve()
        }
    }

    // MARK: el final del descanso como una alarma (Alarma.swift)

    @objc func alarmaEstado(_ call: CAPPluginCall) {
        call.resolve(["estado": AlarmaDescanso.estado()])
    }
    @objc func alarmaPedir(_ call: CAPPluginCall) {
        Task { call.resolve(["estado": await AlarmaDescanso.pedir()]) }
    }
    /// fin: cuándo acaba el descanso (ms); titulo: lo que dice la alarma
    @objc func alarmaProgramar(_ call: CAPPluginCall) {
        let fin = call.getDouble("fin") ?? 0
        let titulo = String((call.getString("titulo") ?? "¡Vamos! Descanso terminado").prefix(60))
        let segundos = fin / 1000 - Date().timeIntervalSince1970
        Task { call.resolve(["ok": await AlarmaDescanso.programar(segundos: segundos, titulo: titulo)]) }
    }
    @objc func alarmaCancelar(_ call: CAPPluginCall) {
        AlarmaDescanso.cancelar()
        call.resolve()
    }

    /// De un resultado del buscador a la dirección que entiende la web (ui/widgets-app.js, pantallaDeEnlace)
    static func enlaceDeBusqueda(_ identificador: String) -> URL? {
        let partes = identificador.split(separator: "|", maxSplits: 1).map(String.init)
        let ruta = partes.first ?? ""
        guard ruta.hasPrefix("#") else { return nil }
        // (1.0.10, F14) un mensaje del chat: a su conversación y a ese mensaje (lo recoge la web: widgets-app.js, ir/mensaje)
        let uuid = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$"
        if ruta.hasPrefix("#mensajes"), partes.count == 2, partes[1].range(of: uuid, options: .regularExpression) != nil {
            let atleta = ruta.hasPrefix("#mensajes/") ? String(ruta.dropFirst("#mensajes/".count)) : ""
            if atleta.isEmpty { return URL(string: "fbeequipo://ir/mensaje/" + partes[1]) }
            if atleta.range(of: uuid, options: .regularExpression) != nil { return URL(string: "fbeequipo://ir/mensaje/" + atleta + "/" + partes[1]) }
        }
        let limpia = ruta.dropFirst().addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? ""
        return URL(string: "fbeequipo://ir/\(limpia)")
    }

    /// Abre la app en una dirección (la recibe la web con appUrlOpen, que Capacitor guarda si aún no está escuchando).
    /// Con la app recién abierta (Siri, el buscador), lo que llega antes de que exista Capacitor espera a que exista.
    private static var listo = false
    private static var pendientes: [URL] = []
    static func abrir(_ url: URL) {
        DispatchQueue.main.async {
            guard listo else { pendientes.append(url); return }
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
        }
    }

    override public func load() {
        // (16/12/2026) las compras que empiezan en el App Store (Compras.swift), desde el arranque
        escucharTienda()
        PulsoBLE.shared.alPulso = { [weak self] bpm, nombre in self?.notifyListeners("pulso", data: ["bpm": bpm, "nombre": nombre]) }
        PulsoBLE.shared.alEstado = { [weak self] e in self?.notifyListeners("pulsoEstado", data: ["estado": e]) }
        // (Apple Watch) el pulso que mide el reloj durante el entreno llega igual que el de una banda (RelojPuente)
        RelojPuente.shared.alPulso = { [weak self] bpm in self?.notifyListeners("pulso", data: ["bpm": bpm, "nombre": "Apple Watch"]) }
        RelojPuente.shared.alPulsoSalud = { [weak self] bpm in self?.notifyListeners("pulso", data: ["bpm": bpm, "nombre": "Salud"]) }
        RelojPuente.shared.activar()
        VozFBE.shared.alParcial = { [weak self] t in self?.notifyListeners("vozParcial", data: ["texto": t]) }
        // (tanda de diciembre) cómo va la lectura en voz alta (también cuando se manda desde la pantalla de bloqueo)
        LecturaFBE.shared.alEstado = { [weak self] e, i, n in self?.notifyListeners("lectura", data: ["estado": e, "parte": i, "total": n]) }
        // (tanda de diciembre) cómo van las subidas en segundo plano (la de un vídeo que acaba con la app dormida llega al volver)
        SubidasFondo.shared.alCambiar = { [weak self] e in self?.notifyListeners("subida", data: e, retainUntilConsumed: (e["estado"] as? String) != "subiendo") }
        SubidasFondo.shared.activar()
        // (FBE Esencial) las renovaciones y las compras que estaban pendientes llegan aunque nadie esté comprando
        escucharCompras()
        DispatchQueue.main.async {
            FbeAppPlugin.listo = true
            let p = FbeAppPlugin.pendientes
            FbeAppPlugin.pendientes = []
            for u in p { _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: u, options: [:]) }
        }
    }
}

/// (mensajes con la app oficial, 153) «Escanear un documento» en el chat (una analítica, un informe): la cámara de documentos del
/// iPhone (bordes rectos, sin sombras) y sus páginas, en un PDF A4 que la web añade como cualquier PDF. No se envía hasta que lo
/// envías tú. Hasta 30 páginas; cada una, reducida a 1654 px de lado (A4 a 200 ppp) y en JPEG, para que el PDF no pese de más.
final class EscanerDocumento: NSObject, VNDocumentCameraViewControllerDelegate {
    private static var activo: EscanerDocumento?
    private let call: CAPPluginCall

    init(_ call: CAPPluginCall) {
        self.call = call
    }

    static func abrir(_ call: CAPPluginCall, desde vc: UIViewController?) {
        guard VNDocumentCameraViewController.isSupported, let vc = vc else { call.resolve(["ok": false, "motivo": "no"]); return }
        let e = EscanerDocumento(call)
        activo = e
        let camara = VNDocumentCameraViewController()
        camara.delegate = e
        vc.present(camara, animated: true)
    }

    func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFinishWith scan: VNDocumentCameraScan) {
        let paginas = (0..<min(scan.pageCount, 30)).map { scan.imageOfPage(at: $0) }
        controller.dismiss(animated: true)
        DispatchQueue.global(qos: .userInitiated).async {
            let f = DateFormatter()
            f.dateFormat = "yyyyMMdd-HHmm"
            let nombre = "Documento-\(f.string(from: Date())).pdf"
            let destino = FbeAppPlugin.carpetaCompartidos.appendingPathComponent("\(UUID().uuidString).pdf")
            let a4 = CGRect(x: 0, y: 0, width: 595, height: 842)
            do {
                try UIGraphicsPDFRenderer(bounds: a4).writePDF(to: destino) { ctx in
                    for original in paginas {
                        let img = EscanerDocumento.reducida(original)
                        ctx.beginPage()
                        let s = min(a4.width / img.size.width, a4.height / img.size.height)
                        let w = img.size.width * s, h = img.size.height * s
                        img.draw(in: CGRect(x: (a4.width - w) / 2, y: (a4.height - h) / 2, width: w, height: h))
                    }
                }
            } catch {
                self.acabar(["ok": false, "motivo": "error"])
                return
            }
            let bytes = (try? destino.resourceValues(forKeys: [.fileSizeKey]))?.fileSize ?? 0
            self.acabar(["ok": true, "ruta": destino.path, "nombre": nombre, "bytes": bytes, "paginas": paginas.count])
        }
    }

    func documentCameraViewControllerDidCancel(_ controller: VNDocumentCameraViewController) {
        controller.dismiss(animated: true)
        acabar(["ok": false, "motivo": "cancelado"])
    }

    func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFailWithError error: Error) {
        controller.dismiss(animated: true)
        acabar(["ok": false, "motivo": "error"])
    }

    private func acabar(_ r: [String: Any]) {
        call.resolve(r)
        DispatchQueue.main.async { EscanerDocumento.activo = nil }
    }

    /// La página, a 1654 px de lado como mucho y en JPEG (lo que se mete en el PDF)
    static func reducida(_ img: UIImage) -> UIImage {
        let lado: CGFloat = 1654
        let escala = min(1, lado / max(img.size.width, img.size.height, 1))
        let tam = CGSize(width: (img.size.width * escala).rounded(), height: (img.size.height * escala).rounded())
        let formato = UIGraphicsImageRendererFormat.default()
        formato.scale = 1
        formato.opaque = true
        let nueva = UIGraphicsImageRenderer(size: tam, format: formato).image { _ in img.draw(in: CGRect(origin: .zero, size: tam)) }
        if let d = nueva.jpegData(compressionQuality: 0.72), let j = UIImage(data: d) { return j }
        return nueva
    }
}


/// (1.0.10, F21) La hoja «Guardar en Archivos» del iPhone (UIDocumentPickerViewController para exportar una copia). Resuelve
/// { ok: true } al guardar y { ok: false, cancelado: true } si se cierra; la copia temporal se borra siempre.
final class GuardarEnArchivos: NSObject, UIDocumentPickerDelegate {
    private static var activo: GuardarEnArchivos?
    private let call: CAPPluginCall
    private let archivo: URL

    init(_ call: CAPPluginCall, archivo: URL) {
        self.call = call
        self.archivo = archivo
    }

    static func abrir(_ call: CAPPluginCall, archivo: URL, desde vc: UIViewController?) {
        guard let vc = vc else { try? FileManager.default.removeItem(at: archivo.deletingLastPathComponent()); call.resolve(["ok": false]); return }
        let g = GuardarEnArchivos(call, archivo: archivo)
        activo = g
        let hoja = UIDocumentPickerViewController(forExporting: [archivo], asCopy: true)
        hoja.delegate = g
        vc.present(hoja, animated: true)
    }

    private func acabar(_ r: [String: Any]) {
        try? FileManager.default.removeItem(at: archivo.deletingLastPathComponent())
        call.resolve(r)
        GuardarEnArchivos.activo = nil
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) { acabar(["ok": true]) }
    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { acabar(["ok": false, "cancelado": true]) }
}

/// (1.0.10, F26) Las notas de voz, al oído: con el sensor de proximidad, del altavoz al auricular y vuelta (FbeAppPlugin.alOido).
/// Guarda cómo estaba la sesión de audio y la deja igual al apartar el iPhone o al acabar la nota. Solo en el hilo principal.
final class AlOido: NSObject {
    static let shared = AlOido()
    private var activo = false
    private var antes: (AVAudioSession.Category, AVAudioSession.Mode, AVAudioSession.CategoryOptions)?

    /// true si el sensor está encendido
    func poner(_ si: Bool) -> Bool {
        let d = UIDevice.current
        if si == activo { return activo }
        if si {
            d.isProximityMonitoringEnabled = true
            guard d.isProximityMonitoringEnabled else { return false }
            activo = true
            NotificationCenter.default.addObserver(self, selector: #selector(cambia), name: UIDevice.proximityStateDidChangeNotification, object: nil)
        } else {
            activo = false
            NotificationCenter.default.removeObserver(self, name: UIDevice.proximityStateDidChangeNotification, object: nil)
            altavoz()
            d.isProximityMonitoringEnabled = false
        }
        return activo
    }

    @objc private func cambia() {
        if UIDevice.current.proximityState { auricular() } else { altavoz() }
    }

    private func auricular() {
        let s = AVAudioSession.sharedInstance()
        // (con auriculares, Bluetooth o AirPlay, se queda donde está)
        guard antes == nil, s.currentRoute.outputs.contains(where: { $0.portType == .builtInSpeaker }) else { return }
        antes = (s.category, s.mode, s.categoryOptions)
        do {
            try s.setCategory(.playAndRecord, mode: .default, options: [.allowBluetoothA2DP])
            try s.overrideOutputAudioPort(.none)
        } catch {
            altavoz()
        }
    }

    private func altavoz() {
        guard let a = antes else { return }
        antes = nil
        let s = AVAudioSession.sharedInstance()
        try? s.setCategory(a.0, mode: a.1, options: a.2)
    }
}

/// (1.0.10, F24, en pruebas) La grabadora de notas de voz del iPhone (AVAudioRecorder: AAC en .m4a, 32 kb/s, mono). Sigue
/// grabando con el móvil bloqueado. Deja la sesión de audio como estaba al acabar. Solo en el hilo principal.
final class VozNativa: NSObject, AVAudioRecorderDelegate {
    static let shared = VozNativa()
    var alCortar: (() -> Void)?
    private var grabadora: AVAudioRecorder?
    private var antes: (AVAudioSession.Category, AVAudioSession.Mode, AVAudioSession.CategoryOptions)?
    private var url: URL?

    func empezar(max: Double, listo: @escaping ([String: Any]) -> Void) {
        let s = AVAudioSession.sharedInstance()
        switch s.recordPermission {
        case .undetermined:
            // (la primera vez, el aviso del sistema: se graba al volver a tocar el micro, como en la web)
            s.requestRecordPermission { si in DispatchQueue.main.async { listo(["ok": false, "motivo": "pedido", "permitido": si]) } }
            return
        case .denied:
            DispatchQueue.main.async { listo(["ok": false, "motivo": "denegado"]) }
            return
        default: break
        }
        DispatchQueue.main.async { listo(self.arrancar(max: max)) }
    }

    private func arrancar(max: Double) -> [String: Any] {
        cancelar()
        let s = AVAudioSession.sharedInstance()
        antes = (s.category, s.mode, s.categoryOptions)
        let destino = FileManager.default.temporaryDirectory.appendingPathComponent("nota-\(UUID().uuidString).m4a")
        let ajustes: [String: Any] = [AVFormatIDKey: Int(kAudioFormatMPEG4AAC), AVSampleRateKey: 44_100, AVNumberOfChannelsKey: 1,
                                      AVEncoderBitRateKey: 32_000, AVEncoderAudioQualityKey: AVAudioQuality.medium.rawValue]
        do {
            try s.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetooth])
            try s.setActive(true)
            let g = try AVAudioRecorder(url: destino, settings: ajustes)
            g.delegate = self
            g.isMeteringEnabled = true
            let ok = max > 0 ? g.record(forDuration: max) : g.record()
            guard ok else { throw NSError(domain: "voz", code: 1) }
            grabadora = g
            url = destino
            NotificationCenter.default.addObserver(self, selector: #selector(interrumpida(_:)), name: AVAudioSession.interruptionNotification, object: s)
            return ["ok": true]
        } catch {
            restaurar()
            try? FileManager.default.removeItem(at: destino)
            return ["ok": false, "motivo": "fallo"]
        }
    }

    /// De 0 a 1 (como la onda de la web: la amplitud, por tres)
    func nivel() -> Double {
        guard let g = grabadora, g.isRecording else { return 0 }
        g.updateMeters()
        let db = Double(g.averagePower(forChannel: 0))
        return Swift.min(1, pow(10, db / 20) * 3)
    }

    func pausar() -> Bool { guard let g = grabadora, g.isRecording else { return false }; g.pause(); return true }
    func seguir() -> Bool { guard let g = grabadora, !g.isRecording else { return false }; return g.record() }

    func parar() -> [String: Any]? {
        guard let g = grabadora, let u = url else { return nil }
        let seg = g.currentTime
        g.stop()
        grabadora = nil
        url = nil
        NotificationCenter.default.removeObserver(self, name: AVAudioSession.interruptionNotification, object: nil)
        restaurar()
        let bytes = (try? FileManager.default.attributesOfItem(atPath: u.path)[.size] as? Int) ?? 0
        return ["ruta": u.path, "bytes": bytes, "seg": seg]
    }

    func cancelar() {
        guard let g = grabadora else { return }
        g.stop()
        g.deleteRecording()
        grabadora = nil
        url = nil
        NotificationCenter.default.removeObserver(self, name: AVAudioSession.interruptionNotification, object: nil)
        restaurar()
    }

    private func restaurar() {
        guard let a = antes else { return }
        antes = nil
        let s = AVAudioSession.sharedInstance()
        try? s.setCategory(a.0, mode: a.1, options: a.2)
    }

    /// Una llamada (u otra app que coge el micro): lo grabado se queda y la web para
    @objc private func interrumpida(_ n: Notification) {
        guard let v = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt, AVAudioSession.InterruptionType(rawValue: v) == .began else { return }
        DispatchQueue.main.async { self.alCortar?() }
    }

    /// Al llegar al máximo (record(forDuration:)), para sola: la web lo ve al pedir el nivel o al volver y para
    func audioRecorderDidFinishRecording(_ recorder: AVAudioRecorder, successfully flag: Bool) {
        DispatchQueue.main.async { if self.grabadora === recorder, !flag { self.alCortar?() } }
    }
}

/// (1.0.13, 25/12/2026) Dónde está el móvil: una sola lectura, cuando la persona toca el botón que la pide (el tiempo de su zona). La
/// web no podía pedirla dentro de la app: el iPhone no enseñaba el permiso. Aquí no se guarda nada ni se sigue a nadie: se lee, se
/// contesta y se apaga. Con cien metros de margen basta.
final class Ubicacion: NSObject, CLLocationManagerDelegate {
    static let shared = Ubicacion()
    private var gestor: CLLocationManager?
    private var esperan: [CAPPluginCall] = []
    private var mirando = false

    func pedir(_ call: CAPPluginCall) {
        esperan.append(call)
        if gestor == nil {
            let g = CLLocationManager()
            g.desiredAccuracy = kCLLocationAccuracyHundredMeters
            gestor = g
            g.delegate = self
        }
        seguir()
    }
    private func seguir() {
        guard let g = gestor, !esperan.isEmpty else { return }
        switch g.authorizationStatus {
        case .notDetermined: g.requestWhenInUseAuthorization()
        case .authorizedWhenInUse, .authorizedAlways:
            if !mirando { mirando = true; g.requestLocation() }
        default: acabar { $0.reject("Sin permiso", "permiso") }
        }
    }
    private func acabar(_ contestar: (CAPPluginCall) -> Void) {
        let de = esperan
        esperan = []; mirando = false
        de.forEach(contestar)
    }
    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) { seguir() }
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let c = locations.last?.coordinate else { return }
        acabar { $0.resolve(["lat": c.latitude, "lon": c.longitude]) }
    }
    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        let no = (error as? CLError)?.code == .denied
        acabar { $0.reject(no ? "Sin permiso" : "No se sabe dónde está", no ? "permiso" : "sin-sitio") }
    }
}
