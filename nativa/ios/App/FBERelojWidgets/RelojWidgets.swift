import SwiftUI
import WidgetKit

/// (Nativas, 14/12/2026: 6) Tu sesión en la esfera del Apple Watch y en el Smart Stack: la sesión de hoy y la semana, con lo
/// mismo que los widgets del iPhone (lo de hoy, que el iPhone le manda al reloj: AlmacenWidgets, en el llavero compartido
/// entre la app del reloj y esta extensión). Nada de salud ni peso. Se ponen al día al llegar datos nuevos del iPhone
/// (ConexionReloj recarga las líneas de tiempo) y a medianoche. En el Smart Stack, la sesión sube cuando hoy toca entrenar.
@main
struct FBERelojWidgets: WidgetBundle {
    var body: some Widget {
        HoyEsfera()
        SemanaEsfera()
    }
}

struct EntradaEsfera: TimelineEntry {
    let date: Date
    let datos: DatosWidgets?
    var relevance: TimelineEntryRelevance? {
        // (Smart Stack) hoy toca entrenar: arriba; hecha o descanso: abajo
        datos?.hoy?.estado == "entreno" ? TimelineEntryRelevance(score: 80) : TimelineEntryRelevance(score: 5)
    }
}

struct ProveedorEsfera: TimelineProvider {
    func placeholder(in context: Context) -> EntradaEsfera { EntradaEsfera(date: Date(), datos: nil) }
    func getSnapshot(in context: Context, completion: @escaping (EntradaEsfera) -> Void) {
        completion(EntradaEsfera(date: Date(), datos: AlmacenWidgets.datos()))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<EntradaEsfera>) -> Void) {
        let ahora = Date()
        let medianoche = FechaMadrid.proximaMedianoche(ahora)
        let entradas = [EntradaEsfera(date: ahora, datos: AlmacenWidgets.datos()),
                        EntradaEsfera(date: medianoche, datos: AlmacenWidgets.datos(FechaMadrid.dia(medianoche.addingTimeInterval(60))))]
        completion(Timeline(entries: entradas, policy: .after(medianoche.addingTimeInterval(60))))
    }
}

private enum ColorEsfera {
    static let oro = Color(red: 0xF2 / 255, green: 0xC2 / 255, blue: 0x30 / 255)
    static let lila = Color(red: 0xB4 / 255, green: 0x9C / 255, blue: 0xFF / 255)
}

/// La sesión de hoy: «Pierna A · 55 min» (o hecha, o descanso)
struct HoyEsfera: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "fbe.reloj.hoy", provider: ProveedorEsfera()) { e in
            VistaHoyEsfera(e: e).containerBackground(.fill.tertiary, for: .widget)
        }
        .configurationDisplayName("Sesión de hoy")
        .description("La sesión que te toca hoy.")
        .supportedFamilies([.accessoryRectangular, .accessoryCircular, .accessoryInline, .accessoryCorner])
    }
}

struct VistaHoyEsfera: View {
    let e: EntradaEsfera
    @Environment(\.widgetFamily) private var familia
    private var h: DatosWidgets.Hoy? { e.datos?.hoy }
    private var icono: String {
        switch h?.estado {
        case "hecha", "semana": return "checkmark"
        case "descanso": return "moon.zzz.fill"
        default: return "dumbbell.fill"
        }
    }
    var body: some View {
        switch familia {
        case .accessoryCircular:
            // (belleza de lo nuevo, 14/12/2026, noche) un aro alrededor: entero si ya está hecha, fino si toca
            ZStack {
                AccessoryWidgetBackground()
                Circle().inset(by: 3).stroke(ColorEsfera.oro.opacity(h?.estado == "hecha" ? 0.95 : 0.35), lineWidth: h?.estado == "hecha" ? 3 : 1.5)
                    .widgetAccentable()
                Image(systemName: icono).font(.system(size: 20, weight: .bold)).widgetAccentable()
            }
        case .accessoryInline:
            if let t = h?.titulo { Label(t, systemImage: icono) } else { Label("FBE Equipo", systemImage: "dumbbell.fill") }
        case .accessoryCorner:
            Image(systemName: icono).font(.system(size: 20, weight: .bold)).widgetAccentable()
                .widgetLabel { Text(h?.titulo ?? "FBE Equipo") }
        default:
            VStack(alignment: .leading, spacing: 1) {
                HStack(spacing: 4) {
                    Image(systemName: icono).font(.system(size: 11, weight: .bold)).foregroundStyle(ColorEsfera.oro).widgetAccentable()
                    Text(h?.dia ?? "Hoy").font(.system(size: 12, weight: .semibold)).foregroundStyle(.secondary).lineLimit(1)
                }
                Text(h?.titulo ?? "Abre la app").font(.system(size: 16, weight: .bold)).lineLimit(1).minimumScaleFactor(0.8)
                if let d = h?.detalle { Text(d).font(.system(size: 12)).foregroundStyle(.secondary).lineLimit(1) }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

/// La semana: las sesiones hechas de las que tocan
struct SemanaEsfera: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "fbe.reloj.semana", provider: ProveedorEsfera()) { e in
            VistaSemanaEsfera(e: e).containerBackground(.fill.tertiary, for: .widget)
        }
        .configurationDisplayName("Tu semana")
        .description("Las sesiones hechas esta semana.")
        .supportedFamilies([.accessoryCircular, .accessoryRectangular, .accessoryInline, .accessoryCorner])
    }
}

struct VistaSemanaEsfera: View {
    let e: EntradaEsfera
    @Environment(\.widgetFamily) private var familia
    private var s: DatosWidgets.Semana? { e.datos?.semana }
    var body: some View {
        let total = max(s?.total ?? 0, 0)
        let hechas = min(s?.hechas ?? 0, max(total, 1))
        switch familia {
        case .accessoryCircular:
            Gauge(value: Double(hechas), in: 0...Double(max(total, 1))) {
                Image(systemName: "calendar")
            } currentValueLabel: {
                Text("\(hechas)").font(.system(size: 18, weight: .bold, design: .rounded))
            }
            .gaugeStyle(.accessoryCircularCapacity)
            .tint(ColorEsfera.lila)
        case .accessoryInline:
            Text(total > 0 ? "\(hechas) de \(total) sesiones" : "Tu semana")
        case .accessoryCorner:
            Text("\(hechas)").font(.system(size: 20, weight: .bold, design: .rounded)).widgetAccentable()
                .widgetLabel { Gauge(value: Double(hechas), in: 0...Double(max(total, 1))) { EmptyView() }.tint(ColorEsfera.lila) }
        default:
            VStack(alignment: .leading, spacing: 3) {
                Text(total > 0 ? "\(hechas) de \(total) sesiones" : "Tu semana").font(.system(size: 15, weight: .bold)).lineLimit(1)
                if let dias = s?.dias, !dias.isEmpty {
                    HStack(spacing: 4) {
                        ForEach(Array(dias.prefix(7).enumerated()), id: \.offset) { _, d in
                            VStack(spacing: 1) {
                                // (belleza de lo nuevo) hecho, lleno de oro; hoy, con su aro; lo que toca, en lila; lo demás, apagado
                                ZStack {
                                    Circle()
                                        .fill(d.e == "hecho" ? ColorEsfera.oro : (d.e == "prog" ? ColorEsfera.lila.opacity(0.6) : Color.secondary.opacity(0.3)))
                                    if d.e == "hoy" { Circle().strokeBorder(ColorEsfera.lila, lineWidth: 2) }
                                }
                                .frame(width: 9, height: 9)
                                .widgetAccentable(d.e == "hecho")
                                Text(d.l).font(.system(size: 9, weight: .semibold)).foregroundStyle(.secondary)
                            }
                        }
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}
