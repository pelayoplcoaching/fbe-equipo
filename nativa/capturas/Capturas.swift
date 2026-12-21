import SwiftUI
import WidgetKit
import UIKit

/// (Widgets) Capturas de los widgets sin iPhone: este programa se compila junto con las vistas de FBEWidgets para el
/// simulador (hacer.sh) y pinta cada widget, en oscuro y en claro y en sus tamaños, en hojas PNG (una por widget). Sirve
/// para ver los cambios de diseño en el Mac de GitHub (ios-capturas.yml). No va en la app.
/// Tamaños: los de un iPhone de 6,1" (393 × 852): pequeño 158, mediano 338 × 158, grande 338 × 354.

private let gris = Color(red: 0.17, green: 0.17, blue: 0.19)
private let papel = Color(red: 0.60, green: 0.58, blue: 0.66)

private struct Celda: Identifiable {
    let id = UUID()
    let etiqueta: String
    let familia: WidgetFamily
    let vista: AnyView
    var tinte: Color? = nil
}

private func tam(_ f: WidgetFamily) -> CGSize {
    switch f {
    case .systemSmall: return CGSize(width: 158, height: 158)
    case .systemMedium: return CGSize(width: 338, height: 158)
    case .systemLarge: return CGSize(width: 338, height: 354)
    case .accessoryRectangular: return CGSize(width: 172, height: 76)
    case .accessoryCircular: return CGSize(width: 76, height: 76)
    case .accessoryInline: return CGSize(width: 257, height: 26)
    default: return CGSize(width: 338, height: 158)
    }
}

private func esAccesorio(_ f: WidgetFamily) -> Bool { [.accessoryRectangular, .accessoryCircular, .accessoryInline].contains(f) }

/// Un widget como se ve en la pantalla de inicio (con su fondo y su margen) o en la bloqueada (sobre un fondo de pantalla)
private struct Marco: View {
    let c: Celda
    let esquema: ColorScheme
    /// Pantalla de inicio tintada o transparente: sin fondo y en modo acentuado (luego se pasa todo a blanco)
    var tintado = false
    var body: some View {
        let t = tam(c.familia)
        VStack(alignment: .leading, spacing: 4) {
            Text(c.etiqueta).font(.system(size: 10, weight: .medium)).foregroundStyle(.white.opacity(0.7))
            if c.familia == .systemExtraLarge {
                // Libre: la vista tal cual (el descanso en vivo y la isla, que no son widgets de la pantalla de inicio)
                c.vista
            } else if tintado {
                let t = tam(c.familia)
                c.vista.padding(16).frame(width: t.width, height: t.height)
                    .containerShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                    .environment(\.colorScheme, .dark)
                    .environment(\.modoPrueba, .accented)
            } else if esAccesorio(c.familia) {
                c.vista
                    .foregroundStyle(.white)
                    .frame(width: t.width, height: t.height)
                    .background(LinearGradient(colors: [Color(red: 0.25, green: 0.30, blue: 0.45), Color(red: 0.12, green: 0.14, blue: 0.22)], startPoint: .top, endPoint: .bottom))
                    .environment(\.colorScheme, .dark)
            } else {
                ZStack {
                    CapaFondo(tinte: c.tinte)
                    c.vista.padding(16).frame(width: t.width, height: t.height)
                }
                .frame(width: t.width, height: t.height)
                .containerShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                .environment(\.colorScheme, esquema)
            }
        }
        .environment(\.familiaPrueba, c.familia)
        .environment(\.enCaptura, true)
    }
}

private struct Hoja: View {
    let titulo: String
    let celdas: [Celda]
    var conClaro = true
    var tintado = false
    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(titulo).font(.system(size: 18, weight: .bold)).foregroundStyle(.white)
            fila(.dark)
            if conClaro && !tintado { fila(.light).padding(10).background(RoundedRectangle(cornerRadius: 26).fill(papel)) }
        }
        .padding(20)
        .background(tintado ? Color.clear : gris)
    }
    private func fila(_ e: ColorScheme) -> some View {
        // Hasta 4 por fila
        let filas = stride(from: 0, to: celdas.count, by: 4).map { Array(celdas[$0..<min($0 + 4, celdas.count)]) }
        return VStack(alignment: .leading, spacing: 14) {
            ForEach(Array(filas.enumerated()), id: \.offset) { _, f in
                HStack(alignment: .top, spacing: 14) {
                    ForEach(f) { c in Marco(c: c, esquema: e, tintado: tintado) }
                }
            }
        }
    }
}

// MARK: - Los datos de cada caso

private func entrada(_ d: DatosWidgets?) -> EntradaFBE { EntradaFBE(date: Date(), datos: d) }
private func atleta(_ cambia: (inout DatosWidgets) -> Void = { _ in }) -> EntradaFBE {
    var d = Muestra.atleta; cambia(&d); return entrada(d)
}
private func coach(_ cambia: (inout DatosWidgets) -> Void = { _ in }) -> EntradaFBE {
    var d = Muestra.coach; cambia(&d); return entrada(d)
}
private let vacio = entrada(nil)
private let soloCoach = coach()

/// (1.0.7) La foto de muestra del plato: el segundo argumento (una foto de la casa, que pasa hacer.sh); sin él, ninguna
private let fotoMuestra: Data? = CommandLine.arguments.dropFirst(2).first.flatMap { try? Data(contentsOf: URL(fileURLWithPath: $0)) }

private func c(_ etq: String, _ f: WidgetFamily, _ v: some View, tinte: Color? = nil) -> Celda { Celda(etiqueta: etq, familia: f, vista: AnyView(v), tinte: tinte) }

/// (Belleza Excelsior) Un widget pequeño como en StandBy: sin su fondo, sobre negro
@MainActor
private func enStandBy(_ v: some View) -> some View {
    v.padding(16).frame(width: 158, height: 158)
        .background(Color.black)
        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
        .environment(\.familiaPrueba, .systemSmall)
        .environment(\.sinFondoPrueba, true)
        .environment(\.colorScheme, .dark)
}

/// La isla dinámica, compuesta a mano con las mismas piezas (fuera de una Live Activity no se puede pintar la de verdad)
private struct IslaPrueba: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            VStack(spacing: 6) {
                HStack(alignment: .center) {
                    IslaAnillo(estado: estado)
                    Spacer()
                    EtiquetaDescanso(logo: true)
                    Spacer()
                    IslaCuenta(estado: estado)
                }
                IslaAbajo(estado: estado)
            }
            .padding(.horizontal, 18).padding(.vertical, 16)
            .frame(width: 370)
            .background(Color.black)
            .clipShape(RoundedRectangle(cornerRadius: 44, style: .continuous))
            HStack {
                AnilloLuna(estado: estado, luna: 7).frame(width: 20, height: 20)
                Spacer()
                CuentaCompacta(estado: estado)
            }
            .padding(.horizontal, 12).frame(width: 250, height: 36)
            .background(Capsule().fill(Color.black))
        }
        .environment(\.enCaptura, true)
        .environment(\.colorScheme, .dark)
    }
}

/// (mejoras nativas) La isla durante la sesión, entre descanso y descanso
private struct IslaSesionPrueba: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            VStack(spacing: 6) {
                HStack(alignment: .center) {
                    IslaSeries(estado: estado)
                    Spacer()
                    EtiquetaSesion(nombre: estado.sesion, logo: true)
                    Spacer()
                    RelojSesion(estado: estado, tam: 30).frame(maxWidth: 96, alignment: .trailing)
                }
                IslaAbajoSesion(estado: estado)
            }
            .padding(.horizontal, 18).padding(.vertical, 16)
            .frame(width: 370)
            .background(Color.black)
            .clipShape(RoundedRectangle(cornerRadius: 44, style: .continuous))
            HStack {
                AnilloSeries(estado: estado, icono: 7, fondo: false).frame(width: 20, height: 20)
                Spacer()
                RelojSesion(estado: estado, tam: 15, color: Paleta.lavanda).frame(maxWidth: 50)
            }
            .padding(.horizontal, 12).frame(width: 250, height: 36)
            .background(Capsule().fill(Color.black))
        }
        .environment(\.enCaptura, true)
        .environment(\.colorScheme, .dark)
    }
}

@MainActor
/// (1.0.12) «Tu ejercicio», con cada dato
private func ej(_ d: DatoEjercicio, _ e: EjercicioGuardado? = ProveedorEjercicio.muestra) -> EjercicioVista { EjercicioVista(e: EntradaEjercicio(date: Date(), ejercicio: e, dato: d)) }
private let ejLargo = EjercicioGuardado(s: "x", n: "Elevaciones laterales en polea a una mano", m: "12,5 kg × 15", f: "3 nov", e: "18,8 kg", c: "−0,6 kg", u: FechaMadrid.dia(Date().addingTimeInterval(-5 * 86400)), us: "10 kg × 15", p: [19.4, 19, 18.6, 18.8])
private let ejSinPeso = EjercicioGuardado(s: "y", n: "Dominadas", m: "12 reps", f: "14 dic", e: nil, c: nil, u: FechaMadrid.dia(), us: "11 reps", p: nil)
@MainActor private func celdasEjercicio() -> [Celda] {
    [c("1RM", .systemSmall, ej(.fuerza)), c("mejor serie", .systemSmall, ej(.mejor)), c("última vez", .systemSmall, ej(.ultima, ejLargo)), c("sin peso", .systemSmall, ej(.fuerza, ejSinPeso)),
     c("mediano", .systemMedium, ej(.fuerza)), c("mediano · largo", .systemMedium, ej(.fuerza, ejLargo)), c("mediano · sin peso", .systemMedium, ej(.ultima, ejSinPeso)), c("sin datos", .systemSmall, ej(.fuerza, nil))]
}
@MainActor private func celdasEjercicioBloqueada() -> [Celda] {
    [c("rectangular", .accessoryRectangular, ej(.fuerza)), c("rectangular · largo", .accessoryRectangular, ej(.mejor, ejLargo)), c("en línea", .accessoryInline, ej(.fuerza))]
}

@MainActor
private func hojas() -> [(String, AnyView)] {
    let hecha = atleta { $0.hoy?.estado = "hecha" }
    let descanso = atleta { $0.hoy = .init(dia: "viernes 11", estado: "descanso", titulo: "Descanso", detalle: "Mañana: Torso B", sub: nil, ejercicios: nil) }
    let todo = atleta { d in d.falta = d.falta?.map { var x = $0; x.hecho = true; return x } }
    let largo = atleta { $0.hoy?.titulo = "Empuje y tracción con técnica de sentadilla"; $0.falta?[3].txt = "Respiración diafragmática de 5 minutos" }
    let medio = atleta { $0.llegas = .init(sueno: "6 h 05 min", frase: "Pulso algo más alto que tu media", nivel: "medio") }
    let bajo = atleta { $0.llegas = .init(sueno: "4 h 50 min", frase: "Has dormido poco y la HRV está baja: hoy, con calma", nivel: "bajo") }
    let comido = atleta { $0.menu?.comido = true; $0.menu?.llevas = "120 g" }
    let sinCifras = atleta { $0.menu = .init(id: "x", cab: "Lo siguiente · cena", plato: "Tortilla de patatas con ensalada", cifra: nil, llevas: nil, de: nil, comido: false) }
    let cero = coach { $0.coach?.revisar = .init(total: 0, sesiones: 0, checkin: 0, videos: 0, semanalHechas: nil, semanalTotal: nil) }
    let muchos = coach { $0.coach?.revisar = .init(total: 16, sesiones: 4, checkin: 1, videos: 11, semanalHechas: nil, semanalTotal: nil) }
    let nadie = coach { $0.coach?.escribir = [] }
    let deAtleta = atleta()
    let pocas = atleta { d in d.falta = Array((d.falta ?? []).suffix(3)) }
    let platoLargo = atleta { $0.menu?.plato = "Salmón al horno con boniato asado y espárragos trigueros" }
    let uno = coach { d in let l = d.coach?.escribir ?? []; d.coach?.escribir = Array(l.prefix(1)) }
    let completaHecha = atleta { d in
        d.semana = .init(dias: [.init(l: "L", e: "hecho"), .init(l: "M", e: "no"), .init(l: "X", e: "hecho"), .init(l: "J", e: "hecho"), .init(l: "V", e: "hecho"), .init(l: "S", e: "no"), .init(l: "D", e: "no")], hechas: 4, total: 4, racha: 8)
        d.hoy?.estado = "hecha"
    }
    let completa = atleta { $0.semana = .init(dias: [.init(l: "L", e: "hecho"), .init(l: "M", e: "hecho"), .init(l: "X", e: "no"), .init(l: "J", e: "hecho"), .init(l: "V", e: "hecho"), .init(l: "S", e: "no"), .init(l: "D", e: "no")], hechas: 4, total: 4, racha: 1) }

    let ahora = Date()
    let descansoEstado = DescansoAtributos.ContentState(inicio: ahora.addingTimeInterval(-50), fin: ahora.addingTimeInterval(70), serie: "Serie 3 de 4", ejercicio: "Sentadilla", ahora: "80 kg × 6")
    var sesionEstado = DescansoAtributos.ContentState(inicio: ahora.addingTimeInterval(-1450), fin: ahora.addingTimeInterval(-1450), serie: "Serie 3 de 4: 80 kg × 6", ejercicio: "Sentadilla", ahora: nil)
    sesionEstado.modo = "serie"; sesionEstado.sesion = "Pierna A"; sesionEstado.hechas = 12; sesionEstado.total = 20
    // (18/12/2026) con «Hecha» y, si la serie pide RPE, con los cinco botones de RPE
    var sesionHecha = sesionEstado
    sesionHecha.marca = "demo:3"
    var sesionRPE = sesionHecha
    sesionRPE.rpe = 8
    // (18/12/2026) el descanso que ya trae la serie que viene: al acabar, sus botones («Hecha» o los cinco de RPE)
    var descansoHecha = descansoEstado
    descansoHecha.marca = "demo:3"
    var descansoRPE = descansoHecha
    descansoRPE.rpe = 8

    return [
        ("0-tu-ejercicio", AnyView(Hoja(titulo: "Tu ejercicio", celdas: celdasEjercicio()))),
        ("0-tu-ejercicio-bloqueada", AnyView(Hoja(titulo: "Tu ejercicio · pantalla bloqueada", celdas: celdasEjercicioBloqueada(), conClaro: false))),
        ("1-hoy", AnyView(Hoja(titulo: "Hoy", celdas: [
            c("pequeño", .systemSmall, HoyVista(e: atleta()), tinte: HoyVista.tinte(atleta())),
            c("pequeño · hecha", .systemSmall, HoyVista(e: hecha), tinte: HoyVista.tinte(hecha)),
            c("pequeño · descanso", .systemSmall, HoyVista(e: descanso), tinte: HoyVista.tinte(descanso)),
            c("pequeño · sin datos", .systemSmall, HoyVista(e: vacio), tinte: HoyVista.tinte(vacio)),
            c("mediano", .systemMedium, HoyVista(e: atleta()), tinte: HoyVista.tinte(atleta())),
            c("mediano · todo hecho", .systemMedium, HoyVista(e: todo), tinte: HoyVista.tinte(todo)),
            c("mediano · textos largos", .systemMedium, HoyVista(e: largo), tinte: HoyVista.tinte(largo)),
            c("grande", .systemLarge, HoyVista(e: atleta()), tinte: HoyVista.tinte(atleta())),
            c("grande · hecha", .systemLarge, HoyVista(e: hecha), tinte: HoyVista.tinte(hecha)),
            c("grande · descanso", .systemLarge, HoyVista(e: descanso), tinte: HoyVista.tinte(descanso)),
        ]))),
        ("1-hoy-bloqueada", AnyView(Hoja(titulo: "Hoy · pantalla bloqueada", celdas: [
            c("rectangular", .accessoryRectangular, HoyVista(e: atleta()), tinte: HoyVista.tinte(atleta())),
            c("rectangular · descanso", .accessoryRectangular, HoyVista(e: descanso), tinte: HoyVista.tinte(descanso)),
            c("rectangular · sin datos", .accessoryRectangular, HoyVista(e: vacio), tinte: HoyVista.tinte(vacio)),
        ], conClaro: false))),
        ("2-lo-de-hoy", AnyView(Hoja(titulo: "Lo de hoy", celdas: [
            c("pequeño", .systemSmall, LoDeHoyVista(e: atleta())),
            c("pequeño · todo hecho", .systemSmall, LoDeHoyVista(e: todo), tinte: LoDeHoyVista.tinte(todo)),
            c("pequeño · sin datos", .systemSmall, LoDeHoyVista(e: vacio)),
            c("mediano", .systemMedium, LoDeHoyVista(e: atleta())),
            c("todo hecho", .systemMedium, LoDeHoyVista(e: todo), tinte: LoDeHoyVista.tinte(todo)),
            c("textos largos", .systemMedium, LoDeHoyVista(e: largo)),
            c("tres casillas", .systemMedium, LoDeHoyVista(e: pocas)),
            c("sin datos", .systemMedium, LoDeHoyVista(e: vacio)),
        ]))),
        ("2-lo-de-hoy-bloqueada", AnyView(Hoja(titulo: "Lo de hoy · pantalla bloqueada", celdas: [
            c("circular", .accessoryCircular, LoDeHoyVista(e: atleta())),
            c("circular · todo hecho", .accessoryCircular, LoDeHoyVista(e: todo)),
            c("rectangular", .accessoryRectangular, LoDeHoyVista(e: atleta())),
            c("rectangular · todo hecho", .accessoryRectangular, LoDeHoyVista(e: todo)),
            c("en línea", .accessoryInline, LoDeHoyVista(e: atleta())),
            c("rectangular · sin datos", .accessoryRectangular, LoDeHoyVista(e: vacio)),
        ], conClaro: false))),
        ("3-semana-grande", AnyView(Hoja(titulo: "Tu semana · grande", celdas: [
            c("grande", .systemLarge, SemanaVista(e: atleta()), tinte: SemanaVista.tinte(atleta())),
            c("grande · semana completa", .systemLarge, SemanaVista(e: completaHecha), tinte: SemanaVista.tinte(completaHecha)),
            c("grande · descanso", .systemLarge, SemanaVista(e: descanso), tinte: SemanaVista.tinte(descanso)),
        ]))),
        ("3-semana", AnyView(Hoja(titulo: "Tu semana", celdas: [
            c("pequeño", .systemSmall, SemanaVista(e: atleta()), tinte: SemanaVista.tinte(atleta())),
            c("mediano", .systemMedium, SemanaVista(e: atleta()), tinte: SemanaVista.tinte(atleta())),
            c("semana completa", .systemMedium, SemanaVista(e: completa), tinte: SemanaVista.tinte(completa)),
            c("sin datos", .systemMedium, SemanaVista(e: vacio), tinte: SemanaVista.tinte(vacio)),
            c("circular", .accessoryCircular, SemanaVista(e: atleta()), tinte: SemanaVista.tinte(atleta())),
            c("rectangular", .accessoryRectangular, SemanaVista(e: atleta()), tinte: SemanaVista.tinte(atleta())),
            c("en línea", .accessoryInline, SemanaVista(e: atleta()), tinte: SemanaVista.tinte(atleta())),
        ]))),
        ("4-llegas", AnyView(Hoja(titulo: "Cómo llegas hoy", celdas: [
            c("bien", .systemSmall, LlegasVista(e: atleta()), tinte: LlegasVista.tinte(atleta())),
            c("medio", .systemSmall, LlegasVista(e: medio), tinte: LlegasVista.tinte(medio)),
            c("bajo", .systemSmall, LlegasVista(e: bajo), tinte: LlegasVista.tinte(bajo)),
            c("sin datos", .systemSmall, LlegasVista(e: vacio)),
            c("mediano", .systemMedium, LlegasVista(e: medio), tinte: LlegasVista.tinte(medio)),
        ]))),
        ("4-llegas-bloqueada", AnyView(Hoja(titulo: "Cómo llegas · pantalla bloqueada", celdas: [
            c("circular · bien", .accessoryCircular, LlegasVista(e: atleta())),
            c("circular · medio", .accessoryCircular, LlegasVista(e: medio)),
            c("circular · bajo", .accessoryCircular, LlegasVista(e: bajo)),
            c("circular · sin datos", .accessoryCircular, LlegasVista(e: vacio)),
            c("rectangular", .accessoryRectangular, LlegasVista(e: atleta())),
            c("rectangular · bajo", .accessoryRectangular, LlegasVista(e: bajo)),
            c("rectangular · sin datos", .accessoryRectangular, LlegasVista(e: vacio)),
        ], conClaro: false))),
        ("5-menu", AnyView(Hoja(titulo: "Menú de hoy", celdas: [
            c("por comer", .systemMedium, MenuVista(e: atleta()), tinte: MenuVista.tinte(atleta())),
            c("comido", .systemMedium, MenuVista(e: comido), tinte: MenuVista.tinte(comido)),
            c("sin cifras", .systemMedium, MenuVista(e: sinCifras), tinte: MenuVista.tinte(sinCifras)),
            c("sin datos", .systemMedium, MenuVista(e: vacio), tinte: MenuVista.tinte(vacio)),
            c("pequeño", .systemSmall, MenuVista(e: atleta()), tinte: MenuVista.tinte(atleta())),
            c("pequeño · comido", .systemSmall, MenuVista(e: comido), tinte: MenuVista.tinte(comido)),
            c("pequeño · sin cifras", .systemSmall, MenuVista(e: sinCifras), tinte: MenuVista.tinte(sinCifras)),
            c("pequeño · plato largo", .systemSmall, MenuVista(e: platoLargo), tinte: MenuVista.tinte(platoLargo)),
        ]))),
        // (1.0.7) con la foto del plato (la de la casa de «Arroz con pollo y verduras», que pasa hacer.sh)
        ("5-menu-foto", AnyView(Hoja(titulo: "Menú de hoy · con la foto del plato", celdas: [
            c("por comer", .systemMedium, MenuVista(e: atleta()).environment(\.fotoPrueba, fotoMuestra), tinte: MenuVista.tinte(atleta())),
            c("comido", .systemMedium, MenuVista(e: comido).environment(\.fotoPrueba, fotoMuestra), tinte: MenuVista.tinte(comido)),
            c("sin cifras", .systemMedium, MenuVista(e: sinCifras).environment(\.fotoPrueba, fotoMuestra), tinte: MenuVista.tinte(sinCifras)),
            c("plato largo", .systemMedium, MenuVista(e: platoLargo).environment(\.fotoPrueba, fotoMuestra), tinte: MenuVista.tinte(platoLargo)),
            c("pequeño", .systemSmall, MenuVista(e: atleta()).environment(\.fotoPrueba, fotoMuestra), tinte: MenuVista.tinte(atleta())),
            c("pequeño · comido", .systemSmall, MenuVista(e: comido).environment(\.fotoPrueba, fotoMuestra), tinte: MenuVista.tinte(comido)),
            c("pequeño · sin cifras", .systemSmall, MenuVista(e: sinCifras).environment(\.fotoPrueba, fotoMuestra), tinte: MenuVista.tinte(sinCifras)),
            c("pequeño · plato largo", .systemSmall, MenuVista(e: platoLargo).environment(\.fotoPrueba, fotoMuestra), tinte: MenuVista.tinte(platoLargo)),
        ]))),
        ("5-menu-bloqueada", AnyView(Hoja(titulo: "Menú · pantalla bloqueada", celdas: [
            c("rectangular", .accessoryRectangular, MenuVista(e: atleta())),
            c("rectangular · comido", .accessoryRectangular, MenuVista(e: comido)),
            c("rectangular · sin datos", .accessoryRectangular, MenuVista(e: vacio)),
        ], conClaro: false))),
        ("6-descanso", AnyView(Hoja(titulo: "Descanso en vivo", celdas: [
            c("pantalla bloqueada", .systemExtraLarge, DescansoBloqueada(estado: descansoEstado).frame(width: 370).clipShape(RoundedRectangle(cornerRadius: 24))),
            c("acabado (antes de que la app despierte)", .systemExtraLarge, DescansoBloqueada(estado: descansoEstado).frame(width: 370).clipShape(RoundedRectangle(cornerRadius: 24)).environment(\.descansoAcabado, true)),
            c("pantalla siempre encendida (atenuada)", .systemExtraLarge, DescansoBloqueada(estado: descansoEstado).frame(width: 370).clipShape(RoundedRectangle(cornerRadius: 24)).environment(\.isLuminanceReduced, true)),
            c("acabado, con la serie que viene: «Hecha»", .systemExtraLarge, DescansoBloqueada(estado: descansoHecha).frame(width: 370).clipShape(RoundedRectangle(cornerRadius: 24)).environment(\.descansoAcabado, true)),
            c("acabado, con la serie que viene: RPE (pautado 8)", .systemExtraLarge, DescansoBloqueada(estado: descansoRPE).frame(width: 370).clipShape(RoundedRectangle(cornerRadius: 24)).environment(\.descansoAcabado, true)),
            c("corriendo, con la serie que viene (aún «+30 s» y «Saltar»)", .systemExtraLarge, DescansoBloqueada(estado: descansoRPE).frame(width: 370).clipShape(RoundedRectangle(cornerRadius: 24))),
        ], conClaro: false))),
        ("0-standby", AnyView(Hoja(titulo: "StandBy (sin fondo, sobre negro)", celdas: [
            c("Hoy", .systemExtraLarge, enStandBy(HoyVista(e: atleta()))),
            c("Hoy · descanso", .systemExtraLarge, enStandBy(HoyVista(e: descanso))),
            c("Tu semana", .systemExtraLarge, enStandBy(SemanaVista(e: atleta()))),
            c("Cómo llegas", .systemExtraLarge, enStandBy(LlegasVista(e: medio))),
            c("Por revisar", .systemExtraLarge, enStandBy(PorRevisarVista(e: soloCoach))),
            c("sin datos", .systemExtraLarge, enStandBy(HoyVista(e: vacio))),
        ], conClaro: false))),
        ("6-descanso-isla", AnyView(Hoja(titulo: "Descanso · isla dinámica (ampliada y compacta)", celdas: [
            c("isla", .systemExtraLarge, IslaPrueba(estado: descansoEstado)),
            c("isla acabada, con RPE de la serie que viene", .systemExtraLarge, IslaPrueba(estado: descansoRPE).environment(\.descansoAcabado, true)),
        ], conClaro: false))),
        ("6-sesion", AnyView(Hoja(titulo: "La sesión en vivo (entre descansos)", celdas: [
            c("pantalla bloqueada", .systemExtraLarge, SesionBloqueada(estado: sesionEstado).frame(width: 370).clipShape(RoundedRectangle(cornerRadius: 24)).environment(\.enCaptura, true)),
            c("isla", .systemExtraLarge, IslaSesionPrueba(estado: sesionEstado)),
            c("con «Hecha»", .systemExtraLarge, SesionBloqueada(estado: sesionHecha).frame(width: 370).clipShape(RoundedRectangle(cornerRadius: 24)).environment(\.enCaptura, true)),
            c("con RPE (pautado 8)", .systemExtraLarge, SesionBloqueada(estado: sesionRPE).frame(width: 370).clipShape(RoundedRectangle(cornerRadius: 24)).environment(\.enCaptura, true)),
            c("isla con RPE", .systemExtraLarge, IslaSesionPrueba(estado: sesionRPE)),
        ], conClaro: false))),
        ("7-revisar", AnyView(Hoja(titulo: "Por revisar", celdas: [
            c("pequeño", .systemSmall, PorRevisarVista(e: soloCoach)),
            c("pequeño · 16", .systemSmall, PorRevisarVista(e: muchos)),
            c("pequeño · nada", .systemSmall, PorRevisarVista(e: cero)),
            c("pequeño · atleta", .systemSmall, PorRevisarVista(e: deAtleta)),
            c("mediano", .systemMedium, PorRevisarVista(e: soloCoach)),
            c("mediano · nada", .systemMedium, PorRevisarVista(e: cero)),
        ]))),
        ("7-revisar-bloqueada", AnyView(Hoja(titulo: "Por revisar · pantalla bloqueada", celdas: [
            c("circular", .accessoryCircular, PorRevisarVista(e: soloCoach)),
            c("circular · nada", .accessoryCircular, PorRevisarVista(e: cero)),
            c("circular · 16", .accessoryCircular, PorRevisarVista(e: muchos)),
            c("rectangular", .accessoryRectangular, PorRevisarVista(e: soloCoach)),
            c("rectangular · nada", .accessoryRectangular, PorRevisarVista(e: cero)),
            c("en línea", .accessoryInline, PorRevisarVista(e: soloCoach)),
            c("rectangular · atleta", .accessoryRectangular, PorRevisarVista(e: deAtleta)),
        ], conClaro: false))),
        ("9-tintado", AnyView(Hoja(titulo: "Iconos tintados o transparentes (iOS 18 y 26)", celdas: [
            c("Hoy", .systemSmall, HoyVista(e: atleta()), tinte: HoyVista.tinte(atleta())),
            c("Hoy · hecha", .systemSmall, HoyVista(e: hecha), tinte: HoyVista.tinte(hecha)),
            c("Tu semana", .systemSmall, SemanaVista(e: atleta()), tinte: SemanaVista.tinte(atleta())),
            c("Cómo llegas", .systemSmall, LlegasVista(e: atleta())),
            c("Hoy", .systemMedium, HoyVista(e: atleta()), tinte: HoyVista.tinte(atleta())),
            c("Lo de hoy", .systemMedium, LoDeHoyVista(e: atleta())),
            c("Lo de hoy · pequeño", .systemSmall, LoDeHoyVista(e: atleta())),
            c("Menú · pequeño", .systemSmall, MenuVista(e: atleta()), tinte: MenuVista.tinte(atleta())),
            c("Tu semana · grande", .systemLarge, SemanaVista(e: atleta()), tinte: SemanaVista.tinte(atleta())),
            c("Menú", .systemMedium, MenuVista(e: atleta()), tinte: MenuVista.tinte(atleta())),
            c("Por revisar", .systemMedium, PorRevisarVista(e: soloCoach)),
            c("A quién escribir", .systemMedium, EscribirVista(e: soloCoach)),
        ], tintado: true))),
        ("8-escribir", AnyView(Hoja(titulo: "A quién escribir", celdas: [
            c("mediano", .systemMedium, EscribirVista(e: soloCoach)),
            c("nadie hoy", .systemMedium, EscribirVista(e: nadie)),
            c("atleta", .systemMedium, EscribirVista(e: deAtleta)),
            c("pequeño", .systemSmall, EscribirVista(e: soloCoach)),
            c("pequeño · nadie hoy", .systemSmall, EscribirVista(e: nadie)),
            c("pequeño · solo uno", .systemSmall, EscribirVista(e: uno)),
        ]))),
    ]
}

@main
struct Capturas {
    @MainActor static func main() {
        let dir = URL(fileURLWithPath: CommandLine.arguments.dropFirst().first ?? "capturas")
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        for (nombre, vista) in hojas() {
            let r = ImageRenderer(content: vista.fixedSize())
            r.scale = 2
            guard let img = r.uiImage, let png = img.pngData() else { print("✗ \(nombre): no se pudo pintar"); continue }
            do {
                try png.write(to: dir.appendingPathComponent("\(nombre).png"))
                print("✓ \(nombre).png \(Int(img.size.width))×\(Int(img.size.height))")
            } catch {
                print("✗ \(nombre): \(error)")
            }
        }
    }
}
