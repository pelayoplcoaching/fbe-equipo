import WidgetKit
import SwiftUI
import UIKit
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
        StaticConfiguration(kind: kind, provider: ProveedorFBE(tipo: .loDeHoy)) { e in
            LoDeHoyVista(e: e).fondoFBE(tinte: LoDeHoyVista.tinte(e) ?? Paleta.verde).siluetas(e)
        }
        .configurationDisplayName("Lo de hoy")
        .description("Tus suplementos y protocolos de hoy: márcalos sin abrir la app.")
        // (remate de widgets) también pequeño y en la pantalla bloqueada
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

struct LoDeHoyVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    @Environment(\.widgetRenderingMode) private var modoSistema
    @Environment(\.modoPrueba) private var modoPrueba
    private var pleno: Bool { (modoPrueba ?? modoSistema) == .fullColor }
    let e: EntradaFBE
    private var lista: [DatosWidgets.Cosa] { e.datos?.falta ?? [] }

    /// Con todo marcado, una luz verde suave de fondo
    static func tinte(_ e: EntradaFBE) -> Color? {
        let l = e.datos?.falta ?? []
        return e.deHoy && !l.isEmpty && l.allSatisfy(\.hecho) ? Paleta.verde : nil
    }

    /// Con tres o menos, una sola columna con las casillas más holgadas (en el pequeño, siempre compactas)
    private var holgado: Bool { lista.count <= 3 && familia != .systemSmall }
    /// (remate) Lo que vale hoy (con datos de otro día, nada)
    private var deHoy: [DatosWidgets.Cosa] { e.deHoy ? lista : [] }

    var body: some View {
        switch familia {
        case .accessoryCircular: circular
        case .accessoryRectangular: rectangular
        case .accessoryInline: linea
        case .systemSmall: pequeno
        default: mediano
        }
    }

    /// (remate) Pequeño: hasta tres casillas, primero las que faltan (al marcar una, sube la siguiente); con todo hecho,
    /// el sello. Toda la casilla marca (en el pequeño solo cabe un enlace: el del widget, a su tarjeta).
    @ViewBuilder private var pequeno: some View {
        if deHoy.isEmpty {
            SinDatos(titulo: "Lo de hoy", icono: Iconos.loDeHoy, texto: e.textoSinDatos).widgetURL(Enlace.url("hoy"))
        } else {
            let hechas = deHoy.filter(\.hecho).count
            let todo = hechas == deHoy.count
            let orden = deHoy.filter { !$0.hecho } + deHoy.filter(\.hecho)
            VStack(alignment: .leading, spacing: 6) {
                HStack(alignment: .center, spacing: 5) {
                    // (belleza 2 · 12 y 13) una línea, en el verde de Lo de hoy
                    Text("Lo de hoy").font(.etiqueta(13)).tracking(0.2).foregroundStyle(Paleta.acento(Iconos.loDeHoy, esquema)).widgetAccentable().lineLimit(1).minimumScaleFactor(0.85)
                    Spacer(minLength: 2)
                    (Text("\(hechas)").foregroundStyle(Paleta.tinta(esquema)) + Text("/\(deHoy.count)").foregroundStyle(Paleta.terciaria(esquema)))
                        .font(.cifra(14))
                        .contentTransition(.numericText(value: Double(hechas)))
                }
                .frame(height: 17)
                .invalidatableContent()
                Barra(valor: Double(hechas) / Double(deHoy.count), alto: 4).invalidatableContent()
                if todo {
                    Spacer(minLength: 0)
                    HStack { Spacer(minLength: 0); SelloHecho(tam: 24); Spacer(minLength: 0) }
                        .transition(.scale(scale: 0.7).combined(with: .opacity))
                    Spacer(minLength: 0)
                } else {
                    VStack(spacing: 5) { ForEach(orden.prefix(3)) { c in casilla(c, partida: false) } }
                    Spacer(minLength: 0)
                }
            }
            .widgetURL(Enlace.url("hoy"))
        }
    }

    /// (remate) Pantalla bloqueada, redondo: el anillo de lo hecho y «2/4» dentro (con todo hecho, el check)
    private var circular: some View {
        let hechas = deHoy.filter(\.hecho).count
        let total = deHoy.count
        return Gauge(value: Double(hechas), in: 0...Double(max(total, 1))) {
            Image(systemName: Iconos.loDeHoy)
        } currentValueLabel: {
            if total > 0 && hechas == total {
                Image(systemName: "checkmark").font(.system(size: 18, weight: .bold)).widgetAccentable()
            } else {
                VStack(spacing: -2) {
                    Image(systemName: Iconos.loDeHoy).font(.system(size: 9, weight: .semibold)).widgetAccentable()
                    Text(total > 0 ? "\(hechas)/\(total)" : "–").font(.cifra(15)).minimumScaleFactor(0.7)
                }
            }
        }
        .gaugeStyle(.accessoryCircularCapacity)
        .widgetURL(Enlace.url("hoy"))
    }

    /// (remate) Pantalla bloqueada, rectangular: cuántas llevas, la barra y lo que te falta
    private var rectangular: some View {
        let hechas = deHoy.filter(\.hecho).count
        let faltan = deHoy.filter { !$0.hecho }.map(\.txt)
        return VStack(alignment: .leading, spacing: 3) {
            // (belleza 2 · 19) sin icono de adorno: el check solo con todo hecho; las cifras, con la letra del sistema
            HStack(spacing: 4) {
                if faltan.isEmpty && !deHoy.isEmpty { Image(systemName: "checkmark.circle.fill").font(.system(size: 11, weight: .semibold)) }
                Text("Lo de hoy").font(.system(size: 12, weight: .semibold))
                Spacer(minLength: 2)
                if !deHoy.isEmpty { Text("\(hechas) de \(deHoy.count)").font(.system(size: 14, weight: .semibold)).monospacedDigit() }
            }
            .widgetAccentable()
            if deHoy.isEmpty {
                Text(e.textoSinDatos).font(.system(size: 13, weight: .medium)).lineLimit(2)
            } else if faltan.isEmpty {
                Text(Textos.todoHecho).font(.system(size: 15, weight: .semibold))
            } else {
                // la barra, como las rayas de «Cómo llegas»: en la pantalla bloqueada se tiñe sola
                GeometryReader { g in
                    ZStack(alignment: .leading) {
                        Capsule().fill(Color.primary.opacity(0.25))
                        Capsule().fill(Color.primary).frame(width: max(4, g.size.width * Double(hechas) / Double(deHoy.count)))
                    }
                }
                .frame(height: 4)
                .accessibilityHidden(true)
                Text("\(Textos.teFalta): \(faltan.joined(separator: ", "))").font(.system(size: 13, weight: .medium)).lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .widgetURL(Enlace.url("hoy"))
    }

    /// (remate) En línea, sobre la hora: «Lo de hoy · 2 de 4»
    @ViewBuilder private var linea: some View {
        let hechas = deHoy.filter(\.hecho).count
        if deHoy.isEmpty {
            Label { Text("Lo de hoy") } icon: { Image(systemName: Iconos.loDeHoy) }
        } else if hechas == deHoy.count {
            Label { Text("Lo de hoy · \(Textos.todoHecho)") } icon: { Image(systemName: "checkmark.circle.fill") }
        } else {
            Label { Text("Lo de hoy · \(hechas) de \(deHoy.count)") } icon: { Image(systemName: Iconos.loDeHoy) }
        }
    }

    @ViewBuilder private var mediano: some View {
        if !e.deHoy || lista.isEmpty {
            SinDatos(titulo: "Lo de hoy", icono: Iconos.loDeHoy, texto: e.textoSinDatos).widgetURL(Enlace.url("hoy"))
        } else {
            let hechas = lista.filter(\.hecho).count
            let todo = hechas == lista.count
            VStack(alignment: .leading, spacing: 6) {
                HStack(alignment: .center, spacing: 5) {
                    // (belleza 2 · 12 y 13) una línea, en el verde de Lo de hoy
                    Text("Lo de hoy").font(.etiqueta(13)).tracking(0.2).foregroundStyle(Paleta.acento(Iconos.loDeHoy, esquema)).widgetAccentable()
                    Spacer(minLength: 4)
                    // (belleza 147) las que no caben, con su «+»
                    // (premium 246) en lila
                    if lista.count > 6 { Text("+\(lista.count - 6)").font(.cifra(14)).foregroundStyle(Paleta.terciaria(esquema)) }
                    if todo {
                        // (belleza 148) con todo hecho, «Todo hecho» brilla en verde
                        Label(Textos.todoHecho, systemImage: "checkmark.circle.fill").font(.etiqueta(12)).foregroundStyle(Paleta.verdeTexto(esquema))
                            .shadow(color: pleno ? Paleta.verde.opacity(0.5) : .clear, radius: 5)
                            // (excelsior 449) «Todo hecho» llega creciendo, como un premio
                            .transition(.scale(scale: 0.7).combined(with: .opacity))
                    } else {
                        // (belleza 146) lo hecho, en firme; el total, en segundo plano
                        (Text("\(hechas)").foregroundStyle(Paleta.tinta(esquema)) + Text(" de \(lista.count)").foregroundStyle(Paleta.terciaria(esquema)))
                            .font(.cifra(14))
                            .contentTransition(.numericText(value: Double(hechas)))
                    }
                    LogoFBE().padding(.leading, 2)
                }
                .frame(height: 17)
                .invalidatableContent()
                // (belleza 142) la barra, un punto más gruesa
                Barra(valor: Double(hechas) / Double(lista.count), alto: 5).invalidatableContent()
                // (premium 242) un poco más de aire entre casillas
                LazyVGrid(columns: holgado ? [GridItem(.flexible())] : [GridItem(.flexible(), spacing: 7), GridItem(.flexible(), spacing: 7)],
                          alignment: .leading, spacing: 6) {
                    ForEach(lista.prefix(6)) { c in casilla(c) }
                }
                Spacer(minLength: 0)
            }
            .widgetURL(Enlace.url("hoy"))
        }
    }

    /// Una casilla en su ficha: el círculo con el icono de su tipo (cápsula celeste los suplementos, hoja turquesa los
    /// protocolos); al marcarla, el check entra con animación (recortado: se ve también con los iconos tintados).
    /// (remate de widgets) En el mediano, como en Recordatorios: el círculo marca sin abrir la app y el nombre abre su
    /// tarjeta (la de suplementos o la de protocolos). En el pequeño (un solo enlace), toda la casilla marca.
    private func casilla(_ c: DatosWidgets.Cosa, partida: Bool = true) -> some View {
        HStack(spacing: 0) {
            Button(intent: MarcarCosa(id: c.id, hecho: !c.hecho)) {
                if partida {
                    circulo(c).padding(.leading, 2).padding(.trailing, 8).frame(maxHeight: .infinity).contentShape(Rectangle())
                } else {
                    HStack(spacing: 8) { circulo(c); nombre(c); Spacer(minLength: 0) }
                        .padding(.horizontal, 2).frame(maxHeight: .infinity).contentShape(Rectangle())
                }
            }
            .buttonStyle(EstiloPulsar())
            // (excelsior 465) VoiceOver dice cuáles están ya marcadas («seleccionado»)
            .accessibilityLabel(Text(c.txt))
            .accessibilityAddTraits(c.hecho ? .isSelected : [])
            if partida {
                Link(destination: Enlace.url(c.id.hasPrefix("s:") ? "suplementos" : "protocolos")) {
                    HStack(spacing: 0) { nombre(c); Spacer(minLength: 0) }
                        .padding(.trailing, 8).frame(maxHeight: .infinity).contentShape(Rectangle())
                }
            }
        }
        // (premium 244) con pocas, más altas
        .frame(height: holgado ? 30 : 26)
        // (belleza 2 · 11) como en Recordatorios: el círculo y el nombre, sin caja alrededor
        .invalidatableContent()
    }

    private func nombre(_ c: DatosWidgets.Cosa) -> some View {
        Text(c.txt).font(.system(size: holgado ? 14 : 13, weight: .medium)).lineLimit(1).minimumScaleFactor(0.85)
            // (premium 239) lo hecho, en el tono más suave
            .foregroundStyle(c.hecho ? Paleta.terciaria(esquema) : Paleta.tinta(esquema))
            .strikethrough(c.hecho, color: Paleta.terciaria(esquema))
    }

    private func circulo(_ c: DatosWidgets.Cosa) -> some View {
                ZStack {
                    // (belleza 143) el círculo por marcar, con un velo de su color
                    // (premium 240) el círculo por marcar, hundido; (248) con el trazo un punto más fino
                    if !c.hecho { Circle().fill(colorCosa(c.id, esquema).opacity(0.14).shadow(.inner(color: Color.black.opacity(0.25), radius: 1, y: 0.5))); Circle().strokeBorder(colorCosa(c.id, esquema).opacity(0.9), lineWidth: 1.3) }
                    // (belleza 150) con pocas, el icono más grande
                    Image(systemName: c.hecho ? "checkmark.circle.fill" : iconoCosa(c.id))
                        .font(.system(size: c.hecho ? (holgado ? 21 : 19) : (holgado ? 10 : 8.5), weight: c.hecho ? .regular : .heavy))
                        .foregroundStyle(c.hecho ? AnyShapeStyle(LinearGradient(colors: [Paleta.verde, Paleta.verdeHondo], startPoint: .top, endPoint: .bottom))
                                                 : AnyShapeStyle(colorCosa(c.id, esquema)))
                        .contentTransition(.symbolEffect(.replace))
                        // (excelsior 448) al marcar una casilla, el check da un salto
                        .symbolEffect(.bounce, value: c.hecho)
                }
                .frame(width: holgado ? 21 : 19, height: holgado ? 21 : 19)
                // (belleza 144) lo marcado, con un brillo verde
                .shadow(color: c.hecho && pleno ? Paleta.verde.opacity(0.4) : .clear, radius: 3)
                .widgetAccentable()
    }
}

// MARK: - 3 · «Tu semana»

struct SemanaWidget: Widget {
    let kind = "fbe.semana"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE(tipo: .semana)) { e in
            SemanaVista(e: e).fondoFBE(tinte: SemanaVista.tinte(e)).siluetas(e)
        }
        .configurationDisplayName("Tu semana")
        .description("Lo que llevas hecho esta semana y tu racha.")
        // (remate de widgets) también grande, con la sesión de hoy
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

/// La llama de la racha, en degradado oro a coral
struct Llama: View {
    var tam: CGFloat
    /// (belleza 155) con cuatro semanas o más seguidas, la llama arde más
    var viva = false
    /// (excelsior 450) al subir la racha, la llama salta
    var racha = 0
    var body: some View {
        Image(systemName: "flame.fill").font(.system(size: tam))
            .symbolEffect(.bounce, value: racha)
            .accessibilityHidden(true)
            .foregroundStyle(LinearGradient(colors: [Paleta.oro, Paleta.coral], startPoint: .top, endPoint: .bottom))
            .shadow(color: Paleta.coral.opacity(viva ? 0.6 : 0.35), radius: viva ? 7 : 4)
            .widgetAccentable()
    }
}

struct SemanaVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    @Environment(\.widgetRenderingMode) private var modoSistema
    @Environment(\.modoPrueba) private var modoPrueba
    private var pleno: Bool { (modoPrueba ?? modoSistema) == .fullColor }
    @Environment(\.showsWidgetContainerBackground) private var conFondo
    @Environment(\.sinFondoPrueba) private var sinFondoPrueba
    /// (Belleza Excelsior) En StandBy (el iPhone cargando, de lado) el sistema quita el fondo y lo pinta sobre negro, más grande
    private var enStandBy: Bool { (sinFondoPrueba ?? !conFondo) && pleno }
    let e: EntradaFBE
    private var s: DatosWidgets.Semana? { e.datos?.semana }

    /// (belleza 156) con la semana completa, una luz verde de fondo
    static func tinte(_ e: EntradaFBE) -> Color? {
        guard e.deHoy, let s = e.datos?.semana, s.total > 0, s.hechas >= s.total else { return nil }
        return Paleta.verde
    }
    /// (belleza 152) el anillo de la semana completa, en oro y con su brillo
    private func colores(_ s: DatosWidgets.Semana) -> [Color] { completa(s) ? [Paleta.oro, Paleta.oroHondo] : [Paleta.verde, Paleta.turquesa] }

    var body: some View {
        Group {
            switch familia {
            case .accessoryCircular: circular
            case .accessoryRectangular: rectangular
            case .accessoryInline: linea
            default:
                if let s, e.deHoy {
                    if familia == .systemSmall { pequeno(s) } else if familia == .systemLarge { grande(s) } else { mediano(s) }
                } else {
                    SinDatos(titulo: "Tu semana", icono: Iconos.semana, texto: e.textoSinDatos)
                }
            }
        }
        .widgetURL(Enlace.url("semana"))
    }

    private func completa(_ s: DatosWidgets.Semana) -> Bool { s.total > 0 && s.hechas >= s.total }

    /// Pequeño: el anillo grande con «2 de 4» dentro, la racha y los siete días en puntos
    private func pequeno(_ s: DatosWidgets.Semana) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Cabecera(texto: "Tu semana", icono: Iconos.semana)
            Spacer(minLength: 0)
            HStack(alignment: .center, spacing: 12) {
                // (belleza 160) sin racha, el anillo en medio
                if (s.racha ?? 0) <= 0 { Spacer(minLength: 0) }
                ZStack {
                    // (belleza 151) con sus cuatro marcas
                    // (premium 251) el anillo del pequeño, más grueso, como los de Actividad
                    Aro(valor: Double(s.hechas) / Double(max(s.total, 1)), grosor: 7, colores: colores(s), marcas: true)
                        .shadow(color: completa(s) && pleno ? Paleta.oro.opacity(0.4) : .clear, radius: 6)
                    VStack(spacing: -3) {
                        // (premium 249) la cifra, en degradado; (250) «de 4», en el tono suave
                        Text("\(s.hechas)").font(.cifra(26)).foregroundStyle(Paleta.tinta(esquema))
                            .contentTransition(.numericText(value: Double(s.hechas)))
                        Text("de \(s.total)").font(.cifra(11)).foregroundStyle(Paleta.terciaria(esquema))
                    }
                }
                // (excelsior 439) en StandBy, el anillo de la semana más grande
                .frame(width: enStandBy ? 72 : 62, height: enStandBy ? 72 : 62)
                if let r = s.racha, r > 0 {
                    VStack(alignment: .leading, spacing: 0) {
                        Llama(tam: 18, viva: r >= 4, racha: r)
                        // (premium 252) la racha, con el calor de la llama
                        Text("\(r)").font(.cifra(26)).foregroundStyle(LinearGradient(colors: [Paleta.tinta(esquema), r >= 4 && esquema == .dark ? Paleta.oro : Paleta.tinta(esquema)], startPoint: .top, endPoint: .bottom))
                            .contentTransition(.numericText(value: Double(r)))
                    }
                }
                Spacer(minLength: 0)
            }
            Spacer(minLength: 0)
            // (premium 253) los siete días, un punto más grandes
            TiraSemana(dias: s.dias, alto: 14, letras: false)
        }
    }

    private func mediano(_ s: DatosWidgets.Semana) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Cabecera(texto: "Tu semana", icono: Iconos.semana)
            HStack(alignment: .center, spacing: 12) {
                ZStack {
                    Aro(valor: Double(s.hechas) / Double(max(s.total, 1)), grosor: 5, colores: colores(s))
                        .shadow(color: completa(s) && pleno ? Paleta.oro.opacity(0.4) : .clear, radius: 5)
                    // (belleza 153) el icono de dentro, en degradado
                    // (premium 260) el check de la semana completa, más grueso
                    Image(systemName: completa(s) ? "checkmark" : Iconos.hoy)
                        .font(.system(size: completa(s) ? 16 : 13, weight: completa(s) ? .heavy : .bold))
                        // (excelsior 451) al completar la semana, la pesa se convierte en el check (no cambia de golpe)
                        .contentTransition(.symbolEffect(.replace))
                        .foregroundStyle(completa(s) ? AnyShapeStyle(LinearGradient(colors: [Paleta.oro, Paleta.oroHondo], startPoint: .top, endPoint: .bottom))
                                                     : AnyShapeStyle(LinearGradient(colors: [Paleta.lavanda, Paleta.lila], startPoint: .top, endPoint: .bottom)))
                }
                // (premium 257) el anillo del mediano, un poco mayor
                .frame(width: 44, height: 44)
                VStack(alignment: .leading, spacing: 0) {
                    HStack(alignment: .firstTextBaseline, spacing: 3) {
                        // (premium 254) la cifra grande, en degradado; «de 4», suave
                        Text("\(s.hechas)").font(.cifra(32)).foregroundStyle(Paleta.tinta(esquema))
                            .contentTransition(.numericText(value: Double(s.hechas)))
                        Text("de \(s.total)").font(.cifra(17)).foregroundStyle(Paleta.terciaria(esquema))
                    }
                    // (premium 255) la etiqueta nunca se corta: si no cabe, encoge un punto
                    Text("sesiones hechas").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1).minimumScaleFactor(0.8)
                }
                if let r = s.racha, r > 0 {
                    // (belleza 154) la raya, que se apaga arriba y abajo
                    Rectangle().fill(LinearGradient(colors: [.clear, Paleta.linea(esquema), .clear], startPoint: .top, endPoint: .bottom)).frame(width: 1, height: 40)
                    VStack(alignment: .leading, spacing: 0) {
                        HStack(alignment: .firstTextBaseline, spacing: 3) {
                            Llama(tam: 17, viva: r >= 4, racha: r)
                            // (premium 256) la racha, del mismo tamaño que la cifra de sesiones
                            Text("\(r)").font(.cifra(32)).foregroundStyle(Paleta.tinta(esquema))
                                .contentTransition(.numericText(value: Double(r)))
                        }
                        Text(r == 1 ? "semana seguida" : "semanas seguidas").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1).minimumScaleFactor(0.8)
                    }
                    .layoutPriority(1)
                }
                Spacer(minLength: 0)
            }
            Spacer(minLength: 0)
            TiraSemana(dias: s.dias, alto: 22)
        }
    }

    /// (remate de widgets) Grande: el anillo grande con lo hecho, la racha, los siete días con sus letras y, abajo, la
    /// sesión de hoy (si toca entrenar, la tarjeta abre la sesión)
    private func grande(_ s: DatosWidgets.Semana) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Cabecera(texto: "Tu semana", icono: Iconos.semana)
            HStack(alignment: .center, spacing: 16) {
                VStack(spacing: 6) {
                    ZStack {
                        Aro(valor: Double(s.hechas) / Double(max(s.total, 1)), grosor: 9, colores: colores(s), marcas: true)
                            .shadow(color: completa(s) && pleno ? Paleta.oro.opacity(0.4) : .clear, radius: 7)
                        VStack(spacing: -4) {
                            Text("\(s.hechas)").font(.cifra(40)).foregroundStyle(Paleta.tinta(esquema))
                                .contentTransition(.numericText(value: Double(s.hechas)))
                            Text("de \(s.total)").font(.cifra(14)).foregroundStyle(Paleta.terciaria(esquema))
                        }
                    }
                    .frame(width: 100, height: 100)
                    Text("sesiones hechas").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1).minimumScaleFactor(0.8)
                }
                if let r = s.racha, r > 0 {
                    Rectangle().fill(LinearGradient(colors: [.clear, Paleta.linea(esquema), .clear], startPoint: .top, endPoint: .bottom)).frame(width: 1, height: 84)
                    VStack(alignment: .leading, spacing: 2) {
                        Llama(tam: 24, viva: r >= 4, racha: r)
                        Text("\(r)").font(.cifra(44)).foregroundStyle(LinearGradient(colors: [Paleta.tinta(esquema), r >= 4 && esquema == .dark ? Paleta.oro : Paleta.tinta(esquema)], startPoint: .top, endPoint: .bottom))
                            .contentTransition(.numericText(value: Double(r)))
                        Text(r == 1 ? "semana seguida" : "semanas seguidas").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1).minimumScaleFactor(0.8)
                    }
                }
                Spacer(minLength: 0)
            }
            Spacer(minLength: 0)
            TiraSemana(dias: s.dias, alto: 30)
            Spacer(minLength: 0)
            tarjetaHoy
        }
    }

    /// La sesión de hoy en su tarjeta: el día, el nombre y lo que dura; si toca entrenar, con «Empezar» y abre la sesión
    @ViewBuilder private var tarjetaHoy: some View {
        if let h = e.datos?.hoy, let t = h.titulo, e.deHoy {
            let entreno = h.estado == "entreno"
            let icono = h.estado == "hecha" || h.estado == "semana" ? "checkmark" : (h.estado == "descanso" ? "moon.zzz.fill" : Iconos.hoy)
            let tarjeta = HStack(spacing: 10) {
                ZStack {
                    RoundedRectangle(cornerRadius: 9, style: .continuous).fill(LinearGradient(colors: [Paleta.hoy(esquema).opacity(0.26), Paleta.hoy(esquema).opacity(0.1)], startPoint: .top, endPoint: .bottom))
                    Image(systemName: icono).font(.system(size: 14, weight: .bold)).symbolRenderingMode(.hierarchical).foregroundStyle(Paleta.hoy(esquema))
                }
                .frame(width: 34, height: 34)
                .widgetAccentable()
                VStack(alignment: .leading, spacing: 1) {
                    if let d = h.dia { Text(d).font(.etiqueta(11)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1) }
                    Text(t).font(.system(size: 15, weight: .bold)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1).minimumScaleFactor(0.8)
                    if let det = h.detalle { Text(det).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1) }
                }
                Spacer(minLength: 4)
                if entreno { BotonRedondo(icono: "play.fill", texto: Textos.empezar, tam: 36) }
            }
            // (belleza 2 · 11) sin caja: una raya fina encima la separa de la semana
            .padding(.top, 10)
            .overlay(alignment: .top) { Rectangle().fill(Paleta.linea(esquema)).frame(height: 0.6) }
            if entreno { Link(destination: Enlace.url("sesion")) { tarjeta } } else { tarjeta }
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
                // (belleza 157) sin racha todavía, el calendario en lugar de la llama
                Image(systemName: (s?.racha ?? 0) > 0 ? "flame.fill" : Iconos.semana).font(.system(size: 10)).widgetAccentable()
                Text(s.map { "\($0.racha ?? 0)" } ?? "–").font(.system(size: 20, weight: .semibold, design: .rounded))
            }
        }
        .gaugeStyle(.accessoryCircularCapacity)
    }

    /// Pantalla bloqueada, rectangular: los siete días en puntos, cuántas llevas y la racha
    private var rectangular: some View {
        VStack(alignment: .leading, spacing: 3) {
            // (belleza 2 · 19) sin icono de adorno ni logo; (excelsior 473) con la semana completa, su sello
            HStack(spacing: 4) {
                Text("Tu semana").font(.system(size: 12, weight: .semibold))
                if (s.map { completa($0) } ?? false) && e.deHoy { Image(systemName: "checkmark.seal.fill").font(.system(size: 11, weight: .semibold)) }
            }
            .widgetAccentable()
            if let s, e.deHoy {
                HStack(spacing: 5) {
                    // (premium 258) los días, un punto más grandes
                    ForEach(Array(s.dias.enumerated()), id: \.offset) { _, d in puntoDia(d.e, tam: 11).accessibilityHidden(true) }
                }
                HStack(spacing: 8) {
                    // (belleza 158) las cifras, con la letra estrecha de los widgets
                    Text("\(s.hechas) de \(s.total)").font(.system(size: 15, weight: .semibold)).monospacedDigit()
                    if let r = s.racha, r > 0 {
                        HStack(spacing: 2) {
                            // (belleza 159) la llama, del tamaño de la cifra
                            Image(systemName: "flame.fill").font(.system(size: 12, weight: .semibold))
                            Text("\(r)").font(.system(size: 15, weight: .semibold)).monospacedDigit()
                        }
                    }
                }
            } else {
                Text(e.textoSinDatos).font(.system(size: 13, weight: .medium)).lineLimit(2)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder private var linea: some View {
        if let s, e.deHoy {
            // (premium 259) en línea, la llama si hay racha
            Label { Text("\(s.hechas) de \(s.total) esta semana") } icon: { Image(systemName: (s.racha ?? 0) > 0 ? "flame.fill" : Iconos.hoy) }
        } else {
            Label { Text("Tu semana") } icon: { Image(systemName: Iconos.hoy) }
        }
    }
}

// MARK: - 4 · «Cómo llegas hoy»

struct LlegasWidget: Widget {
    let kind = "fbe.llegas"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE(tipo: .llegas)) { e in
            LlegasVista(e: e).fondoFBE(tinte: Paleta.celeste).siluetas(e)
        }
        .configurationDisplayName("Cómo llegas hoy")
        .description("Tu sueño, tu pulso y tu variabilidad de hoy frente a tu media.")
        // (remate de widgets) también en la pantalla bloqueada
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular])
    }
}

struct LlegasVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    @Environment(\.widgetRenderingMode) private var modoSistema
    @Environment(\.modoPrueba) private var modoPrueba
    private var pleno: Bool { (modoPrueba ?? modoSistema) == .fullColor }
    @Environment(\.showsWidgetContainerBackground) private var conFondo
    @Environment(\.sinFondoPrueba) private var sinFondoPrueba
    /// (Belleza Excelsior) En StandBy (el iPhone cargando, de lado) el sistema quita el fondo y lo pinta sobre negro, más grande
    private var enStandBy: Bool { (sinFondoPrueba ?? !conFondo) && pleno }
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
            switch familia {
            case .accessoryCircular: circular
            case .accessoryRectangular: rectangular
            default:
                if let l = e.datos?.llegas, e.deHoy {
                    if familia == .systemMedium { mediano(l) } else { pequeno(l) }
                } else {
                    SinDatos(titulo: "Cómo llegas", icono: Iconos.llegas, texto: e.textoSinDatos)
                }
            }
        }
        .widgetURL(Enlace.url("llegas"))
    }

    /// (remate) Las horas de sueño en corto para el redondo: «7h32» (las cifras grandes, la «h» pequeña)
    private func suenoCorto(_ s: String?, _ tam: CGFloat) -> Text {
        let n = (s ?? "").split(whereSeparator: { !$0.isNumber }).map(String.init)
        guard let h = n.first else { return Text("–").font(.cifra(tam)) }
        let h1 = Text(h).font(.cifra(tam)) + Text("h").font(.system(size: tam * 0.6, weight: .semibold))
        guard n.count > 1, let m = Int(n[1]) else { return h1 }
        return h1 + Text(String(format: "%02d", m)).font(.cifra(tam))
    }

    /// (remate) Pantalla bloqueada, redondo: el anillo es el tramo (como una batería: lleno si llegas bien, a un tercio si
    /// llegas justo) y dentro, la luna y las horas de sueño
    private var circular: some View {
        let l = e.deHoy ? e.datos?.llegas : nil
        let tramo = ["bajo": 1, "medio": 2][l?.nivel ?? ""] ?? 3
        return Gauge(value: l == nil ? 0 : Double(tramo), in: 0...3) {
            Image(systemName: "moon.stars.fill")
        } currentValueLabel: {
            VStack(spacing: -1) {
                Image(systemName: "moon.stars.fill").font(.system(size: 9, weight: .semibold)).widgetAccentable()
                suenoCorto(l?.sueno, 15).lineLimit(1).minimumScaleFactor(0.6)
            }
            .privacySensitive()
        }
        .gaugeStyle(.accessoryCircularCapacity)
    }

    /// (remate) Pantalla bloqueada, rectangular: el sueño, el tramo en tres rayas y la frase
    private var rectangular: some View {
        VStack(alignment: .leading, spacing: 2) {
            // (belleza 2 · 19) sin icono de adorno ni logo
            HStack(spacing: 4) {
                Text("Cómo llegas").font(.system(size: 12, weight: .semibold))
            }
            .widgetAccentable()
            if let l = e.datos?.llegas, e.deHoy {
                HStack(alignment: .center, spacing: 6) {
                    Image(systemName: "moon.stars.fill").font(.system(size: 11, weight: .semibold))
                    Text(l.sueno ?? "–").font(.system(size: 17, weight: .semibold)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.7)
                    Spacer(minLength: 2)
                    let i = ["bajo": 0, "medio": 1][l.nivel ?? ""] ?? 2
                    HStack(spacing: 2) {
                        ForEach(0..<3, id: \.self) { k in Capsule().fill(Color.primary.opacity(k <= i ? 1 : 0.25)).frame(width: 9, height: 4) }
                    }
                    .accessibilityHidden(true)
                }
                .privacySensitive()
                if let f = l.frase { Text(f).font(.system(size: 12, weight: .medium)).lineLimit(1).privacySensitive() }
            } else {
                Text(e.textoSinDatos).font(.system(size: 13, weight: .medium)).lineLimit(2)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// La luna con estrellas en su círculo, «Sueño» y el tramo
    private func filaSueno(_ l: DatosWidgets.Llegas) -> some View {
        HStack(spacing: 6) {
            ZStack {
                // (belleza 164) el círculo de la luna, en degradado celeste
                Circle().fill(LinearGradient(colors: [Paleta.celeste.opacity(0.3), Paleta.celeste.opacity(0.12)], startPoint: .top, endPoint: .bottom))
                // (belleza 165) y con su aro fino
                Circle().strokeBorder(Paleta.celeste.opacity(0.35), lineWidth: 0.6)
                // (premium 261) la luna con estrellas, en dos capas
                Image(systemName: "moon.stars.fill").font(.system(size: 10, weight: .semibold)).symbolRenderingMode(.hierarchical).foregroundStyle(Paleta.celesteTexto(esquema))
            }
            // (premium 269) el círculo de la luna, un poco mayor
            .frame(width: 21, height: 21)
            .shadow(color: Paleta.celeste.opacity(0.35), radius: 4)
            // (premium 262) «Sueño», con aire entre letras
            Text("Sueño").font(.etiqueta(12)).tracking(0.2).foregroundStyle(Paleta.secundaria(esquema))
            Spacer(minLength: 2)
            tramos(l.nivel)
        }
    }

    private func frase(_ l: DatosWidgets.Llegas, _ tam: CGFloat, lineas: Int) -> some View {
        HStack(alignment: .top, spacing: 7) {
            // (belleza 167) la raya del tramo, de su color a más claro
            // (premium 270) la raya del tramo, con su brillo
            Capsule().fill(LinearGradient(colors: [Self.color(l.nivel), Self.color(l.nivel).opacity(0.45)], startPoint: .top, endPoint: .bottom)).frame(width: 3)
                .shadow(color: pleno ? Self.color(l.nivel).opacity(0.5) : .clear, radius: 3).widgetAccentable()
            // (belleza 169) con un poco más de aire entre líneas
            // (premium 265) la frase, un punto más clara que las cifras
            Text(l.frase ?? "").font(.system(size: tam, weight: .medium)).foregroundStyle(Paleta.tinta(esquema).opacity(0.92))
                .lineSpacing(1.5)
                .lineLimit(lineas).minimumScaleFactor(0.85)
                // (excelsior 453) la frase nueva aparece enfocándose (no cambia de golpe)
                .id(l.frase)
                .transition(.blurReplace)
                .privacySensitive()
        }
        .fixedSize(horizontal: false, vertical: true)
    }

    private func pequeno(_ l: DatosWidgets.Llegas) -> some View {
        VStack(alignment: .leading, spacing: 5) {
            Cabecera(texto: "Cómo llegas", icono: Iconos.llegas)
            filaSueno(l)
            // (premium 267) las cifras del pequeño, un punto mayores
            // (excelsior 440) en StandBy, las horas de sueño más grandes; (452) al cambiar, las cifras ruedan
            sueno(l.sueno, enStandBy ? 34 : 30).lineLimit(1).minimumScaleFactor(0.7).privacySensitive()
                .contentTransition(.numericText())
                .shadow(color: pleno && esquema == .dark ? Paleta.lila.opacity(0.3) : .clear, radius: 6)
            Spacer(minLength: 0)
            if l.frase != nil { frase(l, 12, lineas: 3) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    /// Mediano: el sueño a la izquierda y la frase en su tarjeta a la derecha
    private func mediano(_ l: DatosWidgets.Llegas) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Cabecera(texto: "Cómo llegas", icono: Iconos.llegas)
            HStack(alignment: .top, spacing: 12) {
                VStack(alignment: .leading, spacing: 6) {
                    filaSueno(l)
                    // (belleza 162) las cifras del sueño, con un halo lila
                    // (premium 268) y las del mediano
                    sueno(l.sueno, 36).lineLimit(1).minimumScaleFactor(0.7).privacySensitive()
                        .contentTransition(.numericText())
                        .shadow(color: pleno && esquema == .dark ? Paleta.lila.opacity(0.3) : .clear, radius: 7)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                if l.frase != nil {
                    // (belleza 161) la frase, centrada en su tarjeta (ya no queda arriba con media tarjeta vacía)
                    // (belleza 2 · 11) la frase, sin su tarjeta: la raya del color del tramo ya la marca
                    frase(l, 13, lineas: 4)
                        .padding(.vertical, 4)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                }
            }
        }
        // (belleza 166) el pulso, grande y muy tenue, abajo a la izquierda
        .background(alignment: .bottomLeading) {
            if pleno {
                Image(systemName: Iconos.llegas).font(.system(size: 40, weight: .light)).foregroundStyle(Self.color(l.nivel).opacity(esquema == .dark ? 0.09 : 0.12))
                    .accessibilityHidden(true)
                    .offset(x: -4, y: 14)
            }
        }
    }

    /// «7 h 32 min»: las cifras grandes (en degradado) y las unidades pequeñas
    private func sueno(_ s: String?, _ tam: CGFloat) -> Text {
        guard let s, !s.isEmpty else { return Text("–").font(.cifra(tam)).foregroundStyle(Paleta.secundaria(esquema)) }
        // (premium 264) las unidades, en el tono más suave: la cifra manda
        return cifrasYUnidades(s, grande: tam, chica: tam * 0.54,
                               cifra: Paleta.tinta(esquema),
                               unidad: Paleta.terciaria(esquema))
    }

    /// El tramo en tres rayas (como una batería): una en coral, dos en oro, tres en verde; la última encendida brilla
    private func tramos(_ n: String?) -> some View {
        let i = ["bajo": 0, "medio": 1][n ?? ""] ?? 2
        // (excelsior 454) al cambiar de tramo, las rayas se encienden con un muelle; (466) y no se leen: lo dice la frase
        return HStack(spacing: 2) {
            ForEach(0..<3, id: \.self) { k in
                // (belleza 163) las rayas del tramo, más altas
                Capsule().fill(k <= i ? Self.color(n) : Paleta.ficha(esquema)).frame(width: 10, height: 5)
                    .shadow(color: k == i ? Self.color(n).opacity(0.8) : .clear, radius: 3)
                // (premium 263) las rayas apagadas, hundidas
                .overlay(Capsule().strokeBorder(k <= i ? Color.clear : Paleta.linea(esquema), lineWidth: 0.5))
            }
        }
        .widgetAccentable()
        .animation(.spring(response: 0.4, dampingFraction: 0.7), value: i)
        .accessibilityHidden(true)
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
        StaticConfiguration(kind: kind, provider: ProveedorFBE(tipo: .menu)) { e in
            MenuVista(e: e).fondoFBE(tinte: Paleta.coral).siluetas(e)
        }
        .configurationDisplayName("Menú de hoy")
        .description("Lo que toca comer ahora en tu menú.")
        // (remate de widgets) también pequeño y en la pantalla bloqueada
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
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

/// Y su color: amanecer en naranja, sol en oro, taza en coral, luna en lila, entreno en turquesa (sobre papel, un
/// punto más hondos para que se vean)
func colorComida(_ cab: String?, _ esquema: ColorScheme = .dark) -> Color {
    let osc = esquema == .dark
    switch iconoComida(cab) {
    case "sunrise.fill": return Paleta.oroHondo
    case "sun.max.fill": return osc ? Paleta.oro : Paleta.oroHondo
    case "cup.and.saucer.fill": return osc ? Paleta.coral : Paleta.coralHondo
    case "moon.fill": return osc ? Paleta.lila : Paleta.morado
    case "bolt.fill": return osc ? Paleta.turquesa : Color(red: 0x16 / 255, green: 0x8F / 255, blue: 0x84 / 255)
    default: return osc ? Paleta.lila : Paleta.morado
    }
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

/// (1.0.7) La foto del plato, en un cuadrado de esquinas suaves con un filo fino. Ya comido, más apagada. Con los iconos
/// tintados (iOS 18), en gris, para que no salga como una mancha del color del sistema
struct FotoPlato: View {
    let imagen: UIImage
    var tam: CGFloat = 54
    var radio: CGFloat = 13
    var comido = false
    @Environment(\.colorScheme) private var esquema
    var body: some View {
        let forma = RoundedRectangle(cornerRadius: radio, style: .continuous)
        imagenGris
            .aspectRatio(contentMode: .fill)
            .frame(width: tam, height: tam)
            .clipShape(forma)
            .overlay(forma.strokeBorder(esquema == .dark ? Color.white.opacity(0.14) : Paleta.noche.opacity(0.12), lineWidth: 1))
            .shadow(color: Color.black.opacity(esquema == .dark ? 0.35 : 0.12), radius: 4, y: 2)
            .saturation(comido ? 0.35 : 1)
            .opacity(comido ? 0.7 : 1)
            .accessibilityHidden(true)
    }
    @ViewBuilder private var imagenGris: some View {
        if #available(iOS 18.0, *) { Image(uiImage: imagen).resizable().widgetAccentedRenderingMode(.desaturated) }
        else { Image(uiImage: imagen).resizable() }
    }
}

struct MenuVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    @Environment(\.widgetRenderingMode) private var modoSistema
    @Environment(\.modoPrueba) private var modoPrueba
    @Environment(\.fotoPrueba) private var fotoPrueba
    private var pleno: Bool { (modoPrueba ?? modoSistema) == .fullColor }
    let e: EntradaFBE

    /// (1.0.7) La foto del plato que toca (la de la casa de esa receta o la de su tipo de plato), si la app la ha dejado
    private func foto(_ m: DatosWidgets.Menu) -> UIImage? {
        guard let d = fotoPrueba ?? AlmacenWidgets.fotoMenu(m.foto) else { return nil }
        return UIImage(data: d)
    }

    /// (belleza 176) una luz suave del color de la comida que toca
    static func tinte(_ e: EntradaFBE) -> Color? {
        guard e.deHoy, let m = e.datos?.menu, m.plato != nil else { return nil }
        return colorComida(m.cab).opacity(0.7)
    }
    /// (remate de widgets) Abre Comidas en la comida que toca (fbeequipo://ir/comidas/cena); si no se sabe cuál, Comidas
    private var enlace: URL {
        if let m = e.datos?.menu, e.deHoy, let id = m.id, let t = m.pend?.first(where: { $0.id == id })?.toma,
           t.range(of: "^[a-z_]{1,20}$", options: .regularExpression) != nil {
            return Enlace.url("ir/comidas/\(t)")
        }
        return Enlace.url("comidas")
    }

    var body: some View {
        Group {
            if familia == .accessoryRectangular {
                rectangular
            } else if let m = e.datos?.menu, e.deHoy, m.plato != nil, familia == .systemSmall {
                pequeno(m)
            } else if let m = e.datos?.menu, e.deHoy, m.plato != nil {
                VStack(alignment: .leading, spacing: 6) {
                    cabecera(m.cab)
                    HStack(alignment: .top, spacing: 12) {
                        VStack(alignment: .leading, spacing: 5) {
                            // (belleza 171) el plato, a todo color, en degradado; (173) tachado al comerlo
                            // (premium 271) el plato, como un titular
                            // (excelsior 455) al pasar a la comida siguiente, el plato nuevo entra desde la derecha
                            // (belleza 2 · 18) el plato, como titular: más grande
                            // (1.0.7) con la foto del plato, a su izquierda, y el plato y su cifra a su lado (el titular, un punto
                            // más pequeño): así cabe en el alto del mediano
                            let f = foto(m)
                            HStack(alignment: .top, spacing: 10) {
                                if let f { FotoPlato(imagen: f, tam: 50, radio: 12, comido: m.comido == true) }
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(m.plato ?? "").font(.system(size: f == nil ? 19 : 16, weight: .bold)).tracking(-0.3)
                                        .id(m.plato)
                                        .transition(.push(from: .trailing))
                                        .foregroundStyle(m.comido == true ? AnyShapeStyle(Paleta.secundaria(esquema))
                                                         : pleno ? AnyShapeStyle(Paleta.tinta(esquema))
                                                         : AnyShapeStyle(Paleta.tinta(esquema)))
                                        .strikethrough(m.comido == true, color: Paleta.secundaria(esquema).opacity(0.5))
                                        .lineLimit(2).minimumScaleFactor(0.8)
                                        .fixedSize(horizontal: false, vertical: true)
                                    // (belleza 172) la cifra, con su tenedor
                                    // (belleza 2 · 11) la cifra, sin su ficha
                                    if let c = m.cifra { Label(c, systemImage: "fork.knife").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).labelStyle(EtiquetaIcono()).lineLimit(1) }
                                }
                            }
                            Spacer(minLength: 0)
                            if m.comido == true {
                                // (belleza 174) «Comido», más grande y con su brillo
                                Label(Textos.comido, systemImage: "checkmark.circle.fill").font(.etiqueta(15)).foregroundStyle(Paleta.verdeTexto(esquema))
                                    .shadow(color: pleno ? Paleta.verde.opacity(0.35) : .clear, radius: 5)
                                    // (excelsior 456) «Comido» llega creciendo en el sitio del botón
                                    .transition(.scale(scale: 0.7, anchor: .leading).combined(with: .opacity))
                            } else if let id = m.id {
                                Button(intent: MeLoHeComido(id: id)) {
                                    Pildora(texto: Textos.meLoHeComido, icono: "checkmark")
                                }
                                .buttonStyle(EstiloPulsar())
                                .invalidatableContent()
                            }
                        }
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                        derecha(m)
                    }
                }
            } else {
                SinDatos(titulo: "Menú de hoy", icono: Iconos.menu, texto: e.textoSinDatos)
            }
        }
        .widgetURL(enlace)
    }

    /// (remate) Pequeño: la comida que toca, el plato y «Ya la he comido» (o «Comido»)
    private func pequeno(_ m: DatosWidgets.Menu) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            // en el pequeño no cabe «Ahora toca · comida»: solo la comida («Comida»), con su icono y su color
            cabecera(Self.soloComida(m.cab), logo: false)
            // (belleza 2 · 14) el plato, más grande
            Text(m.plato ?? "").font(.system(size: 16, weight: .bold)).tracking(-0.2)
                .id(m.plato)
                .transition(.push(from: .trailing))
                .foregroundStyle(m.comido == true ? AnyShapeStyle(Paleta.secundaria(esquema))
                                 : pleno ? AnyShapeStyle(Paleta.tinta(esquema))
                                 : AnyShapeStyle(Paleta.tinta(esquema)))
                .strikethrough(m.comido == true, color: Paleta.secundaria(esquema).opacity(0.5))
                .lineLimit(3).minimumScaleFactor(0.7)
            Spacer(minLength: 0)
            // (1.0.7) la foto del plato, abajo a la izquierda (enfrente del botón o de «Comido»)
            let f = foto(m)
            if m.comido == true {
                HStack(alignment: .bottom, spacing: 6) {
                    Label(Textos.comido, systemImage: "checkmark.circle.fill").font(.etiqueta(14)).foregroundStyle(Paleta.verdeTexto(esquema))
                        .lineLimit(1).minimumScaleFactor(0.8).fixedSize(horizontal: true, vertical: false)
                        .shadow(color: pleno ? Paleta.verde.opacity(0.35) : .clear, radius: 5)
                        .transition(.scale(scale: 0.7, anchor: .leading).combined(with: .opacity))
                    Spacer(minLength: 0)
                    if let f { FotoPlato(imagen: f, tam: 34, radio: 10, comido: true) }
                }
            } else if let id = m.id {
                // (belleza 2 · 15) en el pequeño, el botón redondo, abajo a la derecha
                HStack(alignment: .bottom) {
                    if let f { FotoPlato(imagen: f, tam: 44, radio: 12, comido: false) }
                    Spacer(minLength: 0)
                    Button(intent: MeLoHeComido(id: id)) {
                        BotonRedondo(icono: "checkmark", texto: Textos.meLoHeComido)
                    }
                    .buttonStyle(EstiloPulsar())
                    .invalidatableContent()
                }
            } else if let c = m.cifra {
                Label(c, systemImage: "fork.knife").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).labelStyle(EtiquetaIcono())
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    /// (remate) Pantalla bloqueada, rectangular: la comida que toca y su plato (tachado si ya está comido)
    private var rectangular: some View {
        let m = e.deHoy ? e.datos?.menu : nil
        let comido = m?.comido == true
        return VStack(alignment: .leading, spacing: 2) {
            HStack(spacing: 4) {
                Image(systemName: m?.plato != nil ? iconoComida(m?.cab) : Iconos.menu).font(.system(size: 11, weight: .semibold))
                Text(m?.plato != nil ? (m?.cab ?? "Menú de hoy") : "Menú de hoy").font(.etiqueta(12)).lineLimit(1)
                Spacer(minLength: 2)
                if comido { Image(systemName: "checkmark.circle.fill").font(.system(size: 12, weight: .semibold)) }
            }
            .widgetAccentable()
            if let p = m?.plato {
                Text(p).font(.system(size: 14, weight: .semibold)).lineLimit(2).minimumScaleFactor(0.85)
                    .strikethrough(comido)
                    .opacity(comido ? 0.6 : 1)
            } else {
                Text(e.textoSinDatos).font(.system(size: 13, weight: .medium)).lineLimit(2)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// «Ahora toca · comida» → «Comida» (sin «·», tal cual)
    static func soloComida(_ cab: String?) -> String? {
        guard let c = cab, let t = c.split(separator: "·").last?.trimmingCharacters(in: .whitespaces), c.contains("·"), let p = t.first else { return cab }
        return p.uppercased() + t.dropFirst()
    }

    /// La cabecera a todo el ancho: el icono de la comida en un círculo de su color, «Ahora toca · comida» y el logo
    private func cabecera(_ cab: String?, logo: Bool = true) -> some View {
        HStack(alignment: .center, spacing: 6) {
            // (belleza 2 · 12 y 13) una línea en el tono cálido del menú: el icono de la comida (dice cuál es) y su nombre
            Image(systemName: iconoComida(cab)).font(.system(size: 11, weight: .bold)).foregroundStyle(colorComida(cab, esquema))
                .widgetAccentable()
            // (premium 272) «Ahora toca · comida», con aire entre letras
            Text(cab ?? "Ahora toca").font(.etiqueta(13)).tracking(0.2).foregroundStyle(Paleta.acento(Iconos.menu, esquema)).widgetAccentable().lineLimit(1).minimumScaleFactor(0.8)
            Spacer(minLength: logo ? 4 : 0)
            if logo { LogoFBE() }
        }
        .frame(height: 18)
    }

    /// La proteína del día en un anillo con sus cuatro marcas (lo que llevas sobre tu objetivo; en oro al llegar; con
    /// un check al comerla); sin cifras, el icono de la comida
    @ViewBuilder private func derecha(_ m: DatosWidgets.Menu) -> some View {
        if let ll = m.llevas, let v = primerNumero(ll) {
            let obj = m.de.flatMap(primerNumero) ?? 0
            let llega = obj > 0 && v >= obj
            VStack(spacing: 2) {
                ZStack {
                    // (premium 275) el anillo, un poco más grueso
                    Aro(valor: obj > 0 ? v / obj : 0, grosor: 8, colores: llega ? [Paleta.oro, Paleta.oroHondo] : [Paleta.verde, Paleta.turquesa], marcas: true)
                        .shadow(color: llega ? Paleta.oro.opacity(0.45) : .clear, radius: 6)
                    // (premium 274) la cifra del anillo, en degradado; la unidad, suave
                    cifrasYUnidades(ll, grande: 22, chica: 12, cifra: Paleta.tinta(esquema), unidad: Paleta.terciaria(esquema))
                        .lineLimit(1).minimumScaleFactor(0.7).padding(.horizontal, 11)
                        .contentTransition(.numericText(value: v))
                }
                // (premium 276) y mayor
                .frame(width: 80, height: 80)
                // (belleza 175b) al llegar al objetivo, unos destellos de oro
                .overlay(alignment: .topLeading) {
                    if llega && pleno && m.comido != true {
                        // (excelsior 457) al llegar al objetivo de proteína, los destellos saltan
                        Image(systemName: "sparkles").font(.system(size: 13, weight: .semibold)).foregroundStyle(Paleta.oro).offset(x: -4, y: -4)
                            .symbolEffect(.bounce, value: llega)
                            .transition(.scale.combined(with: .opacity))
                            .accessibilityHidden(true)
                    }
                }
                .overlay(alignment: .topTrailing) {
                    if m.comido == true {
                        // (excelsior 580) al tocar «Ya la he comido», el check del anillo llega con un salto
                        Image(systemName: "checkmark.circle.fill").font(.system(size: 17)).foregroundStyle(Paleta.verde)
                            .symbolEffect(.bounce, value: m.comido == true)
                            .transition(.scale(scale: 0.4).combined(with: .opacity))
                            .background(Circle().fill(Paleta.fondo(esquema)).padding(1))
                            .offset(x: 3, y: -3)
                            .widgetAccentable()
                    }
                }
                // (belleza 175c) el objetivo, con su diana
                if let de = m.de {
                    HStack(spacing: 3) {
                        Image(systemName: "scope").font(.system(size: 8.5, weight: .bold))
                        Text(de).font(.system(size: 11, weight: .medium)).lineLimit(1)
                    }
                    .foregroundStyle(Paleta.secundaria(esquema))
                }
            }
            .invalidatableContent()
            // (excelsior 467) VoiceOver lee la proteína de una vez: lo que llevas y tu objetivo
            .accessibilityElement(children: .combine)
        } else if let ll = m.llevas {
            VStack(alignment: .trailing, spacing: 0) {
                Spacer(minLength: 0)
                Text(ll).font(.cifra(26)).foregroundStyle(Paleta.tinta(esquema))
                if let de = m.de { Text(de).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)) }
            }
        } else {
            ZStack {
                // (premium 278) su círculo, en degradado
                Circle().fill(LinearGradient(colors: [colorComida(m.cab, esquema).opacity(0.2), colorComida(m.cab, esquema).opacity(0.06)], startPoint: .top, endPoint: .bottom))
                // (premium 277) sin cifras, el icono grande con su relieve
                Image(systemName: iconoComida(m.cab)).font(.system(size: 34)).symbolRenderingMode(.hierarchical).foregroundStyle(colorComida(m.cab, esquema).opacity(0.7))
            }
            .frame(width: 76, height: 76)
            .shadow(color: colorComida(m.cab, esquema).opacity(0.25), radius: 10)
            .frame(maxHeight: .infinity)
        }
    }
}
