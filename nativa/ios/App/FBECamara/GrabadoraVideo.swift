import AVFoundation
import UIKit

/// (Nativas, 14/12/2026: 1 y 2) La grabadora de vídeos de técnica del propio iPhone: a cámara lenta de verdad (240, 120 o
/// 60 fotogramas por segundo, lo más alto que dé la cámara a 720p o 1080p; la web en el iPhone se queda en 30 o 60), con
/// cuenta atrás y «parar sola». La usan la app (FbeAppPlugin.camaraGrabar) y la cámara de la pantalla bloqueada
/// (FBECamara, LockedCameraCapture). Sin texto que no esté aprobado: los números y los iconos del sistema.
final class GrabadoraVideo: UIViewController, AVCaptureFileOutputRecordingDelegate {
    struct Opciones {
        /// Los fotogramas por segundo que se piden (se usa lo más alto que dé la cámara, sin pasar de esto)
        var fps: Int = 240
        /// Cuenta atrás antes de grabar, en segundos (0: sin cuenta)
        var cuenta: Int = 0
        /// Para sola a los N segundos (0: hasta tocar; como mucho, `maximo`)
        var parar: Int = 0
        var maximo: Int = 90
        var trasera = true
        /// Una línea arriba (el ejercicio y la serie): la pone quien la abre
        var titulo: String?
        /// Dónde se guarda el vídeo
        var carpeta: URL = FileManager.default.temporaryDirectory
        /// En la pantalla bloqueada: al acabar no se cierra, se puede grabar otra
        var seguida = false
        /// En la pantalla bloqueada: sin botón de cerrar (se sale como de la cámara del iPhone: bloqueando o deslizando) y con
        /// el número de vídeos grabados arriba a la izquierda. (No abre la app: desde iOS 26, abrirla desde aquí deja a veces
        /// la cámara sin volver a abrirse; los vídeos los recoge la app al abrirla.)
        var bloqueada = false
    }
    struct Resultado {
        let url: URL
        let fps: Int
        let segundos: Double
        let ancho: Int
        let alto: Int
    }

    var opciones = Opciones()
    /// nil: cancelado (en la pantalla bloqueada: abrir la app)
    var alTerminar: ((Resultado?) -> Void)?
    /// Lo que toca en la sesión, si la app lo ha dicho (se guarda con cada vídeo)
    var contexto: ContextoCamara?
    private var grabados = 0

    private let sesion = AVCaptureSession()
    private let salida = AVCaptureMovieFileOutput()
    private let cola = DispatchQueue(label: "fbe.grabadora")
    private var capa: AVCaptureVideoPreviewLayer?
    private var fpsReal = 30
    private var dimension = CMVideoDimensions(width: 0, height: 0)
    private var temporizador: Timer?
    private var empezo: Date?

    private let disparo = UIButton(type: .custom)
    private let cerrar = UIButton(type: .system)
    private let girar = UIButton(type: .system)
    private let etiquetaFps = UILabel()
    private let reloj = UILabel()
    private let cuentaGrande = UILabel()
    private let cabecera = UILabel()
    private let contador = UILabel()
    // (belleza de lo nuevo, 14/12/2026, noche) el aro blanco del disparador (como la cámara del iPhone: el botón rojo va
    // dentro y, al grabar, se hace un cuadrado), el punto rojo que late mientras graba y la sombra de abajo
    private let anillo = UIView()
    private let punto = UIView()
    private let sombraAbajo = CAGradientLayer()

    private static let noche = UIColor(red: 0x1E / 255, green: 0x15 / 255, blue: 0x48 / 255, alpha: 1)
    private static let oro = UIColor(red: 0xF2 / 255, green: 0xC2 / 255, blue: 0x30 / 255, alpha: 1)
    private static let rojo = UIColor(red: 0xE5 / 255, green: 0x48 / 255, blue: 0x4D / 255, alpha: 1)

    override var prefersStatusBarHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        montarVista()
        AVCaptureDevice.requestAccess(for: .video) { [weak self] ok in
            DispatchQueue.main.async {
                guard let self else { return }
                if ok { self.cola.async { self.configurar(trasera: self.opciones.trasera) } } else { self.terminar(nil) }
            }
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        capa?.frame = view.bounds
        sombraAbajo.frame = CGRect(x: 0, y: view.bounds.height - 240, width: view.bounds.width, height: 240)
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        temporizador?.invalidate()
        cola.async { if self.sesion.isRunning { self.sesion.stopRunning() } }
    }

    // MARK: la cámara

    /// El formato con más fotogramas por segundo (hasta `quiero`) a 720p o 1080p (mejor 1080p si da lo mismo; nunca 4K)
    static func mejorFormato(_ d: AVCaptureDevice, quiero: Int) -> (AVCaptureDevice.Format, Int, CMVideoDimensions)? {
        var mejor: (AVCaptureDevice.Format, Int, CMVideoDimensions)?
        for f in d.formats {
            let dim = CMVideoFormatDescriptionGetDimensions(f.formatDescription)
            guard dim.height >= 720, dim.height <= 1080, dim.width <= 1920 else { continue }
            let maximo = f.videoSupportedFrameRateRanges.map { $0.maxFrameRate }.max() ?? 0
            let fps = Int(min(Double(quiero), maximo).rounded(.down))
            guard fps >= 30 else { continue }
            if let m = mejor {
                if fps > m.1 || (fps == m.1 && dim.height > m.2.height) { mejor = (f, fps, dim) }
            } else {
                mejor = (f, fps, dim)
            }
        }
        return mejor
    }

    /// Lo más que da esta cámara (para que la web sepa si ofrecer la cámara lenta)
    static func maxFps(trasera: Bool = true) -> Int {
        guard let d = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: trasera ? .back : .front),
              let m = mejorFormato(d, quiero: 240) else { return 30 }
        return m.1
    }

    private func configurar(trasera: Bool) {
        sesion.beginConfiguration()
        sesion.sessionPreset = .inputPriority
        for e in sesion.inputs { sesion.removeInput(e) }
        guard let d = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: trasera ? .back : .front),
              let entrada = try? AVCaptureDeviceInput(device: d), sesion.canAddInput(entrada) else {
            sesion.commitConfiguration()
            DispatchQueue.main.async { self.terminar(nil) }
            return
        }
        sesion.addInput(entrada)
        if !sesion.outputs.contains(salida), sesion.canAddOutput(salida) { sesion.addOutput(salida) }
        // (1.0.12, 21/12/2026) La imagen, quieta: el «encuadre centrado» de Apple (que recorta y sigue a la persona) se apaga aquí.
        // Con él, el recorrido de la barra y los ángulos no se pueden medir, y pedir más fotogramas de los que admite cierra la app
        AVCaptureDevice.centerStageControlMode = .app
        if AVCaptureDevice.isCenterStageEnabled { AVCaptureDevice.isCenterStageEnabled = false }
        if let (formato, fps, dim) = Self.mejorFormato(d, quiero: opciones.fps), (try? d.lockForConfiguration()) != nil {
            d.activeFormat = formato
            let t = CMTime(value: 1, timescale: CMTimeScale(fps))
            d.activeVideoMinFrameDuration = t
            d.activeVideoMaxFrameDuration = t
            d.unlockForConfiguration()
            fpsReal = fps
            dimension = dim
        }
        if let c = salida.connection(with: .video) {
            if #available(iOS 17.0, *) {
                if c.isVideoRotationAngleSupported(90) { c.videoRotationAngle = 90 }
            } else if c.isVideoOrientationSupported {
                c.videoOrientation = .portrait
            }
            if c.isVideoStabilizationSupported { c.preferredVideoStabilizationMode = .standard }
        }
        sesion.commitConfiguration()
        if !sesion.isRunning { sesion.startRunning() }
        DispatchQueue.main.async {
            self.etiquetaFps.text = "\(self.fpsReal) fps"
            self.etiquetaFps.isHidden = false
            self.disparo.isEnabled = true
        }
    }

    // MARK: la vista

    private func montarVista() {
        let c = AVCaptureVideoPreviewLayer(session: sesion)
        c.videoGravity = .resizeAspectFill
        c.frame = view.bounds
        view.layer.addSublayer(c)
        capa = c

        let sombra = CAGradientLayer()
        sombra.colors = [UIColor.black.withAlphaComponent(0.55).cgColor, UIColor.clear.cgColor]
        sombra.frame = CGRect(x: 0, y: 0, width: 2000, height: 160)
        view.layer.addSublayer(sombra)
        sombraAbajo.colors = [UIColor.clear.cgColor, UIColor.black.withAlphaComponent(0.5).cgColor]
        view.layer.addSublayer(sombraAbajo)

        let conf = UIImage.SymbolConfiguration(pointSize: 20, weight: .semibold)
        cerrar.setImage(UIImage(systemName: "xmark", withConfiguration: conf), for: .normal)
        cerrar.tintColor = .white
        cerrar.accessibilityLabel = "Cerrar"
        cerrar.isHidden = opciones.bloqueada
        cerrar.addTarget(self, action: #selector(tocarCerrar), for: .touchUpInside)
        girar.setImage(UIImage(systemName: "arrow.triangle.2.circlepath.camera", withConfiguration: conf), for: .normal)
        girar.tintColor = .white
        girar.accessibilityLabel = "Girar la cámara"
        girar.addTarget(self, action: #selector(tocarGirar), for: .touchUpInside)

        etiquetaFps.font = .monospacedDigitSystemFont(ofSize: 13, weight: .bold)
        etiquetaFps.textColor = Self.noche
        etiquetaFps.backgroundColor = Self.oro
        etiquetaFps.textAlignment = .center
        etiquetaFps.layer.cornerRadius = 11
        etiquetaFps.layer.masksToBounds = true
        etiquetaFps.isHidden = true

        cabecera.font = .systemFont(ofSize: 15, weight: .semibold)
        cabecera.textColor = .white
        cabecera.textAlignment = .center
        cabecera.text = opciones.titulo
        cabecera.numberOfLines = 1
        cabecera.layer.shadowColor = UIColor.black.cgColor
        cabecera.layer.shadowOpacity = 0.6
        cabecera.layer.shadowRadius = 6
        cabecera.layer.shadowOffset = .zero

        // Los vídeos grabados en esta tanda (pantalla bloqueada): solo el número
        contador.font = .monospacedDigitSystemFont(ofSize: 12, weight: .heavy)
        contador.textColor = Self.noche
        contador.backgroundColor = Self.oro
        contador.textAlignment = .center
        contador.layer.cornerRadius = 11
        contador.layer.masksToBounds = true
        contador.isHidden = true

        reloj.font = .monospacedDigitSystemFont(ofSize: 17, weight: .semibold)
        reloj.textColor = .white
        reloj.textAlignment = .center
        reloj.isHidden = true

        cuentaGrande.font = .monospacedDigitSystemFont(ofSize: 120, weight: .heavy)
        cuentaGrande.textColor = .white
        cuentaGrande.textAlignment = .center
        cuentaGrande.isHidden = true
        cuentaGrande.layer.shadowColor = UIColor.black.cgColor
        cuentaGrande.layer.shadowOpacity = 0.5
        cuentaGrande.layer.shadowRadius = 12

        disparo.isEnabled = false
        disparo.layer.cornerRadius = 32
        disparo.backgroundColor = Self.rojo
        anillo.isUserInteractionEnabled = false
        anillo.layer.cornerRadius = 41
        anillo.layer.borderWidth = 4
        anillo.layer.borderColor = UIColor.white.cgColor
        punto.backgroundColor = Self.rojo
        punto.layer.cornerRadius = 4
        punto.isHidden = true
        disparo.accessibilityLabel = "Grabar"
        disparo.addTarget(self, action: #selector(tocarDisparo), for: .touchUpInside)

        for v in [cerrar, girar, etiquetaFps, cabecera, reloj, cuentaGrande, anillo, disparo, contador, punto] as [UIView] {
            v.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(v)
        }
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            cerrar.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 16),
            cerrar.topAnchor.constraint(equalTo: g.topAnchor, constant: 8),
            cerrar.widthAnchor.constraint(equalToConstant: 44), cerrar.heightAnchor.constraint(equalToConstant: 44),
            girar.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -16),
            girar.centerYAnchor.constraint(equalTo: cerrar.centerYAnchor),
            girar.widthAnchor.constraint(equalToConstant: 44), girar.heightAnchor.constraint(equalToConstant: 44),
            etiquetaFps.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            etiquetaFps.centerYAnchor.constraint(equalTo: cerrar.centerYAnchor),
            etiquetaFps.widthAnchor.constraint(equalToConstant: 72), etiquetaFps.heightAnchor.constraint(equalToConstant: 22),
            cabecera.topAnchor.constraint(equalTo: cerrar.bottomAnchor, constant: 6),
            cabecera.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 24),
            cabecera.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -24),
            cuentaGrande.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            cuentaGrande.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            disparo.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            disparo.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -28),
            disparo.widthAnchor.constraint(equalToConstant: 64), disparo.heightAnchor.constraint(equalToConstant: 64),
            anillo.centerXAnchor.constraint(equalTo: disparo.centerXAnchor), anillo.centerYAnchor.constraint(equalTo: disparo.centerYAnchor),
            anillo.widthAnchor.constraint(equalToConstant: 82), anillo.heightAnchor.constraint(equalToConstant: 82),
            reloj.bottomAnchor.constraint(equalTo: anillo.topAnchor, constant: -14),
            reloj.centerXAnchor.constraint(equalTo: view.centerXAnchor, constant: 7),
            punto.trailingAnchor.constraint(equalTo: reloj.leadingAnchor, constant: -6),
            punto.centerYAnchor.constraint(equalTo: reloj.centerYAnchor),
            punto.widthAnchor.constraint(equalToConstant: 8), punto.heightAnchor.constraint(equalToConstant: 8),
            contador.centerXAnchor.constraint(equalTo: cerrar.centerXAnchor),
            contador.centerYAnchor.constraint(equalTo: cerrar.centerYAnchor),
            contador.heightAnchor.constraint(equalToConstant: 22),
            contador.widthAnchor.constraint(greaterThanOrEqualToConstant: 22),
        ])
    }

    /// La línea de arriba (el ejercicio y la serie), también después de abrir
    func ponerTitulo(_ t: String?) {
        opciones.titulo = t
        if isViewLoaded { cabecera.text = t }
    }

    // MARK: los botones

    @objc private func tocarCerrar() {
        if salida.isRecording { salida.stopRecording(); return }
        temporizador?.invalidate()
        temporizador = nil
        cuentaGrande.isHidden = true
        terminar(nil)
    }

    @objc private func tocarGirar() {
        guard !salida.isRecording, temporizador == nil else { return }
        opciones.trasera.toggle()
        disparo.isEnabled = false
        etiquetaFps.isHidden = true
        cola.async { self.configurar(trasera: self.opciones.trasera) }
    }

    @objc private func tocarDisparo() {
        if salida.isRecording { salida.stopRecording(); return }
        if temporizador != nil { temporizador?.invalidate(); temporizador = nil; cuentaGrande.isHidden = true; return }
        if opciones.cuenta > 0 { contar(opciones.cuenta) } else { grabar() }
    }

    private func contar(_ n: Int) {
        var quedan = n
        cuentaGrande.text = "\(quedan)"
        cuentaGrande.isHidden = false
        latir(cuentaGrande)
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        temporizador = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] t in
            guard let self else { t.invalidate(); return }
            quedan -= 1
            if quedan <= 0 {
                t.invalidate()
                self.temporizador = nil
                self.cuentaGrande.isHidden = true
                self.grabar()
            } else {
                self.cuentaGrande.text = "\(quedan)"
                self.latir(self.cuentaGrande)
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
        }
    }

    /// La cifra de la cuenta atrás entra grande y se asienta (sin movimiento si el iPhone lo pide)
    private func latir(_ v: UIView) {
        guard !UIAccessibility.isReduceMotionEnabled else { return }
        v.alpha = 0
        v.transform = CGAffineTransform(scaleX: 1.45, y: 1.45)
        UIView.animate(withDuration: 0.4, delay: 0, usingSpringWithDamping: 0.75, initialSpringVelocity: 0.3) {
            v.alpha = 1
            v.transform = .identity
        }
    }

    private func grabar() {
        let url = opciones.carpeta.appendingPathComponent("grabacion-\(Int(Date().timeIntervalSince1970 * 1000)).mov")
        try? FileManager.default.createDirectory(at: opciones.carpeta, withIntermediateDirectories: true)
        UINotificationFeedbackGenerator().notificationOccurred(.success)
        empezo = Date()
        reloj.text = "0:00"
        reloj.isHidden = false
        UIView.animate(withDuration: 0.35, delay: 0, usingSpringWithDamping: 0.7, initialSpringVelocity: 0.4) {
            self.disparo.layer.cornerRadius = 12; self.disparo.transform = CGAffineTransform(scaleX: 0.55, y: 0.55)
        }
        punto.isHidden = false
        let late = CABasicAnimation(keyPath: "opacity")
        late.fromValue = 1; late.toValue = 0.2; late.duration = 0.6; late.autoreverses = true; late.repeatCount = .infinity
        if !UIAccessibility.isReduceMotionEnabled { punto.layer.add(late, forKey: "late") }
        girar.isEnabled = false
        cola.async { self.salida.startRecording(to: url, recordingDelegate: self) }
        temporizador = Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [weak self] t in
            guard let self, let e = self.empezo else { t.invalidate(); return }
            let s = Date().timeIntervalSince(e)
            self.reloj.text = String(format: "%d:%02d", Int(s) / 60, Int(s) % 60)
            let tope = self.opciones.parar > 0 ? min(self.opciones.parar, self.opciones.maximo) : self.opciones.maximo
            if s >= Double(tope) { t.invalidate(); self.temporizador = nil; self.cola.async { self.salida.stopRecording() } }
        }
    }

    // MARK: AVCaptureFileOutputRecordingDelegate

    func fileOutput(_ output: AVCaptureFileOutput, didFinishRecordingTo outputFileURL: URL, from connections: [AVCaptureConnection], error: Error?) {
        let segundos = output.recordedDuration.seconds
        let ok = error == nil || ((error as NSError?)?.userInfo[AVErrorRecordingSuccessfullyFinishedKey] as? Bool ?? false)
        DispatchQueue.main.async {
            self.temporizador?.invalidate()
            self.temporizador = nil
            self.reloj.isHidden = true
            self.girar.isEnabled = true
            self.punto.layer.removeAnimation(forKey: "late")
            self.punto.isHidden = true
            UIView.animate(withDuration: 0.35, delay: 0, usingSpringWithDamping: 0.7, initialSpringVelocity: 0.4) {
                self.disparo.layer.cornerRadius = 32; self.disparo.transform = .identity
            }
            UINotificationFeedbackGenerator().notificationOccurred(ok ? .success : .error)
            let r = ok && segundos > 0.3 ? Resultado(url: outputFileURL, fps: self.fpsReal, segundos: segundos, ancho: Int(self.dimension.height), alto: Int(self.dimension.width)) : nil
            if self.opciones.seguida {
                if let r {
                    self.grabados += 1
                    self.contador.text = " \(self.grabados) "
                    self.contador.isHidden = false
                    self.alTerminar?(r)
                }
            } else {
                self.terminar(r)
            }
        }
    }

    private func terminar(_ r: Resultado?) {
        let f = alTerminar
        alTerminar = nil
        cola.async { if self.sesion.isRunning { self.sesion.stopRunning() } }
        f?(r)
    }
}

/// (Nativas: 1) La nota que va al lado de cada vídeo de la pantalla bloqueada (mismo nombre, .json): cuándo se grabó, a
/// qué fotogramas y la serie que tocaba. La app la lee al recogerlos (FbeAppPlugin.camaraBloqueada).
struct NotaVideo: Codable {
    var t: Double
    var fps: Int
    var segundos: Double
    var ancho: Int
    var alto: Int
    var marca: String?
    var ejercicio: String?
    var serie: String?
    var ejercicioId: String?
    var sesionEjercicioId: String?

    static func url(de video: URL) -> URL { video.deletingPathExtension().appendingPathExtension("json") }

    func guardar(junto video: URL) {
        if let d = try? JSONEncoder().encode(self) { try? d.write(to: Self.url(de: video), options: .atomic) }
    }

    static func leer(de video: URL) -> NotaVideo? {
        guard let d = try? Data(contentsOf: url(de: video)) else { return nil }
        return try? JSONDecoder().decode(NotaVideo.self, from: d)
    }
}
