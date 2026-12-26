import SwiftUI
import WatchKit

/// (Apple Watch) Las pantallas del reloj.
/// (Belleza 2 · reloj, 16/12/2026; visto bueno de Pelayo a las 21:35: «adelante con todos y tu recomendación») Como el
/// Entreno de Apple y las apps de fuerza punteras: fondo negro con la luz del color del momento arriba, una cosa por
/// pantalla, una cifra grande por pantalla con la letra redondeada del reloj, sin tarjetas apiladas, y la sesión en páginas
/// a los lados (los ejercicios a la izquierda, la serie en el centro, el pulso a la derecha). Solo diseño: ni textos nuevos
/// ni cambios en lo que hace (lo que se manda al iPhone, la corona, el RPE, los toques y el pulso, igual).
enum ColorReloj {
    // (1) los mismos colores que los widgets (Paleta, FBEWidgets/Estilo.swift)
    static let noche = Color(red: 0x1E / 255, green: 0x15 / 255, blue: 0x48 / 255)
    static let nocheHonda = Color(red: 0x14 / 255, green: 0x0E / 255, blue: 0x33 / 255)
    static let tarjeta = Color(red: 0x2B / 255, green: 0x20 / 255, blue: 0x70 / 255)
    static let morado = Color(red: 0x54 / 255, green: 0x38 / 255, blue: 0xD8 / 255)
    static let lila = Color(red: 0xA0 / 255, green: 0x8C / 255, blue: 0xFF / 255)
    static let lavanda = Color(red: 0xB9 / 255, green: 0xB2 / 255, blue: 0xD6 / 255)
    static let oro = Color(red: 0xF2 / 255, green: 0xC2 / 255, blue: 0x30 / 255)
    static let oroHondo = Color(red: 0xE3 / 255, green: 0x9E / 255, blue: 0x12 / 255)
    static let verde = Color(red: 0x3D / 255, green: 0xC2 / 255, blue: 0x7B / 255)
    static let verdeHondo = Color(red: 0x1E / 255, green: 0x9A / 255, blue: 0x5A / 255)
    static let turquesa = Color(red: 0x3F / 255, green: 0xD1 / 255, blue: 0xC2 / 255)
    static let coral = Color(red: 0xFF / 255, green: 0x8A / 255, blue: 0x7A / 255)
    static let coralHondo = Color(red: 0xE0 / 255, green: 0x5A / 255, blue: 0x48 / 255)
    /// (belleza 2) el cristal de los botones sobre el negro, como los del sistema
    static let cristal = Color.white.opacity(0.15)
    static let linea = Color.white.opacity(0.12)
}

extension Font {
    // (belleza 2 · 8) las cifras, con la letra redondeada del reloj (como el Entreno de Apple) y del mismo ancho: la cuenta
    // atrás y las series no bailan
    static func cifraReloj(_ tam: CGFloat) -> Font {
        .system(size: tam, weight: tam >= 28 ? .semibold : .bold, design: .rounded).monospacedDigit()
    }
}

/// (belleza 2 · 1) El fondo de cada pantalla: negro, con la luz del color del momento arriba (oro en la serie, lila en el
/// descanso, verde con la sesión hecha). Con la muñeca bajada (pantalla siempre encendida), negro del todo.
struct FondoReloj: View {
    var tinte: Color? = nil
    @Environment(\.isLuminanceReduced) private var tenue
    var body: some View {
        if tenue { Color.black.ignoresSafeArea() } else { luces }
    }
    private var luces: some View {
        let c = tinte ?? ColorReloj.morado
        return ZStack {
            Color.black
            RadialGradient(colors: [c.opacity(0.36), c.opacity(0.09), .clear], center: UnitPoint(x: 0.5, y: -0.18), startRadius: 0, endRadius: 210)
        }
        .ignoresSafeArea()
    }
}

struct InicioReloj: View {
    @EnvironmentObject var conexion: ConexionReloj
    @EnvironmentObject var entreno: EntrenoReloj

    var body: some View {
        NavigationStack {
            Group {
                if let v = conexion.vivo {
                    SesionReloj(vivo: v)
                        .transition(.opacity.combined(with: .move(edge: .bottom)))
                } else {
                    HoyReloj()
                        .transition(.opacity)
                }
            }
            // (5) al empezar o acabar la sesión en el iPhone, el paso de una pantalla a otra es suave
            .animation(.smooth(duration: 0.35), value: conexion.vivo == nil)
        }
        // (39) el color de la app en el reloj (lo que se toca, el indicador de desplazamiento), lila
        .tint(ColorReloj.lila)
    }
}

// MARK: - Hoy

/// Lo de hoy: la sesión con sus ejercicios y la semana (lo mismo que los widgets).
/// (belleza 2 · 2 y 7) Sin el título «FBE Equipo» grande y sin recuadros: la sesión a lo ancho, los ejercicios en una lista
/// limpia y la semana en siete puntos grandes.
struct HoyReloj: View {
    @EnvironmentObject var conexion: ConexionReloj
    @EnvironmentObject var entreno: EntrenoReloj

    var body: some View {
        let d = conexion.datos
        let h = d?.fecha == FechaMadrid.dia() ? d?.hoy : nil
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                if let h, let titulo = h.titulo {
                    // (belleza 2 · 9) con la sesión hecha, el cierre: el check grande en verde
                    if h.estado == "hecha" { CierreHoy(h: h, titulo: titulo) } else { CabeceraHoy(h: h, titulo: titulo) }
                    if let ejercicios = h.ejercicios, !ejercicios.isEmpty {
                        VStack(alignment: .leading, spacing: 0) {
                            TituloSeccion(texto: "Ejercicios", icono: "list.number")
                                .padding(.bottom, 2)
                            ForEach(Array(ejercicios.enumerated()), id: \.offset) { i, e in
                                if i > 0 { Raya() }
                                FilaEjercicio(numero: i + 1, e: e, hecha: h.estado == "hecha", resalte: i == 0)
                            }
                        }
                    }
                    if let s = d?.semana, s.total > 0 {
                        VStack(alignment: .leading, spacing: 6) {
                            TituloSeccion(texto: "Tu semana", icono: "calendar")
                            SemanaReloj(s: s)
                        }
                    }
                } else {
                    VacioHoy()
                }
                // (iPhone 1.0.9) los ánimos de la semana y quién del equipo entrena hoy (lo de hoy, o nada)
                if d?.fecha == FechaMadrid.dia(), let q = d?.equipo { EquipoReloj(q: q) }
                // (1.0.10, F27) los mensajes del chat, si se han encendido en el iPhone
                if !conexion.mensajes.isEmpty { EntradaMensajes() }
                VStack(alignment: .leading, spacing: 8) {
                    BotonEntreno()
                    // (7) la nota de abajo, discreta y con su icono
                    Label("Al empezar la sesión en el iPhone, el reloj se abre solo y mide tu pulso.", systemImage: "applewatch.radiowaves.left.and.right")
                        .font(.caption2).foregroundStyle(ColorReloj.lavanda.opacity(0.8))
                        .labelStyle(NotaReloj())
                }
            }
            .padding(.horizontal, 4)
            .padding(.bottom, 6)
        }
        .containerBackground(for: .navigation) { FondoReloj(tinte: tinteHoy(h)) }
    }

    /// La luz de arriba: oro si toca entrenar, verde con la sesión hecha, lila el día de descanso
    private func tinteHoy(_ h: DatosWidgets.Hoy?) -> Color {
        switch h?.estado {
        case "hecha", "semana": return ColorReloj.verde
        case "descanso", "sin": return ColorReloj.lila
        case .some: return ColorReloj.oro
        default: return ColorReloj.morado
        }
    }
}

/// (iPhone 1.0.9, 20/12/2026) Tu equipo, en el reloj: quién te ha animado esta semana, quién entrena hoy (con su hora) y cómo
/// va el reto del equipo (el mismo JSON de los widgets: DatosWidgets.equipo). Solo nombres del equipo y recuentos.
struct EquipoReloj: View {
    let q: DatosWidgets.Equipo
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            TituloSeccion(texto: "Tu equipo", icono: "person.3.fill")
            if let a = q.animos, !a.isEmpty {
                Label {
                    Text("Te han animado: \(EquipoReloj.lista(a, total: q.nAnimos ?? a.count))")
                        .font(.system(size: 14, weight: .semibold)).foregroundStyle(.white)
                        .fixedSize(horizontal: false, vertical: true)
                } icon: {
                    Image(systemName: "hands.clap.fill").foregroundStyle(ColorReloj.oro)
                }
            }
            if let gente = q.hoy, !gente.isEmpty {
                VStack(alignment: .leading, spacing: 2) {
                    Text((q.nHoy ?? gente.count) == 1 ? "Entrena hoy" : "Entrenan hoy").font(.system(size: 12, weight: .semibold)).foregroundStyle(ColorReloj.lavanda)
                    ForEach(Array(gente.prefix(3).enumerated()), id: \.offset) { _, p in
                        HStack(spacing: 4) {
                            Text(p.n).font(.system(size: 14, weight: .medium)).foregroundStyle(.white).lineLimit(1)
                            Spacer(minLength: 2)
                            if let h = p.h { Text(h).font(.cifraReloj(14)).foregroundStyle(ColorReloj.lavanda) }
                        }
                    }
                    if let n = q.nHoy, n > 3 { Text("y \(n - 3) más").font(.system(size: 12)).foregroundStyle(ColorReloj.lavanda.opacity(0.8)) }
                }
            }
            if let r = q.reto {
                VStack(alignment: .leading, spacing: 3) {
                    Text(r.t).font(.system(size: 13, weight: .semibold)).foregroundStyle(.white).lineLimit(1)
                    ProgressView(value: Double(min(r.v, r.m)), total: Double(max(r.m, 1)))
                        .tint(r.v >= r.m ? ColorReloj.verde : ColorReloj.oro)
                    Text("\(r.v) de \(r.m) \(r.u ?? "sesiones")").font(.cifraReloj(12)).foregroundStyle(ColorReloj.lavanda)
                }
                .accessibilityElement(children: .combine)
            }
        }
    }

    /// «Ana L., Rubén M. y 2 más»
    static func lista(_ nombres: [String], total: Int) -> String {
        let resto = max(0, total - nombres.count)
        if resto > 0 { return "\(nombres.joined(separator: ", ")) y \(resto) más" }
        if nombres.count <= 1 { return nombres.first ?? "" }
        return "\(nombres.dropLast().joined(separator: ", ")) y \(nombres.last ?? "")"
    }
}

/// Una raya fina entre filas
struct Raya: View {
    var body: some View { Rectangle().fill(ColorReloj.linea).frame(height: 0.5) }
}

/// Sin datos de hoy: el icono y el texto
struct VacioHoy: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Image(systemName: "arrow.up.forward.app.fill").font(.system(size: 22, weight: .semibold)).symbolRenderingMode(.hierarchical)
                .foregroundStyle(ColorReloj.lila)
                .accessibilityHidden(true)
            Text("Abre FBE Equipo en el iPhone para ver aquí tu sesión de hoy.")
                .font(.system(size: 15, weight: .medium)).foregroundStyle(.white.opacity(0.9))
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(.top, 4)
    }
}

/// (8) El título de cada bloque: icono y texto en lila, pequeño
struct TituloSeccion: View {
    let texto: String
    let icono: String
    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: icono).font(.system(size: 10, weight: .bold)).symbolRenderingMode(.hierarchical)
            Text(texto).font(.system(size: 12, weight: .semibold)).tracking(0.3)
        }
        .foregroundStyle(ColorReloj.lila)
        .textCase(nil)
        // (excelsior 431) VoiceOver lo anuncia como título de bloque: se salta de bloque en bloque
        .accessibilityAddTraits(.isHeader)
    }
}

/// Una nota pequeña con su icono arriba a la izquierda
struct NotaReloj: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 5) {
            configuration.icon.font(.system(size: 10, weight: .semibold)).symbolRenderingMode(.hierarchical).foregroundStyle(ColorReloj.lila)
            configuration.title
        }
    }
}

/// La sesión de hoy, a lo ancho: el día en el color del estado, el nombre grande, la duración y el bloque
struct CabeceraHoy: View {
    let h: DatosWidgets.Hoy
    let titulo: String
    // (9) el icono y el color de cada estado: oro el entreno, verde lo hecho, lila el descanso
    private var icono: String {
        switch h.estado {
        case "hecha": return "checkmark.seal.fill"
        case "descanso": return "moon.stars.fill"
        case "semana": return "checkmark.circle.fill"
        case "sin": return "calendar"
        default: return "figure.strengthtraining.traditional"
        }
    }
    private var color: Color {
        switch h.estado {
        case "hecha", "semana": return ColorReloj.verde
        case "descanso", "sin": return ColorReloj.lila
        default: return ColorReloj.oro
        }
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            if let dia = h.dia {
                HStack(spacing: 4) {
                    Image(systemName: icono).font(.system(size: 11, weight: .bold))
                        .symbolEffect(.bounce, value: h.estado)
                        .accessibilityHidden(true)
                    Text(dia.uppercased()).font(.system(size: 12, weight: .semibold)).tracking(0.6).lineLimit(1)
                }
                .foregroundStyle(color)
            }
            // (belleza 2 · 7) el nombre de la sesión, grande, en blanco
            Text(titulo).font(.system(size: 24, weight: .bold, design: .rounded)).foregroundStyle(.white)
                .lineLimit(2).minimumScaleFactor(0.7)
            if let detalle = h.detalle, !detalle.isEmpty {
                Text(detalle).font(.system(size: 15, weight: .medium)).monospacedDigit().foregroundStyle(ColorReloj.lavanda).lineLimit(2)
            }
            if let sub = h.sub, !sub.isEmpty {
                Text(sub).font(.system(size: 13)).foregroundStyle(ColorReloj.lavanda.opacity(0.75)).lineLimit(2)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        // (excelsior 423) el día de descanso, una luna grande y tenue detrás
        .background(alignment: .topTrailing) {
            if h.estado == "descanso" {
                Image(systemName: "moon.stars.fill").font(.system(size: 40))
                    .foregroundStyle(ColorReloj.lila.opacity(0.22)).accessibilityHidden(true)
            }
        }
        .accessibilityElement(children: .combine)
    }
}

/// (belleza 2 · 9) La sesión hecha: el check grande en verde, «Hecha» y la sesión
struct CierreHoy: View {
    let h: DatosWidgets.Hoy
    let titulo: String
    @Environment(\.isLuminanceReduced) private var tenue
    var body: some View {
        VStack(spacing: 4) {
            Image(systemName: "checkmark.circle.fill")
                .font(.system(size: 54, weight: .semibold))
                .symbolRenderingMode(.palette)
                .foregroundStyle(Color.black, ColorReloj.verde)
                .shadow(color: ColorReloj.verde.opacity(tenue ? 0 : 0.5), radius: 10)
                .symbolEffect(.bounce, value: h.estado)
                .padding(.bottom, 2)
                .accessibilityHidden(true)
            Text("Hecha").font(.system(size: 15, weight: .semibold)).foregroundStyle(ColorReloj.verde)
            Text(titulo).font(.system(size: 21, weight: .bold, design: .rounded)).foregroundStyle(.white)
                .multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.7)
            if let detalle = h.detalle, !detalle.isEmpty {
                Text(detalle).font(.system(size: 14, weight: .medium)).monospacedDigit().foregroundStyle(ColorReloj.lavanda)
                    .multilineTextAlignment(.center).lineLimit(2)
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 2)
        .accessibilityElement(children: .combine)
    }
}

/// (13) Cada ejercicio: su número (o el check si la sesión está hecha), el nombre y lo que toca en cifras
struct FilaEjercicio: View {
    let numero: Int
    let e: DatosWidgets.Ejercicio
    let hecha: Bool
    /// El que toca (el primero en Hoy; en la sesión, el ejercicio en el que vas), en oro
    var resalte = false
    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 8) {
            Group {
                if hecha {
                    Image(systemName: "checkmark").font(.system(size: 12, weight: .heavy)).foregroundStyle(ColorReloj.verde)
                } else {
                    Text("\(numero)").font(.cifraReloj(15)).foregroundStyle(resalte ? ColorReloj.oro : ColorReloj.lavanda.opacity(0.6))
                }
            }
            .frame(width: 16, alignment: .leading)
            VStack(alignment: .leading, spacing: 1) {
                Text(e.n).font(.system(size: 16, weight: .semibold)).foregroundStyle(.white).lineLimit(2)
                if let p = e.p, !p.isEmpty {
                    Text(p).font(.cifraReloj(15)).foregroundStyle(resalte && !hecha ? ColorReloj.oro : ColorReloj.lavanda)
                }
            }
            Spacer(minLength: 0)
        }
        .padding(.vertical, 7)
        .accessibilityElement(children: .combine)
    }
}

/// (belleza 2 · 7) La semana: la cifra grande, la racha y los siete días en puntos grandes (verde lo hecho, oro hoy,
/// punteado lo programado)
struct SemanaReloj: View {
    let s: DatosWidgets.Semana
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                (Text("\(s.hechas)").font(.cifraReloj(30)).foregroundStyle(.white)
                 + Text(" de \(s.total) sesiones").font(.system(size: 14, weight: .medium)).foregroundStyle(ColorReloj.lavanda))
                    // (excelsior 419) al cambiar, las cifras ruedan en vez de saltar
                    .contentTransition(.numericText(value: Double(s.hechas)))
                Spacer(minLength: 0)
                // (15) la racha de semanas, con su llama, si la hay
                if let r = s.racha, r > 0 {
                    HStack(spacing: 2) {
                        Image(systemName: "flame.fill").font(.system(size: 13, weight: .bold)).foregroundStyle(ColorReloj.oro)
                        Text("\(r)").font(.cifraReloj(18)).foregroundStyle(.white)
                            .contentTransition(.numericText(value: Double(r)))
                    }
                    .accessibilityHidden(true)
                }
            }
            if s.dias.count == 7 {
                HStack(spacing: 0) {
                    ForEach(Array(s.dias.enumerated()), id: \.offset) { i, dia in
                        VStack(spacing: 3) {
                            PuntoDiaReloj(estado: dia.e, pasado: pasado(i))
                                .frame(height: 22)
                            Text(dia.l).font(.system(size: 10, weight: dia.e == "hoy" ? .heavy : .semibold))
                                .foregroundStyle(dia.e == "hoy" ? ColorReloj.oro : dia.e == "hecho" ? ColorReloj.verde : pasado(i) ? ColorReloj.lavanda.opacity(0.75) : ColorReloj.lavanda.opacity(0.45))
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
                .accessibilityHidden(true)
            }
        }
    }
    private func pasado(_ i: Int) -> Bool { (s.dias.firstIndex { $0.e == "hoy" }).map { i < $0 } ?? false }
}

/// Un día de la semana, grande
struct PuntoDiaReloj: View {
    let estado: String
    let pasado: Bool
    var body: some View {
        switch estado {
        case "hecho":
            ZStack {
                Circle().fill(ColorReloj.verde)
                Image(systemName: "checkmark").font(.system(size: 10, weight: .heavy)).foregroundStyle(Color.black)
            }
            .frame(width: 22, height: 22)
        case "hoy":
            ZStack {
                Circle().strokeBorder(ColorReloj.oro, lineWidth: 2.5)
                Circle().fill(ColorReloj.oro).frame(width: 7, height: 7)
            }
            .frame(width: 22, height: 22)
        case "prog":
            Circle().strokeBorder(ColorReloj.lavanda.opacity(0.85), style: StrokeStyle(lineWidth: 1.6, dash: [2.8, 2.4]))
                .frame(width: 22, height: 22)
        default:
            if pasado {
                Circle().fill(ColorReloj.lavanda.opacity(0.4)).frame(width: 5, height: 5)
            } else {
                Circle().strokeBorder(Color.white.opacity(0.14), lineWidth: 1.5).frame(width: 22, height: 22)
            }
        }
    }
}

// MARK: - La sesión

/// La sesión en vivo.
/// (belleza 2 · 4) En páginas, como el Entreno de Apple: en el centro, la serie (o el descanso); a la izquierda, las
/// series hechas y los ejercicios; a la derecha, el pulso. Arriba, el reloj de la sesión y su nombre junto a la hora (2).
struct SesionReloj: View {
    let vivo: SesionVivaReloj
    @EnvironmentObject var entreno: EntrenoReloj
    @EnvironmentObject var conexion: ConexionReloj

    private var enDescanso: Bool { vivo.modo == "descanso" && (vivo.fin.map { $0 > Date() } ?? false) }
    /// (excelsior 412) los diez últimos segundos del descanso
    private var ultimos: Bool { enDescanso && (vivo.fin.map { $0.timeIntervalSinceNow <= 10 } ?? false) }
    /// Se vuelve a pintar a falta de diez segundos y justo al acabar el descanso (ver .task más abajo)
    @State private var marca = 0
    /// La página que se ve: la serie, en el centro
    @State private var pagina: Int = SesionReloj.paginaInicial
    /// (belleza 2 · 6) mientras se pregunta el RPE, la pantalla es solo para la pregunta
    @State private var rpeAbierta = false
    @Environment(\.accessibilityReduceMotion) private var quieto

    private static var paginaInicial: Int {
        #if DEBUG
        return ConexionReloj.paginaDemo
        #else
        return 1
        #endif
    }
    private var tinte: Color { enDescanso ? ColorReloj.lila : ColorReloj.oro }

    var body: some View {
        let _ = marca   // (se lee para que la pantalla se vuelva a pintar en esos dos momentos)
        TabView(selection: $pagina) {
            ListaSesionReloj(vivo: vivo)
                .containerBackground(for: .tabView) { FondoReloj(tinte: tinte) }
                .tag(0)
            ahora
                .containerBackground(for: .tabView) { FondoReloj(tinte: tinte) }
                .tag(1)
            PulsoPaginaReloj()
                .containerBackground(for: .tabView) { FondoReloj(tinte: ColorReloj.coral) }
                .tag(2)
        }
        .tabViewStyle(.page)
        // (excelsior 414) al acabar el descanso, la pantalla pasa sola a la serie en el mismo instante en que vibra la muñeca,
        // sin esperar al iPhone; y a falta de diez segundos se prepara (412, 413)
        .task(id: vivo.fin) {
            guard let fin = vivo.fin else { return }
            for cuando in [fin.addingTimeInterval(-10), fin] where cuando > Date() {
                try? await Task.sleep(nanoseconds: UInt64(max(0, cuando.timeIntervalSinceNow) * 1_000_000_000) + 40_000_000)
                if Task.isCancelled { return }
                withAnimation(.smooth(duration: 0.3)) { marca += 1 }
            }
        }
        // (excelsior 436) el reloj de la sesión, arriba a la izquierda, como en la pantalla bloqueada del iPhone
        .toolbar {
            if let desde = vivo.desde {
                ToolbarItem(placement: .topBarLeading) {
                    Text(desde, style: .timer).font(.cifraReloj(15)).foregroundStyle(ColorReloj.lavanda)
                        .accessibilityAddTraits(.updatesFrequently)
                }
            }
        }
        // (belleza 2 · 2) junto a la hora, el nombre de la sesión en pequeño
        .navigationTitle(vivo.sesion ?? "Sesión")
        .navigationBarTitleDisplayMode(.inline)
        .containerBackground(for: .navigation) { FondoReloj(tinte: tinte) }
    }

    /// La página del centro: la serie (3) o el descanso a pantalla completa (5)
    private var ahora: some View {
        ZStack {
            if enDescanso, let fin = vivo.fin {
                BordeDescanso(ini: vivo.ini, fin: fin, ultimos: ultimos)
            }
            GeometryReader { g in
                // (16/12/2026) el lector, para que «¿Qué RPE?» quede entera a la vista al abrirse (con el check y «Saltar»)
                ScrollViewReader { lector in
                    ScrollView {
                        VStack(alignment: enDescanso ? .center : .leading, spacing: enDescanso ? 3 : 6) {
                            // (19) el ejercicio, arriba
                            if !rpeAbierta, let e = vivo.ejercicio ?? vivo.ahora {
                                Text(e).font(.system(size: 17, weight: .semibold, design: .rounded)).foregroundStyle(.white)
                                    .lineLimit(2).minimumScaleFactor(0.8)
                                    .multilineTextAlignment(enDescanso ? .center : .leading)
                                    .frame(maxWidth: .infinity, alignment: enDescanso ? .center : .leading)
                                    // (excelsior 416) al cambiar de ejercicio, el nombre se desenfoca y aparece el nuevo (con
                                    // «reducir movimiento», un fundido: 430)
                                    .id(e)
                                    .transition(quieto ? AnyTransition.opacity : AnyTransition(.blurReplace))
                            }
                            if enDescanso, let fin = vivo.fin {
                                Spacer(minLength: 0)
                                DescansoReloj(ini: vivo.ini, fin: fin, ultimos: ultimos)
                                // (20) lo que viene luego, pequeño. (19/12/2026, Pelayo: «en el descanso no ve el peso y las
                                // repeticiones de la siguiente serie») con sus kilos y repeticiones
                                if let siguiente = Self.luego(vivo) {
                                    Text("Luego: \(siguiente)")
                                        .font(.system(size: 13, weight: .medium)).foregroundStyle(ColorReloj.lavanda)
                                        .multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.85)
                                        // (excelsior 584) lo que viene luego cambia con un fundido
                                        .id(siguiente)
                                        .transition(.opacity)
                                }
                                Spacer(minLength: 2)
                                BotonesDescanso()
                            } else {
                                if !rpeAbierta {
                                    EtiquetaSerie(texto: vivo.serie.flatMap { Self.partes($0).etiqueta }, hechas: vivo.hechas, total: vivo.total)
                                    // (nativas 4) el tempo de la serie, en la muñeca
                                    if let t = vivo.tempo, TempoReloj.fases(t) != nil {
                                        BotonTempo(tempo: t, reps: vivo.reps ?? 8)
                                    }
                                }
                                Spacer(minLength: 4)
                                // (tanda de diciembre) apuntarla desde aquí: kilos y repeticiones con la corona, y «Hecha»
                                // (nativas 5) también sin el iPhone, con las series que trajo: se apuntan al volver a tenerlo cerca
                                if !enDescanso, vivo.marca != nil, conexion.alcanzable || !vivo.plan.isEmpty {
                                    SerieHechaReloj(vivo: vivo, alPreguntar: {
                                        withAnimation(quieto ? nil : .smooth(duration: 0.25)) { lector.scrollTo(SerieHechaReloj.idRpe, anchor: .bottom) }
                                    }, alCambiarPregunta: { abierta in
                                        withAnimation(quieto ? nil : .smooth(duration: 0.25)) { rpeAbierta = abierta }
                                    })
                                } else if let serie = vivo.serie {
                                    // (belleza 2 · 3) sin poder apuntarla desde aquí, lo que toca, en grande
                                    Text(Self.partes(serie).cifras)
                                        .font(.cifraReloj(32)).foregroundStyle(.white)
                                        .lineLimit(2).minimumScaleFactor(0.6)
                                        .frame(maxWidth: .infinity, alignment: .leading)
                                        // (excelsior 415) la serie nueva entra desde abajo y empuja a la anterior
                                        .id(serie)
                                        .transition(quieto ? .opacity : .push(from: .bottom))
                                    Spacer(minLength: 4)
                                }
                            }
                            if !conexion.alcanzable, conexion.sinIphone > 0 {
                                Label("Sin el iPhone: se apunta al volver", systemImage: "iphone.slash")
                                    .font(.caption2).foregroundStyle(ColorReloj.lavanda).labelStyle(NotaReloj()).lineLimit(2)
                            }
                        }
                        .frame(minHeight: max(0, g.size.height - 4), alignment: .top)
                        .padding(.horizontal, 4)
                        // (sitio para los puntos de las páginas, abajo)
                        .padding(.bottom, 10)
                        // (22) los cambios de serie a descanso, sin saltos
                        .animation(.smooth(duration: 0.3), value: vivo)
                    }
                }
            }
        }
    }

    /// «Serie 2 de 3 · 160 kg × 10» → «Serie 2 de 3» y «160 kg × 10». (19/12/2026) También «Serie 2 de 3: 160 kg × 10»,
    /// como la manda la app (con solo « · », «Serie 2 de 3» no salía nunca encima de los kilos)
    static func partes(_ s: String) -> (etiqueta: String?, cifras: String) {
        for sep in [" · ", ": "] {
            if let r = s.range(of: sep) {
                let a = String(s[..<r.lowerBound]), b = String(s[r.upperBound...])
                if !a.isEmpty, !b.isEmpty { return (a, b) }
            }
        }
        return (nil, s)
    }

    /// (19/12/2026) Lo que viene tras el descanso, con sus kilos y repeticiones: la primera serie del plan (la que va
    /// después) o, si no lo hay, la serie y lo propuesto, que llegan aparte («Serie 3 de 4» y «80 kg × 6»)
    static func luego(_ v: SesionVivaReloj) -> String? {
        if let p = v.plan.first { return p.texto }
        guard let s = v.serie, !s.isEmpty else { return v.ahora }
        if let a = v.ahora, !a.isEmpty, !s.contains(a) { return "\(s) · \(a)" }
        return s
    }
}

/// (belleza 2 · 3) «Serie 2 de 3», en oro, y debajo una raya fina con las series hechas de la sesión
struct EtiquetaSerie: View {
    let texto: String?
    let hechas: Int?
    let total: Int?
    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            if let t = texto {
                Text(t).font(.system(size: 14, weight: .semibold)).foregroundStyle(ColorReloj.oro).lineLimit(1).minimumScaleFactor(0.8)
                    .id(t)
                    .transition(.opacity)
            }
            if let h = hechas, let t = total, t > 0 {
                ProgresoReloj(hechas: h, total: t, fino: true)
            }
        }
    }
}

/// (belleza 2 · 5) El descanso, a pantalla completa: «Descanso» y la cuenta atrás grande en el centro (el aro va por el
/// borde de la pantalla: BordeDescanso)
struct DescansoReloj: View {
    let ini: Date?
    let fin: Date
    /// Los diez últimos segundos
    var ultimos = false
    @Environment(\.isLuminanceReduced) private var tenue
    @Environment(\.accessibilityReduceMotion) private var quieto
    var body: some View {
        VStack(spacing: 0) {
            // (25) «Descanso» con su luna
            Label("Descanso", systemImage: "moon.fill").font(.system(size: 13, weight: .semibold)).foregroundStyle(ColorReloj.lila)
                // (excelsior 413) la luna late: queda poco
                .symbolEffect(.pulse, isActive: ultimos && !quieto && !tenue)
            // (26) la cuenta atrás, grande; en los diez últimos segundos, en oro (excelsior 412)
            Text(timerInterval: Date()...fin, countsDown: true)
                .font(.cifraReloj(50)).tracking(-1.2)
                .monospacedDigit()
                .foregroundStyle(ultimos ? ColorReloj.oro : Color.white)
                .lineLimit(1).minimumScaleFactor(0.6)
                .frame(maxWidth: .infinity)
                // (excelsior 432) VoiceOver sabe que cambia cada segundo y no la repite sin parar
                .accessibilityAddTraits(.updatesFrequently)
        }
    }
}

/// (belleza 2 · 5) El aro del descanso, por el borde de la pantalla: se vacía hacia arriba a medida que pasa el tiempo
/// (lila; los diez últimos segundos, oro)
struct BordeDescanso: View {
    let ini: Date?
    let fin: Date
    var ultimos = false
    @Environment(\.isLuminanceReduced) private var tenue
    var body: some View {
        TimelineView(.periodic(from: .now, by: 1)) { ctx in
            // (un segundo por delante: el trazo llega a su sitio justo cuando toca)
            let f = fraccion(ctx.date.addingTimeInterval(1))
            let color = ultimos ? ColorReloj.oro : ColorReloj.lila
            GeometryReader { g in
                let radio = min(g.size.width, g.size.height) * 0.22
                ZStack {
                    BordePantalla(radio: radio).stroke(Color.white.opacity(0.1), lineWidth: 5)
                    BordePantalla(radio: radio).trim(from: 0, to: f)
                        .stroke(color, style: StrokeStyle(lineWidth: 5, lineCap: .round))
                        .shadow(color: color.opacity(tenue ? 0 : 0.55), radius: 4)
                        .animation(.linear(duration: 1), value: f)
                }
            }
            .padding(2.5)
        }
        .ignoresSafeArea()
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
    private func fraccion(_ d: Date) -> CGFloat {
        guard let ini, fin > ini else { return 1 }
        return CGFloat(max(0, min(1, fin.timeIntervalSince(d) / fin.timeIntervalSince(ini))))
    }
}

/// El borde de la pantalla como un rectángulo de esquinas redondas que empieza arriba en el centro y va en el sentido del
/// reloj (para recortarlo con trim)
struct BordePantalla: Shape {
    var radio: CGFloat
    func path(in r: CGRect) -> Path {
        let k = min(radio, min(r.width, r.height) / 2)
        var p = Path()
        p.move(to: CGPoint(x: r.midX, y: r.minY))
        p.addLine(to: CGPoint(x: r.maxX - k, y: r.minY))
        p.addArc(center: CGPoint(x: r.maxX - k, y: r.minY + k), radius: k, startAngle: .degrees(-90), endAngle: .degrees(0), clockwise: false)
        p.addLine(to: CGPoint(x: r.maxX, y: r.maxY - k))
        p.addArc(center: CGPoint(x: r.maxX - k, y: r.maxY - k), radius: k, startAngle: .degrees(0), endAngle: .degrees(90), clockwise: false)
        p.addLine(to: CGPoint(x: r.minX + k, y: r.maxY))
        p.addArc(center: CGPoint(x: r.minX + k, y: r.maxY - k), radius: k, startAngle: .degrees(90), endAngle: .degrees(180), clockwise: false)
        p.addLine(to: CGPoint(x: r.minX, y: r.minY + k))
        p.addArc(center: CGPoint(x: r.minX + k, y: r.minY + k), radius: k, startAngle: .degrees(180), endAngle: .degrees(270), clockwise: false)
        p.addLine(to: CGPoint(x: r.midX, y: r.minY))
        return p
    }
}

/// (27) Las series hechas: «11 de 19 series» y su barra (en la página de la izquierda); fina y sin texto, bajo la serie
struct ProgresoReloj: View {
    let hechas: Int
    let total: Int
    /// Solo la raya, fina (bajo «Serie 2 de 3»)
    var fino = false
    @Environment(\.accessibilityReduceMotion) private var quieto
    var body: some View {
        let v = Double(min(hechas, total)) / Double(total)
        let completa = hechas >= total
        VStack(alignment: .leading, spacing: 5) {
            if !fino {
                (Text("\(hechas)").font(.cifraReloj(28)).foregroundStyle(completa ? ColorReloj.oro : .white)
                 + Text(" de \(total) series").font(.system(size: 14, weight: .medium)).foregroundStyle(ColorReloj.lavanda))
                    .contentTransition(.numericText(value: Double(hechas)))
                    // (excelsior 435) al apuntar una serie, la cifra da un pequeño salto
                    .phaseAnimator([false, true], trigger: hechas) { vista, sube in vista.scaleEffect(sube && !quieto ? 1.08 : 1, anchor: .leading) } animation: { sube in sube ? .spring(duration: 0.18) : .spring(duration: 0.35, bounce: 0.4) }
            }
            GeometryReader { g in
                ZStack(alignment: .leading) {
                    Capsule().fill(Color.white.opacity(0.14))
                    if v > 0 {
                        // (excelsior 417) con todas las series hechas, la barra se vuelve de oro
                        Capsule().fill(completa ? ColorReloj.oro : ColorReloj.verde)
                            .frame(width: max(fino ? 3 : 6, g.size.width * v))
                    }
                }
            }
            .frame(height: fino ? 3 : 6)
            // (28) la barra avanza con un muelle al apuntar una serie
            .animation(.spring(duration: 0.5), value: hechas)
        }
        .accessibilityElement(children: .combine)
        .accessibilityHidden(fino)
    }
}

/// (belleza 2 · 5) «+30 s» y «Saltar», botones redondos en las esquinas de abajo (los hace el iPhone)
struct BotonesDescanso: View {
    @EnvironmentObject var conexion: ConexionReloj
    @Environment(\.isLuminanceReduced) private var tenue

    var body: some View {
        if conexion.alcanzable || conexion.sinIphone > 0 {
            // (belleza 2 · 5) hacia el centro, para que las esquinas redondas de la pantalla no los recorten
            HStack(spacing: 22) {
                Button { conexion.mandarAccion("mas30") } label: {
                    Text("+30 s").font(.cifraReloj(14)).foregroundStyle(.white)
                        .frame(width: 46, height: 46)
                        .background(Circle().fill(ColorReloj.cristal))
                }
                Button { conexion.mandarAccion("saltar") } label: {
                    Image(systemName: "forward.end.fill").font(.system(size: 17, weight: .bold)).foregroundStyle(Color.black)
                        .frame(width: 46, height: 46)
                        .background(Circle().fill(ColorReloj.oro))
                }
                .accessibilityLabel("Saltar")
            }
            // (31) al pulsar, el botón se hunde un poco
            .buttonStyle(PulsarReloj())
            // (excelsior 428) con la muñeca bajada no se pueden tocar: se apagan y dejan el sitio a la cuenta atrás
            .opacity(tenue ? 0.4 : 1)
        }
    }
}

/// (nativas 4) «Tempo 3-1-1»: un toque en cada fase de cada repetición (bajar, pausa, subir); otra vez, para pararlo.
/// Mientras suena, la fase en la que estás y la repetición.
struct BotonTempo: View {
    let tempo: String
    let reps: Int
    @ObservedObject private var t = TempoReloj.shared
    @Environment(\.isLuminanceReduced) private var tenue
    private static let nombres = ["Baja", "Pausa", "Sube", "Pausa"]
    var body: some View {
        Button { t.alternar(tempo, reps: reps) } label: {
            HStack(spacing: 5) {
                Image(systemName: t.activo ? "stop.fill" : "metronome.fill").font(.system(size: 11, weight: .bold))
                if t.activo, let f = t.fase {
                    Text("\(Self.nombres[f]) · \(t.rep)/\(reps)").font(.system(size: 13, weight: .semibold)).monospacedDigit()
                } else {
                    Text(t.activo ? "Parar" : "Tempo \(tempo)").font(.system(size: 13, weight: .semibold))
                }
            }
            .padding(.horizontal, 10)
            .frame(minHeight: 28)
            .foregroundStyle(.white)
            // (belleza de lo nuevo, 14/12/2026, noche) cada fase con su color (baja en lila, pausa en oro, sube en verde)
            // y, debajo, una raya con las repeticiones que lleva
            .background(Capsule().fill(t.activo ? color.opacity(0.7) : ColorReloj.cristal))
            .overlay(alignment: .bottom) {
                if t.activo, reps > 0 {
                    GeometryReader { g in
                        Capsule().fill(Color.white.opacity(0.85))
                            .frame(width: max(4, g.size.width * CGFloat(min(t.rep, reps)) / CGFloat(reps)), height: 2)
                    }
                    .frame(height: 2).padding(.horizontal, 12).padding(.bottom, 3)
                }
            }
            .animation(.easeOut(duration: 0.2), value: t.fase)
        }
        .buttonStyle(PulsarReloj())
        .opacity(tenue ? 0.4 : 1)
        .accessibilityLabel(t.activo ? "Parar el tempo" : "Tempo \(tempo) en la muñeca")
    }
    private var color: Color {
        guard t.activo, let f = t.fase else { return ColorReloj.morado }
        switch f {
        case 0: return ColorReloj.lila
        case 2: return ColorReloj.verde
        default: return ColorReloj.oro
        }
    }
}

/// (tanda de diciembre) La serie, apuntada desde el reloj: sus kilos y repeticiones (los que propone la sesión del iPhone),
/// que se cambian con la corona (se toca el que se quiere cambiar), y «Hecha». El iPhone la apunta en la sesión y empieza
/// el descanso.
/// (16/12/2026) Si la serie pide RPE (como en el móvil), tras «Hecha» se pregunta en el mismo sitio: «¿Qué RPE?», con la
/// corona de 6 a 10 de medio en medio (empieza en el de la pauta), el check para apuntarla con él y «Saltar» para sin él.
/// (belleza 2 · 3 y 6) Las cifras, grandes y sin recuadro (la que gira con la corona, en oro y subrayada); «Hecha», grande
/// abajo; y «¿Qué RPE?» ocupa la pantalla entera, con una escala de color al lado.
struct SerieHechaReloj: View {
    let vivo: SesionVivaReloj
    /// (16/12/2026) al abrirse «¿Qué RPE?», la pantalla baja hasta ella (SesionReloj)
    var alPreguntar: (() -> Void)? = nil
    /// (belleza 2 · 6) al abrirse o cerrarse «¿Qué RPE?», la sesión deja la pantalla entera a la pregunta
    var alCambiarPregunta: ((Bool) -> Void)? = nil
    static let idRpe = "pregunta-rpe"
    @EnvironmentObject var conexion: ConexionReloj
    @State private var kg: Double = 0
    @State private var reps: Double = 0
    /// (26/12/2026) por dónde va la corona, con lo de por medio; lo que se enseña y se manda es kg, reps y rpe (PuntoCorona)
    @State private var kgCorona: Double = 0
    @State private var repsCorona: Double = 0
    @State private var rpeCorona: Double = 8
    @State private var cambiaKg = false
    @State private var enviada: String?
    @State private var pideRpe = false
    @State private var rpe: Double = 8
    @FocusState private var focoRpe: Bool
    @Environment(\.isLuminanceReduced) private var tenue
    @Environment(\.accessibilityReduceMotion) private var quieto

    private var conKg: Bool { vivo.kg != nil }
    private var paso: Double { min(max(vivo.paso ?? (vivo.unidad == "lb" ? 5 : 2.5), 0.25), 20) }

    var body: some View {
        Group {
            if pideRpe, let m = vivo.marca { preguntaRpe(m) } else { apuntar }
        }
        .onAppear {
            leer()
            #if DEBUG
            // (capturas de repaso: -capturas rpe) con la pregunta ya abierta
            if ConexionReloj.abrirRpe, let r = vivo.rpe { rpe = r; rpeCorona = r; pideRpe = true }
            #endif
        }
        .onChange(of: vivo.marca) { _, _ in leer() }
        .onChange(of: pideRpe) { _, abierta in alCambiarPregunta?(abierta) }
    }

    /// Los kilos, las repeticiones y «Hecha»
    private var apuntar: some View {
        VStack(spacing: 10) {
            HStack(alignment: .firstTextBaseline, spacing: 5) {
                if conKg {
                    cifra(numero(kg), ud: vivo.unidad == "lb" ? "lb" : "kg", activa: cambiaKg) { cambiaKg = true }
                    Text("×").font(.system(size: 20, weight: .semibold, design: .rounded)).foregroundStyle(ColorReloj.lavanda.opacity(0.7))
                        .accessibilityHidden(true)
                }
                cifra("\(Int(reps))", ud: Int(reps) == 1 ? "rep." : "reps.", activa: !cambiaKg || !conKg) { cambiaKg = false }
            }
            .frame(maxWidth: .infinity)
            .focusable()
            .digitalCrownRotation(cambiaKg && conKg ? corona($kgCorona, $kg, paso: paso, desde: 0, hasta: 1000)
                                                    : corona($repsCorona, $reps, paso: 1, desde: 0, hasta: 100), from: 0, through: cambiaKg && conKg ? 1000 : 100,
                                  by: cambiaKg && conKg ? paso : 1, sensitivity: .low, isContinuous: false, isHapticFeedbackEnabled: true)
            Button {
                guard let m = vivo.marca else { return }
                // (16/12/2026) con RPE en la pauta, antes de mandarla se pregunta (empieza en el de la pauta)
                if let r = vivo.rpe {
                    rpe = r
                    rpeCorona = r
                    WKInterfaceDevice.current().play(.click)
                    withAnimation(quieto ? nil : .smooth(duration: 0.25)) { pideRpe = true }
                    return
                }
                mandar(m, rpe: nil)
            } label: {
                Label("Hecha", systemImage: "checkmark").font(.system(size: 17, weight: .bold))
                    .frame(maxWidth: .infinity, minHeight: 46)
                    .foregroundStyle(Color.black)
                    .background(Capsule().fill(ColorReloj.oro))
            }
            .buttonStyle(PulsarReloj())
            .disabled(enviada != nil && enviada == vivo.marca)
            .opacity(tenue ? 0.4 : 1)
        }
    }

    /// (16/12/2026) «¿Qué RPE?»: el número grande con la corona; el check la apunta con él y «Saltar», sin él
    private func preguntaRpe(_ m: String) -> some View {
        VStack(spacing: 6) {
            Text("¿Qué RPE?").font(.system(size: 15, weight: .semibold)).foregroundStyle(ColorReloj.lavanda)
                .frame(maxWidth: .infinity, alignment: .leading)
            HStack(alignment: .center, spacing: 10) {
                Text(numero(rpe)).font(.cifraReloj(60)).foregroundStyle(colorRpe(rpe))
                    .contentTransition(.numericText(value: rpe))
                    .lineLimit(1).minimumScaleFactor(0.7)
                    .frame(maxWidth: .infinity, minHeight: 68)
                    .focusable()
                    .focused($focoRpe)
                    .digitalCrownRotation(corona($rpeCorona, $rpe, paso: 0.5, desde: 6, hasta: 10), from: 6, through: 10, by: 0.5, sensitivity: .low, isContinuous: false, isHapticFeedbackEnabled: true)
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel("RPE \(numero(rpe))")
                    .accessibilityHint("Gira la corona para cambiarlo")
                    .accessibilityAdjustableAction { d in
                        switch d {
                        case .increment: rpe = min(10, rpe + 0.5)
                        case .decrement: rpe = max(6, rpe - 0.5)
                        default: break
                        }
                        rpeCorona = rpe
                    }
                // (belleza 2 · 6) la escala de 6 a 10 al lado, que sube con la corona
                EscalaRpe(valor: rpe)
                    .frame(width: 9, height: 68)
            }
            HStack(spacing: 6) {
                Button { mandar(m, rpe: rpe) } label: {
                    Image(systemName: "checkmark").font(.system(size: 18, weight: .bold))
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .foregroundStyle(Color.black)
                        .background(Capsule().fill(ColorReloj.oro))
                }
                .buttonStyle(PulsarReloj())
                .accessibilityLabel("Hecha")
                Button { mandar(m, rpe: nil) } label: {
                    Text("Saltar").font(.system(size: 15, weight: .semibold))
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .foregroundStyle(.white)
                        .background(Capsule().fill(ColorReloj.cristal))
                }
                .buttonStyle(PulsarReloj())
            }
            .opacity(tenue ? 0.4 : 1)
        }
        .id(Self.idRpe)
        .onAppear {
            focoRpe = true
            // (en el fotograma siguiente, ya con su sitio)
            DispatchQueue.main.async { alPreguntar?() }
        }
    }

    /// El color del RPE: verde hasta 7, oro hasta 8,5 y coral de 9 a 10
    private func colorRpe(_ v: Double) -> Color {
        v <= 7 ? ColorReloj.verde : v <= 8.5 ? ColorReloj.oro : ColorReloj.coral
    }

    private func mandar(_ m: String, rpe: Double?) {
        enviada = m
        withAnimation(quieto ? nil : .smooth(duration: 0.25)) { pideRpe = false }
        conexion.mandarHecha(marca: m, kg: conKg ? kg : nil, reps: Int(reps), rpe: rpe)
    }

    private func leer() {
        kg = vivo.kg ?? 0
        reps = Double(vivo.reps ?? 0)
        cambiaKg = false
        pideRpe = false
        rpe = vivo.rpe ?? 8
        kgCorona = kg
        repsCorona = reps
        rpeCorona = rpe
    }
    /// La corona mueve `cruda` y, solo al llegar a otro punto de la escala, cambia `fija`
    private func corona(_ cruda: Binding<Double>, _ fija: Binding<Double>, paso: Double, desde: Double, hasta: Double) -> Binding<Double> {
        Binding(get: { cruda.wrappedValue }, set: { v in
            cruda.wrappedValue = v
            let punto = PuntoCorona.fijar(v, antes: fija.wrappedValue, paso: paso, desde: desde, hasta: hasta)
            if punto != fija.wrappedValue { fija.wrappedValue = punto }
        })
    }
    private func numero(_ v: Double) -> String { PasoReloj.cifraKg(v) }
    private func cifra(_ texto: String, ud: String, activa: Bool, tocar: @escaping () -> Void) -> some View {
        Button(action: tocar) {
            VStack(spacing: 3) {
                HStack(alignment: .firstTextBaseline, spacing: 2) {
                    Text(texto).font(.cifraReloj(34)).foregroundStyle(activa ? ColorReloj.oro : Color.white)
                        .lineLimit(1).minimumScaleFactor(0.55)
                    Text(ud).font(.system(size: 12, weight: .semibold)).foregroundStyle(ColorReloj.lavanda)
                        .lineLimit(1).fixedSize()
                }
                // la que gira con la corona, subrayada
                Capsule().fill(activa ? ColorReloj.oro : Color.clear).frame(height: 3)
            }
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(texto) \(ud)")
        .accessibilityHint(activa ? "Gira la corona para cambiarlo" : "Toca para cambiarlo con la corona")
    }
}

/// (belleza 2 · 6) La escala del RPE, de 6 (abajo) a 10 (arriba), de medio en medio: se encienden hasta el que va
struct EscalaRpe: View {
    let valor: Double
    var body: some View {
        VStack(spacing: 2) {
            ForEach(Array(stride(from: 10.0, through: 6.0, by: -0.5)), id: \.self) { v in
                Capsule()
                    .fill(v <= valor ? color(v) : Color.white.opacity(0.14))
            }
        }
        .animation(.snappy(duration: 0.2), value: valor)
        .accessibilityHidden(true)
    }
    private func color(_ v: Double) -> Color { v <= 7 ? ColorReloj.verde : v <= 8.5 ? ColorReloj.oro : ColorReloj.coral }
}

/// Al pulsar, se hunde un poco
struct PulsarReloj: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.94 : 1)
            .opacity(configuration.isPressed ? 0.85 : 1)
            .animation(.snappy(duration: 0.15), value: configuration.isPressed)
    }
}

// MARK: - Las páginas de los lados

/// (belleza 2 · 4) A la izquierda de la serie: las series hechas y los ejercicios de hoy, con el que va en oro
struct ListaSesionReloj: View {
    let vivo: SesionVivaReloj
    @EnvironmentObject var conexion: ConexionReloj
    private var hoy: DatosWidgets.Hoy? { conexion.datos?.fecha == FechaMadrid.dia() ? conexion.datos?.hoy : nil }
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                if let h = vivo.hechas, let t = vivo.total, t > 0 {
                    ProgresoReloj(hechas: h, total: t)
                }
                if let ejercicios = hoy?.ejercicios, !ejercicios.isEmpty {
                    VStack(alignment: .leading, spacing: 0) {
                        TituloSeccion(texto: "Ejercicios", icono: "list.number")
                            .padding(.bottom, 2)
                        ForEach(Array(ejercicios.enumerated()), id: \.offset) { i, e in
                            if i > 0 { Raya() }
                            FilaEjercicio(numero: i + 1, e: e, hecha: false, resalte: e.n == vivo.ejercicio)
                        }
                    }
                }
            }
            .padding(.horizontal, 4)
            .padding(.bottom, 10)
        }
    }
}

/// (belleza 2 · 4) A la derecha de la serie: el pulso, grande, y el botón para medirlo
struct PulsoPaginaReloj: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                PulsoReloj()
                BotonEntreno()
            }
            .padding(.horizontal, 4)
            .padding(.bottom, 10)
        }
    }
}

/// (excelsior 422) Las últimas lecturas del pulso en una línea fina (solo adorno: no se lee ni se guarda)
struct LineaPulso: View {
    let valores: [Int]
    var body: some View {
        GeometryReader { g in
            let minimo = Double(valores.min() ?? 0), maximo = Double(valores.max() ?? 1)
            let rango = max(6, maximo - minimo)
            Path { p in
                for (i, v) in valores.enumerated() {
                    let x = g.size.width * CGFloat(i) / CGFloat(max(valores.count - 1, 1))
                    let y = g.size.height * (1 - CGFloat((Double(v) - minimo) / rango)) * 0.86 + g.size.height * 0.07
                    if i == 0 { p.move(to: CGPoint(x: x, y: y)) } else { p.addLine(to: CGPoint(x: x, y: y)) }
                }
            }
            .stroke(LinearGradient(colors: [ColorReloj.coral.opacity(0.15), ColorReloj.coral], startPoint: .leading, endPoint: .trailing),
                    style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
        }
        .accessibilityHidden(true)
    }
}

/// El pulso: el corazón que late a su ritmo, la cifra grande y, debajo, la línea de las últimas lecturas
struct PulsoReloj: View {
    @EnvironmentObject var entreno: EntrenoReloj
    @Environment(\.isLuminanceReduced) private var tenue
    @Environment(\.accessibilityReduceMotion) private var quieto

    var body: some View {
        // (excelsior 420) el pulso aparece creciendo un poco, no de golpe
        contenido.animation(.smooth(duration: 0.3), value: entreno.bpm != nil)
    }

    /// (excelsior 411) El corazón late al ritmo de verdad: un latido por pulsación (de 40 a 220). (429) Con la muñeca bajada
    /// y (430) con «reducir movimiento», quieto.
    @ViewBuilder private func corazon(_ bpm: Int) -> some View {
        let dibujo = Image(systemName: "heart.fill")
            .font(.system(size: 22, weight: .bold))
            .foregroundStyle(ColorReloj.coral)
            .shadow(color: ColorReloj.coral.opacity(tenue ? 0 : 0.5), radius: 5)
        if tenue || quieto {
            dibujo
        } else {
            let cada = 60.0 / Double(min(220, max(40, bpm)))
            TimelineView(.periodic(from: .now, by: cada)) { t in
                dibujo.phaseAnimator([false, true], trigger: t.date) { vista, late in vista.scaleEffect(late ? 1.18 : 1) } animation: { late in late ? .easeOut(duration: cada * 0.22) : .easeIn(duration: cada * 0.5) }
            }
        }
    }

    @ViewBuilder private var contenido: some View {
        if let bpm = entreno.bpm {
            VStack(alignment: .leading, spacing: 8) {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    corazon(bpm)
                    // (34) la cifra del pulso, grande, que cambia sin saltos
                    // (19/12/2026, Pelayo: «11 ppm» con un «3» debajo) con tres cifras, en una línea: encoge antes que partirse
                    Text("\(bpm)").font(.cifraReloj(52)).foregroundStyle(Color.white)
                        .lineLimit(1).minimumScaleFactor(0.5).layoutPriority(1)
                        .contentTransition(.numericText(value: Double(bpm)))
                        .animation(.snappy, value: bpm)
                        // (excelsior 433) VoiceOver sabe que el pulso cambia a menudo
                        .accessibilityAddTraits(.updatesFrequently)
                    Text("ppm").font(.system(size: 14, weight: .semibold)).foregroundStyle(ColorReloj.coral)
                        .lineLimit(1).fixedSize()
                }
                // (excelsior 422) debajo, la línea de las últimas lecturas: se ve si sube o baja
                if entreno.historial.count >= 3 && !tenue {
                    LineaPulso(valores: entreno.historial).frame(height: 34)
                }
            }
            .accessibilityElement(children: .combine)
            .transition(.scale(scale: 0.92).combined(with: .opacity))
        } else if entreno.activo {
            // (35) mientras busca el pulso, el corazón palpita despacio
            Label("Midiendo el pulso…", systemImage: "heart")
                .font(.system(size: 15, weight: .medium)).foregroundStyle(ColorReloj.lavanda)
                .symbolEffect(.pulse)
        }
    }
}

struct BotonEntreno: View {
    @EnvironmentObject var entreno: EntrenoReloj
    @Environment(\.isLuminanceReduced) private var tenue

    var body: some View {
        // (excelsior 421) de «Medir el pulso» a «Dejar de medir» se pasa con un fundido, no de golpe
        botones.animation(.smooth(duration: 0.25), value: entreno.activo)
            .opacity(tenue ? 0.4 : 1)
    }

    private var botones: some View {
        VStack(alignment: .leading, spacing: 6) {
            if entreno.activo {
                // (36) «Dejar de medir», en coral, sin el rojo del sistema
                Button { entreno.terminar(tacto: true) } label: {
                    Label("Dejar de medir", systemImage: "stop.fill")
                        .font(.system(size: 15, weight: .semibold))
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .foregroundStyle(ColorReloj.coral)
                        .background(Capsule().fill(ColorReloj.coral.opacity(0.16)))
                }
                .buttonStyle(PulsarReloj())
            } else {
                // (belleza 2) «Medir el pulso», en el cristal de los botones del reloj, con su corazón en coral
                Button { entreno.empezar() } label: {
                    HStack(spacing: 6) {
                        Image(systemName: "heart.fill").foregroundStyle(ColorReloj.coral)
                        Text("Medir el pulso").foregroundStyle(.white)
                    }
                    .font(.system(size: 15, weight: .semibold))
                    .frame(maxWidth: .infinity, minHeight: 44)
                    .background(Capsule().fill(ColorReloj.cristal))
                }
                .buttonStyle(PulsarReloj())
            }
            if entreno.sinPermiso {
                // (38) el aviso del permiso, con su icono
                Label("Para medir el pulso, permite a FBE Equipo usar Salud en los ajustes del reloj.", systemImage: "exclamationmark.circle")
                    .font(.caption2).foregroundStyle(ColorReloj.lavanda).labelStyle(NotaReloj()).lineSpacing(1.5)
            }
        }
    }
}

// MARK: - (1.0.10, F27) Los mensajes del chat

/// En Hoy: con quién hablas y lo último, para abrir el chat
struct EntradaMensajes: View {
    @EnvironmentObject var conexion: ConexionReloj
    var body: some View {
        NavigationLink { MensajesReloj() } label: {
            VStack(alignment: .leading, spacing: 4) {
                TituloSeccion(texto: conexion.coach ?? "Tu coach", icono: "bubble.left.and.bubble.right.fill")
                if let u = conexion.mensajes.last {
                    Text(u.mio ? "Tú: \(u.t)" : u.t).font(.system(size: 14)).foregroundStyle(.white).lineLimit(2)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .buttonStyle(.plain)
        .accessibilityHint("Abre los mensajes")
    }
}

/// Los últimos mensajes (los tuyos a la derecha, en morado) y, abajo, contestar: dictando o escribiendo, o con una respuesta
/// rápida. Lo manda el iPhone, aunque la app esté cerrada
struct MensajesReloj: View {
    @EnvironmentObject var conexion: ConexionReloj
    @State private var enviando = false
    @State private var aviso: String?
    static let rapidas = ["👍", "💪", "¡Gracias!", "Hecho ✅", "Ahora te escribo"]

    var body: some View {
        ScrollViewReader { lector in
            ScrollView {
                VStack(alignment: .leading, spacing: 6) {
                    ForEach(conexion.mensajes) { m in burbuja(m).id(m.id) }
                    if let aviso {
                        Text(aviso).font(.caption2).foregroundStyle(ColorReloj.lavanda).frame(maxWidth: .infinity).multilineTextAlignment(.center)
                    }
                    TextFieldLink(prompt: Text("Contestar")) {
                        Label("Contestar", systemImage: "mic.fill").frame(maxWidth: .infinity)
                    } onSubmit: { t in mandar(t) }
                    .disabled(enviando)
                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 6) {
                        ForEach(Self.rapidas, id: \.self) { r in
                            Button(r) { mandar(r) }.disabled(enviando).font(.system(size: 13, weight: .semibold))
                        }
                    }
                }
                .padding(.horizontal, 2)
            }
            .onAppear { if let id = conexion.mensajes.last?.id { lector.scrollTo(id, anchor: .bottom) } }
            .onChange(of: conexion.mensajes) { _, l in if let id = l.last?.id { withAnimation { lector.scrollTo(id, anchor: .bottom) } } }
        }
        .navigationTitle(conexion.coach ?? "Tu coach")
        .containerBackground(for: .navigation) { FondoReloj(tinte: ColorReloj.lila) }
    }

    private func burbuja(_ m: MensajeReloj) -> some View {
        VStack(alignment: m.mio ? .trailing : .leading, spacing: 2) {
            Text(m.t).font(.system(size: 14)).foregroundStyle(.white)
                .padding(.horizontal, 10).padding(.vertical, 6)
                .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(m.mio ? ColorReloj.morado : ColorReloj.tarjeta))
            if let f = m.fecha { Text(f, style: .time).font(.system(size: 10)).foregroundStyle(ColorReloj.lavanda.opacity(0.8)) }
        }
        .frame(maxWidth: .infinity, alignment: m.mio ? .trailing : .leading)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(m.mio ? "Tú: \(m.t)" : "\(conexion.coach ?? "Tu coach"): \(m.t)")
    }

    private func mandar(_ t: String) {
        guard !t.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, !enviando else { return }
        enviando = true
        aviso = "Enviando…"
        Task {
            let ok = await conexion.responder(t)
            aviso = ok ? nil : "No se ha podido enviar. Contesta desde el iPhone."
            enviando = false
        }
    }
}
