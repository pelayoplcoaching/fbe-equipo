import UIKit
import Capacitor
import AVFoundation
import CoreHaptics

/// (App Store, 15/12/2026) Lo del iPhone para «La travesía», el juego de los descansos:
///   · juegoPantalla({ completa }): a pantalla completa de verdad mientras se juega (sin la barra de la hora, y el toque de
///     abajo de la pantalla es del juego a la primera; la raya de abajo la esconde SystemBars, desde la web). Al cerrar
///     el juego, como estaba.
///     Y, mientras se juega, el sonido del juego se mezcla con la música que suene (no la para).
///   · audioDeFuera(): ¿suena música de otra app (o la de Apple Music que se puso desde la sesión)? Entonces el juego no
///     pone la suya.
///   · hapticoPatron({ eventos, fuerza }): una vibración dibujada con el motor de vibración del iPhone (Core Haptics):
///     toques (t, intensidad i, nitidez s) y zumbidos (con d, su duración, y si acaso su curva de intensidad). fuerza:
///     la «Intensidad del tacto» (0,6 suave, 1 normal, 1,6 marcado).
extension FbeAppPlugin {
    private static var audioAntes: (AVAudioSession.Category, AVAudioSession.Mode, AVAudioSession.CategoryOptions)?

    @objc func juegoPantalla(_ call: CAPPluginCall) {
        let completa = call.getBool("completa") ?? false
        DispatchQueue.main.async { [weak self] in
            ViewController.enJuego = completa
            self?.bridge?.statusBarVisible = !completa
            if let vc = self?.bridge?.viewController {
                vc.setNeedsUpdateOfHomeIndicatorAutoHidden()
                vc.setNeedsUpdateOfScreenEdgesDeferringSystemGestures()
            }
            let sesion = AVAudioSession.sharedInstance()
            if completa {
                if Self.audioAntes == nil { Self.audioAntes = (sesion.category, sesion.mode, sesion.categoryOptions) }
                try? sesion.setCategory(.playback, mode: .default, options: [.mixWithOthers])
            } else if let a = Self.audioAntes {
                try? sesion.setCategory(a.0, mode: a.1, options: a.2)
                Self.audioAntes = nil
            }
            call.resolve(["ok": true])
        }
    }

    @objc func audioDeFuera(_ call: CAPPluginCall) {
        let s = AVAudioSession.sharedInstance()
        call.resolve(["suena": s.isOtherAudioPlaying || s.secondaryAudioShouldBeSilencedHint])
    }

    @objc func hapticoPatron(_ call: CAPPluginCall) {
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { call.resolve(["ok": false]); return }
        let fuerza = Float(min(1.6, max(0.4, call.getDouble("fuerza") ?? 1)))
        let lista = call.getArray("eventos", JSObject.self) ?? []
        var eventos: [CHHapticEvent] = []
        var curvas: [CHHapticParameterCurve] = []
        for o in lista.prefix(24) {
            let t = max(0, min(3, (o["t"] as? Double) ?? 0))
            let i = Float(max(0, min(1, (o["i"] as? Double) ?? 0.5))) * fuerza
            let s = Float(max(0, min(1, (o["s"] as? Double) ?? 0.5)))
            let p = [CHHapticEventParameter(parameterID: .hapticIntensity, value: min(1, i)), CHHapticEventParameter(parameterID: .hapticSharpness, value: s)]
            if let d = o["d"] as? Double, d > 0 {
                eventos.append(CHHapticEvent(eventType: .hapticContinuous, parameters: p, relativeTime: t, duration: min(2, d)))
                if let c = o["curva"] as? [[Double]], c.count >= 2 {
                    let puntos = c.prefix(8).compactMap { x -> CHHapticParameterCurve.ControlPoint? in
                        guard x.count == 2 else { return nil }
                        return CHHapticParameterCurve.ControlPoint(relativeTime: max(0, min(2, x[0])), value: Float(max(0, min(1, x[1]))))
                    }
                    if puntos.count >= 2 { curvas.append(CHHapticParameterCurve(parameterID: .hapticIntensityControl, controlPoints: puntos, relativeTime: t)) }
                }
            } else {
                eventos.append(CHHapticEvent(eventType: .hapticTransient, parameters: p, relativeTime: t))
            }
        }
        guard !eventos.isEmpty else { call.resolve(["ok": false]); return }
        Haptica.tocar(eventos, curvas)
        call.resolve(["ok": true])
    }
}

/// El motor de vibración, uno para toda la app: se enciende al primer toque y se apaga solo cuando no se usa
enum Haptica {
    private static var motor: CHHapticEngine?
    private static func listo() -> CHHapticEngine? {
        if let m = motor { return m }
        guard let m = try? CHHapticEngine() else { return nil }
        m.playsHapticsOnly = true
        m.isAutoShutdownEnabled = true
        m.resetHandler = { try? motor?.start() }
        m.stoppedHandler = { _ in }
        motor = m
        return m
    }
    static func tocar(_ eventos: [CHHapticEvent], _ curvas: [CHHapticParameterCurve]) {
        DispatchQueue.main.async {
            guard let m = listo() else { return }
            do {
                try m.start()
                let patron = try CHHapticPattern(events: eventos, parameterCurves: curvas)
                try m.makePlayer(with: patron).start(atTime: CHHapticTimeImmediate)
            } catch { /* sin vibrar */ }
        }
    }
}
