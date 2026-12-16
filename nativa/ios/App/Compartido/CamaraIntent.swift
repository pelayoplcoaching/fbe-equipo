import Foundation
#if canImport(AppIntents)
import AppIntents
#endif

/// (Nativas, 14/12/2026: 1) «Grabar la serie»: abre la cámara de FBE Equipo desde la pantalla bloqueada, el Centro de
/// control, el botón de Acción o el botón Cámara (iOS 18), sin desbloquear (FBECamara, LockedCameraCapture). Lo compilan
/// la app, la extensión de widgets (el control) y la de la cámara: si falta en alguna, el sistema no la encuentra.
/// El contexto (lo que toca en la sesión) lo pone la app al cambiar la serie (FbeAppPlugin.camaraContexto) y la cámara lo
/// enseña arriba y lo guarda con cada vídeo, para unirlo a su serie al abrir la app.
struct ContextoCamara: Codable {
    /// «Sentadilla»
    var ejercicio: String?
    /// «Serie 2 de 4»
    var serie: String?
    /// La serie, como la apunta la web («idEjercicioDeLaSesion:2»)
    var marca: String?
    /// El ejercicio (el que hace de verdad) y el de la sesión, para unir el vídeo a su ejercicio
    var ejercicioId: String?
    var sesionEjercicioId: String?
    /// Los fotogramas por segundo que se piden (120 o 240)
    var fps: Int?
    /// Cuándo se puso (segundos desde 1970): si es de hace más de 3 horas, ya no vale
    var t: Double?

    var vigente: Bool { (t ?? 0) > Date().timeIntervalSince1970 - 3 * 3600 }
}

#if canImport(AppIntents)
@available(iOS 18.0, *)
struct GrabarSerieIntent: CameraCaptureIntent {
    typealias AppContext = ContextoCamara
    static var title: LocalizedStringResource = "Grabar la serie"
    static var description = IntentDescription("Abre la cámara de FBE Equipo para grabar tu serie, también con la pantalla bloqueada.")
    init() {}
    @MainActor
    func perform() async throws -> some IntentResult { .result() }
}
#endif
