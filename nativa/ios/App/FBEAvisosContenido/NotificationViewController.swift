import UIKit
import UserNotifications
import UserNotificationsUI

/// (App Store, 15/12/2026) «Apuntes por repasar», manteniendo pulsado el aviso: la pregunta de un apunte que toca repasar
/// y «Ver la respuesta»; debajo, los botones del aviso («Lo sabía» y «No lo sabía», AvisosRouter.swift), que lo apuntan
/// en el repaso sin abrir la app. La tarjeta la pone en el aviso la extensión de los avisos (FBEAvisos), con la que dejó
/// la app (DatosWidgets.repaso). Sin tarjeta, lo que dice el aviso y «Abrir mis apuntes».
final class NotificationViewController: UIViewController, UNNotificationContentExtension {
    private let pila = UIStackView()
    private let pregunta = UILabel()
    private let respuesta = UILabel()
    private let ver = UIButton(type: .system)
    private let abrir = UIButton(type: .system)
    private let noche = UIColor(red: 0x1E / 255, green: 0x15 / 255, blue: 0x48 / 255, alpha: 1)
    private let lila = UIColor(red: 0xA0 / 255, green: 0x8C / 255, blue: 0xFF / 255, alpha: 1)
    private let oro = UIColor(red: 0xF2 / 255, green: 0xC2 / 255, blue: 0x30 / 255, alpha: 1)

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = noche
        pila.axis = .vertical
        pila.spacing = 12
        pila.alignment = .fill
        pila.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(pila)
        NSLayoutConstraint.activate([
            pila.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 18),
            pila.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -18),
            pila.topAnchor.constraint(equalTo: view.topAnchor, constant: 18),
            pila.bottomAnchor.constraint(lessThanOrEqualTo: view.bottomAnchor, constant: -18),
        ])
        let etiqueta = UILabel()
        etiqueta.text = "Apuntes por repasar"
        etiqueta.font = .systemFont(ofSize: 12, weight: .bold)
        etiqueta.textColor = lila
        pregunta.font = UIFontMetrics(forTextStyle: .title3).scaledFont(for: .systemFont(ofSize: 20, weight: .bold))
        pregunta.adjustsFontForContentSizeCategory = true
        pregunta.textColor = .white
        pregunta.numberOfLines = 0
        respuesta.font = UIFontMetrics(forTextStyle: .body).scaledFont(for: .systemFont(ofSize: 16))
        respuesta.adjustsFontForContentSizeCategory = true
        respuesta.textColor = UIColor(white: 0.92, alpha: 1)
        respuesta.numberOfLines = 0
        respuesta.isHidden = true
        var c = UIButton.Configuration.filled()
        c.title = "Ver la respuesta"
        c.baseBackgroundColor = oro
        c.baseForegroundColor = noche
        c.cornerStyle = .capsule
        ver.configuration = c
        ver.addTarget(self, action: #selector(destapar), for: .touchUpInside)
        var a = UIButton.Configuration.plain()
        a.title = "Abrir mis apuntes"
        a.baseForegroundColor = lila
        abrir.configuration = a
        abrir.addTarget(self, action: #selector(abrirApp), for: .touchUpInside)
        abrir.isHidden = true
        [etiqueta, pregunta, respuesta, ver, abrir].forEach { pila.addArrangedSubview($0) }
        preferredContentSize = CGSize(width: view.bounds.width, height: 220)
    }

    func didReceive(_ notification: UNNotification) {
        let c = notification.request.content
        if let t = c.userInfo["repaso"] as? [String: Any], let q = t["q"] as? String, let r = t["r"] as? String, !q.isEmpty, !r.isEmpty {
            pregunta.text = q
            respuesta.text = r
            ver.isHidden = false
            abrir.isHidden = true
        } else {
            pregunta.text = c.body.isEmpty ? c.title : c.body
            ver.isHidden = true
            abrir.isHidden = false
        }
        ajustar()
    }

    @objc private func destapar() {
        UIView.animate(withDuration: UIAccessibility.isReduceMotionEnabled ? 0 : 0.25) {
            self.respuesta.isHidden = false
            self.ver.isHidden = true
            self.abrir.isHidden = false
        }
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        UIAccessibility.post(notification: .layoutChanged, argument: respuesta)
        ajustar()
    }

    @objc private func abrirApp() { extensionContext?.performNotificationDefaultAction() }

    private func ajustar() {
        view.layoutIfNeeded()
        let alto = pila.systemLayoutSizeFitting(CGSize(width: view.bounds.width - 36, height: UIView.layoutFittingCompressedSize.height),
                                                 withHorizontalFittingPriority: .required, verticalFittingPriority: .fittingSizeLevel).height
        preferredContentSize = CGSize(width: view.bounds.width, height: min(520, alto + 36))
    }
}
