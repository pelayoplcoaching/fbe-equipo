import UIKit
import Capacitor
import CoreSpotlight

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        // (FBE) la de Capacitor con los plugins propios de la app (ViewController.swift)
        window?.rootViewController = ViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
        // (nativas) «Bloquear con Face ID»: al abrir, si está puesto, se pide
        BloqueoApp.shared.alArrancar(window)
        // (Mejoras nativas) Abierta desde el buscador del iPhone: a esa pantalla, cuando la web ya escucha
        if let u = connectionOptions.userActivities.first(where: { $0.activityType == CSSearchableItemActionType }),
           let id = u.userInfo?[CSSearchableItemActivityIdentifier] as? String, let url = FbeAppPlugin.enlaceDeBusqueda(id) {
            FbeAppPlugin.abrir(url)
        }
        // (tanda de diciembre) Abierta desde un acceso rápido del icono: a su pantalla, cuando la web ya escucha
        if let item = connectionOptions.shortcutItem, let url = Self.enlace(item) { FbeAppPlugin.abrir(url) }
    }

    /// (tanda de diciembre) Un acceso rápido del icono con la app ya abierta (o en segundo plano)
    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        guard let url = Self.enlace(shortcutItem) else { completionHandler(false); return }
        FbeAppPlugin.abrir(url)
        completionHandler(true)
    }
    static func enlace(_ item: UIApplicationShortcutItem) -> URL? {
        guard let s = item.userInfo?["url"] as? String, s.hasPrefix("fbeequipo://") else { return nil }
        return URL(string: s)
    }

    // (nativas) «Bloquear con Face ID»: se tapa al irse (antes de la foto del selector de apps) y se pide al volver
    func sceneDidEnterBackground(_ scene: UIScene) { BloqueoApp.shared.alSalir(window) }
    func sceneWillEnterForeground(_ scene: UIScene) { BloqueoApp.shared.alVolver(window) }
    func sceneDidBecomeActive(_ scene: UIScene) { BloqueoApp.shared.alActivar(window) }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        // (Mejoras nativas) Un resultado del buscador del iPhone (Spotlight): a su pantalla
        if userActivity.activityType == CSSearchableItemActionType,
           let id = userActivity.userInfo?[CSSearchableItemActivityIdentifier] as? String, let url = FbeAppPlugin.enlaceDeBusqueda(id) {
            FbeAppPlugin.abrir(url)
            return
        }
        // Los enlaces de la web (enlaces universales) los pasa Capacitor a la web (appUrlOpen)
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
