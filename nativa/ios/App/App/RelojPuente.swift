import Foundation
import HealthKit
import WatchConnectivity

/// (Apple Watch, 12/12/2026) Lo que el iPhone le cuenta al reloj (FBEReloj) y lo que el reloj le cuenta al iPhone.
///   · Al reloj: lo de hoy (el mismo JSON de los widgets, FbeWidgetsPlugin.guardar) y la sesión en vivo (lo mismo que la
///     isla y la pantalla bloqueada: el ejercicio, la serie que toca, las series hechas y el descanso con su final).
///     Va en el contexto de la app (el reloj lo tiene al abrirse) y, si el reloj está despierto, también como mensaje.
///   · Del reloj: el pulso que mide durante el entreno. Llega a la web como el de una banda de pecho (evento «pulso» de
///     FbeAppPlugin, con nombre «Apple Watch»): la sesión lo enseña igual y no se guarda en ningún sitio.
///   · Al empezar una sesión en el iPhone, si hay un reloj con la app, se abre en el reloj en modo entreno (Salud).
final class RelojPuente: NSObject, WCSessionDelegate {
    static let shared = RelojPuente()

    /// Lo enchufa FbeAppPlugin al cargarse (el pulso, a la web)
    var alPulso: ((Int) -> Void)?

    private var datos: String?
    private var vivo: [String: Any]?
    private let salud = HKHealthStore()

    private var sesion: WCSession? { WCSession.isSupported() ? WCSession.default : nil }

    func activar() {
        guard let s = sesion, s.delegate == nil else { return }
        s.delegate = self
        s.activate()
        // (tanda de diciembre) «Hecha» en la pantalla bloqueada: el reloj pasa al descanso a la vez
        NotificationCenter.default.addObserver(forName: .fbeDescanso, object: nil, queue: .main) { [weak self] n in
            guard (n.userInfo?["accion"] as? String) == "hecha", (n.userInfo?["origen"] as? String) != "reloj" else { return }
            self?.trasHecha(fin: (n.userInfo?["fin"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) })
        }
    }

    /// (tanda de diciembre) Lo que ve el reloj tras «Hecha»: una serie más y, si hay descanso detrás, su cuenta atrás
    private func trasHecha(fin: Date?) {
        guard var v = vivo, (v["modo"] as? String) == "serie" else { return }
        v["marca"] = nil
        v["hechas"] = ((v["hechas"] as? Int) ?? 0) + 1
        if let fin, fin > Date() {
            v["modo"] = "descanso"; v["fin"] = fin.timeIntervalSince1970; v["ini"] = Date().timeIntervalSince1970; v["serie"] = nil
        }
        vivo = v
        enviar(["vivo": v])
    }

    /// Lo de hoy (el JSON de los widgets, tal cual)
    func mandarDatos(_ json: String) {
        datos = json
        enviar(["datos": json])
    }

    /// La sesión en vivo. modo: "serie" (entre series) o "descanso" (con su final, en segundos desde 1970); nil al acabar.
    func mandarVivo(_ nuevo: [String: Any]?) {
        var v = nuevo
        // el descanso no sabe cuándo empezó la sesión: se queda el de antes
        if v != nil, v?["desde"] == nil, let d = vivo?["desde"] { v?["desde"] = d }
        // al empezar una sesión (no un descanso suelto), el reloj se abre en modo entreno (si lo hay y tiene la app)
        let empieza = vivo == nil && (v?["modo"] as? String) == "serie"
        vivo = v
        enviar(["vivo": v ?? [:]])
        if empieza { abrirEnReloj() }
    }

    private func abrirEnReloj() {
        guard let s = sesion, s.activationState == .activated, s.isPaired, s.isWatchAppInstalled, HKHealthStore.isHealthDataAvailable() else { return }
        let c = HKWorkoutConfiguration()
        c.activityType = .traditionalStrengthTraining
        c.locationType = .indoor
        salud.startWatchApp(with: c) { _, _ in }
    }

    private func contexto() -> [String: Any] {
        var c: [String: Any] = ["t": Date().timeIntervalSince1970]
        if let d = datos { c["datos"] = d }
        c["vivo"] = vivo ?? [:]
        return c
    }

    private func enviar(_ mensaje: [String: Any]) {
        guard let s = sesion, s.activationState == .activated, s.isPaired, s.isWatchAppInstalled else { return }
        try? s.updateApplicationContext(contexto())
        if s.isReachable { s.sendMessage(mensaje, replyHandler: nil, errorHandler: nil) }
    }

    // MARK: WCSessionDelegate

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        if activationState == .activated, datos != nil || vivo != nil { enviar([:]) }
    }
    func sessionDidBecomeInactive(_ session: WCSession) {}
    func sessionDidDeactivate(_ session: WCSession) { session.activate() }

    func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        recibir(message)
    }
    func session(_ session: WCSession, didReceiveMessage message: [String: Any], replyHandler: @escaping ([String: Any]) -> Void) {
        recibir(message)
        replyHandler(contexto())
    }

    private func recibir(_ m: [String: Any]) {
        if let bpm = m["bpm"] as? Int, bpm > 25, bpm < 250 {
            DispatchQueue.main.async { self.alPulso?(bpm) }
        }
        if let accion = m["accion"] as? String {
            DispatchQueue.main.async { if accion == "hecha" { self.hecha(m) } else { self.descanso(accion) } }
        }
    }

    /// (tanda de diciembre) «Hecha» desde el reloj, con los kilos y las repeticiones que se dejaron con la corona: se guarda
    /// para la sesión (SeriesHechas), el descanso empieza en el iPhone y en el reloj, y la web, si está despierta, lo apunta
    private func hecha(_ m: [String: Any]) {
        guard let marca = m["marca"] as? String, !marca.isEmpty, (vivo?["marca"] as? String) == marca else { return }
        let x = SeriesHechas.anadir(marca: marca, kg: m["kg"] as? Double, reps: m["reps"] as? Int)
        let descanso = (vivo?["descanso"] as? Int) ?? 0
        Task {
            var fin: Date? = nil
            #if canImport(ActivityKit)
            if #available(iOS 16.1, *) { fin = await Descanso.trasHecha(marca: marca) }
            #endif
            // (sin la actividad en vivo, la cuenta atrás y su aviso salen de aquí)
            if fin == nil, descanso > 0 { fin = Date().addingTimeInterval(TimeInterval(descanso)); AvisoDescanso.programar(fin: fin!, conservar: false) }
            await MainActor.run {
                var u = x; u["origen"] = "reloj"
                SeriesHechas.avisar(u, fin: fin)
                self.trasHecha(fin: fin)
            }
        }
    }

    /// «+30 s» y «Saltar» desde el reloj: lo mismo que los botones de la pantalla bloqueada (Descanso.swift), que la web
    /// recibe como evento «descanso»
    private func descanso(_ accion: String) {
        #if canImport(ActivityKit)
        guard #available(iOS 16.1, *) else { return }
        Task {
            switch accion {
            case "mas30":
                guard let fin = await Descanso.sumar(30) else { return }
                AvisoDescanso.programar(fin: fin)
                NotificationCenter.default.post(name: .fbeDescanso, object: nil, userInfo: ["accion": "mas30", "fin": fin.timeIntervalSince1970 * 1000])
                await MainActor.run {
                    if var v = self.vivo { v["fin"] = fin.timeIntervalSince1970; self.vivo = v; self.enviar(["vivo": v]) }
                }
            case "saltar":
                await Descanso.terminar()
                AvisoDescanso.quitar()
                NotificationCenter.default.post(name: .fbeDescanso, object: nil, userInfo: ["accion": "saltar"])
            default:
                break
            }
        }
        #endif
    }
}
