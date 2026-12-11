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
                SinDatos(titulo: "Por revisar", texto: Textos.soloCoach)
            } else if let r = e.datos?.coach?.revisar, e.deHoy {
                if familia == .systemSmall { pequeno(r) } else { mediano(r) }
            } else {
                SinDatos(titulo: "Por revisar")
            }
        }
        .widgetURL(Enlace.url("revisar"))
    }

    private func desglose(_ r: DatosWidgets.Revisar) -> String {
        var p: [String] = []
        if let n = r.sesiones, n > 0 { p.append(n == 1 ? "1 sesión" : "\(n) sesiones") }
        if let n = r.checkin, n > 0 { p.append("\(n) check-in") }
        if let n = r.videos, n > 0 { p.append(n == 1 ? "1 vídeo" : "\(n) vídeos") }
        return p.joined(separator: " · ")
    }

    private func pequeno(_ r: DatosWidgets.Revisar) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Cabecera(texto: "Por revisar")
            Spacer(minLength: 0)
            Text("\(r.total)").font(.cifra(44)).foregroundStyle(r.total > 0 ? Paleta.tinta(esquema) : Paleta.verde)
            Text(desglose(r)).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(2)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private func fila(_ t: String, _ n: Int?) -> some View {
        HStack {
            Text(t).font(.system(size: 13, weight: .medium)).foregroundStyle(Paleta.tinta(esquema))
            Spacer()
            Text("\(n ?? 0)").font(.cifra(17)).foregroundStyle((n ?? 0) > 0 ? Paleta.hoy(esquema) : Paleta.secundaria(esquema))
        }
    }

    private func mediano(_ r: DatosWidgets.Revisar) -> some View {
        HStack(alignment: .top, spacing: 16) {
            VStack(alignment: .leading, spacing: 2) {
                Cabecera(texto: "Por revisar")
                Spacer(minLength: 0)
                Text("\(r.total)").font(.cifra(44)).foregroundStyle(r.total > 0 ? Paleta.tinta(esquema) : Paleta.verde)
                if let h = r.semanalHechas, let t = r.semanalTotal, t > 0 {
                    Text("Revisión semanal: \(h) de \(t)").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1)
                }
            }
            VStack(spacing: 8) {
                fila("Sesiones", r.sesiones)
                fila("Check-in", r.checkin)
                fila("Vídeos de técnica", r.videos)
                Spacer(minLength: 0)
            }
            .padding(.top, 22)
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
                SinDatos(titulo: "A quién escribir", texto: Textos.soloCoach)
            } else if let l = e.datos?.coach?.escribir, e.deHoy {
                VStack(alignment: .leading, spacing: 7) {
                    Cabecera(texto: "A quién escribir")
                    if l.isEmpty {
                        Label(Textos.todoHecho, systemImage: "checkmark.circle.fill").font(.system(size: 13, weight: .semibold)).foregroundStyle(Paleta.verde)
                    }
                    ForEach(l.prefix(3)) { p in
                        Link(destination: Enlace.url("mensajes/\(p.id)")) {
                            HStack(spacing: 8) {
                                Text(p.ini).font(.system(size: 11, weight: .bold)).foregroundStyle(Paleta.blanco)
                                    .frame(width: 26, height: 26).background(Circle().fill(Paleta.morado)).widgetAccentable()
                                (Text(p.nombre).font(.system(size: 13, weight: .semibold)).foregroundColor(Paleta.tinta(esquema))
                                 + Text(" · \(p.motivo)").font(.system(size: 13)).foregroundColor(Paleta.secundaria(esquema)))
                                    .lineLimit(1)
                                Spacer(minLength: 0)
                            }
                        }
                    }
                    Spacer(minLength: 0)
                }
                .widgetURL(Enlace.url("atletas"))
            } else {
                SinDatos(titulo: "A quién escribir")
            }
        }
    }
}
