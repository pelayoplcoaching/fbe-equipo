import Foundation
import UserNotifications
#if canImport(ActivityKit)
import ActivityKit
#endif
#if canImport(AppIntents)
import AppIntents
#endif

/// (Widgets) El descanso en la pantalla bloqueada, la isla dinámica y el Apple Watch (Live Activity): la cuenta atrás,
/// la serie que viene y dos botones, «+30 s» y «Saltar». Lo empieza la web al arrancar un descanso en la sesión
/// (FbeWidgets.descansoEmpezar) o el control «Descanso de 2 min» del Centro de control (EmpezarDescanso).
/// Este archivo va en la app y en la extensión de widgets.

/// El aviso del final del descanso: el mismo id que pone la web (datos/avisos-app.js, ID_DESCANSO), para que el de la
/// sesión y el de aquí sean uno solo
enum AvisoDescanso {
    static let id = "4101"
    /// El mismo texto que el aviso de la sesión y el del servidor
    static let titulo = "¡Vamos! Descanso terminado"

    /// Lo programa (o lo mueve) para «fin»; con «conservar», si ya había uno de la sesión, se queda con su texto
    static func programar(fin: Date, cuerpo: String? = nil, conservar: Bool = true) {
        let c = UNUserNotificationCenter.current()
        // (mejoras nativas) si el descanso suena como una alarma (Alarma.swift), se mueve la alarma, no el aviso
        if AlarmaDescanso.hayUna() {
            Task { _ = await AlarmaDescanso.programar(segundos: fin.timeIntervalSinceNow + 1, titulo: titulo) }
            c.removePendingNotificationRequests(withIdentifiers: [id])
            return
        }
        c.getPendingNotificationRequests { pendientes in
            let anterior = conservar ? pendientes.first(where: { $0.identifier == id })?.content : nil
            let contenido = (anterior?.mutableCopy() as? UNMutableNotificationContent) ?? {
                let n = UNMutableNotificationContent()
                n.title = titulo
                n.body = cuerpo ?? ""
                n.sound = .default
                n.userInfo = ["url": "#hoy"]
                return n
            }()
            let segundos = max(1, fin.timeIntervalSinceNow + 1)
            let peticion = UNNotificationRequest(identifier: id, content: contenido, trigger: UNTimeIntervalNotificationTrigger(timeInterval: segundos, repeats: false))
            c.removePendingNotificationRequests(withIdentifiers: [id])
            c.add(peticion)
        }
    }

    static func quitar() {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [id])
        AlarmaDescanso.cancelar()
    }
}

/// Avisa a la web (si está despierta) de lo que se ha tocado en el descanso: FbeWidgetsPlugin lo escucha y lo pasa
/// como evento «descanso»
extension Notification.Name {
    static let fbeDescanso = Notification.Name("FBEDescanso")
}

#if canImport(ActivityKit)
@available(iOS 16.1, *)
struct DescansoAtributos: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var inicio: Date
        var fin: Date
        /// «Serie 3 de 4»
        var serie: String?
        /// «Sentadilla»
        var ejercicio: String?
        /// «80 kg × 6»
        var ahora: String?
        /// (mejoras nativas, 11/12/2026) la sesión entera en vivo: «serie» entre descanso y descanso (inicio es entonces
        /// cuándo empezó la sesión, y el reloj cuenta hacia arriba); nil o «descanso», la cuenta atrás de siempre
        var modo: String? = nil
        /// «Pierna A»
        var sesion: String? = nil
        /// las series hechas de las que tiene la sesión
        var hechas: Int? = nil
        var total: Int? = nil

        var enSerie: Bool { modo == "serie" }
    }
    /// «Descanso»
    var titulo: String
}

@available(iOS 16.1, *)
enum Descanso {
    static var actual: Activity<DescansoAtributos>? { Activity<DescansoAtributos>.activities.first }

    /// Empieza el descanso o, si ya hay uno, lo cambia (un descanso nuevo sustituye al anterior)
    static func empezar(_ estado: DescansoAtributos.ContentState) async {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        if let a = actual {
            await actualizar(a, estado)
            for otra in Activity<DescansoAtributos>.activities where otra.id != a.id { await otra.end(dismissalPolicy: .immediate) }
            return
        }
        if #available(iOS 16.2, *) {
            _ = try? Activity.request(attributes: DescansoAtributos(titulo: "Descanso"), content: contenido(estado), pushType: nil)
        } else {
            _ = try? Activity.request(attributes: DescansoAtributos(titulo: "Descanso"), contentState: estado, pushType: nil)
        }
    }

    /// (excelsior 475) El descanso «caduca» justo al acabar: el sistema vuelve a pintar la pantalla bloqueada y la isla en ese
    /// instante (aunque la app esté dormida) y se ve que ya toca, en vez de quedarse en «0:00» (DescansoVivo.swift)
    @available(iOS 16.2, *)
    private static func contenido(_ e: DescansoAtributos.ContentState) -> ActivityContent<DescansoAtributos.ContentState> {
        // (excelsior 575) y, si hay más actividades en vivo en el iPhone, el descanso manda en la isla (su cuenta atrás es lo
        // urgente); entre descansos, la sesión cede el sitio
        ActivityContent(state: e, staleDate: e.enSerie ? nil : e.fin, relevanceScore: e.enSerie ? 50 : 100)
    }
    private static func actualizar(_ a: Activity<DescansoAtributos>, _ e: DescansoAtributos.ContentState) async {
        if #available(iOS 16.2, *) { await a.update(contenido(e)) } else { await a.update(using: e) }
    }

    static func sumar(_ segundos: TimeInterval) async -> Date? {
        guard let a = actual else { return nil }
        var e = a.contentState
        let base = max(e.fin, Date())
        e.fin = base.addingTimeInterval(segundos)
        await actualizar(a, e)
        return e.fin
    }

    static func terminar() async {
        for a in Activity<DescansoAtributos>.activities {
            await a.end(dismissalPolicy: .immediate)
        }
    }
}
#endif

#if canImport(AppIntents) && canImport(ActivityKit)
/// «+30 s» en el descanso (pantalla bloqueada e isla dinámica). Corre en la app, aunque esté cerrada.
@available(iOS 17.0, *)
struct DescansoMas30: LiveActivityIntent {
    static var title: LocalizedStringResource = "+30 s"
    static var isDiscoverable: Bool = false
    init() {}
    func perform() async throws -> some IntentResult {
        if let fin = await Descanso.sumar(30) {
            AvisoDescanso.programar(fin: fin)
            NotificationCenter.default.post(name: .fbeDescanso, object: nil, userInfo: ["accion": "mas30", "fin": fin.timeIntervalSince1970 * 1000])
        }
        return .result()
    }
}

/// «Saltar»: termina el descanso
@available(iOS 17.0, *)
struct DescansoSaltar: LiveActivityIntent {
    static var title: LocalizedStringResource = "Saltar"
    static var isDiscoverable: Bool = false
    init() {}
    func perform() async throws -> some IntentResult {
        await Descanso.terminar()
        AvisoDescanso.quitar()
        NotificationCenter.default.post(name: .fbeDescanso, object: nil, userInfo: ["accion": "saltar"])
        return .result()
    }
}

/// «Descanso de 2 min» (Centro de control y botón de acción): una cuenta atrás suelta, con su aviso al acabar
@available(iOS 17.0, *)
struct EmpezarDescanso: LiveActivityIntent {
    static var title: LocalizedStringResource = "Descanso de 2 min"
    static var isDiscoverable: Bool = true
    init() {}
    func perform() async throws -> some IntentResult {
        let ahora = Date()
        let fin = ahora.addingTimeInterval(120)
        await Descanso.empezar(.init(inicio: ahora, fin: fin, serie: nil, ejercicio: nil, ahora: nil))
        AvisoDescanso.programar(fin: fin, conservar: false)
        return .result()
    }
}
#endif
