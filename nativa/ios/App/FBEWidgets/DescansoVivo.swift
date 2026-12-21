import WidgetKit
import SwiftUI
import ActivityKit
import AppIntents

/// (Widgets) 6 · El descanso en vivo: pantalla bloqueada, isla dinámica, Apple Watch y StandBy. La luna es el anillo de
/// la cuenta atrás; en los 10 últimos segundos pasa a oro. «+30 s» y «Saltar» corren en la app (Descanso.swift).
/// (Mejoras nativas, 11/12/2026) Y la sesión entera: entre descanso y descanso sigue ahí (modo «serie»), con el reloj de
/// la sesión, lo que toca y las series hechas (SesionBloqueada, al final).
/// Las piezas van aparte (AnilloLuna, IslaAnillo, IslaCuenta, IslaAbajo…) para poder pintarlas en nativa/capturas.
/// (Belleza Excelsior) El descanso ya ha acabado y la app aún no ha mandado lo siguiente (el sistema lo sabe por la
/// caducidad que le pone Descanso.swift): todo lo lila pasa a oro y la luna, a un check
private struct ClaveDescansoAcabado: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    var descansoAcabado: Bool {
        get { self[ClaveDescansoAcabado.self] }
        set { self[ClaveDescansoAcabado.self] = newValue }
    }
}

struct DescansoVivo: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: DescansoAtributos.self) { ctx in
            Group {
                if ctx.state.esHoy { HoyBloqueada(estado: ctx.state) }
                else if ctx.state.enSerie { SesionBloqueada(estado: ctx.state) } else { DescansoBloqueada(estado: ctx.state) }
            }
            // (excelsior 491) de descanso a serie (y al revés), la tarjeta se desenfoca y aparece la otra
            .id(ctx.state.enSerie)
            .transition(.blurReplace)
            .environment(\.descansoAcabado, ctx.isStale && !ctx.state.enSerie)
            // (premium 291) el fondo de la pantalla bloqueada, de la noche de la app (también en StandBy, a pantalla completa)
            .activityBackgroundTint(Paleta.nocheHonda.opacity(0.96))
            .activitySystemActionForegroundColor(Paleta.blanco)
            .widgetURL(Enlace.url(ctx.state.esHoy ? "empezar" : "sesion"))
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    if ctx.state.esHoy { IconoEtiqueta(nombre: "dumbbell.fill") }
                    else if ctx.state.enSerie { IslaSeries(estado: ctx.state) } else { IslaAnillo(estado: ctx.state).environment(\.descansoAcabado, ctx.isStale) }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if ctx.state.esHoy { EmptyView() }
                    else if ctx.state.enSerie { RelojSesion(estado: ctx.state, tam: 30).frame(maxWidth: 96, alignment: .trailing) } else { IslaCuenta(estado: ctx.state).environment(\.descansoAcabado, ctx.isStale) }
                }
                DynamicIslandExpandedRegion(.center) {
                    // (excelsior 576) si el nombre de la sesión es largo, baja debajo de la cámara en vez de cortarse con «…»
                    Group {
                        if ctx.state.enSerie || ctx.state.esHoy { EtiquetaSesion(nombre: ctx.state.sesion, logo: true) } else { EtiquetaDescanso(logo: true) }
                    }
                    .dynamicIsland(verticalPlacement: .belowIfTooWide)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    if ctx.state.esHoy { Link(destination: Enlace.url("empezar")) { Pildora(texto: Textos.empezar, icono: "play.fill") } }
                    else if ctx.state.enSerie { IslaAbajoSesion(estado: ctx.state) } else { IslaAbajo(estado: ctx.state).environment(\.descansoAcabado, ctx.isStale) }
                }
            } compactLeading: {
                if ctx.state.esHoy {
                    Image(systemName: "dumbbell.fill").font(.system(size: 12, weight: .bold)).foregroundStyle(Paleta.oro)
                } else if ctx.state.enSerie {
                    // (excelsior 493) en la isla compacta, durante la serie, el anillo de las series hechas (antes, solo unas pesas)
                    AnilloSeries(estado: ctx.state, icono: 7, fondo: false).frame(width: 20, height: 20)
                } else {
                    AnilloLuna(estado: ctx.state, luna: 7).frame(width: 20, height: 20).environment(\.descansoAcabado, ctx.isStale)
                }
            } compactTrailing: {
                if ctx.state.esHoy {
                    Image(systemName: "play.fill").font(.system(size: 11, weight: .bold)).foregroundStyle(Paleta.lavanda)
                } else if ctx.state.enSerie {
                    RelojSesion(estado: ctx.state, tam: 15, color: Paleta.lavanda).frame(maxWidth: 50)
                } else {
                    CuentaCompacta(estado: ctx.state).environment(\.descansoAcabado, ctx.isStale)
                }
            } minimal: {
                if ctx.state.esHoy {
                    Image(systemName: "dumbbell.fill").font(.system(size: 11, weight: .bold)).foregroundStyle(Paleta.oro)
                } else if ctx.state.enSerie {
                    // (excelsior 492) y en la mínima (cuando hay otra actividad en la isla), también: se ve cómo vas, no un logo
                    AnilloSeries(estado: ctx.state, icono: 7, fondo: false).frame(width: 20, height: 20)
                } else {
                    AnilloLuna(estado: ctx.state, luna: 7).frame(width: 20, height: 20).environment(\.descansoAcabado, ctx.isStale)
                }
            }
            .widgetURL(Enlace.url(ctx.state.esHoy ? "empezar" : "sesion"))
            // (excelsior 481) el filo de la isla, del color del momento: oro en la serie, lila descansando; (480) y, al acabar el
            // descanso, pasa a oro: se ve desde el rabillo del ojo
            .keylineTint(ctx.state.enSerie || ctx.isStale ? Paleta.oro : Paleta.lila)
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
    @Environment(\.descansoAcabado) private var acabado
    @Environment(\.isLuminanceReduced) private var tenue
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
            if acabado {
                // (excelsior 476) descanso acabado: el aro entero, en oro
                Circle().stroke(LinearGradient(colors: [Paleta.oro, Paleta.oroHondo], startPoint: .top, endPoint: .bottom), lineWidth: max(2.5, luna * 0.3))
                    .shadow(color: Paleta.oro.opacity(tenue ? 0 : 0.5), radius: 4)
            } else if enCaptura {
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
            // (premium 298) la luna, con su brillo; (excelsior 476) al acabar, la luna se convierte en un check de oro
            Image(systemName: acabado ? "checkmark" : "moon.fill").font(.system(size: luna, weight: acabado ? .heavy : .semibold))
                .contentTransition(.symbolEffect(.replace))
                // (excelsior 482) con la pantalla siempre encendida (atenuada), sin resplandores: se lee igual y no deslumbra
                .shadow(color: (acabado ? Paleta.oro : Paleta.lila).opacity(tenue ? 0 : 0.6), radius: luna * 0.25)
                .foregroundStyle(acabado ? AnyShapeStyle(LinearGradient(colors: [Paleta.oro, Paleta.oroHondo], startPoint: .top, endPoint: .bottom))
                                         : AnyShapeStyle(LinearGradient(colors: [Paleta.blanco, Paleta.lavanda, Paleta.lila], startPoint: .topLeading, endPoint: .bottomTrailing)))
        }
        // (excelsior 494) los anillos, las barras y los puntos son adorno para VoiceOver: lee el texto que llevan al lado
        .accessibilityHidden(true)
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
                // (excelsior 489) y la barra de series, igual
                .animation(.spring(response: 0.5, dampingFraction: 0.72), value: h)
            }
            .frame(height: 3)
            .accessibilityHidden(true)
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
    @Environment(\.descansoAcabado) private var acabado
    let estado: DescansoAtributos.ContentState
    var body: some View {
        Group {
            if acabado {
                // (excelsior 478) al acabar, la barra de abajo, entera y en oro
                Capsule().fill(LinearGradient(colors: [Paleta.oro, Paleta.oroHondo], startPoint: .leading, endPoint: .trailing))
            } else if enCaptura {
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
            // (premium 294) los puntos de la serie, un poco más separados; (excelsior 487) al avanzar, se encienden con un muelle
            HStack(spacing: 4) {
                // (belleza 200) las series hechas brillan; la que va, un punto más grande
                ForEach(0..<c.1, id: \.self) { k in
                    Circle().fill(k < c.0 ? Paleta.oro : Color.white.opacity(0.18))
                        .frame(width: k == c.0 - 1 ? 8 : 6, height: k == c.0 - 1 ? 8 : 6)
                        .shadow(color: k < c.0 ? Paleta.oro.opacity(0.5) : .clear, radius: 2)
                }
            }
            .animation(.spring(response: 0.4, dampingFraction: 0.65), value: c.0)
            .accessibilityHidden(true)
        }
    }
}

/// (14/12/2026) El halo de las cifras que corren, como capa aparte DETRÁS de la cifra (no encima de ella)
struct HaloCifra: View {
    var tam: CGFloat
    var color: Color
    @Environment(\.isLuminanceReduced) private var tenue
    var body: some View {
        Capsule().fill(color.opacity(tenue ? 0 : 0.30))
            .frame(width: tam * 1.9, height: tam * 0.8)
            .blur(radius: tam * 0.3)
            .accessibilityHidden(true)
    }
}

struct Cuenta: View {
    let estado: DescansoAtributos.ContentState
    var tam: CGFloat
    @Environment(\.descansoAcabado) private var acabado
    var body: some View {
        // (14/12/2026) LAS CIFRAS QUE CORREN (aquí, CuentaCompacta y RelojSesion): de UN color, sin degradado, sin sombra y
        // sin transición de contenido. Text(timerInterval:) y Text(_, style: .timer) los repinta el propio sistema segundo a
        // segundo, y con un efecto encima los pinta una vez y se quedan quietos en la pantalla bloqueada (Pelayo los vio en
        // «2:56» con la transición de excelsior 484 y en «2:00» con el degradado de belleza 189, mientras el anillo y la barra
        // seguían bajando). El halo va detrás, aparte (HaloCifra). No volver a ponerles nada de eso.
        Text(timerInterval: estado.inicio...estado.fin, countsDown: true)
            // (excelsior 477) al acabar, la cuenta («0:00») pasa a oro
            .font(.cifra(tam)).monospacedDigit().foregroundStyle(acabado ? Paleta.oro : Paleta.blanco)
            .multilineTextAlignment(.trailing)
            .background(alignment: .trailing) { HaloCifra(tam: tam, color: acabado ? Paleta.oro : Paleta.lila) }
            // (excelsior 495) VoiceOver sabe que cambia cada segundo
            .accessibilityAddTraits(.updatesFrequently)
    }
}

struct CuentaCompacta: View {
    let estado: DescansoAtributos.ContentState
    @Environment(\.descansoAcabado) private var acabado
    var body: some View {
        // (excelsior 479) en la isla compacta, al acabar, un check de oro en vez de «0:00»
        if acabado {
            Image(systemName: "checkmark").font(.system(size: 14, weight: .heavy)).foregroundStyle(Paleta.oro)
                .shadow(color: Paleta.oro.opacity(0.5), radius: 4).frame(maxWidth: 48)
        } else { cuenta }
    }
    private var cuenta: some View {
        Text(timerInterval: estado.inicio...estado.fin, countsDown: true)
            // (premium 290) la cuenta compacta, más grande: se lee de un vistazo
            // (14/12/2026) sin la sombra de oro de belleza 194: de un color y nada encima (ver Cuenta)
            .font(.cifra(17)).monospacedDigit().foregroundStyle(Paleta.oro).frame(maxWidth: 48)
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
            // (18/12/2026) al acabar, si ya trae la serie que viene, sus botones en vez de «+30 s» y «Saltar»
            BotonesDescanso(estado: estado)
            BarraDescanso(estado: estado).padding(.horizontal, 6)
        }
    }
}

/// «+30 s» y «Saltar», con relieve y del mismo alto
struct Botones: View {
    @Environment(\.isLuminanceReduced) private var tenue
    var body: some View {
        // (excelsior 483) con la pantalla atenuada, los botones bajan de tono: lo que manda es la cuenta atrás
        botones.opacity(tenue ? 0.55 : 1)
    }
    private var botones: some View {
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

/// (18/12/2026) Los botones del descanso: «+30 s» y «Saltar» mientras corre; al acabar, si ya trae la serie que viene (la
/// manda la sesión al empezar el descanso: FbeWidgets.descansoEmpezar), los de esa serie, «Hecha» o los cinco de RPE. El
/// sistema vuelve a pintar la tarjeta al caducar el descanso, así que salen aunque la app esté dormida (Pelayo: «en el
/// widget no sale el RPE»: con el móvil bloqueado, la tarjeta se quedaba en «+30 s» y «Saltar» hasta abrir la app)
struct BotonesDescanso: View {
    let estado: DescansoAtributos.ContentState
    @Environment(\.descansoAcabado) private var acabado
    var body: some View {
        if acabado, estado.marca != nil {
            if let r = estado.rpe { BotonesRPE(objetivo: r) } else { BotonHecha() }
        } else {
            Botones()
        }
    }
}

/// La pantalla bloqueada (y StandBy): siempre en oscuro, sobre la noche con la luz lila detrás del anillo
struct DescansoBloqueada: View {
    let estado: DescansoAtributos.ContentState
    @Environment(\.descansoAcabado) private var acabado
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
                            Ficha(texto: s, icono: "repeat", color: acabado ? Paleta.oro : Paleta.lila)
                            PuntosSerie(serie: s)
                        }
                        // (excelsior 486) la serie siguiente entra desde la derecha
                        .id(s)
                        .transition(.push(from: .trailing))
                    }
                    // (excelsior 485) y lo que toca ahora, desde abajo
                    if let a = lineaAhora(estado) { a.lineLimit(1).id(estado.ejercicio).transition(.push(from: .bottom)) }
                    // (18/12/2026) al acabar, si ya trae la serie que viene, sus botones en vez de «+30 s» y «Saltar»
                    BotonesDescanso(estado: estado).padding(.top, 4)
                }
            }
            BarraDescanso(estado: estado)
        }
        // (premium 295) el margen de 14 puntos de las notificaciones, y un poco más arriba y abajo
        .padding(.horizontal, 14).padding(.vertical, 15)
        .background(
            ZStack {
                LinearGradient(colors: [Paleta.noche, Paleta.nocheHonda], startPoint: .top, endPoint: .bottom)
                // (excelsior 478) al acabar, la luz de detrás del anillo pasa de lila a oro
                RadialGradient(colors: [(acabado ? Paleta.oro : Paleta.lila).opacity(0.28), .clear], center: UnitPoint(x: 0.12, y: 0.5), startRadius: 0, endRadius: 170)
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
        // (14/12/2026) el halo, detrás y aparte, en vez de la sombra encima: lo mismo que en Cuenta
        .background(alignment: .trailing) { if tam > 20 { HaloCifra(tam: tam, color: Paleta.lila) } }
    }
}

/// Las series hechas de la sesión, en un anillo (lo hecho en oro) con las pesas dentro
struct AnilloSeries: View {
    let estado: DescansoAtributos.ContentState
    var icono: CGFloat = 16
    /// Sin el disco de detrás (en la isla compacta)
    var fondo = true
    @Environment(\.isLuminanceReduced) private var tenue
    private var parte: Double {
        guard let h = estado.hechas, let t = estado.total, t > 0 else { return 0 }
        return min(1, max(0, Double(h) / Double(t)))
    }
    var body: some View {
        ZStack {
            if fondo { Circle().fill(Paleta.tarjeta) }
            Circle().stroke(Color.white.opacity(fondo ? 0.12 : 0.22), lineWidth: max(fondo ? 3 : 2.5, icono * 0.3))
            Circle().trim(from: 0, to: parte)
                .stroke(LinearGradient(colors: [Paleta.oro, Paleta.lila], startPoint: .top, endPoint: .bottom), style: StrokeStyle(lineWidth: max(fondo ? 3 : 2.5, icono * 0.3), lineCap: .round))
                .rotationEffect(.degrees(-90))
                // (belleza 196) el arco de las series, con su brillo de oro
                .shadow(color: Paleta.oro.opacity(tenue ? 0 : 0.45), radius: 3)
                // (excelsior 488) al apuntar una serie, el arco avanza con un muelle
                .animation(.spring(response: 0.5, dampingFraction: 0.72), value: parte)
            Image(systemName: "dumbbell.fill").font(.system(size: icono, weight: .semibold))
                .foregroundStyle(LinearGradient(colors: [Paleta.blanco, Paleta.lavanda], startPoint: .top, endPoint: .bottom))
        }
        .accessibilityHidden(true)
    }
}

/// «12 de 20 series»
func lineaSeries(_ e: DescansoAtributos.ContentState) -> Text? {
    guard let h = e.hechas, let t = e.total, t > 0 else { return nil }
    return Text("\(h)").font(.cifra(14)).foregroundStyle(Paleta.oro) + Text(" de \(t) series").font(.system(size: 13, weight: .medium)).foregroundStyle(Paleta.lavanda)
}

/// (excelsior 490) «12 de 20 series» con la cifra que rueda al cambiar
struct LineaSeries: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        if let l = lineaSeries(estado) { l.lineLimit(1).contentTransition(.numericText(value: Double(estado.hechas ?? 0))) }
    }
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
            if let a = lineaAhoraSesion(estado) { a.lineLimit(1).id(estado.ejercicio).transition(.push(from: .bottom)) }
            HStack(spacing: 8) {
                // (premium 299) en la isla, la serie también en oro
                if let s = estado.serie { Ficha(texto: s, icono: "repeat", color: Paleta.oro).id(s).transition(.push(from: .trailing)) }
                Spacer(minLength: 4)
                LineaSeries(estado: estado)
            }
            .padding(.horizontal, 6)
            BarraSeries(estado: estado).padding(.horizontal, 6)
            // (tanda de diciembre) «Hecha»: la serie, marcada desde la isla; (18/12/2026) con su RPE, si lo pide
            if estado.marca != nil {
                if let r = estado.rpe { BotonesRPE(objetivo: r).padding(.horizontal, 6) } else { BotonHecha().padding(.horizontal, 6) }
            }
        }
    }
}

/// (tanda de diciembre) «Hecha»: marca la serie que toca (con los kilos y las repeticiones de su fila) sin desbloquear; el
/// descanso empieza solo
struct BotonHecha: View {
    @Environment(\.isLuminanceReduced) private var tenue
    var body: some View {
        Button(intent: SerieHecha()) {
            Pildora(texto: "Hecha", icono: "checkmark", ancho: true, alto: 34)
        }
        .buttonStyle(EstiloPulsar())
        .opacity(tenue ? 0.55 : 1)
        .accessibilityLabel("Serie hecha")
    }
}

/// (18/12/2026) Si la serie pide RPE, en lugar de «Hecha»: cinco botones con el RPE pautado en medio, en oro (RPEBloqueo). Un
/// toque marca la serie con ese RPE (como «Hecha») y el descanso empieza solo, sin desbloquear
struct BotonesRPE: View {
    let objetivo: Double
    @Environment(\.isLuminanceReduced) private var tenue
    var body: some View {
        HStack(spacing: 5) {
            Text("RPE").font(.system(size: 11, weight: .heavy)).foregroundStyle(Paleta.lavanda).fixedSize()
                .accessibilityHidden(true)
            ForEach(RPEBloqueo.opciones(objetivo), id: \.self) { v in
                let pautado = v == RPEBloqueo.centro(objetivo)
                Button(intent: SerieHechaRPE(rpe: v)) {
                    Text(RPEBloqueo.texto(v)).font(.cifra(16))
                        .foregroundStyle(pautado ? Paleta.noche : Paleta.blanco)
                        .lineLimit(1).minimumScaleFactor(0.8)
                        .frame(maxWidth: .infinity).frame(height: 34)
                        .background(
                            Capsule().fill(LinearGradient(colors: pautado ? [Paleta.oro, Paleta.oroHondo] : [Paleta.tarjeta, Paleta.noche], startPoint: .top, endPoint: .bottom))
                                .overlay(Capsule().fill(LinearGradient(colors: [Color.white.opacity(pautado ? 0.22 : 0.12), .clear], startPoint: .top, endPoint: .center)))
                                .overlay(Capsule().strokeBorder(pautado ? Paleta.oro.opacity(0.6) : Paleta.lila.opacity(0.45), lineWidth: 1))
                        )
                        .shadow(color: pautado ? Paleta.oro.opacity(0.35) : .clear, radius: 6)
                }
                .buttonStyle(EstiloPulsar())
                .accessibilityLabel("Hecha con RPE \(RPEBloqueo.texto(v))" + (pautado ? ", el pautado" : ""))
            }
        }
        .opacity(tenue ? 0.55 : 1)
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
                // (excelsior 577) en la sesión, al cambiar de ejercicio, el nuevo entra desde abajo
                if let a = lineaAhoraSesion(estado) { a.lineLimit(1).id(estado.ejercicio).transition(.push(from: .bottom)) }
                if let s = estado.serie {
                    HStack(spacing: 7) {
                        // (premium 296) la serie, en su ficha de oro
                        Ficha(texto: s, icono: "repeat", color: Paleta.oro)
                        // (App Store, 15/12/2026) tras jugar a «La travesía» en el descanso, su etapa (con su huella) en lugar
                        // de los puntos de la serie, hasta la serie siguiente
                        if let et = estado.etapa {
                            Ficha(texto: et, icono: "pawprint.fill", color: Paleta.lila).lineLimit(1).minimumScaleFactor(0.8)
                        } else {
                            PuntosSerie(serie: s)
                        }
                    }
                    // (excelsior 578) y la serie que toca, desde la derecha (también en la isla)
                    .id(s)
                    .transition(.push(from: .trailing))
                }
                LineaSeries(estado: estado)
                BarraSeries(estado: estado).padding(.top, 2)
                // (tanda de diciembre) «Hecha», sin desbloquear; (18/12/2026) si la serie pide RPE, los cinco botones de RPE
                // (el mismo alto: la tarjeta no crece)
                if estado.marca != nil {
                    if let r = estado.rpe { BotonesRPE(objetivo: r).padding(.top, 4) } else { BotonHecha().padding(.top, 4) }
                }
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

/// (Nativas, 14/12/2026: 7) La sesión de hoy en la pantalla bloqueada, a la hora del recordatorio (la pone el servidor, sin
/// abrir la app): el nombre de la sesión y «Empezar», que abre la app y la empieza. Al empezar, pasa a la sesión en vivo.
struct HoyBloqueada: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        HStack(spacing: 14) {
            VStack(spacing: 8) {
                ZStack {
                    Circle().fill(LinearGradient(colors: [Paleta.oro.opacity(0.28), Paleta.oro.opacity(0.1)], startPoint: .top, endPoint: .bottom))
                    Circle().strokeBorder(Paleta.oro.opacity(0.45), lineWidth: 1)
                    Image(systemName: "dumbbell.fill").font(.system(size: 22, weight: .bold)).foregroundStyle(Paleta.oro)
                }
                .frame(width: 62, height: 62)
                .shadow(color: Paleta.oro.opacity(0.3), radius: 10)
                LogoFBE(tam: 14)
            }
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 4) {
                    IconoEtiqueta(nombre: "calendar")
                    Text("Hoy").font(.system(size: 14, weight: .bold))
                }
                .foregroundStyle(Paleta.lavanda)
                Text(estado.sesion?.isEmpty == false ? estado.sesion! : "Sesión").font(.system(size: 22, weight: .bold)).foregroundStyle(Paleta.blanco)
                    .lineLimit(2).minimumScaleFactor(0.8)
                Link(destination: Enlace.url("empezar")) { Pildora(texto: Textos.empezar, icono: "play.fill") }
            }
            Spacer(minLength: 0)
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

// MARK: - (1.0.10, F23) «Subiendo tu vídeo»

/// Mientras un vídeo grande se sube por detrás (App/Subidas.swift, SubidaVivo): cuánto va y, al acabar, si ha llegado. Tocarlo
/// abre la app. Solo el progreso: ni el nombre del archivo ni para quién es.
struct SubidaEnVivo: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: SubidaAtributos.self) { ctx in
            SubidaBloqueada(estado: ctx.state)
                .activityBackgroundTint(Paleta.nocheHonda.opacity(0.96))
                .activitySystemActionForegroundColor(Paleta.blanco)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Image(systemName: SubidaBloqueada.icono(ctx.state)).font(.system(size: 22, weight: .semibold)).foregroundStyle(SubidaBloqueada.color(ctx.state))
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if ctx.state.estado == "subiendo" { Text(SubidaBloqueada.porcentaje(ctx.state)).font(.cifra(20)).foregroundStyle(Paleta.blanco).monospacedDigit() }
                }
                DynamicIslandExpandedRegion(.center) {
                    Text(SubidaBloqueada.titulo(ctx.state)).font(.system(size: 15, weight: .bold)).foregroundStyle(Paleta.blanco).lineLimit(1)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    if ctx.state.estado == "subiendo" { ProgressView(value: ctx.state.p).tint(Paleta.lavanda) }
                    else { Text(SubidaBloqueada.texto(ctx.state)).font(.system(size: 13)).foregroundStyle(Paleta.lavanda).lineLimit(2) }
                }
            } compactLeading: {
                Image(systemName: SubidaBloqueada.icono(ctx.state)).font(.system(size: 12, weight: .bold)).foregroundStyle(SubidaBloqueada.color(ctx.state))
            } compactTrailing: {
                if ctx.state.estado == "subiendo" { Text(SubidaBloqueada.porcentaje(ctx.state)).font(.system(size: 12, weight: .bold)).foregroundStyle(Paleta.lavanda).monospacedDigit() }
                else { Image(systemName: ctx.state.estado == "hecha" ? "checkmark" : "exclamationmark").font(.system(size: 11, weight: .bold)).foregroundStyle(SubidaBloqueada.color(ctx.state)) }
            } minimal: {
                if ctx.state.estado == "subiendo" {
                    ProgressView(value: ctx.state.p) { Image(systemName: "arrow.up").font(.system(size: 9, weight: .bold)) }
                        .progressViewStyle(.circular).tint(Paleta.lavanda)
                } else {
                    Image(systemName: SubidaBloqueada.icono(ctx.state)).font(.system(size: 12, weight: .bold)).foregroundStyle(SubidaBloqueada.color(ctx.state))
                }
            }
        }
    }
}

struct SubidaBloqueada: View {
    let estado: SubidaAtributos.ContentState

    static func titulo(_ e: SubidaAtributos.ContentState) -> String {
        switch e.estado {
        case "hecha": return "Vídeo subido"
        case "fallo": return "No se ha podido subir"
        default: return e.n > 1 ? "Subiendo \(e.n) vídeos" : "Subiendo tu vídeo"
        }
    }
    static func texto(_ e: SubidaAtributos.ContentState) -> String {
        switch e.estado {
        case "hecha": return "Ya está en FBE Equipo."
        case "fallo": return "Abre FBE Equipo y se vuelve a intentar."
        default: return "Puedes bloquear el iPhone: sigue subiéndose."
        }
    }
    static func porcentaje(_ e: SubidaAtributos.ContentState) -> String { "\(Int((min(max(e.p, 0), 1) * 100).rounded(.down))) %" }
    static func icono(_ e: SubidaAtributos.ContentState) -> String {
        e.estado == "hecha" ? "checkmark.circle.fill" : e.estado == "fallo" ? "exclamationmark.triangle.fill" : "arrow.up.circle.fill"
    }
    static func color(_ e: SubidaAtributos.ContentState) -> Color { e.estado == "hecha" ? Paleta.verde : e.estado == "fallo" ? Paleta.coral : Paleta.lavanda }

    var body: some View {
        HStack(alignment: .center, spacing: 14) {
            Image(systemName: Self.icono(estado)).font(.system(size: 30, weight: .semibold)).foregroundStyle(Self.color(estado))
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 6) {
                HStack(alignment: .firstTextBaseline) {
                    Text(Self.titulo(estado)).font(.system(size: 16, weight: .bold)).foregroundStyle(Paleta.blanco).lineLimit(1)
                    Spacer(minLength: 8)
                    if estado.estado == "subiendo" { Text(Self.porcentaje(estado)).font(.cifra(18)).foregroundStyle(Paleta.blanco).monospacedDigit() }
                }
                if estado.estado == "subiendo" { ProgressView(value: estado.p).tint(Paleta.lavanda).accessibilityHidden(true) }
                Text(Self.texto(estado)).font(.system(size: 12)).foregroundStyle(Paleta.lavanda).lineLimit(2)
            }
        }
        .padding(16)
        .accessibilityElement(children: .combine)
    }
}
