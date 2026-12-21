import Foundation
import Capacitor
import WidgetKit
#if canImport(ActivityKit)
import ActivityKit
#endif

/// (Widgets) Lo que necesita la web para los widgets y el descanso en vivo:
///   · guardar({ json }): lo que enseñan los widgets (logica/widgets.js) y que se vuelvan a pintar
///   · recoger(): lo marcado desde los widgets sin abrir la app («Lo de hoy», «Me lo he comido»), y vacía la cola
///   · borrar(): al cerrar sesión, que los widgets no enseñen nada de nadie
///   · descansoEmpezar({ fin, inicio?, serie?, ejercicio?, ahora?, marca?, descanso?, rpe?, pasos?, desde? }), descansoTerminar()
///     y descansoEstado()
///   · evento «descanso» ({ accion: "mas30" | "saltar", fin? }) cuando se toca en la pantalla bloqueada
/// Desde la web: Capacitor.Plugins.FbeWidgets (ui/widgets-app.js). Se registra en ViewController.swift.
@objc(FbeWidgetsPlugin)
public class FbeWidgetsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FbeWidgetsPlugin"
    public let jsName = "FbeWidgets"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "guardar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "recoger", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "borrar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "descansoEmpezar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "descansoTerminar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sesionVivo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "descansoEtapa", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "guardarRemitente", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "guardarFotosAtletas", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "guardarFotoMenu", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "descansoEstado", returnType: CAPPluginReturnPromise),
        // (tanda de diciembre) las series marcadas «Hecha» fuera de la app (pantalla bloqueada, isla y reloj)
        CAPPluginMethod(name: "seriesHechas", returnType: CAPPluginReturnPromise),
        // (nativas 7) el token para que el servidor ponga la sesión de hoy en la pantalla bloqueada
        CAPPluginMethod(name: "vivoToken", returnType: CAPPluginReturnPromise),
        // (1.0.10, F27) los últimos mensajes del chat, al Apple Watch (si se ha encendido)
        CAPPluginMethod(name: "relojMensajes", returnType: CAPPluginReturnPromise)
    ]

    private var observador: NSObjectProtocol?

    override public func load() {
        observador = NotificationCenter.default.addObserver(forName: .fbeDescanso, object: nil, queue: .main) { [weak self] n in
            var datos: [String: Any] = [:]
            for (k, v) in n.userInfo ?? [:] { if let k = k as? String { datos[k] = v } }
            self?.notifyListeners("descanso", data: datos, retainUntilConsumed: true)
        }
    }

    deinit {
        if let o = observador { NotificationCenter.default.removeObserver(o) }
    }

    private func recargar() {
        WidgetCenter.shared.reloadAllTimelines()
    }

    @objc func guardar(_ call: CAPPluginCall) {
        guard let texto = call.getString("json"), let d = texto.data(using: .utf8) else { call.reject("Faltan los datos"); return }
        guard AlmacenWidgets.guardarDatos(d) else { call.reject("No se han podido guardar los datos de los widgets"); return }
        recargar()
        // (Mejoras nativas) lo que se puede apuntar con Siri («Apunta la creatina») cambia con lo de hoy
        if #available(iOS 17.0, *) { AtajosFBE.updateAppShortcutParameters() }
        // (Apple Watch) y al reloj, lo mismo
        RelojPuente.shared.mandarDatos(texto)
        call.resolve()
    }

    @objc func recoger(_ call: CAPPluginCall) {
        let marcas = AlmacenWidgets.recogerCola().map { m -> [String: Any] in
            ["tipo": m.tipo, "id": m.id, "hecho": m.hecho, "fecha": m.fecha, "t": m.t]
        }
        call.resolve(["marcas": marcas])
    }

    /// (mejoras nativas) El nombre y la foto del coach, para los avisos de sus mensajes (FBEAvisos). foto: base64 (JPEG o PNG)
    @objc func guardarRemitente(_ call: CAPPluginCall) {
        let foto = call.getString("foto").flatMap { Data(base64Encoded: $0, options: .ignoreUnknownCharacters) }
        let ok = AlmacenWidgets.guardarRemitente(.init(nombre: call.getString("nombre").map { String($0.prefix(40)) }, foto: foto))
        call.resolve(["ok": ok])
    }

    /// (1.0.10, F4) Las fotos de los atletas del coach (pequeñas), para sus avisos: { fotos: [{ id, foto (base64) }] }
    @objc func guardarFotosAtletas(_ call: CAPPluginCall) {
        var fotos: [String: Data] = [:]
        for x in (call.getArray("fotos") as? [[String: Any]]) ?? [] {
            if let id = x["id"] as? String, let b = x["foto"] as? String, let d = Data(base64Encoded: b, options: .ignoreUnknownCharacters) { fotos[id] = d }
        }
        call.resolve(["ok": true, "n": AlmacenWidgets.guardarFotosAtletas(fotos)])
    }

    /// (1.0.7) La foto del plato que toca, para «Menú de hoy»: { clave, foto } (foto: base64, WebP o JPEG de como mucho
    /// 150 KB). No recarga los widgets: la web manda justo después los datos (guardar), con menu.foto = clave
    @objc func guardarFotoMenu(_ call: CAPPluginCall) {
        guard let clave = call.getString("clave"),
              let datos = call.getString("foto").flatMap({ Data(base64Encoded: $0, options: .ignoreUnknownCharacters) }) else {
            call.reject("Falta la foto"); return
        }
        call.resolve(["ok": AlmacenWidgets.guardarFotoMenu(clave: clave, datos: datos)])
    }

    /// (nativas 7) El token de «empezar en la pantalla bloqueada» (iOS 17.2): con él, el servidor pone allí la sesión de hoy
    /// a la hora del recordatorio, sin abrir la app. { token } (hex) o { token: null } si aún no lo ha dado el sistema; cuando
    /// llega (o cambia), avisa con el evento «vivoToken».
    private static let claveVivo = "fbe-vivo-token"
    private var oyendoVivo = false
    @objc func vivoToken(_ call: CAPPluginCall) {
        #if canImport(ActivityKit)
        if #available(iOS 17.2, *), !oyendoVivo {
            oyendoVivo = true
            Task { [weak self] in
                for await t in Activity<DescansoAtributos>.pushToStartTokenUpdates {
                    let hex = t.map { String(format: "%02x", $0) }.joined()
                    UserDefaults.standard.set(hex, forKey: Self.claveVivo)
                    self?.notifyListeners("vivoToken", data: ["token": hex])
                }
            }
        }
        #endif
        call.resolve(["token": UserDefaults.standard.string(forKey: Self.claveVivo) ?? NSNull()])
    }

    /// (1.0.10, F27) relojMensajes({ mensajes: [{ id, de: 'c'|'a', t, f }], coach }): los últimos (10 como mucho, solo el texto)
    /// al Apple Watch, para leerlos y contestar desde él; una lista vacía los borra del reloj
    @objc func relojMensajes(_ call: CAPPluginCall) {
        let uuid = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$"
        let lista: [[String: Any]] = (call.getArray("mensajes", JSObject.self) ?? []).suffix(10).compactMap { o in
            guard let id = o["id"] as? String, id.range(of: uuid, options: .regularExpression) != nil,
                  let de = o["de"] as? String, de == "c" || de == "a", let t = o["t"] as? String, !t.isEmpty else { return nil }
            var m: [String: Any] = ["id": id, "de": de, "t": String(t.prefix(1000))]
            if let f = o["f"] as? Double { m["f"] = f } else if let f = o["f"] as? Int { m["f"] = Double(f) }
            return m
        }
        RelojPuente.shared.mandarMensajes(lista, coach: call.getString("coach").map { String($0.prefix(40)) })
        call.resolve(["mandados": lista.count])
    }

    @objc func borrar(_ call: CAPPluginCall) {
        AlmacenWidgets.borrarTodo()
        // (1.0.10, F27) y los mensajes del reloj
        RelojPuente.shared.mandarMensajes([], coach: nil)
        recargar()
        call.resolve()
    }

    /// Las fechas llegan en milisegundos (Date.now() de la web)
    private func fecha(_ call: CAPPluginCall, _ clave: String) -> Date? {
        guard let ms = call.getDouble(clave), ms > 0 else { return nil }
        return Date(timeIntervalSince1970: ms / 1000)
    }

    @objc func descansoEmpezar(_ call: CAPPluginCall) {
        guard let fin = fecha(call, "fin"), fin > Date() else { call.resolve(["ok": false]); return }
        let marca = call.getString("marca").map { String($0.prefix(80)) }.flatMap { $0.isEmpty ? nil : $0 }
        var v = vivoReloj(call, modo: "descanso", fin: fin)
        // (19/12/2026, Pelayo: «no le deja pasar al siguiente» y «en el descanso no ve el peso y las repeticiones») y, para el
        // reloj, las series que vienen (la primera, la de después del descanso): enseña sus kilos y repeticiones y, al acabar,
        // la pone sola con su «Hecha», aunque la app se duerma con el móvil bloqueado
        if marca != nil, let plan = call.getArray("plan") as? [[String: Any]], !plan.isEmpty {
            v["plan"] = Array(plan.prefix(30)).map(RelojPuente.limpiarPaso)
            if let u = call.getString("unidad") { v["unidad"] = u == "lb" ? "lb" : "kg" }
        }
        RelojPuente.shared.mandarVivo(v)
        // (18/12/2026) las series que vienen (para pasar de una a otra en la pantalla bloqueada sin la app); sin serie que
        // marcar, se olvidan las de antes
        PasosBloqueo.guardar(marca == nil ? nil : call.getArray("pasos") as? [[String: Any]], desde: fecha(call, "desde"))
        #if canImport(ActivityKit)
        if #available(iOS 16.1, *) {
            let inicio = min(fecha(call, "inicio") ?? Date(), fin)
            var estado = DescansoAtributos.ContentState(inicio: inicio, fin: fin, serie: call.getString("serie"), ejercicio: call.getString("ejercicio"), ahora: call.getString("ahora"))
            Descanso.olvidarEtapa()
            estado.sesion = call.getString("sesion").map { String($0.prefix(40)) }
            estado.hechas = call.getInt("hechas")
            estado.total = call.getInt("total")
            // (18/12/2026) Pelayo: «en el widget no sale el RPE». Con el móvil bloqueado la app duerme y no puede cambiar la
            // tarjeta al acabar el descanso; así que el descanso ya lleva la serie que viene (su marca, el descanso de detrás y
            // el RPE pautado) y, al llegar a cero, la tarjeta enseña sola sus botones («Hecha» o los cinco de RPE)
            if let marca {
                estado.marca = marca
                estado.descanso = call.getInt("descanso").map { min(max(0, $0), 900) }
                estado.rpe = call.getDouble("rpe").flatMap { RPEBloqueo.centro($0) }
            }
            Task {
                await Descanso.empezar(estado)
                call.resolve(["ok": true])
            }
            return
        }
        #endif
        call.resolve(["ok": false])
    }

    /// (mejoras nativas) La sesión entera en vivo, entre descanso y descanso: el nombre, el reloj de la sesión, lo que
    /// toca y las series hechas. desde: cuándo empezó (ms)
    @objc func sesionVivo(_ call: CAPPluginCall) {
        var v = vivoReloj(call, modo: "serie", fin: nil)
        if let d = fecha(call, "desde") { v["desde"] = d.timeIntervalSince1970 }
        v["serie"] = call.getString("siguiente").map { String($0.prefix(60)) }
        // (tanda de diciembre) para «Hecha» en el reloj: la serie, sus kilos (en la unidad de la app) y repeticiones, y el descanso
        let marca = call.getString("marca").map { String($0.prefix(80)) }
        if let m = marca { v["marca"] = m }
        if let kg = call.getDouble("kg") { v["kg"] = kg }
        if let reps = call.getInt("reps") { v["reps"] = reps }
        if let d = call.getInt("descanso") { v["descanso"] = d }
        if let u = call.getString("unidad") { v["unidad"] = u == "lb" ? "lb" : "kg" }
        if let p = call.getDouble("paso"), p > 0 { v["paso"] = p }
        // (nativas 4 y 5) el tempo y las series que vienen, solo para el reloj
        if let t = call.getString("tempo"), !t.isEmpty { v["tempo"] = String(t.prefix(12)) }
        // (16/12/2026) si la serie pide RPE, el número con el que empieza la corona en el reloj (lo pregunta tras «Hecha»)
        if let r = call.getDouble("rpe"), r >= 6, r <= 10 { v["rpe"] = r }
        if let plan = call.getArray("plan") as? [[String: Any]] { v["plan"] = Array(plan.prefix(30)).map(RelojPuente.limpiarPaso) }
        RelojPuente.shared.mandarVivo(v)
        // (18/12/2026) y las series que vienen, para que tras marcar una en la pantalla bloqueada la siguiente salga sola
        PasosBloqueo.guardar(marca == nil ? nil : call.getArray("pasos") as? [[String: Any]], desde: fecha(call, "desde"))
        #if canImport(ActivityKit)
        if #available(iOS 16.1, *) {
            let desde = min(fecha(call, "desde") ?? Date(), Date())
            var estado = DescansoAtributos.ContentState(inicio: desde, fin: desde, serie: call.getString("siguiente"), ejercicio: call.getString("ejercicio"), ahora: nil)
            estado.modo = "serie"
            estado.sesion = call.getString("sesion").map { String($0.prefix(40)) }
            estado.hechas = call.getInt("hechas")
            estado.total = call.getInt("total")
            estado.marca = marca
            estado.descanso = call.getInt("descanso").map { min(max(0, $0), 900) }
            // (18/12/2026) y en la pantalla bloqueada y la isla: con él, los cinco botones de RPE en vez de «Hecha»
            // (18/12/2026, Pelayo: «Sí, siempre») el de la pantalla bloqueada viene aparte (rpeBloqueo): también sin pautado
            estado.rpe = marca == nil ? nil : (call.getDouble("rpeBloqueo") ?? call.getDouble("rpe")).flatMap { RPEBloqueo.centro($0) }
            estado.etapa = Descanso.etapaVigente()
            Task {
                await Descanso.empezar(estado)
                call.resolve(["ok": true])
            }
            return
        }
        #endif
        call.resolve(["ok": false])
    }

    /// (App Store, 15/12/2026) La etapa de «La travesía» del descanso que acaba: { texto } («312 m · 12 estrellas»)
    @objc func descansoEtapa(_ call: CAPPluginCall) {
        #if canImport(ActivityKit)
        if #available(iOS 16.1, *) {
            let texto = call.getString("texto")
            Task {
                await Descanso.ponerEtapa(texto)
                call.resolve(["ok": true])
            }
            return
        }
        #endif
        call.resolve(["ok": false])
    }

    @objc func descansoTerminar(_ call: CAPPluginCall) {
        RelojPuente.shared.mandarVivo(nil)
        PasosBloqueo.olvidar()
        #if canImport(ActivityKit)
        if #available(iOS 16.1, *) {
            Task {
                await Descanso.terminar()
                call.resolve()
            }
            return
        }
        #endif
        call.resolve()
    }

    /// (Apple Watch) Lo de la sesión en vivo para el reloj (RelojPuente): textos cortos y fechas en segundos
    private func vivoReloj(_ call: CAPPluginCall, modo: String, fin: Date?) -> [String: Any] {
        var v: [String: Any] = ["modo": modo]
        if let fin {
            v["fin"] = fin.timeIntervalSince1970
            // (belleza, 12/12) el principio del descanso, para el aro que se vacía en el reloj (como en la pantalla bloqueada)
            v["ini"] = min(fecha(call, "inicio") ?? Date(), fin).timeIntervalSince1970
        }
        for k in ["sesion", "ejercicio", "serie", "ahora"] { if let x = call.getString(k), !x.isEmpty { v[k] = String(x.prefix(60)) } }
        for k in ["hechas", "total"] { if let n = call.getInt(k) { v[k] = n } }
        return v
    }

    /// (tanda de diciembre) Las series marcadas «Hecha» fuera de la app, para apuntarlas (y se olvidan aquí)
    @objc func seriesHechas(_ call: CAPPluginCall) {
        call.resolve(["lista": SeriesHechas.tomar()])
    }

    @objc func descansoEstado(_ call: CAPPluginCall) {
        #if canImport(ActivityKit)
        if #available(iOS 16.1, *), let a = Descanso.actual {
            call.resolve(["activo": true, "fin": a.contentState.fin.timeIntervalSince1970 * 1000])
            return
        }
        #endif
        call.resolve(["activo": false])
    }
}
