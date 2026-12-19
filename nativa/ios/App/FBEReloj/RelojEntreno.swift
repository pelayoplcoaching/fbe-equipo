import Foundation
import HealthKit
import WatchKit

/// (Apple Watch) El entreno del reloj: un entreno de fuerza de Salud para medir el pulso mientras dura la sesión. El pulso
/// se enseña aquí y va al iPhone cada pocos segundos. Al terminar, el entreno se descarta: lo apunta en Salud la app del
/// iPhone, como siempre (si no, saldría dos veces).
/// (Nativas, 14/12/2026: 3) Con «Tus sesiones en los anillos» (Ajustes de la app, lo manda el iPhone), el entreno se
/// guarda en Salud desde aquí, con su pulso y sus calorías activas, y se le dice al iPhone para que no lo apunte otra vez.
@MainActor
final class EntrenoReloj: NSObject, ObservableObject, HKWorkoutSessionDelegate, HKLiveWorkoutBuilderDelegate {
    static let shared = EntrenoReloj()

    @Published var activo = false
    @Published var bpm: Int?
    /// (excelsior 422) las últimas lecturas, solo en memoria, para dibujar su línea (no se guardan en ningún sitio)
    @Published var historial: [Int] = []
    @Published var sinPermiso = false

    private let salud = HKHealthStore()
    private var sesion: HKWorkoutSession?
    private var constructor: HKLiveWorkoutBuilder?
    private var ultimoEnvio = Date.distantPast

    nonisolated static let claveAnillos = "fbe-anillos"
    /// Si el entreno se guarda desde aquí (con su pulso y sus calorías)
    nonisolated static var anillos: Bool { UserDefaults.standard.bool(forKey: claveAnillos) }

    private var tipos: (escribir: Set<HKSampleType>, leer: Set<HKObjectType>) {
        var leer: Set<HKObjectType> = []
        var escribir: Set<HKSampleType> = [HKObjectType.workoutType()]
        if let fc = HKObjectType.quantityType(forIdentifier: .heartRate) {
            leer.insert(fc)
            if Self.anillos { escribir.insert(fc) }
        }
        if Self.anillos, let kcal = HKObjectType.quantityType(forIdentifier: .activeEnergyBurned) { escribir.insert(kcal); leer.insert(kcal) }
        // (19/12/2026, Pelayo: «no le registra calorías») y las de reposo, para el total de kilocalorías del entreno (el
        // entreno solo recoge las que se pueden apuntar)
        if Self.anillos, let basal = HKObjectType.quantityType(forIdentifier: .basalEnergyBurned) { escribir.insert(basal); leer.insert(basal) }
        return (escribir, leer)
    }

    func empezar(_ configuracion: HKWorkoutConfiguration? = nil) {
        guard !activo, HKHealthStore.isHealthDataAvailable() else { return }
        let c = configuracion ?? {
            let c = HKWorkoutConfiguration()
            c.activityType = .traditionalStrengthTraining
            c.locationType = .indoor
            return c
        }()
        salud.requestAuthorization(toShare: tipos.escribir, read: tipos.leer) { ok, _ in
            Task { @MainActor in
                // (excelsior 409) sin permiso, el toque de «no se ha podido»
                guard ok else { self.sinPermiso = true; WKInterfaceDevice.current().play(.failure); return }
                // (excelsior 407) al tocar «Medir el pulso», el toque de empezar (si lo abre el iPhone, ya lo da la sesión)
                self.arrancar(c, tacto: configuracion == nil)
            }
        }
    }

    private func arrancar(_ c: HKWorkoutConfiguration, tacto: Bool = false) {
        do {
            let s = try HKWorkoutSession(healthStore: salud, configuration: c)
            let b = s.associatedWorkoutBuilder()
            b.dataSource = HKLiveWorkoutDataSource(healthStore: salud, workoutConfiguration: c)
            s.delegate = self
            b.delegate = self
            sesion = s
            constructor = b
            let ahora = Date()
            s.startActivity(with: ahora)
            b.beginCollection(withStart: ahora) { _, _ in }
            activo = true
            sinPermiso = false
            if tacto { WKInterfaceDevice.current().play(.start) }
        } catch {
            activo = false
        }
    }

    #if DEBUG
    /// (capturas para el App Store) el pulso de ejemplo, sin entreno de verdad
    func demo(bpm: Int) { activo = true; self.bpm = bpm; historial = [-9, -7, -8, -4, -5, -2, -3, 1, -1, 2, 0, 3, 1, 0].map { bpm + $0 } }
    #endif

    /// `tacto`: (excelsior 408) al tocar «Dejar de medir», el toque de parar (si acaba la sesión, ya lo da ella)
    func terminar(tacto: Bool = false) {
        guard let s = sesion else { return }
        if tacto { WKInterfaceDevice.current().play(.stop) }
        s.end()
    }

    private func limpiar() {
        sesion = nil
        constructor = nil
        activo = false
        bpm = nil
        historial = []
    }

    // MARK: HKWorkoutSessionDelegate

    nonisolated func workoutSession(_ workoutSession: HKWorkoutSession, didChangeTo toState: HKWorkoutSessionState, from fromState: HKWorkoutSessionState, date: Date) {
        guard toState == .ended else { return }
        Task { @MainActor in
            guard let b = self.constructor else { self.limpiar(); return }
            b.endCollection(withEnd: date) { _, _ in
                // (nativas 3) con los anillos, se guarda aquí (con su pulso y sus calorías) y se avisa al iPhone
                guard EntrenoReloj.anillos, let inicio = b.startDate else {
                    b.discardWorkout()
                    Task { @MainActor in self.limpiar() }
                    return
                }
                b.addMetadata([HKMetadataKeyWorkoutBrandName: "FBE Equipo"]) { _, _ in
                    b.finishWorkout { w, _ in
                        if w != nil { ConexionReloj.avisarGuardado(inicio: inicio, fin: date) }
                        Task { @MainActor in self.limpiar() }
                    }
                }
            }
        }
    }

    nonisolated func workoutSession(_ workoutSession: HKWorkoutSession, didFailWithError error: Error) {
        Task { @MainActor in self.limpiar() }
    }

    // MARK: HKLiveWorkoutBuilderDelegate

    nonisolated func workoutBuilderDidCollectEvent(_ workoutBuilder: HKLiveWorkoutBuilder) {}

    nonisolated func workoutBuilder(_ workoutBuilder: HKLiveWorkoutBuilder, didCollectDataOf collectedTypes: Set<HKSampleType>) {
        guard let fc = HKQuantityType.quantityType(forIdentifier: .heartRate), collectedTypes.contains(fc),
              let q = workoutBuilder.statistics(for: fc)?.mostRecentQuantity() else { return }
        let n = Int(q.doubleValue(for: HKUnit.count().unitDivided(by: .minute())).rounded())
        Task { @MainActor in
            // (excelsior 410) la primera lectura, con un toque: ya te está midiendo
            if self.bpm == nil { WKInterfaceDevice.current().play(.click) }
            self.bpm = n
            self.historial = Array((self.historial + [n]).suffix(24))
            if Date().timeIntervalSince(self.ultimoEnvio) >= 4 {
                self.ultimoEnvio = Date()
                ConexionReloj.shared.mandarPulso(n)
            }
        }
    }
}

/// (Nativas, 14/12/2026: 4) El tempo en la muñeca: con el tempo de la serie («3-1-1», «31X0»), un toque distinto al
/// empezar cada fase (bajar, pausa abajo, subir y pausa arriba), tras tres toques de cuenta atrás, durante las repeticiones
/// de la serie. Sin mirar ni oír nada. Se para al tocar otra vez, al apuntar la serie o al cambiar de serie.
@MainActor
final class TempoReloj: ObservableObject {
    static let shared = TempoReloj()
    @Published var activo = false
    /// 0 bajar, 1 pausa abajo, 2 subir, 3 pausa arriba (para dibujarlo)
    @Published var fase: Int?
    @Published var rep = 0
    private var tarea: Task<Void, Never>?

    /// Los segundos de cada fase («3-1-1» → [3, 1, 1]; la X, explosiva, cuenta 1 s), o nil si no es un tempo
    static func fases(_ t: String) -> [Double]? {
        let limpio = t.trimmingCharacters(in: .whitespaces)
        let partes: [String] = limpio.contains(where: { "-/:. ".contains($0) })
            ? limpio.split(whereSeparator: { "-/:. ".contains($0) }).map(String.init)
            : limpio.map { String($0) }
        guard (3...4).contains(partes.count) else { return nil }
        let v = partes.map { p -> Double? in p.uppercased() == "X" ? 1 : Double(p) }
        guard v.allSatisfy({ $0 != nil && $0! >= 0 && $0! <= 9 }), v.contains(where: { ($0 ?? 0) > 0 }) else { return nil }
        return v.map { $0! }
    }

    func alternar(_ tempo: String, reps: Int) { activo ? parar() : empezar(tempo, reps: reps) }

    func empezar(_ tempo: String, reps: Int) {
        guard let f = Self.fases(tempo) else { return }
        parar()
        activo = true
        let reloj = WKInterfaceDevice.current()
        let toques: [WKHapticType] = [.directionDown, .click, .directionUp, .click]
        tarea = Task { @MainActor in
            for _ in 0..<3 {
                reloj.play(.click)
                try? await Task.sleep(nanoseconds: 1_000_000_000)
                if Task.isCancelled { return }
            }
            for r in 0..<max(1, min(reps, 30)) {
                self.rep = r + 1
                for (i, s) in f.enumerated() where s > 0 {
                    self.fase = i
                    reloj.play(toques[i])
                    try? await Task.sleep(nanoseconds: UInt64(s * 1_000_000_000))
                    if Task.isCancelled { return }
                }
            }
            reloj.play(.success)
            self.activo = false
            self.fase = nil
        }
    }

    func parar() {
        tarea?.cancel()
        tarea = nil
        activo = false
        fase = nil
        rep = 0
    }
}
