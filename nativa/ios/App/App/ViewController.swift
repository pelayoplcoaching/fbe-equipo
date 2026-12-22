import UIKit
import Capacitor
import WebKit

/// La pantalla de la app: la de Capacitor, con los plugins propios de FBE Equipo (los de npm se registran solos).
/// SceneDelegate.swift la crea; Main.storyboard apunta también a ella.
class ViewController: CAPBridgeViewController {
    /// (App Store, 15/12/2026) mientras se juega a «La travesía» (Juego.swift): el primer toque abajo del todo es del
    /// juego, no del sistema. (La raya de abajo la esconde el plugin SystemBars de Capacitor, que es quien la decide: su
    /// prefersHomeIndicatorAutoHidden no se puede sustituir; la web le pide «hide» con bar NavigationBar.)
    static var enJuego = false
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { Self.enJuego ? .bottom : [] }

    private var colorDeLaWeb: NSKeyValueObservation?
    /// (1.0.12) Las letras de la hora y la batería, según el color que hay detrás. Lo pedía la web con el plugin StatusBar y, tras
    /// escribir en el buscador o en el chat, a veces no llegaba: la hora se quedaba en negro sobre la noche (visto en el simulador:
    /// el color de la pantalla sí llegaba). Ahora sale de ese mismo color y lo del plugin solo vale mientras aún no hay ninguno.
    private var letrasDeLaHora: UIStatusBarStyle?
    override var preferredStatusBarStyle: UIStatusBarStyle { letrasDeLaHora ?? super.preferredStatusBarStyle }
    /// La misma cuenta que hace la web (estiloBarra, web/src/ui/app-arranque.js)
    static func letras(sobre color: UIColor) -> UIStatusBarStyle? {
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        guard color.getRed(&r, green: &g, blue: &b, alpha: &a), a > 0.5 else { return nil }
        func lineal(_ c: CGFloat) -> CGFloat { c <= 0.03928 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4) }
        return 0.2126 * lineal(r) + 0.7152 * lineal(g) + 0.0722 * lineal(b) > 0.4 ? .darkContent : .lightContent
    }
    private func pintarVentana() {
        guard #available(iOS 15.0, *), let c = webView?.themeColor else { return }
        view.window?.backgroundColor = c
        guard let l = Self.letras(sobre: c), l != letrasDeLaHora else { return }
        letrasDeLaHora = l
        UIView.animate(withDuration: 0.2) { self.setNeedsStatusBarAppearanceUpdate() }
    }
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        pintarVentana()
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(FbeSaludPlugin())
        bridge?.registerPluginInstance(FbeWidgetsPlugin())
        bridge?.registerPluginInstance(FbeAppPlugin())
        // (Mejoras nativas) los botones de los avisos van delante del de Capacitor (AvisosRouter.swift)
        AvisosRouter.engancharCapacitor(bridge?.notificationRouter)
        // (1.0.12, visto en el simulador) detrás del teclado se veía el negro de la ventana: en las esquinas redondas de iOS 26 y en
        // la franja de encima. Ahora, el color de la pantalla de ahora (el theme-color de la web: el tema, la portada…)
        if #available(iOS 15.0, *) {
            colorDeLaWeb = webView?.observe(\.themeColor, options: [.initial, .new]) { [weak self] _, _ in
                DispatchQueue.main.async { self?.pintarVentana() }
            }
        }
        #if DEBUG && targetEnvironment(simulator)
        GuionPantallas.empezar(webView)
        #endif
    }
}

/// (1.0.12, 21/12/2026) La barra de abajo con el cristal del iPhone (iOS 26 o posterior), en pruebas: la barra del sistema encima de
/// la de la web, que le dice qué lleva, cuál es la de ahora y si se ve (web/src/ui/barra-cristal.js). Al tocar una, avisa y la web
/// cambia de pantalla. La lente, el arrastre entre pestañas, los números y VoiceOver son los del iPhone.
@available(iOS 26.0, *)
@MainActor
final class BarraCristal: NSObject, UITabBarDelegate {
    static let shared = BarraCristal()
    private let barra = UITabBar()
    private var ids: [String] = []
    private var firma = ""
    private var visible = false
    var alTocar: ((String) -> Void)?

    struct Pieza { let id: String; let titulo: String; let icono: String; let numero: String }

    func poner(en vista: UIView, piezas: [Pieza], activa: String?, color: UIColor?, oscuro: Bool) {
        if barra.superview !== vista {
            barra.removeFromSuperview()
            barra.translatesAutoresizingMaskIntoConstraints = false
            barra.delegate = self
            barra.alpha = 0
            barra.isUserInteractionEnabled = false
            vista.addSubview(barra)
            NSLayoutConstraint.activate([
                barra.leadingAnchor.constraint(equalTo: vista.leadingAnchor),
                barra.trailingAnchor.constraint(equalTo: vista.trailingAnchor),
                barra.bottomAnchor.constraint(equalTo: vista.bottomAnchor),
            ])
        }
        let nueva = piezas.map { "\($0.id)|\($0.titulo)|\($0.icono.count)" }.joined(separator: ";")
        if nueva != firma {
            firma = nueva; ids = piezas.map(\.id)
            barra.setItems(piezas.enumerated().map { i, p in
                let img = Data(base64Encoded: p.icono).flatMap { UIImage(data: $0, scale: 3) }?.withRenderingMode(.alwaysTemplate)
                return UITabBarItem(title: p.titulo, image: img, tag: i)
            }, animated: false)
        }
        for (i, p) in piezas.enumerated() where i < (barra.items?.count ?? 0) {
            let n = p.numero.isEmpty ? nil : p.numero
            if barra.items?[i].badgeValue != n { barra.items?[i].badgeValue = n }
        }
        let i = activa.flatMap { ids.firstIndex(of: $0) }
        barra.selectedItem = i.flatMap { barra.items?[$0] }
        barra.tintColor = color
        barra.overrideUserInterfaceStyle = oscuro ? .dark : .light
    }

    func ver(_ si: Bool) {
        guard si != visible else { return }
        visible = si
        barra.isUserInteractionEnabled = si
        barra.superview?.bringSubviewToFront(barra)
        UIView.animate(withDuration: si ? 0.2 : 0.12, delay: 0, options: [.beginFromCurrentState, .allowUserInteraction]) { self.barra.alpha = si ? 1 : 0 }
    }

    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        guard item.tag < ids.count else { return }
        alTocar?(ids[item.tag])
    }
}

/// (1.0.12) Haciendo las capturas del simulador (GuionPantallas): sin hablar con la App Store. Siempre falso en la app de Apple
var enGuionDePantallas: Bool {
    #if DEBUG && targetEnvironment(simulator)
    return ProcessInfo.processInfo.environment["FBE_GUION"] != nil
    #else
    return false
    #endif
}

#if DEBUG && targetEnvironment(simulator)
/// (1.0.12, 21/12/2026) Solo en el simulador y en Debug: sigue el guion de nativa/pantallas (variable FBE_GUION) sobre la demo,
/// para hacer capturas de la app de verdad en el iPhone. Con cada paso listo deja un archivo «listo-N» y espera a «hecho-N»
/// (los mira nativa/pantallas/hacer.sh). No está en la app que se sube a Apple.
@MainActor
final class GuionPantallas {
    struct Paso: Decodable { let nombre: String; var js: String?; var hasta: String?; var pausa: Double?; var nativo: String? }
    private static var actual: GuionPantallas?
    private let pasos: [Paso]
    private let web: WKWebView
    private let carpeta = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]

    private init(_ web: WKWebView, _ pasos: [Paso]) { self.web = web; self.pasos = pasos }

    static func empezar(_ web: WKWebView?) {
        guard actual == nil, let web, let t = ProcessInfo.processInfo.environment["FBE_GUION"]?.data(using: .utf8) else { return }
        do {
            let g = GuionPantallas(web, try JSONDecoder().decode([Paso].self, from: t))
            actual = g
            Task { await g.correr() }
        } catch { print("GUION: \(error)") }
    }

    private func duerme(_ s: Double) async { try? await Task.sleep(nanoseconds: UInt64(s * 1_000_000_000)) }
    private func deja(_ nombre: String, _ texto: String = "") { try? texto.write(to: carpeta.appendingPathComponent(nombre), atomically: true, encoding: .utf8) }

    /// Lo que pasa por debajo en cada paso (queda en pasos.txt, con las capturas)
    private func estado() -> String {
        let v = web.window, r = v?.rootViewController, b = v?.windowScene?.statusBarManager
        let ventanas = (v?.windowScene?.windows ?? []).map { "\(type(of: $0))\($0.isKeyWindow ? "*" : "")\($0.isHidden ? "-" : "")" }.joined(separator: ",")
        return "[pide \(r?.preferredStatusBarStyle.rawValue ?? -1) sale \(b?.statusBarStyle.rawValue ?? -1) web \(Int(web.frame.height)) de \(Int(v?.bounds.height ?? 0)) encima \(r?.presentedViewController.map { "\(type(of: $0))" } ?? "nada") ventanas \(ventanas) fondo \(v?.backgroundColor?.description ?? "nada")]"
    }
    private func tocarNativo(_ que: String) {
        guard let v = web.window, let r = v.rootViewController else { return }
        if que == "barra" { r.setNeedsStatusBarAppearanceUpdate() }
        if que == "ventana" { v.makeKey(); r.setNeedsStatusBarAppearanceUpdate() }
        if que == "fondo" { v.backgroundColor = nil; r.setNeedsStatusBarAppearanceUpdate() }
    }

    private func correr() async {
        // (hasta que la web está pintada: en el Mac de GitHub puede tardar)
        for _ in 0..<120 {
            await duerme(0.5)
            if ((try? await web.evaluateJavaScript("location.protocol==='capacitor:'&&document.readyState==='complete'&&!!document.querySelector('.acceso, button, form')")) as? Bool) == true { break }
        }
        await duerme(1.5)
        for (i, p) in pasos.enumerated() {
            var nota = ""
            if let js = p.js {
                let ayudas = "const T=(s,t)=>[...document.querySelectorAll(s)].find(e=>e.textContent.includes(t)&&e.offsetParent!==null);const toca=(s,t='')=>T(s,t)?.click();const esc=()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));"
                do { _ = try await web.evaluateJavaScript("(()=>{\(ayudas)\(js)})();0") } catch { nota += "js: \(error.localizedDescription)\n" }
            }
            if let h = p.hasta {
                var esta = false
                for _ in 0..<80 where !esta {
                    await duerme(0.5)
                    esta = ((try? await web.evaluateJavaScript("!!document.querySelector('\(h)')")) as? Bool) ?? false
                }
                if !esta { nota += "no aparece: \(h)\n" }
            }
            await duerme(p.pausa ?? 1.5)
            if let n = p.nativo { tocarNativo(n); await duerme(1) }
            deja("listo-\(i)", nota + estado())
            for _ in 0..<240 {
                if FileManager.default.fileExists(atPath: carpeta.appendingPathComponent("hecho-\(i)").path) { break }
                await duerme(0.25)
            }
        }
        deja("fin")
    }
}
#endif
