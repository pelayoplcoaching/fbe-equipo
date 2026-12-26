import Foundation
import WatchConnectivity
import WatchKit
import WidgetKit

/// (Apple Watch) Lo que llega del iPhone: lo de hoy (el JSON de los widgets, DatosWidgets) y la sesión en vivo.
/// Lo de hoy se guarda en el reloj (AlmacenWidgets) para tenerlo al abrir aunque el iPhone no esté cerca.
@MainActor
final class ConexionReloj: NSObject, ObservableObject, WCSessionDelegate {
    static let shared = ConexionReloj()

    @Published var datos: DatosWidgets?
    @Published var vivo: SesionVivaReloj?
    /// Si el iPhone está a mano para recibir «+30 s» y «Saltar»
    @Published var alcanzable = false
    /// (1.0.10, F27) los últimos mensajes del chat con tu coach (si lo has encendido en el iPhone) y su nombre
    @Published var mensajes: [MensajeReloj] = []
    @Published var coach: String?
    private static let claveMensajes = "fbe-reloj-mensajes"

    private var avisoDescanso: Task<Void, Never>?
    /// (capturas para el App Store) con datos de ejemplo, sin iPhone: solo en las compilaciones de prueba
    private var demo = false
    #if DEBUG
    /// (capturas de repaso: -capturas rpe) «¿Qué RPE?» ya abierta
    static var abrirRpe = false
    /// (belleza 2, capturas de repaso: -capturas lista | pulso) la página de la sesión que se ve al abrir (1, la serie)
    static var paginaDemo = 1
    #endif

    override init() {
        super.init()
        datos = AlmacenWidgets.datos()
        if let d = UserDefaults.standard.data(forKey: Self.claveMensajes), let g = try? JSONDecoder().decode(MensajesGuardados.self, from: d) {
            mensajes = g.m
            coach = g.c
        }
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
            vivo = SesionVivaReloj(["modo": "descanso", "sesion": "Pierna A", "ejercicio": "Sentadilla", "serie": "Serie 4 de 4", "ahora": "100 kg × 6", "hechas": 7, "total": 19, "fin": ahora + 95, "ini": ahora - 55, "desde": ahora - 1500,
                                    "plan": [["m": "demo:4", "e": "Sentadilla", "s": "Serie 4 de 4", "kg": 100.0, "reps": 6, "d": 150]]])
            EntrenoReloj.shared.demo(bpm: 118)
        case "serie", "lista", "pulso":
            // (belleza 2) la serie como se ve de verdad: con sus kilos y repeticiones para apuntarla desde el reloj
            vivo = SesionVivaReloj(["modo": "serie", "sesion": "Pierna A", "ejercicio": "Prensa", "serie": "Serie 2 de 3 · 160 kg × 10", "hechas": 11, "total": 19, "desde": ahora - 2400,
                                    "marca": "demo:2", "kg": 160.0, "reps": 10, "unidad": "kg", "paso": 2.5])
            EntrenoReloj.shared.demo(bpm: 134)
            // (capturas de repaso, no van al App Store) las páginas de los lados
            ConexionReloj.paginaDemo = escena == "lista" ? 0 : escena == "pulso" ? 2 : 1
        case "hecha":
            // (capturas de repaso, no van al App Store) la sesión ya hecha, con la racha
            datos = (try? JSONDecoder().decode(DatosWidgets.self, from: Data(json.replacingOccurrences(of: "\"estado\":\"entreno\"", with: "\"estado\":\"hecha\"").replacingOccurrences(of: "\"hechas\":2,\"total\":4}", with: "\"hechas\":3,\"total\":4,\"racha\":7}").replacingOccurrences(of: "{\"l\":\"V\",\"e\":\"hoy\"}", with: "{\"l\":\"V\",\"e\":\"hecho\"}").utf8)))
        case "vacio":
            datos = nil
        case "rpe":
            // (capturas de repaso, no van al App Store) la serie con RPE en la pauta y «¿Qué RPE?» abierta
            vivo = SesionVivaReloj(["modo": "serie", "sesion": "Pierna A", "ejercicio": "Prensa", "serie": "Serie 2 de 3 · 160 kg × 10", "hechas": 11, "total": 19, "desde": ahora - 2400,
                                    "marca": "demo:2", "kg": 160.0, "reps": 10, "unidad": "kg", "paso": 2.5, "rpe": 8.0])
            ConexionReloj.abrirRpe = true
            EntrenoReloj.shared.demo(bpm: 134)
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
        // (nativas 5) sin el iPhone, el descanso de aquí
        if !(s.activationState == .activated && s.isReachable) { accionSinIphone(accion); return }
        // (19/12/2026) «Saltar», con la serie que viene en el plan: sale aquí al momento, sin esperar al iPhone (dormido con
        // el móvil bloqueado, no la manda)
        if accion == "saltar", let v = vivo, v.modo == "descanso", let p = v.plan.first { siguienteTras?.cancel(); vivo = v.en(p) }
        // (excelsior 405) «+30 s» se siente como algo que sube; (406) «Saltar», como algo que baja: se distinguen sin mirar
        WKInterfaceDevice.current().play(accion == "mas30" ? .directionUp : .directionDown)
        s.sendMessage(["accion": accion], replyHandler: nil, errorHandler: nil)
    }

    /// (tanda de diciembre) «Hecha» desde el reloj: la serie (su marca), con los kilos y las repeticiones de la corona. La
    /// apunta el iPhone (la sesión de la app) y el descanso empieza allí y aquí
    func mandarHecha(marca: String, kg: Double?, reps: Int, rpe: Double? = nil) {
        let s = WCSession.default
        WKInterfaceDevice.current().play(.success)
        TempoReloj.shared.parar()
        var m: [String: Any] = ["accion": "hecha", "marca": marca, "reps": reps]
        if let kg { m["kg"] = kg }
        // (16/12/2026) el RPE elegido con la corona (si la serie lo pide y no se ha saltado)
        if let rpe { m["rpe"] = rpe }
        guard s.activationState == .activated, s.isReachable else { hechaSinIphone(m); return }
        // (si el mensaje no llega, se guarda para cuando vuelva el iPhone y se sigue aquí). (19/12/2026) Y si el iPhone dice
        // que no la ha podido tomar (la app se había cerrado y no sabe qué serie tocaba), igual: le llega aparte y se apunta
        s.sendMessage(m, replyHandler: { r in
            if (r["ok"] as? Bool) == false { Task { @MainActor in self.hechaSinIphone(m) } }
        }, errorHandler: { _ in Task { @MainActor in self.hechaSinIphone(m) } })
    }

    /// (1.0.10, F27) Contestar a tu coach desde el reloj: lo manda el iPhone (con la llave del móvil, sin abrir la app). true si
    /// ha salido; sin el iPhone cerca, false (no se guarda para luego: se dice y se puede contestar desde el iPhone)
    func responder(_ texto: String) async -> Bool {
        let t = texto.trimmingCharacters(in: .whitespacesAndNewlines)
        let s = WCSession.default
        guard !t.isEmpty, s.activationState == .activated, s.isReachable else { return false }
        let id = UUID().uuidString.lowercased()
        let ok: Bool = await withCheckedContinuation { c in
            s.sendMessage(["responder": String(t.prefix(1000)), "cliente": id], replyHandler: { r in c.resume(returning: (r["ok"] as? Bool) == true) },
                          errorHandler: { _ in c.resume(returning: false) })
        }
        if ok {
            mensajes = Array((mensajes + [MensajeReloj(id: id, de: "a", t: String(t.prefix(1000)), f: Date().timeIntervalSince1970)]).suffix(10))
            WKInterfaceDevice.current().play(.success)
        } else {
            WKInterfaceDevice.current().play(.failure)
        }
        return ok
    }

    /// (nativas 3) El entreno se ha guardado en Salud desde el reloj: el iPhone no lo apunta otra vez
    nonisolated static func avisarGuardado(inicio: Date, fin: Date) {
        let s = WCSession.default
        guard s.activationState == .activated else { return }
        s.transferUserInfo(["guardado": inicio.timeIntervalSince1970, "fin": fin.timeIntervalSince1970])
    }

    // MARK: (nativas 5) sin el iPhone

    /// Las series apuntadas aquí sin el iPhone (para no volver atrás si llega una sesión más vieja)
    @Published var sinIphone = 0
    private var siguienteTras: Task<Void, Never>?

    /// La serie se guarda para el iPhone (le llega en cuanto lo tenga cerca, aunque la app no esté abierta: la sesión la
    /// apunta a la hora en que se marcó) y el reloj sigue solo con el plan: el descanso y la serie siguiente
    private func hechaSinIphone(_ m: [String: Any]) {
        guard let v = vivo, let marca = m["marca"] as? String, v.marca == marca else { return }
        var u = m
        u["t"] = Date().timeIntervalSince1970 * 1000
        if WCSession.default.activationState == .activated { WCSession.default.transferUserInfo(u) }
        sinIphone += 1
        let i = v.plan.firstIndex { $0.m == marca }
        let siguiente = i.flatMap { $0 + 1 < v.plan.count ? v.plan[$0 + 1] : nil }
        var n = v
        n.hechas = (v.hechas ?? 0) + 1
        n.marca = nil
        let d = i.map { v.plan[$0].d } ?? (v.descanso ?? 0)
        // (19/12/2026) el plan sigue desde la serie que viene: en el descanso, la primera es la de después
        if let i { n.plan = Array(v.plan.dropFirst(i + 1)) }
        if let siguiente, d > 0 {
            n.modo = "descanso"; n.ini = Date(); n.fin = Date().addingTimeInterval(TimeInterval(d)); n.serie = siguiente.texto
            // (arriba, el ejercicio que viene, como en el descanso que manda el iPhone)
            if !siguiente.e.isEmpty { n.ejercicio = siguiente.e }
            vivo = n
            programarVibracion(n)
            esperarDescanso(siguiente)
        } else if let siguiente {
            vivo = n.en(siguiente)
        } else {
            n.modo = "serie"; n.serie = nil; n.tempo = nil
            vivo = n
        }
    }

    /// Al acabar el descanso de aquí, la serie siguiente del plan
    private func esperarDescanso(_ p: PasoReloj) {
        siguienteTras?.cancel()
        guard let fin = vivo?.fin else { return }
        siguienteTras = Task { @MainActor in
            try? await Task.sleep(nanoseconds: UInt64(max(0, fin.timeIntervalSinceNow) * 1_000_000_000))
            guard !Task.isCancelled, let v = self.vivo, v.modo == "descanso", v.fin == fin else { return }
            self.vivo = v.en(p)
        }
    }

    /// «+30 s» y «Saltar» en un descanso de aquí
    private func accionSinIphone(_ accion: String) {
        guard sinIphone > 0, var v = vivo, v.modo == "descanso", let fin = v.fin,
              let i = v.plan.firstIndex(where: { $0.texto == v.serie }) else { return }
        WKInterfaceDevice.current().play(accion == "mas30" ? .directionUp : .directionDown)
        v.fin = accion == "mas30" ? fin.addingTimeInterval(30) : Date()
        vivo = v
        programarVibracion(v)
        esperarDescanso(v.plan[i])
    }

    private func aplicar(_ c: [String: Any]) {
        // (1.0.10, F27) los mensajes: una lista vacía los borra del reloj (al apagarlo o al cerrar sesión en el iPhone)
        if let m = c["mensajes"] as? [String: Any], let lista = m["m"] as? [[String: Any]] {
            let nuevos = lista.compactMap { MensajeReloj($0) }
            if nuevos.isEmpty {
                mensajes = []
                coach = nil
                UserDefaults.standard.removeObject(forKey: Self.claveMensajes)
            } else {
                mensajes = nuevos
                coach = m["c"] as? String
                if let d = try? JSONEncoder().encode(MensajesGuardados(m: nuevos, c: coach)) { UserDefaults.standard.set(d, forKey: Self.claveMensajes) }
            }
        }
        if let json = c["datos"] as? String, let d = json.data(using: .utf8) {
            _ = AlmacenWidgets.guardarDatos(d)
            datos = AlmacenWidgets.datos()
            // (nativas 6) la esfera y el Smart Stack, al día
            WidgetCenter.shared.reloadAllTimelines()
        }
        if let a = c["ajustes"] as? [String: Any], let anillos = a["anillos"] as? Bool {
            UserDefaults.standard.set(anillos, forKey: EntrenoReloj.claveAnillos)
        }
        if let v = c["vivo"] as? [String: Any] {
            let antes = vivo
            let nueva = SesionVivaReloj(v)
            // (nativas 5) con series apuntadas aquí sin el iPhone, una sesión que aún no las tiene no hace volver atrás
            if sinIphone > 0, let a = antes, let b = nueva, a.desde == b.desde, (b.hechas ?? 0) < (a.hechas ?? 0) { return }
            sinIphone = 0
            siguienteTras?.cancel()
            if nueva?.marca != antes?.marca { TempoReloj.shared.parar() }
            vivo = nueva
            programarVibracion(nueva)
            // (19/12/2026, Pelayo: «no le deja pasar al siguiente», con una foto de «Serie 4 de 4» sin «Hecha») con el móvil
            // bloqueado la app del iPhone duerme y no manda la serie que viene al acabar el descanso: el descanso trae el plan
            // (la primera es esa serie) y, al llegar a cero, sale aquí sola, con sus kilos, sus repeticiones y «Hecha»
            if let n = nueva, n.modo == "descanso", let p = n.plan.first {
                if let f = n.fin, f > Date() { esperarDescanso(p) } else { vivo = n.en(p) }
            }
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
    /// (nativas 4) el tempo de la serie («3-1-1»): el reloj lo marca en la muñeca
    var tempo: String?
    /// (nativas 5) las series que vienen, para seguir sin el iPhone
    var plan: [PasoReloj] = []
    /// el descanso que va detrás de la serie que toca (segundos)
    var descanso: Int?
    /// (16/12/2026) si la serie pide RPE, el número con el que empieza la corona (se pregunta tras «Hecha»); nil si no lo pide
    var rpe: Double?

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
        tempo = d["tempo"] as? String
        plan = ((d["plan"] as? [[String: Any]]) ?? []).compactMap(PasoReloj.init)
        descanso = d["descanso"] as? Int
        rpe = ((d["rpe"] as? Double) ?? (d["rpe"] as? Int).map(Double.init)).flatMap { (6...10).contains($0) ? $0 : nil }
    }

    /// (nativas 5) La misma sesión, pasada a la serie `p` del plan (sin el iPhone)
    func en(_ p: PasoReloj) -> SesionVivaReloj {
        var v = self
        v.modo = "serie"; v.fin = nil; v.ini = nil
        v.ejercicio = p.e; v.serie = p.texto; v.marca = p.m; v.kg = p.kg; v.reps = p.reps; v.tempo = p.t; v.descanso = p.d; v.rpe = p.r
        return v
    }
}

/// (26/12/2026, vídeo de Pelayo) Mientras gira, la corona da valores de por medio (7,06, 7,58, 7,99) y solo al parar se queda
/// en uno de los suyos. Esto los deja siempre en uno que se puede marcar: cambia al pasar de la mitad del paso, de `antes` al
/// punto más cercano de la escala. La prueba lo ejecuta tal cual (test/reloj-rpe.test.mjs)
enum PuntoCorona {
    static func fijar(_ v: Double, antes: Double, paso: Double, desde: Double, hasta: Double) -> Double {
        guard paso > 0, abs(v - antes) >= paso / 2 else { return antes }
        let n = ((v - desde) / paso).rounded()
        return min(hasta, max(desde, desde + n * paso))
    }
}

/// (nativas 5) Una serie del plan: su marca, el ejercicio, cómo se llama («Serie 2 de 4»), lo propuesto, el descanso de
/// detrás y el tempo
struct PasoReloj: Equatable {
    var m: String
    var e: String
    var s: String
    var kg: Double?
    var reps: Int
    var d: Int
    var t: String?
    /// (16/12/2026) el RPE con el que empieza la corona, si esa serie lo pide
    var r: Double?

    init?(_ x: [String: Any]) {
        guard let m = x["m"] as? String, !m.isEmpty, let reps = x["reps"] as? Int else { return nil }
        self.m = m
        e = x["e"] as? String ?? ""
        s = x["s"] as? String ?? ""
        kg = x["kg"] as? Double ?? (x["kg"] as? Int).map(Double.init)
        self.reps = reps
        d = x["d"] as? Int ?? 0
        t = x["t"] as? String
        r = ((x["r"] as? Double) ?? (x["r"] as? Int).map(Double.init)).flatMap { (6...10).contains($0) ? $0 : nil }
    }

    /// «Serie 2 de 4 · 100 kg × 6» (como la serie que manda el iPhone)
    var texto: String {
        let carga = kg.map { "\(PasoReloj.cifraKg($0)) kg × \(reps)" } ?? "\(reps) reps."
        return s.isEmpty ? carga : "\(s) · \(carga)"
    }

    /// (19/12/2026) Los kilos con hasta dos decimales y coma: 100, 62,5, 1,25 (con uno, 1,25 salía «1,2»)
    static func cifraKg(_ k: Double) -> String {
        let r = (k * 100).rounded() / 100
        if r == r.rounded() { return String(Int(r)) }
        var t = String(format: "%.2f", r)
        if t.hasSuffix("0") { t.removeLast() }
        return t.replacingOccurrences(of: ".", with: ",")
    }
}

/// (1.0.10, F27) Un mensaje del chat en el reloj: de quién («c», tu coach; «a», tú), el texto y cuándo (segundos desde 1970)
struct MensajeReloj: Codable, Identifiable, Equatable {
    let id: String
    let de: String
    let t: String
    let f: Double?

    init(id: String, de: String, t: String, f: Double?) { self.id = id; self.de = de; self.t = t; self.f = f }
    init?(_ o: [String: Any]) {
        guard let id = o["id"] as? String, let de = o["de"] as? String, de == "c" || de == "a", let t = o["t"] as? String, !t.isEmpty else { return nil }
        self.init(id: id, de: de, t: t, f: o["f"] as? Double)
    }
    var mio: Bool { de == "a" }
    var fecha: Date? { f.map { Date(timeIntervalSince1970: $0) } }
}

struct MensajesGuardados: Codable {
    let m: [MensajeReloj]
    let c: String?
}
