import AppIntents
import WidgetKit
import Foundation
#if canImport(ActivityKit)
import ActivityKit
#endif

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

// (IA del iPhone, 13/12/2026) Más órdenes para Siri, con la respuesta dicha y en pantalla, sin abrir la app

/// «Oye Siri, ¿cuánta proteína llevo hoy en FBE Equipo?»: lo mismo que el widget «Menú de hoy»
@available(iOS 17.0, *)
struct CuantaProteina: AppIntent {
    static var title: LocalizedStringResource = "Cuánta proteína llevo hoy"
    static var description = IntentDescription("Te dice la proteína que llevas hoy y la que te queda.")
    init() {}
    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: IntentDialog(stringLiteral: Self.frase(AlmacenWidgets.datos())))
    }
    /// «80 g» → 80; «de 140 g hoy» → 140
    static func gramos(_ t: String?) -> Int? {
        guard let t = t else { return nil }
        let cifras = t.filter { $0.isNumber }
        return cifras.isEmpty ? nil : Int(cifras)
    }
    static func frase(_ datos: DatosWidgets?) -> String {
        guard let d = datos, d.fecha == FechaMadrid.dia() else { return "Abre la app para ver tu proteína de hoy." }
        guard let m = d.menu, let llevas = gramos(m.llevas), let objetivo = gramos(m.de), objetivo > 0 else {
            return "Hoy no tengo cifras de proteína. Míralo en tu menú, en la app."
        }
        let quedan = max(0, objetivo - llevas)
        if quedan == 0 { return "Llevas \(llevas) g de proteína: ya has llegado a los \(objetivo) g de hoy." }
        return "Llevas \(llevas) g de proteína de \(objetivo) g. Te quedan \(quedan) g."
    }
}

/// «Oye Siri, apunta mi peso en FBE Equipo» → «¿Cuánto pesas hoy?» → «82,4». Va a la cola, como lo de los widgets: se
/// guarda al abrir la app (ui/widgets-app.js, aplicarMarcas)
@available(iOS 17.0, *)
struct ApuntarPeso: AppIntent {
    static var title: LocalizedStringResource = "Apuntar mi peso"
    static var description = IntentDescription("Apunta tu peso de hoy, en kilos.")
    @Parameter(title: "Kilos", requestValueDialog: IntentDialog("¿Cuánto pesas hoy?")) var kg: Double
    init() {}
    func perform() async throws -> some IntentResult & ProvidesDialog {
        guard kg >= 25, kg <= 300 else {
            return .result(dialog: "Ese peso no me cuadra. Dímelo otra vez, en kilos.")
        }
        let redondo = (kg * 10).rounded() / 10
        AlmacenWidgets.marcar(tipo: "peso", id: String(format: "%.1f", redondo), hecho: true)
        // (Siri no dice el peso en voz alta: lo pueden oír otros)
        return .result(dialog: "Apuntado tu peso de hoy. Se guarda en cuanto abras la app.")
    }
}

#if canImport(ActivityKit)
/// ¿Hay un descanso en marcha? (la sesión en vivo, entre descanso y descanso, no cuenta)
@available(iOS 17.0, *)
private func hayDescanso() -> Bool {
    guard let a = Descanso.actual else { return false }
    let e = a.content.state
    return !e.enSerie && e.fin > Date()
}
#endif

/// «Oye Siri, salta el descanso en FBE Equipo»
@available(iOS 17.0, *)
struct SaltarDescansoSiri: AppIntent {
    static var title: LocalizedStringResource = "Saltar el descanso"
    static var description = IntentDescription("Termina el descanso que tienes en marcha.")
    init() {}
    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: IntentDialog(stringLiteral: await Self.hacer()))
    }
    static func hacer() async -> String {
        #if canImport(ActivityKit)
        if hayDescanso() {
            await Descanso.terminar()
            AvisoDescanso.quitar()
            NotificationCenter.default.post(name: .fbeDescanso, object: nil, userInfo: ["accion": "saltar"])
            return "Descanso terminado. A por la siguiente serie."
        }
        #endif
        return "No tienes ningún descanso en marcha."
    }
}

/// «Oye Siri, treinta segundos más en FBE Equipo»
@available(iOS 17.0, *)
struct MasDescansoSiri: AppIntent {
    static var title: LocalizedStringResource = "30 segundos más de descanso"
    static var description = IntentDescription("Alarga 30 segundos el descanso que tienes en marcha.")
    init() {}
    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: IntentDialog(stringLiteral: await Self.hacer()))
    }
    static func hacer() async -> String {
        #if canImport(ActivityKit)
        if hayDescanso(), let fin = await Descanso.sumar(30) {
            AvisoDescanso.programar(fin: fin)
            NotificationCenter.default.post(name: .fbeDescanso, object: nil, userInfo: ["accion": "mas30", "fin": fin.timeIntervalSince1970 * 1000])
            return "Treinta segundos más."
        }
        #endif
        return "No tienes ningún descanso en marcha."
    }
}

// (IA del iPhone, tercera tanda, 14/12/2026) Apple deja diez atajos de Siri por app: las dos órdenes del descanso van en
// uno solo («Salta el descanso», «Treinta segundos más»), para que quepan «¿Qué ceno hoy?» y «Pregunta a FBE Equipo».
@available(iOS 17.0, *)
enum AccionDescanso: String, AppEnum {
    case saltar, mas30
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Descanso"
    static var caseDisplayRepresentations: [AccionDescanso: DisplayRepresentation] = [
        .saltar: DisplayRepresentation(title: "Salta el descanso", synonyms: ["Termina el descanso", "Saltar el descanso"]),
        .mas30: DisplayRepresentation(title: "Treinta segundos más", synonyms: ["Dame treinta segundos más", "30 segundos más"]),
    ]
}

/// «Oye Siri, salta el descanso en FBE Equipo» / «treinta segundos más en FBE Equipo»
@available(iOS 17.0, *)
struct DescansoSiri: AppIntent {
    static var title: LocalizedStringResource = "Saltar o alargar el descanso"
    static var description = IntentDescription("Termina el descanso que tienes en marcha o lo alarga 30 segundos.")
    @Parameter(title: "Qué hacer") var accion: AccionDescanso
    init() {}
    func perform() async throws -> some IntentResult & ProvidesDialog {
        let frase = accion == .saltar ? await SaltarDescansoSiri.hacer() : await MasDescansoSiri.hacer()
        return .result(dialog: IntentDialog(stringLiteral: frase))
    }
}

/// «Oye Siri, ¿qué ceno hoy en FBE Equipo?»: abre «¿Qué ceno?» en el recetario del equipo (la web elige las tres recetas)
@available(iOS 17.0, *)
struct QueCenoHoy: AppIntent {
    static var title: LocalizedStringResource = "Qué ceno hoy"
    static var description = IntentDescription("Abre «¿Qué ceno?»: tres de las recetas del equipo para lo que te queda hoy.")
    static var openAppWhenRun: Bool = true
    init() {}
    @MainActor
    func perform() async throws -> some IntentResult {
        if let url = URL(string: "fbeequipo://ir/que-ceno") { FbeAppPlugin.abrir(url) }
        return .result()
    }
}

/// «Oye Siri, pregunta a FBE Equipo» → «¿Qué quieres saber?» → «Buscar en la app» con la pregunta (a tu historial o a las
/// guías). La respuesta sale de la app, no de Siri: las cifras, de tu historial; los textos, de las guías.
@available(iOS 17.0, *)
struct PreguntarAFBE: AppIntent {
    static var title: LocalizedStringResource = "Preguntar a tu historial o a las guías"
    static var description = IntentDescription("Abre «Buscar en la app» con tu pregunta.")
    static var openAppWhenRun: Bool = true
    @Parameter(title: "Pregunta", requestValueDialog: IntentDialog("¿Qué quieres saber?"))
    var pregunta: String
    /// Solo letras y números ASCII sin cifrar (las tildes y los espacios van con %, como espera la web)
    static let seguros = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789")
    init() {}
    @MainActor
    func perform() async throws -> some IntentResult {
        let q = String(pregunta.prefix(80)).addingPercentEncoding(withAllowedCharacters: Self.seguros) ?? ""
        if !q.isEmpty, let url = URL(string: "fbeequipo://ir/buscar?q=\(q)") { FbeAppPlugin.abrir(url) }
        return .result()
    }
}

/// (mensajes con la app oficial, 153) «Escribir a mi coach»: dictas o escribes, te lo lee y, si dices que sí, se manda al chat
/// sin abrir la app (con la llave del móvil, que la app renueva al abrirse: AjustesChat, WidgetsDatos.swift). Para el atleta.
/// «Oye Siri, escribe a mi coach en FBE Equipo»; también en la app Atajos y en el botón de Acción.
@available(iOS 17.0, *)
struct EscribirACoach: AppIntent {
    static var title: LocalizedStringResource = "Escribir a mi coach"
    static var description = IntentDescription("Manda un mensaje a tu coach sin abrir la app. Te lo lee antes de enviarlo.")
    @Parameter(title: "Mensaje", requestValueDialog: IntentDialog("¿Qué le digo a tu coach?"))
    var mensaje: String
    init() {}
    func perform() async throws -> some IntentResult & ProvidesDialog {
        let texto = mensaje.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !texto.isEmpty else { return .result(dialog: "No me has dicho nada para tu coach.") }
        guard let llave = AjustesChat.actual().llaveViva else {
            return .result(dialog: "Abre FBE Equipo una vez y vuelve a probar.")
        }
        try await requestConfirmation(result: .result(dialog: IntentDialog(stringLiteral: "¿Le mando a tu coach: «\(String(texto.prefix(200)))»?")),
                                      confirmationActionName: .send)
        let enviado = await withCheckedContinuation { (seguir: CheckedContinuation<Bool, Never>) in
            ChatAviso.pedir(llave, ["accion": "responder", "texto": String(texto.prefix(4000)), "cliente": UUID().uuidString.lowercased()]) { res in
                seguir.resume(returning: res != nil)
            }
        }
        return .result(dialog: IntentDialog(stringLiteral: enviado ? "Enviado a tu coach." : "No he podido enviarlo. Inténtalo desde la app."))
    }
}

/// (1.0.10, F13) «Nota de voz a mi coach»: abre el chat ya grabando (con una mano, en el gimnasio). En la app Atajos y en el
/// botón de Acción (sin frase de Siri: las diez que deja Apple ya están puestas); en el Centro de control, su control.
@available(iOS 17.0, *)
struct NotaVozACoach: AppIntent {
    static var title: LocalizedStringResource = "Nota de voz a mi coach"
    static var description = IntentDescription("Abre el chat con tu coach ya grabando una nota de voz.")
    static var openAppWhenRun: Bool = true
    init() {}
    @MainActor
    func perform() async throws -> some IntentResult {
        if let url = URL(string: "fbeequipo://ir/grabar") { FbeAppPlugin.abrir(url) }
        return .result()
    }
}

/// (1.0.12, 21/12/2026) «Abrir un ejercicio»: su ficha, con su historial, sus récords y la técnica. En la app Atajos, en Spotlight y
/// para la Siri nueva (sin frase propia: las diez que deja Apple ya están puestas)
@available(iOS 17.0, *)
struct AbrirEjercicio: OpenIntent {
    static var title: LocalizedStringResource = "Abrir un ejercicio"
    static var description = IntentDescription("Abre un ejercicio de los tuyos: tu historial, tus récords y la técnica.")
    @Parameter(title: "Ejercicio", requestValueDialog: IntentDialog("¿Qué ejercicio?"))
    var target: EjercicioApp
    init() {}
    @MainActor
    func perform() async throws -> some IntentResult {
        let slug = target.id.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? target.id
        if let url = URL(string: "fbeequipo://ir/ejercicio/\(slug)") { FbeAppPlugin.abrir(url) }
        return .result()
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
        // (mensajes, 153; Pelayo, 20/12/2026: «confío en tu criterio») «Escribe a mi coach» ocupa el sitio de «Empieza un
        // descanso» (Apple deja diez): el descanso sigue en el Centro de control, el botón de Acción y la app Atajos
        AppShortcut(intent: EscribirACoach(),
                    phrases: ["Escribe a mi coach en \(.applicationName)", "Manda un mensaje a mi coach en \(.applicationName)"],
                    shortTitle: "Escribir a mi coach", systemImageName: "bubble.left.and.bubble.right.fill")
        // (IA del iPhone, 13/12/2026)
        AppShortcut(intent: CuantaProteina(),
                    phrases: ["Cuánta proteína llevo hoy en \(.applicationName)", "Cuánta proteína me queda en \(.applicationName)"],
                    shortTitle: "Mi proteína de hoy", systemImageName: "fork.knife")
        AppShortcut(intent: ApuntarPeso(),
                    phrases: ["Apunta mi peso en \(.applicationName)", "Apunta mi peso de hoy en \(.applicationName)"],
                    shortTitle: "Apuntar mi peso", systemImageName: "scalemass")
        // (tercera tanda) las dos órdenes del descanso, en un solo atajo: «Salta el descanso» y «Treinta segundos más»
        AppShortcut(intent: DescansoSiri(),
                    phrases: ["\(\.$accion) en \(.applicationName)"],
                    shortTitle: "Saltar o alargar el descanso", systemImageName: "timer")
        // (IA del iPhone, segunda tanda, 14/12/2026) una receta del recetario («¿Qué receta?»; Recetas.swift)
        AppShortcut(intent: AbrirReceta(),
                    phrases: ["Busca una receta en \(.applicationName)", "Abre una receta de \(.applicationName)"],
                    shortTitle: "Abrir una receta", systemImageName: "book")
        // (IA del iPhone, tercera tanda) «¿Qué ceno hoy?» y preguntar a tu historial o a las guías
        AppShortcut(intent: QueCenoHoy(),
                    phrases: ["Qué ceno hoy en \(.applicationName)", "Qué ceno en \(.applicationName)"],
                    shortTitle: "Qué ceno hoy", systemImageName: "fork.knife.circle")
        AppShortcut(intent: PreguntarAFBE(),
                    phrases: ["Pregunta a \(.applicationName)", "Pregunta a mi historial en \(.applicationName)"],
                    shortTitle: "Preguntar", systemImageName: "magnifyingglass")
    }
}
