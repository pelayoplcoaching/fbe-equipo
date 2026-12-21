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

    /// Un trozo de lo dicho y en qué segundo empieza (1.0.12: el texto que sigue a la voz y los subtítulos)
    struct Trozo { let t: String; let s: Double; let d: Double }

    /// Pasa a texto una nota de voz (los bytes del audio, con su extensión: m4a, mp4, mp3, wav, caf o aac). `fin` recibe el
    /// texto y sus trozos con su segundo, o nil y el motivo («no», «permiso», «formato»)
    static func transcribir(datos: Data, ext: String, idioma: String, fin: @escaping (String?, [Trozo], String?) -> Void) {
        let limpia = ext.lowercased().filter { $0.isLetter || $0.isNumber }
        let destino = FileManager.default.temporaryDirectory.appendingPathComponent("fbe-voz-\(UUID().uuidString).\(limpia.isEmpty ? "m4a" : limpia)")
        do { try datos.write(to: destino) } catch { fin(nil, [], "formato"); return }
        transcribir(archivo: destino, idioma: idioma) { t, trozos, m in
            try? FileManager.default.removeItem(at: destino)
            fin(t, trozos, m)
        }
    }

    /// Lo mismo, de un audio que ya está en el iPhone (no lo borra). Con iOS 26, el reconocedor nuevo de Apple, hecho para
    /// audios largos; si no está (o no puede), el de siempre
    static func transcribir(archivo: URL, idioma: String, fin: @escaping (String?, [Trozo], String?) -> Void) {
        guard SFSpeechRecognizer.authorizationStatus() == .authorized else { fin(nil, [], "permiso"); return }
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) {
            Task {
                if let trozos = await transcribirLargo(archivo: archivo, idioma: idioma), !trozos.isEmpty {
                    let texto = trozos.map { $0.t }.joined(separator: " ").replacingOccurrences(of: "  ", with: " ").trimmingCharacters(in: .whitespacesAndNewlines)
                    if !texto.isEmpty { DispatchQueue.main.async { fin(texto, trozos, nil) }; return }
                }
                DispatchQueue.main.async { transcribirClasico(archivo: archivo, idioma: idioma, fin: fin) }
            }
            return
        }
        #endif
        transcribirClasico(archivo: archivo, idioma: idioma, fin: fin)
    }

    #if compiler(>=6.2)
    /// SpeechAnalyzer (iOS 26): todo en el propio iPhone. El modelo del idioma, si falta, lo baja el sistema la primera vez
    @available(iOS 26.0, *)
    private static func transcribirLargo(archivo: URL, idioma: String) async -> [Trozo]? {
        guard let local = await SpeechTranscriber.supportedLocale(equivalentTo: Locale(identifier: idioma)) else { return nil }
        let transcriptor = SpeechTranscriber(locale: local, transcriptionOptions: [], reportingOptions: [], attributeOptions: [.audioTimeRange])
        do {
            if let peticion = try await AssetInventory.assetInstallationRequest(supporting: [transcriptor]) { try await peticion.downloadAndInstall() }
            let audio = try AVAudioFile(forReading: archivo)
            let analizador = SpeechAnalyzer(modules: [transcriptor])
            async let leidos: [Trozo] = {
                var out: [Trozo] = []
                for try await r in transcriptor.results where r.isFinal {
                    let t = String(r.text.characters).trimmingCharacters(in: .whitespacesAndNewlines)
                    if !t.isEmpty { out.append(Trozo(t: t, s: r.range.start.seconds, d: r.range.duration.seconds)) }
                }
                return out
            }()
            if let ultimo = try await analizador.analyzeSequence(from: audio) { try await analizador.finalizeAndFinish(through: ultimo) } else { await analizador.cancelAndFinishNow() }
            return try await leidos
        } catch { return nil }
    }
    #endif

    /// El reconocedor de siempre. En un audio con pausas da el texto por partes y empieza de nuevo en cada una: se van juntando
    /// (si no, de una nota larga solo quedaría el final)
    private static func transcribirClasico(archivo: URL, idioma: String, fin: @escaping (String?, [Trozo], String?) -> Void) {
        guard let r = reconocedor(idioma) else { fin(nil, [], "no"); return }
        let p = SFSpeechURLRecognitionRequest(url: archivo)
        p.requiresOnDeviceRecognition = true
        p.shouldReportPartialResults = true
        if #available(iOS 16.0, *) { p.addsPunctuation = true }
        var hecho = false
        var partes: [[Trozo]] = []     // lo ya cerrado
        var actual: [Trozo] = []       // la parte que se está oyendo
        let trozosDe: (SFTranscription) -> [Trozo] = { tr in
            // (por frases: se corta tras un punto o cada 12 palabras)
            var out: [Trozo] = [], palabras: [String] = [], ini = 0.0, finS = 0.0
            for seg in tr.segments {
                if palabras.isEmpty { ini = seg.timestamp }
                palabras.append(seg.substring); finS = seg.timestamp + seg.duration
                if palabras.count >= 12 || seg.substring.hasSuffix(".") || seg.substring.hasSuffix("?") || seg.substring.hasSuffix("!") {
                    out.append(Trozo(t: palabras.joined(separator: " "), s: ini, d: max(0, finS - ini))); palabras = []
                }
            }
            if !palabras.isEmpty { out.append(Trozo(t: palabras.joined(separator: " "), s: ini, d: max(0, finS - ini))) }
            return out
        }
        let acabar: (String?) -> Void = { m in
            DispatchQueue.main.async {
                guard !hecho else { return }
                hecho = true
                if !actual.isEmpty { partes.append(actual) }
                let todos = partes.flatMap { $0 }
                let t = todos.map { $0.t }.joined(separator: " ").trimmingCharacters(in: .whitespacesAndNewlines)
                fin(t.isEmpty ? nil : t, todos, t.isEmpty ? (m ?? "nada") : nil)
            }
        }
        r.recognitionTask(with: p) { res, err in
            DispatchQueue.main.async {
                if let res = res {
                    let nuevos = trozosDe(res.bestTranscription)
                    // (empieza de nuevo: lo de ahora arranca después de lo que ya había)
                    if let a = actual.last, let n = nuevos.first, n.s >= a.s + max(a.d, 0.01), nuevos.count <= actual.count { partes.append(actual) }
                    if !nuevos.isEmpty { actual = nuevos }
                    if res.isFinal { acabar(nil) }
                } else if err != nil { acabar("formato") }
            }
        }
    }

    /// El audio de un vídeo (para sus subtítulos): lo saca a un m4a en el propio iPhone y lo pasa a texto. No guarda nada
    static func subtitular(video: URL, idioma: String, fin: @escaping ([Trozo], String?) -> Void) {
        Task {
            let dir = FileManager.default.temporaryDirectory
            let id = UUID().uuidString
            var local = video
            var bajado: URL?
            if !video.isFileURL {
                guard let (tmp, _) = try? await URLSession.shared.download(from: video) else { DispatchQueue.main.async { fin([], "red") }; return }
                let d = dir.appendingPathComponent("fbe-sub-\(id).\(video.pathExtension.isEmpty ? "mp4" : video.pathExtension)")
                do { try FileManager.default.moveItem(at: tmp, to: d) } catch { DispatchQueue.main.async { fin([], "red") }; return }
                local = d; bajado = d
            }
            let salida = dir.appendingPathComponent("fbe-sub-\(id).m4a")
            let limpiar = { if let b = bajado { try? FileManager.default.removeItem(at: b) }; try? FileManager.default.removeItem(at: salida) }
            let asset = AVURLAsset(url: local)
            guard let pistas = try? await asset.loadTracks(withMediaType: .audio), !pistas.isEmpty,
                  let exp = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetAppleM4A) else { limpiar(); DispatchQueue.main.async { fin([], "sinvoz") }; return }
            exp.outputURL = salida
            exp.outputFileType = .m4a
            await exp.export()
            guard exp.status == .completed else { limpiar(); DispatchQueue.main.async { fin([], "formato") }; return }
            DispatchQueue.main.async {
                transcribir(archivo: salida, idioma: idioma) { _, trozos, m in limpiar(); fin(trozos, trozos.isEmpty ? (m ?? "nada") : nil) }
            }
        }
    }
}
