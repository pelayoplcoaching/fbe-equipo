import WidgetKit
import SwiftUI

/// (remate de widgets, 13/12/2026) Qué widget pinta la entrada: cada uno sube en el montón inteligente a su hora
enum TipoWidget { case general, hoy, loDeHoy, semana, llegas, menu, revisar, escribir, travesia, equipo, chat }

/// (Widgets) Una entrada: lo último que mandó la app y si es de hoy
struct EntradaFBE: TimelineEntry {
    let date: Date
    let datos: DatosWidgets?
    /// (Mejoras visuales 2) La entrada de espera del sistema (mientras carga): se pinta en siluetas, no con la muestra
    var marcador = false
    /// (remate) De qué widget es (con .general, la relevancia de siempre)
    var tipo: TipoWidget = .general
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
        // (remate) cada widget, a su hora: «Cómo llegas» por la mañana, «Menú» a la hora de cada comida…
        if tipo != .general { return TimelineEntryRelevance(score: RelevanciaHora.puntos(tipo, d, date)) }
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

/// (remate de widgets, 13/12/2026) Cuándo conviene ver cada widget, para el montón inteligente (Smart Stack): los mismos
/// datos, con más o menos relevancia según la hora de Madrid. Solo ordena el montón: no cambia lo que enseña el widget.
enum RelevanciaHora {
    /// Las horas a las que cambia lo que conviene ver (una entrada en cada una)
    static let cortes = [6, 9, 11, 13, 16, 20, 23]
    /// Las franjas de cada comida, como en la web (logica/comidas.js, FRANJAS_TOMA)
    static let franjas: [(toma: String, desde: Int, hasta: Int)] = [("desayuno", 5, 11), ("media_manana", 11, 13), ("comida", 13, 16), ("merienda", 16, 20), ("cena", 20, 23)]
    private static var calendario: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = FechaMadrid.zona; return c }
    static func hora(_ d: Date) -> Int { calendario.component(.hour, from: d) }
    /// 1 = domingo … 7 = sábado
    static func diaSemana(_ d: Date) -> Int { calendario.component(.weekday, from: d) }
    static func tomaDeLaHora(_ h: Int) -> String { franjas.first { h >= $0.desde && h < $0.hasta }?.toma ?? "recena" }
    /// Los cortes que quedan hoy (después de ahora y antes de medianoche)
    static func momentos(_ ahora: Date, hasta fin: Date) -> [Date] {
        let c = calendario
        let inicio = c.startOfDay(for: ahora)
        return cortes.compactMap { c.date(byAdding: .hour, value: $0, to: inicio) }.filter { $0 > ahora && $0 < fin }
    }

    static func puntos(_ t: TipoWidget, _ d: DatosWidgets, _ fecha: Date) -> Float {
        let h = hora(fecha)
        switch t {
        case .general:
            return 5
        case .llegas:
            // por la mañana, antes de decidir cómo entrenar
            guard d.llegas != nil else { return 2 }
            return (6..<12).contains(h) ? 60 : 8
        case .hoy:
            switch d.hoy?.estado {
            case "entreno": return (6..<22).contains(h) ? 60 : 15
            case "hecha", "semana": return 5
            default: return 3
            }
        case .loDeHoy:
            let pendientes = (d.falta ?? []).filter { !$0.hecho }
            guard !pendientes.isEmpty else { return 2 }
            // lo que tiene su aviso en las próximas tres horas sube arriba
            let pronto = pendientes.contains { c in
                guard let hh = c.h, let x = Int(hh.prefix(2)) else { return false }
                return x >= h && x < h + 3
            }
            return pronto ? 55 : 20
        case .menu:
            guard let m = d.menu, m.plato != nil, m.comido != true else { return 2 }
            // a la hora de una comida que aún está sin comer
            let toca = tomaDeLaHora(h)
            if (m.pend ?? []).contains(where: { $0.toma == toca }) { return 50 }
            return (7..<23).contains(h) ? 12 : 3
        case .semana:
            // el domingo por la tarde (la semana que acaba) y el lunes por la mañana (la que empieza)
            let w = diaSemana(fecha)
            return (w == 1 && h >= 18) || (w == 2 && h < 12) ? 30 : 8
        case .revisar:
            guard (d.coach?.revisar?.total ?? 0) > 0 else { return 2 }
            let w = diaSemana(fecha)
            return (w == 1 || w == 7) && (9..<21).contains(h) ? 60 : 30
        case .escribir:
            guard !(d.coach?.escribir ?? []).isEmpty else { return 2 }
            return (9..<13).contains(h) ? 45 : 20
        case .travesia:
            // (App Store) por la tarde, con el reto del día sin cumplir
            guard let t = d.travesia else { return 2 }
            return t.reto != nil && t.retoHecho != true && (16..<22).contains(h) ? 25 : 6
        case .equipo:
            // (iPhone 1.0.9) «Tu equipo hoy»: de día, si alguien del equipo ha dicho que entrena hoy
            guard let q = d.equipo else { return 2 }
            return (q.nHoy ?? 0) > 0 && (7..<21).contains(h) ? 20 : 5
        case .chat:
            // (1.0.10, F28) «Tu coach»: arriba si tiene algo tuyo sin leer
            guard let q = d.chat else { return 2 }
            return (q.n ?? 0) > 0 ? 50 : 4
        }
    }
}

/// El mismo proveedor para todos: lee lo guardado (AlmacenWidgets) y pide otra lectura a medianoche, que es cuando lo
/// de hoy deja de valer. La app pide además recargar cada vez que manda datos nuevos.
struct ProveedorFBE: TimelineProvider {
    /// (remate) De qué widget es: con un tipo, el día lleva una entrada en cada corte de RelevanciaHora
    var tipo: TipoWidget = .general

    func placeholder(in context: Context) -> EntradaFBE { EntradaFBE(date: Date(), datos: Muestra.atleta, marcador: true) }

    func getSnapshot(in context: Context, completion: @escaping (EntradaFBE) -> Void) {
        // En la galería de widgets, siempre la muestra: es para ver cómo es (lo de verdad sale al ponerlo)
        completion(EntradaFBE(date: Date(), datos: context.isPreview ? Muestra.atleta : AlmacenWidgets.datos(), tipo: tipo))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<EntradaFBE>) -> Void) {
        let ahora = Date()
        let d = AlmacenWidgets.datos()
        let medianoche = FechaMadrid.proximaMedianoche(ahora)
        // (mejoras nativas) a medianoche, lo de mañana que dejó la app (si lo dejó): la sesión que toca, la semana y lo de hoy
        let manana = AlmacenWidgets.datos(FechaMadrid.dia(medianoche.addingTimeInterval(1)))
        var entradas = [EntradaFBE(date: ahora, datos: d, tipo: tipo)]
        // (remate) los mismos datos en cada corte de hoy, con la relevancia de esa hora
        if tipo != .general {
            entradas += RelevanciaHora.momentos(ahora, hasta: medianoche).map { EntradaFBE(date: $0, datos: d, tipo: tipo) }
        }
        entradas.append(EntradaFBE(date: medianoche.addingTimeInterval(1), datos: manana, tipo: tipo))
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
        // (App Store) «Tu travesía», de ejemplo: a medio camino de Pola de Lena al puerto de Pajares
        d.travesia = .init(km: 24.6, estrellas: 186, semana: 1.8, ruta: "De Mieres a Madrid", desde: "Pola de Lena", hacia: "Puerto de Pajares", faltan: 13.4,
                           tramo: 0.48, reto: "Coge 12 estrellas hoy", retoHecho: false, retoValor: 7, retoMeta: 12)
        // (iPhone 1.0.9) «Tu equipo hoy», de ejemplo
        d.equipo = .init(hoy: [.init(n: "Carlos V.", h: "19:00"), .init(n: "Lucía F.", h: "07:30"), .init(n: "Bea R.", h: nil)], nHoy: 3,
                         reto: .init(t: "Diciembre sin fallar", v: 45, m: 60, u: "sesiones", eq: true), animos: ["Ana L.", "Rubén M."], nAnimos: 2)
        // (1.0.10, F28) «Tu coach», de ejemplo: dos sin leer, de hace 20 minutos
        d.chat = .init(n: 2, u: ISO8601DateFormatter().string(from: Date().addingTimeInterval(-1200)), c: "Pelayo")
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
    var tipo: TipoWidget = .general
    func placeholder(in context: Context) -> EntradaFBE { EntradaFBE(date: Date(), datos: Muestra.coach, marcador: true) }
    func getSnapshot(in context: Context, completion: @escaping (EntradaFBE) -> Void) {
        completion(EntradaFBE(date: Date(), datos: context.isPreview ? Muestra.coach : AlmacenWidgets.datos(), tipo: tipo))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<EntradaFBE>) -> Void) {
        ProveedorFBE(tipo: tipo).getTimeline(in: context, completion: completion)
    }
}
