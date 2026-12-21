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

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(FbeSaludPlugin())
        bridge?.registerPluginInstance(FbeWidgetsPlugin())
        bridge?.registerPluginInstance(FbeAppPlugin())
        // (Mejoras nativas) los botones de los avisos van delante del de Capacitor (AvisosRouter.swift)
        AvisosRouter.engancharCapacitor(bridge?.notificationRouter)
        #if DEBUG && targetEnvironment(simulator)
        GuionPantallas.empezar(webView)
        #endif
    }
}

#if DEBUG && targetEnvironment(simulator)
/// (1.0.12, 21/12/2026) Solo en el simulador y en Debug: sigue el guion de nativa/pantallas (variable FBE_GUION) sobre la demo,
/// para hacer capturas de la app de verdad en el iPhone. Con cada paso listo deja un archivo «listo-N» y espera a «hecho-N»
/// (los mira nativa/pantallas/hacer.sh). No está en la app que se sube a Apple.
@MainActor
final class GuionPantallas {
    struct Paso: Decodable { let nombre: String; var js: String?; var hasta: String?; var pausa: Double? }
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

    private func correr() async {
        await duerme(4)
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
            deja("listo-\(i)", nota)
            for _ in 0..<240 {
                if FileManager.default.fileExists(atPath: carpeta.appendingPathComponent("hecho-\(i)").path) { break }
                await duerme(0.25)
            }
        }
        deja("fin")
    }
}
#endif
