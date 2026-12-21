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
    /// (nativas 3) el pulso del entreno del propio iPhone (EntrenoIphone), con una banda emparejada
    var alPulsoSalud: ((Int) -> Void)?

    private var datos: String?
    private var vivo: [String: Any]?
    /// (1.0.10, F27) los últimos mensajes del chat ({ m: [...], c: coach }); nil: nada que decir en esta sesión de la app
    private var mensajes: [String: Any]?
    /// (nativas 3) cuándo llegó pulso del reloj por primera y por última vez en esta sesión
    private var pulsoDesde: Date?
    private var pulsoHasta: Date?
    static let claveAnillos = "fbe-anillos"
    private static let claveGuardados = "fbe-reloj-guardados"
    /// (nativas 3) «Tus sesiones en los anillos»: el entreno lo guarda en Salud el reloj (o el iPhone, sin reloj)
    static var anillos: Bool { UserDefaults.standard.bool(forKey: claveAnillos) }
    private let salud = HKHealthStore()

    private var sesion: WCSession? { WCSession.isSupported() ? WCSession.default : nil }

    func activar() {
        guard let s = sesion, s.delegate == nil else { return }
        s.delegate = self
        s.activate()
        // (tanda de diciembre) «Hecha» en la pantalla bloqueada: el reloj pasa al descanso a la vez
        NotificationCenter.default.addObserver(forName: .fbeDescanso, object: nil, queue: .main) { [weak self] n in
            guard (n.userInfo?["accion"] as? String) == "hecha", (n.userInfo?["origen"] as? String) != "reloj" else { return }
            self?.trasHecha(marca: n.userInfo?["marca"] as? String, fin: (n.userInfo?["fin"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) })
        }
    }

    /// (tanda de diciembre) Lo que ve el reloj tras «Hecha»: una serie más y, si hay descanso detrás, su cuenta atrás.
    /// (19/12/2026, Pelayo: «no le deja pasar al siguiente») Con el móvil bloqueado la app duerme y no manda la serie que
    /// viene: el descanso lleva el plan desde ella (el reloj enseña sus kilos y repeticiones y, al acabar, la pone sola con su
    /// «Hecha»); sin descanso detrás (superserie), la siguiente ya. marca: la que se marcó (la que toca o, si el reloj ya ha
    /// pasado solo a la que venía tras el descanso, la primera del plan)
    private func trasHecha(marca: String?, fin: Date?) {
        guard var v = vivo else { return }
        if (v["modo"] as? String) != "serie" || (marca != nil && (v["marca"] as? String) != marca) {
            guard let marca, let p = Self.pasoDel(v, marca) else { return }
            v = Self.en(v, p)
        }
        let plan = (v["plan"] as? [[String: Any]]) ?? []
        let i = plan.firstIndex { ($0["m"] as? String) == (v["marca"] as? String) }
        let resto: [[String: Any]] = i.map { Array(plan.dropFirst($0 + 1)) } ?? []
        v["marca"] = nil
        v["hechas"] = ((v["hechas"] as? Int) ?? 0) + 1
        if let fin, fin > Date() {
            v["modo"] = "descanso"; v["fin"] = fin.timeIntervalSince1970; v["ini"] = Date().timeIntervalSince1970; v["serie"] = nil
            v["plan"] = resto
            // (arriba, el ejercicio que viene, como en el descanso que manda la app)
            if let e = resto.first?["e"] as? String, !e.isEmpty { v["ejercicio"] = e }
        } else if let p = resto.first {
            v["plan"] = resto
            v = Self.en(v, p)
        } else {
            v["serie"] = nil; v["plan"] = nil
        }
        vivo = v
        enviar(["vivo": v])
    }

    /// (19/12/2026) La serie `marca` del plan de la sesión del reloj, si está
    private static func pasoDel(_ v: [String: Any], _ marca: String) -> [String: Any]? {
        (v["plan"] as? [[String: Any]])?.first { ($0["m"] as? String) == marca }
    }

    /// (19/12/2026) La sesión del reloj pasada a la serie `p` del plan (como SesionVivaReloj.en en el reloj)
    private static func en(_ v: [String: Any], _ p: [String: Any]) -> [String: Any] {
        var n = v
        n["modo"] = "serie"; n["fin"] = nil; n["ini"] = nil
        n["marca"] = p["m"]; n["kg"] = p["kg"]; n["reps"] = p["reps"]; n["tempo"] = p["t"]; n["descanso"] = p["d"]; n["rpe"] = p["r"]
        if let e = p["e"] as? String, !e.isEmpty { n["ejercicio"] = e }
        n["serie"] = textoPaso(p, unidad: v["unidad"] as? String)
        return n
    }

    /// (19/12/2026) «Serie 2 de 4 · 1,25 kg × 8» (como lo escribe el reloj, PasoReloj.texto)
    static func textoPaso(_ p: [String: Any], unidad: String?) -> String? {
        let s = (p["s"] as? String) ?? ""
        guard let reps = p["reps"] as? Int else { return s.isEmpty ? nil : s }
        var carga = "\(reps) reps."
        if let kg = p["kg"] as? Double {
            let r = (kg * 100).rounded() / 100
            var t = r == r.rounded() ? String(Int(r)) : String(format: "%.2f", r)
            if t.contains("."), t.hasSuffix("0") { t.removeLast() }
            carga = "\(t.replacingOccurrences(of: ".", with: ",")) \(unidad == "lb" ? "lb" : "kg") × \(reps)"
        }
        return s.isEmpty ? carga : "\(s) · \(carga)"
    }

    /// (1.0.10, F27) Los últimos mensajes del chat con tu coach (lista vacía: que el reloj los borre)
    func mandarMensajes(_ lista: [[String: Any]], coach: String?) {
        var m: [String: Any] = ["m": lista]
        if let coach, !coach.isEmpty { m["c"] = coach }
        mensajes = m
        enviar(["mensajes": m])
    }

    /// (1.0.10, F27) Lo que se contesta desde el reloj: se manda a tu coach con la llave del móvil (como «Escribir a mi coach»
    /// de Siri), aunque la app esté cerrada. Al reloj, si ha salido
    private func responderCoach(_ texto: String, cliente: String?, _ listo: @escaping ([String: Any]) -> Void) {
        let t = texto.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty, let llave = AjustesChat.actual().llaveViva else { listo(["ok": false]); return }
        let id = cliente.flatMap { $0.range(of: "^[0-9a-f-]{36}$", options: .regularExpression) != nil ? $0 : nil } ?? UUID().uuidString.lowercased()
        ChatAviso.pedir(llave, ["accion": "responder", "texto": String(t.prefix(4000)), "cliente": id], espera: 15) { r in listo(["ok": r != nil]) }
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
        // (nativas 3) la sesión se ha quitado: el entreno del iPhone, si lo hay, se guarda si no se termina en dos minutos
        if #available(iOS 26.0, *) {
            if v == nil, vivo != nil { EntrenoIphone.shared.cerrarPronto() } else if v != nil { EntrenoIphone.shared.seguir() }
        }
        vivo = v
        enviar(["vivo": v ?? [:]])
        if empieza { abrirEnReloj() }
    }

    /// (19/12/2026) Las calorías del entreno (activas y de reposo)
    static var tiposEnergia: [HKQuantityType] {
        [HKQuantityType.quantityType(forIdentifier: .activeEnergyBurned), HKQuantityType.quantityType(forIdentifier: .basalEnergyBurned)].compactMap { $0 }
    }

    private func abrirEnReloj() {
        guard let s = sesion, s.activationState == .activated, s.isPaired, s.isWatchAppInstalled, HKHealthStore.isHealthDataAvailable() else { return }
        let c = HKWorkoutConfiguration()
        c.activityType = .traditionalStrengthTraining
        c.locationType = .indoor
        // (19/12/2026, Pelayo: «no le registra calorías») con «Tus sesiones en los anillos», si aún no se ha pedido apuntar
        // las calorías (quien lo activó antes de esta versión), se pide aquí una vez: el reloj las recoge solo si puede
        // apuntarlas, y lo que se permite en el iPhone vale también para la app del reloj
        let falta = Self.anillos && Self.tiposEnergia.contains { salud.authorizationStatus(for: $0) == .notDetermined }
        guard falta else { salud.startWatchApp(with: c) { _, _ in }; return }
        let escribir = Set<HKSampleType>(Self.tiposEnergia.map { $0 as HKSampleType })
        let leer = Set<HKObjectType>(Self.tiposEnergia.map { $0 as HKObjectType })
        salud.requestAuthorization(toShare: escribir, read: leer) { [weak self] _, _ in
            self?.salud.startWatchApp(with: c) { _, _ in }
        }
    }

    /// (nativas 3) Los ajustes del reloj (de Ajustes de la app)
    func ponerAjustes(anillos: Bool) {
        UserDefaults.standard.set(anillos, forKey: Self.claveAnillos)
        enviar([:])
    }

    /// (nativas 3) Si hay un reloj con la app (entonces el entreno lo lleva él)
    var hayReloj: Bool {
        guard let s = sesion, s.activationState == .activated else { return false }
        return s.isPaired && s.isWatchAppInstalled
    }

    /// (nativas 3) Si el entreno de [inicio, fin] ya lo ha guardado (o lo va a guardar) el reloj: con los anillos puestos,
    /// si el reloj avisó de que lo guardó o si estuvo midiendo el pulso durante la sesión
    func relojGuarda(inicio: Date, fin: Date) -> Bool {
        guard Self.anillos else { return false }
        let guardados = (UserDefaults.standard.array(forKey: Self.claveGuardados) as? [[Double]]) ?? []
        let a = inicio.timeIntervalSince1970, b = fin.timeIntervalSince1970
        if guardados.contains(where: { $0.count == 2 && min(b, $0[1]) - max(a, $0[0]) > (b - a) * 0.3 }) { return true }
        if let d = pulsoDesde, let h = pulsoHasta, h > inicio, d < fin.addingTimeInterval(300) { return true }
        return false
    }

    /// (nativas 5) Una serie del plan, solo con lo que usa el reloj
    static func limpiarPaso(_ x: [String: Any]) -> [String: Any] {
        var p: [String: Any] = [:]
        if let m = x["m"] as? String { p["m"] = String(m.prefix(80)) }
        if let e = x["e"] as? String { p["e"] = String(e.prefix(60)) }
        if let s = x["s"] as? String { p["s"] = String(s.prefix(40)) }
        if let kg = x["kg"] as? Double { p["kg"] = kg } else if let kg = x["kg"] as? Int { p["kg"] = Double(kg) }
        if let r = x["reps"] as? Int { p["reps"] = r } else if let r = x["reps"] as? Double { p["reps"] = Int(r) }
        if let d = x["d"] as? Int { p["d"] = d } else if let d = x["d"] as? Double { p["d"] = Int(d) }
        if let t = x["t"] as? String { p["t"] = String(t.prefix(12)) }
        // (16/12/2026) el RPE con el que empieza la corona, si esa serie lo pide
        if let r = (x["r"] as? Double) ?? (x["r"] as? Int).map(Double.init), r >= 6, r <= 10 { p["r"] = r }
        return p
    }

    private func contexto() -> [String: Any] {
        var c: [String: Any] = ["t": Date().timeIntervalSince1970, "ajustes": ["anillos": Self.anillos]]
        if let d = datos { c["datos"] = d }
        c["vivo"] = vivo ?? [:]
        if let m = mensajes { c["mensajes"] = m }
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
        // (19/12/2026) «Hecha» con respuesta: si no se ha podido tomar (la app se había cerrado y no sabe qué serie tocaba), el
        // reloj sigue solo y la manda aparte (transferUserInfo), que se apunta igual
        if (message["accion"] as? String) == "hecha" {
            let r: [String: Any] = Thread.isMainThread ? respuestaHecha(message) : DispatchQueue.main.sync { self.respuestaHecha(message) }
            replyHandler(r)
            return
        }
        // (1.0.10, F27) una respuesta a tu coach desde el reloj
        if let t = message["responder"] as? String {
            responderCoach(t, cliente: message["cliente"] as? String, replyHandler)
            return
        }
        recibir(message)
        replyHandler(contexto())
    }

    private func respuestaHecha(_ m: [String: Any]) -> [String: Any] {
        let ok = hecha(m)
        var c = contexto()
        c["ok"] = ok
        return c
    }

    /// (nativas 3 y 5) Lo que el reloj deja para cuando el iPhone lo tenga cerca: las series apuntadas sin el iPhone y el
    /// aviso de que guardó el entreno en Salud
    func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any] = [:]) {
        if let ini = userInfo["guardado"] as? Double, let fin = userInfo["fin"] as? Double, fin > ini {
            var l = (UserDefaults.standard.array(forKey: Self.claveGuardados) as? [[Double]]) ?? []
            l.append([ini, fin])
            UserDefaults.standard.set(Array(l.suffix(10)), forKey: Self.claveGuardados)
        }
        if (userInfo["accion"] as? String) == "hecha", let marca = userInfo["marca"] as? String, !marca.isEmpty {
            let t = (userInfo["t"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) } ?? Date()
            DispatchQueue.main.async {
                var x = SeriesHechas.anadir(marca: marca, t: t, kg: userInfo["kg"] as? Double, reps: userInfo["reps"] as? Int, rpe: userInfo["rpe"] as? Double)
                x["origen"] = "reloj"
                SeriesHechas.avisar(x, fin: nil)
            }
        }
    }

    private func recibir(_ m: [String: Any]) {
        if let bpm = m["bpm"] as? Int, bpm > 25, bpm < 250 {
            let ahora = Date()
            if pulsoDesde == nil || (pulsoHasta.map { ahora.timeIntervalSince($0) > 3 * 3600 } ?? true) { pulsoDesde = ahora }
            pulsoHasta = ahora
            DispatchQueue.main.async { self.alPulso?(bpm) }
        }
        if let accion = m["accion"] as? String {
            DispatchQueue.main.async { if accion == "hecha" { self.hecha(m) } else { self.descanso(accion) } }
        }
    }

    /// (tanda de diciembre) «Hecha» desde el reloj, con los kilos y las repeticiones que se dejaron con la corona: se guarda
    /// para la sesión (SeriesHechas), el descanso empieza en el iPhone y en el reloj, y la web, si está despierta, lo apunta
    @discardableResult
    private func hecha(_ m: [String: Any]) -> Bool {
        guard let marca = m["marca"] as? String, !marca.isEmpty, var v = vivo else { return false }
        if (v["marca"] as? String) != marca {
            // (19/12/2026) el reloj ha pasado solo a la serie que venía tras el descanso (aquí aún es el descanso): esa
            guard let p = Self.pasoDel(v, marca) else { return false }
            v = Self.en(v, p)
            vivo = v
        }
        let x = SeriesHechas.anadir(marca: marca, kg: m["kg"] as? Double, reps: m["reps"] as? Int, rpe: m["rpe"] as? Double)
        let descanso = (v["descanso"] as? Int) ?? 0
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
                self.trasHecha(marca: marca, fin: fin)
            }
        }
        return true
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
                // (19/12/2026) y aquí el descanso se acaba ya: el reloj pasa a la serie que viene aunque la web duerma
                await MainActor.run {
                    if var v = self.vivo, (v["modo"] as? String) == "descanso" { v["fin"] = Date().timeIntervalSince1970; self.vivo = v; self.enviar(["vivo": v]) }
                }
            default:
                break
            }
        }
        #endif
    }
}
