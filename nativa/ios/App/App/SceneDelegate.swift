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
        // (Mejoras nativas) Abierta desde el buscador del iPhone: a esa pantalla, cuando la web ya escucha
        if let u = connectionOptions.userActivities.first(where: { $0.activityType == CSSearchableItemActionType }),
           let id = u.userInfo?[CSSearchableItemActivityIdentifier] as? String, let url = FbeAppPlugin.enlaceDeBusqueda(id) {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { FbeAppPlugin.abrir(url) }
        }
    }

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
