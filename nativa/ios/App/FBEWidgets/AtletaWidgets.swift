import WidgetKit
import SwiftUI
import AppIntents

// MARK: - 2 · «Lo de hoy, de un toque»

/// Marca o desmarca una casilla de «Lo de hoy» sin abrir la app (corre en la extensión: lo apunta en la cola, que la app
/// recoge al abrirse, y el widget se vuelve a pintar al momento)
struct MarcarCosa: AppIntent {
    static var title: LocalizedStringResource = "Marcar"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Id") var id: String
    @Parameter(title: "Hecho") var hecho: Bool
    init() {}
    init(id: String, hecho: Bool) { self.id = id; self.hecho = hecho }
    func perform() async throws -> some IntentResult {
        AlmacenWidgets.marcar(tipo: "cosa", id: id, hecho: hecho)
        return .result()
    }
}

struct LoDeHoyWidget: Widget {
    let kind = "fbe.lodehoy"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE()) { e in
            LoDeHoyVista(e: e).fondoFBE()
        }
        .configurationDisplayName("Lo de hoy")
        .description("Tus suplementos y protocolos de hoy: márcalos sin abrir la app.")
        .supportedFamilies([.systemMedium])
    }
}

struct LoDeHoyVista: View {
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE
    private var lista: [DatosWidgets.Cosa] { e.datos?.falta ?? [] }

    var body: some View {
        if !e.deHoy || lista.isEmpty {
            SinDatos(titulo: "Lo de hoy", texto: e.textoSinDatos).widgetURL(Enlace.url("hoy"))
        } else {
            VStack(alignment: .leading, spacing: 8) {
                Cabecera(texto: "Lo de hoy", derecha: "\(lista.filter(\.hecho).count) de \(lista.count)")
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 8), GridItem(.flexible(), spacing: 8)], alignment: .leading, spacing: 6) {
                    ForEach(lista.prefix(6)) { c in
                        Button(intent: MarcarCosa(id: c.id, hecho: !c.hecho)) {
                            HStack(spacing: 7) {
                                ZStack {
                                    Circle().fill(c.hecho ? Paleta.verde : Color.clear)
                                    Circle().strokeBorder(c.hecho ? Paleta.verde : Paleta.lavanda, lineWidth: 1.6)
                                    if c.hecho { Image(systemName: "checkmark").font(.system(size: 9, weight: .heavy)).foregroundStyle(Paleta.noche) }
                                }
                                .frame(width: 18, height: 18)
                                .widgetAccentable()
                                Text(c.txt).font(.system(size: 13, weight: .medium)).lineLimit(1)
                                    .foregroundStyle(c.hecho ? Paleta.secundaria(esquema) : Paleta.tinta(esquema))
                                    .strikethrough(c.hecho, color: Paleta.secundaria(esquema))
                                Spacer(minLength: 0)
                            }
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                    }
                }
                Spacer(minLength: 0)
            }
            .widgetURL(Enlace.url("hoy"))
        }
    }
}

// MARK: - 3 · «Tu semana»

struct SemanaWidget: Widget {
    let kind = "fbe.semana"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE()) { e in
            SemanaVista(e: e).fondoFBE()
        }
        .configurationDisplayName("Tu semana")
        .description("Lo que llevas hecho esta semana y tu racha.")
        .supportedFamilies([.systemMedium, .accessoryCircular, .accessoryInline])
    }
}

struct SemanaVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE
    private var s: DatosWidgets.Semana? { e.datos?.semana }

    var body: some View {
        Group {
            switch familia {
            case .accessoryCircular: circular
            case .accessoryInline: linea
            default:
                if let s, e.deHoy { mediano(s) } else { SinDatos(titulo: "Tu semana", texto: e.textoSinDatos) }
            }
        }
        .widgetURL(Enlace.url("semana"))
    }

    private func mediano(_ s: DatosWidgets.Semana) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Cabecera(texto: "Tu semana")
            HStack(alignment: .firstTextBaseline, spacing: 18) {
                VStack(alignment: .leading, spacing: 0) {
                    Text("\(s.hechas) de \(s.total)").font(.cifra(26)).foregroundStyle(Paleta.tinta(esquema))
                    Text("sesiones hechas").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema))
                }
                if let r = s.racha, r > 0 {
                    VStack(alignment: .leading, spacing: 0) {
                        HStack(spacing: 3) {
                            Image(systemName: "flame.fill").font(.system(size: 15)).foregroundStyle(Paleta.hoy(esquema)).widgetAccentable()
                            Text("\(r)").font(.cifra(26)).foregroundStyle(Paleta.tinta(esquema))
                        }
                        Text(r == 1 ? "semana seguida" : "semanas seguidas").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema))
                    }
                }
                Spacer(minLength: 0)
            }
            Spacer(minLength: 0)
            TiraSemana(dias: s.dias, alto: 22)
        }
    }

    /// Pantalla bloqueada: la racha en un anillo (sin salud ni peso)
    private var circular: some View {
        ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: -2) {
                Image(systemName: "flame.fill").font(.system(size: 11)).widgetAccentable()
                Text(s.map { "\($0.racha ?? 0)" } ?? "–").font(.cifra(22))
            }
        }
    }

    private var linea: some View {
        if let s, e.deHoy {
            return Text("\(s.hechas) de \(s.total) esta semana")
        }
        return Text("Tu semana")
    }
}

// MARK: - 4 · «Cómo llegas hoy»

struct LlegasWidget: Widget {
    let kind = "fbe.llegas"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE()) { e in
            LlegasVista(e: e).fondoFBE()
        }
        .configurationDisplayName("Cómo llegas hoy")
        .description("Tu sueño, tu pulso y tu variabilidad de hoy frente a tu media.")
        .supportedFamilies([.systemSmall])
    }
}

struct LlegasVista: View {
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE
    var body: some View {
        Group {
            if let l = e.datos?.llegas, e.deHoy {
                VStack(alignment: .leading, spacing: 6) {
                    Cabecera(texto: "Cómo llegas")
                    HStack(spacing: 5) {
                        Image(systemName: "moon.fill").font(.system(size: 12)).foregroundStyle(Paleta.celeste)
                        Text("Sueño").font(.etiqueta(12)).foregroundStyle(Paleta.secundaria(esquema))
                    }
                    Text(l.sueno ?? "–").font(.cifra(24)).foregroundStyle(Paleta.tinta(esquema)).minimumScaleFactor(0.7).lineLimit(1)
                    Spacer(minLength: 0)
                    if let f = l.frase {
                        HStack(alignment: .top, spacing: 6) {
                            Circle().fill(color(l.nivel)).frame(width: 8, height: 8).padding(.top, 4).widgetAccentable()
                            Text(f).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(3)
                        }
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            } else {
                SinDatos(titulo: "Cómo llegas", texto: e.textoSinDatos)
            }
        }
        .widgetURL(Enlace.url("llegas"))
    }
    private func color(_ n: String?) -> Color {
        switch n { case "bajo": return Paleta.coral; case "medio": return Paleta.oro; default: return Paleta.verde }
    }
}

// MARK: - 5 · «Menú de hoy»

/// «Me lo he comido» desde el widget (como la casilla: a la cola, que la app apunta al abrirse)
struct MeLoHeComido: AppIntent {
    static var title: LocalizedStringResource = "Ya la he comido"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Id") var id: String
    init() {}
    init(id: String) { self.id = id }
    func perform() async throws -> some IntentResult {
        AlmacenWidgets.marcar(tipo: "comida", id: id, hecho: true)
        return .result()
    }
}

struct MenuWidget: Widget {
    let kind = "fbe.menu"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE()) { e in
            MenuVista(e: e).fondoFBE()
        }
        .configurationDisplayName("Menú de hoy")
        .description("Lo que toca comer ahora en tu menú.")
        .supportedFamilies([.systemMedium])
    }
}

struct MenuVista: View {
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE
    var body: some View {
        Group {
            if let m = e.datos?.menu, e.deHoy, m.plato != nil {
                HStack(alignment: .top, spacing: 14) {
                    VStack(alignment: .leading, spacing: 5) {
                        Cabecera(texto: m.cab ?? "Ahora toca")
                        Text(m.plato ?? "").font(.system(size: 17, weight: .bold)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(2)
                        if let c = m.cifra { Text(c).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)) }
                        Spacer(minLength: 0)
                        if m.comido == true {
                            Label(Textos.comido, systemImage: "checkmark.circle.fill").font(.etiqueta(13)).foregroundStyle(Paleta.verde)
                        } else if let id = m.id {
                            Button(intent: MeLoHeComido(id: id)) {
                                HStack(spacing: 6) {
                                    Image(systemName: "checkmark").font(.system(size: 11, weight: .bold))
                                    Text(Textos.meLoHeComido).font(.etiqueta(13))
                                }
                                .foregroundStyle(Paleta.noche)
                                .padding(.horizontal, 12).padding(.vertical, 7)
                                .background(Capsule().fill(Paleta.oro))
                            }
                            .buttonStyle(.plain)
                            .widgetAccentable()
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    if let ll = m.llevas {
                        VStack(alignment: .trailing, spacing: 0) {
                            Spacer(minLength: 0)
                            Text(ll).font(.cifra(26)).foregroundStyle(Paleta.tinta(esquema))
                            if let de = m.de { Text(de).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)) }
                        }
                    }
                }
            } else {
                SinDatos(titulo: "Menú de hoy", texto: e.textoSinDatos)
            }
        }
        .widgetURL(Enlace.url("comidas"))
    }
}
