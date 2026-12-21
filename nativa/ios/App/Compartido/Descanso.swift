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

/// (18/12/2026) Las series que vienen en la sesión, para la pantalla bloqueada y la isla: tras marcar una ahí («Hecha» o un
/// RPE), el descanso que empieza ya lleva la siguiente y, al acabar, la tarjeta enseña sola sus botones, aunque la app esté
/// dormida. Las manda la web (FbeWidgets.sesionVivo y descansoEmpezar, web/src/logica/plan-bloqueo.js):
/// [{ m: marca, e: ejercicio, s: «Serie 3 de 5», c: «80 kg × 6», d: descanso de detrás, r: RPE pautado? }] y desde, cuándo
/// empezó la sesión. Se olvidan a las seis horas o al terminar la sesión.
enum PasosBloqueo {
    static let clave = "fbe.pasos.bloqueo"
    struct Paso {
        let marca: String
        let ejercicio: String?
        let serie: String?
        let carga: String?
        let descanso: Int
        let rpe: Double?
    }
    static func guardar(_ pasos: [[String: Any]]?, desde: Date?) {
        guard let pasos, !pasos.isEmpty else { olvidar(); return }
        let limpios: [[String: Any]] = pasos.prefix(30).compactMap { (x: [String: Any]) -> [String: Any]? in
            guard let m = x["m"] as? String, !m.isEmpty else { return nil }
            var p: [String: Any] = ["m": String(m.prefix(80))]
            if let e = x["e"] as? String, !e.isEmpty { p["e"] = String(e.prefix(60)) }
            if let s = x["s"] as? String, !s.isEmpty { p["s"] = String(s.prefix(40)) }
            if let c = x["c"] as? String, !c.isEmpty { p["c"] = String(c.prefix(40)) }
            if let d = (x["d"] as? Double) ?? (x["d"] as? Int).map(Double.init), d.isFinite { p["d"] = Int(min(max(0, d), 900).rounded()) }
            if let r = (x["r"] as? Double) ?? (x["r"] as? Int).map(Double.init), r >= 6, r <= 10 { p["r"] = r }
            return p
        }
        guard !limpios.isEmpty else { olvidar(); return }
        var g: [String: Any] = ["pasos": limpios, "t": Date().timeIntervalSince1970]
        if let desde { g["desde"] = desde.timeIntervalSince1970 }
        UserDefaults.standard.set(g, forKey: clave)
    }
    static func olvidar() { UserDefaults.standard.removeObject(forKey: clave) }
    private static func vigentes() -> [String: Any]? {
        guard let g = UserDefaults.standard.dictionary(forKey: clave), let t = g["t"] as? Double,
              Date().timeIntervalSince1970 - t < 6 * 3600 else { return nil }
        return g
    }
    /// Cuándo empezó la sesión (para el reloj de la tarjeta de la sesión), si se sabe
    static var desde: Date? { (vigentes()?["desde"] as? Double).map { Date(timeIntervalSince1970: $0) } }
    /// La serie que va detrás de «marca»; nil si no se sabe (la última, o sin series guardadas)
    static func tras(_ marca: String) -> Paso? {
        guard let l = vigentes()?["pasos"] as? [[String: Any]], let i = l.firstIndex(where: { ($0["m"] as? String) == marca }),
              i + 1 < l.count, let m = l[i + 1]["m"] as? String else { return nil }
        let x = l[i + 1]
        return Paso(marca: m, ejercicio: x["e"] as? String, serie: x["s"] as? String, carga: x["c"] as? String,
                    descanso: (x["d"] as? Int) ?? 0, rpe: x["r"] as? Double)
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
    /// (18/12/2026) También desde el descanso ya acabado, que enseña los botones de la serie que viene (DescansoVivo.swift,
    /// BotonesDescanso). Y si se sabe la serie de después (PasosBloqueo), el descanso nuevo ya la lleva: al acabar, otra vez
    /// sus botones, sin abrir la app.
    /// (18/12/2026) rpe: el que se tocó (con los cinco botones); la serie siguiente del mismo ejercicio sin RPE pautado sale
    /// con sus cinco alrededor de ese
    @discardableResult
    static func trasHecha(marca: String, rpe: Double? = nil) async -> Date? {
        guard let a = actual, a.contentState.marca == marca else { return nil }
        var e = a.contentState
        let ahora = Date()
        guard e.enSerie || (!e.esHoy && e.fin <= ahora.addingTimeInterval(1)) else { return nil }
        let sig = PasosBloqueo.tras(marca)
        e.marca = nil
        e.rpe = nil
        e.hechas = (e.hechas ?? 0) + 1
        guard let d = e.descanso, d > 0 else {
            // (sin descanso detrás, en mitad de una superserie: la siguiente, ya en la tarjeta de la sesión, si se sabe)
            let desde: Date? = e.enSerie ? e.inicio : PasosBloqueo.desde
            if let sig, let desde {
                e.modo = "serie"; e.inicio = desde; e.fin = desde
                ponerSerie(&e, sig, enSerie: true, tras: marca, rpe: rpe)
            } else {
                e.serie = nil
            }
            await actualizar(a, e)
            return nil
        }
        e.modo = nil; e.inicio = ahora; e.fin = ahora.addingTimeInterval(TimeInterval(d)); e.serie = nil; e.ahora = nil
        if let sig { ponerSerie(&e, sig, enSerie: false, tras: marca, rpe: rpe) }
        await actualizar(a, e)
        AvisoDescanso.programar(fin: e.fin, conservar: false)
        return e.fin
    }

    /// La serie que viene, en la tarjeta: en la de la sesión, «Serie 3 de 5: 80 kg × 6» (como la pone la web); en el descanso,
    /// «Serie 3 de 5» y «80 kg × 6» aparte. Con su marca, su descanso de detrás y su RPE pautado, para los botones
    /// (18/12/2026, Pelayo: el RPE, siempre) los cinco botones también sin pautado: alrededor del que se acaba de tocar en este
    /// mismo ejercicio, o de 8
    private static func ponerSerie(_ e: inout DescansoAtributos.ContentState, _ p: PasosBloqueo.Paso, enSerie: Bool, tras: String, rpe: Double?) {
        e.marca = p.marca
        e.descanso = min(max(0, p.descanso), 900)
        let mismo = p.marca.split(separator: ":").first == tras.split(separator: ":").first
        e.rpe = RPEBloqueo.centro(p.rpe ?? (mismo ? rpe : nil) ?? 8)
        if let ej = p.ejercicio, !ej.isEmpty { e.ejercicio = ej }
        if enSerie {
            let t = [p.serie, p.carga].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ": ")
            e.serie = t.isEmpty ? nil : t
            e.ahora = nil
        } else {
            e.serie = p.serie
            e.ahora = p.carga
        }
    }

    /// (18/12/2026) «Saltar» con la serie que viene ya en la tarjeta: pasa a la tarjeta de la sesión con esa serie y sus
    /// botones, aunque la app esté dormida (antes se quitaba y no volvía hasta abrir la app). Sin ella, se quita como siempre
    static func saltar() async {
        guard let a = actual, !a.contentState.enSerie, !a.contentState.esHoy, a.contentState.marca != nil,
              let desde = PasosBloqueo.desde else { await terminar(); return }
        var e = a.contentState
        e.modo = "serie"; e.inicio = desde; e.fin = desde
        let t = [e.serie, e.ahora].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ": ")
        e.serie = t.isEmpty ? nil : t
        e.ahora = nil
        await actualizar(a, e)
    }
}

/// (1.0.10, F23) «Subiendo tu vídeo» en la pantalla bloqueada y en la isla mientras un vídeo se sube por detrás (App/Subidas.swift,
/// SubidaVivo; la vista, FBEWidgets/DescansoVivo.swift, SubidaEnVivo). Solo el progreso: ni el nombre del archivo ni para quién.
@available(iOS 16.1, *)
struct SubidaAtributos: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        /// de 0 a 1, de todos los que se están subiendo
        var p: Double
        /// «subiendo», «hecha» o «fallo»
        var estado: String
        /// cuántos vídeos se están subiendo
        var n: Int
    }
    var titulo: String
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
        let fin = await Descanso.trasHecha(marca: marca, rpe: rpe)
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
        // (18/12/2026) si la tarjeta ya trae la serie que viene, pasa a ella (con sus botones); si no, se quita
        await Descanso.saltar()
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

// MARK: (1.0.12) Un ejercicio de los tuyos, para elegirlo en el widget «Tu ejercicio», en Atajos y en Siri (aquí, y no con
// sus datos, porque WidgetsDatos.swift lo compilan también el reloj y los avisos)

/// Un ejercicio de los que ha hecho
@available(iOS 17.0, *)
struct EjercicioApp: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Ejercicio"
    static var defaultQuery = EjerciciosQuery()
    var id: String
    var nombre: String
    init(_ e: EjercicioGuardado) { id = e.s; nombre = e.n }
    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(nombre)", image: .init(systemName: "dumbbell.fill")) }
}

@available(iOS 17.0, *)
struct EjerciciosQuery: EntityStringQuery {
    init() {}
    func entities(for identifiers: [String]) async throws -> [EjercicioApp] {
        AlmacenEjercicios.todos().filter { identifiers.contains($0.s) }.map(EjercicioApp.init)
    }
    func entities(matching string: String) async throws -> [EjercicioApp] {
        let q = AlmacenEjercicios.llano(string).split(separator: " ").map(String.init).filter { $0.count >= 3 }
        guard !q.isEmpty else { return [] }
        return AlmacenEjercicios.todos().filter { e in let n = AlmacenEjercicios.llano(e.n); return q.allSatisfy { n.contains($0) } }.prefix(12).map(EjercicioApp.init)
    }
    /// Del más hecho al menos (en ese orden los manda la web)
    func suggestedEntities() async throws -> [EjercicioApp] { AlmacenEjercicios.todos().prefix(30).map(EjercicioApp.init) }
    /// Sin elegir, el que más hace
    func defaultResult() async -> EjercicioApp? { AlmacenEjercicios.todos().first.map(EjercicioApp.init) }
}
