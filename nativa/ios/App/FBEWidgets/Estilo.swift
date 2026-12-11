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
    static let blanco = Color(red: 0xF1 / 255, green: 0xF0 / 255, blue: 0xF6 / 255)
    static let verde = Color(red: 0x3D / 255, green: 0xC2 / 255, blue: 0x7B / 255)
    static let oro = Color(red: 0xF2 / 255, green: 0xC2 / 255, blue: 0x30 / 255)
    static let coral = Color(red: 0xFF / 255, green: 0x8A / 255, blue: 0x7A / 255)
    static let celeste = Color(red: 0x7F / 255, green: 0x8C / 255, blue: 0xFF / 255)
    static let turquesa = Color(red: 0x3F / 255, green: 0xD1 / 255, blue: 0xC2 / 255)

    /// En claro, el fondo es el papel de la app y la tinta, la noche
    static func fondo(_ esquema: ColorScheme) -> Color { esquema == .dark ? noche : blanco }
    static func tinta(_ esquema: ColorScheme) -> Color { esquema == .dark ? blanco : noche }
    static func secundaria(_ esquema: ColorScheme) -> Color { esquema == .dark ? lavanda : tenue }
    /// En claro el oro no se lee sobre papel: va en morado
    static func hoy(_ esquema: ColorScheme) -> Color { esquema == .dark ? oro : morado }
}

extension Font {
    /// Las cifras, estrechas y en negrita (como los marcadores de la app)
    static func cifra(_ tam: CGFloat) -> Font { .system(size: tam, weight: .bold, design: .default).width(.condensed) }
    static func etiqueta(_ tam: CGFloat = 12) -> Font { .system(size: tam, weight: .semibold) }
}

/// El fondo de todos los widgets (iOS 17: containerBackground; en «cristal» y tintado el sistema lo quita)
struct FondoFBE: ViewModifier {
    func body(content: Content) -> some View {
        content.containerBackground(for: .widget) { CapaFondo() }
    }
}

/// Lo que se pinta detrás (aparte, para usarlo también en las capturas de nativa/capturas)
struct CapaFondo: View {
    @Environment(\.colorScheme) private var esquema
    var body: some View {
        if esquema == .dark {
            LinearGradient(colors: [Paleta.noche, Paleta.nocheHonda], startPoint: .top, endPoint: .bottom)
        } else {
            Paleta.blanco
        }
    }
}

/// Solo para las capturas (nativa/capturas): el tamaño del widget, que fuera de un widget el sistema no deja poner.
/// En el iPhone vale nil y manda el del sistema.
private struct ClaveFamiliaPrueba: EnvironmentKey { static let defaultValue: WidgetFamily? = nil }
extension EnvironmentValues {
    var familiaPrueba: WidgetFamily? {
        get { self[ClaveFamiliaPrueba.self] }
        set { self[ClaveFamiliaPrueba.self] = newValue }
    }
}

extension View {
    func fondoFBE() -> some View { modifier(FondoFBE()) }
}

/// La cabecera pequeña de cada widget: «Hoy», «Lo de hoy»…
struct Cabecera: View {
    @Environment(\.colorScheme) private var esquema
    let texto: String
    var derecha: String? = nil
    var body: some View {
        HStack(alignment: .firstTextBaseline) {
            Text(texto).font(.etiqueta(13)).foregroundStyle(Paleta.hoy(esquema)).widgetAccentable()
            Spacer(minLength: 4)
            if let d = derecha { Text(d).font(.etiqueta(12)).foregroundStyle(Paleta.secundaria(esquema)) }
        }
    }
}

/// Los siete días de la semana: oro el de hoy (en tintado, con borde), verde lo hecho, lavanda lo programado
struct TiraSemana: View {
    @Environment(\.colorScheme) private var esquema
    @Environment(\.widgetRenderingMode) private var modo
    let dias: [DatosWidgets.Dia]
    var alto: CGFloat = 26
    var body: some View {
        HStack(spacing: 5) {
            ForEach(Array(dias.enumerated()), id: \.offset) { _, d in
                VStack(spacing: 3) {
                    ZStack {
                        Circle().fill(relleno(d.e))
                        if d.e == "hoy" { Circle().strokeBorder(Paleta.hoy(esquema), lineWidth: modo == .fullColor ? 0 : 2) }
                        if d.e == "hecho" { Image(systemName: "checkmark").font(.system(size: alto * 0.42, weight: .heavy)).foregroundStyle(Paleta.noche) }
                    }
                    .frame(width: alto, height: alto)
                    Text(d.l).font(.etiqueta(10)).foregroundStyle(Paleta.secundaria(esquema))
                }
                .frame(maxWidth: .infinity)
            }
        }
    }
    private func relleno(_ e: String) -> Color {
        switch e {
        case "hecho": return Paleta.verde
        case "hoy": return modo == .fullColor ? Paleta.hoy(esquema) : .clear
        case "prog": return Paleta.lavanda.opacity(esquema == .dark ? 0.35 : 0.5)
        default: return Paleta.secundaria(esquema).opacity(0.12)
        }
    }
}

/// Lo que se enseña cuando no hay datos de hoy (la app no se ha abierto hoy, o nunca)
struct SinDatos: View {
    @Environment(\.colorScheme) private var esquema
    var titulo: String
    var texto: String = Textos.abreLaApp
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Cabecera(texto: titulo)
            Spacer(minLength: 0)
            Text(texto).font(.system(size: 13, weight: .medium)).foregroundStyle(Paleta.secundaria(esquema)).fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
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

/// Los enlaces que abren la app en su sitio (fbeequipo://…; la web los recibe con appUrlOpen)
enum Enlace {
    static func url(_ ruta: String) -> URL { URL(string: "fbeequipo://\(ruta)") ?? URL(string: "fbeequipo://hoy")! }
}
