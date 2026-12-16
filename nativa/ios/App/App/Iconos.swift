import UIKit
import Capacitor

/// (App Store, 15/12/2026) El icono de la app con tu lobo de «La travesía». Los iconos van en el catálogo de imágenes
/// (AppIcon-Lobo-<id>, uno por lobo; ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES) y Xcode los apunta en el Info.plist.
///   · iconosEstado(): { puede, actual, hay: [nombres] } (sin iconos en la compilación, «hay» va vacío y la web no lo ofrece)
///   · iconoPoner({ nombre }): uno de esos, o nada para el de siempre. iOS avisa con su ventanita de que ha cambiado.
extension FbeAppPlugin {
    private static func iconosQueHay() -> [String] {
        let iconos = Bundle.main.object(forInfoDictionaryKey: "CFBundleIcons") as? [String: Any]
        let otros = iconos?["CFBundleAlternateIcons"] as? [String: Any]
        return (otros?.keys).map { Array($0).sorted() } ?? []
    }

    @objc func iconosEstado(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let app = UIApplication.shared
            call.resolve(["puede": app.supportsAlternateIcons, "actual": app.alternateIconName ?? "", "hay": Self.iconosQueHay()])
        }
    }

    @objc func iconoPoner(_ call: CAPPluginCall) {
        let pedido = call.getString("nombre").flatMap { $0.isEmpty ? nil : $0 }
        if let n = pedido, !Self.iconosQueHay().contains(n) { call.resolve(["ok": false]); return }
        DispatchQueue.main.async {
            guard UIApplication.shared.supportsAlternateIcons else { call.resolve(["ok": false]); return }
            UIApplication.shared.setAlternateIconName(pedido) { error in call.resolve(["ok": error == nil]) }
        }
    }
}
