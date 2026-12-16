import SwiftUI
import WatchKit

/// (Apple Watch) Las pantallas del reloj, con el aire de los widgets: noche de fondo con la luz lila arriba, oro para lo de
/// hoy, verde para lo hecho, lavanda para lo programado y cifras estrechas. (Belleza 1-40, 12/12/2026: solo diseño, sin
/// textos nuevos.)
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
    static let ficha = Color.white.opacity(0.08)
    static let linea = Color.white.opacity(0.10)
}

extension Font {
    // (2) las cifras, estrechas y en negrita, como en los widgets y los marcadores de la app
    // (premium 302) del mismo ancho: la cuenta atrás y las series no bailan
    static func cifraReloj(_ tam: CGFloat) -> Font { .system(size: tam, weight: .bold).width(.condensed).monospacedDigit() }
}

/// (3) El fondo de cada pantalla: la noche con la luz lila arriba a la derecha y, si se pide, una luz del color del momento
/// abajo (lila en el descanso, oro en la serie)
struct FondoReloj: View {
    var tinte: Color? = nil
    @Environment(\.isLuminanceReduced) private var tenue
    var body: some View {
        // (excelsior 425) con la muñeca bajada (pantalla siempre encendida), el fondo pasa a negro: descansa la vista y la batería
        if tenue { Color.black.ignoresSafeArea() } else { luces }
    }
    private var luces: some View {
        ZStack {
            LinearGradient(colors: [ColorReloj.noche, ColorReloj.nocheHonda, .black], startPoint: .top, endPoint: .bottom)
            RadialGradient(colors: [ColorReloj.lila.opacity(0.28), .clear], center: .topTrailing, startRadius: 0, endRadius: 170)
            // (premium 301) una segunda luz, morada y muy tenue, abajo a la izquierda: el fondo gana profundidad
            if tinte == nil { RadialGradient(colors: [ColorReloj.morado.opacity(0.16), .clear], center: .bottomLeading, startRadius: 0, endRadius: 160) }
            if let t = tinte {
                RadialGradient(colors: [t.opacity(0.22), .clear], center: .bottomLeading, startRadius: 0, endRadius: 190)
            }
        }
        .ignoresSafeArea()
    }
}

/// (4) Las tarjetas de la lista: la tarjeta de la app con un filo de luz
struct TarjetaReloj: View {
    var resalte: Color? = nil
    @Environment(\.isLuminanceReduced) private var tenue
    var body: some View {
        // (excelsior 426) y las tarjetas, planas y sin halo
        if tenue {
            RoundedRectangle(cornerRadius: 16, style: .continuous).fill(Color.white.opacity(0.06))
                .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).strokeBorder((resalte ?? .white).opacity(resalte == nil ? 0.08 : 0.25), lineWidth: 1))
        } else { viva }
    }
    private var viva: some View {
        RoundedRectangle(cornerRadius: 16, style: .continuous)
            .fill(LinearGradient(colors: [ColorReloj.tarjeta.opacity(0.95), ColorReloj.noche.opacity(0.9)], startPoint: .topLeading, endPoint: .bottomTrailing))
            // (premium 303) un brillo arriba, como el cristal de la esfera
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(LinearGradient(colors: [Color.white.opacity(0.06), .clear], startPoint: .top, endPoint: .center)))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).strokeBorder((resalte ?? .white).opacity(resalte == nil ? 0.08 : 0.35), lineWidth: 1))
            // (premium 304) la tarjeta resaltada, con un halo de su color
            .shadow(color: (resalte ?? .clear).opacity(0.3), radius: 6)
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

/// Lo de hoy: la sesión con sus ejercicios y la semana (lo mismo que los widgets)
struct HoyReloj: View {
    @EnvironmentObject var conexion: ConexionReloj
    @EnvironmentObject var entreno: EntrenoReloj

    var body: some View {
        let d = conexion.datos
        List {
            if let h = d?.hoy, d?.fecha == FechaMadrid.dia(), let titulo = h.titulo {
                Section {
                    CabeceraHoy(h: h, titulo: titulo)
                        // (40) la tarjeta de lo de hoy se enciende en verde cuando la sesión está hecha
                        .listRowBackground(TarjetaReloj(resalte: h.estado == "hecha" ? ColorReloj.verde : nil))
                }
                if let ejercicios = h.ejercicios, !ejercicios.isEmpty {
                    Section {
                        ForEach(Array(ejercicios.enumerated()), id: \.offset) { i, e in
                            FilaEjercicio(numero: i + 1, e: e, hecha: h.estado == "hecha")
                                .listRowBackground(TarjetaReloj())
                        }
                    } header: {
                        TituloSeccion(texto: "Ejercicios", icono: "list.number")
                    }
                }
                if let s = d?.semana, s.total > 0 {
                    Section {
                        SemanaReloj(s: s)
                            .listRowBackground(TarjetaReloj())
                    } header: {
                        TituloSeccion(texto: "Tu semana", icono: "calendar")
                    }
                }
            } else {
                // (6) sin datos: un icono en su círculo y el texto, como los widgets vacíos
                VStack(alignment: .leading, spacing: 8) {
                    ZStack {
                        Circle().fill(ColorReloj.ficha)
                        Image(systemName: "arrow.up.forward.app.fill").font(.system(size: 15, weight: .semibold)).symbolRenderingMode(.hierarchical).foregroundStyle(ColorReloj.lila)
                    }
                    .frame(width: 32, height: 32)
                    // (premium 311) como los widgets vacíos: un aro punteado alrededor
                    .overlay(Circle().strokeBorder(ColorReloj.lila.opacity(0.3), style: StrokeStyle(lineWidth: 1, dash: [2, 3])).padding(-5))
                    .padding(5)
                    Text("Abre FBE Equipo en el iPhone para ver aquí tu sesión de hoy.")
                        .font(.footnote).foregroundStyle(ColorReloj.lavanda)
                }
                .padding(.vertical, 6)
                .listRowBackground(Color.clear)
            }
            Section {
                BotonEntreno()
                    .listRowBackground(Color.clear)
            } footer: {
                // (7) la nota de abajo, más discreta y con su corazón
                Label("Al empezar la sesión en el iPhone, el reloj se abre solo y mide tu pulso.", systemImage: "applewatch.radiowaves.left.and.right")
                    .font(.caption2).foregroundStyle(ColorReloj.lavanda.opacity(0.85))
                    .labelStyle(NotaReloj())
            }
        }
        // (premium 338) los bloques de la lista, más juntos: entra más de un vistazo
        .listSectionSpacing(.compact)
        .navigationTitle("FBE Equipo")
        .containerBackground(for: .navigation) { FondoReloj() }
    }
}

/// (8) El título de cada bloque: icono y texto en lila, pequeño
struct TituloSeccion: View {
    let texto: String
    let icono: String
    var body: some View {
        HStack(spacing: 4) {
            // (premium 305) el icono con su relieve y el título con aire entre letras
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
            // (premium 306) el icono de la nota, con su relieve
            configuration.icon.font(.system(size: 10, weight: .semibold)).symbolRenderingMode(.hierarchical).foregroundStyle(ColorReloj.lila)
            configuration.title
        }
    }
}

/// La tarjeta de lo de hoy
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
                    // (excelsior 424) al quedar hecha, el sello da un salto; (434) los iconos de adorno no se leen
                    Image(systemName: icono).font(.system(size: 10, weight: .bold))
                        .symbolEffect(.bounce, value: h.estado)
                        .accessibilityHidden(true)
                    // (premium 307) el día, con aire entre letras
                    Text(dia.uppercased()).font(.system(size: 12, weight: .semibold)).tracking(0.6).lineLimit(1)
                }
                .foregroundStyle(color)
            }
            // (10) el nombre de la sesión, grande y redondeado
            // (premium 308) el nombre, como un titular (letras grandes un punto más juntas) y en degradado
            Text(titulo).font(.system(.title3, design: .rounded).weight(.bold)).tracking(-0.3).foregroundStyle(LinearGradient(colors: [.white, ColorReloj.lavanda], startPoint: .top, endPoint: .bottom)).lineLimit(2).minimumScaleFactor(0.8)
            if let detalle = h.detalle, !detalle.isEmpty {
                // (premium 309) los puntos que separan, más suaves
                detalle.components(separatedBy: " · ").enumerated().reduce(Text("")) { t, x in
                    t + (x.offset > 0 ? Text(" · ").foregroundStyle(ColorReloj.lavanda.opacity(0.55)) : Text("")) + Text(x.element).foregroundStyle(ColorReloj.lavanda)
                }
                .font(.footnote).monospacedDigit().lineLimit(2)
            }
            // (11) el bloque en el que va, como en el widget grande
            if let sub = h.sub, !sub.isEmpty {
                Label(sub, systemImage: "calendar").font(.caption2).foregroundStyle(ColorReloj.lavanda.opacity(0.8)).labelStyle(NotaReloj()).lineLimit(2)
            }
            // (12) «Hecha», en una cápsula verde con su check
            if h.estado == "hecha" {
                Label("Hecha", systemImage: "checkmark.circle.fill")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(ColorReloj.verde)
                    .padding(.horizontal, 8).padding(.vertical, 3)
                    // (premium 310) la cápsula de «Hecha», en degradado y con su canto
                    .background(Capsule().fill(LinearGradient(colors: [ColorReloj.verde.opacity(0.26), ColorReloj.verde.opacity(0.12)], startPoint: .top, endPoint: .bottom)))
                    .overlay(Capsule().strokeBorder(ColorReloj.verde.opacity(0.35), lineWidth: 0.8))
                    .padding(.top, 2)
            }
        }
        .padding(.vertical, 4)
        // (excelsior 423) el día de descanso, una luna grande y tenue al fondo de la tarjeta, como en el widget
        .background(alignment: .bottomTrailing) {
            if h.estado == "descanso" {
                Image(systemName: "moon.stars.fill").font(.system(size: 46))
                    .foregroundStyle(LinearGradient(colors: [ColorReloj.lila, ColorReloj.morado], startPoint: .topTrailing, endPoint: .bottomLeading))
                    .opacity(0.22).offset(x: 4, y: 6).accessibilityHidden(true)
            }
        }
        .accessibilityElement(children: .combine)
    }
}

/// (13) Cada ejercicio con su número en un círculo (o el check si la sesión está hecha) y lo que toca en cifras estrechas
struct FilaEjercicio: View {
    let numero: Int
    let e: DatosWidgets.Ejercicio
    let hecha: Bool
    var body: some View {
        HStack(alignment: .top, spacing: 8) {
            ZStack {
                if hecha {
                    Image(systemName: "checkmark.circle.fill").resizable()
                        .foregroundStyle(LinearGradient(colors: [ColorReloj.verde, ColorReloj.verdeHondo], startPoint: .top, endPoint: .bottom))
                } else {
                    // (premium 312) el primero, en oro con degradado y su halo; (313) los demás, en un aro fino
                    if numero == 1 {
                        Circle().fill(LinearGradient(colors: [ColorReloj.oro, ColorReloj.oroHondo], startPoint: .top, endPoint: .bottom))
                            .shadow(color: ColorReloj.oro.opacity(0.45), radius: 3)
                    } else {
                        Circle().strokeBorder(ColorReloj.linea, lineWidth: 1.2)
                    }
                    Text("\(numero)").font(.cifraReloj(12)).foregroundStyle(numero == 1 ? ColorReloj.noche : ColorReloj.lavanda)
                }
            }
            .frame(width: 20, height: 20)
            .padding(.top, 1)
            VStack(alignment: .leading, spacing: 1) {
                // (premium 314) el nombre del ejercicio, un punto más junto
                Text(e.n).font(.system(size: 15, weight: .semibold)).tracking(-0.2).lineLimit(2)
                if let p = e.p, !p.isEmpty {
                    Text(p).font(.cifraReloj(14)).foregroundStyle(hecha ? ColorReloj.lavanda : ColorReloj.oro.opacity(0.9))
                }
            }
        }
        .padding(.vertical, 2)
        .accessibilityElement(children: .combine)
    }
}

/// (14) La semana como en los widgets: siete círculos (verde lo hecho, oro hoy, punteado lo programado) y la cifra grande
struct SemanaReloj: View {
    let s: DatosWidgets.Semana
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                // (premium 315) la cifra de la semana, en degradado
                (Text("\(s.hechas)").font(.cifraReloj(26)).foregroundStyle(LinearGradient(colors: [.white, ColorReloj.lavanda], startPoint: .top, endPoint: .bottom))
                 + Text(" de \(s.total) sesiones").font(.footnote).foregroundStyle(ColorReloj.lavanda))
                    // (excelsior 419) al cambiar, las cifras de la semana y de la racha ruedan en vez de saltar
                    .contentTransition(.numericText(value: Double(s.hechas)))
                Spacer(minLength: 0)
                // (15) la racha de semanas, con su llama, si la hay
                if let r = s.racha, r > 0 {
                    HStack(spacing: 2) {
                        // (premium 316) con cuatro semanas seguidas o más, la llama arde más
                        Image(systemName: "flame.fill").font(.system(size: 12, weight: .bold)).foregroundStyle(LinearGradient(colors: [ColorReloj.oro, ColorReloj.coralHondo], startPoint: .top, endPoint: .bottom))
                            .shadow(color: ColorReloj.coral.opacity(r >= 4 ? 0.6 : 0.3), radius: r >= 4 ? 5 : 3)
                        Text("\(r)").font(.cifraReloj(16)).foregroundStyle(.white)
                            .contentTransition(.numericText(value: Double(r)))
                    }
                    .accessibilityHidden(true)
                }
            }
            if s.dias.count == 7 {
                HStack(spacing: 0) {
                    ForEach(Array(s.dias.enumerated()), id: \.offset) { i, dia in
                        VStack(spacing: 2) {
                            ZStack {
                                // (16) los días hechos seguidos, unidos por una línea
                                HStack(spacing: 0) {
                                    // (premium 317) la línea, de turquesa a verde, como en los widgets
                                    Rectangle().fill(unido(i, i - 1) ? AnyShapeStyle(LinearGradient(colors: [ColorReloj.turquesa.opacity(0.55), ColorReloj.verde.opacity(0.6)], startPoint: .leading, endPoint: .trailing)) : AnyShapeStyle(Color.clear))
                                    Rectangle().fill(unido(i, i + 1) ? AnyShapeStyle(LinearGradient(colors: [ColorReloj.verde.opacity(0.6), ColorReloj.turquesa.opacity(0.55)], startPoint: .leading, endPoint: .trailing)) : AnyShapeStyle(Color.clear))
                                }
                                .frame(height: 2)
                                PuntoDiaReloj(estado: dia.e, pasado: pasado(i))
                            }
                            .frame(height: 18)
                            // (premium 320) las letras de lo hecho, en verde; las de los días por venir, más suaves
                            Text(dia.l).font(.system(size: 10, weight: dia.e == "hoy" ? .heavy : .semibold))
                                .foregroundStyle(dia.e == "hoy" ? ColorReloj.oro : dia.e == "hecho" ? ColorReloj.verde : pasado(i) ? ColorReloj.lavanda.opacity(0.8) : ColorReloj.lavanda.opacity(0.5))
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
                .accessibilityHidden(true)
            }
        }
        .padding(.vertical, 4)
    }
    private func hecho(_ i: Int) -> Bool { s.dias.indices.contains(i) && s.dias[i].e == "hecho" }
    private func unido(_ a: Int, _ b: Int) -> Bool { hecho(a) && hecho(b) }
    private func pasado(_ i: Int) -> Bool { (s.dias.firstIndex { $0.e == "hoy" }).map { i < $0 } ?? false }
}

/// Un día de la semana
struct PuntoDiaReloj: View {
    let estado: String
    let pasado: Bool
    var body: some View {
        switch estado {
        case "hecho":
            Image(systemName: "checkmark.circle.fill").resizable()
                .foregroundStyle(LinearGradient(colors: [ColorReloj.verde, ColorReloj.verdeHondo], startPoint: .top, endPoint: .bottom))
                .frame(width: 18, height: 18)
        case "hoy":
            // (17) hoy, en oro con su halo y un punto de luz en medio
            ZStack {
                // (premium 318) hoy, en degradado y con un aro fino alrededor
                Circle().strokeBorder(ColorReloj.oro.opacity(0.35), lineWidth: 1).padding(-2.5)
                Circle().fill(LinearGradient(colors: [ColorReloj.oro, ColorReloj.oroHondo], startPoint: .top, endPoint: .bottom)).shadow(color: ColorReloj.oro.opacity(0.6), radius: 4)
                Circle().fill(Color.white.opacity(0.9)).frame(width: 4.5, height: 4.5)
            }
            .frame(width: 18, height: 18)
        case "prog":
            Circle().strokeBorder(ColorReloj.lavanda.opacity(0.8), style: StrokeStyle(lineWidth: 1.4, dash: [2.6, 2.2]))
                // (premium 319) lo programado, con un velo que se apaga hacia abajo
                .background(Circle().fill(LinearGradient(colors: [ColorReloj.lavanda.opacity(0.18), ColorReloj.lavanda.opacity(0.04)], startPoint: .top, endPoint: .bottom)))
                .frame(width: 18, height: 18)
        default:
            if pasado {
                Circle().fill(ColorReloj.lavanda.opacity(0.35)).frame(width: 5, height: 5)
            } else {
                Circle().fill(ColorReloj.lavanda.opacity(0.12)).frame(width: 18, height: 18)
            }
        }
    }
}

/// La sesión en vivo: el ejercicio, la serie que toca, el descanso y el pulso
struct SesionReloj: View {
    let vivo: SesionVivaReloj
    @EnvironmentObject var entreno: EntrenoReloj
    @EnvironmentObject var conexion: ConexionReloj

    private var enDescanso: Bool { vivo.modo == "descanso" && (vivo.fin.map { $0 > Date() } ?? false) }
    /// (excelsior 412) los diez últimos segundos del descanso
    private var ultimos: Bool { enDescanso && (vivo.fin.map { $0.timeIntervalSinceNow <= 10 } ?? false) }
    /// Se vuelve a pintar a falta de diez segundos y justo al acabar el descanso (ver .task más abajo)
    @State private var marca = 0
    @Environment(\.accessibilityReduceMotion) private var quieto

    var body: some View {
        let _ = marca   // (se lee para que la pantalla se vuelva a pintar en esos dos momentos)
        // (16/12/2026) el lector, para que «¿Qué RPE?» quede entera a la vista al abrirse (con el check y «Saltar»)
        ScrollViewReader { lector in
        ScrollView {
            // (premium 339) un punto más de aire entre las piezas de la sesión
            VStack(alignment: .leading, spacing: 8) {
                // (18) la sesión con su icono de pesa, en lila
                if let s = vivo.sesion {
                    HStack(spacing: 4) {
                        // (premium 321) las pesas en su pastilla y el nombre con aire entre letras
                        Image(systemName: "dumbbell.fill").font(.system(size: 9, weight: .bold))
                            .frame(width: 17, height: 17).background(RoundedRectangle(cornerRadius: 5, style: .continuous).fill(ColorReloj.lila.opacity(0.2)))
                            .accessibilityHidden(true)
                        Text(s.uppercased()).font(.system(size: 12, weight: .semibold)).tracking(0.6).lineLimit(1)
                    }
                    .foregroundStyle(ColorReloj.lila)
                }
                // (19) el ejercicio, grande y redondeado
                if let e = vivo.ejercicio ?? vivo.ahora {
                    // (premium 322) el ejercicio, como un titular y en degradado
                    Text(e).font(.system(.title3, design: .rounded).weight(.bold)).tracking(-0.3).foregroundStyle(LinearGradient(colors: [.white, ColorReloj.lavanda], startPoint: .top, endPoint: .bottom)).lineLimit(2).minimumScaleFactor(0.8)
                        // (excelsior 416) al cambiar de ejercicio, el nombre se desenfoca y aparece el nuevo (con «reducir
                        // movimiento», un fundido: 430)
                        .id(e)
                        .transition(quieto ? AnyTransition.opacity : AnyTransition(.blurReplace))
                }
                if enDescanso, let fin = vivo.fin {
                    DescansoReloj(ini: vivo.ini, fin: fin, ultimos: ultimos)
                    BotonesDescanso()
                    // (20) lo que viene luego, con su flecha y más pequeño
                    if let siguiente = vivo.serie {
                        Label("Luego: \(siguiente)", systemImage: "arrow.turn.down.right")
                            .font(.caption2).foregroundStyle(ColorReloj.lavanda).labelStyle(NotaReloj()).lineLimit(2)
                            // (excelsior 584) lo que viene luego cambia con un fundido
                            .id(siguiente)
                            .transition(.opacity)
                    }
                } else if let serie = vivo.serie {
                    // (21) la serie que toca, en una ficha de oro con su icono
                    Label(serie, systemImage: "repeat")
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(ColorReloj.oro)
                        .labelStyle(NotaReloj())
                        .lineLimit(2)
                        .padding(.horizontal, 9).padding(.vertical, 6)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        // (premium 323) la ficha de la serie, en degradado y con un brillo arriba
                        .background(RoundedRectangle(cornerRadius: 12, style: .continuous).fill(LinearGradient(colors: [ColorReloj.oro.opacity(0.2), ColorReloj.oro.opacity(0.08)], startPoint: .top, endPoint: .bottom)))
                        .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).fill(LinearGradient(colors: [Color.white.opacity(0.07), .clear], startPoint: .top, endPoint: .center)))
                        .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).strokeBorder(ColorReloj.oro.opacity(0.3), lineWidth: 1))
                        // (excelsior 415) la serie nueva entra desde abajo y empuja a la anterior
                        .id(serie)
                        .transition(quieto ? .opacity : .push(from: .bottom))
                }
                // (nativas 4) el tempo de la serie, en la muñeca
                if !enDescanso, let t = vivo.tempo, TempoReloj.fases(t) != nil {
                    BotonTempo(tempo: t, reps: vivo.reps ?? 8)
                }
                // (tanda de diciembre) apuntarla desde aquí: kilos y repeticiones con la corona, y «Hecha»
                // (nativas 5) también sin el iPhone, con las series que trajo: se apuntan al volver a tenerlo cerca
                if !enDescanso, vivo.marca != nil, conexion.alcanzable || !vivo.plan.isEmpty {
                    SerieHechaReloj(vivo: vivo) {
                        withAnimation(quieto ? nil : .smooth(duration: 0.25)) { lector.scrollTo(SerieHechaReloj.idRpe, anchor: .bottom) }
                    }
                }
                if !conexion.alcanzable, conexion.sinIphone > 0 {
                    Label("Sin el iPhone: se apunta al volver", systemImage: "iphone.slash")
                        .font(.caption2).foregroundStyle(ColorReloj.lavanda).labelStyle(NotaReloj()).lineLimit(2)
                        .padding(.horizontal, 8).padding(.vertical, 4)
                        .background(Capsule().fill(ColorReloj.lila.opacity(0.14)))
                }
                if let h = vivo.hechas, let t = vivo.total, t > 0 {
                    ProgresoReloj(hechas: h, total: t)
                }
                // (premium 340) una raya que se apaga separa el pulso de lo de la sesión
                Rectangle().fill(LinearGradient(colors: [.clear, ColorReloj.linea, .clear], startPoint: .leading, endPoint: .trailing)).frame(height: 1)
                PulsoReloj()
                BotonEntreno()
                    .padding(.top, 2)
            }
            .padding(.horizontal, 4)
            // (22) los cambios de serie a descanso, sin saltos
            .animation(.smooth(duration: 0.3), value: vivo)
        }
        }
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
        .navigationTitle("Sesión")
        .navigationBarTitleDisplayMode(.inline)
        // (23) la luz de abajo cambia de color: lila en el descanso, oro en la serie
        .containerBackground(for: .navigation) { FondoReloj(tinte: enDescanso ? ColorReloj.lila : ColorReloj.oro) }
    }
}

/// (24) El descanso como en la pantalla bloqueada: el aro que se vacía con la luna dentro y la cuenta atrás en oro
struct DescansoReloj: View {
    let ini: Date?
    let fin: Date
    /// Los diez últimos segundos
    var ultimos = false
    @Environment(\.isLuminanceReduced) private var tenue
    @Environment(\.accessibilityReduceMotion) private var quieto
    var body: some View {
        HStack(alignment: .center, spacing: 10) {
            ZStack {
                if let ini, ini < fin {
                    ProgressView(timerInterval: ini...fin, countsDown: true, label: { EmptyView() }, currentValueLabel: { EmptyView() })
                        .progressViewStyle(.circular)
                        // (excelsior 412) en los diez últimos segundos, el aro pasa de lila a oro, como en la pantalla bloqueada
                        .tint(ultimos ? ColorReloj.oro : ColorReloj.lila)
                } else {
                    Circle().stroke(ColorReloj.lila.opacity(0.35), lineWidth: 4)
                }
                // (premium 324) la luna con su brillo, y un aro de luz muy fino por fuera
                Image(systemName: "moon.fill").font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(LinearGradient(colors: [.white, ColorReloj.lavanda, ColorReloj.lila], startPoint: .topLeading, endPoint: .bottomTrailing))
                    .shadow(color: ColorReloj.lila.opacity(tenue ? 0 : 0.6), radius: 4)
                    // (excelsior 413) y la luna late: queda poco
                    .symbolEffect(.pulse, isActive: ultimos && !quieto && !tenue)
                Circle().strokeBorder(ColorReloj.lila.opacity(0.2), lineWidth: 1).padding(-4)
            }
            .frame(width: 44, height: 44)
            .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 0) {
                // (25) «Descanso» con el icono del cronómetro
                Label("Descanso", systemImage: "timer").font(.caption2).foregroundStyle(ColorReloj.lavanda).labelStyle(NotaReloj())
                // (26) la cuenta atrás en cifras estrechas, con una sombra de oro
                Text(timerInterval: Date()...fin, countsDown: true)
                    // (premium 325) la cuenta atrás, con las cifras grandes un punto más juntas
                    .font(.cifraReloj(42)).tracking(-1)
                    .monospacedDigit()
                    .foregroundStyle(LinearGradient(colors: [ColorReloj.oro, ColorReloj.oroHondo], startPoint: .top, endPoint: .bottom))
                    // (excelsior 427) con la muñeca bajada, la cuenta atrás sin resplandor: se lee igual y no deslumbra
                    .shadow(color: ColorReloj.oro.opacity(tenue ? 0 : 0.35), radius: 6)
                    .lineLimit(1).minimumScaleFactor(0.7)
                    // (excelsior 432) VoiceOver sabe que cambia cada segundo y no la repite sin parar
                    .accessibilityAddTraits(.updatesFrequently)
            }
        }
    }
}

/// (27) Las series hechas: barra de verde a turquesa con un punto de luz al final y la cifra estrecha
struct ProgresoReloj: View {
    let hechas: Int
    let total: Int
    @Environment(\.accessibilityReduceMotion) private var quieto
    var body: some View {
        let v = Double(min(hechas, total)) / Double(total)
        let completa = hechas >= total
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 4) {
                (Text("\(hechas)").font(.cifraReloj(16)).foregroundStyle(completa ? ColorReloj.oro : .white)
                 + Text(" de \(total) series").font(.caption2).foregroundStyle(ColorReloj.lavanda))
                    .contentTransition(.numericText(value: Double(hechas)))
                    // (excelsior 435) al apuntar una serie, la cifra da un pequeño salto
                    .phaseAnimator([false, true], trigger: hechas) { vista, sube in vista.scaleEffect(sube && !quieto ? 1.12 : 1, anchor: .leading) } animation: { sube in sube ? .spring(duration: 0.18) : .spring(duration: 0.35, bounce: 0.4) }
                // (excelsior 418) con todas hechas, unos destellos de oro que saltan
                if completa {
                    Image(systemName: "sparkles").font(.system(size: 11, weight: .bold)).foregroundStyle(ColorReloj.oro)
                        .symbolEffect(.bounce, value: completa)
                        .transition(.scale.combined(with: .opacity))
                        .accessibilityHidden(true)
                }
            }
            GeometryReader { g in
                ZStack(alignment: .leading) {
                    // (premium 326) la pista, hundida
                    Capsule().fill(ColorReloj.ficha.shadow(.inner(color: Color.black.opacity(0.5), radius: 1, y: 0.5)))
                    if v > 0 {
                        let w = max(6, g.size.width * v)
                        // (premium 327) la barra, con un brillo arriba
                        // (excelsior 417) con todas las series hechas, la barra se vuelve de oro
                        Capsule().fill(LinearGradient(colors: completa ? [ColorReloj.oro, ColorReloj.oroHondo] : [ColorReloj.verde, ColorReloj.turquesa], startPoint: .leading, endPoint: .trailing))
                            .overlay(Capsule().fill(LinearGradient(colors: [Color.white.opacity(0.3), .clear], startPoint: .top, endPoint: .center)))
                            .frame(width: w)
                        Circle().fill(Color.white.opacity(0.9)).frame(width: 6, height: 6)
                            .shadow(color: ColorReloj.turquesa.opacity(0.9), radius: 3)
                            .offset(x: w - 6)
                    }
                }
            }
            .frame(height: 6)
            // (28) la barra avanza con un muelle al apuntar una serie
            .animation(.spring(duration: 0.5), value: hechas)
        }
        .accessibilityElement(children: .combine)
    }
}

/// «+30 s» y «Saltar», como en la pantalla bloqueada (los hace el iPhone)
struct BotonesDescanso: View {
    @EnvironmentObject var conexion: ConexionReloj
    @Environment(\.isLuminanceReduced) private var tenue

    var body: some View {
        if conexion.alcanzable || conexion.sinIphone > 0 {
            HStack(spacing: 6) {
                // (29) «+30 s» en morado con su borde; (30) «Saltar» en oro con su icono, como los botones de los widgets
                Button { conexion.mandarAccion("mas30") } label: {
                    // (premium 328) «+30 s», con las cifras de la app
                    Text("+30 s").font(.cifraReloj(18)).frame(maxWidth: .infinity, minHeight: 38)
                        .foregroundStyle(.white)
                        .background(Capsule().fill(ColorReloj.morado.opacity(0.45)))
                        .overlay(Capsule().strokeBorder(ColorReloj.lila.opacity(0.55), lineWidth: 1))
                }
                Button { conexion.mandarAccion("saltar") } label: {
                    HStack(spacing: 4) {
                        Image(systemName: "forward.end.fill").font(.system(size: 11, weight: .heavy))
                        Text("Saltar").font(.system(size: 15, weight: .semibold))
                    }
                    .frame(maxWidth: .infinity, minHeight: 38)
                    .foregroundStyle(ColorReloj.noche)
                    .background(
                        Capsule().fill(LinearGradient(colors: [ColorReloj.oro, ColorReloj.oroHondo], startPoint: .top, endPoint: .bottom))
                            .overlay(Capsule().fill(LinearGradient(colors: [Color.white.opacity(0.3), .clear], startPoint: .top, endPoint: .center)))
                            // (premium 329) un bisel oscuro abajo y su sombra de oro: el botón tiene grosor
                            .overlay(Capsule().strokeBorder(LinearGradient(colors: [.clear, .clear, ColorReloj.oroHondo], startPoint: .top, endPoint: .bottom), lineWidth: 1))
                            .shadow(color: ColorReloj.oroHondo.opacity(0.45), radius: 5, y: 2)
                    )
                }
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
            HStack(spacing: 6) {
                Image(systemName: t.activo ? "stop.fill" : "metronome.fill").font(.system(size: 12, weight: .bold))
                if t.activo, let f = t.fase {
                    Text("\(Self.nombres[f]) · \(t.rep)/\(reps)").font(.system(size: 14, weight: .semibold)).monospacedDigit()
                } else {
                    Text(t.activo ? "Parar" : "Tempo \(tempo)").font(.system(size: 14, weight: .semibold))
                }
            }
            .frame(maxWidth: .infinity, minHeight: 36)
            .foregroundStyle(.white)
            // (belleza de lo nuevo, 14/12/2026, noche) cada fase con su color (baja en lila, pausa en oro, sube en verde)
            // y, debajo, una raya con las repeticiones que lleva
            .background(Capsule().fill(color.opacity(t.activo ? 0.75 : 0.4)))
            .overlay(Capsule().strokeBorder((t.activo ? color : ColorReloj.lila).opacity(0.6), lineWidth: 1))
            .overlay(alignment: .bottom) {
                if t.activo, reps > 0 {
                    GeometryReader { g in
                        Capsule().fill(Color.white.opacity(0.85))
                            .frame(width: max(4, g.size.width * CGFloat(min(t.rep, reps)) / CGFloat(reps)), height: 2)
                    }
                    .frame(height: 2).padding(.horizontal, 14).padding(.bottom, 4)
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
struct SerieHechaReloj: View {
    let vivo: SesionVivaReloj
    /// (16/12/2026) al abrirse «¿Qué RPE?», la pantalla baja hasta ella (SesionReloj)
    var alPreguntar: (() -> Void)? = nil
    static let idRpe = "pregunta-rpe"
    @EnvironmentObject var conexion: ConexionReloj
    @State private var kg: Double = 0
    @State private var reps: Double = 0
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
            if ConexionReloj.abrirRpe, let r = vivo.rpe { rpe = r; pideRpe = true }
            #endif
        }
        .onChange(of: vivo.marca) { _, _ in leer() }
    }

    /// Los kilos, las repeticiones y «Hecha»
    private var apuntar: some View {
        VStack(spacing: 6) {
            HStack(spacing: 6) {
                if conKg { cifra(numero(kg), ud: vivo.unidad == "lb" ? "lb" : "kg", activa: cambiaKg) { cambiaKg = true } }
                cifra("\(Int(reps))", ud: Int(reps) == 1 ? "rep." : "reps.", activa: !cambiaKg || !conKg) { cambiaKg = false }
            }
            .focusable()
            .digitalCrownRotation(cambiaKg && conKg ? $kg : $reps, from: 0, through: cambiaKg && conKg ? 1000 : 100,
                                  by: cambiaKg && conKg ? paso : 1, sensitivity: .low, isContinuous: false, isHapticFeedbackEnabled: true)
            Button {
                guard let m = vivo.marca else { return }
                // (16/12/2026) con RPE en la pauta, antes de mandarla se pregunta (empieza en el de la pauta)
                if let r = vivo.rpe {
                    rpe = r
                    WKInterfaceDevice.current().play(.click)
                    withAnimation(quieto ? nil : .smooth(duration: 0.25)) { pideRpe = true }
                    return
                }
                mandar(m, rpe: nil)
            } label: {
                Label("Hecha", systemImage: "checkmark").font(.system(size: 16, weight: .bold))
                    .frame(maxWidth: .infinity, minHeight: 40)
                    .foregroundStyle(ColorReloj.noche)
                    .background(Capsule().fill(LinearGradient(colors: [ColorReloj.oro, ColorReloj.oroHondo], startPoint: .top, endPoint: .bottom)))
            }
            .buttonStyle(PulsarReloj())
            .disabled(enviada != nil && enviada == vivo.marca)
            .opacity(tenue ? 0.4 : 1)
        }
    }

    /// (16/12/2026) «¿Qué RPE?»: el número grande con la corona; el check la apunta con él y «Saltar», sin él
    private func preguntaRpe(_ m: String) -> some View {
        VStack(spacing: 6) {
            Text("¿Qué RPE?").font(.system(size: 13, weight: .semibold)).foregroundStyle(ColorReloj.lavanda)
                .frame(maxWidth: .infinity, alignment: .leading)
            Text(numero(rpe)).font(.cifraReloj(30)).foregroundStyle(.white)
                .contentTransition(.numericText(value: rpe))
                .frame(maxWidth: .infinity, minHeight: 48)
                .background(RoundedRectangle(cornerRadius: 12, style: .continuous).fill(ColorReloj.tarjeta.opacity(0.9)))
                .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).strokeBorder(ColorReloj.oro, lineWidth: 1.5))
                .focusable()
                .focused($focoRpe)
                .digitalCrownRotation($rpe, from: 6, through: 10, by: 0.5, sensitivity: .low, isContinuous: false, isHapticFeedbackEnabled: true)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("RPE \(numero(rpe))")
                .accessibilityHint("Gira la corona para cambiarlo")
                .accessibilityAdjustableAction { d in
                    switch d {
                    case .increment: rpe = min(10, rpe + 0.5)
                    case .decrement: rpe = max(6, rpe - 0.5)
                    default: break
                    }
                }
            HStack(spacing: 6) {
                Button { mandar(m, rpe: rpe) } label: {
                    Image(systemName: "checkmark").font(.system(size: 16, weight: .bold))
                        .frame(maxWidth: .infinity, minHeight: 40)
                        .foregroundStyle(ColorReloj.noche)
                        .background(Capsule().fill(LinearGradient(colors: [ColorReloj.oro, ColorReloj.oroHondo], startPoint: .top, endPoint: .bottom)))
                }
                .buttonStyle(PulsarReloj())
                .accessibilityLabel("Hecha")
                Button { mandar(m, rpe: nil) } label: {
                    Text("Saltar").font(.system(size: 15, weight: .semibold))
                        .frame(maxWidth: .infinity, minHeight: 40)
                        .foregroundStyle(.white)
                        .background(Capsule().fill(ColorReloj.tarjeta.opacity(0.9)))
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
    }
    private func numero(_ v: Double) -> String {
        v == v.rounded() ? String(Int(v)) : String(format: "%.1f", v).replacingOccurrences(of: ".", with: ",")
    }
    private func cifra(_ texto: String, ud: String, activa: Bool, tocar: @escaping () -> Void) -> some View {
        Button(action: tocar) {
            HStack(alignment: .firstTextBaseline, spacing: 2) {
                Text(texto).font(.cifraReloj(22)).foregroundStyle(.white)
                Text(ud).font(.system(size: 11, weight: .semibold)).foregroundStyle(ColorReloj.lavanda)
            }
            .frame(maxWidth: .infinity, minHeight: 40)
            .background(RoundedRectangle(cornerRadius: 12, style: .continuous).fill(ColorReloj.tarjeta.opacity(activa ? 0.9 : 0.45)))
            .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).strokeBorder(activa ? ColorReloj.oro : Color.clear, lineWidth: 1.5))
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(texto) \(ud)")
        .accessibilityHint(activa ? "Gira la corona para cambiarlo" : "Toca para cambiarlo con la corona")
    }
}

/// Al pulsar, se hunde un poco
struct PulsarReloj: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.94 : 1)
            .opacity(configuration.isPressed ? 0.85 : 1)
            // (premium 330) y se oscurece un poco
            .brightness(configuration.isPressed ? -0.06 : 0)
            .animation(.snappy(duration: 0.15), value: configuration.isPressed)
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
                    style: StrokeStyle(lineWidth: 1.6, lineCap: .round, lineJoin: .round))
        }
        .accessibilityHidden(true)
    }
}

struct PulsoReloj: View {
    @EnvironmentObject var entreno: EntrenoReloj
    @Environment(\.isLuminanceReduced) private var tenue
    @Environment(\.accessibilityReduceMotion) private var quieto

    var body: some View {
        // (excelsior 420) la ficha del pulso aparece creciendo un poco, no de golpe
        contenido.animation(.smooth(duration: 0.3), value: entreno.bpm != nil)
    }

    /// (excelsior 411) El corazón late al ritmo de verdad: un latido por pulsación (de 40 a 220). (429) Con la muñeca bajada
    /// y (430) con «reducir movimiento», quieto.
    @ViewBuilder private func corazon(_ bpm: Int) -> some View {
        let dibujo = Image(systemName: "heart.fill")
            .font(.system(size: 18, weight: .bold))
            .foregroundStyle(LinearGradient(colors: [ColorReloj.coral, ColorReloj.coralHondo], startPoint: .top, endPoint: .bottom))
            .shadow(color: ColorReloj.coral.opacity(tenue ? 0 : 0.55), radius: 4)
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
            // (32) el pulso en su ficha coral: (33) el corazón late con cada lectura nueva, (34) cifra estrecha que cambia sin saltos
            HStack(alignment: .firstTextBaseline, spacing: 5) {
                // (premium 333) el corazón, con su brillo
                corazon(bpm)
                // (premium 332) la cifra del pulso, en degradado
                Text("\(bpm)").font(.cifraReloj(32)).monospacedDigit().foregroundStyle(LinearGradient(colors: [.white, ColorReloj.coral.opacity(0.9)], startPoint: .top, endPoint: .bottom))
                    .contentTransition(.numericText(value: Double(bpm)))
                    .animation(.snappy, value: bpm)
                    // (excelsior 433) VoiceOver sabe que el pulso cambia a menudo
                    .accessibilityAddTraits(.updatesFrequently)
                // (premium 334) la unidad, con aire entre letras
                Text("ppm").font(.caption2).tracking(0.4).foregroundStyle(ColorReloj.lavanda)
                Spacer(minLength: 4)
                // (excelsior 422) a la derecha, la línea de las últimas lecturas: se ve si sube o baja
                if entreno.historial.count >= 3 && !tenue {
                    LineaPulso(valores: entreno.historial).frame(width: 44, height: 20).alignmentGuide(.firstTextBaseline) { d in d[.bottom] - 3 }
                }
            }
            .padding(.horizontal, 10).padding(.vertical, 5)
            // (premium 331) la ficha del pulso, en degradado coral
            .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(LinearGradient(colors: [ColorReloj.coral.opacity(0.22), ColorReloj.coral.opacity(0.08)], startPoint: .topLeading, endPoint: .bottomTrailing)))
            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(ColorReloj.coral.opacity(0.28), lineWidth: 1))
            .accessibilityElement(children: .combine)
            .transition(.scale(scale: 0.92).combined(with: .opacity))
        } else if entreno.activo {
            // (35) mientras busca el pulso, el corazón palpita despacio
            Label("Midiendo el pulso…", systemImage: "heart")
                .font(.caption).foregroundStyle(ColorReloj.lavanda)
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
        VStack(alignment: .leading, spacing: 4) {
            if entreno.activo {
                // (36) «Dejar de medir», en coral y con su borde, sin el rojo del sistema
                Button { entreno.terminar(tacto: true) } label: {
                    Label("Dejar de medir", systemImage: "stop.fill")
                        .font(.system(size: 15, weight: .semibold))
                        .frame(maxWidth: .infinity, minHeight: 40)
                        .foregroundStyle(ColorReloj.coral)
                        // (premium 335) «Dejar de medir», con un velo coral en degradado
                        .background(Capsule().fill(LinearGradient(colors: [ColorReloj.coral.opacity(0.18), ColorReloj.coral.opacity(0.06)], startPoint: .top, endPoint: .bottom)))
                        .overlay(Capsule().strokeBorder(ColorReloj.coral.opacity(0.45), lineWidth: 1))
                }
                .buttonStyle(PulsarReloj())
            } else {
                // (37) «Medir el pulso», cápsula morada con brillo arriba y su corazón
                Button { entreno.empezar() } label: {
                    Label("Medir el pulso", systemImage: "heart.fill")
                        .font(.system(size: 15, weight: .semibold))
                        .frame(maxWidth: .infinity, minHeight: 40)
                        .foregroundStyle(.white)
                        .background(
                            Capsule().fill(LinearGradient(colors: [ColorReloj.morado, ColorReloj.morado.opacity(0.75)], startPoint: .top, endPoint: .bottom))
                                .overlay(Capsule().fill(LinearGradient(colors: [Color.white.opacity(0.22), .clear], startPoint: .top, endPoint: .center)))
                                // (premium 336) un bisel oscuro abajo: el botón tiene grosor
                                .overlay(Capsule().strokeBorder(LinearGradient(colors: [.clear, .clear, Color.black.opacity(0.35)], startPoint: .top, endPoint: .bottom), lineWidth: 1))
                                .shadow(color: ColorReloj.morado.opacity(0.5), radius: 6, y: 2)
                        )
                }
                .buttonStyle(PulsarReloj())
            }
            if entreno.sinPermiso {
                // (38) el aviso del permiso, con su icono
                // (premium 337) con un poco más de aire entre líneas
                Label("Para medir el pulso, permite a FBE Equipo usar Salud en los ajustes del reloj.", systemImage: "exclamationmark.circle")
                    .font(.caption2).foregroundStyle(ColorReloj.lavanda).labelStyle(NotaReloj()).lineSpacing(1.5)
            }
        }
    }
}
