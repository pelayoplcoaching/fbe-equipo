import WidgetKit
import SwiftUI

// MARK: - 7 · «Por revisar»

struct PorRevisarWidget: Widget {
    let kind = "fbe.porrevisar"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorCoach(tipo: .revisar)) { e in
            PorRevisarVista(e: e).fondoFBE(tinte: Paleta.oro).siluetas(e)
        }
        .configurationDisplayName("Por revisar")
        .description("Para el coach: sesiones, check-in y vídeos que esperan tu revisión.")
        // (remate de widgets) también en la pantalla bloqueada
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

struct PorRevisarVista: View {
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

    var body: some View {
        Group {
            switch familia {
            case .accessoryCircular: circular
            case .accessoryRectangular: rectangular
            case .accessoryInline: linea
            default:
                if !e.esCoach {
                    SinDatos(titulo: "Por revisar", icono: Iconos.revisar, texto: Textos.soloCoach)
                } else if let r = e.datos?.coach?.revisar, e.deHoy {
                    if familia == .systemSmall { pequeno(r) } else { mediano(r) }
                } else {
                    SinDatos(titulo: "Por revisar", icono: Iconos.revisar)
                }
            }
        }
        .widgetURL(Enlace.url("revisar"))
    }

    /// Lo de hoy, solo si es coach y los datos son de hoy
    private var hoy: DatosWidgets.Revisar? { e.esCoach && e.deHoy ? e.datos?.coach?.revisar : nil }

    /// (remate) Pantalla bloqueada, redondo: lo que queda por revisar (a cero, el sello)
    private var circular: some View {
        ZStack {
            AccessoryWidgetBackground()
            if let r = hoy, r.total == 0 {
                Image(systemName: "checkmark.seal.fill").font(.system(size: 22, weight: .semibold)).widgetAccentable()
            } else {
                VStack(spacing: -1) {
                    Image(systemName: Iconos.revisar).font(.system(size: 10, weight: .semibold)).widgetAccentable()
                    Text(hoy.map { "\($0.total)" } ?? "–").font(.cifra(22)).lineLimit(1).minimumScaleFactor(0.6)
                        .contentTransition(.numericText(value: Double(hoy?.total ?? 0)))
                }
            }
        }
    }

    /// (remate) Pantalla bloqueada, rectangular: cuánto queda y el reparto por tipo
    private var rectangular: some View {
        VStack(alignment: .leading, spacing: 2) {
            // (belleza 2 · 19) sin icono de adorno ni logo
            HStack(spacing: 4) {
                Text("Por revisar").font(.system(size: 12, weight: .semibold))
            }
            .widgetAccentable()
            if let r = hoy {
                if r.total == 0 {
                    Label(Textos.todoHecho, systemImage: "checkmark.seal.fill").font(.system(size: 15, weight: .semibold))
                } else {
                    Text("\(r.total)").font(.cifra(24)).contentTransition(.numericText(value: Double(r.total)))
                    Text(tipos(r).filter { $0.n > 0 }.map(\.corto).joined(separator: " · ")).font(.system(size: 12, weight: .medium)).lineLimit(1).minimumScaleFactor(0.8)
                }
            } else {
                Text(e.esCoach ? Textos.abreLaApp : Textos.soloCoach).font(.system(size: 13, weight: .medium)).lineLimit(2)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// (remate) En línea, sobre la hora: «9 por revisar»
    @ViewBuilder private var linea: some View {
        if let r = hoy, r.total > 0 {
            Label { Text("\(r.total) por revisar") } icon: { Image(systemName: Iconos.revisar) }
        } else if hoy != nil {
            Label { Text("Por revisar · \(Textos.todoHecho)") } icon: { Image(systemName: "checkmark.seal.fill") }
        } else {
            Label { Text("Por revisar") } icon: { Image(systemName: Iconos.revisar) }
        }
    }

    /// Los tres tipos, cada uno con su icono y su color (y el filtro de la bandeja que abre al tocarlo)
    private struct Tipo: Identifiable {
        let id: String
        let nombre: String
        let corto: String
        let icono: String
        let n: Int
        let color: Color
        let filtro: String
    }
    private func tipos(_ r: DatosWidgets.Revisar) -> [Tipo] {
        let s = r.sesiones ?? 0, c = r.checkin ?? 0, v = r.videos ?? 0
        return [
            Tipo(id: "s", nombre: "Sesiones", corto: s == 1 ? "1 sesión" : "\(s) sesiones", icono: "dumbbell.fill", n: s, color: Paleta.oro, filtro: "sesiones"),
            Tipo(id: "c", nombre: "Check-in", corto: "\(c) check-in", icono: "checklist", n: c, color: Paleta.celeste, filtro: "checkins"),
            Tipo(id: "v", nombre: "Vídeos de técnica", corto: v == 1 ? "1 vídeo" : "\(v) vídeos", icono: "video.fill", n: v, color: Paleta.coral, filtro: "videos"),
        ]
    }

    /// (remate de widgets) Cada tipo con algo, a la bandeja con su filtro; los que están a cero no abren nada distinto
    @ViewBuilder private func filaEnlace(_ t: Tipo) -> some View {
        if t.n > 0 {
            Link(destination: Enlace.url("ir/revisar/\(t.filtro)")) { fila(t).contentShape(Rectangle()) }
        } else {
            fila(t)
        }
    }

    /// La cifra grande, en degradado y con un halo suave
    private func numero(_ n: Int, _ tam: CGFloat) -> some View {
        // (premium 279) la cifra grande, como un titular
        Text("\(n)").font(.cifra(tam)).tracking(-0.5)
            .foregroundStyle(LinearGradient(colors: esquema == .dark ? [Paleta.blanco, Paleta.lavanda] : [Paleta.noche, Paleta.morado],
                                            startPoint: .top, endPoint: .bottom))
            .shadow(color: Paleta.lila.opacity(esquema == .dark ? 0.45 : 0.2), radius: 8)
            .contentTransition(.numericText(value: Double(n)))
    }

    /// Pequeño: la cifra, la barra del reparto y una línea por tipo (sin partir «check-in»)
    private func pequeno(_ r: DatosWidgets.Revisar) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Cabecera(texto: "Por revisar", icono: Iconos.revisar)
            Spacer(minLength: 0)
            if r.total == 0 {
                // (premium 300) el sello del pequeño, un punto mayor
                SelloHecho(tam: 26)
                Spacer(minLength: 0)
            } else {
                // (excelsior 474) en StandBy, la cifra de lo que queda por revisar más grande
                numero(r.total, enStandBy ? 46 : 38)
                reparto(r, alto: 4).padding(.bottom, 4)
                VStack(alignment: .leading, spacing: 2) {
                    ForEach(tipos(r).filter { $0.n > 0 }) { t in
                        HStack(spacing: 5) {
                            // (belleza 181) el icono de cada tipo, en su círculo de color
                            Image(systemName: t.icono).font(.system(size: 8, weight: .bold)).foregroundStyle(t.color)
                                .frame(width: 15, height: 15).background(Circle().fill(t.color.opacity(pleno ? 0.16 : 0)))
                            // (premium 280) la cifra de cada tipo, firme; el nombre, suave
                            Text(t.corto).font(.system(size: 11.5, weight: .medium)).monospacedDigit().foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1)
                        }
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    /// El reparto en una barra de tres colores
    private func reparto(_ r: DatosWidgets.Revisar, alto: CGFloat = 6) -> some View {
        let ts = tipos(r).filter { $0.n > 0 }
        let total = max(ts.reduce(0) { $0 + $1.n }, 1)
        return GeometryReader { g in
            HStack(spacing: 2) {
                ForEach(ts) { t in
                    // (belleza 177) cada tramo, con su brillo arriba
                    Capsule().fill(LinearGradient(colors: [t.color, t.color.opacity(0.75)], startPoint: .top, endPoint: .bottom))
                        .frame(width: max(alto, (g.size.width - CGFloat(ts.count - 1) * 2) * CGFloat(t.n) / CGFloat(total)))
                }
            }
        }
        .frame(height: alto)
        // (excelsior 458) al revisar algo, los tramos del reparto se recolocan con un muelle
        .animation(.spring(response: 0.45, dampingFraction: 0.75), value: total)
        .accessibilityHidden(true)
        // (belleza 178) sobre su pista
        .background(Capsule().fill(Paleta.ficha(esquema)).padding(-1.5))
        .widgetAccentable()
    }

    private func fila(_ t: Tipo) -> some View {
        HStack(spacing: 8) {
            // (belleza 180) la pastilla del icono, en degradado y con su canto
            ZStack {
                RoundedRectangle(cornerRadius: 7, style: .continuous).fill(LinearGradient(colors: [t.color.opacity(0.26), t.color.opacity(0.1)], startPoint: .top, endPoint: .bottom))
                RoundedRectangle(cornerRadius: 7, style: .continuous).strokeBorder(t.color.opacity(0.3), lineWidth: 0.6)
                // (premium 281) el icono, con su relieve
                Image(systemName: t.icono).font(.system(size: 10, weight: .bold)).symbolRenderingMode(.hierarchical).foregroundStyle(t.color)
            }
            .frame(width: 24, height: 24)
            // (premium 282) los tipos a cero, en el tono más suave
            Text(t.nombre).font(.system(size: 12.5, weight: .medium)).foregroundStyle(t.n > 0 ? Paleta.tinta(esquema) : Paleta.terciaria(esquema))
                .lineLimit(1).minimumScaleFactor(0.8)
            Spacer(minLength: 4)
            cuenta(t)
        }
        .opacity(t.n > 0 ? 1 : 0.6)
    }

    /// La cifra de cada tipo en una cápsula de su color (con los iconos tintados, con borde: si no, no se leería)
    @ViewBuilder private func cuenta(_ t: Tipo) -> some View {
        let txt = Text("\(t.n)").font(.cifra(15)).contentTransition(.numericText(value: Double(t.n)))
        if pleno {
            txt.foregroundStyle(t.n > 0 ? Paleta.noche : Paleta.secundaria(esquema))
                .padding(.horizontal, 8).padding(.vertical, 1)
                // (belleza 179) la cápsula de la cifra, en degradado
                .background(Capsule().fill(t.n > 0 ? AnyShapeStyle(LinearGradient(colors: [t.color, t.color.opacity(0.8)], startPoint: .top, endPoint: .bottom)) : AnyShapeStyle(Paleta.ficha(esquema))))
        } else {
            txt.padding(.horizontal, 8).padding(.vertical, 1)
                .background(Capsule().strokeBorder(lineWidth: 1.2))
        }
    }

    @ViewBuilder private func mediano(_ r: DatosWidgets.Revisar) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            // La cabecera a todo el ancho, con el logo a la derecha
            Cabecera(texto: "Por revisar", icono: Iconos.revisar)
            if r.total == 0 {
                // Nada que revisar: el sello solo, en medio (sin las tres filas a cero)
                Spacer(minLength: 0)
                HStack { Spacer(); SelloHecho(tam: 30); Spacer() }
                Spacer(minLength: 0)
            } else {
                HStack(alignment: .top, spacing: 12) {
                    VStack(alignment: .leading, spacing: 4) {
                        numero(r.total, 44)
                        reparto(r)
                        Spacer(minLength: 0)
                        if let h = r.semanalHechas, let t = r.semanalTotal, t > 0 {
                            // (remate) la revisión semanal abre su pestaña
                            Link(destination: Enlace.url("ir/revision")) {
                                VStack(alignment: .leading, spacing: 4) {
                                    // (premium 283) la revisión semanal, en el tono suave
                                    Text("Revisión semanal: \(h) de \(t)").font(.system(size: 11.5, weight: .medium)).monospacedDigit().foregroundStyle(Paleta.terciaria(esquema)).lineLimit(2)
                                    Barra(valor: Double(h) / Double(t), alto: 3)
                                }
                            }
                        }
                    }
                    // La columna de la cifra, estrecha: así caben «Vídeos de técnica» y su cifra a la derecha
                    .frame(width: 104, alignment: .topLeading)
                    .frame(maxHeight: .infinity, alignment: .topLeading)
                    // (belleza 182) la raya que separa, apagándose arriba y abajo
                    Rectangle().fill(LinearGradient(colors: [.clear, Paleta.linea(esquema), Paleta.linea(esquema), .clear], startPoint: .top, endPoint: .bottom)).frame(width: 1)
                    VStack(spacing: 7) {
                        ForEach(tipos(r)) { t in filaEnlace(t) }
                        Spacer(minLength: 0)
                    }
                    .frame(maxWidth: .infinity)
                }
            }
        }
    }
}

// MARK: - 8 · «A quién escribir»

struct EscribirWidget: Widget {
    let kind = "fbe.escribir"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorCoach(tipo: .escribir)) { e in
            EscribirVista(e: e).fondoFBE(tinte: Paleta.celeste).siluetas(e)
        }
        .configurationDisplayName("A quién escribir")
        .description("Para el coach: los atletas a los que conviene escribir hoy. Toca uno para abrir su chat.")
        // (remate de widgets) también pequeño: el primero de la lista
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct EscribirVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    @Environment(\.widgetRenderingMode) private var modoSistema
    @Environment(\.modoPrueba) private var modoPrueba
    private var pleno: Bool { (modoPrueba ?? modoSistema) == .fullColor }
    let e: EntradaFBE
    var body: some View {
        Group {
            if !e.esCoach {
                SinDatos(titulo: "A quién escribir", icono: Iconos.escribir, texto: Textos.soloCoach)
            } else if let l = e.datos?.coach?.escribir, e.deHoy, familia == .systemSmall {
                pequeno(l)
            } else if let l = e.datos?.coach?.escribir, e.deHoy {
                let gente = Array(l.prefix(3))
                VStack(alignment: .leading, spacing: gente.count < 3 ? 9 : 5) {
                    Cabecera(texto: "A quién escribir", icono: Iconos.escribir)
                    if gente.isEmpty {
                        Spacer(minLength: 0)
                        HStack { Spacer(); SelloHecho(tam: 28); Spacer() }
                    }
                    ForEach(Array(gente.enumerated()), id: \.offset) { i, p in
                        // (excelsior 459) cuando escribes a alguien, su fila se va hacia la izquierda y sube la siguiente
                        fila(p)
                            .id(p.id)
                            .transition(.asymmetric(insertion: .opacity, removal: .move(edge: .leading).combined(with: .opacity)))
                            .overlay(alignment: .bottom) {
                                // Una línea fina entre persona y persona
                                if i < gente.count - 1 {
                                    // (belleza 185) la línea, que se apaga hacia la derecha
                                    Rectangle().fill(LinearGradient(colors: [Paleta.linea(esquema), .clear], startPoint: .leading, endPoint: .trailing)).frame(height: 0.5).padding(.leading, 37)
                                        .offset(y: gente.count < 3 ? 5 : 3)
                                }
                            }
                    }
                    Spacer(minLength: 0)
                }
                .widgetURL(Enlace.url("atletas"))
            } else {
                SinDatos(titulo: "A quién escribir", icono: Iconos.escribir)
            }
        }
    }

    /// (remate) Pequeño: el primero de la lista, grande (toca y se abre su chat); cuántos más hay, arriba
    private func pequeno(_ l: [DatosWidgets.Persona]) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Cabecera(texto: "A quién escribir", icono: Iconos.escribir, logo: false)
            Spacer(minLength: 0)
            if let p = l.first {
                HStack(alignment: .center, spacing: 6) {
                    avatar(p)
                    Spacer(minLength: 0)
                    if l.count > 1 { Ficha(texto: "\(l.count - 1)", icono: "plus", color: Paleta.lila) }
                }
                VStack(alignment: .leading, spacing: 2) {
                    Text(p.nombre).font(.system(size: 16, weight: .bold)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1).minimumScaleFactor(0.8)
                    HStack(alignment: .top, spacing: 4) {
                        Image(systemName: iconoMotivo(p.motivo)).font(.system(size: 9, weight: .semibold)).symbolRenderingMode(.hierarchical).padding(.top, 2)
                        Text(p.motivo).font(.system(size: 11.5, weight: .medium)).lineLimit(2)
                    }
                    .foregroundStyle(colorMotivo(p.motivo))
                }
                .privacySensitive()
            } else {
                HStack { Spacer(minLength: 0); SelloHecho(tam: 24); Spacer(minLength: 0) }
                Spacer(minLength: 0)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetURL(l.first.map { Enlace.url("mensajes/\($0.id)") } ?? Enlace.url("atletas"))
    }

    /// Cada persona: su avatar (un color propio; aro de oro si es su cumpleaños), su nombre y, debajo, el motivo con su
    /// icono; a la derecha, el bocadillo que abre su chat. Con el iPhone bloqueado, el nombre y el motivo se ocultan.
    private func fila(_ p: DatosWidgets.Persona) -> some View {
        Link(destination: Enlace.url("mensajes/\(p.id)")) {
            HStack(spacing: 9) {
                avatar(p)
                VStack(alignment: .leading, spacing: 0) {
                    // (premium 284) el nombre, un punto más firme
                    Text(p.nombre).font(.system(size: 13.5, weight: .semibold)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1)
                    HStack(spacing: 4) {
                        // (premium 285) el icono del motivo, con su relieve
                        Image(systemName: iconoMotivo(p.motivo)).font(.system(size: 9, weight: .semibold)).symbolRenderingMode(.hierarchical)
                        Text(p.motivo).font(.system(size: 11.5, weight: .medium)).lineLimit(1)
                    }
                    .foregroundStyle(colorMotivo(p.motivo))
                }
                .privacySensitive()
                Spacer(minLength: 4)
                // (belleza 184) el bocadillo, en degradado lila y con su aro
                ZStack {
                    Circle().fill(LinearGradient(colors: [Paleta.lila.opacity(0.26), Paleta.lila.opacity(0.1)], startPoint: .top, endPoint: .bottom))
                    Circle().strokeBorder(Paleta.lila.opacity(0.3), lineWidth: 0.6)
                    // (premium 287) el bocadillo, con su relieve
                    Image(systemName: "bubble.left.fill").font(.system(size: 10)).symbolRenderingMode(.hierarchical).foregroundStyle(Paleta.lila)
                }
                .frame(width: 22, height: 22)
                .widgetAccentable()
            }
        }
    }

    private static let tonos: [Color] = [
        Paleta.morado,
        Color(red: 0x1E / 255, green: 0x9E / 255, blue: 0x92 / 255),
        Paleta.coralHondo,
        Paleta.celesteHondo,
        Paleta.verdeHondo,
    ]
    /// El mismo color siempre para la misma persona (por su id; no vale hashValue, que cambia cada vez)
    private func tono(_ id: String) -> Color {
        let n = id.unicodeScalars.reduce(0) { ($0 &* 31 &+ Int($1.value)) & 0xFFFF }
        return Self.tonos[n % Self.tonos.count]
    }

    /// El avatar: su color con un brillo arriba y un aro fino; con los iconos tintados, las iniciales recortadas
    @ViewBuilder private func avatar(_ p: DatosWidgets.Persona) -> some View {
        let c = tono(p.id)
        let cumple = p.motivo.lowercased().contains("cumple")
        let fondo = Circle().fill(LinearGradient(colors: [c.opacity(0.85), c], startPoint: .top, endPoint: .bottom))
        Group {
            // (1.0.10, belleza G 83) con su foto, si la app la ha dejado para los avisos (AlmacenWidgets.fotoAtleta); en el modo
            // tintado de la pantalla de inicio, las iniciales (una foto tintada no se reconoce)
            if pleno, let datos = AlmacenWidgets.fotoAtleta(p.id), let foto = UIImage(data: datos) {
                Image(uiImage: foto).resizable().scaledToFill()
                    .frame(width: 28, height: 28).clipShape(Circle())
                    .overlay(Circle().strokeBorder(Color.white.opacity(0.18), lineWidth: 0.5))
                    .accessibilityHidden(true)
            } else if pleno {
                // (premium 286) las iniciales, con aire entre letras y su sombra
                // (excelsior 471) las iniciales no se leen: el nombre va al lado
                Text(p.ini).font(.system(size: 11, weight: .bold)).tracking(0.4).foregroundStyle(Paleta.blanco).accessibilityHidden(true)
                    .shadow(color: Color.black.opacity(0.25), radius: 0.5, y: 0.5)
                    .frame(width: 28, height: 28)
                    .background(fondo.overlay(Circle().fill(LinearGradient(colors: [Color.white.opacity(0.28), .clear], startPoint: .top, endPoint: .center))))
                    .overlay(Circle().strokeBorder(Color.white.opacity(0.18), lineWidth: 0.5))
            } else {
                ZStack {
                    fondo
                    Text(p.ini).font(.system(size: 11, weight: .bold)).blendMode(.destinationOut)
                }
                .compositingGroup()
                .frame(width: 28, height: 28)
            }
        }
        // (belleza 183) un aro fino de su color; (186) el de cumpleaños, de oro y con su brillo
        .overlay(Circle().strokeBorder(cumple ? Paleta.oro : c.opacity(0.35), lineWidth: cumple ? 2 : 1).padding(-3))
        .shadow(color: cumple && pleno ? Paleta.oro.opacity(0.45) : .clear, radius: 4)
        .widgetAccentable()
    }

    private func iconoMotivo(_ motivo: String) -> String {
        let m = motivo.lowercased()
        if m.contains("cumple") { return "gift.fill" }
        if m.contains("récord") || m.contains("record") { return "trophy.fill" }
        if m.contains("molestia") || m.contains("dolor") { return "bandage.fill" }
        if m.contains("saludar") { return "hand.wave.fill" }
        if m.contains("día") || m.contains("semana") || m.contains("sin saber") { return "clock.fill" }
        if m.contains("check-in") { return "checklist" }
        return "bubble.left.fill"
    }

    private func colorMotivo(_ motivo: String) -> Color {
        let m = motivo.lowercased()
        if m.contains("molestia") || m.contains("dolor") { return Paleta.coralTexto(esquema) }
        if m.contains("cumple") || m.contains("récord") || m.contains("record") { return Paleta.hoy(esquema) }
        return Paleta.secundaria(esquema)
    }
}
