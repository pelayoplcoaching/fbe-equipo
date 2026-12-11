import SwiftUI
import WidgetKit

/// (Widgets) Los colores y las piezas comunes, los de la app (lienzo «Widgets de FBE Equipo»): noche de fondo, oro para
/// lo de hoy, verde para lo hecho y lavanda para lo programado. Cifras con la letra estrecha.
enum Paleta {
    static let noche = Color(red: 0x1E / 255, green: 0x15 / 255, blue: 0x48 / 255)
    static let nocheHonda = Color(red: 0x14 / 255, green: 0x0E / 255, blue: 0x33 / 255)
    static let tarjeta = Color(red: 0x2B / 255, green: 0x20 / 255, blue: 0x70 / 255)
    static let morado = Color(red: 0x54 / 255, green: 0x38 / 255, blue: 0xD8 / 255)
    static let lila = Color(red: 0xA0 / 255, green: 0x8C / 255, blue: 0xFF / 255)
    static let lavanda = Color(red: 0xB9 / 255, green: 0xB2 / 255, blue: 0xD6 / 255)
    static let tenue = Color(red: 0x8F / 255, green: 0x87 / 255, blue: 0xB5 / 255)
    /// (Mejoras visuales, 11/12) el gris de los textos secundarios sobre papel, más oscuro para que se lea a 12 puntos
    static let tenueClaro = Color(red: 0x6A / 255, green: 0x62 / 255, blue: 0x92 / 255)
    static let blanco = Color(red: 0xF1 / 255, green: 0xF0 / 255, blue: 0xF6 / 255)
    static let verde = Color(red: 0x3D / 255, green: 0xC2 / 255, blue: 0x7B / 255)
    static let verdeHondo = Color(red: 0x1E / 255, green: 0x9A / 255, blue: 0x5A / 255)
    static let oro = Color(red: 0xF2 / 255, green: 0xC2 / 255, blue: 0x30 / 255)
    static let oroHondo = Color(red: 0xE3 / 255, green: 0x9E / 255, blue: 0x12 / 255)
    static let coral = Color(red: 0xFF / 255, green: 0x8A / 255, blue: 0x7A / 255)
    static let coralHondo = Color(red: 0xE0 / 255, green: 0x5A / 255, blue: 0x48 / 255)
    static let celeste = Color(red: 0x7F / 255, green: 0x8C / 255, blue: 0xFF / 255)
    static let celesteHondo = Color(red: 0x4E / 255, green: 0x5C / 255, blue: 0xE0 / 255)
    static let turquesa = Color(red: 0x3F / 255, green: 0xD1 / 255, blue: 0xC2 / 255)

    /// En claro, el fondo es el papel de la app y la tinta, la noche
    static func fondo(_ esquema: ColorScheme) -> Color { esquema == .dark ? noche : blanco }
    static func tinta(_ esquema: ColorScheme) -> Color { esquema == .dark ? blanco : noche }
    static func secundaria(_ esquema: ColorScheme) -> Color { esquema == .dark ? lavanda : tenueClaro }
    /// En claro el oro no se lee sobre papel: va en morado
    static func hoy(_ esquema: ColorScheme) -> Color { esquema == .dark ? oro : morado }
    /// Los colores que van como texto o icono sobre papel, un punto más hondos
    static func verdeTexto(_ esquema: ColorScheme) -> Color { esquema == .dark ? verde : verdeHondo }
    static func coralTexto(_ esquema: ColorScheme) -> Color { esquema == .dark ? coral : coralHondo }
    static func celesteTexto(_ esquema: ColorScheme) -> Color { esquema == .dark ? celeste : celesteHondo }
    /// Las fichas (lo que va agrupado dentro del widget) y las líneas finas
    static func ficha(_ esquema: ColorScheme) -> Color { esquema == .dark ? Color.white.opacity(0.075) : noche.opacity(0.055) }
    static func linea(_ esquema: ColorScheme) -> Color { esquema == .dark ? Color.white.opacity(0.10) : noche.opacity(0.09) }
}

extension Font {
    /// Las cifras, estrechas y en negrita (como los marcadores de la app)
    static func cifra(_ tam: CGFloat) -> Font { .system(size: tam, weight: .bold, design: .default).width(.condensed) }
    static func etiqueta(_ tam: CGFloat = 12) -> Font { .system(size: tam, weight: .semibold) }
}

/// El fondo de todos los widgets (iOS 17: containerBackground; en «cristal» y tintado el sistema lo quita)
struct FondoFBE: ViewModifier {
    var tinte: Color? = nil
    func body(content: Content) -> some View {
        content.containerBackground(for: .widget) { CapaFondo(tinte: tinte) }
    }
}

extension View {
    /// `tinte`: una luz suave del color del estado, abajo a la izquierda (Cómo llegas, Lo de hoy completo)
    func fondoFBE(tinte: Color? = nil) -> some View { modifier(FondoFBE(tinte: tinte)) }
}

/// Lo que se pinta detrás (aparte, para usarlo también en las capturas de nativa/capturas). La noche con una luz lila
/// arriba a la derecha (la «luna» de la app) y un filo de luz en el borde; en claro, el papel con un velo lavanda.
struct CapaFondo: View {
    @Environment(\.colorScheme) private var esquema
    var tinte: Color? = nil
    var body: some View {
        ZStack {
            if esquema == .dark {
                LinearGradient(colors: [Paleta.noche, Paleta.nocheHonda], startPoint: .top, endPoint: .bottom)
                RadialGradient(colors: [Paleta.lila.opacity(0.24), .clear], center: .topTrailing, startRadius: 0, endRadius: 230)
            } else {
                Paleta.blanco
                RadialGradient(colors: [Paleta.lila.opacity(0.20), .clear], center: .topTrailing, startRadius: 0, endRadius: 210)
            }
            if let t = tinte {
                RadialGradient(colors: [t.opacity(esquema == .dark ? 0.26 : 0.18), .clear], center: .bottomLeading, startRadius: 0, endRadius: 210)
            }
            ContainerRelativeShape()
                .strokeBorder(esquema == .dark ? Color.white.opacity(0.08) : Paleta.noche.opacity(0.06), lineWidth: 1)
        }
    }
}

/// Solo para las capturas (nativa/capturas): el tamaño del widget, que fuera de un widget el sistema no deja poner, y
/// si se está pintando una captura (lo que corre solo con el reloj, como el anillo del descanso, se dibuja quieto).
/// En el iPhone valen nil y false y manda el sistema.
private struct ClaveFamiliaPrueba: EnvironmentKey { static let defaultValue: WidgetFamily? = nil }
private struct ClaveEnCaptura: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    var familiaPrueba: WidgetFamily? {
        get { self[ClaveFamiliaPrueba.self] }
        set { self[ClaveFamiliaPrueba.self] = newValue }
    }
    var enCaptura: Bool {
        get { self[ClaveEnCaptura.self] }
        set { self[ClaveEnCaptura.self] = newValue }
    }
}

/// La cabecera pequeña de cada widget: su icono y «Hoy», «Lo de hoy»…; a la derecha, un dato corto
struct Cabecera: View {
    @Environment(\.colorScheme) private var esquema
    let texto: String
    var icono: String? = nil
    var derecha: String? = nil
    var body: some View {
        HStack(alignment: .center, spacing: 5) {
            if let i = icono {
                Image(systemName: i).font(.system(size: 11, weight: .bold)).foregroundStyle(Paleta.hoy(esquema)).widgetAccentable()
            }
            Text(texto).font(.etiqueta(13)).foregroundStyle(Paleta.hoy(esquema)).widgetAccentable().lineLimit(1)
            Spacer(minLength: 4)
            if let d = derecha { Text(d).font(.etiqueta(12)).foregroundStyle(Paleta.secundaria(esquema)).lineLimit(1) }
        }
    }
}

/// Una ficha pequeña (cápsula) con su icono: «55 min», «Serie 3 de 4»…
struct Ficha: View {
    @Environment(\.colorScheme) private var esquema
    let texto: String
    var icono: String? = nil
    var color: Color? = nil
    var body: some View {
        HStack(spacing: 4) {
            if let i = icono { Image(systemName: i).font(.system(size: 9, weight: .bold)) }
            Text(texto).font(.system(size: 11, weight: .semibold)).lineLimit(1)
        }
        .foregroundStyle(color ?? Paleta.secundaria(esquema))
        .padding(.horizontal, 7).padding(.vertical, 3)
        .background(Capsule().fill(color.map { $0.opacity(0.16) } ?? Paleta.ficha(esquema)))
    }
}

/// El botón de los widgets (Empezar, Ya la he comido, Saltar): cápsula con relieve (brillo arriba y sombra de su color)
struct Pildora: View {
    let texto: String
    let icono: String
    var color: Color = Paleta.oro
    var hondo: Color = Paleta.oroHondo
    var ancho = false
    /// Alto fijo (los dos botones del descanso, iguales)
    var alto: CGFloat? = nil
    var body: some View {
        HStack(spacing: 6) {
            Image(systemName: icono).font(.system(size: 11, weight: .heavy))
            Text(texto).font(.etiqueta(alto == nil ? 13 : 14)).lineLimit(1)
        }
        .foregroundStyle(Paleta.noche)
        .frame(maxWidth: ancho ? .infinity : nil)
        .padding(.horizontal, 13).padding(.vertical, alto == nil ? 7 : 0)
        .frame(height: alto)
        .background(
            Capsule().fill(LinearGradient(colors: [color, hondo], startPoint: .top, endPoint: .bottom))
                .overlay(Capsule().fill(LinearGradient(colors: [Color.white.opacity(0.30), .clear], startPoint: .top, endPoint: .center)))
                .shadow(color: hondo.opacity(0.35), radius: 5, x: 0, y: 2)
        )
        .widgetAccentable()
    }
}

/// Al pulsar un botón del widget, se hunde un poco
struct EstiloPulsar: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.95 : 1)
            .opacity(configuration.isPressed ? 0.8 : 1)
    }
}

/// Barra fina de progreso (verde a turquesa)
struct Barra: View {
    @Environment(\.colorScheme) private var esquema
    let valor: Double
    var colores: [Color] = [Paleta.verde, Paleta.turquesa]
    var alto: CGFloat = 5
    var body: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(Paleta.ficha(esquema))
                if valor > 0 {
                    Capsule().fill(LinearGradient(colors: colores, startPoint: .leading, endPoint: .trailing))
                        .frame(width: max(alto, g.size.width * min(valor, 1)))
                        .widgetAccentable()
                }
            }
        }
        .frame(height: alto)
    }
}

/// Anillo de progreso quieto (semana, proteína): pista tenue y arco con degradado y puntas redondas
struct Aro: View {
    @Environment(\.colorScheme) private var esquema
    let valor: Double
    var grosor: CGFloat = 6
    var colores: [Color] = [Paleta.verde, Paleta.turquesa]
    var body: some View {
        ZStack {
            Circle().stroke(Paleta.ficha(esquema), lineWidth: grosor)
            Circle()
                .trim(from: 0, to: max(0.001, min(valor, 1)))
                .stroke(LinearGradient(colors: colores, startPoint: .topLeading, endPoint: .bottomTrailing),
                        style: StrokeStyle(lineWidth: grosor, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .opacity(valor > 0 ? 1 : 0)
                .widgetAccentable()
        }
        .padding(grosor / 2)
    }
}

/// El icono de cada casilla de «Lo de hoy»: cápsula para los suplementos, hoja para los protocolos (el destello, tan
/// pequeño, parecía un «+»)
func iconoCosa(_ id: String) -> String { id.hasPrefix("s:") ? "pills.fill" : "leaf.fill" }

/// Los siete días de la semana: oro el de hoy (con halo; en tintado, con borde), verde lo hecho (los días hechos
/// seguidos, unidos por una línea), borde punteado lo programado y un punto pequeño los días ya pasados sin sesión
struct TiraSemana: View {
    @Environment(\.colorScheme) private var esquema
    @Environment(\.widgetRenderingMode) private var modo
    let dias: [DatosWidgets.Dia]
    var alto: CGFloat = 26
    private var iHoy: Int? { dias.firstIndex { $0.e == "hoy" } }
    var body: some View {
        HStack(spacing: 0) {
            ForEach(Array(dias.enumerated()), id: \.offset) { i, d in
                VStack(spacing: 3) {
                    ZStack {
                        // La línea que une los días hechos seguidos (media a cada lado)
                        HStack(spacing: 0) {
                            Rectangle().fill(unido(i, i - 1) ? Paleta.verde.opacity(0.55) : .clear)
                            Rectangle().fill(unido(i, i + 1) ? Paleta.verde.opacity(0.55) : .clear)
                        }
                        .frame(height: 3)
                        circulo(i, d)
                    }
                    .frame(height: alto)
                    Text(d.l)
                        .font(.system(size: 10, weight: d.e == "hoy" ? .heavy : .semibold))
                        .foregroundStyle(d.e == "hoy" ? Paleta.hoy(esquema) : Paleta.secundaria(esquema))
                }
                .frame(maxWidth: .infinity)
            }
        }
    }
    private func hecho(_ i: Int) -> Bool { dias.indices.contains(i) && dias[i].e == "hecho" }
    private func unido(_ a: Int, _ b: Int) -> Bool { hecho(a) && hecho(b) }

    @ViewBuilder private func circulo(_ i: Int, _ d: DatosWidgets.Dia) -> some View {
        switch d.e {
        case "hecho":
            ZStack {
                Circle().fill(LinearGradient(colors: [Paleta.verde, Paleta.verdeHondo], startPoint: .top, endPoint: .bottom))
                Image(systemName: "checkmark").font(.system(size: alto * 0.40, weight: .heavy)).foregroundStyle(Paleta.noche)
            }
            .frame(width: alto, height: alto)
            .widgetAccentable()
        case "hoy":
            ZStack {
                if modo == .fullColor {
                    Circle().fill(Paleta.hoy(esquema)).shadow(color: Paleta.hoy(esquema).opacity(0.55), radius: 5)
                    Circle().fill(Color.white.opacity(0.9)).frame(width: alto * 0.24, height: alto * 0.24)
                } else {
                    Circle().strokeBorder(Paleta.hoy(esquema), lineWidth: 2)
                }
            }
            .frame(width: alto, height: alto)
            .widgetAccentable()
        case "prog":
            Circle().strokeBorder(Paleta.lavanda.opacity(esquema == .dark ? 0.8 : 0.9), style: StrokeStyle(lineWidth: 1.6, dash: [3, 2.5]))
                .background(Circle().fill(Paleta.lavanda.opacity(esquema == .dark ? 0.10 : 0.18)))
                .frame(width: alto, height: alto)
        default:
            if let h = iHoy, i < h {
                // Ya pasado y sin sesión: un punto pequeño
                Circle().fill(Paleta.secundaria(esquema).opacity(0.35)).frame(width: alto * 0.28, height: alto * 0.28)
            } else {
                Circle().fill(Paleta.secundaria(esquema).opacity(0.12)).frame(width: alto, height: alto)
            }
        }
    }
}

/// Lo que se enseña cuando no hay datos de hoy (la app no se ha abierto hoy, o nunca): un icono en su círculo y el texto
struct SinDatos: View {
    @Environment(\.colorScheme) private var esquema
    var titulo: String
    var icono: String? = nil
    var texto: String = Textos.abreLaApp
    private var iconoTexto: String {
        switch texto {
        case Textos.modoAtleta: return "figure.strengthtraining.traditional"
        case Textos.soloCoach: return "person.2.fill"
        default: return "arrow.up.forward.app.fill"
        }
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Cabecera(texto: titulo, icono: icono)
            Spacer(minLength: 0)
            ZStack {
                Circle().fill(Paleta.ficha(esquema))
                Image(systemName: iconoTexto).font(.system(size: 15, weight: .semibold)).foregroundStyle(Paleta.lila)
            }
            .frame(width: 34, height: 34)
            .widgetAccentable()
            Text(texto).font(.system(size: 13, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

/// Un sello grande de «todo hecho» (Por revisar a cero, nadie a quien escribir)
struct SelloHecho: View {
    @Environment(\.colorScheme) private var esquema
    var tam: CGFloat = 30
    var body: some View {
        HStack(spacing: 8) {
            Image(systemName: "checkmark.seal.fill").font(.system(size: tam)).foregroundStyle(Paleta.verde)
                .shadow(color: Paleta.verde.opacity(0.35), radius: 6).widgetAccentable()
            Text(Textos.todoHecho).font(.system(size: 15, weight: .bold)).foregroundStyle(Paleta.verdeTexto(esquema))
        }
    }
}

/// Los textos propios de los widgets (los de los datos los pone la web)
enum Textos {
    static let abreLaApp = "Abre la app para ver lo de hoy."
    static let modoAtleta = "Entra en tu modo atleta para ver lo tuyo."
    static let soloCoach = "Este widget es para el coach."
    static let empezar = "Empezar"
    static let teFalta = "Te falta"
    static let todoHecho = "Todo hecho"
    static let meLoHeComido = "Ya la he comido"
    static let comido = "Comido"
}

/// Los iconos de la cabecera de cada widget
enum Iconos {
    static let hoy = "figure.strengthtraining.traditional"
    static let loDeHoy = "checklist"
    static let semana = "calendar"
    static let llegas = "waveform.path.ecg"
    static let menu = "fork.knife"
    static let revisar = "tray.full.fill"
    static let escribir = "bubble.left.and.bubble.right.fill"
}

/// Los enlaces que abren la app en su sitio (fbeequipo://…; la web los recibe con appUrlOpen)
enum Enlace {
    static func url(_ ruta: String) -> URL { URL(string: "fbeequipo://\(ruta)") ?? URL(string: "fbeequipo://hoy")! }
}
