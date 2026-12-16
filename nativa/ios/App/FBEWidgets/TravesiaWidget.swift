import WidgetKit
import SwiftUI

/// (App Store, 15/12/2026) «Tu travesía»: el juego de los descansos en la pantalla de inicio. El lobo, lo que lleva
/// (km y estrellas), lo de esta semana, el tramo de su ruta hasta el siguiente sitio y el reto del día. Al tocarlo, la app
/// abre «Tu travesía» (fbeequipo://travesia). Pequeño, mediano y en la pantalla bloqueada (rectangular y en línea).
struct TravesiaWidget: Widget {
    let kind = "fbe.travesia"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ProveedorFBE(tipo: .travesia)) { e in
            TravesiaVista(e: e).fondoFBE(tinte: Paleta.lila).siluetas(e)
        }
        .configurationDisplayName("Tu travesía")
        .description("Lo que lleva tu lobo en el juego de los descansos y el reto de hoy.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
    }
}

struct TravesiaVista: View {
    @Environment(\.widgetFamily) private var familiaSistema
    @Environment(\.familiaPrueba) private var familiaPrueba
    private var familia: WidgetFamily { familiaPrueba ?? familiaSistema }
    @Environment(\.colorScheme) private var esquema
    let e: EntradaFBE
    private var t: DatosWidgets.Travesia? { e.datos?.travesia }

    var body: some View {
        Group {
            if let t {
                switch familia {
                case .accessoryRectangular: rectangular(t)
                case .accessoryInline: Label("\(TravesiaVista.km(t.km)) · \(TravesiaVista.km(t.semana ?? 0)) esta semana", systemImage: "pawprint.fill")
                case .systemSmall: pequeno(t)
                default: mediano(t)
                }
            } else {
                SinDatos(titulo: "Tu travesía", icono: "pawprint.fill", texto: e.esCoach ? Textos.modoAtleta : "Juega en un descanso y tu lobo saldrá aquí.")
            }
        }
        .widgetURL(Enlace.url("travesia"))
    }

    /// «12,4 km» (o «850 m» por debajo de un kilómetro)
    static func km(_ x: Double) -> String {
        if x < 1 { return "\(Int((x * 1000).rounded())) m" }
        let f = NumberFormatter(); f.locale = Locale(identifier: "es_ES"); f.maximumFractionDigits = 1; f.minimumFractionDigits = x < 100 ? 1 : 0
        return "\(f.string(from: NSNumber(value: x)) ?? String(x)) km"
    }

    private func cifra(_ t: DatosWidgets.Travesia, tam: CGFloat) -> some View {
        Text(TravesiaVista.km(t.km)).font(.cifra(tam))
            .foregroundStyle(LinearGradient(colors: esquema == .dark ? [Paleta.blanco, Paleta.lila] : [Paleta.noche, Paleta.morado], startPoint: .top, endPoint: .bottom))
            .minimumScaleFactor(0.6).lineLimit(1)
            .contentTransition(.numericText(value: t.km))
    }

    /// El tramo de la ruta: del último sitio al siguiente, con el lobo donde va
    private func tramo(_ t: DatosWidgets.Travesia) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            GeometryReader { g in
                let k = CGFloat(min(1, max(0, t.tramo ?? 0)))
                ZStack(alignment: .leading) {
                    Capsule().fill(Paleta.terciaria(esquema).opacity(0.35)).frame(height: 5)
                    Capsule().fill(LinearGradient(colors: [Paleta.lila, Paleta.oro], startPoint: .leading, endPoint: .trailing)).frame(width: max(5, g.size.width * k), height: 5)
                    Image(systemName: "pawprint.fill").font(.system(size: 11, weight: .bold)).foregroundStyle(Paleta.oro)
                        .offset(x: max(0, min(g.size.width - 12, g.size.width * k - 6)), y: -9)
                }
                .frame(maxHeight: .infinity, alignment: .center)
            }
            .frame(height: 18)
            if let hacia = t.hacia {
                HStack(spacing: 4) {
                    if let desde = t.desde { Text(desde).lineLimit(1) }
                    Spacer(minLength: 4)
                    Text("\(hacia) · \(TravesiaVista.km(t.faltan ?? 0))").lineLimit(1)
                }
                .font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.secundaria(esquema))
            }
        }
    }

    private func reto(_ t: DatosWidgets.Travesia) -> some View {
        Group {
            if let r = t.reto {
                HStack(spacing: 5) {
                    Image(systemName: t.retoHecho == true ? "checkmark.seal.fill" : "star.fill").foregroundStyle(t.retoHecho == true ? Paleta.verde : Paleta.oro)
                    Text(t.retoHecho == true ? "Reto de hoy, cumplido" : r).lineLimit(1)
                    if t.retoHecho != true, let v = t.retoValor, let m = t.retoMeta, m > 0 { Text("\(v)/\(m)").font(.cifra(11)).foregroundStyle(Paleta.terciaria(esquema)) }
                }
                .font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.tinta(esquema))
            }
        }
    }

    private func pequeno(_ t: DatosWidgets.Travesia) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Cabecera(texto: "Tu travesía", icono: "pawprint.fill")
            Spacer(minLength: 0)
            cifra(t, tam: 30)
            if let s = t.semana, s > 0 { Text("\(TravesiaVista.km(s)) esta semana").font(.system(size: 11, weight: .semibold)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1) }
            if t.hacia != nil { tramo(t) } else { reto(t) }
        }
    }

    private func mediano(_ t: DatosWidgets.Travesia) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Cabecera(texto: "Tu travesía", icono: "pawprint.fill", derecha: t.ruta)
            HStack(alignment: .firstTextBaseline, spacing: 10) {
                cifra(t, tam: 34)
                VStack(alignment: .leading, spacing: 1) {
                    if let s = t.semana, s > 0 { Text("\(TravesiaVista.km(s)) esta semana").lineLimit(1) }
                    if let e = t.estrellas, e > 0 { Text("\(e) \(e == 1 ? "estrella" : "estrellas")").lineLimit(1) }
                }
                .font(.system(size: 12, weight: .semibold)).foregroundStyle(Paleta.secundaria(esquema))
            }
            Spacer(minLength: 0)
            if t.hacia != nil { tramo(t) }
            reto(t)
        }
    }

    private func rectangular(_ t: DatosWidgets.Travesia) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Label("Tu travesía", systemImage: "pawprint.fill").font(.system(size: 12, weight: .bold)).widgetAccentable()
            Text(TravesiaVista.km(t.km)).font(.cifra(20)).lineLimit(1)
            if let hacia = t.hacia { Text("A \(TravesiaVista.km(t.faltan ?? 0)) de \(hacia)").font(.system(size: 12)).lineLimit(1) }
        }
    }
}
