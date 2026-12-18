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

/// (Tanda de diciembre, 14/12/2026) «Hecha»: la serie que toca, marcada fuera de la app (la pantalla bloqueada, la isla
/// dinámica o el Apple Watch). Se guarda aquí hasta que la sesión de la app la recoge (FbeWidgets.seriesHechas) y la apunta
/// como si se marcara en ella, con los kilos y las repeticiones de su fila (o los que se cambiaron en el reloj). marca: la
/// serie, tal como la puso la web (FbeWidgets.sesionVivo). Las de hace más de seis horas se tiran.
enum SeriesHechas {
    static let clave = "fbe.series.hechas"
    @discardableResult
    static func anadir(marca: String, t: Date = Date(), kg: Double? = nil, reps: Int? = nil, rpe: Double? = nil) -> [String: Any] {
        var x: [String: Any] = ["marca": String(marca.prefix(80)), "t": t.timeIntervalSince1970 * 1000]
        if let kg, kg >= 0, kg <= 1500 { x["kg"] = kg }
        if let reps, reps >= 0, reps <= 200 { x["reps"] = reps }
        // (16/12/2026) el RPE elegido en el reloj (de 6 a 10)
        if let rpe, rpe >= 6, rpe <= 10 { x["rpe"] = rpe }
        let corte = Date().addingTimeInterval(-6 * 3600).timeIntervalSince1970 * 1000
        var l = ((UserDefaults.standard.array(forKey: clave) as? [[String: Any]]) ?? [])
            .filter { ($0["marca"] as? String) != (x["marca"] as? String) && (($0["t"] as? Double) ?? 0) > corte }
        l.append(x)
        UserDefaults.standard.set(Array(l.suffix(30)), forKey: clave)
        return x
    }
    static func tomar() -> [[String: Any]] {
        let l = (UserDefaults.standard.array(forKey: clave) as? [[String: Any]]) ?? []
        UserDefaults.standard.removeObject(forKey: clave)
        return l
    }
    /// A la web (si está despierta, al momento; si no, al volver) y al reloj (RelojPuente lo escucha)
    static func avisar(_ x: [String: Any], fin: Date?) {
        var u = x
        u["accion"] = "hecha"
        if let fin { u["fin"] = fin.timeIntervalSince1970 * 1000 }
        NotificationCenter.default.post(name: .fbeDescanso, object: nil, userInfo: u)
    }
}

/// (18/12/2026) Los cinco RPE de la pantalla bloqueada y de la isla: el pautado en medio, de medio en medio, sin salir de 6 a
/// 10 (con 8: 7 · 7,5 · 8 · 8,5 · 9; con 10: 8 · 8,5 · 9 · 9,5 · 10). Lo mismo que rpesBloqueo en web/src/logica/teclado.js
enum RPEBloqueo {
    static func centro(_ objetivo: Double) -> Double? {
        guard objetivo.isFinite, objetivo >= 6, objetivo <= 10 else { return nil }
        return (objetivo * 2).rounded() / 2
    }
    static func opciones(_ objetivo: Double) -> [Double] {
        guard let c = centro(objetivo) else { return [] }
        let ini = min(max(c - 1, 6), 8)
        return [0, 0.5, 1, 1.5, 2].map { ini + $0 }
    }
    /// «8» o «7,5»
    static func texto(_ v: Double) -> String {
        v == v.rounded() ? String(Int(v)) : String(Int(v.rounded(.down))) + ",5"
    }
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
        /// (tanda de diciembre) la serie que toca, para «Hecha» (nil: sin botón), y el descanso que va detrás, en segundos
        var marca: String? = nil
        var descanso: Int? = nil
        /// (18/12/2026) si la serie que toca pide RPE, el pautado (de 6 a 10, de medio en medio): con él, en vez de «Hecha»,
        /// cinco botones con su RPE (RPEBloqueo); nil, «Hecha» como siempre
        var rpe: Double? = nil
        /// (App Store, 15/12/2026) la etapa de «La travesía» jugada en el último descanso («312 m · 12 estrellas»): sale en la
        /// tarjeta de la sesión hasta la serie siguiente (los de antes no la traen y no la enseñan)
        var etapa: String? = nil

        var enSerie: Bool { modo == "serie" }
        /// (nativas 7) la sesión de hoy, antes de empezar: la pone el servidor en la pantalla bloqueada a la hora del
        /// recordatorio («Hoy: Pierna A · Empezar»); al empezar la sesión, la misma tarjeta pasa a la sesión en vivo
        var esHoy: Bool { modo == "hoy" }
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

    /// (App Store) la última etapa jugada, unos minutos: la sesión en vivo que viene detrás la enseña
    private static var etapaReciente: (texto: String, cuando: Date)?
    static func etapaVigente(_ ahora: Date = Date()) -> String? {
        guard let e = etapaReciente, ahora.timeIntervalSince(e.cuando) < 240 else { return nil }
        return e.texto
    }
    /// Al empezar otro descanso, la etapa de antes ya no vale
    static func olvidarEtapa() { etapaReciente = nil }
    static func ponerEtapa(_ texto: String?) async {
        let t = texto.map { String($0.prefix(40)) }.flatMap { $0.isEmpty ? nil : $0 }
        etapaReciente = t.map { ($0, Date()) }
        guard let a = actual else { return }
        var e = a.contentState
        e.etapa = t
        await actualizar(a, e)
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

    /// (tanda de diciembre) Tras «Hecha» (aquí o en el reloj): si tiene descanso detrás, la cuenta atrás empieza ya, con su
    /// aviso; si no, la serie sale de la pantalla hasta que la sesión diga cuál toca. Devuelve el final del descanso.
    @discardableResult
    static func trasHecha(marca: String) async -> Date? {
        guard let a = actual, a.contentState.enSerie, a.contentState.marca == marca else { return nil }
        var e = a.contentState
        let ahora = Date()
        e.marca = nil
        e.hechas = (e.hechas ?? 0) + 1
        guard let d = e.descanso, d > 0 else { e.serie = nil; await actualizar(a, e); return nil }
        e.modo = nil; e.inicio = ahora; e.fin = ahora.addingTimeInterval(TimeInterval(d)); e.serie = nil; e.ahora = nil
        await actualizar(a, e)
        AvisoDescanso.programar(fin: e.fin, conservar: false)
        return e.fin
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

/// (tanda de diciembre) «Hecha»: marca la serie que toca sin desbloquear el móvil (con los kilos y las repeticiones de su
/// fila); el descanso empieza solo. La sesión la apunta al abrir la app (SeriesHechas).
@available(iOS 17.0, *)
struct SerieHecha: LiveActivityIntent {
    static var title: LocalizedStringResource = "Hecha"
    static var isDiscoverable: Bool = false
    init() {}
    func perform() async throws -> some IntentResult {
        guard let marca = Descanso.actual?.contentState.marca else { return .result() }
        let x = SeriesHechas.anadir(marca: marca)
        let fin = await Descanso.trasHecha(marca: marca)
        SeriesHechas.avisar(x, fin: fin)
        return .result()
    }
}

/// (18/12/2026) «Hecha» con su RPE, desde la pantalla bloqueada o la isla (los cinco botones de RPEBloqueo): como «Hecha»,
/// con el RPE elegido; la sesión lo apunta al abrir la app (SeriesHechas, como el del reloj)
@available(iOS 17.0, *)
struct SerieHechaRPE: LiveActivityIntent {
    static var title: LocalizedStringResource = "Hecha con RPE"
    static var isDiscoverable: Bool = false
    @Parameter(title: "RPE", default: 8) var rpe: Double
    init() {}
    init(rpe: Double) { self.rpe = rpe }
    func perform() async throws -> some IntentResult {
        guard let marca = Descanso.actual?.contentState.marca else { return .result() }
        let x = SeriesHechas.anadir(marca: marca, rpe: rpe)
        let fin = await Descanso.trasHecha(marca: marca)
        SeriesHechas.avisar(x, fin: fin)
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
