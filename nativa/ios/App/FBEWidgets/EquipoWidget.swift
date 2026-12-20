import WidgetKit
import SwiftUI

/// (iPhone 1.0.9, 20/12/2026) «Tu equipo hoy» en la pantalla de inicio: quién del equipo ha dicho que entrena hoy (y a qué
/// hora), cómo va el reto del equipo en marcha y quién te ha animado esta semana (web: logica/widgets.js, piezaEquipo). Al
/// tocarlo, la app abre Equipo (fbeequipo://equipo). Solo nombres del equipo y recuentos de constancia: nada de salud ni de
/// kilos. Pequeño, mediano y en la pantalla bloqueada (rectangular y en línea). Lo de otro día no se enseña.
struct EquipoWidget: Widget {
    let kind = "fbe.equipo"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE(tipo: .equipo)) { e in
            EquipoVista(e: e).fondoFBE(tinte: Paleta.lila).siluetas(e)
        }
        .configurationDisplayName("Tu equipo hoy")
        .description("Quién del equipo entrena hoy, cómo va el reto y quién te ha animado.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
    }
}

struct EquipoVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE
    private var q: DatosWidgets.Equipo? { e.deHoy ? e.datos?.equipo : nil }
    static let icono = "person.3.fill"

    var body: some View {
        Group {
            if let q {
                switch familia {
                case .accessoryRectangular: rectangular(q)
                case .accessoryInline: Label(EquipoVista.linea(q), systemImage: EquipoVista.icono)
                case .systemSmall: pequeno(q)
                default: mediano(q)
                }
            } else {
                SinDatos(titulo: "Tu equipo hoy", icono: EquipoVista.icono, texto: e.esCoach ? Textos.modoAtleta : Textos.abreLaApp)
            }
        }
        .widgetURL(Enlace.url("equipo"))
    }

    // MARK: Los textos

    /// «3 entrenan hoy» / «1 entrena hoy»
    static func entrenan(_ n: Int) -> String { n == 1 ? "1 entrena hoy" : "\(n) entrenan hoy" }
    /// «Ana L., Rubén M. y 2 más» (con los nombres que hay y cuántos son en total)
    static func lista(_ nombres: [String], total: Int) -> String {
        let resto = max(0, total - nombres.count)
        if resto > 0 { return "\(nombres.joined(separator: ", ")) y \(resto) más" }
        if nombres.count <= 1 { return nombres.first ?? "" }
        return "\(nombres.dropLast().joined(separator: ", ")) y \(nombres.last ?? "")"
    }
    /// «Te han animado: Ana L. y Rubén M.»
    static func animos(_ q: DatosWidgets.Equipo) -> String? {
        guard let a = q.animos, !a.isEmpty else { return nil }
        return "Te han animado: \(lista(a, total: q.nAnimos ?? a.count))"
    }
    /// «45 de 60 sesiones»
    static func cifraReto(_ r: DatosWidgets.Equipo.Reto) -> String { "\(r.v) de \(r.m) \(r.u ?? "sesiones")" }
    /// Lo que cabe en una línea (pantalla bloqueada)
    static func linea(_ q: DatosWidgets.Equipo) -> String {
        if let n = q.nHoy, n > 0 { return entrenan(n) }
        if let r = q.reto { return "\(r.t): \(r.v)/\(r.m)" }
        if let n = q.nAnimos, n > 0 { return n == 1 ? "1 ánimo esta semana" : "\(n) ánimos esta semana" }
        return "Tu equipo"
    }

    // MARK: Las piezas

    /// Uno que entrena hoy: el nombre y, a la derecha, la hora (si la dijo)
    private func fila(_ p: DatosWidgets.Equipo.Persona) -> some View {
        HStack(spacing: 6) {
            Circle().fill(Paleta.oro).frame(width: 6, height: 6).accessibilityHidden(true)
            Text(p.n).font(.system(size: 13, weight: .semibold)).foregroundStyle(Paleta.tinta(esquema)).lineLimit(1)
            Spacer(minLength: 4)
            if let h = p.h { Text(h).font(.cifra(13)).foregroundStyle(Paleta.secundaria(esquema)) }
        }
        .accessibilityElement(children: .combine)
    }

    /// El reto: su título, la barra y lo que lleva
    private func reto(_ r: DatosWidgets.Equipo.Reto) -> some View {
        let k = r.m > 0 ? min(1, max(0, Double(r.v) / Double(r.m))) : 0
        return VStack(alignment: .leading, spacing: 3) {
            HStack(spacing: 4) {
                Image(systemName: k >= 1 ? "checkmark.seal.fill" : "flag.checkered").foregroundStyle(k >= 1 ? Paleta.verde : Paleta.oro)
                Text(r.t).lineLimit(1)
            }
            .font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.tinta(esquema))
            GeometryReader { g in
                ZStack(alignment: .leading) {
                    Capsule().fill(Paleta.terciaria(esquema).opacity(0.35))
                    Capsule().fill(LinearGradient(colors: [Paleta.lila, k >= 1 ? Paleta.verde : Paleta.oro], startPoint: .leading, endPoint: .trailing))
                        .frame(width: max(5, g.size.width * CGFloat(k)))
                }
            }
            .frame(height: 5)
            Text(EquipoVista.cifraReto(r)).font(.cifra(11)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1)
        }
        .accessibilityElement(children: .combine)
    }

    private func lineaAnimos(_ q: DatosWidgets.Equipo) -> some View {
        Group {
            if let t = EquipoVista.animos(q) {
                Label { Text(t).lineLimit(2) } icon: { Image(systemName: "hands.clap.fill").foregroundStyle(Paleta.oro) }
                    .font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.secundaria(esquema))
            }
        }
    }

    // MARK: Los tamaños

    private func pequeno(_ q: DatosWidgets.Equipo) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Cabecera(texto: "Tu equipo hoy", icono: EquipoVista.icono)
            Spacer(minLength: 0)
            if let n = q.nHoy, n > 0 {
                Text("\(n)").font(.cifra(30)).foregroundStyle(Paleta.tinta(esquema)).contentTransition(.numericText(value: Double(n)))
                Text(n == 1 ? "entrena hoy" : "entrenan hoy").font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.secundaria(esquema))
            }
            if let r = q.reto { reto(r) } else { lineaAnimos(q) }
        }
    }

    private func mediano(_ q: DatosWidgets.Equipo) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Cabecera(texto: "Tu equipo hoy", icono: EquipoVista.icono, derecha: q.nHoy.map { EquipoVista.entrenan($0) })
            HStack(alignment: .top, spacing: 12) {
                VStack(alignment: .leading, spacing: 3) {
                    if let gente = q.hoy, !gente.isEmpty {
                        ForEach(Array(gente.prefix(3).enumerated()), id: \.offset) { _, p in fila(p) }
                        if let n = q.nHoy, n > 3 { Text("y \(n - 3) más").font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.terciaria(esquema)) }
                    } else {
                        Text("Hoy, nadie ha dicho a qué hora entrena.").font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(2)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                if let r = q.reto { reto(r).frame(maxWidth: .infinity, alignment: .leading) }
            }
            Spacer(minLength: 0)
            lineaAnimos(q)
        }
    }

    private func rectangular(_ q: DatosWidgets.Equipo) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Label("Tu equipo", systemImage: EquipoVista.icono).font(.system(size: 12, weight: .bold)).widgetAccentable()
            Text(EquipoVista.linea(q)).font(.system(size: 14, weight: .semibold)).lineLimit(1)
            if let r = q.reto, (q.nHoy ?? 0) > 0 { Text("\(r.t): \(r.v)/\(r.m)").font(.system(size: 12)).lineLimit(1) }
            else if let t = EquipoVista.animos(q) { Text(t).font(.system(size: 12)).lineLimit(1) }
        }
    }
}
