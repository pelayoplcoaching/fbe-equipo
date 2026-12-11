import Foundation
import HealthKit

/// (Apple Watch) El entreno del reloj: un entreno de fuerza de Salud para medir el pulso mientras dura la sesión. El pulso
/// se enseña aquí y va al iPhone cada pocos segundos. Al terminar, el entreno se descarta: lo apunta en Salud la app del
/// iPhone, como siempre (si no, saldría dos veces).
@MainActor
final class EntrenoReloj: NSObject, ObservableObject, HKWorkoutSessionDelegate, HKLiveWorkoutBuilderDelegate {
    static let shared = EntrenoReloj()

    @Published var activo = false
    @Published var bpm: Int?
    @Published var sinPermiso = false

    private let salud = HKHealthStore()
    private var sesion: HKWorkoutSession?
    private var constructor: HKLiveWorkoutBuilder?
    private var ultimoEnvio = Date.distantPast

    private var tipos: (escribir: Set<HKSampleType>, leer: Set<HKObjectType>) {
        var leer: Set<HKObjectType> = []
        if let fc = HKObjectType.quantityType(forIdentifier: .heartRate) { leer.insert(fc) }
        return ([HKObjectType.workoutType()], leer)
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
                guard ok else { self.sinPermiso = true; return }
                self.arrancar(c)
            }
        }
    }

    private func arrancar(_ c: HKWorkoutConfiguration) {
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
        } catch {
            activo = false
        }
    }

    #if DEBUG
    /// (capturas para el App Store) el pulso de ejemplo, sin entreno de verdad
    func demo(bpm: Int) { activo = true; self.bpm = bpm }
    #endif

    func terminar() {
        guard let s = sesion else { return }
        s.end()
    }

    private func limpiar() {
        sesion = nil
        constructor = nil
        activo = false
        bpm = nil
    }

    // MARK: HKWorkoutSessionDelegate

    nonisolated func workoutSession(_ workoutSession: HKWorkoutSession, didChangeTo toState: HKWorkoutSessionState, from fromState: HKWorkoutSessionState, date: Date) {
        guard toState == .ended else { return }
        Task { @MainActor in
            guard let b = self.constructor else { self.limpiar(); return }
            b.endCollection(withEnd: date) { _, _ in
                b.discardWorkout()
                Task { @MainActor in self.limpiar() }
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
            self.bpm = n
            if Date().timeIntervalSince(self.ultimoEnvio) >= 4 {
                self.ultimoEnvio = Date()
                ConexionReloj.shared.mandarPulso(n)
            }
        }
    }
}
