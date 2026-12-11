import UIKit
import Capacitor

/// La pantalla de la app: la de Capacitor, con los plugins propios de FBE Equipo (los de npm se registran solos).
/// SceneDelegate.swift la crea; Main.storyboard apunta también a ella.
class ViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(FbeSaludPlugin())
        bridge?.registerPluginInstance(FbeWidgetsPlugin())
        bridge?.registerPluginInstance(FbeAppPlugin())
    }
}
