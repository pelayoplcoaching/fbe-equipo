import WidgetKit
import SwiftUI

/// (iPhone 1.0.9, 20/12/2026) «Tu equipo hoy» en la pantalla de inicio: quién del equipo ha dicho que entrena hoy (y a qué
/// hora), cómo va el reto del equipo en marcha y quién te ha animado esta semana (web: logica/widgets.js, piezaEquipo). Al
/// tocarlo, la app abre Equipo (fbeequipo://equipo). Solo nombres del equipo y recuentos de constancia: nada de salud ni de
/// kilos. Pequeño, mediano y en la pantalla bloqueada (rectangular y en línea). Lo de otro día no se enseña.
struct EquipoWidget: Widget {
    let kind = "fbe.equipo"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE(tipo: .equipo)) { e in
            EquipoVista(e: e).fondoFBE(tinte: Paleta.lila).siluetas(e)
        }
        .configurationDisplayName("Tu equipo hoy")
        .description("Quién del equipo entrena hoy, cómo va el reto y quién te ha animado.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
    }
}

struct EquipoVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE
    private var q: DatosWidgets.Equipo? { e.deHoy ? e.datos?.equipo : nil }
    static let icono = "person.3.fill"

    var body: some View {
        Group {
            if let q {
                switch familia {
                case .accessoryRectangular: rectangular(q)
                case .accessoryInline: Label(EquipoVista.linea(q), systemImage: EquipoVista.icono)
                case .systemSmall: pequeno(q)
                default: mediano(q)
                }
            } else {
                SinDatos(titulo: "Tu equipo hoy", icono: EquipoVista.icono, texto: e.esCoach ? Textos.modoAtleta : Textos.abreLaApp)
            }
        }
        .widgetURL(Enlace.url("equipo"))
    }

    // MARK: Los textos

    /// «3 entrenan hoy» / «1 entrena hoy»
    static func entrenan(_ n: Int) -> String { n == 1 ? "1 entrena hoy" : "\(n) entrenan hoy" }
    /// «Ana L., Rubén M. y 2 más» (con los nombres que hay y cuántos son en total)
    static func lista(_ nombres: [String], total: Int) -> String {
        let resto = max(0, total - nombres.count)
        if resto > 0 { return "\(nombres.joined(separator: ", ")) y \(resto) más" }
        if nombres.count <= 1 { return nombres.first ?? "" }
        return "\(nombres.dropLast().joined(separator: ", ")) y \(nombres.last ?? "")"
    }
    /// «Te han animado: Ana L. y Rubén M.»
    static func animos(_ q: DatosWidgets.Equipo) -> String? {
        guard let a = q.animos, !a.isEmpty else { return nil }
        return "Te han animado: \(lista(a, total: q.nAnimos ?? a.count))"
    }
    /// «45 de 60 sesiones»
    static func cifraReto(_ r: DatosWidgets.Equipo.Reto) -> String { "\(r.v) de \(r.m) \(r.u ?? "sesiones")" }
    /// Lo que cabe en una línea (pantalla bloqueada)
    static func linea(_ q: DatosWidgets.Equipo) -> String {
        if let n = q.nHoy, n > 0 { return entrenan(n) }
        if let r = q.reto { return "\(r.t): \(r.v)/\(r.m)" }
        if let n = q.nAnimos, n > 0 { return n == 1 ? "1 ánimo esta semana" : "\(n) ánimos esta semana" }
        return "Tu equipo"
    }

    // MARK: Las piezas

    /// Uno que entrena hoy: el nombre y, a la derecha, la hora (si la dijo)
    private func fila(_ p: DatosWidgets.Equipo.Persona) -> some View {
        HStack(spacing: 6) {
            Circle().fill(Paleta.oro).frame(width: 6, height: 6).accessibilityHidden(true)
            Text(p.n).font(.system(size: 13, weight: .semibold)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1)
            Spacer(minLength: 4)
            if let h = p.h { Text(h).font(.cifra(13)).foregroundStyle(Paleta.secundaria(esquema)) }
        }
        .accessibilityElement(children: .combine)
    }

    /// El reto: su título, la barra y lo que lleva
    private func reto(_ r: DatosWidgets.Equipo.Reto) -> some View {
        let k = r.m > 0 ? min(1, max(0, Double(r.v) / Double(r.m))) : 0
        return VStack(alignment: .leading, spacing: 3) {
            HStack(spacing: 4) {
                Image(systemName: k >= 1 ? "checkmark.seal.fill" : "flag.checkered").foregroundStyle(k >= 1 ? Paleta.verde : Paleta.oro)
                Text(r.t).lineLimit(1)
            }
            .font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.tinta(esquema))
            GeometryReader { g in
                ZStack(alignment: .leading) {
                    Capsule().fill(Paleta.terciaria(esquema).opacity(0.35))
                    Capsule().fill(LinearGradient(colors: [Paleta.lila, k >= 1 ? Paleta.verde : Paleta.oro], startPoint: .leading, endPoint: .trailing))
                        .frame(width: max(5, g.size.width * CGFloat(k)))
                }
            }
            .frame(height: 5)
            Text(EquipoVista.cifraReto(r)).font(.cifra(11)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1)
        }
        .accessibilityElement(children: .combine)
    }

    private func lineaAnimos(_ q: DatosWidgets.Equipo) -> some View {
        Group {
            if let t = EquipoVista.animos(q) {
                Label { Text(t).lineLimit(2) } icon: { Image(systemName: "hands.clap.fill").foregroundStyle(Paleta.oro) }
                    .font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.secundaria(esquema))
            }
        }
    }

    // MARK: Los tamaños

    private func pequeno(_ q: DatosWidgets.Equipo) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Cabecera(texto: "Tu equipo hoy", icono: EquipoVista.icono)
            Spacer(minLength: 0)
            if let n = q.nHoy, n > 0 {
                Text("\(n)").font(.cifra(30)).foregroundStyle(Paleta.tinta(esquema)).contentTransition(.numericText(value: Double(n)))
                Text(n == 1 ? "entrena hoy" : "entrenan hoy").font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.secundaria(esquema))
            }
            if let r = q.reto { reto(r) } else { lineaAnimos(q) }
        }
    }

    private func mediano(_ q: DatosWidgets.Equipo) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Cabecera(texto: "Tu equipo hoy", icono: EquipoVista.icono, derecha: q.nHoy.map { EquipoVista.entrenan($0) })
            HStack(alignment: .top, spacing: 12) {
                VStack(alignment: .leading, spacing: 3) {
                    if let gente = q.hoy, !gente.isEmpty {
                        ForEach(Array(gente.prefix(3).enumerated()), id: \.offset) { _, p in fila(p) }
                        if let n = q.nHoy, n > 3 { Text("y \(n - 3) más").font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.terciaria(esquema)) }
                    } else {
                        Text("Hoy, nadie ha dicho a qué hora entrena.").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(2)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                if let r = q.reto { reto(r).frame(maxWidth: .infinity, alignment: .leading) }
            }
            Spacer(minLength: 0)
            lineaAnimos(q)
        }
    }

    private func rectangular(_ q: DatosWidgets.Equipo) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Label("Tu equipo", systemImage: EquipoVista.icono).font(.system(size: 12, weight: .bold)).widgetAccentable()
            Text(EquipoVista.linea(q)).font(.system(size: 14, weight: .semibold)).lineLimit(1)
            if let r = q.reto, (q.nHoy ?? 0) > 0 { Text("\(r.t): \(r.v)/\(r.m)").font(.system(size: 12)).lineLimit(1) }
            else if let t = EquipoVista.animos(q) { Text(t).font(.system(size: 12)).lineLimit(1) }
        }
    }
}

// MARK: - (1.0.10, F28) «Tu coach»

/// «Tu coach» (atleta): si tu coach te ha escrito y cuándo, cuántos mensajes suyos tienes sin leer y botones para contestarle
/// o mandarle una nota de voz. Nunca el texto de un mensaje. Con su foto (la que deja la app para los avisos de sus mensajes:
/// AlmacenWidgets.remitente). La web manda los datos (logica/widgets.js, piezaChat) y, al llegar un mensaje suyo, la extensión
/// de avisos suma uno sin abrir la app (AlmacenWidgets.sumarMensajeCoach).
struct CoachWidget: Widget {
    let kind = "fbe.tucoach"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE(tipo: .chat)) { e in
            CoachVista(e: e).fondoFBE(tinte: Paleta.lila).siluetas(e)
        }
        .configurationDisplayName("Tu coach")
        .description("Si tu coach te ha escrito y cuándo, con un botón para contestarle.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

struct CoachVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE
    private var q: DatosWidgets.Chat? { e.datos?.rol == "atleta" ? e.datos?.chat : nil }
    static let icono = "bubble.left.and.bubble.right.fill"

    var body: some View {
        Group {
            if let q {
                switch familia {
                case .accessoryCircular: circular(q)
                case .accessoryRectangular: rectangular(q)
                case .accessoryInline: Label(CoachVista.linea(q, ahora: e.date), systemImage: CoachVista.icono)
                case .systemSmall: pequeno(q)
                default: mediano(q)
                }
            } else {
                SinDatos(titulo: "Tu coach", icono: CoachVista.icono, texto: e.esCoach ? Textos.modoAtleta : "Cuando tu coach te escriba, lo verás aquí.")
            }
        }
        .widgetURL(Enlace.url("ir/mensajes"))
    }

    // MARK: Los textos

    static func nombre(_ q: DatosWidgets.Chat) -> String { (q.c?.isEmpty == false ? q.c! : "Tu coach") }
    static func sinLeer(_ n: Int) -> String { n == 1 ? "1 mensaje sin leer" : "\(n) mensajes sin leer" }
    static func fecha(_ q: DatosWidgets.Chat) -> Date? { q.u.flatMap { ISO8601DateFormatter.conFraccion.date(from: $0) ?? ISO8601DateFormatter().date(from: $0) } }
    /// «Te escribió hace 2 horas» / «Hoy no te ha escrito»
    static func cuando(_ q: DatosWidgets.Chat, ahora: Date) -> String {
        guard let f = fecha(q) else { return "Aún no te ha escrito" }
        let r = RelativeDateTimeFormatter()
        r.locale = Locale(identifier: "es_ES")
        r.unitsStyle = .full
        return "Te escribió \(r.localizedString(for: min(f, ahora), relativeTo: ahora))"
    }
    static func linea(_ q: DatosWidgets.Chat, ahora: Date) -> String {
        if let n = q.n, n > 0 { return "\(nombre(q)): \(sinLeer(n))" }
        return cuando(q, ahora: ahora)
    }

    // MARK: Las piezas

    private var foto: UIImage? { AlmacenWidgets.remitente()?.foto.flatMap { UIImage(data: $0) } }
    private func avatar(_ q: DatosWidgets.Chat, tam: CGFloat) -> some View {
        ZStack(alignment: .topTrailing) {
            Group {
                if let f = foto {
                    Image(uiImage: f).resizable().scaledToFill()
                } else {
                    Text(String(CoachVista.nombre(q).prefix(1))).font(.system(size: tam * 0.45, weight: .bold)).foregroundStyle(.white)
                        .frame(maxWidth: .infinity, maxHeight: .infinity).background(Paleta.lila)
                }
            }
            .frame(width: tam, height: tam).clipShape(Circle())
            .overlay(Circle().strokeBorder(.white.opacity(0.35), lineWidth: 1))
            if let n = q.n, n > 0 {
                Text("\(min(n, 99))").font(.cifra(tam * 0.3)).foregroundStyle(.white).padding(.horizontal, 5).padding(.vertical, 1)
                    .background(Capsule().fill(Paleta.coralHondo)).offset(x: 4, y: -3)
            }
        }
        .accessibilityHidden(true)
    }
    private func boton(_ texto: String, _ icono: String, _ ruta: String, principal: Bool) -> some View {
        Link(destination: Enlace.url(ruta)) {
            Label(texto, systemImage: icono).font(.system(size: 12, weight: .semibold)).lineLimit(1)
                .padding(.horizontal, 10).padding(.vertical, 6)
                .frame(maxWidth: .infinity)
                .background(Capsule().fill(principal ? Paleta.lila : Paleta.terciaria(esquema).opacity(0.25)))
                .foregroundStyle(principal ? .white : Paleta.tinta(esquema))
        }
    }

    // MARK: Los tamaños

    private func pequeno(_ q: DatosWidgets.Chat) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Cabecera(texto: "Tu coach", icono: CoachVista.icono)
            HStack(spacing: 8) {
                avatar(q, tam: 40)
                Text(CoachVista.nombre(q)).font(.system(size: 14, weight: .bold)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1)
            }
            Spacer(minLength: 0)
            if let n = q.n, n > 0 {
                Text(CoachVista.sinLeer(n)).font(.system(size: 12, weight: .semibold)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(2)
            } else {
                Text(CoachVista.cuando(q, ahora: e.date)).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(2)
            }
            Label("Escribir", systemImage: "square.and.pencil").font(.system(size: 11, weight: .bold)).foregroundStyle(Paleta.lila)
        }
        .accessibilityElement(children: .combine)
    }

    private func mediano(_ q: DatosWidgets.Chat) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Cabecera(texto: "Tu coach", icono: CoachVista.icono, derecha: (q.n ?? 0) > 0 ? CoachVista.sinLeer(q.n!) : nil)
            HStack(spacing: 10) {
                avatar(q, tam: 46)
                VStack(alignment: .leading, spacing: 2) {
                    Text(CoachVista.nombre(q)).font(.system(size: 15, weight: .bold)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1)
                    Text(CoachVista.cuando(q, ahora: e.date)).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1)
                }
                Spacer(minLength: 0)
            }
            .accessibilityElement(children: .combine)
            Spacer(minLength: 0)
            HStack(spacing: 8) {
                boton("Escribir", "square.and.pencil", "ir/mensajes", principal: true)
                boton("Nota de voz", "mic.fill", "ir/grabar", principal: false)
            }
        }
    }

    private func circular(_ q: DatosWidgets.Chat) -> some View {
        ZStack {
            AccessoryWidgetBackground()
            if let f = foto {
                Image(uiImage: f).resizable().scaledToFill().clipShape(Circle()).padding(4).widgetAccentable()
            } else {
                Image(systemName: CoachVista.icono).font(.system(size: 18, weight: .semibold)).widgetAccentable()
            }
            if let n = q.n, n > 0 {
                Text("\(min(n, 9))").font(.system(size: 11, weight: .heavy)).padding(4).background(Circle().fill(.background)).offset(x: 14, y: -14)
            }
        }
        .accessibilityLabel(CoachVista.linea(q, ahora: e.date))
    }

    private func rectangular(_ q: DatosWidgets.Chat) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Label("Tu coach", systemImage: CoachVista.icono).font(.system(size: 12, weight: .bold)).widgetAccentable()
            Text((q.n ?? 0) > 0 ? CoachVista.sinLeer(q.n!) : CoachVista.cuando(q, ahora: e.date)).font(.system(size: 14, weight: .semibold)).lineLimit(2)
        }
    }
}

extension ISO8601DateFormatter {
    /// Las fechas de la base llevan milésimas («2026-12-21T10:30:00.123Z»)
    static let conFraccion: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f
    }()
}
