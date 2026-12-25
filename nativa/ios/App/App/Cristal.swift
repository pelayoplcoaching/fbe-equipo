import UIKit
import CoreText

/// (1.0.13, 23/12/2026) El cristal del iPhone en la sesión (iOS 26 o posterior): la cuenta del descanso (la pastilla que flota) y el
/// pie del modo enfoque. Como BarraCristal (ViewController.swift): van encima de las de la web, que siguen en su sitio sin verse, y la
/// web cuenta qué dicen, dónde están y si se ven (web/src/ui/piezas-cristal.js). Al tocar una, avisa y la web toca la suya.
/// La cuenta atrás la lleva el iPhone con la hora a la que acaba: un cambio por segundo, y ningún mensaje de la web mientras corre.
/// VoiceOver lee las de la web (están debajo, con sus nombres de siempre): estas no se anuncian.
@available(iOS 26.0, *)
@MainActor
final class PiezasCristal {
    static let shared = PiezasCristal()
    var alTocar: ((String) -> Void)?
    private var pastilla: PastillaDescanso?
    private var pie: PieEnfoque?

    func poner(en vista: UIView, descanso: [String: Any]?, pie datosPie: [String: Any]?) {
        if let d = descanso.flatMap({ PastillaDescanso.Datos($0) }) {
            let p = pastilla ?? PastillaDescanso { [weak self] in self?.alTocar?("descanso") }
            pastilla = p
            p.poner(en: vista, d)
        } else { pastilla?.quitar() }
        if let d = datosPie.flatMap({ PieEnfoque.Datos($0) }) {
            let p = pie ?? PieEnfoque { [weak self] id in self?.alTocar?(id) }
            pie = p
            p.poner(en: vista, d)
        } else { pie?.quitar() }
    }
}

/// Lo que manda la web, a los tipos de aquí
private func numero(_ o: [String: Any], _ k: String) -> CGFloat { CGFloat((o[k] as? NSNumber)?.doubleValue ?? 0) }
private func color(_ o: [String: Any], _ k: String) -> UIColor? {
    guard let h = o[k] as? String, h.count == 7, h.hasPrefix("#"), let n = UInt32(h.dropFirst(), radix: 16) else { return nil }
    return UIColor(red: CGFloat((n >> 16) & 255) / 255, green: CGFloat((n >> 8) & 255) / 255, blue: CGFloat(n & 255) / 255, alpha: 1)
}
/// La letra del iPhone con las cifras del mismo ancho (la cuenta no baila) y, si se pide, estrecha, como la de los marcadores de la app
@available(iOS 26.0, *)
private func letraDeCifras(_ cuerpo: CGFloat, estrecha: Bool) -> UIFont {
    let f = UIFont.systemFont(ofSize: cuerpo, weight: .bold, width: estrecha ? .condensed : .standard)
    let d = f.fontDescriptor.addingAttributes([.featureSettings: [[UIFontDescriptor.FeatureKey.type: kNumberSpacingType, UIFontDescriptor.FeatureKey.selector: kMonospacedNumbersSelector]]])
    return UIFont(descriptor: d, size: cuerpo)
}

/// El cristal se aclara o se oscurece solo, según lo que tenga debajo: un color claro de la casa lleva otro para cuando está claro
private func segun(_ color: UIColor?, enClaro: UIColor?) -> UIColor? {
    guard let color, let enClaro else { return color }
    return UIColor { $0.userInterfaceStyle == .light ? enClaro : color }
}

/// El aro: el carril y lo que queda, desde arriba y como las agujas del reloj; recién apuntada la serie, con su visto
@available(iOS 26.0, *)
@MainActor
private final class AroDescanso: UIView {
    private let carril = CAShapeLayer(), arco = CAShapeLayer(), visto = CAShapeLayer()
    private let grueso: CGFloat = 4.5
    private var tinta = UIColor.label, base = UIColor.label
    override var intrinsicContentSize: CGSize { CGSize(width: 34, height: 34) }

    override init(frame: CGRect) {
        super.init(frame: frame)
        for c in [carril, arco, visto] { c.fillColor = nil; c.lineCap = .round; c.lineJoin = .round; layer.addSublayer(c) }
        carril.lineWidth = grueso; arco.lineWidth = grueso; visto.lineWidth = 3
        registerForTraitChanges([UITraitUserInterfaceStyle.self]) { (yo: AroDescanso, _: UITraitCollection) in yo.colores() }
    }
    required init?(coder: NSCoder) { nil }

    override func layoutSubviews() {
        super.layoutSubviews()
        let r = (min(bounds.width, bounds.height) - grueso) / 2, c = CGPoint(x: bounds.midX, y: bounds.midY)
        let vuelta = UIBezierPath(arcCenter: c, radius: r, startAngle: -.pi / 2, endAngle: 1.5 * .pi, clockwise: true).cgPath
        carril.path = vuelta; arco.path = vuelta
        let v = UIBezierPath()
        v.move(to: CGPoint(x: c.x - 5.4, y: c.y + 0.4)); v.addLine(to: CGPoint(x: c.x - 1.5, y: c.y + 4.3)); v.addLine(to: CGPoint(x: c.x + 5.8, y: c.y - 4))
        visto.path = v.cgPath
    }
    func pintar(frac: CGFloat, color: UIColor, base: UIColor, conVisto: Bool) {
        CATransaction.begin(); CATransaction.setDisableActions(true)
        tinta = color; self.base = base
        colores()
        arco.strokeEnd = min(1, max(0, frac))
        arco.isHidden = frac <= 0
        visto.isHidden = !conVisto
        CATransaction.commit()
    }
    private func colores() {
        let c = tinta.resolvedColor(with: traitCollection).cgColor
        carril.strokeColor = base.resolvedColor(with: traitCollection).withAlphaComponent(0.22).cgColor
        arco.strokeColor = c; visto.strokeColor = c
    }
}

/// La pastilla del descanso
@available(iOS 26.0, *)
@MainActor
final class PastillaDescanso: UIView {
    struct Datos: Equatable {
        var estado: String, rotulo: String, valor: String
        /// Cuándo acaba (segundos desde 1970; 0: en pausa o acabado) y lo que dura entero; sin cuenta, la parte del aro llena
        var fin: Double, total: Double, frac: CGFloat
        var letra: CGFloat, cx: CGFloat, cy: CGFloat, alto: CGFloat, maximo: CGFloat
        /// `tinte`: el color que la llena; `sobre`: el de la letra encima
        var arco: UIColor?, cifra: UIColor?, enClaro: UIColor?, tinte: UIColor?, sobre: UIColor?
        var oscuro: Bool

        init?(_ o: [String: Any]) {
            guard let e = o["estado"] as? String else { return nil }
            estado = e; rotulo = o["rotulo"] as? String ?? ""; valor = o["valor"] as? String ?? ""
            fin = Double(numero(o, "fin")) / 1000; total = Double(numero(o, "total")); frac = numero(o, "frac")
            letra = numero(o, "letra"); cx = numero(o, "cx"); cy = numero(o, "cy"); alto = numero(o, "alto"); maximo = numero(o, "maximo")
            arco = color(o, "arco"); cifra = color(o, "cifra"); enClaro = color(o, "enClaro"); tinte = color(o, "tinte"); sobre = color(o, "sobre")
            oscuro = (o["oscuro"] as? NSNumber)?.boolValue ?? true
            guard alto > 0, maximo > 0 else { return nil }
        }
        var corre: Bool { fin > 0 && estado == "cuenta" }
    }

    private let cristal = UIVisualEffectView(effect: nil)
    private let aro = AroDescanso()
    private let rotulo = UILabel(), cifra = UILabel()
    private let flecha = UIImageView(image: UIImage(systemName: "chevron.up", withConfiguration: UIImage.SymbolConfiguration(pointSize: 13, weight: .bold)))
    private let textos = UIStackView(), fila = UIStackView()
    private let boton = UIButton(type: .custom)
    private let alTocar: () -> Void
    private var datos: Datos?
    private var reloj: Timer?
    private var visible = false

    init(alTocar: @escaping () -> Void) {
        self.alTocar = alTocar
        super.init(frame: .zero)
        accessibilityElementsHidden = true
        isHidden = true
        cristal.frame = bounds
        cristal.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        cristal.cornerConfiguration = .capsule()
        addSubview(cristal)
        rotulo.font = .systemFont(ofSize: 11, weight: .bold)
        cifra.lineBreakMode = .byTruncatingTail
        cifra.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        textos.axis = .vertical; textos.alignment = .leading; textos.spacing = 0
        textos.addArrangedSubview(rotulo); textos.addArrangedSubview(cifra)
        flecha.tintColor = .secondaryLabel
        flecha.setContentCompressionResistancePriority(.required, for: .horizontal)
        flecha.setContentHuggingPriority(.required, for: .horizontal)
        fila.axis = .horizontal; fila.alignment = .center; fila.spacing = 10
        [aro, textos, flecha].forEach { fila.addArrangedSubview($0) }
        fila.translatesAutoresizingMaskIntoConstraints = false
        cristal.contentView.addSubview(fila)
        boton.frame = cristal.contentView.bounds
        boton.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        boton.addAction(UIAction { [weak self] _ in self?.alTocar() }, for: .touchUpInside)
        cristal.contentView.addSubview(boton)
        let hasta = fila.trailingAnchor.constraint(equalTo: cristal.contentView.trailingAnchor, constant: -Self.derecha)
        hasta.priority = .defaultHigh   // (mientras aún no tiene ancho)
        NSLayoutConstraint.activate([
            aro.widthAnchor.constraint(equalToConstant: 34), aro.heightAnchor.constraint(equalToConstant: 34),
            fila.leadingAnchor.constraint(equalTo: cristal.contentView.leadingAnchor, constant: Self.izquierda), hasta,
            fila.centerYAnchor.constraint(equalTo: cristal.contentView.centerYAnchor),
        ])
    }
    required init?(coder: NSCoder) { nil }
    private static let izquierda: CGFloat = 8, derecha: CGFloat = 16

    func poner(en vista: UIView, _ d: Datos) {
        if superview !== vista { removeFromSuperview(); vista.addSubview(self) }
        let antes = datos, quieto = UIAccessibility.isReduceMotionEnabled
        datos = d
        overrideUserInterfaceStyle = d.oscuro ? .dark : .light
        let g = UIGlassEffect(style: .regular)
        g.isInteractive = true
        g.tintColor = d.tinte
        guard visible else {
            visible = true
            isHidden = false
            vista.bringSubviewToFront(self)
            pintar(); colocar()
            layoutIfNeeded()
            cristal.contentView.alpha = 1
            if quieto { transform = .identity; cristal.effect = g; return }
            cristal.effect = nil
            transform = CGAffineTransform(translationX: 0, y: 14)
            UIView.animate(springDuration: 0.34, bounce: 0.2, options: [.beginFromCurrentState, .allowUserInteraction]) { self.cristal.effect = g; self.transform = .identity }
            return
        }
        guard antes?.estado != d.estado || antes?.tinte != d.tinte else { pintar(); colocar(); return }
        pintar()
        if quieto { cristal.effect = g; colocar(); return }
        // (como la de la web: va de su ancho de antes al nuevo y lo de dentro sube a su sitio)
        textos.transform = CGAffineTransform(translationX: 0, y: 9)
        UIView.animate(springDuration: 0.34, bounce: 0.2, options: [.beginFromCurrentState, .allowUserInteraction]) {
            self.cristal.effect = g
            self.textos.transform = .identity
            self.colocar()
            self.layoutIfNeeded()
        }
    }

    func quitar() {
        guard visible else { return }
        visible = false
        reloj?.invalidate(); reloj = nil
        UIView.animate(withDuration: 0.12, delay: 0, options: [.beginFromCurrentState]) { self.cristal.effect = nil; self.cristal.contentView.alpha = 0 } completion: { _ in
            if !self.visible { self.isHidden = true }
        }
    }

    /// El ancho, el de lo que lleva (sin pasar de la pantalla); el sitio, el de la de la web
    private func colocar() {
        guard let d = datos else { return }
        let w = min(d.maximo, ceil(fila.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize).width) + Self.izquierda + Self.derecha)
        bounds = CGRect(x: 0, y: 0, width: w, height: d.alto)
        center = CGPoint(x: d.cx, y: d.cy)
    }

    private func pintar() {
        reloj?.invalidate(); reloj = nil
        guard let d = datos else { return }
        let c: UIColor = segun(d.arco, enClaro: d.enClaro) ?? tintColor ?? UIColor.label
        let encima: UIColor? = d.tinte == nil ? nil : (d.sobre ?? UIColor.label)
        let deRotulo: UIColor = d.estado == "hecha" ? c : (encima?.withAlphaComponent(0.85) ?? UIColor.secondaryLabel)
        rotulo.attributedText = NSAttributedString(string: d.rotulo.uppercased(), attributes: [.kern: 1.1, .foregroundColor: deRotulo])
        rotulo.isHidden = d.rotulo.isEmpty
        cifra.font = letraDeCifras(d.letra, estrecha: d.estado == "cuenta" || d.estado == "hecha")
        cifra.textColor = encima ?? segun(d.cifra, enClaro: d.enClaro) ?? UIColor.label
        flecha.tintColor = encima?.withAlphaComponent(0.8) ?? UIColor.secondaryLabel
        guard d.fin > 0 else {
            cifra.text = d.valor
            aro.pintar(frac: d.frac, color: c, base: encima ?? UIColor.label, conVisto: d.estado == "hecha")
            return
        }
        contar(c)
    }

    /// Lo que queda, redondeado como en la web (mmss), y el siguiente cambio justo cuando toca: uno por segundo
    private func contar(_ c: UIColor) {
        guard let d = datos, d.fin > 0 else { return }
        let quedan = max(0, d.fin - Date().timeIntervalSince1970), n = Int(quedan.rounded())
        let texto = d.corre ? "\(n / 60):\(n % 60 < 10 ? "0" : "")\(n % 60)" : d.valor
        if cifra.text != texto {
            let cabia = cifra.text?.count == texto.count
            cifra.text = texto
            if visible && !cabia { colocar() }   // (de 10:00 a 9:59)
        }
        aro.pintar(frac: d.total > 0 ? CGFloat(quedan / d.total) : 0, color: c, base: .label, conVisto: d.estado == "hecha")
        guard quedan > 0 else { return }
        let t = Timer(timeInterval: max(0.05, quedan - (Double(n) - 0.5) + 0.01), repeats: false) { [weak self] _ in MainActor.assumeIsolated { self?.contar(c) } }
        t.tolerance = 0.03
        reloj?.invalidate()
        reloj = t
        RunLoop.main.add(t, forMode: .common)
    }
}

/// El pie del modo enfoque: anterior, lo que viene después y siguiente
@available(iOS 26.0, *)
@MainActor
final class PieEnfoque: UIView {
    struct Datos: Equatable {
        var x: CGFloat, y: CGFloat, ancho: CGFloat, alto: CGFloat, lado: CGFloat, hueco: CGFloat
        var antes: Bool, luego: Bool, rotulo: String, nombre: String, oscuro: Bool

        init?(_ o: [String: Any]) {
            func si(_ k: String) -> Bool { (o[k] as? NSNumber)?.boolValue ?? false }
            x = numero(o, "x"); y = numero(o, "y"); ancho = numero(o, "ancho"); alto = numero(o, "alto"); lado = numero(o, "lado"); hueco = numero(o, "hueco")
            antes = si("antes"); luego = si("luego"); oscuro = si("oscuro")
            rotulo = o["rotulo"] as? String ?? ""; nombre = o["nombre"] as? String ?? ""
            guard ancho > 0, alto > 0, lado > 0, ancho > 2 * (lado + hueco) else { return nil }
        }
    }

    /// (juntas en un grupo de cristal: el iPhone mira lo de detrás una vez y no tres)
    private let grupo: UIVisualEffectView
    private let centro = UIVisualEffectView(effect: UIGlassEffect(style: .regular))
    private let antes: UIButton, luego: UIButton
    private let rotulo = UILabel(), nombre = UILabel(), textos = UIStackView()
    private var datos: Datos?
    private var visible = false

    init(alTocar: @escaping (String) -> Void) {
        let e = UIGlassContainerEffect()
        e.spacing = 4   // (menos que su hueco: cerca, pero sin fundirse)
        grupo = UIVisualEffectView(effect: e)
        func boton(_ icono: String, _ id: String) -> UIButton {
            var c = UIButton.Configuration.glass()
            c.image = UIImage(systemName: icono, withConfiguration: UIImage.SymbolConfiguration(pointSize: 17, weight: .semibold))
            c.cornerStyle = .capsule
            c.contentInsets = .zero
            c.baseForegroundColor = .label
            return UIButton(configuration: c, primaryAction: UIAction { _ in alTocar(id) })
        }
        antes = boton("chevron.left", "antes"); luego = boton("chevron.right", "luego")
        super.init(frame: .zero)
        accessibilityElementsHidden = true
        isHidden = true
        addSubview(grupo)
        centro.cornerConfiguration = .capsule()
        centro.isUserInteractionEnabled = false
        [antes, centro, luego].forEach { grupo.contentView.addSubview($0) }
        rotulo.font = .systemFont(ofSize: 12, weight: .medium); rotulo.textColor = .secondaryLabel
        nombre.font = .systemFont(ofSize: 15, weight: .semibold); nombre.textColor = .label
        nombre.lineBreakMode = .byTruncatingTail
        textos.axis = .vertical; textos.alignment = .center
        textos.addArrangedSubview(rotulo); textos.addArrangedSubview(nombre)
        centro.contentView.addSubview(textos)
    }
    required init?(coder: NSCoder) { nil }

    override func layoutSubviews() {
        super.layoutSubviews()
        guard let d = datos else { return }
        grupo.frame = bounds
        antes.frame = CGRect(x: 0, y: 0, width: d.lado, height: d.alto)
        luego.frame = CGRect(x: d.ancho - d.lado, y: 0, width: d.lado, height: d.alto)
        centro.frame = CGRect(x: d.lado + d.hueco, y: 0, width: d.ancho - 2 * (d.lado + d.hueco), height: d.alto)
        let t = textos.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize), w = min(t.width, centro.bounds.width - 28)
        textos.frame = CGRect(x: (centro.bounds.width - w) / 2, y: (centro.bounds.height - t.height) / 2, width: w, height: t.height)
    }

    func poner(en vista: UIView, _ d: Datos) {
        if superview !== vista { removeFromSuperview(); vista.addSubview(self) }
        datos = d
        overrideUserInterfaceStyle = d.oscuro ? .dark : .light
        antes.isEnabled = d.antes; luego.isEnabled = d.luego
        rotulo.text = d.rotulo; rotulo.isHidden = d.rotulo.isEmpty
        nombre.text = d.nombre
        bounds = CGRect(x: 0, y: 0, width: d.ancho, height: d.alto)
        center = CGPoint(x: d.x + d.ancho / 2, y: d.y + d.alto / 2)
        setNeedsLayout()
        guard !visible else { return }
        visible = true
        isHidden = false
        vista.bringSubviewToFront(self)
        layoutIfNeeded()
        // (entra subiendo desde el borde, sin fundido; con «reducir movimiento», ya en su sitio)
        guard !UIAccessibility.isReduceMotionEnabled else { transform = .identity; return }
        transform = CGAffineTransform(translationX: 0, y: max(0, vista.bounds.height - d.y))
        UIView.animate(springDuration: 0.36, bounce: 0.12, options: [.beginFromCurrentState, .allowUserInteraction]) { self.transform = .identity }
    }

    func quitar() {
        guard visible, let v = superview, let d = datos else { return }
        visible = false
        if UIAccessibility.isReduceMotionEnabled { isHidden = true; return }
        UIView.animate(withDuration: 0.16, delay: 0, options: [.beginFromCurrentState, .curveEaseIn]) { self.transform = CGAffineTransform(translationX: 0, y: max(0, v.bounds.height - d.y)) } completion: { _ in
            if !self.visible { self.isHidden = true }
        }
    }
}
