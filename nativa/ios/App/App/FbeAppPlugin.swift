import Foundation
import Capacitor
import CoreSpotlight
import StoreKit
import UIKit
import UniformTypeIdentifiers

/// (Mejoras nativas, 11/12/2026) Lo del propio iPhone que no tiene que ver con Salud ni con los widgets:
///   · pedirValoracion(): la ventanita de Apple para valorar la app (Apple decide si sale: como mucho tres veces al año)
///   · indexar({ items: [{ id, titulo, texto?, ruta, tipo? }] }): lo que se encuentra desde el buscador del iPhone
///     (Spotlight). Cada búsqueda abre la app en su pantalla (SceneDelegate → fbeequipo://ir/…)
///   · borrarIndice(): al cerrar sesión, que el buscador no enseñe nada de nadie
/// Desde la web: Capacitor.Plugins.FbeApp (ui/app-extra.js). Se registra en ViewController.swift.
@objc(FbeAppPlugin)
public class FbeAppPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FbeAppPlugin"
    public let jsName = "FbeApp"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "pedirValoracion", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "indexar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "borrarIndice", returnType: CAPPluginReturnPromise)
    ]

    static let dominio = "com.fuerzabasadaenevidencia.equipo.buscador"

    @objc func pedirValoracion(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let escena = UIApplication.shared.connectedScenes
                .first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene else { call.resolve(["ok": false]); return }
            AppStore.requestReview(in: escena)
            call.resolve(["ok": true])
        }
    }

    @objc func indexar(_ call: CAPPluginCall) {
        let lista = call.getArray("items", JSObject.self) ?? []
        let items: [CSSearchableItem] = lista.prefix(800).compactMap { o in
            guard let id = o["id"] as? String, let titulo = o["titulo"] as? String, let ruta = o["ruta"] as? String,
                  ruta.hasPrefix("#"), ruta.count < 120 else { return nil }
            let a = CSSearchableItemAttributeSet(contentType: UTType.content)
            a.title = titulo
            if let t = o["texto"] as? String, !t.isEmpty { a.contentDescription = String(t.prefix(300)) }
            if let k = o["claves"] as? [String] { a.keywords = Array(k.prefix(12)) }
            // El identificador es la pantalla que abre (SceneDelegate la lee al tocar el resultado)
            return CSSearchableItem(uniqueIdentifier: ruta + "|" + id, domainIdentifier: Self.dominio, attributeSet: a)
        }
        let indice = CSSearchableIndex.default()
        indice.deleteSearchableItems(withDomainIdentifiers: [Self.dominio]) { _ in
            indice.indexSearchableItems(items) { error in
                if let error = error { call.reject(error.localizedDescription); return }
                call.resolve(["indexados": items.count])
            }
        }
    }

    @objc func borrarIndice(_ call: CAPPluginCall) {
        CSSearchableIndex.default().deleteSearchableItems(withDomainIdentifiers: [Self.dominio]) { _ in call.resolve() }
    }

    /// De un resultado del buscador a la dirección que entiende la web (ui/widgets-app.js, pantallaDeEnlace)
    static func enlaceDeBusqueda(_ identificador: String) -> URL? {
        let ruta = identificador.split(separator: "|", maxSplits: 1).first.map(String.init) ?? ""
        guard ruta.hasPrefix("#") else { return nil }
        let limpia = ruta.dropFirst().addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? ""
        return URL(string: "fbeequipo://ir/\(limpia)")
    }

    /// Abre la app en una dirección (la recibe la web con appUrlOpen, que Capacitor guarda si aún no está escuchando)
    static func abrir(_ url: URL) {
        DispatchQueue.main.async {
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
        }
    }
}
