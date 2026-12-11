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
///   · descansoEmpezar({ fin, inicio?, serie?, ejercicio?, ahora? }), descansoTerminar() y descansoEstado()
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
        CAPPluginMethod(name: "guardarRemitente", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "descansoEstado", returnType: CAPPluginReturnPromise)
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

    @objc func borrar(_ call: CAPPluginCall) {
        AlmacenWidgets.borrarTodo()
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
        #if canImport(ActivityKit)
        if #available(iOS 16.1, *) {
            let inicio = min(fecha(call, "inicio") ?? Date(), fin)
            var estado = DescansoAtributos.ContentState(inicio: inicio, fin: fin, serie: call.getString("serie"), ejercicio: call.getString("ejercicio"), ahora: call.getString("ahora"))
            estado.sesion = call.getString("sesion").map { String($0.prefix(40)) }
            estado.hechas = call.getInt("hechas")
            estado.total = call.getInt("total")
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
        #if canImport(ActivityKit)
        if #available(iOS 16.1, *) {
            let desde = min(fecha(call, "desde") ?? Date(), Date())
            var estado = DescansoAtributos.ContentState(inicio: desde, fin: desde, serie: call.getString("siguiente"), ejercicio: call.getString("ejercicio"), ahora: nil)
            estado.modo = "serie"
            estado.sesion = call.getString("sesion").map { String($0.prefix(40)) }
            estado.hechas = call.getInt("hechas")
            estado.total = call.getInt("total")
            Task {
                await Descanso.empezar(estado)
                call.resolve(["ok": true])
            }
            return
        }
        #endif
        call.resolve(["ok": false])
    }

    @objc func descansoTerminar(_ call: CAPPluginCall) {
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
