import WidgetKit
import SwiftUI

/// (Widgets) 1 · «Hoy»: la sesión de hoy. Pequeño: la sesión y «Empezar». Mediano: además lo que te falta. Grande: además
/// los ejercicios y la semana. En la pantalla bloqueada (rectangular): la sesión y cuántas llevas esta semana, sin ningún
/// dato de salud. Tocarlo abre la sesión.
struct HoyWidget: Widget {
    let kind = "fbe.hoy"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE(tipo: .hoy)) { e in
            HoyVista(e: e).fondoFBE(tinte: HoyVista.tinte(e)).siluetas(e)
        }
        .configurationDisplayName("Hoy")
        .description("Tu sesión de hoy y lo que te falta.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular])
    }
}

struct HoyVista: View {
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

    /// (belleza 121) una luz suave abajo del color del día: oro si toca entrenar, verde con la sesión hecha, lila en descanso
    static func tinte(_ e: EntradaFBE) -> Color? {
        guard e.deHoy, let h = e.datos?.hoy else { return nil }
        switch h.estado {
        case "hecha": return Paleta.verde
        case "entreno": return Paleta.oro.opacity(0.6)
        default: return Paleta.lila
        }
    }

    /// (belleza 122) el título, a todo color, con el degradado de las cifras grandes
    private var estiloTitulo: AnyShapeStyle {
        guard pleno else { return AnyShapeStyle(Paleta.tinta(esquema)) }
        // (premium 238) el día de descanso, el título en lavanda y lila: más calma
        if sinSesion { return AnyShapeStyle(LinearGradient(colors: esquema == .dark ? [Paleta.lavanda, Paleta.lila] : [Paleta.morado, Paleta.lila], startPoint: .top, endPoint: .bottom)) }
        return AnyShapeStyle(LinearGradient(colors: esquema == .dark ? [Paleta.blanco, Paleta.lavanda] : [Paleta.noche, Paleta.morado], startPoint: .top, endPoint: .bottom))
    }

    var body: some View {
        Group {
            if familia == .accessoryRectangular {
                bloqueada
            } else if !e.deHoy || e.datos?.hoy == nil {
                SinDatos(titulo: "Hoy", icono: Iconos.hoy, texto: e.textoSinDatos)
            } else if familia == .systemSmall {
                pequeno
            } else if familia == .systemMedium {
                mediano
            } else {
                grande
            }
        }
        .widgetURL(Enlace.url("sesion"))
    }

    private var hoy: DatosWidgets.Hoy { e.datos?.hoy ?? .init() }
    private var hecha: Bool { hoy.estado == "hecha" }
    /// Sin sesión (descanso, semana hecha o sin programa): la frase que manda la web
    private var sinSesion: Bool { !["entreno", "hecha"].contains(hoy.estado ?? "") }

    /// «jueves 10» → «jue 10» (cabe en la cabecera del pequeño y del mediano)
    private var diaCorto: String? {
        guard let d = hoy.dia else { return nil }
        let p = d.split(separator: " ")
        guard p.count >= 2 else { return d }
        return "\(p[0].prefix(3)) \(p[1])"
    }

    private func titulo(_ tam: CGFloat, lineas: Int = 2) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 5) {
            Text(hoy.titulo ?? "")
                .font(.system(size: tam, weight: .bold))
                // (premium 223) como un titular: las letras grandes, un punto más juntas
                .tracking(tam >= 20 ? -0.4 : -0.2)
                .foregroundStyle(estiloTitulo)
                // (excelsior 445) al cambiar de sesión (a medianoche, o al hacerla), el título nuevo entra desde abajo
                .id(hoy.titulo)
                .transition(.push(from: .bottom))
                .lineLimit(lineas)
                .minimumScaleFactor(0.72)
            if hecha {
                // (belleza 123) el sello, en degradado verde y con su brillo
                Image(systemName: "checkmark.seal.fill").font(.system(size: tam * 0.72))
                    .foregroundStyle(LinearGradient(colors: [Paleta.verde, Paleta.verdeHondo], startPoint: .top, endPoint: .bottom))
                    .shadow(color: pleno ? Paleta.verde.opacity(0.4) : .clear, radius: 4)
                    .widgetAccentable()
            }
        }
        .contentTransition(.opacity)
    }

    /// Pequeño y mediano: si el título cabe en una línea, más grande; si no, en dos
    private var tituloAjustado: some View {
        ViewThatFits(in: .horizontal) {
            // (excelsior 438) en StandBy, el nombre de la sesión más grande: se lee desde la mesilla
            titulo(enStandBy ? 26 : 22, lineas: 1).fixedSize(horizontal: true, vertical: false)
            titulo(enStandBy ? 22 : 19)
        }
    }

    private func boton(ancho: Bool = false) -> some View {
        Pildora(texto: hecha ? "Hecha" : Textos.empezar, icono: hecha ? "checkmark" : "play.fill",
                color: hecha ? Paleta.verde : Paleta.oro, hondo: hecha ? Paleta.verdeHondo : Paleta.oroHondo, ancho: ancho)
            // (belleza 140) una luz de su color debajo del botón
            .shadow(color: pleno ? (hecha ? Paleta.verde : Paleta.oro).opacity(esquema == .dark ? 0.32 : 0.22) : .clear, radius: 6, y: 2)
            // (excelsior 446) de «Empezar» a «Hecha», el botón se encoge y vuelve en verde (no cambia de golpe)
            .id(hecha)
            .transition(.scale(scale: 0.85).combined(with: .opacity))
    }

    /// El día de descanso no se queda vacío: una luna grande y tenue
    private var lunaDescanso: some View {
        // (belleza 124) la luna, de lila a celeste, como un cielo de noche
        Image(systemName: "moon.stars.fill")
            .font(.system(size: 62))
            .foregroundStyle(LinearGradient(colors: [Paleta.lila, Paleta.celeste], startPoint: .topTrailing, endPoint: .bottomLeading))
            .opacity(esquema == .dark ? 0.2 : 0.24)
            // (premium 233) con un resplandor lila, como una luna de verdad
            .shadow(color: pleno ? Paleta.lila.opacity(0.5) : .clear, radius: 14)
            .offset(x: 6, y: 6)
            // (excelsior 464) los dibujos de fondo (la luna, los sellos, el pulso) no se leen
            .accessibilityHidden(true)
    }

    private var pequeno: some View {
        ZStack(alignment: .bottomTrailing) {
            if sinSesion { lunaDescanso }
            VStack(alignment: .leading, spacing: 4) {
                Cabecera(texto: "Hoy", icono: Iconos.hoy, derecha: diaCorto)
                cuerpo
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }

    /// La sesión (título, detalle y botón), sin la cabecera
    private var cuerpo: some View {
        VStack(alignment: .leading, spacing: 4) {
            Spacer(minLength: 0)
            tituloAjustado
            // (belleza 129) las cifras del detalle, del mismo ancho; (139) en descanso, con su flecha a mañana
            if let d = hoy.detalle {
                HStack(alignment: .firstTextBaseline, spacing: 4) {
                    if sinSesion { Image(systemName: "arrow.turn.down.right").font(.system(size: 9, weight: .bold)) }
                    // (premium 225) el punto que separa, en el tono más suave
                    detalleConPuntos(d).font(.system(size: 12, weight: .medium)).monospacedDigit().lineLimit(2)
                }
                .foregroundStyle(Paleta.secundaria(esquema))
            }
            Spacer(minLength: 4)
            if !sinSesion { boton(ancho: true) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private func detalleConPuntos(_ d: String) -> Text {
        let p = d.components(separatedBy: " · ")
        var t = Text(p.first ?? "")
        for x in p.dropFirst() { t = t + Text(" · ").foregroundStyle(Paleta.terciaria(esquema)) + Text(x) }
        return t
    }

    private var lista: [DatosWidgets.Cosa] { e.datos?.falta ?? [] }
    private var pendientes: [DatosWidgets.Cosa] { lista.filter { !$0.hecho } }

    private var mediano: some View {
        VStack(alignment: .leading, spacing: 6) {
            Cabecera(texto: "Hoy", icono: Iconos.hoy, derecha: diaCorto)
            HStack(alignment: .top, spacing: 12) {
                ZStack(alignment: .bottomTrailing) {
                    if sinSesion { lunaDescanso }
                    cuerpo
                }
                if !lista.isEmpty {
                    // Tocar «Te falta» abre Hoy (lo de hoy); el resto del widget, la sesión
                    Link(destination: Enlace.url("hoy")) { tarjetaFalta }
                }
            }
        }
    }

    /// «Te falta», en su tarjeta: cuántas llevas, la barra y lo que queda (con el icono de su tipo)
    private var tarjetaFalta: some View {
        let hechas = lista.filter(\.hecho).count
        return VStack(alignment: .leading, spacing: 5) {
            HStack(alignment: .firstTextBaseline, spacing: 4) {
                // (belleza 125) «Te falta», con el icono de la lista
                Image(systemName: Iconos.loDeHoy).font(.system(size: 9, weight: .bold)).foregroundStyle(Paleta.secundaria(esquema))
                Text(Textos.teFalta).font(.etiqueta(12)).foregroundStyle(Paleta.secundaria(esquema))
                Spacer(minLength: 2)
                // (premium 226) lo hecho, firme; el total, suave
                (Text("\(hechas)").foregroundStyle(Paleta.tinta(esquema)) + Text(" de \(lista.count)").foregroundStyle(Paleta.terciaria(esquema))).font(.cifra(13))
                    .contentTransition(.numericText(value: Double(hechas)))
            }
            Barra(valor: Double(hechas) / Double(max(lista.count, 1)), alto: 4)
            if pendientes.isEmpty {
                Spacer(minLength: 0)
                // (belleza 127) «Todo hecho», con un halo verde
                Label(Textos.todoHecho, systemImage: "checkmark.circle.fill").font(.system(size: 13, weight: .semibold)).foregroundStyle(Paleta.verdeTexto(esquema))
                    .shadow(color: pleno ? Paleta.verde.opacity(0.35) : .clear, radius: 5)
                Spacer(minLength: 0)
            } else {
                // (premium 227) lo primero que te falta, un punto más firme
                ForEach(pendientes.prefix(3)) { c in
                    // (excelsior 447) lo que marcas se va deslizándose y lo siguiente sube a su sitio
                    HStack(spacing: 6) {
                        ZStack {
                            // (belleza 126) el círculo, con un velo de su color dentro
                            Circle().fill(colorCosa(c.id, esquema).opacity(0.14))
                            Circle().strokeBorder(colorCosa(c.id, esquema).opacity(0.9), lineWidth: 1.4)
                            Image(systemName: iconoCosa(c.id)).font(.system(size: 7.5, weight: .bold)).foregroundStyle(colorCosa(c.id, esquema))
                        }
                        .frame(width: 16, height: 16)
                        Text(c.txt).font(.system(size: 12.5, weight: c.id == pendientes.first?.id ? .semibold : .medium)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1)
                    }
                    .transition(.asymmetric(insertion: .opacity, removal: .move(edge: .trailing).combined(with: .opacity)))
                }
                Spacer(minLength: 0)
            }
        }
        .padding(.horizontal, 10).padding(.vertical, 8)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Paleta.ficha(esquema)))
        // (belleza 128) el canto fino de la tarjeta (verde si ya está todo)
        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(pendientes.isEmpty ? Paleta.verde.opacity(0.3) : Paleta.linea(esquema), lineWidth: 0.6))
        .sombraTarjeta(esquema)
        .invalidatableContent()
    }

    /// «55 min · 6 ejercicios» → fichas con su icono
    private var fichasDetalle: some View {
        HStack(spacing: 5) {
            ForEach(Array((hoy.detalle ?? "").components(separatedBy: " · ").filter { !$0.isEmpty }.prefix(3).enumerated()), id: \.offset) { _, p in
                // (premium 231) las fichas del detalle, con el lila de la marca
                Ficha(texto: p, icono: iconoDetalle(p), color: Paleta.lila)
            }
        }
    }
    private func iconoDetalle(_ s: String) -> String? {
        let l = s.lowercased()
        if l.contains("min") { return "clock" }
        if l.contains("ejercicio") { return "list.bullet" }
        if l.contains("mañana") { return "arrow.right" }
        return nil
    }

    private var grande: some View {
        VStack(alignment: .leading, spacing: 10) {
            // (premium 234) con la sesión hecha, el icono de la cabecera pasa a ser el sello
            Cabecera(texto: hoy.dia.map { "Hoy · \($0)" } ?? "Hoy", icono: hecha ? "checkmark.seal.fill" : Iconos.hoy)
            HStack(alignment: .top, spacing: 10) {
                VStack(alignment: .leading, spacing: 5) {
                    titulo(22, lineas: 1)
                    if hoy.detalle != nil { fichasDetalle }
                    if let s = hoy.sub {
                        HStack(spacing: 4) {
                            // (premium 230) el bloque, en segundo plano, con su calendario en relieve
                            Image(systemName: "calendar").font(.system(size: 10, weight: .semibold)).symbolRenderingMode(.hierarchical)
                            Text(s).font(.system(size: 12, weight: .medium)).lineLimit(1)
                        }
                        .foregroundStyle(Paleta.terciaria(esquema))
                    }
                }
                Spacer(minLength: 4)
                if !sinSesion { boton() }
            }
            if let ej = hoy.ejercicios, !ej.isEmpty {
                tarjetaEjercicios(ej)
            } else if sinSesion {
                // (premium 235) en el grande, la luna del descanso más grande, en medio del hueco
                HStack { Spacer(); lunaDescanso.scaleEffect(1.35); Spacer() }.frame(maxHeight: .infinity)
            }
            Spacer(minLength: 0)
            if let s = e.datos?.semana { tarjetaSemana(s) }
        }
    }

    /// Los ejercicios de hoy, numerados, con la pauta en su ficha
    private func tarjetaEjercicios(_ ej: [DatosWidgets.Ejercicio]) -> some View {
        VStack(spacing: 4) {
            ForEach(Array(ej.prefix(4).enumerated()), id: \.offset) { i, x in
                // (premium 229) la raya entre ejercicios, que se apaga hacia la derecha
                if i > 0 { Rectangle().fill(LinearGradient(colors: [Paleta.linea(esquema), Paleta.linea(esquema).opacity(0)], startPoint: .leading, endPoint: .trailing)).frame(height: 0.5).padding(.leading, 26) }
                HStack(spacing: 8) {
                    // (excelsior 581) al hacer la sesión, los números se convierten en checks uno detrás de otro
                    numeroEjercicio(i)
                        .id("\(i)\(hecha)")
                        .transition(.scale(scale: 0.5).combined(with: .opacity))
                        .animation(.spring(response: 0.35, dampingFraction: 0.7).delay(Double(i) * 0.07), value: hecha)
                    // (belleza 133) con la sesión hecha, los nombres pasan a segundo plano
                    Text(x.n).font(.system(size: 14, weight: i == 0 && !hecha ? .semibold : .medium)).foregroundStyle(hecha ? Paleta.secundaria(esquema) : Paleta.tinta(esquema)).lineLimit(1)
                    Spacer(minLength: 4)
                    if let p = x.p {
                        // (belleza 135) la pauta, en su cápsula con canto
                        Text(p).font(.cifra(14)).monospacedDigit().foregroundStyle(Paleta.tinta(esquema))
                            .padding(.horizontal, 7).padding(.vertical, 1)
                            .background(Capsule().fill(Paleta.ficha(esquema)))
                            .overlay(Capsule().strokeBorder(Paleta.linea(esquema), lineWidth: 0.5))
                    }
                }
                // (belleza 130) el primero, por donde se empieza, con una luz de oro detrás
                // (excelsior 463) VoiceOver lee cada ejercicio de una vez: número, nombre y series
                .accessibilityElement(children: .combine)
                .padding(.vertical, i == 0 && !hecha && pleno ? 2 : 0)
                .background(alignment: .leading) {
                    if i == 0 && !hecha && pleno {
                        Capsule().fill(LinearGradient(colors: [Paleta.oro.opacity(0.16), .clear], startPoint: .leading, endPoint: .trailing)).padding(.leading, -3)
                    }
                }
            }
            if ej.count > 4 {
                HStack {
                    // (belleza 131) «y N más», con sus puntos
                    Ficha(texto: "y \(ej.count - 4) más", icono: "ellipsis").padding(.leading, 26)
                    Spacer()
                }
            }
        }
        .padding(9)
        .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Paleta.ficha(esquema)))
        // (belleza 134) el canto fino; (138) verde con la sesión hecha
        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(hecha ? Paleta.verde.opacity(0.35) : Paleta.linea(esquema), lineWidth: hecha ? 1 : 0.6))
        .sombraTarjeta(esquema)
    }

    /// El número de cada ejercicio: el primero en oro (por dónde empezar); con la sesión hecha, checks verdes
    @ViewBuilder private func numeroEjercicio(_ i: Int) -> some View {
        if hecha {
            Image(systemName: "checkmark.circle.fill").resizable().foregroundStyle(Paleta.verde).frame(width: 18, height: 18).widgetAccentable()
        } else if i == 0 {
            Text("1").font(.system(size: 10, weight: .heavy)).foregroundStyle(Paleta.noche)
                .frame(width: 18, height: 18).background(Circle().fill(Paleta.oro)).widgetAccentable()
        } else {
            // (premium 228) los demás números, en un aro fino (más limpio que el círculo relleno)
            Text("\(i + 1)").font(.system(size: 10, weight: .bold)).foregroundStyle(Paleta.secundaria(esquema))
                .frame(width: 18, height: 18).background(Circle().strokeBorder(Paleta.linea(esquema), lineWidth: 1))
        }
    }

    /// La semana, en su tarjeta: cuántas llevas, la racha y los siete días
    private func tarjetaSemana(_ s: DatosWidgets.Semana) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                // (belleza 132) «Tu semana», con su calendario
                Label("Tu semana", systemImage: Iconos.semana).font(.etiqueta(12)).foregroundStyle(Paleta.secundaria(esquema)).labelStyle(EtiquetaIcono())
                Spacer(minLength: 2)
                // (premium 232) lo hecho, firme; el total, suave
                (Text("\(s.hechas)").foregroundStyle(Paleta.tinta(esquema)) + Text(" de \(s.total)").foregroundStyle(Paleta.terciaria(esquema))).font(.cifra(14))
                    .contentTransition(.numericText(value: Double(s.hechas)))
                if let r = s.racha, r > 0 {
                    HStack(spacing: 2) {
                        Image(systemName: "flame.fill").font(.system(size: 11))
                            .foregroundStyle(LinearGradient(colors: [Paleta.oro, Paleta.coral], startPoint: .top, endPoint: .bottom)).widgetAccentable()
                        Text("\(r)").font(.cifra(14)).foregroundStyle(Paleta.tinta(esquema))
                    }
                }
            }
            TiraSemana(dias: s.dias, alto: 22)
        }
        .padding(.horizontal, 9).padding(.vertical, 8)
        .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Paleta.ficha(esquema)))
        .sombraTarjeta(esquema)
    }

    /// Pantalla bloqueada: sin salud ni peso; la sesión y la semana en siete puntos
    private var bloqueada: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack(spacing: 4) {
                Image(systemName: e.deHoy && hecha ? "checkmark.seal.fill" : Iconos.hoy).font(.system(size: 11, weight: .semibold))
                Text("Hoy").font(.etiqueta(12))
                Spacer(minLength: 2)
                LogoFBE(tam: 12)
            }
            .widgetAccentable()
            if e.deHoy, let h = e.datos?.hoy, let t = h.titulo {
                // (belleza 136) el nombre de la sesión, firme; lo que dura, en segundo plano
                // (excelsior 472) si el nombre y lo que dura no caben enteros, se queda solo el nombre (nunca «Mañana: T…»)
                ViewThatFits(in: .horizontal) {
                    (Text(t).font(.system(size: 15, weight: .bold))
                     + Text(h.detalle?.components(separatedBy: " · ").first.map { " · \($0)" } ?? "").font(.system(size: 15, weight: .medium)).foregroundStyle(.secondary))
                        .lineLimit(1).fixedSize()
                    Text(t).font(.system(size: 15, weight: .bold)).lineLimit(1).minimumScaleFactor(0.75)
                }
            } else {
                Text(e.textoSinDatos).font(.system(size: 13, weight: .medium)).lineLimit(2)
            }
            if e.deHoy, let s = e.datos?.semana {
                HStack(spacing: 3) {
                    // (premium 236) los puntos, un poco más separados; (237) la cuenta, con la letra de las cifras
                    ForEach(Array(s.dias.enumerated()), id: \.offset) { _, d in punto(d.e).accessibilityHidden(true) }.padding(.trailing, 0.5)
                    Text("\(s.hechas) de \(s.total)").font(.cifra(13)).foregroundStyle(.secondary).padding(.leading, 3)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder private func punto(_ estado: String) -> some View {
        switch estado {
        case "hecho": Circle().fill(Color.primary).frame(width: 7, height: 7)
        // (belleza 137) hoy, con su punto dentro
        case "hoy": ZStack { Circle().strokeBorder(Color.primary, lineWidth: 1.6); Circle().fill(Color.primary).frame(width: 2.4, height: 2.4) }.frame(width: 8, height: 8)
        case "prog": Circle().strokeBorder(Color.primary.opacity(0.6), style: StrokeStyle(lineWidth: 1, dash: [1.5, 1.2])).frame(width: 7, height: 7)
        default: Circle().fill(Color.primary.opacity(0.25)).frame(width: 7, height: 7)
        }
    }
}
