import Foundation
import Capacitor
import HealthKit

/// FBE Equipo y Salud: lo que no hace el plugin de Salud que usa la app (@capgo/capacitor-health, que lee los datos).
///   · pedirPermisos: una sola hoja de permisos para leer pasos, sueño, pulso en reposo y variabilidad, y apuntar entrenos.
///   · estadoEntrenos: si se puede apuntar entrenos ("si", "no" o "sin-pedir"; Salud sí dice esto de lo que se escribe).
///   · guardarEntreno: el entreno al terminar la sesión, con su tipo, su inicio y su final (cuenta para los anillos).
///   · guardarAtencionPlena({ minutos, fin? }): (mejoras nativas, 11/12) los protocolos de respiración y meditación como
///     «minutos de atención plena» (la primera vez, Salud pide el permiso de ese dato).
///   · medicacionSalud(): (tanda de diciembre, 14/12) los medicamentos que la persona tiene en Salud y elige compartir (iOS 26:
///     Salud pregunta medicamento a medicamento). Solo su nombre y su apodo, de los que sigue tomando (no los archivados); la
///     web los reconoce con los nombres de Pauta Activa y solo se guardan si confirma su lista.
/// Desde la web: Capacitor.Plugins.FbeSalud (ui/salud-nativa.js). Se registra en ViewController.swift.
@objc(FbeSaludPlugin)
public class FbeSaludPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FbeSaludPlugin"
    public let jsName = "FbeSalud"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "pedirPermisos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "estadoEntrenos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "guardarEntreno", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "guardarAtencionPlena", returnType: CAPPluginReturnPromise),
        // (tanda de diciembre) la medicación que la persona tiene en Salud (iOS 26), para «Tu medicación y el ejercicio»
        CAPPluginMethod(name: "medicacionSalud", returnType: CAPPluginReturnPromise),
        // (Opción B) ¿se puede traer? (iOS 26 y Salud en este móvil), sin preguntar nada: para enseñar o no la fila en Perfil
        CAPPluginMethod(name: "medicacionDisponible", returnType: CAPPluginReturnPromise)
    ]

    private let almacen = HKHealthStore()
    private static let sinPermiso = "Sin permiso para apuntar entrenos en Salud: dalo en la app Salud (tu foto → Apps y servicios → FBE Equipo)"

    // Los nombres que usa la web (los mismos que @capgo/capacitor-health)
    private func tipoLectura(_ nombre: String) -> HKObjectType? {
        switch nombre {
        case "steps": return HKObjectType.quantityType(forIdentifier: .stepCount)
        case "sleep": return HKObjectType.categoryType(forIdentifier: .sleepAnalysis)
        case "restingHeartRate": return HKObjectType.quantityType(forIdentifier: .restingHeartRate)
        case "heartRateVariability": return HKObjectType.quantityType(forIdentifier: .heartRateVariabilitySDNN)
        default: return nil
        }
    }

    @objc func pedirPermisos(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else { call.reject("Salud no está disponible en este móvil"); return }
        let leer = Set((call.getArray("leer", String.self) ?? []).compactMap { tipoLectura($0) })
        var escribir = Set<HKSampleType>()
        if call.getBool("entrenos", false) { escribir.insert(HKObjectType.workoutType()) }
        almacen.requestAuthorization(toShare: escribir, read: leer) { ok, error in
            if let error = error { call.reject(error.localizedDescription); return }
            call.resolve(["ok": ok])
        }
    }

    @objc func guardarAtencionPlena(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(), let tipo = HKObjectType.categoryType(forIdentifier: .mindfulSession) else {
            call.resolve(["ok": false]); return
        }
        let minutos = min(max(call.getDouble("minutos") ?? 0, 1), 120)
        let fin = call.getDouble("fin").map { Date(timeIntervalSince1970: $0 / 1000) } ?? Date()
        let inicio = fin.addingTimeInterval(-minutos * 60)
        let guardar = {
            let muestra = HKCategorySample(type: tipo, value: HKCategoryValue.notApplicable.rawValue, start: inicio, end: fin)
            self.almacen.save(muestra) { ok, _ in call.resolve(["ok": ok]) }
        }
        switch almacen.authorizationStatus(for: tipo) {
        case .sharingAuthorized: guardar()
        case .sharingDenied: call.resolve(["ok": false])
        default:
            almacen.requestAuthorization(toShare: [tipo], read: []) { ok, _ in
                if ok && self.almacen.authorizationStatus(for: tipo) == .sharingAuthorized { guardar() } else { call.resolve(["ok": false]) }
            }
        }
    }

    @objc func estadoEntrenos(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else { call.resolve(["estado": "no"]); return }
        switch almacen.authorizationStatus(for: HKObjectType.workoutType()) {
        case .sharingAuthorized: call.resolve(["estado": "si"])
        case .sharingDenied: call.resolve(["estado": "no"])
        default: call.resolve(["estado": "sin-pedir"])
        }
    }

    // Los tipos de logica/integraciones.js (tipoSalud)
    private func actividad(_ tipo: String) -> HKWorkoutActivityType {
        switch tipo {
        case "flexibilidad": return .flexibility
        case "carrera": return .running
        case "bici": return .cycling
        case "remo": return .rowing
        case "eliptica": return .elliptical
        case "natacion": return .swimming
        case "caminar": return .walking
        case "cardio": return .mixedCardio
        default: return .traditionalStrengthTraining
        }
    }

    private static let fechaConDecimales: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f
    }()
    private static let fechaSinDecimales = ISO8601DateFormatter()
    private func fecha(_ texto: String?) -> Date? {
        guard let texto = texto else { return nil }
        return FbeSaludPlugin.fechaConDecimales.date(from: texto) ?? FbeSaludPlugin.fechaSinDecimales.date(from: texto)
    }

    @objc func guardarEntreno(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else { call.reject("Salud no está disponible en este móvil"); return }
        guard let inicio = fecha(call.getString("inicio")), let fin = fecha(call.getString("fin")), fin > inicio else {
            call.reject("Faltan el inicio y el final del entreno")
            return
        }
        let tipo = actividad(call.getString("tipo") ?? "fuerza")
        let nombre = call.getString("nombre") ?? ""
        let entrenos = HKObjectType.workoutType()
        switch almacen.authorizationStatus(for: entrenos) {
        case .sharingAuthorized:
            construir(tipo, inicio, fin, nombre, call)
        case .sharingDenied:
            call.reject(FbeSaludPlugin.sinPermiso)
        default:
            // (la primera vez: la hoja de permisos de Salud, y luego se apunta)
            almacen.requestAuthorization(toShare: Set<HKSampleType>([entrenos]), read: nil) { [weak self] _, error in
                if let error = error { call.reject(error.localizedDescription); return }
                guard let self = self else { return }
                if self.almacen.authorizationStatus(for: entrenos) != .sharingAuthorized { call.reject(FbeSaludPlugin.sinPermiso); return }
                self.construir(tipo, inicio, fin, nombre, call)
            }
        }
    }

    private func construir(_ tipo: HKWorkoutActivityType, _ inicio: Date, _ fin: Date, _ nombre: String, _ call: CAPPluginCall, otraVez: Bool = true) {
        let configuracion = HKWorkoutConfiguration()
        configuracion.activityType = tipo
        if tipo == .swimming { configuracion.swimmingLocationType = .unknown }
        let builder = HKWorkoutBuilder(healthStore: almacen, configuration: configuracion, device: HKDevice.local())
        builder.beginCollection(withStart: inicio) { [weak self] ok, error in
            guard ok else {
                // (natación sin saber si es en piscina o en el mar: si Salud no la acepta así, va como cardio)
                if tipo == .swimming, otraVez, let self = self { self.construir(.mixedCardio, inicio, fin, nombre, call, otraVez: false); return }
                call.reject(error?.localizedDescription ?? "No se ha podido apuntar en Salud")
                return
            }
            var datos: [String: Any] = [HKMetadataKeyWorkoutBrandName: "FBE Equipo"]
            if !nombre.isEmpty { datos["FBESesion"] = nombre }
            builder.addMetadata(datos) { _, _ in
                builder.endCollection(withEnd: fin) { ok, error in
                    guard ok else { call.reject(error?.localizedDescription ?? "No se ha podido apuntar en Salud"); return }
                    builder.finishWorkout { entreno, error in
                        if let error = error { call.reject(error.localizedDescription); return }
                        call.resolve(["ok": entreno != nil])
                    }
                }
            }
        }
    }

    @objc func medicacionDisponible(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else { call.resolve(["si": false]); return }
        if #available(iOS 26.0, *) { call.resolve(["si": true]) } else { call.resolve(["si": false]) }
    }

    @objc func medicacionSalud(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else { call.resolve(["estado": "no", "lista": []]); return }
        guard #available(iOS 26.0, *) else { call.resolve(["estado": "viejo", "lista": []]); return }
        almacen.requestPerObjectReadAuthorization(for: HKObjectType.userAnnotatedMedicationType(), predicate: nil) { [weak self] _, error in
            guard let self else { return }
            if let error { call.reject(error.localizedDescription); return }
            Task {
                do {
                    let filas = try await HKUserAnnotatedMedicationQueryDescriptor().result(for: self.almacen)
                    let lista: [[String: Any]] = filas.filter { !$0.isArchived }.prefix(60).map { m in
                        ["nombre": String(m.medication.displayText.prefix(160)), "apodo": String((m.nickname ?? "").prefix(80))]
                    }
                    call.resolve(["estado": "si", "lista": lista])
                } catch {
                    call.reject(error.localizedDescription)
                }
            }
        }
    }
}
