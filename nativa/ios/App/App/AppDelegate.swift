import UIKit
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // (Mejoras nativas) los botones de los avisos, desde el arranque (AvisosRouter.swift)
        AvisosRouter.instalar()
        // (Apple Watch) la conexión con el reloj, desde el arranque (RelojPuente.swift)
        RelojPuente.shared.activar()
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }

    // (FBE) Los avisos del servidor (APNs): el token que da Apple, o el fallo, pasan al plugin de avisos de Capacitor
    // (datos/avisos-app.js lo recibe y lo guarda en la base con registrar_iphone_push)
    /// (tanda de diciembre) Una subida en segundo plano que acaba con la app dormida (o cerrada por iOS): iOS la despierta un
    /// momento para cerrar sus eventos (Subidas.swift)
    func application(_ application: UIApplication, handleEventsForBackgroundURLSession identifier: String, completionHandler: @escaping () -> Void) {
        guard identifier == SubidasFondo.identificador else { completionHandler(); return }
        SubidasFondo.shared.alAcabarEventos = completionHandler
        SubidasFondo.shared.activar()
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }

    /// (mensajes con la app oficial, migración 153) El aviso silencioso que manda el servidor cuando se lee un chat en otro
    /// dispositivo («quitar»: «#mensajes» o «#mensajes/<atleta>»): fuera de este iPhone los avisos de esa conversación. Lo
    /// demás que llegue por aquí no se toca (los avisos normales los lleva AvisosRouter).
    func application(_ application: UIApplication, didReceiveRemoteNotification userInfo: [AnyHashable: Any],
                     fetchCompletionHandler completionHandler: @escaping (UIBackgroundFetchResult) -> Void) {
        guard let url = userInfo["quitar"] as? String else { completionHandler(.noData); return }
        ChatDesdeAviso.quitarDelChat(url) { completionHandler(.newData) }
    }
}
