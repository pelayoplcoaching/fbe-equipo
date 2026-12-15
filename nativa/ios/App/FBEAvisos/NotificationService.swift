import UserNotifications
import Intents
import UIKit
import WidgetKit

/// (Mejoras nativas, 11/12/2026) Los avisos de mensajes con la foto de quien escribe. Corre en el iPhone al llegar un aviso
/// con «mutable-content» (el servidor lo pone solo en los mensajes del chat: supabase/functions/enviar-notificaciones/apns.js).
///   · Al atleta, cuando le escribe su coach: la foto y el nombre del coach (los deja la app en el llavero compartido al
///     abrirse: FbeWidgets.guardarRemitente). Al coach, cuando le escribe un atleta: su nombre (con sus iniciales).
///   · Con el permiso de «Avisos de comunicación» activado en la cuenta de Apple (FBEComunicacion en el Info.plist), sale
///     como en las apps de mensajes: la foto redonda a la izquierda. Sin él, la foto va pequeña a la derecha del aviso.
/// Si algo falla o tarda, el aviso sale como llegó.
final class NotificationService: UNNotificationServiceExtension {
    private var listo: ((UNNotificationContent) -> Void)?
    private var contenido: UNMutableNotificationContent?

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
            contentHandler(c)
            return
        }
        guard tipo == "respuesta" || tipo == "mensaje" else { contentHandler(c); return }
        let r = QuienEscribe.de(tipo: tipo, titulo: c.title, url: url)
        if Bundle.main.object(forInfoDictionaryKey: "FBEComunicacion") as? Bool == true, let nuevo = Self.comoMensaje(c, r) {
            contentHandler(nuevo)
            return
        }
        if let foto = r.foto, let adjunto = Self.adjunto(foto) { c.attachments = [adjunto] }
        contentHandler(c)
    }

    override func serviceExtensionTimeWillExpire() {
        if let l = listo, let c = contenido { l(c) }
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
        return QuienEscribe(id: atleta, nombre: nombre.isEmpty ? "Atleta" : nombre, foto: nil, conversacion: atleta)
    }
}
