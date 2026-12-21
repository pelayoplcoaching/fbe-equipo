import UserNotifications
import Intents
import UIKit
import WidgetKit

/// (Mejoras nativas, 11/12/2026) Los avisos de mensajes con la foto de quien escribe. Corre en el iPhone al llegar un aviso
/// con «mutable-content» (el servidor lo pone solo en los mensajes del chat: supabase/functions/enviar-notificaciones/apns.js).
///   · Al atleta, cuando le escribe su coach: la foto y el nombre del coach (los deja la app en el llavero compartido al
///     abrirse: FbeWidgets.guardarRemitente). Al coach, cuando le escribe un atleta: su nombre y su foto (1.0.10: las deja la
///     app del coach, FbeWidgets.guardarFotosAtletas; sin foto, sus iniciales).
///   · Con el permiso de «Avisos de comunicación» activado en la cuenta de Apple (FBEComunicacion en el Info.plist), sale
///     como en las apps de mensajes: la foto redonda a la izquierda. Sin él, la foto va pequeña a la derecha del aviso.
/// (mensajes con la app oficial, 153) Y con el vale del servidor («mensaje»: { u, v }), los botones para responder, reaccionar o
/// marcarlo como leído sin abrir la app (categorías «fbe-mensaje-atleta» y «fbe-mensaje-coach», AvisosRouter.swift). Si la
/// persona ha encendido «Ver el mensaje en el aviso» (AjustesChat), lo que dice el mensaje se descarga de la función
/// «animar-aviso» (no pasa por Apple): el texto y, si es una foto, un vídeo o una nota de voz, su imagen o su audio.
/// Si algo falla o tarda, el aviso sale como llegó.
final class NotificationService: UNNotificationServiceExtension {
    private var listo: ((UNNotificationContent) -> Void)?
    private var contenido: UNMutableNotificationContent?
    private let cerrojo = NSLock()

    /// Entrega el aviso una sola vez (lo puede pedir la descarga o el sistema, si se acaba el tiempo)
    private func entregar(_ c: UNNotificationContent) {
        cerrojo.lock()
        let l = listo
        listo = nil
        cerrojo.unlock()
        l?(c)
    }

    override func didReceive(_ request: UNNotificationRequest, withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void) {
        listo = contentHandler
        guard let c = request.content.mutableCopy() as? UNMutableNotificationContent else { contentHandler(request.content); return }
        contenido = c
        let tipo = c.userInfo["tipo"] as? String ?? ""
        let url = c.userInfo["url"] as? String ?? ""
        // (nativas 8) los widgets del coach, al momento: una sesión, un check-in o un vídeo más por revisar
        if let w = c.userInfo["w"] as? String, AlmacenWidgets.sumarPorRevisar(w) { WidgetCenter.shared.reloadAllTimelines() }
        // (14/12/2026) y el Hoy del atleta: las sesiones que le quedan hoy, según el servidor
        if let wh = c.userInfo["wh"] as? [String: Any], let f = wh["f"] as? String, let s = wh["s"] as? [String],
           AlmacenWidgets.ponerHoyServidor(fecha: f, nombres: s) { WidgetCenter.shared.reloadAllTimelines() }
        // (App Store, 15/12/2026) «Apuntes por repasar»: la pregunta de uno que toca (lo dejó la app) y, manteniéndolo pulsado,
        // su respuesta y «Lo sabía» / «No lo sabía» (FBEAvisosContenido)
        if tipo == "repaso", let t = AlmacenWidgets.datos()?.repaso, !t.q.isEmpty, !t.r.isEmpty {
            c.body = "\(t.q) Mantén pulsado para ver la respuesta."
            var u = c.userInfo
            u["repaso"] = ["id": t.id, "q": t.q, "r": t.r]
            c.userInfo = u
            c.categoryIdentifier = "fbe-repaso"
            entregar(c)
            return
        }
        guard tipo == "respuesta" || tipo == "mensaje" else { entregar(c); return }
        // (1.0.10, F28) «Tu coach», al momento: uno más sin leer y su hora (nunca el texto)
        if tipo == "respuesta", AlmacenWidgets.sumarMensajeCoach() { WidgetCenter.shared.reloadAllTimelines() }
        let r = QuienEscribe.de(tipo: tipo, titulo: c.title, url: url)
        // (153) con el vale: los botones del chat que no abren la app
        let vale = ChatAviso.vale(c.userInfo)
        if vale != nil { c.categoryIdentifier = tipo == "mensaje" ? "fbe-mensaje-coach" : "fbe-mensaje-atleta" }
        // (153) «Ver el mensaje en el aviso», si lo ha encendido: lo que dice, de «animar-aviso»
        if let v = vale, AjustesChat.actual().verContenido {
            // (la extensión vive hasta que se entrega el aviso: aquí no hace falta una referencia débil)
            ChatAviso.pedir(v, ["accion": "contenido"], espera: 12) { res in
                NotificationService.ponerContenido(c, res) { self.terminar(c, r) }
            }
            return
        }
        terminar(c, r)
    }

    /// Como mensaje (con «Avisos de comunicación») o con la foto de quien escribe a la derecha
    private func terminar(_ c: UNMutableNotificationContent, _ r: QuienEscribe) {
        if Bundle.main.object(forInfoDictionaryKey: "FBEComunicacion") as? Bool == true, let nuevo = Self.comoMensaje(c, r) {
            entregar(nuevo)
            return
        }
        if c.attachments.isEmpty, let foto = r.foto, let adjunto = Self.adjunto(foto) { c.attachments = [adjunto] }
        entregar(c)
    }

    override func serviceExtensionTimeWillExpire() {
        if let c = contenido { entregar(c) }
    }

    /// (153) Lo que dice el mensaje: el texto y, si lo hay, su imagen o su audio como adjunto (una foto, el fotograma de un vídeo
    /// o una nota de voz grabada en un iPhone; las de otros formatos se quedan sin adjunto). `hecho` se llama siempre una vez.
    private static func ponerContenido(_ c: UNMutableNotificationContent, _ x: [String: Any]?, hecho: @escaping () -> Void) {
        guard let x = x else { hecho(); return }
        let medio = x["medio"] as? String ?? ""
        if let t = (x["texto"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines), !t.isEmpty {
            c.body = String(t.prefix(600))
        } else if medio == "foto" {
            c.body = "📷 Foto"
        } else if medio == "video" {
            c.body = "🎬 Vídeo"
        } else if medio == "audio" {
            c.body = "🎤 Nota de voz"
        }
        guard medio == "foto" || medio == "video" || medio == "audio", let s = x["url"] as? String, let u = URL(string: s),
              u.scheme == "https", let host = u.host, host.hasSuffix(".supabase.co") else { hecho(); return }
        URLSession.shared.downloadTask(with: URLRequest(url: u, timeoutInterval: 10)) { archivo, respuesta, error in
            defer { hecho() }
            guard error == nil, let archivo = archivo, let http = respuesta as? HTTPURLResponse, http.statusCode == 200 else { return }
            let tipos = ["image/jpeg": "jpg", "image/jpg": "jpg", "image/png": "png", "image/gif": "gif",
                         "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/m4a": "m4a", "audio/mpeg": "mp3", "audio/mp3": "mp3"]
            guard let ext = tipos[(http.mimeType ?? "").lowercased()] else { return }
            let atributos = try? FileManager.default.attributesOfItem(atPath: archivo.path)
            let tam = (atributos?[.size] as? NSNumber)?.intValue ?? 0
            let maximo = (ext == "m4a" || ext == "mp3") ? 5_000_000 : 10_000_000
            guard tam > 0, tam < maximo else { return }
            let destino = FileManager.default.temporaryDirectory.appendingPathComponent("mensaje-\(UUID().uuidString).\(ext)")
            do {
                try FileManager.default.moveItem(at: archivo, to: destino)
                c.attachments = [try UNNotificationAttachment(identifier: "mensaje", url: destino, options: nil)]
            } catch {
                // sin adjunto: el aviso sale con el texto
            }
        }.resume()
    }

    /// Como un mensaje (INSendMessageIntent): la foto o las iniciales de quien escribe a la izquierda
    private static func comoMensaje(_ c: UNMutableNotificationContent, _ r: QuienEscribe) -> UNNotificationContent? {
        let imagen = r.foto.map { INImage(imageData: $0) }
        let persona = INPerson(personHandle: INPersonHandle(value: r.id, type: .unknown), nameComponents: nil, displayName: r.nombre,
                               image: imagen, contactIdentifier: nil, customIdentifier: r.id)
        let intento = INSendMessageIntent(recipients: nil, outgoingMessageType: .outgoingMessageText, content: c.body,
                                          speakableGroupName: nil, conversationIdentifier: r.conversacion, serviceName: nil,
                                          sender: persona, attachments: nil)
        if let imagen { intento.setImage(imagen, forParameterNamed: \.sender) }
        let interaccion = INInteraction(intent: intento, response: nil)
        interaccion.direction = .incoming
        interaccion.donate(completion: nil)
        return try? c.updating(from: intento)
    }

    /// La foto como adjunto (un archivo temporal que el sistema se queda)
    private static func adjunto(_ datos: Data) -> UNNotificationAttachment? {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("remitente-\(UUID().uuidString).jpg")
        do {
            try datos.write(to: url)
            return try UNNotificationAttachment(identifier: "foto", url: url, options: nil)
        } catch { return nil }
    }
}

/// Quién escribe: el coach (al atleta), con lo que dejó la app; un atleta (al coach), con el nombre del título
struct QuienEscribe {
    let id: String
    let nombre: String
    let foto: Data?
    let conversacion: String

    static func de(tipo: String, titulo: String, url: String) -> QuienEscribe {
        if tipo == "respuesta" {
            let g = AlmacenWidgets.remitente()
            return QuienEscribe(id: "coach", nombre: g?.nombre?.isEmpty == false ? g!.nombre! : "Tu coach", foto: g?.foto, conversacion: "coach")
        }
        // «Ana te ha escrito», «Ana: …»: el nombre es lo de delante
        let corte = [" te ha ", " ha ", ":", " · "].compactMap { titulo.range(of: $0)?.lowerBound }.min() ?? titulo.endIndex
        let nombre = String(titulo[..<corte]).trimmingCharacters(in: .whitespaces)
        let atleta = url.hasPrefix("#mensajes/") ? String(url.dropFirst("#mensajes/".count)) : "atleta"
        // (1.0.10, F4) con su foto, si la dejó la app del coach (si no, sus iniciales)
        return QuienEscribe(id: atleta, nombre: nombre.isEmpty ? "Atleta" : nombre, foto: AlmacenWidgets.fotoAtleta(atleta), conversacion: atleta)
    }
}
