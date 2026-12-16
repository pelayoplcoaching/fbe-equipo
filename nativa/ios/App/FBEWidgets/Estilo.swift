import SwiftUI
import WidgetKit

/// (Widgets) Los colores y las piezas comunes, los de la app (lienzo «Widgets de FBE Equipo»): noche de fondo, oro para
/// lo de hoy, verde para lo hecho y lavanda para lo programado. Cifras con la letra estrecha.
enum Paleta {
    static let noche = Color(red: 0x1E / 255, green: 0x15 / 255, blue: 0x48 / 255)
    static let nocheHonda = Color(red: 0x14 / 255, green: 0x0E / 255, blue: 0x33 / 255)
    /// (belleza 101, 12/12) el fondo de abajo, un punto más hondo: la noche gana profundidad
    static let nocheProfunda = Color(red: 0x0F / 255, green: 0x0A / 255, blue: 0x28 / 255)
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
    /// (premium 222) un tercer escalón de texto, para lo menos importante («de 4», los separadores)
    static func terciaria(_ esquema: ColorScheme) -> Color { secundaria(esquema).opacity(esquema == .dark ? 0.62 : 0.7) }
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
    // (premium 205) todas las cifras del mismo ancho: no bailan al cambiar
    static func cifra(_ tam: CGFloat) -> Font { .system(size: tam, weight: .bold, design: .default).width(.condensed).monospacedDigit() }
    static func etiqueta(_ tam: CGFloat = 12) -> Font { .system(size: tam, weight: .semibold) }
}

/// El fondo de todos los widgets (iOS 17: containerBackground; en «cristal» y tintado el sistema lo quita)
struct FondoFBE: ViewModifier {
    var tinte: Color? = nil
    func body(content: Content) -> some View {
        content.containerBackground(for: .widget) { CapaFondo(tinte: tinte) }
    }
}

/// (belleza 132) una etiqueta con su icono pequeño y pegado
struct EtiquetaIcono: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: 4) { configuration.icon.font(.system(size: 9, weight: .bold)); configuration.title }
    }
}

extension View {
    /// (premium 221) en claro, las tarjetas se levantan del papel con una sombra muy suave (en oscuro, nada)
    func sombraTarjeta(_ esquema: ColorScheme, _ fuerza: Double = 1) -> some View {
        shadow(color: Paleta.noche.opacity(esquema == .dark ? 0 : 0.07 * fuerza), radius: 8 * fuerza, x: 0, y: 3 * fuerza)
    }
    /// `tinte`: una luz suave del color del estado, abajo a la izquierda (Cómo llegas, Lo de hoy completo)
    func fondoFBE(tinte: Color? = nil) -> some View { modifier(FondoFBE(tinte: tinte)) }
}

/// Lo que se pinta detrás (aparte, para usarlo también en las capturas de nativa/capturas). La noche con una luz lila
/// arriba a la derecha (la «luna» de la app) y un filo de luz en el borde; en claro, el papel con un velo lavanda.
struct CapaFondo: View {
    @Environment(\.colorScheme) private var esquema
    @Environment(\.colorSchemeContrast) private var contraste
    var tinte: Color? = nil
    var body: some View {
        ZStack {
            if #available(iOS 18.0, *) {
                // (premium 201-202) con iOS 18, el fondo es una malla de color, como los de Apple: la noche más viva arriba a
                // la derecha y más honda abajo; en claro, el papel con un velo lavanda que se mueve por las esquinas
                MeshGradient(width: 3, height: 3, points: [
                    [0, 0], [0.5, 0], [1, 0],
                    [0, 0.5], [0.6, 0.42], [1, 0.5],
                    [0, 1], [0.5, 1], [1, 1],
                ], colors: esquema == .dark ? [
                    Paleta.noche, Paleta.noche, Paleta.tarjeta,
                    Paleta.nocheHonda, Paleta.noche, Paleta.noche,
                    Paleta.nocheProfunda, Paleta.nocheHonda, Paleta.nocheProfunda,
                ] : [
                    Paleta.blanco, Paleta.blanco, Paleta.lavanda.opacity(0.55),
                    Paleta.blanco, Paleta.blanco, Paleta.blanco,
                    Paleta.lavanda.opacity(0.25), Paleta.blanco, Paleta.blanco,
                ])
                RadialGradient(colors: [Paleta.lila.opacity(esquema == .dark ? 0.16 : 0.12), .clear], center: .topTrailing, startRadius: 0, endRadius: 230)
            } else if esquema == .dark {
                LinearGradient(colors: [Paleta.noche, Paleta.nocheHonda, Paleta.nocheProfunda], startPoint: .top, endPoint: .bottom)
                RadialGradient(colors: [Paleta.lila.opacity(0.24), .clear], center: .topTrailing, startRadius: 0, endRadius: 230)
            } else {
                Paleta.blanco
                RadialGradient(colors: [Paleta.lila.opacity(0.20), .clear], center: .topTrailing, startRadius: 0, endRadius: 210)
            }
            if let t = tinte {
                RadialGradient(colors: [t.opacity(esquema == .dark ? 0.26 : 0.18), .clear], center: .bottomLeading, startRadius: 0, endRadius: 210)
            }
            // (belleza 102) el filo de luz, como el canto de un cristal: más vivo arriba a la izquierda y apagándose abajo
            ContainerRelativeShape()
                // (excelsior 468) con «Aumentar contraste» (Accesibilidad del iPhone), el borde del widget se marca más
                .strokeBorder(LinearGradient(colors: esquema == .dark ? [Color.white.opacity(contraste == .increased ? 0.45 : 0.16), Color.white.opacity(contraste == .increased ? 0.3 : 0.04)]
                                                     : [Paleta.noche.opacity(contraste == .increased ? 0.4 : 0.09), Paleta.noche.opacity(contraste == .increased ? 0.3 : 0.03)],
                                             startPoint: .topLeading, endPoint: .bottomTrailing), lineWidth: contraste == .increased ? 1.5 : 1)
        }
    }
}

/// Solo para las capturas (nativa/capturas): el tamaño del widget, que fuera de un widget el sistema no deja poner, y
/// si se está pintando una captura (lo que corre solo con el reloj, como el anillo del descanso, se dibuja quieto).
/// En el iPhone valen nil y false y manda el sistema.
private struct ClaveFamiliaPrueba: EnvironmentKey { static let defaultValue: WidgetFamily? = nil }
private struct ClaveEnCaptura: EnvironmentKey { static let defaultValue = false }
private struct ClaveModoPrueba: EnvironmentKey { static let defaultValue: WidgetRenderingMode? = nil }
private struct ClaveSinFondoPrueba: EnvironmentKey { static let defaultValue: Bool? = nil }
extension EnvironmentValues {
    /// Solo para las capturas: como en StandBy, sin el fondo del widget
    var sinFondoPrueba: Bool? {
        get { self[ClaveSinFondoPrueba.self] }
        set { self[ClaveSinFondoPrueba.self] = newValue }
    }
    var familiaPrueba: WidgetFamily? {
        get { self[ClaveFamiliaPrueba.self] }
        set { self[ClaveFamiliaPrueba.self] = newValue }
    }
    var enCaptura: Bool {
        get { self[ClaveEnCaptura.self] }
        set { self[ClaveEnCaptura.self] = newValue }
    }
    /// Solo para las capturas: el modo de la pantalla de inicio tintada o transparente (iOS 18 y 26)
    var modoPrueba: WidgetRenderingMode? {
        get { self[ClaveModoPrueba.self] }
        set { self[ClaveModoPrueba.self] = newValue }
    }
}

// (Mejoras visuales 2, 11/12) Si el widget se pinta a todo color («pleno»). Con los iconos tintados o transparentes
// (iOS 18 y 26) el sistema lo pinta todo de un color: lo que va encima de un relleno (el texto de un botón, el check de
// un círculo, unas iniciales) se perdería, así que en esos modos los botones van con borde y los checks y las
// iniciales, recortados. Cada pieza lo lee con widgetRenderingMode (y modoPrueba en las capturas).

/// El logo de la app, muy pequeño (arriba a la derecha de cada widget): el icono a todo color; con los iconos tintados
/// y en la pantalla bloqueada, el lobo blanco solo, que toma el color del sistema
struct LogoFBE: View {
    @Environment(\.widgetRenderingMode) private var modoSistema
    @Environment(\.modoPrueba) private var modoPrueba
    private var pleno: Bool { (modoPrueba ?? modoSistema) == .fullColor }
    var tam: CGFloat = 16
    var body: some View {
        Group {
            if pleno, let i = LogoDatos.imagenIcono {
                Image(uiImage: i).resizable().interpolation(.high).antialiased(true)
                    .frame(width: tam, height: tam)
                    .clipShape(RoundedRectangle(cornerRadius: tam * 0.27, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: tam * 0.27, style: .continuous).strokeBorder(Color.white.opacity(0.22), lineWidth: 0.5))
                    .shadow(color: Paleta.nocheHonda.opacity(0.35), radius: 1.5, x: 0, y: 1)
            } else if let l = LogoDatos.imagenLobo {
                Image(uiImage: l).renderingMode(.template).resizable().interpolation(.high)
                    .frame(width: tam, height: tam)
                    .widgetAccentable()
            }
        }
        .unredacted()
        .accessibilityHidden(true)
    }
}

/// La cabecera pequeña de cada widget: su icono y «Hoy», «Lo de hoy»…; a la derecha, un dato corto
struct Cabecera: View {
    @Environment(\.colorScheme) private var esquema
    let texto: String
    var icono: String? = nil
    var derecha: String? = nil
    var logo = true
    @Environment(\.widgetRenderingMode) private var modoSistema
    @Environment(\.modoPrueba) private var modoPrueba
    private var pleno: Bool { (modoPrueba ?? modoSistema) == .fullColor }
    @Environment(\.showsWidgetContainerBackground) private var conFondo
    @Environment(\.sinFondoPrueba) private var sinFondoPrueba
    /// (Belleza Excelsior) En StandBy (el iPhone cargando, de lado) el sistema quita el fondo y lo pinta sobre negro, más grande
    private var enStandBy: Bool { (sinFondoPrueba ?? !conFondo) && pleno }
    @Environment(\.colorSchemeContrast) private var contraste
    var body: some View {
        HStack(alignment: .center, spacing: 5) {
            if let i = icono {
                // (belleza 103) el icono de cada widget, en su pastilla del color de hoy
                // (premium 203) los iconos de varias capas, con su relieve (la capa de atrás más suave)
                Image(systemName: i).font(.system(size: 10, weight: .bold)).symbolRenderingMode(.hierarchical).foregroundStyle(Paleta.hoy(esquema))
                    .frame(width: 17, height: 17)
                    .background(RoundedRectangle(cornerRadius: 5, style: .continuous).fill(pleno ? Paleta.hoy(esquema).opacity(0.16) : .clear))
                    .widgetAccentable()
            }
            // (premium 204) el nombre del widget, con un poco de aire entre letras
            // (excelsior 460) VoiceOver anuncia el nombre del widget como título
            Text(texto).font(.etiqueta(13)).tracking(0.2).foregroundStyle(Paleta.hoy(esquema)).widgetAccentable().lineLimit(1).minimumScaleFactor(0.85)
                .accessibilityAddTraits(.isHeader)
            Spacer(minLength: 2)
            // (belleza 104) el dato de la derecha («jue 10»), con la letra estrecha de las cifras; (premium 224) como en el
            // calendario de Apple: el día de la semana, suave; el número, firme
            if let d = derecha {
                let p = d.split(separator: " ", maxSplits: 1).map(String.init)
                Group {
                    if p.count == 2 {
                        // (excelsior 469) con «Aumentar contraste», el día de la semana también en firme
                        Text(p[0] + " ").foregroundStyle(contraste == .increased ? Paleta.tinta(esquema) : Paleta.secundaria(esquema)) + Text(p[1]).foregroundStyle(Paleta.tinta(esquema))
                    } else {
                        Text(d).foregroundStyle(Paleta.secundaria(esquema))
                    }
                }
                .font(.cifra(13)).lineLimit(1)
            }
            // (excelsior 437) en StandBy, sin el logo: más limpio a pantalla completa
            if logo && !enStandBy { LogoFBE().padding(.leading, derecha == nil ? 0 : 2) }
        }
        .frame(height: 17)
    }
}

/// Una ficha pequeña (cápsula) con su icono: «55 min», «Serie 3 de 4»…
struct Ficha: View {
    @Environment(\.colorScheme) private var esquema
    @Environment(\.colorSchemeContrast) private var contraste
    let texto: String
    var icono: String? = nil
    var color: Color? = nil
    var body: some View {
        HStack(spacing: 4) {
            // (belleza 106) el icono, un punto más suave que el texto
            if let i = icono { Image(systemName: i).font(.system(size: 9, weight: .bold)).opacity(0.85) }
            Text(texto).font(.system(size: 11, weight: .semibold)).lineLimit(1)
        }
        // (excelsior 470) con «Aumentar contraste», el texto de las fichas en firme
        .foregroundStyle(contraste == .increased ? Paleta.tinta(esquema) : (color ?? Paleta.secundaria(esquema)))
        .padding(.horizontal, 7).padding(.vertical, 3)
        .background(Capsule().fill(color.map { $0.opacity(0.16) } ?? Paleta.ficha(esquema)))
        // (belleza 105) un canto fino que la separa del fondo
        .overlay(Capsule().strokeBorder(color.map { $0.opacity(0.28) } ?? (esquema == .dark ? Color.white.opacity(0.06) : Paleta.noche.opacity(0.05)), lineWidth: 0.5))
        // (premium 206) la ficha de color, con el canto de su color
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
    @Environment(\.widgetRenderingMode) private var modoSistema
    @Environment(\.modoPrueba) private var modoPrueba
    private var pleno: Bool { (modoPrueba ?? modoSistema) == .fullColor }
    var body: some View {
        if pleno {
            HStack(spacing: 6) {
                // El icono en su círculo oscuro, como el botón de reproducir de un reproductor
                ZStack {
                    // (premium 212) el círculo del icono, hundido: una sombra por dentro
                    Circle().fill(Paleta.noche.opacity(0.88).shadow(.inner(color: Color.black.opacity(0.5), radius: 1.5, y: 1)))
                        // (belleza 107) el círculo del icono, con su aro fino
                        .overlay(Circle().strokeBorder(Color.white.opacity(0.14), lineWidth: 0.5))
                    Image(systemName: icono).font(.system(size: 8.5, weight: .heavy)).foregroundStyle(color)
                }
                .frame(width: 18, height: 18)
                // (belleza 108) el texto, grabado: una línea de luz debajo, como el de un botón de verdad
                Text(texto).font(.etiqueta(alto == nil ? 13 : 14)).lineLimit(1).minimumScaleFactor(0.8)
                    .shadow(color: Color.white.opacity(0.35), radius: 0, x: 0, y: 0.6)
            }
            .foregroundStyle(Paleta.noche)
            .frame(maxWidth: ancho ? .infinity : nil)
            .padding(.leading, 6).padding(.trailing, 13).padding(.vertical, alto == nil ? 5 : 0)
            .frame(height: alto)
            .background(
                Capsule().fill(LinearGradient(colors: [color, hondo], startPoint: .top, endPoint: .bottom))
                    .overlay(Capsule().fill(LinearGradient(colors: [Color.white.opacity(0.32), .clear], startPoint: .top, endPoint: .center)))
                    .overlay(Capsule().strokeBorder(Color.white.opacity(0.25), lineWidth: 0.5))
                    // (premium 211) un bisel oscuro abajo: el botón tiene grosor
                    .overlay(Capsule().strokeBorder(LinearGradient(colors: [.clear, .clear, hondo.opacity(0.7)], startPoint: .top, endPoint: .bottom), lineWidth: 1))
                    .shadow(color: hondo.opacity(0.4), radius: 6, x: 0, y: 2)
            )
        } else {
            HStack(spacing: 6) {
                Image(systemName: icono).font(.system(size: 11, weight: .heavy))
                Text(texto).font(.etiqueta(alto == nil ? 13 : 14)).lineLimit(1).minimumScaleFactor(0.8)
            }
            .frame(maxWidth: ancho ? .infinity : nil)
            .padding(.horizontal, 13).padding(.vertical, alto == nil ? 7 : 0)
            .frame(height: alto)
            .background(Capsule().strokeBorder(lineWidth: 1.5))
            .widgetAccentable()
        }
    }
}

/// Al pulsar un botón del widget, se hunde un poco
struct EstiloPulsar: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.95 : 1)
            .opacity(configuration.isPressed ? 0.8 : 1)
            // (belleza 109) y se oscurece un poco, como un botón de verdad
            .brightness(configuration.isPressed ? -0.06 : 0)
            // (premium 213) y vuelve con un muelle
            .animation(.spring(response: 0.28, dampingFraction: 0.62), value: configuration.isPressed)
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
                // (premium 207) la pista, hundida: una sombra fina por dentro
                Capsule().fill(Paleta.ficha(esquema).shadow(.inner(color: Color.black.opacity(esquema == .dark ? 0.45 : 0.12), radius: 1, y: 0.5)))
                if valor > 0 {
                    let w = max(alto, g.size.width * min(valor, 1))
                    Capsule().fill(LinearGradient(colors: colores, startPoint: .leading, endPoint: .trailing))
                        // (belleza 110) con un brillo arriba, como el de los botones
                        .overlay(Capsule().fill(LinearGradient(colors: [Color.white.opacity(0.30), .clear], startPoint: .top, endPoint: .center)))
                        .frame(width: w)
                        .widgetAccentable()
                    // El remate: un punto de luz al final; (belleza 111) con un aro de su color
                    Circle().fill(Color.white.opacity(0.9)).frame(width: alto, height: alto)
                        .overlay(Circle().strokeBorder((colores.last ?? Paleta.verde).opacity(0.8), lineWidth: 0.6))
                        .shadow(color: (colores.last ?? Paleta.verde).opacity(0.9), radius: 3)
                        .offset(x: w - alto)
                }
            }
            // (excelsior 442) al cambiar, la barra avanza con un muelle (un punto de rebote), no a velocidad constante
            .animation(.spring(response: 0.45, dampingFraction: 0.72), value: valor)
        }
        .frame(height: alto)
        // (excelsior 461) las barras y los anillos son adorno para VoiceOver: la cifra ya está al lado
        .accessibilityHidden(true)
    }
}

/// Anillo de progreso quieto (semana, proteína): pista tenue y arco con degradado y puntas redondas
struct Aro: View {
    @Environment(\.colorScheme) private var esquema
    @Environment(\.widgetRenderingMode) private var modoSistema
    @Environment(\.modoPrueba) private var modoPrueba
    private var pleno: Bool { (modoPrueba ?? modoSistema) == .fullColor }
    let valor: Double
    var grosor: CGFloat = 6
    var colores: [Color] = [Paleta.verde, Paleta.turquesa]
    /// Cuatro marcas finas en la pista (los cuartos)
    var marcas = false
    /// Un punto de luz al final del arco
    var remate = true
    var body: some View {
        ZStack {
            // (premium 208) la pista del anillo, hundida como la de los anillos de Actividad
            Circle().stroke(Paleta.ficha(esquema).shadow(.inner(color: Color.black.opacity(esquema == .dark ? 0.45 : 0.12), radius: 1)), lineWidth: grosor)
            if marcas {
                ForEach(0..<4, id: \.self) { k in
                    // (belleza 113) las marcas ya alcanzadas, encendidas
                    Capsule().fill(Double(k) * 0.25 < valor ? Color.white.opacity(0.75) : Paleta.secundaria(esquema).opacity(0.5)).frame(width: 1.2, height: grosor * 0.7)
                        .offset(y: -grosor * 0.35)
                        .frame(maxHeight: .infinity, alignment: .top)
                        .rotationEffect(.degrees(Double(k) * 90))
                }
            }
            Circle()
                .trim(from: 0, to: max(0.001, min(valor, 1)))
                // (premium 209) el color avanza con el arco (degradado en círculo, como los anillos de Actividad)
                .stroke(AngularGradient(colors: colores, center: .center, startAngle: .degrees(0), endAngle: .degrees(360 * max(min(valor, 1), 0.05))),
                        style: StrokeStyle(lineWidth: grosor, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .opacity(valor > 0 ? 1 : 0)
                // (belleza 112) el arco brilla suave de su color
                .shadow(color: pleno ? (colores.last ?? Paleta.verde).opacity(0.45) : .clear, radius: 3)
                .widgetAccentable()
            if remate && valor > 0.02 {
                GeometryReader { g in
                    let r = min(g.size.width, g.size.height) / 2
                    let a = 2 * Double.pi * min(valor, 1)
                    // (premium 210) cerca de cerrar, la punta proyecta una sombra sobre el arco: se ve que da la vuelta
                    Circle().fill(colores.last ?? Paleta.verde)
                        .frame(width: grosor, height: grosor)
                        .shadow(color: Color.black.opacity(pleno && valor >= 0.85 ? 0.45 : 0), radius: 2, x: 1)
                        .position(x: g.size.width / 2 + r * CGFloat(sin(a)), y: g.size.height / 2 - r * CGFloat(cos(a)))
                        .opacity(pleno ? 1 : 0)
                    Circle().fill(Color.white.opacity(0.9))
                        .frame(width: grosor * 0.62, height: grosor * 0.62)
                        .shadow(color: (colores.last ?? Paleta.verde).opacity(0.9), radius: 3)
                        .position(x: g.size.width / 2 + r * CGFloat(sin(a)), y: g.size.height / 2 - r * CGFloat(cos(a)))
                }
            }
        }
        .padding(grosor / 2)
        // (excelsior 443) y el anillo, igual: se cierra con un muelle
        .animation(.spring(response: 0.6, dampingFraction: 0.76), value: valor)
        .accessibilityHidden(true)
    }
}

/// El icono de cada casilla de «Lo de hoy»: cápsula para los suplementos, hoja para los protocolos (el destello, tan
/// pequeño, parecía un «+»)
func iconoCosa(_ id: String) -> String { id.hasPrefix("s:") ? "pills.fill" : "leaf.fill" }
/// Y su color: celeste los suplementos, turquesa los protocolos
func colorCosa(_ id: String, _ esquema: ColorScheme) -> Color {
    id.hasPrefix("s:") ? Paleta.celesteTexto(esquema) : (esquema == .dark ? Paleta.turquesa : Color(red: 0x16 / 255, green: 0x8F / 255, blue: 0x84 / 255))
}

/// Los siete días de la semana: oro el de hoy (con halo; en tintado, con borde), verde lo hecho (los días hechos
/// seguidos, unidos por una línea), borde punteado lo programado y un punto pequeño los días ya pasados sin sesión
struct TiraSemana: View {
    @Environment(\.colorScheme) private var esquema
    @Environment(\.widgetRenderingMode) private var modoSistema
    @Environment(\.modoPrueba) private var modoPrueba
    private var pleno: Bool { (modoPrueba ?? modoSistema) == .fullColor }
    let dias: [DatosWidgets.Dia]
    var alto: CGFloat = 26
    /// Sin las letras (el pequeño de «Tu semana»)
    var letras = true
    private var iHoy: Int? { dias.firstIndex { $0.e == "hoy" } }
    var body: some View {
        HStack(spacing: 0) {
            ForEach(Array(dias.enumerated()), id: \.offset) { i, d in
                VStack(spacing: 3) {
                    ZStack {
                        // La línea que une los días hechos seguidos (media a cada lado)
                        // (belleza 115) la línea, de verde a turquesa
                        HStack(spacing: 0) {
                            Rectangle().fill(unido(i, i - 1) ? AnyShapeStyle(LinearGradient(colors: [Paleta.turquesa.opacity(0.55), Paleta.verde.opacity(0.6)], startPoint: .leading, endPoint: .trailing)) : AnyShapeStyle(Color.clear))
                            Rectangle().fill(unido(i, i + 1) ? AnyShapeStyle(LinearGradient(colors: [Paleta.verde.opacity(0.6), Paleta.turquesa.opacity(0.55)], startPoint: .leading, endPoint: .trailing)) : AnyShapeStyle(Color.clear))
                        }
                        .frame(height: 3)
                        // (excelsior 444) cuando un día cambia (de «hoy» a «hecho»), su círculo entra creciendo
                        circulo(i, d)
                            .id("\(i)\(d.e)")
                            .transition(.scale(scale: 0.6).combined(with: .opacity))
                    }
                    .frame(height: alto)
                    if letras {
                        // (premium 217) las letras de los días por venir, más suaves; (220) las de lo hecho, en verde
                        Text(d.l)
                            .font(.system(size: 10, weight: d.e == "hoy" ? .heavy : .semibold))
                            .foregroundStyle(d.e == "hoy" ? Paleta.hoy(esquema) : d.e == "hecho" ? Paleta.verdeTexto(esquema) : (iHoy.map { i > $0 } ?? false) ? Paleta.terciaria(esquema) : Paleta.secundaria(esquema))
                    }
                }
                .frame(maxWidth: .infinity)
            }
        }
        // (excelsior 462) los siete círculos no se leen uno a uno: «2 de 4» ya lo dice
        .accessibilityHidden(true)
    }
    private func hecho(_ i: Int) -> Bool { dias.indices.contains(i) && dias[i].e == "hecho" }
    private func unido(_ a: Int, _ b: Int) -> Bool { hecho(a) && hecho(b) }

    @ViewBuilder private func circulo(_ i: Int, _ d: DatosWidgets.Dia) -> some View {
        switch d.e {
        case "hecho":
            // El check va recortado en el círculo (se ve igual en tintado y transparente)
            Image(systemName: "checkmark.circle.fill").resizable()
                .foregroundStyle(LinearGradient(colors: [Paleta.verde, Paleta.verdeHondo], startPoint: .top, endPoint: .bottom))
                .frame(width: alto, height: alto)
                // (belleza 116) lo hecho, con un brillo verde suave
                .shadow(color: pleno ? Paleta.verde.opacity(0.35) : .clear, radius: 3)
                .widgetAccentable()
        case "hoy":
            ZStack {
                if pleno {
                    // (belleza 114) hoy, además del halo, con un aro fino alrededor
                    Circle().strokeBorder(Paleta.hoy(esquema).opacity(0.35), lineWidth: 1.2).padding(-3)
                    // (premium 219) hoy, en degradado: más luz arriba
                    Circle().fill(LinearGradient(colors: esquema == .dark ? [Paleta.oro, Paleta.oroHondo] : [Paleta.lila, Paleta.morado], startPoint: .top, endPoint: .bottom))
                        .shadow(color: Paleta.hoy(esquema).opacity(0.55), radius: 5)
                    Circle().fill(Color.white.opacity(0.9)).frame(width: alto * 0.24, height: alto * 0.24)
                } else {
                    Circle().strokeBorder(Paleta.hoy(esquema), lineWidth: 2)
                }
            }
            .frame(width: alto, height: alto)
            .widgetAccentable()
        case "prog":
            Circle().strokeBorder(Paleta.lavanda.opacity(esquema == .dark ? 0.8 : 0.9), style: StrokeStyle(lineWidth: 1.6, dash: [3, 2.5]))
                // (premium 218) lo programado, con un velo que se apaga hacia abajo
                .background(Circle().fill(LinearGradient(colors: [Paleta.lavanda.opacity(esquema == .dark ? 0.16 : 0.26), Paleta.lavanda.opacity(0.04)], startPoint: .top, endPoint: .bottom)))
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

/// Un día de la semana en la pantalla bloqueada (un solo color): lleno si está hecho, con aro el de hoy, punteado si está
/// programado y tenue si no
@ViewBuilder func puntoDia(_ estado: String, tam: CGFloat) -> some View {
    switch estado {
    case "hecho": Circle().fill(Color.primary).frame(width: tam, height: tam)
    // (belleza 120) hoy, con su punto dentro: se distingue mejor de lo programado
    case "hoy": ZStack { Circle().strokeBorder(Color.primary, lineWidth: max(1.4, tam * 0.2)); Circle().fill(Color.primary).frame(width: tam * 0.3, height: tam * 0.3) }.frame(width: tam, height: tam)
    case "prog": Circle().strokeBorder(Color.primary.opacity(0.6), style: StrokeStyle(lineWidth: 1, dash: [tam * 0.2, tam * 0.17])).frame(width: tam, height: tam)
    default: Circle().fill(Color.primary.opacity(0.25)).frame(width: tam, height: tam)
    }
}

/// Las cifras con sus unidades: «7 h 32 min», «78 g» (cifras grandes, unidades pequeñas)
func cifrasYUnidades<A: ShapeStyle, B: ShapeStyle>(_ s: String, grande: CGFloat, chica: CGFloat, cifra: A, unidad: B) -> Text {
    var t = Text("")
    for (i, parte) in s.split(separator: " ").enumerated() {
        let esCifra = parte.first?.isNumber == true
        // «78g» pegado: la cifra y la unidad por separado
        if esCifra, let corte = parte.firstIndex(where: { !$0.isNumber && $0 != "," && $0 != "." }) {
            t = t + Text((i > 0 ? " " : "") + parte[..<corte]).font(.cifra(grande)).foregroundStyle(cifra)
                + Text(String(parte[corte...])).font(.cifra(chica)).foregroundStyle(unidad)
        } else {
            let trozo = Text((i > 0 ? " " : "") + parte)
            t = t + (esCifra ? trozo.font(.cifra(grande)).foregroundStyle(cifra) : trozo.font(.cifra(chica)).foregroundStyle(unidad))
        }
    }
    return t
}

/// Lo que se enseña cuando no hay datos de hoy (la app no se ha abierto hoy, o nunca): un icono en su círculo y el texto
struct SinDatos: View {
    @Environment(\.colorScheme) private var esquema
    @Environment(\.widgetRenderingMode) private var modoSistema
    @Environment(\.modoPrueba) private var modoPrueba
    private var pleno: Bool { (modoPrueba ?? modoSistema) == .fullColor }
    @Environment(\.showsWidgetContainerBackground) private var conFondo
    @Environment(\.sinFondoPrueba) private var sinFondoPrueba
    /// (Belleza Excelsior) En StandBy (el iPhone cargando, de lado) el sistema quita el fondo y lo pinta sobre negro, más grande
    private var enStandBy: Bool { (sinFondoPrueba ?? !conFondo) && pleno }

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
            // (belleza 117) el icono en un círculo con degradado lila y su canto
            ZStack {
                Circle().fill(LinearGradient(colors: [Paleta.lila.opacity(0.24), Paleta.lila.opacity(0.08)], startPoint: .top, endPoint: .bottom))
                    .overlay(Circle().strokeBorder(Paleta.lila.opacity(0.25), lineWidth: 0.8))
                // (premium 215) el icono, en claro, en el morado de la marca (se lee mejor sobre el papel)
                Image(systemName: iconoTexto).font(.system(size: 15, weight: .semibold)).foregroundStyle(esquema == .dark ? Paleta.lila : Paleta.morado)
            }
            .frame(width: 34, height: 34)
            // (premium 214) un aro punteado alrededor: está esperando
            .overlay(Circle().strokeBorder(Paleta.lila.opacity(0.3), style: StrokeStyle(lineWidth: 1, dash: [2, 3])).padding(-5))
            .widgetAccentable()
            // (belleza 118) el texto, con un poco más de aire entre líneas
            // (excelsior 441) en StandBy, el texto del widget vacío un punto mayor y más claro (se lee desde lejos)
            Text(texto).font(.system(size: enStandBy ? 14.5 : 13, weight: .medium)).foregroundStyle(enStandBy ? Paleta.tinta(esquema).opacity(0.85) : Paleta.secundaria(esquema)).lineSpacing(1.5).fixedSize(horizontal: false, vertical: true)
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
            Image(systemName: "checkmark.seal.fill").font(.system(size: tam)).foregroundStyle(LinearGradient(colors: [Paleta.verde, Paleta.verdeHondo], startPoint: .top, endPoint: .bottom))
                .shadow(color: Paleta.verde.opacity(0.35), radius: 6).widgetAccentable()
                // (belleza 119) detrás del sello, un halo verde
                .background(Circle().fill(RadialGradient(colors: [Paleta.verde.opacity(0.28), .clear], center: .center, startRadius: 0, endRadius: tam)).frame(width: tam * 2, height: tam * 2))
                .accessibilityHidden(true)
            // (premium 216) «Todo hecho», en degradado verde
            Text(Textos.todoHecho).font(.system(size: 15, weight: .bold))
                .foregroundStyle(LinearGradient(colors: esquema == .dark ? [Paleta.verde, Paleta.turquesa] : [Paleta.verdeHondo, Paleta.verde], startPoint: .leading, endPoint: .trailing))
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
