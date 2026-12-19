import Foundation
import Capacitor
import HealthKit
import WorkoutKit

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
        CAPPluginMethod(name: "escribirAnimo", returnType: CAPPluginReturnPromise),
        // (1.0.4, 15/12/2026) la salida de carrera, al Apple Watch (WorkoutKit); el pulso de un cardio de Salud, para el
        // tiempo en cada zona; y la perimenopausia o la menopausia que la persona apunta en Salud (iOS 27, solo si la activa)
        CAPPluginMethod(name: "carreraReloj", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pulsoEntreno", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "menopausiaDisponible", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "leerMenopausia", returnType: CAPPluginReturnPromise)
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
        // (19/12/2026, Pelayo: «no le registra calorías») las calorías del entreno (activas y de reposo): sin poder
        // apuntarlas, el entreno del reloj o del iPhone las deja a cero
        for t in RelojPuente.tiposEnergia { escribir.insert(t); leer.insert(t) }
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

    // MARK: - (1.0.4) La salida de carrera, al Apple Watch

    /// carreraReloj({ plan }): el plan de logica/carrera-reloj.js como entreno propio de la app Entreno del reloj
    /// (WorkoutKit, iOS 17): se programa para ahora y sale en la app Entreno del reloj (abrirlo desde el iPhone no se
    /// puede: openInWorkoutApp es solo de watchOS). Los programados de días pasados se quitan. -> { ok, motivo? }
    /// (motivo: «version», «sin-reloj», «sin-permiso», «plan»)
    @objc func carreraReloj(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else { call.resolve(["ok": false, "motivo": "version"]); return }
        guard let plan = call.getObject("plan") else { call.resolve(["ok": false, "motivo": "plan"]); return }
        Task {
            guard WorkoutScheduler.isSupported else { call.resolve(["ok": false, "motivo": "sin-reloj"]); return }
            let permiso = await WorkoutScheduler.shared.requestAuthorization()
            guard permiso == .authorized else { call.resolve(["ok": false, "motivo": "sin-permiso"]); return }
            let entreno = CarreraReloj.entreno(plan)
            let wp = WorkoutPlan(.custom(entreno), id: UUID())
            let cal = Calendar.current
            let hoy = cal.startOfDay(for: Date())
            // (las de días pasados ya no hacen falta y la app solo puede tener unas pocas programadas)
            let ya = await WorkoutScheduler.shared.scheduledWorkouts
            for s in ya {
                if let d = cal.date(from: s.date), d < hoy { await WorkoutScheduler.shared.remove(s.plan, at: s.date) }
            }
            await WorkoutScheduler.shared.schedule(wp, at: cal.dateComponents([.year, .month, .day, .hour, .minute], from: Date()))
            call.resolve(["ok": true])
        }
    }

    // MARK: - (1.0.4) El pulso de un cardio de Salud (para el tiempo en cada zona)

    /// pulsoEntreno({ id }): de un entreno de Salud (su UUID, el platformId que da @capgo/capacitor-health), sus
    /// pulsaciones -> { muestras: [[segundo desde el inicio, lpm]], duracion (s), zonasApple?: [s en Z1…Z5] }. Con iOS 27,
    /// también el tiempo en cada zona que calcula Salud (las zonas de Salud del atleta). Las muestras no se guardan: la web
    /// calcula con ellas el tiempo en las zonas de su coach y guarda solo eso, la media y el máximo.
    @objc func pulsoEntreno(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(), let id = call.getString("id"), let uuid = UUID(uuidString: id),
              let fc = HKObjectType.quantityType(forIdentifier: .heartRate) else { call.resolve([:]); return }
        almacen.requestAuthorization(toShare: [], read: [fc, HKObjectType.workoutType()]) { [weak self] _, _ in
            guard let self else { return }
            let q = HKSampleQuery(sampleType: .workoutType(), predicate: HKQuery.predicateForObject(with: uuid), limit: 1, sortDescriptors: nil) { _, res, _ in
                guard let w = res?.first as? HKWorkout else { call.resolve([:]); return }
                var out: [String: Any] = ["duracion": Int(w.duration.rounded())]
                #if compiler(>=6.4)
                if #available(iOS 27.0, *), let grupos = w.zoneGroupsByType, let g = grupos[fc] {
                    let d = g.zoneDurations.sorted { $0.zone.index < $1.zone.index }.map { Int($0.duration.rounded()) }
                    if d.count == 5 { out["zonasApple"] = d }
                }
                #endif
                let unidad = HKUnit.count().unitDivided(by: .minute())
                let qm = HKSampleQuery(sampleType: fc, predicate: HKQuery.predicateForSamples(withStart: w.startDate, end: w.endDate, options: []), limit: 20000,
                                       sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]) { _, ms, _ in
                    out["muestras"] = (ms as? [HKQuantitySample] ?? []).map { m in
                        [Int(m.startDate.timeIntervalSince(w.startDate).rounded()), Int(m.quantity.doubleValue(for: unidad).rounded())]
                    }
                    call.resolve(out)
                }
                self.almacen.execute(qm)
            }
            self.almacen.execute(q)
        }
    }

    // MARK: - (1.0.4) Perimenopausia y menopausia (iOS 27; solo si la persona lo activa)

    /// menopausiaDisponible(): ¿este iPhone puede leerla? (iOS 27 y Salud), sin preguntar nada -> { si }
    @objc func menopausiaDisponible(_ call: CAPPluginCall) {
        #if compiler(>=6.4)
        if #available(iOS 27.0, *) { call.resolve(["si": HKHealthStore.isHealthDataAvailable()]); return }
        #endif
        call.resolve(["si": false])
    }

    /// leerMenopausia(): lo último que la persona ha apuntado en Salud -> { estado: 'meno' | 'peri' | 'no', desde:
    /// 'AAAA-MM-DD' } o {} si no hay nada. Si un mismo día hay varias, la más significativa, como Salud: menopausia, luego
    /// perimenopausia, luego ninguna. «desde»: el primer día de la última racha con ese estado.
    @objc func leerMenopausia(_ call: CAPPluginCall) {
        #if compiler(>=6.4)
        if #available(iOS 27.0, *) {
            guard HKHealthStore.isHealthDataAvailable() else { call.resolve([:]); return }
            let tipo = HKCategoryType(.menopausalState)
            almacen.requestAuthorization(toShare: [], read: [tipo]) { [weak self] _, _ in
                guard let self else { return }
                let desde = Calendar.current.date(byAdding: .year, value: -10, to: Date())
                let q = HKSampleQuery(sampleType: tipo, predicate: HKQuery.predicateForSamples(withStart: desde, end: Date(), options: []), limit: HKObjectQueryNoLimit,
                                      sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]) { _, res, _ in
                    let peso: (Int) -> Int = { raw in
                        guard let v = HKCategoryValueMenopausalState(rawValue: raw) else { return 0 }
                        switch v {
                        case .menopause: return 3
                        case .perimenopause: return 2
                        case HKCategoryValueMenopausalState.none: return 1
                        @unknown default: return 0
                        }
                    }
                    let nombre: (Int) -> String = { $0 == 3 ? "meno" : $0 == 2 ? "peri" : "no" }
                    // un estado por día (el más significativo), en orden
                    var porDia: [(String, Int)] = []
                    for m in (res as? [HKCategorySample] ?? []) {
                        let w = peso(m.value)
                        guard w > 0 else { continue }
                        let d = FbeSaludPlugin.dia.string(from: m.startDate)
                        if let i = porDia.lastIndex(where: { $0.0 == d }) { porDia[i].1 = max(porDia[i].1, w) } else { porDia.append((d, w)) }
                    }
                    guard let ultimo = porDia.last else { call.resolve([:]); return }
                    var inicio = ultimo.0
                    for (d, w) in porDia.reversed() { if w == ultimo.1 { inicio = d } else { break } }
                    call.resolve(["estado": nombre(ultimo.1), "desde": inicio])
                }
                self.almacen.execute(q)
            }
            return
        }
        #endif
        call.resolve([:])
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


// (1.0.4) El plan de la salida (logica/carrera-reloj.js) como CustomWorkout de WorkoutKit: calentamiento, bloques con sus
// repeticiones (trabajo y recuperación) y vuelta a la calma; cada tramo con su tiempo o su distancia y, si el reloj lo acepta,
// su aviso de pulso (lpm) o de ritmo (s/km → m/s).
@available(iOS 17.0, *)
enum CarreraReloj {
    // las pulsaciones por minuto, como unidad de frecuencia (1 lpm = 1/60 Hz)
    static let lpm = UnitFrequency(symbol: "lpm", converter: UnitConverterLinear(coefficient: 1.0 / 60.0))

    private static func numero(_ v: Any?) -> Double? {
        if let n = v as? NSNumber { return n.doubleValue }
        if let d = v as? Double { return d }
        if let i = v as? Int { return Double(i) }
        return nil
    }
    private static func lista(_ v: Any?) -> [Double] { (v as? [Any] ?? []).compactMap { numero($0) } }

    static func meta(_ d: [String: Any]) -> WorkoutGoal {
        if let s = numero(d["seg"]), s > 0 { return .time(s, .seconds) }
        if let m = numero(d["m"]), m > 0 { return .distance(m, .meters) }
        return .open
    }

    static func alerta(_ d: [String: Any]) -> (any WorkoutAlert)? {
        var a: (any WorkoutAlert)? = nil
        let r = lista(d["ritmo"])
        if r.count == 2, let rapido = r.min(), let lento = r.max(), rapido > 0, lento > rapido {
            a = SpeedRangeAlert(target: Measurement(value: 1000 / lento, unit: UnitSpeed.metersPerSecond)...Measurement(value: 1000 / rapido, unit: UnitSpeed.metersPerSecond), metric: .current)
        } else if let tope = numero(d["ritmoMax"]), tope > 0 {
            a = SpeedThresholdAlert(target: Measurement(value: 1000 / tope, unit: UnitSpeed.metersPerSecond), metric: .current)
        } else {
            let f = lista(d["fc"])
            if f.count == 2, f[0] >= 30, f[1] > f[0] {
                a = HeartRateRangeAlert(target: Measurement(value: f[0], unit: lpm)...Measurement(value: f[1], unit: lpm))
            }
        }
        guard let a, CustomWorkout.supportsAlert(a, activity: .running, location: .outdoor) else { return nil }
        return a
    }

    static func paso(_ d: [String: Any]) -> WorkoutStep {
        if #available(iOS 18.0, *), let n = d["nombre"] as? String, !n.isEmpty {
            return WorkoutStep(goal: meta(d), alert: alerta(d), displayName: String(n.prefix(40)))
        }
        return WorkoutStep(goal: meta(d), alert: alerta(d))
    }

    static func entreno(_ plan: [String: Any]) -> CustomWorkout {
        let bloques: [IntervalBlock] = (plan["bloques"] as? [[String: Any]] ?? []).compactMap { b in
            let pasos = (b["pasos"] as? [[String: Any]] ?? []).map { p in
                IntervalStep((p["tipo"] as? String) == "recupera" ? .recovery : .work, step: paso(p))
            }
            guard !pasos.isEmpty else { return nil }
            return IntervalBlock(steps: pasos, iterations: max(1, min(50, Int(numero(b["reps"]) ?? 1))))
        }
        return CustomWorkout(activity: .running, location: .outdoor, displayName: (plan["nombre"] as? String).map { String($0.prefix(60)) },
                             warmup: (plan["calentar"] as? [String: Any]).map(paso), blocks: bloques,
                             cooldown: (plan["enfriar"] as? [String: Any]).map(paso))
    }
}
