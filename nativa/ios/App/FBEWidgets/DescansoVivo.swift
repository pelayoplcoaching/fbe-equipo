import WidgetKit
import SwiftUI
import ActivityKit
import AppIntents

/// (Widgets) 6 · El descanso en vivo: pantalla bloqueada, isla dinámica, Apple Watch y StandBy. La luna es el anillo de
/// la cuenta atrás; en los 10 últimos segundos pasa a oro. «+30 s» y «Saltar» corren en la app (Descanso.swift).
/// (Mejoras nativas, 11/12/2026) Y la sesión entera: entre descanso y descanso sigue ahí (modo «serie»), con el reloj de
/// la sesión, lo que toca y las series hechas (SesionBloqueada, al final).
/// Las piezas van aparte (AnilloLuna, IslaAnillo, IslaCuenta, IslaAbajo…) para poder pintarlas en nativa/capturas.
struct DescansoVivo: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: DescansoAtributos.self) { ctx in
            Group {
                if ctx.state.enSerie { SesionBloqueada(estado: ctx.state) } else { DescansoBloqueada(estado: ctx.state) }
            }
            .activityBackgroundTint(Paleta.nocheHonda)
            .activitySystemActionForegroundColor(Paleta.blanco)
            .widgetURL(Enlace.url("sesion"))
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    if ctx.state.enSerie { IslaSeries(estado: ctx.state) } else { IslaAnillo(estado: ctx.state) }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if ctx.state.enSerie { RelojSesion(estado: ctx.state, tam: 30).frame(maxWidth: 96, alignment: .trailing) } else { IslaCuenta(estado: ctx.state) }
                }
                DynamicIslandExpandedRegion(.center) {
                    if ctx.state.enSerie { EtiquetaSesion(nombre: ctx.state.sesion, logo: true) } else { EtiquetaDescanso(logo: true) }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    if ctx.state.enSerie { IslaAbajoSesion(estado: ctx.state) } else { IslaAbajo(estado: ctx.state) }
                }
            } compactLeading: {
                if ctx.state.enSerie {
                    Image(systemName: "dumbbell.fill").font(.system(size: 13, weight: .bold)).foregroundStyle(Paleta.lila)
                } else {
                    AnilloLuna(estado: ctx.state, luna: 7).frame(width: 20, height: 20)
                }
            } compactTrailing: {
                if ctx.state.enSerie {
                    RelojSesion(estado: ctx.state, tam: 15, color: Paleta.lavanda).frame(maxWidth: 50)
                } else {
                    CuentaCompacta(estado: ctx.state)
                }
            } minimal: {
                if ctx.state.enSerie {
                    Image(systemName: "dumbbell.fill").font(.system(size: 12, weight: .bold)).foregroundStyle(Paleta.lila)
                } else {
                    AnilloLuna(estado: ctx.state, luna: 7).frame(width: 20, height: 20)
                }
            }
            .widgetURL(Enlace.url("sesion"))
            .keylineTint(Paleta.lila)
        }
    }
}

/// «Ahora: Sentadilla · 80 kg × 6»: «Ahora» en oro, el ejercicio en negrita y lo demás en lavanda
func lineaAhora(_ e: DescansoAtributos.ContentState) -> Text? {
    let ej = (e.ejercicio?.isEmpty == false) ? e.ejercicio : nil
    let ah = (e.ahora?.isEmpty == false) ? e.ahora : nil
    guard ej != nil || ah != nil else { return nil }
    var t = Text("Ahora: ").font(.system(size: 13, weight: .semibold)).foregroundStyle(Paleta.oro)
    if let ej { t = t + Text(ej).font(.system(size: 14, weight: .bold)).foregroundStyle(Paleta.blanco) }
    if let ah { t = t + Text((ej != nil ? " · " : "") + ah).font(.system(size: 14, weight: .medium)).foregroundStyle(Paleta.lavanda) }
    return t
}

/// El anillo de la cuenta atrás (la «luna»): lila mientras corre, oro en los 10 últimos segundos, y la luna dentro.
/// En las capturas se dibuja quieto (el anillo de verdad lo mueve el sistema con el reloj).
struct AnilloLuna: View {
    @Environment(\.enCaptura) private var enCaptura
    let estado: DescansoAtributos.ContentState
    var luna: CGFloat = 16
    var fondo = false
    var body: some View {
        ZStack {
            if fondo { Circle().fill(Paleta.tarjeta) }
            if enCaptura {
                Circle().stroke(Paleta.lila.opacity(0.25), lineWidth: max(2.5, luna * 0.3))
                Circle().trim(from: 0, to: 0.58)
                    .stroke(Paleta.lila, style: StrokeStyle(lineWidth: max(2.5, luna * 0.3), lineCap: .round))
                    .rotationEffect(.degrees(-90))
            } else {
                ProgressView(timerInterval: estado.inicio...estado.fin, countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }
                    .progressViewStyle(.circular)
                    .tint(estado.fin.timeIntervalSinceNow <= 10 ? Paleta.oro : Paleta.lila)
            }
            Image(systemName: "moon.fill").font(.system(size: luna, weight: .semibold)).foregroundStyle(Paleta.lavanda)
        }
    }
}

struct EtiquetaDescanso: View {
    /// En la isla, el logo delante
    var logo = false
    var body: some View {
        HStack(spacing: 4) {
            if logo { LogoFBE(tam: 14).padding(.trailing, 2) }
            Image(systemName: "timer").font(.system(size: 11, weight: .bold))
            Text("Descanso").font(.etiqueta(13))
        }
        .foregroundStyle(Paleta.lavanda)
    }
}

/// La barra fina que se va vaciando con el descanso (la mueve el sistema; en las capturas, quieta)
struct BarraDescanso: View {
    @Environment(\.enCaptura) private var enCaptura
    let estado: DescansoAtributos.ContentState
    var body: some View {
        Group {
            if enCaptura {
                GeometryReader { g in
                    ZStack(alignment: .leading) {
                        Capsule().fill(Color.white.opacity(0.10))
                        Capsule().fill(LinearGradient(colors: [Paleta.lila, Paleta.morado], startPoint: .leading, endPoint: .trailing)).frame(width: g.size.width * 0.58)
                    }
                }
            } else {
                ProgressView(timerInterval: estado.inicio...estado.fin, countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }
                    .progressViewStyle(.linear)
                    .tint(Paleta.lila)
            }
        }
        .frame(height: 3)
    }
}

/// «Serie 3 de 4» en puntos: los hechos en oro y el resto tenues
struct PuntosSerie: View {
    let serie: String?
    private var cifras: (Int, Int)? {
        guard let s = serie else { return nil }
        let n = s.split(whereSeparator: { !$0.isNumber }).compactMap { Int($0) }
        guard n.count >= 2, n[1] > 0, n[1] <= 12, n[0] <= n[1] else { return nil }
        return (n[0], n[1])
    }
    var body: some View {
        if let c = cifras {
            HStack(spacing: 3) {
                ForEach(0..<c.1, id: \.self) { k in
                    Circle().fill(k < c.0 ? Paleta.oro : Color.white.opacity(0.18)).frame(width: 6, height: 6)
                }
            }
        }
    }
}

struct Cuenta: View {
    let estado: DescansoAtributos.ContentState
    var tam: CGFloat
    var body: some View {
        Text(timerInterval: estado.inicio...estado.fin, countsDown: true)
            .font(.cifra(tam)).monospacedDigit().foregroundStyle(Paleta.blanco)
            .multilineTextAlignment(.trailing)
            .shadow(color: Paleta.lila.opacity(0.55), radius: 8)
    }
}

struct CuentaCompacta: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        Text(timerInterval: estado.inicio...estado.fin, countsDown: true)
            .font(.cifra(15)).monospacedDigit().foregroundStyle(Paleta.oro).frame(maxWidth: 46)
    }
}

struct IslaAnillo: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        AnilloLuna(estado: estado, luna: 14, fondo: true).frame(width: 48, height: 48).padding(.leading, 4)
            .shadow(color: Paleta.lila.opacity(0.4), radius: 8)
    }
}

struct IslaCuenta: View {
    let estado: DescansoAtributos.ContentState
    var body: some View { Cuenta(estado: estado, tam: 34).frame(maxWidth: 96, alignment: .trailing) }
}

struct IslaAbajo: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        VStack(spacing: 8) {
            if let a = lineaAhora(estado) { a.lineLimit(1) }
            Botones()
            BarraDescanso(estado: estado).padding(.horizontal, 6)
        }
    }
}

/// «+30 s» y «Saltar», con relieve y del mismo alto
struct Botones: View {
    var body: some View {
        HStack(spacing: 10) {
            Button(intent: DescansoMas30()) {
                Text("+30 s").font(.etiqueta(14)).foregroundStyle(Paleta.blanco)
                    .frame(maxWidth: .infinity).frame(height: 34)
                    .background(Capsule().fill(LinearGradient(colors: [Paleta.tarjeta, Paleta.noche], startPoint: .top, endPoint: .bottom))
                        .overlay(Capsule().strokeBorder(Paleta.lila.opacity(0.45), lineWidth: 1)))
            }
            .buttonStyle(EstiloPulsar())
            Button(intent: DescansoSaltar()) {
                Pildora(texto: "Saltar", icono: "forward.end.fill", ancho: true, alto: 34)
            }
            .buttonStyle(EstiloPulsar())
        }
    }
}

/// La pantalla bloqueada (y StandBy): siempre en oscuro, sobre la noche con la luz lila detrás del anillo
struct DescansoBloqueada: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        VStack(spacing: 10) {
            HStack(spacing: 14) {
                // El anillo con la luna y, debajo, el logo
                VStack(spacing: 8) {
                    AnilloLuna(estado: estado, luna: 17, fondo: true)
                        .frame(width: 62, height: 62)
                        .shadow(color: Paleta.lila.opacity(0.4), radius: 10)
                    LogoFBE(tam: 14)
                }
                VStack(alignment: .leading, spacing: 4) {
                    HStack(alignment: .firstTextBaseline) {
                        EtiquetaDescanso()
                        Spacer()
                        Cuenta(estado: estado, tam: 34).frame(maxWidth: 104, alignment: .trailing)
                    }
                    if let s = estado.serie {
                        HStack(spacing: 7) {
                            Ficha(texto: s, icono: "repeat")
                            PuntosSerie(serie: s)
                        }
                    }
                    if let a = lineaAhora(estado) { a.lineLimit(1) }
                    Botones().padding(.top, 4)
                }
            }
            BarraDescanso(estado: estado)
        }
        .padding(14)
        .background(
            ZStack {
                LinearGradient(colors: [Paleta.noche, Paleta.nocheHonda], startPoint: .top, endPoint: .bottom)
                RadialGradient(colors: [Paleta.lila.opacity(0.28), .clear], center: UnitPoint(x: 0.12, y: 0.5), startRadius: 0, endRadius: 170)
            }
        )
        .environment(\.colorScheme, .dark)
    }
}

// MARK: (mejoras nativas, 11/12/2026) la sesión entera en vivo, entre descanso y descanso

/// «Pierna A» con las pesas delante (y, en la isla, el logo)
struct EtiquetaSesion: View {
    let nombre: String?
    var logo = false
    var body: some View {
        HStack(spacing: 4) {
            if logo { LogoFBE(tam: 14).padding(.trailing, 2) }
            Image(systemName: "dumbbell.fill").font(.system(size: 11, weight: .bold))
            Text(nombre?.isEmpty == false ? nombre! : "Sesión").font(.etiqueta(13)).lineLimit(1)
        }
        .foregroundStyle(Paleta.lavanda)
    }
}

/// El reloj de la sesión, hacia arriba desde que empezó (en las capturas, quieto)
struct RelojSesion: View {
    @Environment(\.enCaptura) private var enCaptura
    let estado: DescansoAtributos.ContentState
    var tam: CGFloat
    var color: Color = Paleta.blanco
    var body: some View {
        Group {
            if enCaptura { Text("24:10") } else { Text(estado.inicio, style: .timer) }
        }
        .font(.cifra(tam)).monospacedDigit().foregroundStyle(color)
        .multilineTextAlignment(.trailing)
        .shadow(color: Paleta.lila.opacity(tam > 20 ? 0.5 : 0), radius: 8)
    }
}

/// Las series hechas de la sesión, en un anillo (lo hecho en oro) con las pesas dentro
struct AnilloSeries: View {
    let estado: DescansoAtributos.ContentState
    var icono: CGFloat = 16
    private var parte: Double {
        guard let h = estado.hechas, let t = estado.total, t > 0 else { return 0 }
        return min(1, max(0, Double(h) / Double(t)))
    }
    var body: some View {
        ZStack {
            Circle().fill(Paleta.tarjeta)
            Circle().stroke(Color.white.opacity(0.12), lineWidth: max(3, icono * 0.3))
            Circle().trim(from: 0, to: parte)
                .stroke(LinearGradient(colors: [Paleta.oro, Paleta.lila], startPoint: .top, endPoint: .bottom), style: StrokeStyle(lineWidth: max(3, icono * 0.3), lineCap: .round))
                .rotationEffect(.degrees(-90))
            Image(systemName: "dumbbell.fill").font(.system(size: icono, weight: .semibold)).foregroundStyle(Paleta.lavanda)
        }
    }
}

/// «12 de 20 series»
func lineaSeries(_ e: DescansoAtributos.ContentState) -> Text? {
    guard let h = e.hechas, let t = e.total, t > 0 else { return nil }
    return Text("\(h)").font(.cifra(14)).foregroundStyle(Paleta.oro) + Text(" de \(t) series").font(.system(size: 13, weight: .medium)).foregroundStyle(Paleta.lavanda)
}

/// «Ahora: Sentadilla» (lo que toca después del descanso)
func lineaAhoraSesion(_ e: DescansoAtributos.ContentState) -> Text? {
    guard let ej = e.ejercicio, !ej.isEmpty else { return nil }
    return Text("Ahora: ").font(.system(size: 13, weight: .semibold)).foregroundStyle(Paleta.oro) + Text(ej).font(.system(size: 14, weight: .bold)).foregroundStyle(Paleta.blanco)
}

struct IslaSeries: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        AnilloSeries(estado: estado, icono: 15).frame(width: 48, height: 48).padding(.leading, 4)
            .shadow(color: Paleta.lila.opacity(0.4), radius: 8)
    }
}

struct IslaAbajoSesion: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        VStack(spacing: 6) {
            if let a = lineaAhoraSesion(estado) { a.lineLimit(1) }
            HStack(spacing: 8) {
                if let s = estado.serie { Ficha(texto: s, icono: "repeat") }
                Spacer(minLength: 4)
                if let l = lineaSeries(estado) { l.lineLimit(1) }
            }
            .padding(.horizontal, 6)
        }
    }
}

/// La pantalla bloqueada durante la sesión: el anillo de series, el nombre y el reloj, lo que toca y la serie
struct SesionBloqueada: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        HStack(spacing: 14) {
            VStack(spacing: 8) {
                AnilloSeries(estado: estado, icono: 18)
                    .frame(width: 62, height: 62)
                    .shadow(color: Paleta.lila.opacity(0.4), radius: 10)
                LogoFBE(tam: 14)
            }
            VStack(alignment: .leading, spacing: 5) {
                HStack(alignment: .firstTextBaseline) {
                    EtiquetaSesion(nombre: estado.sesion)
                    Spacer()
                    RelojSesion(estado: estado, tam: 30).frame(maxWidth: 110, alignment: .trailing)
                }
                if let a = lineaAhoraSesion(estado) { a.lineLimit(1) }
                if let s = estado.serie {
                    HStack(spacing: 7) {
                        Ficha(texto: s, icono: "repeat")
                        PuntosSerie(serie: s)
                    }
                }
                if let l = lineaSeries(estado) { l.lineLimit(1) }
            }
        }
        .padding(14)
        .background(
            ZStack {
                LinearGradient(colors: [Paleta.noche, Paleta.nocheHonda], startPoint: .top, endPoint: .bottom)
                RadialGradient(colors: [Paleta.oro.opacity(0.16), .clear], center: UnitPoint(x: 0.12, y: 0.5), startRadius: 0, endRadius: 170)
            }
        )
        .environment(\.colorScheme, .dark)
    }
}
