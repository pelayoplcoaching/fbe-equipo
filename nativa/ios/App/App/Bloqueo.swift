import LocalAuthentication
import UIKit

/// (Nativas, 14/12/2026: 9) «Bloquear con Face ID» (opcional, del propio móvil): al volver a la app pasado el rato que se
/// elija (al momento, a los 5 minutos o a la hora), pide Face ID, Touch ID u Optic ID (y, si falla, el código del iPhone).
/// Mientras está fuera, la app se tapa: en el selector de apps no se ve el chat, ni las fotos, ni los datos de salud.
/// Se guarda en este iPhone (UserDefaults): no se envía nada. Al activarlo se pide una vez, para no quedarse fuera.
final class BloqueoApp {
    static let shared = BloqueoApp()
    private let kActivo = "fbe-bloqueo-activo"
    private let kTras = "fbe-bloqueo-tras"
    private var salioEn: Date?
    private var tapa: UIView?
    private var pidiendo = false
    /// Hay que pedirlo en cuanto la app esté activa (al arrancar o al volver pasado el rato); una vez: si se cancela, se queda
    /// tapada con «Desbloquear» (así no se pide sin parar)
    private var pendiente = false

    var activo: Bool { UserDefaults.standard.bool(forKey: kActivo) }
    /// Segundos fuera de la app que no piden nada (0: siempre)
    var tras: Int { UserDefaults.standard.object(forKey: kTras) as? Int ?? 300 }

    func poner(activo: Bool, tras: Int?) {
        UserDefaults.standard.set(activo, forKey: kActivo)
        if let t = tras { UserDefaults.standard.set(max(0, min(3600, t)), forKey: kTras) }
    }

    /// "faceID", "touchID", "opticID", "codigo" (solo el código del iPhone) o "no" (sin código: no se puede bloquear)
    static func tipo() -> String {
        let c = LAContext()
        var e: NSError?
        guard c.canEvaluatePolicy(.deviceOwnerAuthentication, error: &e) else { return "no" }
        _ = c.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil)
        switch c.biometryType {
        case .faceID: return "faceID"
        case .touchID: return "touchID"
        default:
            if #available(iOS 17.0, *), c.biometryType == .opticID { return "opticID" }
            return "codigo"
        }
    }

    /// Pide Face ID (o el código); listo(true) si es su dueño
    static func comprobar(motivo: String, listo: @escaping (Bool) -> Void) {
        let c = LAContext()
        c.localizedFallbackTitle = nil
        var e: NSError?
        guard c.canEvaluatePolicy(.deviceOwnerAuthentication, error: &e) else { DispatchQueue.main.async { listo(false) }; return }
        c.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: motivo) { ok, _ in DispatchQueue.main.async { listo(ok) } }
    }

    // MARK: la escena (SceneDelegate)

    func alArrancar(_ w: UIWindow?) {
        guard activo else { return }
        ponerTapa(w)
        pendiente = true
    }

    /// Ya activa (también al arrancar): si toca, se pide
    func alActivar(_ w: UIWindow?) {
        guard pendiente, tapa != nil else { return }
        pendiente = false
        pedir(w)
    }

    /// Al irse a segundo plano: se tapa (antes de la foto del selector de apps) y se apunta la hora
    func alSalir(_ w: UIWindow?) {
        guard activo else { return }
        if salioEn == nil { salioEn = Date() }
        ponerTapa(w)
    }

    /// Al volver: si ha pasado el rato, se pide; si no, se destapa
    func alVolver(_ w: UIWindow?) {
        guard activo else { quitarTapa(); salioEn = nil; return }
        guard tapa != nil else { return }
        if let s = salioEn, Date().timeIntervalSince(s) < Double(tras) { quitarTapa(); salioEn = nil; return }
        pendiente = true
    }

    private func pedir(_ w: UIWindow?) {
        guard !pidiendo else { return }
        pidiendo = true
        Self.comprobar(motivo: "Desbloquear FBE Equipo") { [weak self] ok in
            guard let self else { return }
            self.pidiendo = false
            if ok { self.quitarTapa(); self.salioEn = nil }
        }
    }

    private func ponerTapa(_ w: UIWindow?) {
        guard tapa == nil, let w else { return }
        let v = UIView(frame: w.bounds)
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        v.backgroundColor = UIColor(red: 0x1E / 255, green: 0x15 / 255, blue: 0x48 / 255, alpha: 1)
        let candado = UIImageView(image: UIImage(systemName: "lock.fill", withConfiguration: UIImage.SymbolConfiguration(pointSize: 34, weight: .semibold)))
        candado.tintColor = UIColor(red: 0xF2 / 255, green: 0xC2 / 255, blue: 0x30 / 255, alpha: 1)
        let nombre = UILabel()
        nombre.text = "FBE Equipo"
        nombre.font = .systemFont(ofSize: 22, weight: .bold)
        nombre.textColor = .white
        let boton = UIButton(type: .system)
        boton.setTitle("Desbloquear", for: .normal)
        boton.titleLabel?.font = .systemFont(ofSize: 17, weight: .semibold)
        boton.tintColor = .white
        boton.addAction(UIAction { [weak self, weak w] _ in self?.pedir(w) }, for: .touchUpInside)
        let pila = UIStackView(arrangedSubviews: [candado, nombre, boton])
        pila.axis = .vertical
        pila.alignment = .center
        pila.spacing = 14
        pila.translatesAutoresizingMaskIntoConstraints = false
        v.addSubview(pila)
        NSLayoutConstraint.activate([pila.centerXAnchor.constraint(equalTo: v.centerXAnchor), pila.centerYAnchor.constraint(equalTo: v.centerYAnchor)])
        w.addSubview(v)
        tapa = v
    }

    private func quitarTapa() {
        guard let v = tapa else { return }
        tapa = nil
        UIView.animate(withDuration: 0.2, animations: { v.alpha = 0 }, completion: { _ in v.removeFromSuperview() })
    }
}
