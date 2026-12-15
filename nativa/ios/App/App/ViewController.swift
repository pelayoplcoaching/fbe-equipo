import UIKit
import Capacitor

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
    }
}
