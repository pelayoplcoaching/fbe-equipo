import WidgetKit
import SwiftUI
import AppIntents

/// (App Store, 15/12/2026) «Tu travesía»: el juego de los descansos en la pantalla de inicio. El lobo, lo que lleva
/// (km y estrellas), lo de esta semana, el tramo de su ruta hasta el siguiente sitio y el reto del día. Al tocarlo, la app
/// abre «Tu travesía» (fbeequipo://travesia). Pequeño, mediano y en la pantalla bloqueada (rectangular y en línea).
struct TravesiaWidget: Widget {
    let kind = "fbe.travesia"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE(tipo: .travesia)) { e in
            TravesiaVista(e: e).fondoFBE(tinte: Paleta.lila).siluetas(e)
        }
        .configurationDisplayName("Tu travesía")
        .description("Lo que lleva tu lobo en el juego de los descansos y el reto de hoy.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
    }
}

struct TravesiaVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE
    private var t: DatosWidgets.Travesia? { e.datos?.travesia }

    var body: some View {
        Group {
            if let t {
                switch familia {
                case .accessoryRectangular: rectangular(t)
                case .accessoryInline: Label("\(TravesiaVista.km(t.km)) · \(TravesiaVista.km(t.semana ?? 0)) esta semana", systemImage: "pawprint.fill")
                case .systemSmall: pequeno(t)
                default: mediano(t)
                }
            } else {
                SinDatos(titulo: "Tu travesía", icono: "pawprint.fill", texto: e.esCoach ? Textos.modoAtleta : "Juega en un descanso y tu lobo saldrá aquí.")
            }
        }
        .widgetURL(Enlace.url("travesia"))
    }

    /// «12,4 km» (o «850 m» por debajo de un kilómetro)
    static func km(_ x: Double) -> String {
        if x < 1 { return "\(Int((x * 1000).rounded())) m" }
        let f = NumberFormatter(); f.locale = Locale(identifier: "es_ES"); f.maximumFractionDigits = 1; f.minimumFractionDigits = x < 100 ? 1 : 0
        return "\(f.string(from: NSNumber(value: x)) ?? String(x)) km"
    }

    private func cifra(_ t: DatosWidgets.Travesia, tam: CGFloat) -> some View {
        Text(TravesiaVista.km(t.km)).font(.cifra(tam))
            .foregroundStyle(LinearGradient(colors: esquema == .dark ? [Paleta.blanco, Paleta.lila] : [Paleta.noche, Paleta.morado], startPoint: .top, endPoint: .bottom))
            .minimumScaleFactor(0.6).lineLimit(1)
            .contentTransition(.numericText(value: t.km))
    }

    /// El tramo de la ruta: del último sitio al siguiente, con el lobo donde va
    private func tramo(_ t: DatosWidgets.Travesia) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            GeometryReader { g in
                let k = CGFloat(min(1, max(0, t.tramo ?? 0)))
                ZStack(alignment: .leading) {
                    Capsule().fill(Paleta.terciaria(esquema).opacity(0.35)).frame(height: 5)
                    Capsule().fill(LinearGradient(colors: [Paleta.lila, Paleta.oro], startPoint: .leading, endPoint: .trailing)).frame(width: max(5, g.size.width * k), height: 5)
                    Image(systemName: "pawprint.fill").font(.system(size: 11, weight: .bold)).foregroundStyle(Paleta.oro)
                        .offset(x: max(0, min(g.size.width - 12, g.size.width * k - 6)), y: -9)
                }
                .frame(maxHeight: .infinity, alignment: .center)
            }
            .frame(height: 18)
            if let hacia = t.hacia {
                HStack(spacing: 4) {
                    if let desde = t.desde { Text(desde).lineLimit(1) }
                    Spacer(minLength: 4)
                    Text("\(hacia) · \(TravesiaVista.km(t.faltan ?? 0))").lineLimit(1)
                }
                .font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.secundaria(esquema))
            }
        }
    }

    private func reto(_ t: DatosWidgets.Travesia) -> some View {
        Group {
            if let r = t.reto {
                HStack(spacing: 5) {
                    Image(systemName: t.retoHecho == true ? "checkmark.seal.fill" : "star.fill").foregroundStyle(t.retoHecho == true ? Paleta.verde : Paleta.oro)
                    Text(t.retoHecho == true ? "Reto de hoy, cumplido" : r).lineLimit(1)
                    if t.retoHecho != true, let v = t.retoValor, let m = t.retoMeta, m > 0 { Text("\(v)/\(m)").font(.cifra(11)).foregroundStyle(Paleta.terciaria(esquema)) }
                }
                .font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.tinta(esquema))
            }
        }
    }

    private func pequeno(_ t: DatosWidgets.Travesia) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Cabecera(texto: "Tu travesía", icono: "pawprint.fill")
            Spacer(minLength: 0)
            cifra(t, tam: 30)
            if let s = t.semana, s > 0 { Text("\(TravesiaVista.km(s)) esta semana").font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1) }
            if t.hacia != nil { tramo(t) } else { reto(t) }
        }
    }

    private func mediano(_ t: DatosWidgets.Travesia) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Cabecera(texto: "Tu travesía", icono: "pawprint.fill", derecha: t.ruta)
            HStack(alignment: .firstTextBaseline, spacing: 10) {
                cifra(t, tam: 34)
                VStack(alignment: .leading, spacing: 1) {
                    if let s = t.semana, s > 0 { Text("\(TravesiaVista.km(s)) esta semana").lineLimit(1) }
                    if let e = t.estrellas, e > 0 { Text("\(e) \(e == 1 ? "estrella" : "estrellas")").lineLimit(1) }
                }
                .font(.system(size: 12, weight: .semibold)).foregroundStyle(Paleta.secundaria(esquema))
            }
            Spacer(minLength: 0)
            if t.hacia != nil { tramo(t) }
            reto(t)
        }
    }

    private func rectangular(_ t: DatosWidgets.Travesia) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Label("Tu travesía", systemImage: "pawprint.fill").font(.system(size: 12, weight: .bold)).widgetAccentable()
            Text(TravesiaVista.km(t.km)).font(.cifra(20)).lineLimit(1)
            if let hacia = t.hacia { Text("A \(TravesiaVista.km(t.faltan ?? 0)) de \(hacia)").font(.system(size: 12)).lineLimit(1) }
        }
    }
}

// MARK: - (1.0.12, 21/12/2026) «Tu ejercicio»: el que elijas, con lo que quieras ver

/// Qué enseña en grande
enum DatoEjercicio: String, AppEnum {
    case fuerza, mejor, ultima
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Dato"
    static var caseDisplayRepresentations: [DatoEjercicio: DisplayRepresentation] = [
        .fuerza: "Tu 1RM estimado", .mejor: "Tu mejor serie", .ultima: "La última vez",
    ]
}

/// Al mantener pulsado el widget → «Editar widget»
struct ElegirEjercicio: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Tu ejercicio"
    static var description = IntentDescription("Elige el ejercicio y lo que enseña.")
    @Parameter(title: "Ejercicio") var ejercicio: EjercicioApp?
    @Parameter(title: "Enseña", default: .fuerza) var dato: DatoEjercicio
    init() {}
}

struct EntradaEjercicio: TimelineEntry {
    let date: Date
    let ejercicio: EjercicioGuardado?
    let dato: DatoEjercicio
    var marcador = false
}

struct ProveedorEjercicio: AppIntentTimelineProvider {
    static let muestra = EjercicioGuardado(s: "sentadilla", n: "Sentadilla", m: "100 kg × 5", f: "12 dic", e: "116,7 kg", c: "+6,2 kg", u: nil, us: "95 kg × 5",
                                           p: [104, 105.5, 107, 106.2, 109, 110.8, 110.5, 113, 116.7])
    func placeholder(in context: Context) -> EntradaEjercicio { EntradaEjercicio(date: Date(), ejercicio: Self.muestra, dato: .fuerza, marcador: true) }
    func snapshot(for c: ElegirEjercicio, in context: Context) async -> EntradaEjercicio {
        EntradaEjercicio(date: Date(), ejercicio: Self.elegido(c) ?? (context.isPreview ? Self.muestra : nil), dato: c.dato)
    }
    func timeline(for c: ElegirEjercicio, in context: Context) async -> Timeline<EntradaEjercicio> {
        // (a medianoche, otra vez: «hace 3 días» cambia)
        Timeline(entries: [EntradaEjercicio(date: Date(), ejercicio: Self.elegido(c), dato: c.dato)], policy: .after(FechaMadrid.proximaMedianoche().addingTimeInterval(60)))
    }
    /// El que ha elegido; sin elegir (o si ya no está), el que más hace
    static func elegido(_ c: ElegirEjercicio) -> EjercicioGuardado? {
        let l = AlmacenEjercicios.todos()
        if let id = c.ejercicio?.id, let e = l.first(where: { $0.s == id }) { return e }
        return l.first
    }
}

struct EjercicioWidget: Widget {
    let kind = "fbe.ejercicio"
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: kind, intent: ElegirEjercicio.self, provider: ProveedorEjercicio()) { e in
            EjercicioVista(e: e).fondoFBE(tinte: Paleta.oro).redacted(reason: e.marcador ? .placeholder : [])
        }
        .configurationDisplayName("Tu ejercicio")
        .description("El ejercicio que elijas: tu 1RM estimado, tu mejor serie o la última vez que lo hiciste.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
    }
}

struct EjercicioVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    let e: EntradaEjercicio

    var body: some View {
        Group {
            if let x = e.ejercicio, let c = cifra(x) {
                switch familia {
                case .accessoryRectangular: rectangular(x, c)
                case .accessoryInline: Label("\(x.n): \(c.0)", systemImage: "dumbbell.fill")
                case .systemSmall: pequeno(x, c)
                default: mediano(x, c)
                }
            } else {
                SinDatos(titulo: "Tu ejercicio", icono: "dumbbell.fill", texto: "Abre la app una vez y saldrán aquí.")
            }
        }
        .widgetURL(Enlace.url(e.ejercicio.map { "ir/ejercicio/\($0.s)" } ?? "ir/buscar"))
    }

    /// La cifra grande y lo que la explica (si no hay 1RM —un ejercicio sin peso—, su mejor serie)
    private func cifra(_ x: EjercicioGuardado) -> (String, String)? {
        switch e.dato {
        case .fuerza:
            if let v = x.e { return (v, "1RM estimado") }
            return x.m.map { ($0, x.f.map { f in "Tu mejor serie, \(f)" } ?? "Tu mejor serie") }
        case .mejor: return x.m.map { ($0, x.f.map { f in "Tu mejor serie, \(f)" } ?? "Tu mejor serie") }
        case .ultima: return (x.us ?? x.m).map { ($0, Self.hace(x.u, e.date) ?? "La última vez") }
        }
    }

    /// «hoy», «ayer», «hace 6 días»
    static func hace(_ dia: String?, _ ahora: Date) -> String? {
        guard let dia else { return nil }
        let f = DateFormatter(); f.dateFormat = "yyyy-MM-dd"; f.timeZone = FechaMadrid.zona; f.locale = Locale(identifier: "en_US_POSIX")
        guard let a = f.date(from: dia), let b = f.date(from: FechaMadrid.dia(ahora)) else { return nil }
        let n = Int((b.timeIntervalSince(a) / 86400).rounded())
        return n <= 0 ? "Hoy" : n == 1 ? "Ayer" : "Hace \(n) días"
    }

    private func grande(_ t: String, tam: CGFloat) -> some View {
        Text(t).font(.cifra(tam)).minimumScaleFactor(0.55).lineLimit(1)
            .foregroundStyle(LinearGradient(colors: esquema == .dark ? [Paleta.blanco, Paleta.lila] : [Paleta.noche, Paleta.morado], startPoint: .top, endPoint: .bottom))
            .widgetAccentable()
    }

    @ViewBuilder private func cambio(_ x: EjercicioGuardado) -> some View {
        if e.dato == .fuerza, let c = x.c, x.e != nil {
            HStack(spacing: 3) {
                Image(systemName: c.hasPrefix("+") ? "arrow.up.right" : c.hasPrefix("−") ? "arrow.down.right" : "equal").font(.system(size: 10, weight: .bold))
                Text(c).font(.system(size: 12, weight: .semibold)).monospacedDigit()
            }
            .foregroundStyle(c.hasPrefix("+") ? Paleta.verdeTexto(esquema) : Paleta.secundaria(esquema))
            .accessibilityElement(children: .combine)
        }
    }

    private func pequeno(_ x: EjercicioGuardado, _ c: (String, String)) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            Cabecera(texto: x.n, icono: "dumbbell.fill")
            Spacer(minLength: 0)
            grande(c.0, tam: 30)
            Text(c.1).font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1)
            if let p = x.p, p.count >= 3, e.dato == .fuerza { LineaEjercicio(puntos: p).frame(height: 26).padding(.top, 3) } else { cambio(x) }
        }
    }

    private func mediano(_ x: EjercicioGuardado, _ c: (String, String)) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            // (con «La última vez» ya lo dice debajo de la cifra)
            Cabecera(texto: x.n, icono: "dumbbell.fill", derecha: e.dato == .ultima ? nil : Self.hace(x.u, e.date))
            HStack(alignment: .center, spacing: 14) {
                VStack(alignment: .leading, spacing: 3) {
                    grande(c.0, tam: 34)
                    Text(c.1).font(.system(size: 12, weight: .semibold)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1)
                    cambio(x)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                if let p = x.p, p.count >= 3 { LineaEjercicio(puntos: p).frame(maxWidth: .infinity, maxHeight: .infinity) }
            }
            .frame(maxHeight: .infinity)
        }
    }

    private func rectangular(_ x: EjercicioGuardado, _ c: (String, String)) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Label(x.n, systemImage: "dumbbell.fill").font(.system(size: 12, weight: .bold)).lineLimit(1).widgetAccentable()
            Text(c.0).font(.cifra(20)).lineLimit(1).minimumScaleFactor(0.7)
            Text(c.1).font(.system(size: 12)).lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// La línea de las últimas semanas, con su relleno y el último punto marcado
struct LineaEjercicio: View {
    let puntos: [Double]
    var body: some View {
        GeometryReader { g in
            // La altura entera es, como poco, un 8 % de la cifra: medio kilo arriba o abajo no parece un barranco
            let mn = puntos.min() ?? 0, mx = puntos.max() ?? 1, r = max(mx - mn, mx * 0.08, 0.001), lo = (mn + mx) / 2 - r / 2
            let pts = puntos.enumerated().map { i, v in
                CGPoint(x: 3 + (g.size.width - 6) * CGFloat(i) / CGFloat(max(1, puntos.count - 1)), y: 3 + (g.size.height - 6) * (1 - CGFloat((v - lo) / r)))
            }
            ZStack {
                Path { p in
                    guard let a = pts.first, let z = pts.last else { return }
                    p.move(to: CGPoint(x: a.x, y: g.size.height)); pts.forEach { p.addLine(to: $0) }
                    p.addLine(to: CGPoint(x: z.x, y: g.size.height)); p.closeSubpath()
                }
                .fill(LinearGradient(colors: [Paleta.lila.opacity(0.30), Paleta.lila.opacity(0.02)], startPoint: .top, endPoint: .bottom))
                Path { p in guard let a = pts.first else { return }; p.move(to: a); pts.dropFirst().forEach { p.addLine(to: $0) } }
                    .stroke(LinearGradient(colors: [Paleta.lila, Paleta.oro], startPoint: .leading, endPoint: .trailing), style: StrokeStyle(lineWidth: 2.4, lineCap: .round, lineJoin: .round))
                if let z = pts.last { Circle().fill(Paleta.oro).frame(width: 7, height: 7).position(z) }
            }
        }
        .accessibilityHidden(true)
    }
}

