import SwiftUI
import WatchKit
import HealthKit

/// (Apple Watch, 12/12/2026) La app del reloj de FBE Equipo. Enseña lo que manda el iPhone (RelojPuente, en la app):
///   · sin sesión: lo de hoy (la sesión con sus ejercicios y la semana), lo mismo que los widgets
///   · en la sesión: el ejercicio, la serie que toca, las series hechas y el descanso con su cuenta atrás (vibra al acabar)
/// y mide el pulso con un entreno de fuerza (Salud), que manda al iPhone para la sesión. El entreno del reloj no se guarda
/// en Salud: lo apunta la app del iPhone al terminar la sesión, como siempre (así no sale dos veces).
@main
struct RelojApp: App {
    @WKApplicationDelegateAdaptor(DelegadoReloj.self) var delegado
    @StateObject private var conexion = ConexionReloj.shared
    @StateObject private var entreno = EntrenoReloj.shared

    var body: some Scene {
        WindowGroup {
            InicioReloj()
                .environmentObject(conexion)
                .environmentObject(entreno)
        }
    }
}

final class DelegadoReloj: NSObject, WKApplicationDelegate {
    func applicationDidFinishLaunching() {
        ConexionReloj.shared.activar()
    }

    /// Al empezar una sesión en el iPhone, el iPhone abre el reloj en modo entreno (RelojPuente.abrirEnReloj)
    func handle(_ workoutConfiguration: HKWorkoutConfiguration) {
        Task { @MainActor in EntrenoReloj.shared.empezar(workoutConfiguration) }
    }
}
