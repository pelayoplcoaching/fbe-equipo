import WidgetKit
import SwiftUI
import AppIntents

/// (Widgets) La extensión de widgets de FBE Equipo: los ocho del lienzo «Widgets de FBE Equipo».
///   Atletas: Hoy, Lo de hoy, Tu semana, Cómo llegas hoy, Menú de hoy, Tu travesía, Tu equipo hoy (1.0.9), Tu coach (1.0.10), Tu ejercicio (1.0.12) y el descanso en
///   vivo (con sus controles).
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
        TravesiaWidget()
        EquipoWidget()
        CoachWidget()
        EjercicioWidget()
        PorRevisarWidget()
        EscribirWidget()
        DescansoVivo()
        SubidaEnVivo()
        if #available(iOSApplicationExtension 18.0, *) {
            ControlSesion()
            ControlDescanso()
            ControlGrabarSerie()
            ControlEscribirCoach()
            ControlNotaVoz()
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

/// (Nativas: 1) Abre la cámara de FBE Equipo para grabar la serie, también con el iPhone bloqueado (FBECamara). Se pone
/// en la pantalla bloqueada, en el Centro de control, en el botón de Acción o en el botón Cámara.
@available(iOS 18.0, *)
struct ControlGrabarSerie: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "fbe.control.grabar") {
            ControlWidgetButton(action: GrabarSerieIntent()) {
                Label("Grabar la serie", systemImage: "video.fill")
            }
            .tint(Paleta.oro)
        }
        .displayName("Grabar la serie")
        .description("Abre la cámara para grabar tu serie, también con la pantalla bloqueada.")
    }
}

/// (mensajes con la app oficial, 153) Abre el chat (al atleta, con su coach; al coach, sus mensajes). En el Centro de control,
/// en la pantalla bloqueada o en el botón de Acción.
@available(iOS 18.0, *)
struct AbrirChat: AppIntent {
    static var title: LocalizedStringResource = "Escribir a mi coach"
    static var openAppWhenRun: Bool = true
    init() {}
    func perform() async throws -> some IntentResult & OpensIntent {
        .result(opensIntent: OpenURLIntent(Enlace.url("ir/mensajes")))
    }
}

/// (1.0.10, F13) «Nota de voz a mi coach»: el chat, ya grabando
@available(iOS 18.0, *)
struct AbrirChatGrabando: AppIntent {
    static var title: LocalizedStringResource = "Nota de voz a mi coach"
    static var openAppWhenRun: Bool = true
    init() {}
    func perform() async throws -> some IntentResult & OpensIntent {
        .result(opensIntent: OpenURLIntent(Enlace.url("ir/grabar")))
    }
}

@available(iOS 18.0, *)
struct ControlNotaVoz: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "fbe.control.voz") {
            ControlWidgetButton(action: AbrirChatGrabando()) {
                Label("Nota de voz a mi coach", systemImage: "mic.fill")
            }
            .tint(Paleta.lila)
        }
        .displayName("Nota de voz a mi coach")
        .description("Abre el chat con tu coach ya grabando.")
    }
}

@available(iOS 18.0, *)
struct ControlEscribirCoach: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "fbe.control.chat") {
            ControlWidgetButton(action: AbrirChat()) {
                Label("Escribir a mi coach", systemImage: "bubble.left.and.bubble.right.fill")
            }
            .tint(Paleta.lila)
        }
        .displayName("Escribir a mi coach")
        .description("Abre el chat con tu coach.")
    }
}
