import Foundation
import UIKit
import Speech
import AVFoundation
#if canImport(FoundationModels)
import FoundationModels
#endif

// (IA del iPhone, 13/12/2026) Lo que la web pide a la inteligencia del propio iPhone. Todo se hace en el móvil: nada sale de él.
//   · El modelo de Apple Intelligence (iOS 26, iPhone 15 Pro o posterior, con Apple Intelligence activada): la web le pasa
//     las instrucciones y el texto (así se pueden afinar sin otra versión de la tienda) y lee la respuesta (logica/ia-*.js).
//   · Con iOS 27, el mismo modelo mira una foto (la foto del plato). Solo si la app se compila con el SDK de iOS 27.
//   · La voz: dictar (la serie, una nota) y pasar a texto una nota de voz, con el reconocimiento de voz de Apple en el propio
//     iPhone (sin internet; si este iPhone no sabe hacerlo sin enviar el audio, no se ofrece).
// Desde la web: Capacitor.Plugins.FbeApp (iaEstado, iaResponder, iaImagen, vozPermiso, vozEscuchar, vozParar,
// vozTranscribir; el texto que se va oyendo llega como evento «vozParcial»). Ver datos/ia-iphone.js.
enum IANativa {

    /// "si", "no" (iPhone o iOS sin el modelo), "apagado" (Apple Intelligence sin activar) o "preparando" (se está bajando)
    static func modelo() -> String { ComidaNativa.estadoIA() }

    /// ¿El modelo de este iPhone entiende fotos? (iOS 27, y la app compilada con su SDK)
    static var fotos: Bool {
        #if compiler(>=6.4) && canImport(FoundationModels)
        if #available(iOS 27.0, *) { return modelo() == "si" }
        #endif
        return false
    }

    /// La respuesta del modelo a `texto` con esas instrucciones, o nil si no se puede (sin modelo, o lo rechaza)
    static func responder(instrucciones: String, texto: String, tope: Int) async -> String? {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            guard case .available = SystemLanguageModel.default.availability else { return nil }
            let sesion = LanguageModelSession(instructions: instrucciones)
            do {
                let r = try await sesion.respond(to: texto, options: GenerationOptions(temperature: 0.2, maximumResponseTokens: tope))
                return r.content
            } catch { return nil }
        }
        #endif
        return nil
    }

    /// Lo mismo, con una foto (iOS 27)
    static func responder(instrucciones: String, texto: String, imagen: UIImage, tope: Int) async -> String? {
        #if compiler(>=6.4) && canImport(FoundationModels)
        if #available(iOS 27.0, *) {
            guard case .available = SystemLanguageModel.default.availability else { return nil }
            let sesion = LanguageModelSession(instructions: instrucciones)
            do {
                let r = try await sesion.respond(options: GenerationOptions(temperature: 0.2, maximumResponseTokens: tope)) {
                    texto
                    Attachment(imagen)
                }
                return r.content
            } catch { return nil }
        }
        #endif
        return nil
    }
}

/// La voz, en el propio iPhone (Speech). Una sola escucha a la vez.
final class VozFBE: NSObject {
    static let shared = VozFBE()

    /// Lo que se va oyendo mientras escucha (lo manda FbeAppPlugin como «vozParcial»)
    var alParcial: ((String) -> Void)?

    private var motor: AVAudioEngine?
    private var conTap = false
    private var peticion: SFSpeechAudioBufferRecognitionRequest?
    private var tarea: SFSpeechRecognitionTask?
    private var silencio: Timer?
    private var tope: Timer?
    private var alFin: ((String?, String?) -> Void)?
    private var ultimo = ""
    private var antes: (AVAudioSession.Category, AVAudioSession.Mode, AVAudioSession.CategoryOptions)?

    /// El reconocedor de ese idioma, solo si sabe hacerlo sin internet
    static func reconocedor(_ idioma: String) -> SFSpeechRecognizer? {
        guard let r = SFSpeechRecognizer(locale: Locale(identifier: idioma)), r.supportsOnDeviceRecognition, r.isAvailable else { return nil }
        return r
    }

    /// "si", "permiso" (aún no se ha pedido), "denegado" (dicho que no al micro o al reconocimiento) o "no" (este iPhone no
    /// entiende ese idioma sin enviar el audio)
    static func estado(_ idioma: String) -> String {
        guard let r = SFSpeechRecognizer(locale: Locale(identifier: idioma)), r.supportsOnDeviceRecognition else { return "no" }
        let micro = AVAudioSession.sharedInstance().recordPermission
        switch SFSpeechRecognizer.authorizationStatus() {
        case .authorized: return micro == .granted ? "si" : (micro == .denied ? "denegado" : "permiso")
        case .notDetermined: return "permiso"
        default: return "denegado"
        }
    }

    /// Pide los dos permisos (reconocimiento y micro) y devuelve el estado
    static func pedirPermisos(idioma: String, listo: @escaping (String) -> Void) {
        SFSpeechRecognizer.requestAuthorization { _ in
            AVAudioSession.sharedInstance().requestRecordPermission { _ in
                DispatchQueue.main.async { listo(estado(idioma)) }
            }
        }
    }

    /// Escucha hasta que se calla (`pausa` s después de lo último: 1,6 de serie; el check-in hablado, más), 6 s sin decir nada
    /// o `maxSeg`. `fin` recibe el texto, o nil y el motivo («no», «permiso», «audio», «nada»)
    func escuchar(idioma: String, maxSeg: Double, pausa: Double = 1.6, fin: @escaping (String?, String?) -> Void) {
        DispatchQueue.main.async {
            self.terminar(texto: nil, motivo: "otra")
            guard let r = Self.reconocedor(idioma) else { fin(nil, "no"); return }
            guard Self.estado(idioma) == "si" else { fin(nil, "permiso"); return }
            let sesion = AVAudioSession.sharedInstance()
            self.antes = (sesion.category, sesion.mode, sesion.categoryOptions)
            do {
                // (la música que suene baja mientras se escucha y vuelve al acabar)
                try sesion.setCategory(.playAndRecord, mode: .measurement, options: [.duckOthers, .defaultToSpeaker, .allowBluetooth])
                try sesion.setActive(true, options: .notifyOthersOnDeactivation)
            } catch { self.soltarAudio(); fin(nil, "audio"); return }
            let p = SFSpeechAudioBufferRecognitionRequest()
            p.shouldReportPartialResults = true
            p.requiresOnDeviceRecognition = true
            let motor = AVAudioEngine()
            let entrada = motor.inputNode
            let formato = entrada.outputFormat(forBus: 0)
            guard formato.sampleRate > 0 else { self.soltarAudio(); fin(nil, "audio"); return }
            entrada.installTap(onBus: 0, bufferSize: 1024, format: formato) { buf, _ in p.append(buf) }
            self.conTap = true
            motor.prepare()
            do { try motor.start() } catch {
                entrada.removeTap(onBus: 0); self.conTap = false
                self.soltarAudio(); fin(nil, "audio"); return
            }
            self.motor = motor; self.peticion = p; self.alFin = fin; self.ultimo = ""
            self.tarea = r.recognitionTask(with: p) { [weak self] res, err in
                DispatchQueue.main.async {
                    guard let self = self, self.alFin != nil else { return }
                    if let res = res {
                        let t = res.bestTranscription.formattedString
                        if !t.isEmpty, t != self.ultimo { self.ultimo = t; self.alParcial?(t); self.callarEn(max(1.2, min(pausa, 4))) }
                        if res.isFinal { self.terminar(texto: self.ultimo, motivo: nil) }
                    } else if err != nil {
                        self.terminar(texto: self.ultimo, motivo: "nada")
                    }
                }
            }
            self.tope = Timer.scheduledTimer(withTimeInterval: max(3, min(maxSeg, 60)), repeats: false) { [weak self] _ in self?.parar() }
            self.callarEn(6)
        }
    }

    private func callarEn(_ s: Double) {
        silencio?.invalidate()
        silencio = Timer.scheduledTimer(withTimeInterval: s, repeats: false) { [weak self] _ in self?.parar() }
    }

    /// Deja de escuchar: lo oído hasta ahora es el resultado
    func parar() {
        DispatchQueue.main.async {
            guard self.alFin != nil else { return }
            self.cerrarMicro()
            self.peticion?.endAudio()
            // (si el reconocedor no llega a dar su resultado final, vale lo último que se oyó)
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [weak self] in
                guard let self = self else { return }
                self.terminar(texto: self.ultimo, motivo: "nada")
            }
        }
    }

    private func cerrarMicro() {
        silencio?.invalidate(); silencio = nil
        tope?.invalidate(); tope = nil
        if let m = motor {
            m.stop()
            if conTap { m.inputNode.removeTap(onBus: 0); conTap = false }
        }
    }

    private func terminar(texto: String?, motivo: String?) {
        guard let fin = alFin else { return }
        alFin = nil
        cerrarMicro()
        tarea?.cancel(); tarea = nil
        peticion = nil; motor = nil
        soltarAudio()
        let t = (texto ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        fin(t.isEmpty ? nil : t, t.isEmpty ? (motivo ?? "nada") : nil)
    }

    /// El audio, como estaba (y la música de otras apps, que vuelva a su volumen)
    private func soltarAudio() {
        let sesion = AVAudioSession.sharedInstance()
        try? sesion.setActive(false, options: .notifyOthersOnDeactivation)
        if let a = antes { try? sesion.setCategory(a.0, mode: a.1, options: a.2) }
        antes = nil
    }

    /// Pasa a texto una nota de voz (los bytes del audio, con su extensión: m4a, mp4, mp3, wav, caf o aac). `fin` recibe el
    /// texto, o nil y el motivo («no», «permiso», «formato»)
    static func transcribir(datos: Data, ext: String, idioma: String, fin: @escaping (String?, String?) -> Void) {
        guard let r = reconocedor(idioma) else { fin(nil, "no"); return }
        guard SFSpeechRecognizer.authorizationStatus() == .authorized else { fin(nil, "permiso"); return }
        let limpia = ext.lowercased().filter { $0.isLetter || $0.isNumber }
        let destino = FileManager.default.temporaryDirectory.appendingPathComponent("fbe-voz-\(UUID().uuidString).\(limpia.isEmpty ? "m4a" : limpia)")
        do { try datos.write(to: destino) } catch { fin(nil, "formato"); return }
        let p = SFSpeechURLRecognitionRequest(url: destino)
        p.requiresOnDeviceRecognition = true
        p.shouldReportPartialResults = false
        if #available(iOS 16.0, *) { p.addsPunctuation = true }
        var hecho = false
        let acabar: (String?, String?) -> Void = { t, m in
            DispatchQueue.main.async {
                guard !hecho else { return }
                hecho = true
                try? FileManager.default.removeItem(at: destino)
                fin(t, m)
            }
        }
        r.recognitionTask(with: p) { res, err in
            if let res = res, res.isFinal {
                let t = res.bestTranscription.formattedString.trimmingCharacters(in: .whitespacesAndNewlines)
                acabar(t.isEmpty ? nil : t, t.isEmpty ? "nada" : nil)
            } else if err != nil {
                acabar(nil, "formato")
            }
        }
    }
}
