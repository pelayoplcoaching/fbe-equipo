import WidgetKit
import SwiftUI

// MARK: - 7 · «Por revisar»

struct PorRevisarWidget: Widget {
    let kind = "fbe.porrevisar"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorCoach()) { e in
            PorRevisarVista(e: e).fondoFBE()
        }
        .configurationDisplayName("Por revisar")
        .description("Para el coach: sesiones, check-in y vídeos que esperan tu revisión.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct PorRevisarVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE

    var body: some View {
        Group {
            if !e.esCoach {
                SinDatos(titulo: "Por revisar", icono: Iconos.revisar, texto: Textos.soloCoach)
            } else if let r = e.datos?.coach?.revisar, e.deHoy {
                if familia == .systemSmall { pequeno(r) } else { mediano(r) }
            } else {
                SinDatos(titulo: "Por revisar", icono: Iconos.revisar)
            }
        }
        .widgetURL(Enlace.url("revisar"))
    }

    /// Los tres tipos, cada uno con su icono y su color
    private struct Tipo: Identifiable {
        let id: String
        let nombre: String
        let corto: String
        let icono: String
        let n: Int
        let color: Color
    }
    private func tipos(_ r: DatosWidgets.Revisar) -> [Tipo] {
        let s = r.sesiones ?? 0, c = r.checkin ?? 0, v = r.videos ?? 0
        return [
            Tipo(id: "s", nombre: "Sesiones", corto: s == 1 ? "1 sesión" : "\(s) sesiones", icono: "dumbbell.fill", n: s, color: Paleta.oro),
            Tipo(id: "c", nombre: "Check-in", corto: "\(c) check-in", icono: "checklist", n: c, color: Paleta.celeste),
            Tipo(id: "v", nombre: "Vídeos de técnica", corto: v == 1 ? "1 vídeo" : "\(v) vídeos", icono: "video.fill", n: v, color: Paleta.coral),
        ]
    }

    private func numero(_ n: Int, _ tam: CGFloat) -> some View {
        Text("\(n)").font(.cifra(tam))
            .foregroundStyle(LinearGradient(colors: esquema == .dark ? [Paleta.blanco, Paleta.lavanda] : [Paleta.noche, Paleta.morado],
                                            startPoint: .top, endPoint: .bottom))
            .contentTransition(.numericText(value: Double(n)))
    }

    /// Pequeño: la cifra y, debajo, una línea por tipo (sin partir «check-in»)
    private func pequeno(_ r: DatosWidgets.Revisar) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Cabecera(texto: "Por revisar", icono: Iconos.revisar)
            Spacer(minLength: 0)
            if r.total == 0 {
                SelloHecho(tam: 24)
                Spacer(minLength: 0)
            } else {
                numero(r.total, 40)
                VStack(alignment: .leading, spacing: 2) {
                    ForEach(tipos(r).filter { $0.n > 0 }) { t in
                        HStack(spacing: 5) {
                            Image(systemName: t.icono).font(.system(size: 9, weight: .bold)).foregroundStyle(t.color).frame(width: 13)
                            Text(t.corto).font(.system(size: 11.5, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1)
                        }
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    /// El reparto en una barra de tres colores
    private func reparto(_ r: DatosWidgets.Revisar) -> some View {
        let ts = tipos(r).filter { $0.n > 0 }
        let total = max(ts.reduce(0) { $0 + $1.n }, 1)
        return GeometryReader { g in
            HStack(spacing: 2) {
                ForEach(ts) { t in
                    Capsule().fill(t.color)
                        .frame(width: max(4, (g.size.width - CGFloat(ts.count - 1) * 2) * CGFloat(t.n) / CGFloat(total)))
                }
            }
        }
        .frame(height: 6)
        .widgetAccentable()
    }

    private func fila(_ t: Tipo) -> some View {
        HStack(spacing: 8) {
            ZStack {
                RoundedRectangle(cornerRadius: 7, style: .continuous).fill(t.color.opacity(0.18))
                Image(systemName: t.icono).font(.system(size: 10, weight: .bold)).foregroundStyle(t.color)
            }
            .frame(width: 24, height: 24)
            Text(t.nombre).font(.system(size: 12.5, weight: .medium)).foregroundStyle(t.n > 0 ? Paleta.tinta(esquema) : Paleta.secundaria(esquema))
                .lineLimit(1).minimumScaleFactor(0.8)
            Spacer(minLength: 4)
            Text("\(t.n)").font(.cifra(15))
                .foregroundStyle(t.n > 0 ? Paleta.noche : Paleta.secundaria(esquema))
                .padding(.horizontal, 8).padding(.vertical, 1)
                .background(Capsule().fill(t.n > 0 ? t.color : Paleta.ficha(esquema)))
                .contentTransition(.numericText(value: Double(t.n)))
        }
        .opacity(t.n > 0 ? 1 : 0.6)
    }

    @ViewBuilder private func mediano(_ r: DatosWidgets.Revisar) -> some View {
        if r.total == 0 {
            // Nada que revisar: el sello solo, en medio (sin las tres filas a cero)
            VStack(alignment: .leading, spacing: 4) {
                Cabecera(texto: "Por revisar", icono: Iconos.revisar)
                Spacer(minLength: 0)
                HStack { Spacer(); SelloHecho(tam: 30); Spacer() }
                Spacer(minLength: 0)
            }
        } else {
            medianoConCifras(r)
        }
    }

    private func medianoConCifras(_ r: DatosWidgets.Revisar) -> some View {
        HStack(alignment: .top, spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Cabecera(texto: "Por revisar", icono: Iconos.revisar)
                if r.total == 0 {
                    Spacer(minLength: 0)
                    SelloHecho(tam: 26)
                    Spacer(minLength: 0)
                } else {
                    numero(r.total, 44)
                    reparto(r)
                    Spacer(minLength: 0)
                    if let h = r.semanalHechas, let t = r.semanalTotal, t > 0 {
                        Text("Revisión semanal: \(h) de \(t)").font(.system(size: 11.5, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(2)
                    }
                }
            }
            // La columna de la cifra, estrecha: así caben «Vídeos de técnica» y su cifra a la derecha
            .frame(width: 104, alignment: .topLeading)
            .frame(maxHeight: .infinity, alignment: .topLeading)
            Rectangle().fill(Paleta.linea(esquema)).frame(width: 1)
            VStack(spacing: 8) {
                Spacer(minLength: 0)
                ForEach(tipos(r)) { t in fila(t) }
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity)
        }
    }
}

// MARK: - 8 · «A quién escribir»

struct EscribirWidget: Widget {
    let kind = "fbe.escribir"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorCoach()) { e in
            EscribirVista(e: e).fondoFBE()
        }
        .configurationDisplayName("A quién escribir")
        .description("Para el coach: los atletas a los que conviene escribir hoy. Toca uno para abrir su chat.")
        .supportedFamilies([.systemMedium])
    }
}

struct EscribirVista: View {
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE
    var body: some View {
        Group {
            if !e.esCoach {
                SinDatos(titulo: "A quién escribir", icono: Iconos.escribir, texto: Textos.soloCoach)
            } else if let l = e.datos?.coach?.escribir, e.deHoy {
                VStack(alignment: .leading, spacing: 5) {
                    Cabecera(texto: "A quién escribir", icono: Iconos.escribir)
                    if l.isEmpty {
                        Spacer(minLength: 0)
                        HStack { Spacer(); SelloHecho(tam: 28); Spacer() }
                    }
                    ForEach(l.prefix(3)) { p in fila(p) }
                    Spacer(minLength: 0)
                }
                .widgetURL(Enlace.url("atletas"))
            } else {
                SinDatos(titulo: "A quién escribir", icono: Iconos.escribir)
            }
        }
    }

    /// Cada persona: su avatar (un color propio; aro de oro si es su cumpleaños), su nombre y, debajo, el motivo con su
    /// icono; a la derecha, el bocadillo que abre su chat
    private func fila(_ p: DatosWidgets.Persona) -> some View {
        Link(destination: Enlace.url("mensajes/\(p.id)")) {
            HStack(spacing: 9) {
                avatar(p)
                VStack(alignment: .leading, spacing: 0) {
                    Text(p.nombre).font(.system(size: 13, weight: .semibold)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1)
                    HStack(spacing: 4) {
                        Image(systemName: iconoMotivo(p.motivo)).font(.system(size: 9, weight: .semibold))
                        Text(p.motivo).font(.system(size: 11.5, weight: .medium)).lineLimit(1)
                    }
                    .foregroundStyle(colorMotivo(p.motivo))
                }
                Spacer(minLength: 4)
                Image(systemName: "bubble.left.fill").font(.system(size: 11)).foregroundStyle(Paleta.lila.opacity(0.75)).widgetAccentable()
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

    private func avatar(_ p: DatosWidgets.Persona) -> some View {
        let c = tono(p.id)
        let cumple = p.motivo.lowercased().contains("cumple")
        return Text(p.ini).font(.system(size: 11, weight: .bold)).foregroundStyle(Paleta.blanco)
            .frame(width: 28, height: 28)
            .background(Circle().fill(LinearGradient(colors: [c.opacity(0.85), c], startPoint: .top, endPoint: .bottom)))
            .overlay(Circle().strokeBorder(cumple ? Paleta.oro : Color.clear, lineWidth: 2).padding(-3))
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
