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
            // (premium 291) el fondo de la pantalla bloqueada, de la noche de la app (también en StandBy, a pantalla completa)
            .activityBackgroundTint(Paleta.nocheHonda.opacity(0.96))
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
                    PesasCompactas(tam: 13)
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
                    PesasCompactas(tam: 12)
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
            if fondo {
                Circle().fill(Paleta.tarjeta)
                // (belleza 187) un aro de luz muy fino por fuera
                Circle().strokeBorder(Paleta.lila.opacity(0.22), lineWidth: 1).padding(-4)
            }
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
            // (belleza 188) la luna, de lavanda a lila
            // (premium 298) la luna, con su brillo
            Image(systemName: "moon.fill").font(.system(size: luna, weight: .semibold))
                .shadow(color: Paleta.lila.opacity(0.6), radius: luna * 0.25)
                .foregroundStyle(LinearGradient(colors: [Paleta.blanco, Paleta.lavanda, Paleta.lila], startPoint: .topLeading, endPoint: .bottomTrailing))
        }
    }
}

/// (belleza 195) las pesas de la isla compacta, en degradado
struct PesasCompactas: View {
    var tam: CGFloat
    var body: some View {
        Image(systemName: "dumbbell.fill").font(.system(size: tam, weight: .bold))
            .foregroundStyle(LinearGradient(colors: [Paleta.lavanda, Paleta.lila], startPoint: .top, endPoint: .bottom))
            .shadow(color: Paleta.lila.opacity(0.5), radius: 3)
    }
}

/// (belleza 192) el icono de la etiqueta, en su pastilla
struct IconoEtiqueta: View {
    let nombre: String
    var body: some View {
        Image(systemName: nombre).font(.system(size: 10, weight: .bold))
            .frame(width: 18, height: 18)
            .background(RoundedRectangle(cornerRadius: 5, style: .continuous).fill(Paleta.lila.opacity(0.2)))
    }
}

/// (belleza 197) la barra fina de las series hechas de la sesión (oro a lila)
struct BarraSeries: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        if let h = estado.hechas, let t = estado.total, t > 0 {
            GeometryReader { g in
                ZStack(alignment: .leading) {
                    Capsule().fill(Color.white.opacity(0.10))
                    Capsule().fill(LinearGradient(colors: [Paleta.oro, Paleta.lila], startPoint: .leading, endPoint: .trailing))
                        .frame(width: max(3, g.size.width * min(1, CGFloat(h) / CGFloat(t))))
                        .shadow(color: Paleta.oro.opacity(0.4), radius: 3)
                }
            }
            .frame(height: 3)
        }
    }
}

struct EtiquetaDescanso: View {
    /// En la isla, el logo delante
    var logo = false
    var body: some View {
        HStack(spacing: 4) {
            if logo { LogoFBE(tam: 14).padding(.trailing, 2) }
            IconoEtiqueta(nombre: "timer")
            // (premium 288) «Descanso», con más peso (Apple pide letra media o más en la isla)
            Text("Descanso").font(.system(size: 14, weight: .bold))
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
                        // (belleza 198) la barra del descanso, con su brillo
                        Capsule().fill(LinearGradient(colors: [Paleta.lila, Paleta.morado], startPoint: .leading, endPoint: .trailing)).frame(width: g.size.width * 0.58)
                            .shadow(color: Paleta.lila.opacity(0.5), radius: 3)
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
            // (premium 294) los puntos de la serie, un poco más separados
            HStack(spacing: 4) {
                // (belleza 200) las series hechas brillan; la que va, un punto más grande
                ForEach(0..<c.1, id: \.self) { k in
                    Circle().fill(k < c.0 ? Paleta.oro : Color.white.opacity(0.18))
                        .frame(width: k == c.0 - 1 ? 8 : 6, height: k == c.0 - 1 ? 8 : 6)
                        .shadow(color: k < c.0 ? Paleta.oro.opacity(0.5) : .clear, radius: 2)
                }
            }
        }
    }
}

struct Cuenta: View {
    let estado: DescansoAtributos.ContentState
    var tam: CGFloat
    var body: some View {
        // (belleza 189) la cuenta atrás, de blanco a lavanda
        Text(timerInterval: estado.inicio...estado.fin, countsDown: true)
            .font(.cifra(tam)).monospacedDigit().foregroundStyle(LinearGradient(colors: [Paleta.blanco, Paleta.lavanda], startPoint: .top, endPoint: .bottom))
            .multilineTextAlignment(.trailing)
            .shadow(color: Paleta.lila.opacity(0.55), radius: 8)
    }
}

struct CuentaCompacta: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        Text(timerInterval: estado.inicio...estado.fin, countsDown: true)
            // (belleza 194) la cuenta de la isla compacta, con un halo de oro
            // (premium 290) la cuenta compacta, más grande: se lee de un vistazo
            .font(.cifra(17)).monospacedDigit().foregroundStyle(Paleta.oro).frame(maxWidth: 48)
            .shadow(color: Paleta.oro.opacity(0.45), radius: 4)
    }
}

struct IslaAnillo: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        AnilloLuna(estado: estado, luna: 14, fondo: true).frame(width: 48, height: 48).padding(.leading, 4)
            .shadow(color: Paleta.lila.opacity(0.4), radius: 8)
            // (premium 292) el anillo de la isla, pegado a la esquina como pide Apple (márgenes concéntricos)
            .padding(.top, 2)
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
                // (belleza 191) «+30 s», con un brillo arriba como el de «Saltar»
                // (premium 293) «+30 s», con las cifras de la app
                Text("+30 s").font(.cifra(17)).foregroundStyle(Paleta.blanco)
                    .frame(maxWidth: .infinity).frame(height: 34)
                    .background(Capsule().fill(LinearGradient(colors: [Paleta.tarjeta, Paleta.noche], startPoint: .top, endPoint: .bottom))
                        .overlay(Capsule().fill(LinearGradient(colors: [Color.white.opacity(0.14), .clear], startPoint: .top, endPoint: .center)))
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
                            // (premium 297) la serie del descanso, en su ficha lila
                            Ficha(texto: s, icono: "repeat", color: Paleta.lila)
                            PuntosSerie(serie: s)
                        }
                    }
                    if let a = lineaAhora(estado) { a.lineLimit(1) }
                    Botones().padding(.top, 4)
                }
            }
            BarraDescanso(estado: estado)
        }
        // (premium 295) el margen de 14 puntos de las notificaciones, y un poco más arriba y abajo
        .padding(.horizontal, 14).padding(.vertical, 15)
        .background(
            ZStack {
                LinearGradient(colors: [Paleta.noche, Paleta.nocheHonda], startPoint: .top, endPoint: .bottom)
                RadialGradient(colors: [Paleta.lila.opacity(0.28), .clear], center: UnitPoint(x: 0.12, y: 0.5), startRadius: 0, endRadius: 170)
                // (belleza 190) una luz de oro arriba a la derecha, sobre la cuenta atrás
                RadialGradient(colors: [Paleta.oro.opacity(0.10), .clear], center: .topTrailing, startRadius: 0, endRadius: 150)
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
            // (belleza 193) las pesas, en su pastilla
            IconoEtiqueta(nombre: "dumbbell.fill")
            // (premium 289) el nombre de la sesión, con más peso
            Text(nombre?.isEmpty == false ? nombre! : "Sesión").font(.system(size: 14, weight: .bold)).lineLimit(1)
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
                // (belleza 196) el arco de las series, con su brillo de oro
                .shadow(color: Paleta.oro.opacity(0.45), radius: 3)
            Image(systemName: "dumbbell.fill").font(.system(size: icono, weight: .semibold))
                .foregroundStyle(LinearGradient(colors: [Paleta.blanco, Paleta.lavanda], startPoint: .top, endPoint: .bottom))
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
                // (premium 299) en la isla, la serie también en oro
                if let s = estado.serie { Ficha(texto: s, icono: "repeat", color: Paleta.oro) }
                Spacer(minLength: 4)
                if let l = lineaSeries(estado) { l.lineLimit(1) }
            }
            .padding(.horizontal, 6)
            BarraSeries(estado: estado).padding(.horizontal, 6)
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
                        // (premium 296) la serie, en su ficha de oro
                        Ficha(texto: s, icono: "repeat", color: Paleta.oro)
                        PuntosSerie(serie: s)
                    }
                }
                if let l = lineaSeries(estado) { l.lineLimit(1) }
                BarraSeries(estado: estado).padding(.top, 2)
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
