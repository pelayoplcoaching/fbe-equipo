// (Tanda de diciembre, 14/12/2026) Escuchar las guías, los apuntes y los protocolos con la voz del iPhone (AVSpeechSynthesizer),
// también con la pantalla bloqueada: la lectura sale en la pantalla de bloqueo y en el centro de control (Now Playing) con
// pausa, seguir y saltar a la parte siguiente o anterior, como un pódcast. Para eso la app declara el audio en segundo plano
// (UIBackgroundModes: audio, en Info.plist): solo suena mientras la persona ha pedido escuchar algo.
// La voz: la mejor en español de España que tenga el iPhone (si ha bajado una «mejorada», esa). Nada sale del móvil.
import AVFoundation
import MediaPlayer

final class LecturaFBE: NSObject, AVSpeechSynthesizerDelegate {
    static let shared = LecturaFBE()
    private let sintetizador = AVSpeechSynthesizer()
    private var partes: [(titulo: String, texto: String)] = []
    private var titulo = ""
    private var de = ""
    private(set) var actual = 0
    private(set) var enPausa = false
    private var dicha: AVSpeechUtterance?
    private var antes: (AVAudioSession.Category, AVAudioSession.Mode, AVAudioSession.CategoryOptions)?
    private var objetivos: [(MPRemoteCommand, Any)] = []
    /// (estado: "leyendo" | "pausa" | "fin" | "parada", parte, total)
    var alEstado: ((String, Int, Int) -> Void)?

    override init() {
        super.init()
        sintetizador.delegate = self
        NotificationCenter.default.addObserver(self, selector: #selector(interrupcion(_:)), name: AVAudioSession.interruptionNotification, object: nil)
    }

    var leyendo: Bool { !partes.isEmpty }

    static func voz() -> AVSpeechSynthesisVoice? {
        let es = AVSpeechSynthesisVoice.speechVoices().filter { $0.language == "es-ES" }
        return es.max(by: { $0.quality.rawValue < $1.quality.rawValue }) ?? AVSpeechSynthesisVoice(language: "es-ES")
    }

    func leer(titulo: String, de: String, partes nuevas: [(String, String)], desde: Int = 0) {
        let limpias = nuevas.map { (titulo: String($0.0.prefix(200)), texto: String($0.1.prefix(20000))) }.filter { !$0.texto.isEmpty || !$0.titulo.isEmpty }
        guard !limpias.isEmpty else { return }
        cortar()
        self.titulo = String(titulo.prefix(200)); self.de = String(de.prefix(60)); partes = Array(limpias.prefix(80))
        let sesion = AVAudioSession.sharedInstance()
        if antes == nil { antes = (sesion.category, sesion.mode, sesion.categoryOptions) }
        try? sesion.setCategory(.playback, mode: .spokenAudio, options: [])
        try? sesion.setActive(true)
        ponerMandos()
        decir(min(max(0, desde), partes.count - 1))
    }

    private func decir(_ i: Int) {
        guard i >= 0, i < partes.count else { return }
        actual = i; enPausa = false
        let p = partes[i]
        let u = AVSpeechUtterance(string: p.titulo.isEmpty ? p.texto : (p.texto.isEmpty ? p.titulo : "\(p.titulo).\n\(p.texto)"))
        u.voice = Self.voz()
        u.rate = AVSpeechUtteranceDefaultSpeechRate
        u.postUtteranceDelay = 0.5
        dicha = u
        if sintetizador.isSpeaking { sintetizador.stopSpeaking(at: .immediate) }
        sintetizador.speak(u)
        ponerInfo()
        alEstado?("leyendo", i, partes.count)
    }

    func pausar() {
        guard leyendo, !enPausa else { return }
        sintetizador.pauseSpeaking(at: .word)
        enPausa = true; ponerInfo(); alEstado?("pausa", actual, partes.count)
    }
    func seguir() {
        guard leyendo else { return }
        if enPausa, sintetizador.isPaused { sintetizador.continueSpeaking() } else if !sintetizador.isSpeaking { decir(actual); return }
        enPausa = false; ponerInfo(); alEstado?("leyendo", actual, partes.count)
    }
    func siguiente() { if actual + 1 < partes.count { decir(actual + 1) } }
    func anterior() { decir(max(0, actual - 1)) }
    func parar() {
        guard leyendo else { return }
        let total = partes.count, i = actual
        cortar()
        alEstado?("parada", i, total)
    }

    // Deja todo como estaba: sin voz, sin mandos en la pantalla de bloqueo y con la sesión de audio de antes
    private func cortar() {
        dicha = nil
        if sintetizador.isSpeaking || sintetizador.isPaused { sintetizador.stopSpeaking(at: .immediate) }
        partes = []; enPausa = false
        quitarMandos()
        MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
        let sesion = AVAudioSession.sharedInstance()
        try? sesion.setActive(false, options: .notifyOthersOnDeactivation)
        if let a = antes { try? sesion.setCategory(a.0, mode: a.1, options: a.2) }
        antes = nil
    }

    // MARK: AVSpeechSynthesizerDelegate
    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        guard utterance === dicha else { return }   // (al saltar de parte, la anterior acaba «cortada»: no cuenta)
        if actual + 1 < partes.count { decir(actual + 1); return }
        let total = partes.count
        cortar()
        alEstado?("fin", total - 1, total)
    }

    // Una llamada o Siri: se pausa; si el sistema dice que se puede seguir, sigue
    @objc private func interrupcion(_ n: Notification) {
        guard leyendo, let v = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt, let tipo = AVAudioSession.InterruptionType(rawValue: v) else { return }
        if tipo == .began { pausar(); return }
        let o = AVAudioSession.InterruptionOptions(rawValue: (n.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt) ?? 0)
        if o.contains(.shouldResume) { try? AVAudioSession.sharedInstance().setActive(true); seguir() }
    }

    // MARK: la pantalla de bloqueo y el centro de control
    private func ponerInfo() {
        guard actual < partes.count else { return }
        let p = partes[actual]
        MPNowPlayingInfoCenter.default().nowPlayingInfo = [
            MPMediaItemPropertyTitle: p.titulo.isEmpty ? titulo : p.titulo,
            MPMediaItemPropertyArtist: de.isEmpty ? "FBE Equipo" : "\(de) · FBE Equipo",
            MPMediaItemPropertyAlbumTitle: titulo,
            MPNowPlayingInfoPropertyPlaybackRate: enPausa ? 0.0 : 1.0,
            MPNowPlayingInfoPropertyPlaybackQueueIndex: actual,
            MPNowPlayingInfoPropertyPlaybackQueueCount: partes.count,
            MPNowPlayingInfoPropertyMediaType: MPNowPlayingInfoMediaType.audio.rawValue,
        ]
    }
    private func ponerMandos() {
        quitarMandos()
        let c = MPRemoteCommandCenter.shared()
        let mandos: [(MPRemoteCommand, () -> Void)] = [
            (c.playCommand, { [weak self] in self?.seguir() }),
            (c.pauseCommand, { [weak self] in self?.pausar() }),
            (c.togglePlayPauseCommand, { [weak self] in guard let s = self else { return }; s.enPausa ? s.seguir() : s.pausar() }),
            (c.nextTrackCommand, { [weak self] in self?.siguiente() }),
            (c.previousTrackCommand, { [weak self] in self?.anterior() }),
            (c.stopCommand, { [weak self] in self?.parar() }),
        ]
        for (m, hacer) in mandos {
            m.isEnabled = true
            let t = m.addTarget { _ in DispatchQueue.main.async { hacer() }; return .success }
            objetivos.append((m, t))
        }
    }
    private func quitarMandos() {
        for (m, t) in objetivos { m.removeTarget(t); m.isEnabled = false }
        objetivos = []
    }
}
