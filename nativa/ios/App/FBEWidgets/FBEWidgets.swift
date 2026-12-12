import WidgetKit
import SwiftUI
import AppIntents

/// (Widgets) La extensión de widgets de FBE Equipo: los ocho del lienzo «Widgets de FBE Equipo».
///   Atletas: Hoy, Lo de hoy, Tu semana, Cómo llegas hoy, Menú de hoy y el descanso en vivo (con sus controles).
///   Coach: Por revisar y A quién escribir.
/// Los datos los manda la app (FbeWidgetsPlugin, desde la web) y se leen del llavero compartido (WidgetsDatos.swift).
@main
struct FBEWidgets: WidgetBundle {
    @WidgetBundleBuilder
    var body: some Widget {
        HoyWidget()
        LoDeHoyWidget()
        SemanaWidget()
        LlegasWidget()
        MenuWidget()
        PorRevisarWidget()
        EscribirWidget()
        DescansoVivo()
        if #available(iOSApplicationExtension 18.0, *) {
            ControlSesion()
            ControlDescanso()
        }
    }
}

// MARK: - Centro de control y botón de acción (iOS 18)

/// Abre la app en la sesión de hoy
@available(iOS 18.0, *)
struct AbrirSesion: AppIntent {
    static var title: LocalizedStringResource = "Sesión de hoy"
    static var openAppWhenRun: Bool = true
    init() {}
    func perform() async throws -> some IntentResult & OpensIntent {
        .result(opensIntent: OpenURLIntent(Enlace.url("sesion")))
    }
}

@available(iOS 18.0, *)
struct ControlSesion: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "fbe.control.sesion") {
            ControlWidgetButton(action: AbrirSesion()) {
                // (belleza 199) las pesas, que en el centro de control se leen mejor que la figura
                Label("Sesión de hoy", systemImage: "dumbbell.fill")
            }
            .tint(Paleta.oro)
        }
        .displayName("Sesión de hoy")
        .description("Abre tu sesión de hoy.")
    }
}

/// Arranca un descanso de 2 minutos (con su cuenta atrás en la pantalla bloqueada y su aviso)
@available(iOS 18.0, *)
struct ControlDescanso: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "fbe.control.descanso") {
            ControlWidgetButton(action: EmpezarDescanso()) {
                Label("Descanso de 2 min", systemImage: "timer")
            }
            .tint(Paleta.lila)
        }
        .displayName("Descanso de 2 min")
        .description("Arranca un descanso de 2 minutos.")
    }
}
