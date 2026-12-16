import AppIntents
import Foundation
import UIKit
#if canImport(CoreTransferable)
import CoreTransferable
#endif
#if canImport(VisualIntelligence)
import VisualIntelligence
#endif
import Vision

// (IA del iPhone, segunda tanda, 14/12/2026) Las recetas del equipo, para el propio iPhone:
//   · la inteligencia visual (iOS 26): una foto o una captura de un plato → las recetas parecidas de la app;
//   · «Oye Siri, busca una receta en FBE Equipo» («¿Qué receta?») → la abre;
//   · lo que hay en pantalla (iOS 18.2): con la ficha de una receta abierta, la app le dice al sistema cuál es, para que la
//     Siri nueva (cuando llegue a Europa) entienda «esto» sobre la receta que se ve. Solo recetas: nada personal.
// La lista la guarda la web al abrir el recetario (recetasVisual, FbeAppPlugin) y se queda en este iPhone.

/// Lo que se guarda de cada receta: su dirección (slug), el nombre, las palabras para buscarla y sus cifras
struct RecetaGuardada: Codable {
    let s: String
    let n: String
    let p: String
    let k: Double?
    let g: Double?
    let i: [String]?
}

enum AlmacenRecetas {
    private static let clave = "fbe.recetas.visual"
    static func guardar(_ recetas: [RecetaGuardada]) {
        if recetas.isEmpty { UserDefaults.standard.removeObject(forKey: clave); return }
        if let d = try? JSONEncoder().encode(Array(recetas.prefix(800))) { UserDefaults.standard.set(d, forKey: clave) }
    }
    static func todas() -> [RecetaGuardada] {
        guard let d = UserDefaults.standard.data(forKey: clave), let r = try? JSONDecoder().decode([RecetaGuardada].self, from: d) else { return [] }
        return r
    }
    static func borrar() { UserDefaults.standard.removeObject(forKey: clave) }

    /// Sin tildes ni mayúsculas
    static func llano(_ t: String) -> String {
        t.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "es_ES")).lowercased()
    }

    /// Las palabras en inglés que da la inteligencia visual (genéricas: «salmon», «salad»…) → las que llevan nuestras recetas
    static let palabras: [String: [String]] = [
        "salmon": ["salmon"], "fish": ["salmon", "merluza", "atun", "bacalao", "pescado", "dorada", "lubina", "caballa"],
        "tuna": ["atun"], "cod": ["bacalao"], "hake": ["merluza"], "seafood": ["gamba", "langostino", "mejillon", "calamar"],
        "shrimp": ["gamba", "langostino"], "prawn": ["gamba", "langostino"], "chicken": ["pollo"], "turkey": ["pavo"],
        "beef": ["ternera"], "steak": ["ternera", "filete"], "pork": ["cerdo", "lomo"], "ham": ["jamon"], "meat": ["pollo", "pavo", "ternera", "cerdo", "carne"],
        "egg": ["huevo", "clara", "tortilla"], "omelette": ["tortilla", "huevo"], "omelet": ["tortilla", "huevo"],
        "salad": ["ensalada"], "pasta": ["pasta", "espagueti", "macarron"], "spaghetti": ["espagueti", "pasta"], "noodle": ["fideo", "noodle"],
        "rice": ["arroz"], "risotto": ["arroz", "risotto"], "lentil": ["lenteja"], "chickpea": ["garbanzo"], "bean": ["alubia", "judia"], "legume": ["lenteja", "garbanzo", "alubia"],
        "oatmeal": ["avena", "porridge"], "porridge": ["avena", "porridge"], "oat": ["avena"], "yogurt": ["yogur"], "yoghurt": ["yogur"],
        "broccoli": ["brocoli"], "spinach": ["espinaca"], "zucchini": ["calabacin"], "tomato": ["tomate"], "mushroom": ["champinon", "seta"],
        "vegetable": ["verdura"], "potato": ["patata"], "sweet potato": ["boniato"], "avocado": ["aguacate"], "curry": ["curry"],
        "bread": ["pan", "tostada"], "toast": ["tostada", "pan"], "sandwich": ["sandwich", "bocadillo"], "wrap": ["wrap", "fajita"], "tortilla": ["fajita", "wrap", "tortilla"],
        "burger": ["hamburguesa"], "hamburger": ["hamburguesa"], "pizza": ["pizza"], "soup": ["sopa", "crema"], "stew": ["guiso", "estofado"],
        "banana": ["platano"], "apple": ["manzana"], "strawberry": ["fresa"], "blueberry": ["arandano"], "berry": ["fresa", "arandano", "frutos rojos"], "berries": ["fresa", "arandano", "frutos rojos"],
        "pancake": ["tortita", "pancake"], "smoothie": ["batido"], "milkshake": ["batido"], "cheese": ["queso"], "tofu": ["tofu"], "quinoa": ["quinoa"],
        "hummus": ["hummus"], "taco": ["taco"], "burrito": ["burrito"], "sushi": ["sushi"], "poke": ["poke"], "bowl": ["bowl"],
        "cake": ["bizcocho", "tarta"], "brownie": ["brownie"], "cookie": ["galleta"], "chocolate": ["chocolate"], "nut": ["nuez", "almendra", "frutos secos"], "almond": ["almendra"],
    ]

    /// Las recetas que se parecen a lo que ve el iPhone (de más a menos), como mucho `tope`
    static func parecidas(etiquetas: [String], tope: Int = 10) -> [RecetaGuardada] {
        var buscadas = Set<String>()
        for e in etiquetas {
            let t = llano(e)
            if let ws = palabras[t] { buscadas.formUnion(ws) }
            for w in t.split(whereSeparator: { !$0.isLetter }).map(String.init) {
                let uno = w.hasSuffix("es") && palabras[String(w.dropLast(2))] != nil ? String(w.dropLast(2)) : (w.hasSuffix("s") ? String(w.dropLast()) : w)
                if let ws = palabras[uno] ?? palabras[w] { buscadas.formUnion(ws) }
            }
        }
        guard !buscadas.isEmpty else { return [] }
        let puntuadas: [(RecetaGuardada, Int)] = todas().compactMap { r in
            let nombre = llano(r.n), resto = r.p
            var p = 0
            for w in buscadas {
                if nombre.contains(w) { p += 3 } else if resto.contains(w) { p += 1 }
            }
            return p > 0 ? (r, p) : nil
        }
        return puntuadas.sorted { $0.1 > $1.1 }.prefix(tope).map { $0.0 }
    }
}

/// Una receta del recetario del equipo, para Siri, la inteligencia visual y lo que hay en pantalla
@available(iOS 17.0, *)
struct RecetaApp: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Receta"
    static var defaultQuery = RecetasQuery()
    var id: String
    var nombre: String
    var kcal: Double?
    var proteina: Double?
    var ingredientes: [String]

    init(_ r: RecetaGuardada) {
        id = r.s; nombre = r.n; kcal = r.k; proteina = r.g; ingredientes = r.i ?? []
    }

    var subtitulo: String {
        var partes: [String] = []
        if let k = kcal { partes.append("\(Int(k.rounded())) kcal") }
        if let g = proteina { partes.append("\(Int(g.rounded())) g de proteína") }
        return partes.joined(separator: " · ")
    }

    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(nombre)", subtitle: subtitulo.isEmpty ? nil : "\(subtitulo)", image: .init(systemName: "fork.knife"))
    }

    /// Lo que se le da al sistema si pregunta por la receta que se ve (sin nada personal)
    var texto: String {
        var t = nombre
        if !subtitulo.isEmpty { t += " (\(subtitulo) por ración)" }
        if !ingredientes.isEmpty { t += ". Ingredientes: " + ingredientes.joined(separator: ", ") + "." }
        return t
    }
}

@available(iOS 17.0, *)
extension RecetaApp: Transferable {
    static var transferRepresentation: some TransferRepresentation {
        ProxyRepresentation(exporting: \.texto)
    }
}

@available(iOS 17.0, *)
struct RecetasQuery: EntityStringQuery {
    init() {}
    func entities(for identifiers: [String]) async throws -> [RecetaApp] {
        AlmacenRecetas.todas().filter { identifiers.contains($0.s) }.map(RecetaApp.init)
    }
    func entities(matching string: String) async throws -> [RecetaApp] {
        let q = AlmacenRecetas.llano(string).split(separator: " ").map(String.init).filter { $0.count >= 3 }
        guard !q.isEmpty else { return [] }
        return AlmacenRecetas.todas().filter { r in let n = AlmacenRecetas.llano(r.n); return q.allSatisfy { n.contains($0) || r.p.contains($0) } }.prefix(10).map(RecetaApp.init)
    }
    func suggestedEntities() async throws -> [RecetaApp] {
        AlmacenRecetas.todas().prefix(20).map(RecetaApp.init)
    }
}

/// Abrir una receta en la app (la usan la inteligencia visual, Siri y el buscador)
@available(iOS 17.0, *)
struct AbrirReceta: OpenIntent {
    static var title: LocalizedStringResource = "Abrir una receta"
    static var description = IntentDescription("Abre una receta del recetario del equipo.")
    @Parameter(title: "Receta", requestValueDialog: IntentDialog("¿Qué receta?"))
    var target: RecetaApp
    init() {}
    @MainActor
    func perform() async throws -> some IntentResult {
        let slug = target.id.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? target.id
        if let url = URL(string: "fbeequipo://ir/recetas/\(slug)") { FbeAppPlugin.abrir(url) }
        return .result()
    }
}

#if canImport(VisualIntelligence)
/// La inteligencia visual (iOS 26): lo que el iPhone ve en la foto o la captura → nuestras recetas parecidas
@available(iOS 26.0, *)
struct RecetasVisualQuery: IntentValueQuery {
    init() {}
    func values(for input: SemanticContentDescriptor) async throws -> [RecetaApp] {
        AlmacenRecetas.parecidas(etiquetas: input.labels).map(RecetaApp.init)
    }
}
#endif

/// Lo que hay en pantalla: la receta abierta (o nada), para el sistema
enum PantallaActual {
    private static let tipo = "com.fuerzabasadaenevidencia.equipo.receta"
    @MainActor
    static func receta(_ slug: String?, nombre: String?, en vista: UIViewController?) {
        guard let vista else { return }
        vista.userActivity?.invalidate()
        vista.userActivity = nil
        guard let slug, !slug.isEmpty, let nombre else { return }
        let a = NSUserActivity(activityType: tipo)
        a.title = nombre
        a.isEligibleForHandoff = false
        a.isEligibleForSearch = false
        a.isEligibleForPrediction = false
        if #available(iOS 18.2, *) {
            a.appEntityIdentifier = EntityIdentifier(for: RecetaApp.self, identifier: slug)
        }
        vista.userActivity = a
        a.becomeCurrent()
    }
}

// (IA del iPhone, tercera tanda, 14/12/2026) «Buscar con una foto» dentro del recetario: lo que el iPhone reconoce en la
// foto con Vision (vale en más iPhones que la inteligencia visual: no necesita Apple Intelligence), en inglés y de más a
// menos seguro; `parecidas` lo convierte en nuestras recetas.
extension AlmacenRecetas {
    static func etiquetas(de imagen: CGImage) -> [String] {
        let peticion = VNClassifyImageRequest()
        do { try VNImageRequestHandler(cgImage: imagen, options: [:]).perform([peticion]) } catch { return [] }
        let obs = (peticion.results ?? []).filter { $0.confidence >= 0.12 }.sorted { $0.confidence > $1.confidence }
        return obs.prefix(12).map { $0.identifier.replacingOccurrences(of: "_", with: " ") }
    }
}
