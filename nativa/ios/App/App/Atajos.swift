import AppIntents
import WidgetKit
import Foundation

// (Mejoras nativas, 11/12/2026) Siri, Atajos y el botón de Acción: lo que se puede pedir sin abrir la app. Leen lo mismo que
// los widgets (lo guardado en el llavero compartido, WidgetsDatos.swift) y marcan igual que ellos (a la cola, que la app
// apunta al abrirse). Aparecen solos en la app Atajos, en Spotlight y al configurar el botón de Acción.

/// «Oye Siri, empieza mi sesión en FBE Equipo»: abre la app en la sesión de hoy
@available(iOS 17.0, *)
struct AbrirSesionHoy: AppIntent {
    static var title: LocalizedStringResource = "Empezar mi sesión"
    static var description = IntentDescription("Abre tu sesión de hoy.")
    static var openAppWhenRun: Bool = true
    init() {}
    @MainActor
    func perform() async throws -> some IntentResult {
        if let url = URL(string: "fbeequipo://empezar") { FbeAppPlugin.abrir(url) }
        return .result()
    }
}

/// «Oye Siri, ¿qué me toca hoy en FBE Equipo?»: la sesión de hoy, dicha (sin abrir la app)
@available(iOS 17.0, *)
struct QueMeTocaHoy: AppIntent {
    static var title: LocalizedStringResource = "Qué me toca hoy"
    static var description = IntentDescription("Te dice tu sesión de hoy.")
    init() {}
    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: IntentDialog(stringLiteral: Self.frase(AlmacenWidgets.datos())))
    }

    /// La frase (los textos de la sesión los pone la web; los « · » se dicen como comas)
    static func frase(_ datos: DatosWidgets?) -> String {
        guard let d = datos, d.fecha == FechaMadrid.dia(), let h = d.hoy, let titulo = h.titulo, !titulo.isEmpty else {
            return "Abre la app para ver lo de hoy."
        }
        let detalle = (h.detalle ?? "").replacingOccurrences(of: " · ", with: ", ")
        switch h.estado {
        case "entreno": return detalle.isEmpty ? "Hoy toca \(titulo)." : "Hoy toca \(titulo): \(detalle)."
        case "hecha": return "Ya has hecho tu sesión de hoy: \(titulo)."
        default: return detalle.isEmpty ? "\(titulo)." : "\(titulo). \(detalle)."
        }
    }
}

/// Un suplemento o un protocolo de hoy (los de «Lo de hoy»)
@available(iOS 17.0, *)
struct CosaDeHoy: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Lo de hoy"
    static var defaultQuery = CosasDeHoy()
    var id: String
    var nombre: String
    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(nombre)") }
}

@available(iOS 17.0, *)
struct CosasDeHoy: EntityQuery {
    init() {}
    func entities(for identifiers: [String]) async throws -> [CosaDeHoy] { Self.todas().filter { identifiers.contains($0.id) } }
    func suggestedEntities() async throws -> [CosaDeHoy] { Self.todas() }
    static func todas() -> [CosaDeHoy] {
        guard let d = AlmacenWidgets.datos(), d.fecha == FechaMadrid.dia() else { return [] }
        return (d.falta ?? []).map { CosaDeHoy(id: $0.id, nombre: $0.txt) }
    }
}

/// «Oye Siri, apunta la creatina en FBE Equipo»
@available(iOS 17.0, *)
struct ApuntarCosaHoy: AppIntent {
    static var title: LocalizedStringResource = "Apuntar lo de hoy"
    static var description = IntentDescription("Marca como hecho un suplemento o un protocolo de hoy.")
    @Parameter(title: "Qué") var cosa: CosaDeHoy
    init() {}
    func perform() async throws -> some IntentResult & ProvidesDialog {
        AlmacenWidgets.marcar(tipo: "cosa", id: cosa.id, hecho: true)
        WidgetCenter.shared.reloadAllTimelines()
        return .result(dialog: IntentDialog(stringLiteral: "Apuntado: \(cosa.nombre)."))
    }
}

@available(iOS 17.0, *)
struct AtajosFBE: AppShortcutsProvider {
    /// (Belleza Excelsior 579) en la app Atajos y en Spotlight, las fichas de FBE Equipo en el morado de la app (antes, el color por defecto)
    static let shortcutTileColor: ShortcutTileColor = .purple
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: AbrirSesionHoy(),
                    phrases: ["Empieza mi sesión en \(.applicationName)", "Abre mi sesión de \(.applicationName)"],
                    shortTitle: "Empezar mi sesión", systemImageName: "figure.strengthtraining.traditional")
        AppShortcut(intent: QueMeTocaHoy(),
                    phrases: ["Qué me toca hoy en \(.applicationName)", "Qué entreno hoy en \(.applicationName)"],
                    shortTitle: "Qué me toca hoy", systemImageName: "calendar")
        AppShortcut(intent: ApuntarCosaHoy(),
                    phrases: ["Apunta \(\.$cosa) en \(.applicationName)", "Marca \(\.$cosa) en \(.applicationName)"],
                    shortTitle: "Apuntar lo de hoy", systemImageName: "checklist")
        AppShortcut(intent: EmpezarDescanso(),
                    phrases: ["Empieza un descanso en \(.applicationName)"],
                    shortTitle: "Descanso de 2 min", systemImageName: "timer")
    }
}
