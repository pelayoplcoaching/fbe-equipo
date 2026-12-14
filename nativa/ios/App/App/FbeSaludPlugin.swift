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
        CAPPluginMethod(name: "medicacionDisponible", returnType: CAPPluginReturnPromise),
        // (nativas, 14/12/2026) 3: las sesiones en los anillos, con su pulso, y el esfuerzo; 10: la forma cardio (VO2max);
        // 11: las calorías y la proteína del día; 12: el ciclo (solo si la persona lo activa)
        CAPPluginMethod(name: "anillosEstado", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "anillosPoner", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "entrenoEmpezar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "esfuerzoEntreno", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "leerVO2max", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "leerCiclo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "escribirComida", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "escribirAnimo", returnType: CAPPluginReturnPromise)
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
        // (nativas 3) con «Tus sesiones en los anillos»: si el entreno ya lo lleva el iPhone (sin reloj), se guarda con su
        // final; si lo ha guardado (o lo va a guardar) el reloj, no se apunta otra vez
        if tipo == .traditionalStrengthTraining || tipo == .functionalStrengthTraining {
            if #available(iOS 26.0, *), EntrenoIphone.shared.activo {
                EntrenoIphone.shared.terminar(fin: fin) { ok in
                    if ok { call.resolve(["ok": true, "vivo": true]) } else { self.construir(tipo, inicio, fin, nombre, call) }
                }
                return
            }
            if RelojPuente.shared.relojGuarda(inicio: inicio, fin: fin) { call.resolve(["ok": true, "reloj": true]); return }
        }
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

    // MARK: (nativas, 14/12/2026)

    /// { si: si está puesto, reloj: si hay un Apple Watch con la app, iphone: si el iPhone puede llevar el entreno (iOS 26) }
    @objc func anillosEstado(_ call: CAPPluginCall) {
        var iphone = false
        if #available(iOS 26.0, *) { iphone = HKHealthStore.isHealthDataAvailable() }
        call.resolve(["si": RelojPuente.anillos, "reloj": RelojPuente.shared.hayReloj, "iphone": iphone])
    }

    /// anillosPoner({ si }): al ponerlo, Salud pide (una vez) apuntar entrenos y pulso, y leer entrenos (para el esfuerzo)
    @objc func anillosPoner(_ call: CAPPluginCall) {
        let si = call.getBool("si") ?? false
        RelojPuente.shared.ponerAjustes(anillos: si)
        guard si, HKHealthStore.isHealthDataAvailable() else { call.resolve(["si": si]); return }
        var escribir: Set<HKSampleType> = [HKObjectType.workoutType()]
        var leer: Set<HKObjectType> = [HKObjectType.workoutType()]
        if let fc = HKObjectType.quantityType(forIdentifier: .heartRate) { escribir.insert(fc); leer.insert(fc) }
        if #available(iOS 18.0, *) { escribir.insert(HKQuantityType(.workoutEffortScore)) }
        almacen.requestAuthorization(toShare: escribir, read: leer) { _, _ in call.resolve(["si": si]) }
    }

    /// entrenoEmpezar({ nombre }): al empezar la sesión, con los anillos puestos y sin reloj, el entreno en el iPhone (iOS 26)
    @objc func entrenoEmpezar(_ call: CAPPluginCall) {
        guard RelojPuente.anillos else { call.resolve(["empezado": false]); return }
        if RelojPuente.shared.hayReloj { call.resolve(["empezado": false, "reloj": true]); return }
        guard #available(iOS 26.0, *) else { call.resolve(["empezado": false]); return }
        EntrenoIphone.shared.empezar(nombre: call.getString("nombre") ?? "") { ok in call.resolve(["empezado": ok]) }
    }

    /// esfuerzoEntreno({ inicio, fin, rpe }): el esfuerzo de la sesión (1-10, el mismo que pide la app) como «esfuerzo» del
    /// entreno de Salud que coincide con la sesión (iOS 18). { ok }
    @objc func esfuerzoEntreno(_ call: CAPPluginCall) {
        guard #available(iOS 18.0, *), HKHealthStore.isHealthDataAvailable() else { call.resolve(["ok": false]); return }
        guard let inicio = fecha(call.getString("inicio")), let fin = fecha(call.getString("fin")), fin > inicio,
              let rpe = call.getDouble("rpe"), rpe >= 1, rpe <= 10 else { call.resolve(["ok": false]); return }
        let tipo = HKQuantityType(.workoutEffortScore)
        almacen.requestAuthorization(toShare: [tipo], read: [HKObjectType.workoutType()]) { [weak self] _, _ in
            guard let self else { return }
            let filtro = HKQuery.predicateForSamples(withStart: inicio.addingTimeInterval(-900), end: fin.addingTimeInterval(1800), options: [])
            let q = HKSampleQuery(sampleType: HKObjectType.workoutType(), predicate: filtro, limit: 10, sortDescriptors: nil) { _, muestras, _ in
                let solape: (HKWorkout) -> TimeInterval = { w in min(fin, w.endDate).timeIntervalSince(max(inicio, w.startDate)) }
                guard let w = (muestras as? [HKWorkout])?.filter({ solape($0) > 0 }).max(by: { solape($0) < solape($1) }) else {
                    call.resolve(["ok": false]); return
                }
                let m = HKQuantitySample(type: tipo, quantity: HKQuantity(unit: .appleEffortScore(), doubleValue: rpe.rounded()), start: w.startDate, end: w.endDate)
                Task {
                    let ok = (try? await self.almacen.relateWorkoutEffortSample(m, with: w, activity: nil)) ?? false
                    call.resolve(["ok": ok])
                }
            }
            self.almacen.execute(q)
        }
    }

    /// leerVO2max({ desde }): el VO2max que calcula el Apple Watch (mL/kg·min) -> { lista: [{ t (ms), valor }] }
    @objc func leerVO2max(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(), let tipo = HKObjectType.quantityType(forIdentifier: .vo2Max) else { call.resolve(["lista": []]); return }
        let desde = fecha(call.getString("desde")) ?? Date().addingTimeInterval(-90 * 86400)
        almacen.requestAuthorization(toShare: [], read: [tipo]) { [weak self] _, _ in
            guard let self else { return }
            let unidad = HKUnit.literUnit(with: .milli).unitDivided(by: HKUnit.gramUnit(with: .kilo).unitMultiplied(by: .minute()))
            let q = HKSampleQuery(sampleType: tipo, predicate: HKQuery.predicateForSamples(withStart: desde, end: Date(), options: []), limit: 400,
                                  sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]) { _, muestras, _ in
                let lista: [[String: Any]] = (muestras as? [HKQuantitySample] ?? []).compactMap { m in
                    let v = m.quantity.doubleValue(for: unidad)
                    guard v >= 10, v <= 90 else { return nil }
                    return ["t": m.startDate.timeIntervalSince1970 * 1000, "valor": (v * 10).rounded() / 10]
                }
                call.resolve(["lista": lista])
            }
            self.almacen.execute(q)
        }
    }

    /// leerCiclo({ desde }): los días de regla apuntados en Salud -> { lista: [{ t (ms), flujo, inicio }] }. Solo si la
    /// persona activa «Tu ciclo» en la app: entonces Salud pregunta.
    @objc func leerCiclo(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(), let tipo = HKObjectType.categoryType(forIdentifier: .menstrualFlow) else { call.resolve(["lista": []]); return }
        let desde = fecha(call.getString("desde")) ?? Date().addingTimeInterval(-120 * 86400)
        almacen.requestAuthorization(toShare: [], read: [tipo]) { [weak self] _, _ in
            guard let self else { return }
            let q = HKSampleQuery(sampleType: tipo, predicate: HKQuery.predicateForSamples(withStart: desde, end: Date(), options: []), limit: 500,
                                  sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]) { _, muestras, _ in
                let lista: [[String: Any]] = (muestras as? [HKCategorySample] ?? []).map { m in
                    ["t": m.startDate.timeIntervalSince1970 * 1000, "flujo": m.value,
                     "inicio": (m.metadata?[HKMetadataKeyMenstrualCycleStart] as? Bool) ?? false]
                }
                call.resolve(["lista": lista])
            }
            self.almacen.execute(q)
        }
    }

    /// escribirComida({ fecha: 'AAAA-MM-DD', kcal, proteina }): lo apuntado ese día, en Salud (energía y proteína de la
    /// dieta). Se sustituye lo que la app hubiera puesto antes ese día (solo lo suyo). { ok }
    @objc func escribirComida(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(),
              let energia = HKObjectType.quantityType(forIdentifier: .dietaryEnergyConsumed),
              let proteina = HKObjectType.quantityType(forIdentifier: .dietaryProtein),
              let dia = call.getString("fecha"), let ini = FbeSaludPlugin.dia.date(from: dia) else { call.resolve(["ok": false]); return }
        let kcal = call.getDouble("kcal").flatMap { $0 >= 0 && $0 <= 15000 ? $0 : nil }
        let prot = call.getDouble("proteina").flatMap { $0 >= 0 && $0 <= 1000 ? $0 : nil }
        guard kcal != nil || prot != nil else { call.resolve(["ok": false]); return }
        let finDia = ini.addingTimeInterval(86399)
        let fin = min(finDia, max(ini.addingTimeInterval(60), Date()))
        almacen.requestAuthorization(toShare: [energia, proteina], read: []) { [weak self] _, _ in
            guard let self else { return }
            let filtro = NSCompoundPredicate(andPredicateWithSubpredicates: [
                HKQuery.predicateForSamples(withStart: ini, end: finDia.addingTimeInterval(1), options: [.strictStartDate]),
                HKQuery.predicateForObjects(from: HKSource.default()),
            ])
            var nuevas: [HKQuantitySample] = []
            if let kcal { nuevas.append(HKQuantitySample(type: energia, quantity: HKQuantity(unit: .kilocalorie(), doubleValue: kcal.rounded()), start: ini, end: fin)) }
            if let prot { nuevas.append(HKQuantitySample(type: proteina, quantity: HKQuantity(unit: .gram(), doubleValue: (prot * 10).rounded() / 10), start: ini, end: fin)) }
            self.almacen.deleteObjects(of: energia, predicate: filtro) { _, _, _ in
                self.almacen.deleteObjects(of: proteina, predicate: filtro) { _, _, _ in
                    self.almacen.save(nuevas) { ok, _ in call.resolve(["ok": ok]) }
                }
            }
        }
    }

    /// escribirAnimo({ valor: 1-5, antes?: ms }): el ánimo del check-in, en Salud como «Estado de ánimo» del día (iOS 18).
    /// valor 1-5 → valencia -1, -0,5, 0, 0,5 y 1, sin etiquetas (la app no pregunta cuáles). Con «antes» (cuándo se apuntó
    /// el de ese check-in), se quita primero el que puso la app entonces (solo lo suyo), para no tener dos. { ok, t }
    @objc func escribirAnimo(_ call: CAPPluginCall) {
        guard #available(iOS 18.0, *) else { call.resolve(["ok": false, "motivo": "version"]); return }
        guard HKHealthStore.isHealthDataAvailable(), let valor = call.getInt("valor"), (1...5).contains(valor) else {
            call.resolve(["ok": false]); return
        }
        let tipo = HKSampleType.stateOfMindType()
        let antes = call.getDouble("antes").map { Date(timeIntervalSince1970: $0 / 1000) }
        almacen.requestAuthorization(toShare: [tipo], read: []) { [weak self] _, _ in
            guard let self else { return }
            let ahora = Date()
            let guardar = {
                let muestra = HKStateOfMind(date: ahora, kind: .dailyMood, valence: Double(valor - 3) / 2.0, labels: [], associations: [])
                self.almacen.save(muestra) { ok, _ in call.resolve(["ok": ok, "t": (ahora.timeIntervalSince1970 * 1000).rounded()]) }
            }
            guard let antes else { guardar(); return }
            let filtro = NSCompoundPredicate(andPredicateWithSubpredicates: [
                HKQuery.predicateForSamples(withStart: antes.addingTimeInterval(-300), end: antes.addingTimeInterval(300), options: []),
                HKQuery.predicateForObjects(from: HKSource.default()),
            ])
            self.almacen.deleteObjects(of: tipo, predicate: filtro) { _, _, _ in guardar() }
        }
    }

    private static let dia: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(identifier: "Europe/Madrid")
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()
}
