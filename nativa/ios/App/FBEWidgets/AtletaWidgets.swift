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
            LoDeHoyVista(e: e).fondoFBE(tinte: LoDeHoyVista.tinte(e))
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

    /// Con todo marcado, una luz verde suave de fondo
    static func tinte(_ e: EntradaFBE) -> Color? {
        let l = e.datos?.falta ?? []
        return e.deHoy && !l.isEmpty && l.allSatisfy(\.hecho) ? Paleta.verde : nil
    }

    var body: some View {
        if !e.deHoy || lista.isEmpty {
            SinDatos(titulo: "Lo de hoy", icono: Iconos.loDeHoy, texto: e.textoSinDatos).widgetURL(Enlace.url("hoy"))
        } else {
            let hechas = lista.filter(\.hecho).count
            VStack(alignment: .leading, spacing: 6) {
                HStack(alignment: .center, spacing: 5) {
                    Image(systemName: Iconos.loDeHoy).font(.system(size: 11, weight: .bold)).foregroundStyle(Paleta.hoy(esquema)).widgetAccentable()
                    Text("Lo de hoy").font(.etiqueta(13)).foregroundStyle(Paleta.hoy(esquema)).widgetAccentable()
                    Spacer(minLength: 4)
                    if lista.count > 6 { Ficha(texto: "+\(lista.count - 6)") }
                    if hechas == lista.count {
                        Label(Textos.todoHecho, systemImage: "checkmark.circle.fill").font(.etiqueta(12)).foregroundStyle(Paleta.verdeTexto(esquema))
                    } else {
                        Text("\(hechas) de \(lista.count)").font(.cifra(14)).foregroundStyle(Paleta.secundaria(esquema))
                            .contentTransition(.numericText(value: Double(hechas)))
                    }
                }
                .invalidatableContent()
                Barra(valor: Double(hechas) / Double(lista.count), alto: 4).invalidatableContent()
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 6), GridItem(.flexible(), spacing: 6)], alignment: .leading, spacing: 5) {
                    ForEach(lista.prefix(6)) { c in casilla(c) }
                }
                Spacer(minLength: 0)
            }
            .widgetURL(Enlace.url("hoy"))
        }
    }

    /// Una casilla en su ficha: el círculo (con el icono de su tipo; al marcarla, el check entra con animación) y el texto
    private func casilla(_ c: DatosWidgets.Cosa) -> some View {
        Button(intent: MarcarCosa(id: c.id, hecho: !c.hecho)) {
            HStack(spacing: 7) {
                ZStack {
                    if c.hecho {
                        Circle().fill(LinearGradient(colors: [Paleta.verde, Paleta.verdeHondo], startPoint: .top, endPoint: .bottom))
                    } else {
                        Circle().strokeBorder(Paleta.lavanda.opacity(0.9), lineWidth: 1.5)
                    }
                    Image(systemName: c.hecho ? "checkmark" : iconoCosa(c.id))
                        .font(.system(size: c.hecho ? 9 : 8.5, weight: .heavy))
                        .foregroundStyle(c.hecho ? Paleta.noche : Paleta.lavanda.opacity(0.85))
                        .contentTransition(.symbolEffect(.replace))
                }
                .frame(width: 19, height: 19)
                .widgetAccentable()
                Text(c.txt).font(.system(size: 13, weight: .medium)).lineLimit(1).minimumScaleFactor(0.85)
                    .foregroundStyle(c.hecho ? Paleta.secundaria(esquema) : Paleta.tinta(esquema))
                    .strikethrough(c.hecho, color: Paleta.secundaria(esquema).opacity(0.6))
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 7)
            .frame(height: 26)
            .background(RoundedRectangle(cornerRadius: 9, style: .continuous)
                .fill(c.hecho ? Paleta.verde.opacity(esquema == .dark ? 0.13 : 0.12) : Paleta.ficha(esquema)))
            .contentShape(Rectangle())
        }
        .buttonStyle(EstiloPulsar())
        .invalidatableContent()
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
                if let s, e.deHoy { mediano(s) } else { SinDatos(titulo: "Tu semana", icono: Iconos.semana, texto: e.textoSinDatos) }
            }
        }
        .widgetURL(Enlace.url("semana"))
    }

    private func mediano(_ s: DatosWidgets.Semana) -> some View {
        let completa = s.total > 0 && s.hechas >= s.total
        return VStack(alignment: .leading, spacing: 8) {
            Cabecera(texto: "Tu semana", icono: Iconos.semana)
            HStack(alignment: .center, spacing: 12) {
                ZStack {
                    Aro(valor: Double(s.hechas) / Double(max(s.total, 1)), grosor: 5)
                    Image(systemName: completa ? "checkmark" : Iconos.hoy)
                        .font(.system(size: completa ? 14 : 13, weight: .bold))
                        .foregroundStyle(completa ? Paleta.verdeTexto(esquema) : Paleta.lavanda)
                }
                .frame(width: 42, height: 42)
                VStack(alignment: .leading, spacing: 0) {
                    HStack(alignment: .firstTextBaseline, spacing: 3) {
                        Text("\(s.hechas)").font(.cifra(30)).foregroundStyle(Paleta.tinta(esquema))
                            .contentTransition(.numericText(value: Double(s.hechas)))
                        Text("de \(s.total)").font(.cifra(17)).foregroundStyle(Paleta.secundaria(esquema))
                    }
                    Text("sesiones hechas").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema))
                }
                if let r = s.racha, r > 0 {
                    Rectangle().fill(Paleta.linea(esquema)).frame(width: 1, height: 34)
                    VStack(alignment: .leading, spacing: 0) {
                        HStack(alignment: .firstTextBaseline, spacing: 3) {
                            Image(systemName: "flame.fill").font(.system(size: 17))
                                .foregroundStyle(LinearGradient(colors: [Paleta.oro, Paleta.coral], startPoint: .top, endPoint: .bottom))
                                .shadow(color: Paleta.coral.opacity(0.35), radius: 4)
                                .widgetAccentable()
                            Text("\(r)").font(.cifra(30)).foregroundStyle(Paleta.tinta(esquema))
                                .contentTransition(.numericText(value: Double(r)))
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

    /// Pantalla bloqueada: el anillo es lo hecho esta semana; dentro, la llama y la racha (sin salud ni peso)
    private var circular: some View {
        let total = Double(max(s?.total ?? 1, 1))
        let hechas = e.deHoy ? Double(min(s?.hechas ?? 0, Int(total))) : 0
        return Gauge(value: hechas, in: 0...total) {
            Image(systemName: "flame.fill")
        } currentValueLabel: {
            VStack(spacing: -2) {
                Image(systemName: "flame.fill").font(.system(size: 10)).widgetAccentable()
                Text(s.map { "\($0.racha ?? 0)" } ?? "–").font(.cifra(20))
            }
        }
        .gaugeStyle(.accessoryCircularCapacity)
    }

    @ViewBuilder private var linea: some View {
        if let s, e.deHoy {
            Label { Text("\(s.hechas) de \(s.total) esta semana") } icon: { Image(systemName: Iconos.hoy) }
        } else {
            Label { Text("Tu semana") } icon: { Image(systemName: Iconos.hoy) }
        }
    }
}

// MARK: - 4 · «Cómo llegas hoy»

struct LlegasWidget: Widget {
    let kind = "fbe.llegas"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE()) { e in
            LlegasVista(e: e).fondoFBE(tinte: LlegasVista.tinte(e))
        }
        .configurationDisplayName("Cómo llegas hoy")
        .description("Tu sueño, tu pulso y tu variabilidad de hoy frente a tu media.")
        .supportedFamilies([.systemSmall])
    }
}

struct LlegasVista: View {
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE

    /// Una luz suave del color del tramo (verde, oro o coral)
    static func tinte(_ e: EntradaFBE) -> Color? {
        guard e.deHoy, let l = e.datos?.llegas else { return nil }
        return color(l.nivel)
    }
    static func color(_ n: String?) -> Color {
        switch n { case "bajo": return Paleta.coral; case "medio": return Paleta.oro; default: return Paleta.verde }
    }

    var body: some View {
        Group {
            if let l = e.datos?.llegas, e.deHoy {
                VStack(alignment: .leading, spacing: 5) {
                    Cabecera(texto: "Cómo llegas", icono: Iconos.llegas)
                    HStack(spacing: 6) {
                        ZStack {
                            Circle().fill(Paleta.celeste.opacity(0.2))
                            Image(systemName: "moon.fill").font(.system(size: 10, weight: .semibold)).foregroundStyle(Paleta.celesteTexto(esquema))
                        }
                        .frame(width: 20, height: 20)
                        Text("Sueño").font(.etiqueta(12)).foregroundStyle(Paleta.secundaria(esquema))
                        Spacer(minLength: 2)
                        tramos(l.nivel)
                    }
                    sueno(l.sueno).lineLimit(1).minimumScaleFactor(0.7)
                    Spacer(minLength: 0)
                    if let f = l.frase {
                        HStack(alignment: .top, spacing: 7) {
                            Capsule().fill(Self.color(l.nivel)).frame(width: 3).widgetAccentable()
                            Text(f).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(3).minimumScaleFactor(0.85)
                        }
                        .fixedSize(horizontal: false, vertical: true)
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            } else {
                SinDatos(titulo: "Cómo llegas", icono: Iconos.llegas, texto: e.textoSinDatos)
            }
        }
        .widgetURL(Enlace.url("llegas"))
    }

    /// «7 h 32 min»: las cifras grandes y las unidades pequeñas
    private func sueno(_ s: String?) -> Text {
        guard let s, !s.isEmpty else { return Text("–").font(.cifra(28)).foregroundStyle(Paleta.secundaria(esquema)) }
        var t = Text("")
        for (i, parte) in s.split(separator: " ").enumerated() {
            let cifra = parte.first?.isNumber == true
            t = t + Text((i > 0 ? " " : "") + parte)
                .font(cifra ? .cifra(28) : .cifra(15))
                .foregroundStyle(cifra ? Paleta.tinta(esquema) : Paleta.secundaria(esquema))
        }
        return t
    }

    /// El tramo en tres rayas (como una batería): una en coral, dos en oro, tres en verde
    private func tramos(_ n: String?) -> some View {
        let i = ["bajo": 0, "medio": 1][n ?? ""] ?? 2
        return HStack(spacing: 2) {
            ForEach(0..<3, id: \.self) { k in
                Capsule().fill(k <= i ? Self.color(n) : Paleta.ficha(esquema)).frame(width: 9, height: 4)
            }
        }
        .widgetAccentable()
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

/// El icono de cada comida, por su nombre en la cabecera («Ahora toca · comida»)
func iconoComida(_ cab: String?) -> String {
    let c = (cab ?? "").lowercased()
    if c.contains("desayuno") { return "sunrise.fill" }
    if c.contains("merienda") || c.contains("media mañana") || c.contains("almuerzo") { return "cup.and.saucer.fill" }
    if c.contains("cena") { return "moon.fill" }
    if c.contains("comida") { return "sun.max.fill" }
    if c.contains("entreno") { return "bolt.fill" }
    return Iconos.menu
}

/// La primera cifra de un texto («de 130 g hoy» → 130)
func primerNumero(_ s: String) -> Double? {
    var t = ""
    for ch in s {
        if ch.isNumber { t.append(ch) }
        else if !t.isEmpty && (ch == "," || ch == ".") && !t.contains(".") { t.append(".") }
        else if !t.isEmpty { break }
    }
    if t.hasSuffix(".") { t.removeLast() }
    return Double(t)
}

struct MenuVista: View {
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE
    var body: some View {
        Group {
            if let m = e.datos?.menu, e.deHoy, m.plato != nil {
                HStack(alignment: .top, spacing: 12) {
                    VStack(alignment: .leading, spacing: 5) {
                        Cabecera(texto: m.cab ?? "Ahora toca", icono: iconoComida(m.cab))
                        HStack(alignment: .firstTextBaseline, spacing: 5) {
                            Text(m.plato ?? "").font(.system(size: 17, weight: .bold))
                                .foregroundStyle(m.comido == true ? Paleta.secundaria(esquema) : Paleta.tinta(esquema))
                                .lineLimit(2).minimumScaleFactor(0.8)
                        }
                        if let c = m.cifra { Ficha(texto: c) }
                        Spacer(minLength: 0)
                        if m.comido == true {
                            Label(Textos.comido, systemImage: "checkmark.circle.fill").font(.etiqueta(13)).foregroundStyle(Paleta.verdeTexto(esquema))
                        } else if let id = m.id {
                            Button(intent: MeLoHeComido(id: id)) {
                                Pildora(texto: Textos.meLoHeComido, icono: "checkmark")
                            }
                            .buttonStyle(EstiloPulsar())
                            .invalidatableContent()
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    derecha(m)
                }
            } else {
                SinDatos(titulo: "Menú de hoy", icono: Iconos.menu, texto: e.textoSinDatos)
            }
        }
        .widgetURL(Enlace.url("comidas"))
    }

    /// La proteína del día en un anillo (lo que llevas sobre tu objetivo; en oro al llegar); sin cifras, el icono de la comida
    @ViewBuilder private func derecha(_ m: DatosWidgets.Menu) -> some View {
        if let ll = m.llevas, let v = primerNumero(ll) {
            let obj = m.de.flatMap(primerNumero) ?? 0
            let llega = obj > 0 && v >= obj
            VStack(spacing: 3) {
                ZStack {
                    Aro(valor: obj > 0 ? v / obj : 0, grosor: 7, colores: llega ? [Paleta.oro, Paleta.oroHondo] : [Paleta.verde, Paleta.turquesa])
                        .shadow(color: llega ? Paleta.oro.opacity(0.45) : .clear, radius: 6)
                    Text(ll).font(.cifra(20)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1).minimumScaleFactor(0.7).padding(.horizontal, 12)
                        .contentTransition(.numericText(value: v))
                }
                .frame(width: 84, height: 84)
                if let de = m.de { Text(de).font(.system(size: 11, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1) }
            }
            .invalidatableContent()
        } else if let ll = m.llevas {
            VStack(alignment: .trailing, spacing: 0) {
                Spacer(minLength: 0)
                Text(ll).font(.cifra(26)).foregroundStyle(Paleta.tinta(esquema))
                if let de = m.de { Text(de).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)) }
            }
        } else {
            Image(systemName: iconoComida(m.cab))
                .font(.system(size: 54))
                .foregroundStyle(Paleta.lila.opacity(esquema == .dark ? 0.2 : 0.28))
                .frame(width: 84, height: 84)
                .frame(maxHeight: .infinity)
        }
    }
}
