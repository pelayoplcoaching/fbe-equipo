import WidgetKit
import SwiftUI

/// (Widgets) 1 · «Hoy»: la sesión de hoy. Pequeño: la sesión y «Empezar». Mediano: además lo que te falta. Grande: además
/// los ejercicios y la semana. En la pantalla bloqueada (rectangular): la sesión y cuántas llevas esta semana, sin ningún
/// dato de salud. Tocarlo abre la sesión.
struct HoyWidget: Widget {
    let kind = "fbe.hoy"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE()) { e in
            HoyVista(e: e).fondoFBE().siluetas(e)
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
    let e: EntradaFBE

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
                .foregroundStyle(Paleta.tinta(esquema))
                .lineLimit(lineas)
                .minimumScaleFactor(0.72)
            if hecha {
                Image(systemName: "checkmark.seal.fill").font(.system(size: tam * 0.72)).foregroundStyle(Paleta.verde).widgetAccentable()
            }
        }
        .contentTransition(.opacity)
    }

    /// Pequeño y mediano: si el título cabe en una línea, más grande; si no, en dos
    private var tituloAjustado: some View {
        ViewThatFits(in: .horizontal) {
            titulo(22, lineas: 1).fixedSize(horizontal: true, vertical: false)
            titulo(19)
        }
    }

    private func boton(ancho: Bool = false) -> some View {
        Pildora(texto: hecha ? "Hecha" : Textos.empezar, icono: hecha ? "checkmark" : "play.fill",
                color: hecha ? Paleta.verde : Paleta.oro, hondo: hecha ? Paleta.verdeHondo : Paleta.oroHondo, ancho: ancho)
    }

    /// El día de descanso no se queda vacío: una luna grande y tenue
    private var lunaDescanso: some View {
        Image(systemName: "moon.stars.fill")
            .font(.system(size: 62))
            .foregroundStyle(Paleta.lila.opacity(esquema == .dark ? 0.17 : 0.22))
            .offset(x: 6, y: 6)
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
            if let d = hoy.detalle { Text(d).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(2) }
            Spacer(minLength: 4)
            if !sinSesion { boton(ancho: true) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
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
            HStack(alignment: .firstTextBaseline) {
                Text(Textos.teFalta).font(.etiqueta(12)).foregroundStyle(Paleta.secundaria(esquema))
                Spacer(minLength: 2)
                Text("\(hechas) de \(lista.count)").font(.cifra(13)).foregroundStyle(Paleta.secundaria(esquema))
                    .contentTransition(.numericText(value: Double(hechas)))
            }
            Barra(valor: Double(hechas) / Double(max(lista.count, 1)), alto: 4)
            if pendientes.isEmpty {
                Spacer(minLength: 0)
                Label(Textos.todoHecho, systemImage: "checkmark.circle.fill").font(.system(size: 13, weight: .semibold)).foregroundStyle(Paleta.verdeTexto(esquema))
                Spacer(minLength: 0)
            } else {
                ForEach(pendientes.prefix(3)) { c in
                    HStack(spacing: 6) {
                        ZStack {
                            Circle().strokeBorder(colorCosa(c.id, esquema).opacity(0.9), lineWidth: 1.4)
                            Image(systemName: iconoCosa(c.id)).font(.system(size: 7.5, weight: .bold)).foregroundStyle(colorCosa(c.id, esquema))
                        }
                        .frame(width: 16, height: 16)
                        Text(c.txt).font(.system(size: 12.5, weight: .medium)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1)
                    }
                }
                Spacer(minLength: 0)
            }
        }
        .padding(.horizontal, 10).padding(.vertical, 8)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Paleta.ficha(esquema)))
        .invalidatableContent()
    }

    /// «55 min · 6 ejercicios» → fichas con su icono
    private var fichasDetalle: some View {
        HStack(spacing: 5) {
            ForEach(Array((hoy.detalle ?? "").components(separatedBy: " · ").filter { !$0.isEmpty }.prefix(3).enumerated()), id: \.offset) { _, p in
                Ficha(texto: p, icono: iconoDetalle(p))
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
            Cabecera(texto: hoy.dia.map { "Hoy · \($0)" } ?? "Hoy", icono: Iconos.hoy)
            HStack(alignment: .top, spacing: 10) {
                VStack(alignment: .leading, spacing: 5) {
                    titulo(22, lineas: 1)
                    if hoy.detalle != nil { fichasDetalle }
                    if let s = hoy.sub {
                        HStack(spacing: 4) {
                            Image(systemName: "calendar").font(.system(size: 10, weight: .semibold))
                            Text(s).font(.system(size: 12, weight: .medium)).lineLimit(1)
                        }
                        .foregroundStyle(Paleta.secundaria(esquema))
                    }
                }
                Spacer(minLength: 4)
                if !sinSesion { boton() }
            }
            if let ej = hoy.ejercicios, !ej.isEmpty {
                tarjetaEjercicios(ej)
            } else if sinSesion {
                HStack { Spacer(); lunaDescanso; Spacer() }
            }
            Spacer(minLength: 0)
            if let s = e.datos?.semana { tarjetaSemana(s) }
        }
    }

    /// Los ejercicios de hoy, numerados, con la pauta en su ficha
    private func tarjetaEjercicios(_ ej: [DatosWidgets.Ejercicio]) -> some View {
        VStack(spacing: 4) {
            ForEach(Array(ej.prefix(4).enumerated()), id: \.offset) { i, x in
                if i > 0 { Rectangle().fill(Paleta.linea(esquema)).frame(height: 0.5).padding(.leading, 26) }
                HStack(spacing: 8) {
                    numeroEjercicio(i)
                    Text(x.n).font(.system(size: 14, weight: .medium)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1)
                    Spacer(minLength: 4)
                    if let p = x.p {
                        Text(p).font(.cifra(14)).foregroundStyle(Paleta.tinta(esquema))
                            .padding(.horizontal, 7).padding(.vertical, 1)
                            .background(Capsule().fill(Paleta.ficha(esquema)))
                    }
                }
            }
            if ej.count > 4 {
                HStack {
                    Ficha(texto: "y \(ej.count - 4) más").padding(.leading, 26)
                    Spacer()
                }
            }
        }
        .padding(9)
        .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Paleta.ficha(esquema)))
    }

    /// El número de cada ejercicio: el primero en oro (por dónde empezar); con la sesión hecha, checks verdes
    @ViewBuilder private func numeroEjercicio(_ i: Int) -> some View {
        if hecha {
            Image(systemName: "checkmark.circle.fill").resizable().foregroundStyle(Paleta.verde).frame(width: 18, height: 18).widgetAccentable()
        } else if i == 0 {
            Text("1").font(.system(size: 10, weight: .heavy)).foregroundStyle(Paleta.noche)
                .frame(width: 18, height: 18).background(Circle().fill(Paleta.oro)).widgetAccentable()
        } else {
            Text("\(i + 1)").font(.system(size: 10, weight: .bold)).foregroundStyle(Paleta.secundaria(esquema))
                .frame(width: 18, height: 18).background(Circle().fill(Paleta.ficha(esquema)))
        }
    }

    /// La semana, en su tarjeta: cuántas llevas, la racha y los siete días
    private func tarjetaSemana(_ s: DatosWidgets.Semana) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Text("Tu semana").font(.etiqueta(12)).foregroundStyle(Paleta.secundaria(esquema))
                Spacer(minLength: 2)
                Text("\(s.hechas) de \(s.total)").font(.cifra(14)).foregroundStyle(Paleta.tinta(esquema))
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
                Text([t, h.detalle?.components(separatedBy: " · ").first].compactMap { $0 }.joined(separator: " · ")).font(.system(size: 15, weight: .semibold)).lineLimit(1)
            } else {
                Text(e.textoSinDatos).font(.system(size: 13, weight: .medium)).lineLimit(2)
            }
            if e.deHoy, let s = e.datos?.semana {
                HStack(spacing: 3) {
                    ForEach(Array(s.dias.enumerated()), id: \.offset) { _, d in punto(d.e) }
                    Text("\(s.hechas) de \(s.total)").font(.system(size: 12, weight: .medium)).foregroundStyle(.secondary).padding(.leading, 3)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder private func punto(_ estado: String) -> some View {
        switch estado {
        case "hecho": Circle().fill(Color.primary).frame(width: 7, height: 7)
        case "hoy": Circle().strokeBorder(Color.primary, lineWidth: 1.6).frame(width: 7, height: 7)
        case "prog": Circle().strokeBorder(Color.primary.opacity(0.6), style: StrokeStyle(lineWidth: 1, dash: [1.5, 1.2])).frame(width: 7, height: 7)
        default: Circle().fill(Color.primary.opacity(0.25)).frame(width: 7, height: 7)
        }
    }
}
