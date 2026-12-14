import Foundation
import WatchConnectivity
import WatchKit

/// (Apple Watch) Lo que llega del iPhone: lo de hoy (el JSON de los widgets, DatosWidgets) y la sesión en vivo.
/// Lo de hoy se guarda en el reloj (AlmacenWidgets) para tenerlo al abrir aunque el iPhone no esté cerca.
@MainActor
final class ConexionReloj: NSObject, ObservableObject, WCSessionDelegate {
    static let shared = ConexionReloj()

    @Published var datos: DatosWidgets?
    @Published var vivo: SesionVivaReloj?
    /// Si el iPhone está a mano para recibir «+30 s» y «Saltar»
    @Published var alcanzable = false

    private var avisoDescanso: Task<Void, Never>?
    /// (capturas para el App Store) con datos de ejemplo, sin iPhone: solo en las compilaciones de prueba
    private var demo = false

    override init() {
        super.init()
        datos = AlmacenWidgets.datos()
        #if DEBUG
        if let i = CommandLine.arguments.firstIndex(of: "-capturas") {
            cargarDemo(i + 1 < CommandLine.arguments.count ? CommandLine.arguments[i + 1] : "hoy")
        }
        #endif
    }

    func activar() {
        guard !demo, WCSession.isSupported() else { return }
        let s = WCSession.default
        if s.delegate == nil { s.delegate = self; s.activate() }
    }

    #if DEBUG
    /// Las capturas del Apple Watch para el App Store (.github/workflows/ios-capturas-reloj.yml): «hoy», «descanso» o
    /// «serie» (y, para repasar el diseño, «hecha» y «vacio»). Datos de ejemplo, como los de la demo de la web.
    private func cargarDemo(_ escena: String) {
        demo = true
        alcanzable = true
        let json = """
        {"v":1,"rol":"atleta","fecha":"\(FechaMadrid.dia())","hoy":{"dia":"viernes 12","estado":"entreno","titulo":"Pierna A","detalle":"55 min · 6 ejercicios","sub":"semana 3 de Fuerza base","ejercicios":[{"n":"Sentadilla","p":"4 × 6-8"},{"n":"Peso muerto rumano","p":"3 × 8-10"},{"n":"Prensa","p":"3 × 10-12"},{"n":"Curl femoral","p":"3 × 12-15"},{"n":"Gemelo de pie","p":"3 × 12-15"},{"n":"Plancha","p":"3 × 30-45 s"}]},"semana":{"dias":[{"l":"L","e":"hecho"},{"l":"M","e":"no"},{"l":"X","e":"hecho"},{"l":"J","e":"no"},{"l":"V","e":"hoy"},{"l":"S","e":"prog"},{"l":"D","e":"no"}],"hechas":2,"total":4}}
        """
        datos = (try? JSONDecoder().decode(DatosWidgets.self, from: Data(json.utf8)))
        let ahora = Date().timeIntervalSince1970
        switch escena {
        case "descanso":
            vivo = SesionVivaReloj(["modo": "descanso", "sesion": "Pierna A", "ejercicio": "Sentadilla", "serie": "Serie 4 de 4 · 100 kg × 6", "hechas": 7, "total": 19, "fin": ahora + 95, "ini": ahora - 55, "desde": ahora - 1500])
            EntrenoReloj.shared.demo(bpm: 118)
        case "serie":
            vivo = SesionVivaReloj(["modo": "serie", "sesion": "Pierna A", "ejercicio": "Prensa", "serie": "Serie 2 de 3 · 160 kg × 10", "hechas": 11, "total": 19, "desde": ahora - 2400])
            EntrenoReloj.shared.demo(bpm: 134)
        case "hecha":
            // (capturas de repaso, no van al App Store) la sesión ya hecha, con la racha
            datos = (try? JSONDecoder().decode(DatosWidgets.self, from: Data(json.replacingOccurrences(of: "\"estado\":\"entreno\"", with: "\"estado\":\"hecha\"").replacingOccurrences(of: "\"hechas\":2,\"total\":4}", with: "\"hechas\":3,\"total\":4,\"racha\":7}").replacingOccurrences(of: "{\"l\":\"V\",\"e\":\"hoy\"}", with: "{\"l\":\"V\",\"e\":\"hecho\"}").utf8)))
        case "vacio":
            datos = nil
        default:
            break
        }
    }
    #endif

    /// El pulso, al iPhone (para la sesión; no se guarda)
    nonisolated func mandarPulso(_ bpm: Int) {
        let s = WCSession.default
        guard s.activationState == .activated, s.isReachable else { return }
        s.sendMessage(["bpm": bpm], replyHandler: nil, errorHandler: nil)
    }

    /// «+30 s» o «Saltar» en el descanso: lo hace el iPhone (como en la pantalla bloqueada)
    func mandarAccion(_ accion: String) {
        let s = WCSession.default
        guard s.activationState == .activated, s.isReachable else { return }
        // (excelsior 405) «+30 s» se siente como algo que sube; (406) «Saltar», como algo que baja: se distinguen sin mirar
        WKInterfaceDevice.current().play(accion == "mas30" ? .directionUp : .directionDown)
        s.sendMessage(["accion": accion], replyHandler: nil, errorHandler: nil)
    }

    /// (tanda de diciembre) «Hecha» desde el reloj: la serie (su marca), con los kilos y las repeticiones de la corona. La
    /// apunta el iPhone (la sesión de la app) y el descanso empieza allí y aquí
    func mandarHecha(marca: String, kg: Double?, reps: Int) {
        let s = WCSession.default
        guard s.activationState == .activated, s.isReachable else { return }
        WKInterfaceDevice.current().play(.success)
        var m: [String: Any] = ["accion": "hecha", "marca": marca, "reps": reps]
        if let kg { m["kg"] = kg }
        s.sendMessage(m, replyHandler: nil, errorHandler: nil)
    }

    private func aplicar(_ c: [String: Any]) {
        if let json = c["datos"] as? String, let d = json.data(using: .utf8) {
            _ = AlmacenWidgets.guardarDatos(d)
            datos = AlmacenWidgets.datos()
        }
        if let v = c["vivo"] as? [String: Any] {
            let antes = vivo
            let nueva = SesionVivaReloj(v)
            vivo = nueva
            programarVibracion(nueva)
            tacto(antes, nueva)
            // la sesión ha terminado en el iPhone: el entreno del reloj, también
            if nueva == nil, antes != nil { EntrenoReloj.shared.terminar() }
        }
    }

    /// (Belleza Excelsior) Lo que se siente en la muñeca mientras entrenas, un toque distinto para cada cosa:
    ///   (401) empieza la sesión; (402) acaba; (403) serie apuntada; (404) todas las series hechas
    /// Solo con lo que llega del iPhone (en las capturas no hay nada que sentir).
    private func tacto(_ antes: SesionVivaReloj?, _ ahora: SesionVivaReloj?) {
        let reloj = WKInterfaceDevice.current()
        switch (antes, ahora) {
        case (nil, .some): reloj.play(.start)
        case (.some, nil): reloj.play(.stop)
        case let (a?, b?):
            guard let ha = a.hechas, let hb = b.hechas, hb > ha else { return }
            if let t = b.total, t > 0, hb >= t { reloj.play(.success) } else { reloj.play(.click) }
        default: break
        }
    }

    /// Al acabar el descanso, el reloj vibra (si sigue siendo el mismo descanso)
    private func programarVibracion(_ v: SesionVivaReloj?) {
        avisoDescanso?.cancel()
        guard let v, v.modo == "descanso", let fin = v.fin, fin > Date() else { return }
        avisoDescanso = Task { @MainActor in
            try? await Task.sleep(nanoseconds: UInt64(max(0, fin.timeIntervalSinceNow) * 1_000_000_000))
            guard !Task.isCancelled, self.vivo?.fin == fin else { return }
            WKInterfaceDevice.current().play(.notification)
        }
    }

    // MARK: WCSessionDelegate

    nonisolated func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        let c = session.receivedApplicationContext
        let a = session.isReachable
        Task { @MainActor in self.aplicar(c); self.alcanzable = a }
    }
    nonisolated func sessionReachabilityDidChange(_ session: WCSession) {
        let a = session.isReachable
        Task { @MainActor in self.alcanzable = a }
    }
    nonisolated func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
        Task { @MainActor in self.aplicar(applicationContext) }
    }
    nonisolated func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        Task { @MainActor in self.aplicar(message) }
    }
}

/// La sesión en vivo, como la manda el iPhone (FbeWidgetsPlugin.vivoReloj)
struct SesionVivaReloj: Equatable {
    var modo: String
    var sesion: String?
    var ejercicio: String?
    var serie: String?
    var ahora: String?
    var hechas: Int?
    var total: Int?
    var fin: Date?
    /// El principio del descanso (para el aro)
    var ini: Date?
    var desde: Date?
    /// (tanda de diciembre) para «Hecha»: la serie, sus kilos (en la unidad de la app) y repeticiones, el salto de la corona
    var marca: String?
    var kg: Double?
    var reps: Int?
    var unidad: String?
    var paso: Double?

    init?(_ d: [String: Any]) {
        guard let modo = d["modo"] as? String else { return nil }
        self.modo = modo
        sesion = d["sesion"] as? String
        ejercicio = d["ejercicio"] as? String
        serie = d["serie"] as? String
        ahora = d["ahora"] as? String
        hechas = d["hechas"] as? Int
        total = d["total"] as? Int
        fin = (d["fin"] as? Double).map { Date(timeIntervalSince1970: $0) }
        ini = (d["ini"] as? Double).map { Date(timeIntervalSince1970: $0) }
        desde = (d["desde"] as? Double).map { Date(timeIntervalSince1970: $0) }
        marca = d["marca"] as? String
        kg = d["kg"] as? Double
        reps = d["reps"] as? Int
        unidad = d["unidad"] as? String
        paso = d["paso"] as? Double
    }
}
