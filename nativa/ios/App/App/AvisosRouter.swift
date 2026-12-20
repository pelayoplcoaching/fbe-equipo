import UIKit
import UserNotifications
import WidgetKit

/// (Mejoras nativas, 11/12/2026) Los botones de los avisos (mantén pulsado un aviso o deslízalo):
///   · los mensajes (del coach al atleta y del atleta al coach): «Responder», escribiendo en el propio aviso. Se abre la
///     app y la web lo manda desde el chat (con su bandeja de salida: si no hay cobertura, sale cuando vuelva).
///   · los suplementos y los protocolos de su hora: «Hecho», sin abrir la app.
///   · la comida de su hora: «Me lo he comido», sin abrir la app (marca todo lo de esa comida).
///   · la sesión de hoy: «Empezar», que abre la app en la sesión que toca.
///   · (1.0.9, migración 144) lo que publica alguien de «Mis personas» y los avisos del coach: «💪», sin abrir la app. El
///     aviso trae un vale firmado por el servidor y la dirección de la función «animar-aviso»; el iPhone se lo manda y la
///     función pone el 💪 en esa publicación. Si no hay cobertura, un aviso que lleva a la publicación.
///   · (mensajes con la app oficial, migración 153) los mensajes que traen el vale del servidor (la extensión FBEAvisos les
///     cambia la categoría): «Responder» sin abrir la app, ❤️ y 💪 (el atleta) o 👍 (el coach), «Marcar como leído» y, al
///     coach, «Recuérdamelo en 1 hora» (un aviso del propio móvil). Lo hace ChatDesdeAviso, con la función «animar-aviso».
///     Con la app abierta, el aviso de un mensaje no sale arriba: lo enseña la propia app (ui/AvisoDentro.jsx).
/// «Hecho» y «Me lo he comido» se apuntan como lo marcado desde los widgets (AlmacenWidgets.marcar): se ve al momento en
/// los widgets y la web lo apunta en la base al abrirse (o al momento, si estaba abierta). Para saber qué es cada aviso
/// usa lo que la web dejó para los widgets: el nombre que dice el aviso («Te toca: …») y la hora de su aviso.
/// La categoría de cada aviso la pone el servidor (supabase/functions/enviar-notificaciones/apns.js, aps.category).
///
/// Va delante del de Capacitor (que es el que pasa los avisos a la web): lo que no es de aquí se le pasa tal cual. Se pone
/// al arrancar (AppDelegate), para que un botón tocado con la app cerrada no se pierda, y otra vez cuando Capacitor crea
/// su puente (ViewController), porque Capacitor se pone él de delegado. Lo que llega antes de que exista Capacitor se le
/// pasa en cuanto existe.
final class AvisosRouter: NSObject, UNUserNotificationCenterDelegate {
    static let shared = AvisosRouter()

    static let responder = "fbe-responder"
    static let hecho = "fbe-hecho"
    static let comido = "fbe-comido"
    static let empezar = "fbe-empezar"
    /// (App Store, 15/12/2026) «Apuntes por repasar»: con la tarjeta en el aviso (FBEAvisosContenido), «Lo sabía» o «No lo sabía»
    static let sabia = "fbe-sabia"
    static let noSabia = "fbe-no-sabia"
    /// (1.0.9) «💪» en lo que publica alguien del equipo
    static let animar = "fbe-animar-boton"
    /// (153) el chat sin abrir la app
    static let responderFondo = "fbe-responder-fondo"
    static let leido = "fbe-leido"
    static let corazon = "fbe-reaccion-corazon"
    static let fuerza = "fbe-reaccion-fuerza"
    static let pulgar = "fbe-reaccion-pulgar"
    static let recordar = "fbe-recordar-1h"
    static let delChat: Set<String> = [AvisosRouter.responderFondo, AvisosRouter.leido, AvisosRouter.corazon, AvisosRouter.fuerza, AvisosRouter.pulgar]

    private weak var capacitor: UNUserNotificationCenterDelegate?
    private var pendientes: [UNNotificationResponse] = []

    static func instalar() {
        let c = UNUserNotificationCenter.current()
        c.setNotificationCategories(categorias())
        c.delegate = shared
    }

    static func engancharCapacitor(_ router: UNUserNotificationCenterDelegate?) {
        shared.capacitor = router
        UNUserNotificationCenter.current().delegate = shared
        let p = shared.pendientes
        shared.pendientes = []
        for r in p { router?.userNotificationCenter?(UNUserNotificationCenter.current(), didReceive: r, withCompletionHandler: {}) }
    }

    static func categorias() -> Set<UNNotificationCategory> {
        let responder = UNTextInputNotificationAction(identifier: Self.responder, title: "Responder", options: [.foreground],
                                                      icon: UNNotificationActionIcon(systemImageName: "arrowshape.turn.up.left.fill"),
                                                      textInputButtonTitle: "Enviar", textInputPlaceholder: "Escribe tu respuesta")
        let hecho = UNNotificationAction(identifier: Self.hecho, title: "Hecho", options: [],
                                         icon: UNNotificationActionIcon(systemImageName: "checkmark.circle.fill"))
        let comido = UNNotificationAction(identifier: Self.comido, title: "Me lo he comido", options: [],
                                          icon: UNNotificationActionIcon(systemImageName: "fork.knife"))
        let empezar = UNNotificationAction(identifier: Self.empezar, title: "Empezar", options: [.foreground],
                                           icon: UNNotificationActionIcon(systemImageName: "play.fill"))
        let sabia = UNNotificationAction(identifier: Self.sabia, title: "Lo sabía", options: [],
                                         icon: UNNotificationActionIcon(systemImageName: "checkmark.circle.fill"))
        let noSabia = UNNotificationAction(identifier: Self.noSabia, title: "No lo sabía", options: [],
                                           icon: UNNotificationActionIcon(systemImageName: "arrow.counterclockwise.circle"))
        let animar = UNNotificationAction(identifier: Self.animar, title: "💪 Mandar ánimo", options: [],
                                          icon: UNNotificationActionIcon(systemImageName: "hands.clap.fill"))
        // (153) sin abrir la app: lo manda el iPhone con el vale del aviso
        let responderFondo = UNTextInputNotificationAction(identifier: Self.responderFondo, title: "Responder", options: [],
                                                           icon: UNNotificationActionIcon(systemImageName: "arrowshape.turn.up.left.fill"),
                                                           textInputButtonTitle: "Enviar", textInputPlaceholder: "Escribe tu respuesta")
        let leido = UNNotificationAction(identifier: Self.leido, title: "Marcar como leído", options: [],
                                         icon: UNNotificationActionIcon(systemImageName: "checkmark.message"))
        let corazon = UNNotificationAction(identifier: Self.corazon, title: "❤️", options: [])
        let fuerza = UNNotificationAction(identifier: Self.fuerza, title: "💪", options: [])
        let pulgar = UNNotificationAction(identifier: Self.pulgar, title: "👍", options: [])
        let recordar = UNNotificationAction(identifier: Self.recordar, title: "Recuérdamelo en 1 hora", options: [],
                                            icon: UNNotificationActionIcon(systemImageName: "clock.arrow.circlepath"))
        return [
            UNNotificationCategory(identifier: "fbe-mensaje-atleta", actions: [responderFondo, corazon, fuerza, leido], intentIdentifiers: [], options: []),
            UNNotificationCategory(identifier: "fbe-mensaje-coach", actions: [responderFondo, pulgar, leido, recordar], intentIdentifiers: [], options: []),
            UNNotificationCategory(identifier: "fbe-mensaje", actions: [responder], intentIdentifiers: [], options: []),
            UNNotificationCategory(identifier: "fbe-hecho", actions: [hecho], intentIdentifiers: [], options: []),
            UNNotificationCategory(identifier: "fbe-comida", actions: [comido], intentIdentifiers: [], options: []),
            UNNotificationCategory(identifier: "fbe-repaso", actions: [sabia, noSabia], intentIdentifiers: [], options: []),
            UNNotificationCategory(identifier: "fbe-sesion", actions: [empezar], intentIdentifiers: [], options: []),
            UNNotificationCategory(identifier: "fbe-animar", actions: [animar], intentIdentifiers: [], options: []),
        ]
    }

    // MARK: UNUserNotificationCenterDelegate

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        // (153) con la app abierta, el aviso de un mensaje del servidor no sale arriba ni suena: lo enseña la propia app
        // (ui/AvisoDentro.jsx; el chat abierto suena él). Se queda en el centro de avisos. A la web le llega igual.
        let tipo = notification.request.content.userInfo["tipo"] as? String ?? ""
        if (tipo == "respuesta" || tipo == "mensaje"), notification.request.trigger is UNPushNotificationTrigger {
            if let c = capacitor, c.responds(to: #selector(UNUserNotificationCenterDelegate.userNotificationCenter(_:willPresent:withCompletionHandler:))) {
                c.userNotificationCenter?(center, willPresent: notification, withCompletionHandler: { _ in completionHandler([.list]) })
            } else {
                completionHandler([.list])
            }
            return
        }
        if let c = capacitor, c.responds(to: #selector(UNUserNotificationCenterDelegate.userNotificationCenter(_:willPresent:withCompletionHandler:))) {
            c.userNotificationCenter?(center, willPresent: notification, withCompletionHandler: completionHandler)
        } else {
            completionHandler([.banner, .list, .sound])
        }
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        let accion = response.actionIdentifier
        if accion == Self.hecho || accion == Self.comido {
            let c = response.notification.request.content
            let tipo = c.userInfo["tipo"] as? String ?? ""
            let marcas = MarcasDeAviso.marcas(tipo: tipo, titulo: c.title, llegada: response.notification.date, datos: AlmacenWidgets.datos())
            for m in marcas { AlmacenWidgets.marcar(tipo: m.tipo, id: m.id, hecho: true) }
            if marcas.isEmpty { Self.noSePudo(c) } else { WidgetCenter.shared.reloadAllTimelines() }
        }
        // (App Store) el repaso desde el aviso: se apunta como lo marcado en los widgets y la web lo pasa a sus apuntes al abrirse
        if accion == Self.sabia || accion == Self.noSabia,
           let t = response.notification.request.content.userInfo["repaso"] as? [String: Any], let id = t["id"] as? String, !id.isEmpty {
            AlmacenWidgets.marcar(tipo: "repaso", id: id, hecho: accion == Self.sabia)
        }
        // (153) el chat sin abrir la app: responder, reaccionar o marcar como leído (la web no hace nada más)
        if Self.delChat.contains(accion) {
            ChatDesdeAviso.hacer(accion, response, listo: completionHandler)
            return
        }
        if accion == Self.recordar {
            ChatDesdeAviso.recordar(response.notification.request.content)
            completionHandler()
            return
        }
        // (1.0.9) el 💪: lo manda el iPhone a la función «animar-aviso» con el vale del aviso (la web no hace nada más)
        if accion == Self.animar {
            Animar.mandar(response.notification.request.content, listo: completionHandler)
            return
        }
        // (a la web también: con la app abierta, apunta lo marcado al momento; los mensajes y «Empezar», los hace ella)
        if let c = capacitor {
            c.userNotificationCenter?(center, didReceive: response, withCompletionHandler: completionHandler)
        } else {
            if accion != Self.hecho && accion != Self.comido && accion != Self.sabia && accion != Self.noSabia { pendientes.append(response) }
            completionHandler()
        }
    }

    /// Si no se sabe qué marcar (la app lleva días sin abrirse, o ya estaba marcado), un aviso que lleva a Hoy
    private static func noSePudo(_ c: UNNotificationContent) {
        let n = UNMutableNotificationContent()
        n.title = c.title
        n.body = "No lo he podido marcar desde aquí. Tócalo y lo marcas en Hoy."
        n.userInfo = ["url": "#hoy", "tipo": c.userInfo["tipo"] ?? ""]
        n.threadIdentifier = c.threadIdentifier
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "fbe-no-marcado", content: n, trigger: nil))
    }
}

/// (1.0.9, migración 144) El 💪 desde el aviso: el vale y la dirección vienen en el aviso («animar»: { u, v }). Solo se manda a una
/// función de Supabase del proyecto (https://….supabase.co/functions/v1/animar-aviso). Con el tiempo de fondo que da el sistema;
/// si falla (sin cobertura), un aviso que lleva a la publicación para animar desde la app.
enum Animar {
    static func url(_ c: UNNotificationContent) -> URL? {
        guard let a = c.userInfo["animar"] as? [String: Any], let u = a["u"] as? String, let url = URL(string: u),
              url.scheme == "https", let host = url.host, host.hasSuffix(".supabase.co"), url.path == "/functions/v1/animar-aviso" else { return nil }
        return url
    }

    /// `listo`: lo que espera el sistema cuando se ha terminado con el botón (se llama una vez, al acabar o al fallar)
    static func mandar(_ c: UNNotificationContent, listo: @escaping () -> Void) {
        guard let url = url(c), let a = c.userInfo["animar"] as? [String: Any], let vale = a["v"] as? String, !vale.isEmpty else {
            fallo(c); listo(); return
        }
        var r = URLRequest(url: url, timeoutInterval: 20)
        r.httpMethod = "POST"
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        r.httpBody = try? JSONSerialization.data(withJSONObject: ["vale": vale])
        var tarea: UIBackgroundTaskIdentifier = .invalid
        tarea = UIApplication.shared.beginBackgroundTask(withName: "fbe-animar") {
            UIApplication.shared.endBackgroundTask(tarea)
            tarea = .invalid
        }
        URLSession.shared.dataTask(with: r) { _, respuesta, error in
            let ok = error == nil && ((respuesta as? HTTPURLResponse)?.statusCode ?? 0) == 200
            DispatchQueue.main.async {
                if !ok { fallo(c) }
                listo()
                if tarea != .invalid { UIApplication.shared.endBackgroundTask(tarea); tarea = .invalid }
            }
        }.resume()
    }

    /// Sin cobertura (o con un vale que ya no vale): un aviso que lleva a la publicación
    private static func fallo(_ c: UNNotificationContent) {
        let n = UNMutableNotificationContent()
        n.title = c.title
        n.body = "No he podido mandar tu 💪 desde aquí. Tócalo y lo mandas desde la app."
        n.userInfo = ["url": c.userInfo["url"] ?? "#equipo", "tipo": c.userInfo["tipo"] ?? "comunidad"]
        n.threadIdentifier = c.threadIdentifier
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "fbe-animar-fallo", content: n, trigger: nil))
    }
}

/// (mensajes con la app oficial, migración 153) Responder, reaccionar o marcar como leído un mensaje desde su aviso, sin abrir la
/// app. El aviso trae un vale firmado por el servidor que solo sirve para esa conversación (7 días); el iPhone lo manda a la
/// función «animar-aviso», que lo hace como quien recibió el aviso (mensaje_desde_aviso). Con el tiempo de fondo que da el
/// sistema. Si no sale (sin cobertura), un aviso que, al tocarlo, lo manda desde la app: lo escrito no se pierde.
enum ChatDesdeAviso {
    static func hacer(_ accion: String, _ respuesta: UNNotificationResponse, listo: @escaping () -> Void) {
        let c = respuesta.notification.request.content
        let texto = (respuesta as? UNTextInputNotificationResponse)?.userText.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        let cuerpo: [String: Any]
        switch accion {
        case AvisosRouter.responderFondo:
            guard !texto.isEmpty else { listo(); return }
            cuerpo = ["accion": "responder", "texto": String(texto.prefix(4000)), "cliente": UUID().uuidString.lowercased()]
        case AvisosRouter.corazon: cuerpo = ["accion": "reaccion", "emoji": "❤️"]
        case AvisosRouter.fuerza: cuerpo = ["accion": "reaccion", "emoji": "💪"]
        case AvisosRouter.pulgar: cuerpo = ["accion": "reaccion", "emoji": "👍"]
        default: cuerpo = ["accion": "leido"]
        }
        let url = c.userInfo["url"] as? String ?? "#mensajes"
        guard let vale = ChatAviso.vale(c.userInfo) else {
            if accion != AvisosRouter.leido { fallo(c, texto: texto) }
            listo()
            return
        }
        var tarea: UIBackgroundTaskIdentifier = .invalid
        tarea = UIApplication.shared.beginBackgroundTask(withName: "fbe-chat-aviso") {
            UIApplication.shared.endBackgroundTask(tarea)
            tarea = .invalid
        }
        ChatAviso.pedir(vale, cuerpo) { res in
            DispatchQueue.main.async {
                if res == nil {
                    if accion != AvisosRouter.leido { fallo(c, texto: texto) }
                } else if accion == AvisosRouter.responderFondo || accion == AvisosRouter.leido {
                    // al responder o marcarlo como leído, la conversación queda leída: fuera sus otros avisos de este iPhone
                    quitarDelChat(url)
                }
                listo()
                if tarea != .invalid { UIApplication.shared.endBackgroundTask(tarea); tarea = .invalid }
            }
        }
    }

    /// Los avisos de una conversación, fuera de este iPhone (también cuando se lee en otro dispositivo: AppDelegate, «quitar»)
    static func quitarDelChat(_ url: String, hecho: (() -> Void)? = nil) {
        guard url == "#mensajes" || url.hasPrefix("#mensajes/") else { hecho?(); return }
        let centro = UNUserNotificationCenter.current()
        centro.getDeliveredNotifications { lista in
            let ids = lista.filter { ($0.request.content.userInfo["url"] as? String) == url }.map { $0.request.identifier }
            if !ids.isEmpty { centro.removeDeliveredNotifications(withIdentifiers: ids) }
            hecho?()
        }
    }

    /// Al coach: el mismo aviso otra vez dentro de una hora (del propio móvil; al tocarlo, a esa conversación)
    static func recordar(_ c: UNNotificationContent) {
        let n = UNMutableNotificationContent()
        n.title = c.title
        n.body = "Te lo recuerdo, como pediste."
        n.sound = .default
        var info: [String: Any] = ["url": c.userInfo["url"] as? String ?? "#mensajes", "recordar": true, "tipo": c.userInfo["tipo"] as? String ?? "mensaje"]
        if let m = c.userInfo["m"] as? String { info["m"] = m }
        n.userInfo = info
        n.threadIdentifier = c.threadIdentifier
        let cuando = UNTimeIntervalNotificationTrigger(timeInterval: 3600, repeats: false)
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "fbe-recordar-\(UUID().uuidString)", content: n, trigger: cuando))
    }

    /// Sin cobertura (o con un vale que ya no vale): un aviso que lo hace desde la app al tocarlo (lo escrito va en «borrador»;
    /// datos/avisos-app.js lo deja para el chat, que lo manda al abrirse)
    private static func fallo(_ c: UNNotificationContent, texto: String) {
        let n = UNMutableNotificationContent()
        n.title = c.title
        n.body = texto.isEmpty ? "No se ha podido desde aquí. Tócalo y lo haces en la app." : "No se ha podido enviar desde aquí. Tócalo y se envía desde la app."
        var info: [String: Any] = ["url": c.userInfo["url"] as? String ?? "#mensajes", "tipo": c.userInfo["tipo"] as? String ?? "mensaje"]
        if !texto.isEmpty { info["borrador"] = String(texto.prefix(4000)) }
        if let m = c.userInfo["m"] as? String { info["m"] = m }
        n.userInfo = info
        n.threadIdentifier = c.threadIdentifier
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "fbe-chat-fallo-\(UUID().uuidString)", content: n, trigger: nil))
    }
}

/// Qué marca cada botón, con lo que la web dejó para los widgets de hoy
enum MarcasDeAviso {
    struct Marca: Equatable { let tipo: String; let id: String }

    /// «Te toca: Creatina» → «Creatina»; «Te toca: Avena con yogur y 2 más» → «Avena con yogur»
    static func nombre(_ titulo: String) -> String? {
        let p = "Te toca: "
        guard titulo.hasPrefix(p) else { return nil }
        var n = String(titulo.dropFirst(p.count))
        if let r = n.range(of: #" y \d+ más$"#, options: .regularExpression) { n.removeSubrange(r) }
        n = n.trimmingCharacters(in: .whitespaces)
        return n.isEmpty ? nil : n
    }

    /// La hora de Madrid («08:30»)
    static func hora(_ d: Date) -> String {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = FechaMadrid.zona
        let x = c.dateComponents([.hour, .minute], from: d)
        return String(format: "%02d:%02d", x.hour ?? 0, x.minute ?? 0)
    }

    /// El nombre como lo corta el aviso (los primeros `n` caracteres)
    private static func igual(_ a: String?, _ b: String, _ n: Int) -> Bool {
        guard let a = a else { return false }
        return String(a.prefix(n)) == String(b.prefix(n))
    }

    static func marcas(tipo: String, titulo: String, llegada: Date, datos: DatosWidgets?, hoy: String = FechaMadrid.dia()) -> [Marca] {
        guard let d = datos, d.fecha == hoy else { return [] }
        switch tipo {
        case "suplementos", "protocolos":
            let pre = tipo == "suplementos" ? "s:" : "p:"
            let largo = tipo == "suplementos" ? 40 : 60
            let pend = (d.falta ?? []).filter { $0.id.hasPrefix(pre) && !$0.hecho }
            if let n = nombre(titulo) {
                return pend.filter { igual($0.t ?? $0.txt, n, largo) }.map { Marca(tipo: "cosa", id: $0.id) }
            }
            // «Te tocan 3 suplementos»: los de la última hora de aviso que ya ha pasado
            guard tipo == "suplementos" else { return [] }
            let ya = hora(llegada.addingTimeInterval(120))
            guard let ultima = pend.compactMap({ $0.h }).filter({ $0 <= ya }).max() else { return [] }
            return pend.filter { $0.h == ultima }.map { Marca(tipo: "cosa", id: $0.id) }
        case "nutricion":
            guard let n = nombre(titulo), let pend = d.menu?.pend,
                  let e = pend.first(where: { igual($0.t, n, 60) }) else { return [] }
            return pend.filter { $0.toma == e.toma }.map { Marca(tipo: "comida", id: $0.id) }
        default:
            return []
        }
    }
}
