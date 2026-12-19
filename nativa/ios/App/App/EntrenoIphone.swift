import Foundation
import HealthKit

/// (Nativas, 14/12/2026: 3) Sin Apple Watch, con «Tus sesiones en los anillos» puesto y iOS 26: la sesión es un entreno de
/// Salud en el propio iPhone mientras dura. Si hay una banda de pulso (o unos auriculares con pulso) emparejada en el
/// iPhone, Salud guarda su pulso con el entreno; si no, solo la duración. Al terminar la sesión (FbeSalud.guardarEntreno)
/// se guarda con su final; si la sesión se deja sin terminar, se guarda a los dos minutos de quitarse de la pantalla
/// bloqueada (RelojPuente.mandarVivo(nil)) y, como mucho, a las 4 horas. El pulso que mide va a la sesión como el de una
/// banda (evento «pulso» de FbeAppPlugin, con nombre «Salud»).
@available(iOS 26.0, *)
final class EntrenoIphone: NSObject, HKWorkoutSessionDelegate, HKLiveWorkoutBuilderDelegate {
    static let shared = EntrenoIphone()

    private let salud = HKHealthStore()
    private var sesion: HKWorkoutSession?
    private var constructor: HKLiveWorkoutBuilder?
    private var nombre = ""
    private var cierre: DispatchWorkItem?
    private var tope: DispatchWorkItem?
    private var alAcabar: ((Bool) -> Void)?
    private var finPedido: Date?

    var activo: Bool { sesion != nil }
    var inicio: Date? { constructor?.startDate }

    func empezar(nombre: String, listo: @escaping (Bool) -> Void) {
        guard sesion == nil else { listo(true); return }
        guard HKHealthStore.isHealthDataAvailable() else { listo(false); return }
        var escribir: Set<HKSampleType> = [HKObjectType.workoutType()]
        var leer: Set<HKObjectType> = []
        if let fc = HKObjectType.quantityType(forIdentifier: .heartRate) { escribir.insert(fc); leer.insert(fc) }
        // (19/12/2026, Pelayo: «no le registra calorías») y sus calorías: el entreno solo recoge las que se pueden apuntar
        for t in RelojPuente.tiposEnergia { escribir.insert(t); leer.insert(t) }
        salud.requestAuthorization(toShare: escribir, read: leer) { [weak self] ok, _ in
            guard let self, ok else { listo(false); return }
            DispatchQueue.main.async {
                do {
                    let c = HKWorkoutConfiguration()
                    c.activityType = .traditionalStrengthTraining
                    c.locationType = .indoor
                    let s = try HKWorkoutSession(healthStore: self.salud, configuration: c)
                    let b = s.associatedWorkoutBuilder()
                    b.dataSource = HKLiveWorkoutDataSource(healthStore: self.salud, workoutConfiguration: c)
                    s.delegate = self
                    b.delegate = self
                    self.sesion = s
                    self.constructor = b
                    self.nombre = String(nombre.prefix(80))
                    let ahora = Date()
                    s.prepare()
                    s.startActivity(with: ahora)
                    b.beginCollection(withStart: ahora) { _, _ in }
                    // (como mucho, 4 horas)
                    let t = DispatchWorkItem { [weak self] in self?.terminar(fin: nil) { _ in } }
                    self.tope = t
                    DispatchQueue.main.asyncAfter(deadline: .now() + 4 * 3600, execute: t)
                    listo(true)
                } catch {
                    self.limpiar()
                    listo(false)
                }
            }
        }
    }

    /// La sesión se ha quitado de la pantalla bloqueada: si en dos minutos no se termina, se guarda tal cual
    func cerrarPronto() {
        guard activo else { return }
        cierre?.cancel()
        let c = DispatchWorkItem { [weak self] in self?.terminar(fin: Date().addingTimeInterval(-120)) { _ in } }
        cierre = c
        DispatchQueue.main.asyncAfter(deadline: .now() + 120, execute: c)
    }

    /// La sesión sigue (vuelve a la pantalla bloqueada): no se cierra
    func seguir() { cierre?.cancel(); cierre = nil }

    /// Termina y guarda el entreno (fin: el de la sesión; nil, ahora). listo(true) si se guardó
    func terminar(fin: Date?, listo: @escaping (Bool) -> Void) {
        DispatchQueue.main.async {
            guard let s = self.sesion else { listo(false); return }
            self.cierre?.cancel(); self.tope?.cancel()
            self.alAcabar = listo
            let f = min(fin ?? Date(), Date())
            self.finPedido = max(f, self.inicio ?? f)
            s.stopActivity(with: self.finPedido!)
        }
    }

    private func limpiar() {
        sesion = nil
        constructor = nil
        cierre?.cancel(); tope?.cancel()
        cierre = nil; tope = nil
        finPedido = nil
    }

    // MARK: HKWorkoutSessionDelegate

    func workoutSession(_ workoutSession: HKWorkoutSession, didChangeTo toState: HKWorkoutSessionState, from fromState: HKWorkoutSessionState, date: Date) {
        guard toState == .stopped else { return }
        DispatchQueue.main.async {
            guard let b = self.constructor else { workoutSession.end(); self.limpiar(); return }
            let fin = self.finPedido ?? date
            let nombre = self.nombre
            let listo = self.alAcabar
            self.alAcabar = nil
            b.endCollection(withEnd: fin) { _, _ in
                var datos: [String: Any] = [HKMetadataKeyWorkoutBrandName: "FBE Equipo"]
                if !nombre.isEmpty { datos["FBESesion"] = nombre }
                b.addMetadata(datos) { _, _ in
                    b.finishWorkout { w, _ in
                        workoutSession.end()
                        DispatchQueue.main.async { self.limpiar(); listo?(w != nil) }
                    }
                }
            }
        }
    }

    func workoutSession(_ workoutSession: HKWorkoutSession, didFailWithError error: Error) {
        DispatchQueue.main.async {
            let listo = self.alAcabar
            self.alAcabar = nil
            self.limpiar()
            listo?(false)
        }
    }

    // MARK: HKLiveWorkoutBuilderDelegate

    func workoutBuilderDidCollectEvent(_ workoutBuilder: HKLiveWorkoutBuilder) {}

    func workoutBuilder(_ workoutBuilder: HKLiveWorkoutBuilder, didCollectDataOf collectedTypes: Set<HKSampleType>) {
        guard let fc = HKQuantityType.quantityType(forIdentifier: .heartRate), collectedTypes.contains(fc),
              let q = workoutBuilder.statistics(for: fc)?.mostRecentQuantity() else { return }
        let n = Int(q.doubleValue(for: HKUnit.count().unitDivided(by: .minute())).rounded())
        guard n > 25, n < 250 else { return }
        DispatchQueue.main.async { RelojPuente.shared.alPulsoSalud?(n) }
    }
}
