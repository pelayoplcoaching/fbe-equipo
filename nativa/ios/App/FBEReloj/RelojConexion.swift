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

    override init() {
        super.init()
        datos = AlmacenWidgets.datos()
    }

    func activar() {
        guard WCSession.isSupported() else { return }
        let s = WCSession.default
        if s.delegate == nil { s.delegate = self; s.activate() }
    }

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
        WKInterfaceDevice.current().play(.click)
        s.sendMessage(["accion": accion], replyHandler: nil, errorHandler: nil)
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
            // la sesión ha terminado en el iPhone: el entreno del reloj, también
            if nueva == nil, antes != nil { EntrenoReloj.shared.terminar() }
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
    var desde: Date?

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
        desde = (d["desde"] as? Double).map { Date(timeIntervalSince1970: $0) }
    }
}
