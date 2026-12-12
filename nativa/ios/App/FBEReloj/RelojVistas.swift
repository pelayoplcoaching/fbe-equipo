import SwiftUI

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
    static func cifraReloj(_ tam: CGFloat) -> Font { .system(size: tam, weight: .bold).width(.condensed) }
}

/// (3) El fondo de cada pantalla: la noche con la luz lila arriba a la derecha y, si se pide, una luz del color del momento
/// abajo (lila en el descanso, oro en la serie)
struct FondoReloj: View {
    var tinte: Color? = nil
    var body: some View {
        ZStack {
            LinearGradient(colors: [ColorReloj.noche, ColorReloj.nocheHonda, .black], startPoint: .top, endPoint: .bottom)
            RadialGradient(colors: [ColorReloj.lila.opacity(0.28), .clear], center: .topTrailing, startRadius: 0, endRadius: 170)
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
    var body: some View {
        RoundedRectangle(cornerRadius: 16, style: .continuous)
            .fill(LinearGradient(colors: [ColorReloj.tarjeta.opacity(0.95), ColorReloj.noche.opacity(0.9)], startPoint: .topLeading, endPoint: .bottomTrailing))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).strokeBorder((resalte ?? .white).opacity(resalte == nil ? 0.08 : 0.35), lineWidth: 1))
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
                        Image(systemName: "arrow.up.forward.app.fill").font(.system(size: 15, weight: .semibold)).foregroundStyle(ColorReloj.lila)
                    }
                    .frame(width: 32, height: 32)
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
            Image(systemName: icono).font(.system(size: 10, weight: .bold))
            Text(texto).font(.system(size: 12, weight: .semibold))
        }
        .foregroundStyle(ColorReloj.lila)
        .textCase(nil)
    }
}

/// Una nota pequeña con su icono arriba a la izquierda
struct NotaReloj: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 5) {
            configuration.icon.font(.system(size: 10, weight: .semibold)).foregroundStyle(ColorReloj.lila)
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
                    Image(systemName: icono).font(.system(size: 10, weight: .bold))
                    Text(dia.uppercased()).font(.system(size: 12, weight: .semibold)).lineLimit(1)
                }
                .foregroundStyle(color)
            }
            // (10) el nombre de la sesión, grande y redondeado
            Text(titulo).font(.system(.title3, design: .rounded).weight(.bold)).lineLimit(2).minimumScaleFactor(0.8)
            if let detalle = h.detalle, !detalle.isEmpty {
                Text(detalle).font(.footnote).foregroundStyle(ColorReloj.lavanda).lineLimit(2)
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
                    .background(Capsule().fill(ColorReloj.verde.opacity(0.18)))
                    .padding(.top, 2)
            }
        }
        .padding(.vertical, 4)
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
                    Circle().fill(numero == 1 ? ColorReloj.oro : ColorReloj.ficha)
                    Text("\(numero)").font(.cifraReloj(12)).foregroundStyle(numero == 1 ? ColorReloj.noche : ColorReloj.lavanda)
                }
            }
            .frame(width: 20, height: 20)
            .padding(.top, 1)
            VStack(alignment: .leading, spacing: 1) {
                Text(e.n).font(.system(size: 15, weight: .semibold)).lineLimit(2)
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
                (Text("\(s.hechas)").font(.cifraReloj(24)).foregroundStyle(.white)
                 + Text(" de \(s.total) sesiones").font(.footnote).foregroundStyle(ColorReloj.lavanda))
                Spacer(minLength: 0)
                // (15) la racha de semanas, con su llama, si la hay
                if let r = s.racha, r > 0 {
                    HStack(spacing: 2) {
                        Image(systemName: "flame.fill").font(.system(size: 12, weight: .bold)).foregroundStyle(LinearGradient(colors: [ColorReloj.oro, ColorReloj.coralHondo], startPoint: .top, endPoint: .bottom))
                        Text("\(r)").font(.cifraReloj(16)).foregroundStyle(.white)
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
                                    Rectangle().fill(unido(i, i - 1) ? ColorReloj.verde.opacity(0.55) : .clear)
                                    Rectangle().fill(unido(i, i + 1) ? ColorReloj.verde.opacity(0.55) : .clear)
                                }
                                .frame(height: 2)
                                PuntoDiaReloj(estado: dia.e, pasado: pasado(i))
                            }
                            .frame(height: 18)
                            Text(dia.l).font(.system(size: 10, weight: dia.e == "hoy" ? .heavy : .semibold))
                                .foregroundStyle(dia.e == "hoy" ? ColorReloj.oro : ColorReloj.lavanda.opacity(0.8))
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
                Circle().fill(ColorReloj.oro).shadow(color: ColorReloj.oro.opacity(0.6), radius: 4)
                Circle().fill(Color.white.opacity(0.9)).frame(width: 4.5, height: 4.5)
            }
            .frame(width: 18, height: 18)
        case "prog":
            Circle().strokeBorder(ColorReloj.lavanda.opacity(0.8), style: StrokeStyle(lineWidth: 1.4, dash: [2.6, 2.2]))
                .background(Circle().fill(ColorReloj.lavanda.opacity(0.10)))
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

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 7) {
                // (18) la sesión con su icono de pesa, en lila
                if let s = vivo.sesion {
                    HStack(spacing: 4) {
                        Image(systemName: "dumbbell.fill").font(.system(size: 10, weight: .bold))
                        Text(s.uppercased()).font(.system(size: 12, weight: .semibold)).lineLimit(1)
                    }
                    .foregroundStyle(ColorReloj.lila)
                }
                // (19) el ejercicio, grande y redondeado
                if let e = vivo.ejercicio ?? vivo.ahora {
                    Text(e).font(.system(.title3, design: .rounded).weight(.bold)).lineLimit(2).minimumScaleFactor(0.8)
                        .contentTransition(.opacity)
                }
                if enDescanso, let fin = vivo.fin {
                    DescansoReloj(ini: vivo.ini, fin: fin)
                    BotonesDescanso()
                    // (20) lo que viene luego, con su flecha y más pequeño
                    if let siguiente = vivo.serie {
                        Label("Luego: \(siguiente)", systemImage: "arrow.turn.down.right")
                            .font(.caption2).foregroundStyle(ColorReloj.lavanda).labelStyle(NotaReloj()).lineLimit(2)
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
                        .background(RoundedRectangle(cornerRadius: 12, style: .continuous).fill(ColorReloj.oro.opacity(0.14)))
                        .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).strokeBorder(ColorReloj.oro.opacity(0.3), lineWidth: 1))
                }
                if let h = vivo.hechas, let t = vivo.total, t > 0 {
                    ProgresoReloj(hechas: h, total: t)
                }
                PulsoReloj()
                BotonEntreno()
                    .padding(.top, 2)
            }
            .padding(.horizontal, 4)
            // (22) los cambios de serie a descanso, sin saltos
            .animation(.smooth(duration: 0.3), value: vivo)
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
    var body: some View {
        HStack(alignment: .center, spacing: 10) {
            ZStack {
                if let ini, ini < fin {
                    ProgressView(timerInterval: ini...fin, countsDown: true, label: { EmptyView() }, currentValueLabel: { EmptyView() })
                        .progressViewStyle(.circular)
                        .tint(ColorReloj.lila)
                } else {
                    Circle().stroke(ColorReloj.lila.opacity(0.35), lineWidth: 4)
                }
                Image(systemName: "moon.fill").font(.system(size: 15, weight: .semibold)).foregroundStyle(ColorReloj.lila)
            }
            .frame(width: 44, height: 44)
            .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 0) {
                // (25) «Descanso» con el icono del cronómetro
                Label("Descanso", systemImage: "timer").font(.caption2).foregroundStyle(ColorReloj.lavanda).labelStyle(NotaReloj())
                // (26) la cuenta atrás en cifras estrechas, con una sombra de oro
                Text(timerInterval: Date()...fin, countsDown: true)
                    .font(.cifraReloj(42))
                    .monospacedDigit()
                    .foregroundStyle(LinearGradient(colors: [ColorReloj.oro, ColorReloj.oroHondo], startPoint: .top, endPoint: .bottom))
                    .shadow(color: ColorReloj.oro.opacity(0.35), radius: 6)
                    .lineLimit(1).minimumScaleFactor(0.7)
            }
        }
    }
}

/// (27) Las series hechas: barra de verde a turquesa con un punto de luz al final y la cifra estrecha
struct ProgresoReloj: View {
    let hechas: Int
    let total: Int
    var body: some View {
        let v = Double(min(hechas, total)) / Double(total)
        VStack(alignment: .leading, spacing: 4) {
            (Text("\(hechas)").font(.cifraReloj(16)).foregroundStyle(.white)
             + Text(" de \(total) series").font(.caption2).foregroundStyle(ColorReloj.lavanda))
                .contentTransition(.numericText(value: Double(hechas)))
            GeometryReader { g in
                ZStack(alignment: .leading) {
                    Capsule().fill(ColorReloj.ficha)
                    if v > 0 {
                        let w = max(6, g.size.width * v)
                        Capsule().fill(LinearGradient(colors: [ColorReloj.verde, ColorReloj.turquesa], startPoint: .leading, endPoint: .trailing))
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

    var body: some View {
        if conexion.alcanzable {
            HStack(spacing: 6) {
                // (29) «+30 s» en morado con su borde; (30) «Saltar» en oro con su icono, como los botones de los widgets
                Button { conexion.mandarAccion("mas30") } label: {
                    Text("+30 s").font(.system(size: 15, weight: .semibold)).frame(maxWidth: .infinity, minHeight: 38)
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
                    )
                }
            }
            // (31) al pulsar, el botón se hunde un poco
            .buttonStyle(PulsarReloj())
        }
    }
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

struct PulsoReloj: View {
    @EnvironmentObject var entreno: EntrenoReloj

    var body: some View {
        if let bpm = entreno.bpm {
            // (32) el pulso en su ficha coral: (33) el corazón late con cada lectura nueva, (34) cifra estrecha que cambia sin saltos
            HStack(alignment: .firstTextBaseline, spacing: 5) {
                Image(systemName: "heart.fill")
                    .font(.system(size: 18, weight: .bold))
                    .foregroundStyle(LinearGradient(colors: [ColorReloj.coral, ColorReloj.coralHondo], startPoint: .top, endPoint: .bottom))
                    .symbolEffect(.bounce, value: bpm)
                Text("\(bpm)").font(.cifraReloj(30)).monospacedDigit()
                    .contentTransition(.numericText(value: Double(bpm)))
                    .animation(.snappy, value: bpm)
                Text("ppm").font(.caption2).foregroundStyle(ColorReloj.lavanda)
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 10).padding(.vertical, 5)
            .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(ColorReloj.coral.opacity(0.14)))
            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(ColorReloj.coral.opacity(0.28), lineWidth: 1))
            .accessibilityElement(children: .combine)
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

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            if entreno.activo {
                // (36) «Dejar de medir», en coral y con su borde, sin el rojo del sistema
                Button { entreno.terminar() } label: {
                    Label("Dejar de medir", systemImage: "stop.fill")
                        .font(.system(size: 15, weight: .semibold))
                        .frame(maxWidth: .infinity, minHeight: 40)
                        .foregroundStyle(ColorReloj.coral)
                        .background(Capsule().fill(ColorReloj.coral.opacity(0.12)))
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
                                .shadow(color: ColorReloj.morado.opacity(0.5), radius: 6, y: 2)
                        )
                }
                .buttonStyle(PulsarReloj())
            }
            if entreno.sinPermiso {
                // (38) el aviso del permiso, con su icono
                Label("Para medir el pulso, permite a FBE Equipo usar Salud en los ajustes del reloj.", systemImage: "exclamationmark.circle")
                    .font(.caption2).foregroundStyle(ColorReloj.lavanda).labelStyle(NotaReloj())
            }
        }
    }
}
