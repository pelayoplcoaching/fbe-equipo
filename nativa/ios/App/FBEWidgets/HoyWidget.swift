import WidgetKit
import SwiftUI

/// (Widgets) 1 · «Hoy»: la sesión de hoy. Pequeño: la sesión y «Empezar». Mediano: además lo que te falta. Grande: además
/// los ejercicios y la semana. En la pantalla bloqueada (rectangular): la sesión y cuántas llevas esta semana, sin ningún
/// dato de salud. Tocarlo abre la sesión.
struct HoyWidget: Widget {
    let kind = "fbe.hoy"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE()) { e in
            HoyVista(e: e).fondoFBE()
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
                SinDatos(titulo: "Hoy", texto: e.textoSinDatos)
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

    private var titulo: some View {
        Text(hoy.titulo ?? "")
            .font(.system(size: familia == .systemSmall ? 20 : 22, weight: .bold))
            .foregroundStyle(Paleta.tinta(esquema))
            .lineLimit(2)
            .minimumScaleFactor(0.8)
    }

    private var boton: some View {
        HStack(spacing: 6) {
            Image(systemName: hecha ? "checkmark" : "play.fill").font(.system(size: 11, weight: .bold))
            Text(hecha ? "Hecha" : Textos.empezar).font(.etiqueta(13))
        }
        .foregroundStyle(Paleta.noche)
        .padding(.horizontal, 12).padding(.vertical, 7)
        .background(Capsule().fill(hecha ? Paleta.verde : Paleta.oro))
        .widgetAccentable()
    }

    /// Sin sesión (descanso, semana hecha o sin programa): la frase que manda la web
    private var sinSesion: Bool { !["entreno", "hecha"].contains(hoy.estado ?? "") }

    private var pequeno: some View {
        VStack(alignment: .leading, spacing: 4) {
            Cabecera(texto: "Hoy")
            Spacer(minLength: 0)
            titulo
            if let d = hoy.detalle { Text(d).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(2) }
            Spacer(minLength: 2)
            if !sinSesion { boton }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private var pendientes: [DatosWidgets.Cosa] { (e.datos?.falta ?? []).filter { !$0.hecho } }

    private var mediano: some View {
        HStack(alignment: .top, spacing: 14) {
            pequeno
            if !(e.datos?.falta ?? []).isEmpty {
                VStack(alignment: .leading, spacing: 6) {
                    Text(Textos.teFalta).font(.etiqueta(12)).foregroundStyle(Paleta.secundaria(esquema))
                    if pendientes.isEmpty {
                        Label(Textos.todoHecho, systemImage: "checkmark.circle.fill").font(.system(size: 13, weight: .semibold)).foregroundStyle(Paleta.verde)
                    } else {
                        ForEach(pendientes.prefix(4)) { c in
                            HStack(spacing: 6) {
                                Circle().strokeBorder(Paleta.lavanda, lineWidth: 1.5).frame(width: 12, height: 12)
                                Text(c.txt).font(.system(size: 13, weight: .medium)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1)
                            }
                        }
                    }
                    Spacer(minLength: 0)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
    }

    private var grande: some View {
        VStack(alignment: .leading, spacing: 10) {
            Cabecera(texto: hoy.dia.map { "Hoy · \($0)" } ?? "Hoy")
            HStack(alignment: .center) {
                VStack(alignment: .leading, spacing: 3) {
                    titulo
                    if let s = [hoy.detalle, hoy.sub].compactMap({ $0 }).first { Text(s).font(.system(size: 13, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1) }
                }
                Spacer()
                if !sinSesion { boton }
            }
            if let ej = hoy.ejercicios, !ej.isEmpty {
                VStack(spacing: 7) {
                    ForEach(Array(ej.prefix(3).enumerated()), id: \.offset) { _, x in
                        HStack {
                            Text(x.n).font(.system(size: 14, weight: .medium)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1)
                            Spacer()
                            if let p = x.p { Text(p).font(.cifra(15)).foregroundStyle(Paleta.secundaria(esquema)) }
                        }
                    }
                    if ej.count > 3 {
                        Text("y \(ej.count - 3) más").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.tenue).frame(maxWidth: .infinity, alignment: .leading)
                    }
                }
                .padding(10)
                .background(RoundedRectangle(cornerRadius: 12, style: .continuous).fill(Paleta.secundaria(esquema).opacity(0.10)))
            }
            Spacer(minLength: 0)
            if let s = e.datos?.semana {
                Text("Tu semana").font(.etiqueta(12)).foregroundStyle(Paleta.secundaria(esquema))
                TiraSemana(dias: s.dias)
            }
        }
    }

    /// Pantalla bloqueada: sin salud ni peso; la sesión y la semana
    private var bloqueada: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text("Hoy").font(.etiqueta(12)).widgetAccentable()
            if e.deHoy, let h = e.datos?.hoy, let t = h.titulo {
                Text([t, h.detalle?.components(separatedBy: " · ").first].compactMap { $0 }.joined(separator: " · ")).font(.system(size: 15, weight: .semibold)).lineLimit(1)
            } else {
                Text(e.textoSinDatos).font(.system(size: 13, weight: .medium)).lineLimit(2)
            }
            if e.deHoy, let s = e.datos?.semana {
                Text("\(s.hechas) de \(s.total) esta semana").font(.system(size: 12)).foregroundStyle(.secondary).lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
