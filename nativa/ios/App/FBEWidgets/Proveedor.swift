import WidgetKit
import SwiftUI

/// (Widgets) Una entrada: lo último que mandó la app y si es de hoy
struct EntradaFBE: TimelineEntry {
    let date: Date
    let datos: DatosWidgets?
    /// (Mejoras visuales 2) La entrada de espera del sistema (mientras carga): se pinta en siluetas, no con la muestra
    var marcador = false
    /// Los datos son del día en que se pinta (si no, cada widget enseña su estado «abre la app»)
    var deHoy: Bool { datos?.fecha == FechaMadrid.dia(date) }
    /// Hay datos de coach (el coach que entrena con su ficha lleva también los de atleta)
    var esCoach: Bool { datos?.coach != nil || datos?.rol == "coach" }
    /// Lo que dicen los widgets de atleta sin datos de hoy: al coach, que lo suyo sale con su modo atleta
    var textoSinDatos: String { esCoach ? Textos.modoAtleta : Textos.abreLaApp }

    /// En el montón inteligente (Smart Stack) sube solo cuando hay algo pendiente hoy: la sesión, lo de hoy sin marcar,
    /// la comida que toca o, al coach, lo que espera revisión
    var relevance: TimelineEntryRelevance? {
        guard deHoy, let d = datos else { return TimelineEntryRelevance(score: 0) }
        var p: Float = 5
        if d.hoy?.estado == "entreno" { p += 50 }
        if (d.falta ?? []).contains(where: { !$0.hecho }) { p += 20 }
        if d.menu?.plato != nil && d.menu?.comido != true { p += 10 }
        if (d.coach?.revisar?.total ?? 0) > 0 { p += 30 }
        return TimelineEntryRelevance(score: p)
    }
}

extension View {
    /// Mientras el sistema carga el widget, siluetas en vez de datos de ejemplo
    func siluetas(_ e: EntradaFBE) -> some View { redacted(reason: e.marcador ? .placeholder : []) }
}

/// El mismo proveedor para todos: lee lo guardado (AlmacenWidgets) y pide otra lectura a medianoche, que es cuando lo
/// de hoy deja de valer. La app pide además recargar cada vez que manda datos nuevos.
struct ProveedorFBE: TimelineProvider {
    func placeholder(in context: Context) -> EntradaFBE { EntradaFBE(date: Date(), datos: Muestra.atleta, marcador: true) }

    func getSnapshot(in context: Context, completion: @escaping (EntradaFBE) -> Void) {
        // En la galería de widgets, siempre la muestra: es para ver cómo es (lo de verdad sale al ponerlo)
        completion(EntradaFBE(date: Date(), datos: context.isPreview ? Muestra.atleta : AlmacenWidgets.datos()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<EntradaFBE>) -> Void) {
        let ahora = Date()
        let d = AlmacenWidgets.datos()
        let medianoche = FechaMadrid.proximaMedianoche(ahora)
        // (mejoras nativas) a medianoche, lo de mañana que dejó la app (si lo dejó): la sesión que toca, la semana y lo de hoy
        let manana = AlmacenWidgets.datos(FechaMadrid.dia(medianoche.addingTimeInterval(1)))
        let entradas = [EntradaFBE(date: ahora, datos: d), EntradaFBE(date: medianoche.addingTimeInterval(1), datos: manana)]
        completion(Timeline(entries: entradas, policy: .after(medianoche.addingTimeInterval(60))))
    }
}

/// Lo que sale en la galería de widgets antes de tener datos (y en las vistas previas)
enum Muestra {
    static var atleta: DatosWidgets {
        var d = DatosWidgets()
        d.rol = "atleta"
        d.fecha = FechaMadrid.dia()
        d.hoy = .init(dia: "jueves 10", estado: "entreno", titulo: "Pierna A", detalle: "55 min · 6 ejercicios", sub: "semana 3 de Fuerza base",
                      ejercicios: [.init(n: "Sentadilla", p: "4 × 6"), .init(n: "Peso muerto rumano", p: "3 × 8"), .init(n: "Prensa", p: "3 × 10"), .init(n: "Zancadas", p: "3 × 10"),
                                   .init(n: "Curl femoral", p: "3 × 12"), .init(n: "Gemelo", p: "3 × 15")])
        d.falta = [.init(id: "s:creatina", txt: "Creatina", hecho: true), .init(id: "s:vitd", txt: "Vitamina D", hecho: true), .init(id: "p:luz", txt: "Luz al despertar", hecho: true),
                   .init(id: "p:respiracion", txt: "Respiración", hecho: false), .init(id: "p:agua", txt: "2 L de agua", hecho: false), .init(id: "p:cena", txt: "Cena", hecho: false)]
        d.semana = .init(dias: [.init(l: "L", e: "hecho"), .init(l: "M", e: "no"), .init(l: "X", e: "hecho"), .init(l: "J", e: "hoy"), .init(l: "V", e: "no"), .init(l: "S", e: "prog"), .init(l: "D", e: "no")],
                         hechas: 2, total: 4, racha: 7)
        d.llegas = .init(sueno: "7 h 32 min", frase: "HRV y pulso: en tu media", nivel: "bien")
        d.menu = .init(id: "muestra", cab: "Ahora toca · comida", plato: "Arroz con pollo y verduras", cifra: "42 g de proteína", llevas: "78 g", de: "de 130 g hoy", comido: false)
        return d
    }
    static var coach: DatosWidgets {
        var d = DatosWidgets()
        d.rol = "coach"
        d.fecha = FechaMadrid.dia()
        d.coach = .init(revisar: .init(total: 9, sesiones: 4, checkin: 3, videos: 2, semanalHechas: 2, semanalTotal: 6),
                        escribir: [.init(id: "a", ini: "AL", nombre: "Ana", motivo: "9 días sin saber de ti"),
                                   .init(id: "b", ini: "RM", nombre: "Rubén", motivo: "molestias en el check-in"),
                                   .init(id: "c", ini: "LG", nombre: "Luis", motivo: "récord en sentadilla")])
        return d
    }
}

/// Para los widgets del coach, la muestra del coach en la galería
struct ProveedorCoach: TimelineProvider {
    func placeholder(in context: Context) -> EntradaFBE { EntradaFBE(date: Date(), datos: Muestra.coach, marcador: true) }
    func getSnapshot(in context: Context, completion: @escaping (EntradaFBE) -> Void) {
        completion(EntradaFBE(date: Date(), datos: context.isPreview ? Muestra.coach : AlmacenWidgets.datos()))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<EntradaFBE>) -> Void) {
        ProveedorFBE().getTimeline(in: context, completion: completion)
    }
}
