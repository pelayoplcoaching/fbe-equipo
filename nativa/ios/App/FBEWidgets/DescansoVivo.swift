import WidgetKit
import SwiftUI
import ActivityKit
import AppIntents

/// (Widgets) 6 · El descanso en vivo: pantalla bloqueada, isla dinámica, Apple Watch y StandBy. La luna es el anillo de
/// la cuenta atrás; en los 10 últimos segundos pasa a oro. «+30 s» y «Saltar» corren en la app (Descanso.swift).
struct DescansoVivo: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: DescansoAtributos.self) { ctx in
            DescansoBloqueada(estado: ctx.state)
                .activityBackgroundTint(Paleta.noche)
                .activitySystemActionForegroundColor(Paleta.blanco)
                .widgetURL(Enlace.url("sesion"))
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Anillo(estado: ctx.state, grosor: 5).frame(width: 46, height: 46).padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(timerInterval: ctx.state.inicio...ctx.state.fin, countsDown: true)
                        .font(.cifra(30)).monospacedDigit().foregroundStyle(Paleta.blanco).multilineTextAlignment(.trailing).frame(maxWidth: 90)
                }
                DynamicIslandExpandedRegion(.center) {
                    Text("Descanso").font(.etiqueta(13)).foregroundStyle(Paleta.lavanda)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 8) {
                        if let s = siguiente(ctx.state) { Text(s).font(.system(size: 14, weight: .medium)).foregroundStyle(Paleta.blanco).lineLimit(1) }
                        Botones()
                    }
                }
            } compactLeading: {
                Anillo(estado: ctx.state, grosor: 3).frame(width: 20, height: 20)
            } compactTrailing: {
                Text(timerInterval: ctx.state.inicio...ctx.state.fin, countsDown: true)
                    .font(.cifra(15)).monospacedDigit().foregroundStyle(Paleta.oro).frame(maxWidth: 46)
            } minimal: {
                Anillo(estado: ctx.state, grosor: 3).frame(width: 20, height: 20)
            }
            .widgetURL(Enlace.url("sesion"))
            .keylineTint(Paleta.oro)
        }
    }
}

/// «Ahora: Sentadilla · 80 kg × 6 · serie 3 de 4»
private func siguiente(_ e: DescansoAtributos.ContentState) -> String? {
    let partes = [e.ejercicio, e.ahora].compactMap { $0 }.filter { !$0.isEmpty }
    guard !partes.isEmpty else { return nil }
    return "Ahora: " + partes.joined(separator: " · ")
}

/// El anillo de la cuenta atrás (la «luna»): lila mientras corre; oro en los 10 últimos segundos
private struct Anillo: View {
    let estado: DescansoAtributos.ContentState
    var grosor: CGFloat
    var body: some View {
        ProgressView(timerInterval: estado.inicio...estado.fin, countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }
            .progressViewStyle(.circular)
            .tint(estado.fin.timeIntervalSinceNow <= 10 ? Paleta.oro : Paleta.lila)
    }
}

private struct Botones: View {
    var body: some View {
        HStack(spacing: 10) {
            Button(intent: DescansoMas30()) {
                Text("+30 s").font(.etiqueta(14)).frame(maxWidth: .infinity).padding(.vertical, 8)
                    .background(Capsule().fill(Paleta.tarjeta)).foregroundStyle(Paleta.blanco)
            }
            .buttonStyle(.plain)
            Button(intent: DescansoSaltar()) {
                Text("Saltar").font(.etiqueta(14)).frame(maxWidth: .infinity).padding(.vertical, 8)
                    .background(Capsule().fill(Paleta.oro)).foregroundStyle(Paleta.noche)
            }
            .buttonStyle(.plain)
        }
    }
}

private struct DescansoBloqueada: View {
    let estado: DescansoAtributos.ContentState
    var body: some View {
        HStack(spacing: 14) {
            ZStack {
                Anillo(estado: estado, grosor: 6)
                Image(systemName: "moon.fill").font(.system(size: 16)).foregroundStyle(Paleta.lavanda)
            }
            .frame(width: 58, height: 58)
            VStack(alignment: .leading, spacing: 3) {
                HStack(alignment: .firstTextBaseline) {
                    Text("Descanso").font(.etiqueta(13)).foregroundStyle(Paleta.lavanda)
                    Spacer()
                    Text(timerInterval: estado.inicio...estado.fin, countsDown: true)
                        .font(.cifra(30)).monospacedDigit().foregroundStyle(Paleta.blanco).multilineTextAlignment(.trailing).frame(maxWidth: 100)
                }
                if let s = estado.serie { Text(s).font(.system(size: 12, weight: .medium)).foregroundStyle(Paleta.lavanda) }
                if let s = siguiente(estado) { Text(s).font(.system(size: 14, weight: .semibold)).foregroundStyle(Paleta.blanco).lineLimit(1) }
                Botones().padding(.top, 4)
            }
        }
        .padding(14)
    }
}
