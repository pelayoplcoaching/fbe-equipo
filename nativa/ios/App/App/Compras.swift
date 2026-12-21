import Foundation
import Capacitor
import StoreKit
import UIKit
import AuthenticationServices
import CryptoKit

/// (FBE Esencial en el App Store, 15/12/2026) La compra de Apple. Pelayo, 15/12: «la vamos a meter porque la necesitamos tener
/// en el App Store para que se la descargue la gente» y, a las 11:11, «puedes empezar tú con FBE Esencial». Las cuatro
/// suscripciones del grupo «FBE Esencial» (claude/esencial-app-store.md) con StoreKit 2 (iOS 15). La app no da nada por
/// comprado: manda el JWS de cada compra a la función apple-compras, que lo pregunta a Apple y da de alta la cuenta. Desde la
/// web: ui/esencial-compra.js.
///   · comprasEntorno() -> { entorno: 'produccion' | 'sandbox' | 'xcode' } (TestFlight y el revisor de Apple, sandbox)
///   · comprasProductos({ ids }) -> { productos: [{ id, nombre, descripcion, precio, importe, moneda, periodo, meses }] }
///   · comprasComprar({ id, cuenta }) -> { estado: 'hecha' | 'cancelada' | 'pendiente' | 'error', jws?, motivo? }
///     (cuenta: el id de la cuenta de FBE Equipo, que va en la compra como appAccountToken)
///   · comprasActivas() -> { compras: [{ jws, producto, caduca? }] } (lo que tiene pagado ahora esta cuenta de Apple)
///   · comprasRestaurar() -> lo mismo, tras pedírselo a Apple (AppStore.sync: puede pedir la contraseña de Apple)
///   · comprasGestionar() -> { ok } (la hoja de Apple para cambiar de plan o darse de baja)
///   · evento «compra»: { jws } cuando Apple avisa de algo con la app abierta (una renovación, una compra que estaba
///     pendiente de aprobar, una devolución)
///   · evento «compraTienda»: { id } (16/12/2026, propuesta de la 1.0.5, punto 4) quien toca un plan en la página de la app
///     en el App Store (compras promocionadas) abre la app con ese plan; la web lo guarda y los planes salen con él elegido.
///     La app no compra sola: hace falta su cuenta de FBE, que va en la compra (appAccountToken). iOS 16.4.
extension FbeAppPlugin {
    static var escuchandoCompras: Task<Void, Never>?
    static var escuchandoTienda: Task<Void, Never>?

    /// Las compras que empiezan en el App Store (PurchaseIntent): desde que arranca la app, para no perder la primera
    func escucharTienda() {
        if enGuionDePantallas { return }
        guard FbeAppPlugin.escuchandoTienda == nil else { return }
        if #available(iOS 16.4, *) {
            FbeAppPlugin.escuchandoTienda = Task.detached { [weak self] in
                for await intento in PurchaseIntent.intents {
                    self?.notifyListeners("compraTienda", data: ["id": intento.product.id], retainUntilConsumed: true)
                }
            }
        }
    }

    /// Las renovaciones y lo que llega con la app abierta: al plugin (la web lo manda al servidor) y se da por terminado
    func escucharCompras() {
        if enGuionDePantallas { return }
        guard FbeAppPlugin.escuchandoCompras == nil else { return }
        FbeAppPlugin.escuchandoCompras = Task.detached { [weak self] in
            for await r in Transaction.updates {
                if case .verified(let t) = r { await t.finish() }
                self?.notifyListeners("compra", data: ["jws": r.jwsRepresentation], retainUntilConsumed: true)
            }
        }
    }

    @objc func comprasEntorno(_ call: CAPPluginCall) {
        if enGuionDePantallas { call.resolve([:]); return }   // (el simulador pediría una cuenta de Apple)
        Task {
            if #available(iOS 16.0, *), let a = try? await AppTransaction.shared, case .verified(let t) = a {
                switch t.environment {
                case .production: call.resolve(["entorno": "produccion"])
                case .xcode: call.resolve(["entorno": "xcode"])
                default: call.resolve(["entorno": "sandbox"])
                }
                return
            }
            // (iOS 15) el recibo de TestFlight y del revisor se llama «sandboxReceipt»
            let sandbox = Bundle.main.appStoreReceiptURL?.lastPathComponent == "sandboxReceipt"
            call.resolve(["entorno": sandbox ? "sandbox" : "produccion"])
        }
    }

    @objc func comprasProductos(_ call: CAPPluginCall) {
        let ids = (call.getArray("ids", String.self) ?? []).filter { !$0.isEmpty }
        guard !ids.isEmpty else { call.resolve(["productos": []]); return }
        escucharCompras()
        Task {
            do {
                let ps = try await Product.products(for: ids)
                call.resolve(["productos": ps.map { p -> [String: Any] in
                    var x: [String: Any] = ["id": p.id, "nombre": p.displayName, "descripcion": p.description, "precio": p.displayPrice,
                                            "importe": NSDecimalNumber(decimal: p.price).doubleValue]
                    if #available(iOS 16.0, *) { x["moneda"] = p.priceFormatStyle.currencyCode }
                    if let s = p.subscription {
                        let n = s.subscriptionPeriod.value
                        switch s.subscriptionPeriod.unit {
                        case .year: x["periodo"] = "año"; x["meses"] = 12 * n
                        case .month: x["periodo"] = "mes"; x["meses"] = n
                        case .week: x["periodo"] = "semana"
                        case .day: x["periodo"] = "día"
                        @unknown default: break
                        }
                    }
                    return x
                }])
            } catch {
                call.resolve(["productos": [], "motivo": "tienda"])
            }
        }
    }

    @objc func comprasComprar(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), !id.isEmpty else { call.resolve(["estado": "error", "motivo": "producto"]); return }
        guard let cuenta = call.getString("cuenta").flatMap({ UUID(uuidString: $0) }) else { call.resolve(["estado": "error", "motivo": "cuenta"]); return }
        escucharCompras()
        Task {
            do {
                guard let p = try await Product.products(for: [id]).first else { call.resolve(["estado": "error", "motivo": "producto"]); return }
                let r = try await p.purchase(options: [.appAccountToken(cuenta)])
                switch r {
                case .success(let v):
                    if case .verified(let t) = v {
                        await t.finish()
                        call.resolve(["estado": "hecha", "jws": v.jwsRepresentation])
                    } else {
                        call.resolve(["estado": "error", "motivo": "verificar"])
                    }
                case .pending:
                    // (Compra controlada por la familia o el banco: llega luego por «compra»)
                    call.resolve(["estado": "pendiente"])
                case .userCancelled:
                    call.resolve(["estado": "cancelada"])
                @unknown default:
                    call.resolve(["estado": "error", "motivo": "desconocido"])
                }
            } catch {
                call.resolve(["estado": "error", "motivo": "tienda"])
            }
        }
    }

    static func activas() async -> [[String: Any]] {
        var out: [[String: Any]] = []
        for await r in Transaction.currentEntitlements {
            guard case .verified(let t) = r, t.productType == .autoRenewable else { continue }
            var x: [String: Any] = ["jws": r.jwsRepresentation, "producto": t.productID]
            if let c = t.expirationDate { x["caduca"] = (c.timeIntervalSince1970 * 1000).rounded() }
            out.append(x)
        }
        return out
    }

    @objc func comprasActivas(_ call: CAPPluginCall) {
        escucharCompras()
        Task { call.resolve(["compras": await FbeAppPlugin.activas()]) }
    }

    @objc func comprasRestaurar(_ call: CAPPluginCall) {
        escucharCompras()
        Task {
            do { try await AppStore.sync() } catch {
                call.resolve(["compras": await FbeAppPlugin.activas(), "motivo": "tienda"])
                return
            }
            call.resolve(["compras": await FbeAppPlugin.activas()])
        }
    }

    @objc func comprasGestionar(_ call: CAPPluginCall) {
        Task { @MainActor in
            guard let escena = UIApplication.shared.connectedScenes
                .first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene else { call.resolve(["ok": false]); return }
            do { try await AppStore.showManageSubscriptions(in: escena); call.resolve(["ok": true]) } catch { call.resolve(["ok": false]) }
        }
    }
}

// MARK: - Entrar con Apple
/// (La llegada a FBE Esencial, 16/12/2026; propuesta aprobada por Pelayo a las 07:30) «Continuar con Apple» al crear la cuenta de
/// FBE Esencial: un toque, sin contraseña ni correo que confirmar. Se pide a Apple con un nonce (aleatorio, y a Apple va su
/// SHA-256); la web manda el token y el nonce a Supabase (signInWithIdToken). El nombre solo llega la primera vez que alguien
/// entra con Apple en la app. Necesita la capacidad «Sign in with Apple» (App.entitlements y CAPACIDADES de ios-testflight.yml)
/// y el proveedor Apple activado en Supabase.
///   · entrarConApple() -> { estado: 'hecha', token, nonce, nombre?, apellidos?, email? } | { estado: 'cancelada' } | { estado: 'error', motivo }
final class EntradaApple: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    let call: CAPPluginCall
    let nonce: String
    weak var ventana: UIWindow?
    /// (se retiene a sí misma hasta que Apple contesta: el controlador no retiene a su delegado)
    var yo: EntradaApple?

    init(call: CAPPluginCall, nonce: String, ventana: UIWindow?) {
        self.call = call
        self.nonce = nonce
        self.ventana = ventana
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        if let v = ventana { return v }
        let escena = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        return escena?.windows.first(where: { $0.isKeyWindow }) ?? ASPresentationAnchor()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        defer { yo = nil }
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential,
              let datos = cred.identityToken, let token = String(data: datos, encoding: .utf8) else {
            call.resolve(["estado": "error", "motivo": "sin_token"])
            return
        }
        var r: [String: Any] = ["estado": "hecha", "token": token, "nonce": nonce]
        if let n = cred.fullName?.givenName, !n.isEmpty { r["nombre"] = n }
        if let a = cred.fullName?.familyName, !a.isEmpty { r["apellidos"] = a }
        if let e = cred.email, !e.isEmpty { r["email"] = e }
        // (134, 1.0.5 punto 14) el código de un solo uso: el servidor lo canjea por su permiso, para retirarlo si borra la cuenta
        if let c = cred.authorizationCode, let s = String(data: c, encoding: .utf8), !s.isEmpty { r["codigo"] = s }
        call.resolve(r)
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        defer { yo = nil }
        if let e = error as? ASAuthorizationError, e.code == .canceled {
            call.resolve(["estado": "cancelada"])
            return
        }
        call.resolve(["estado": "error", "motivo": error.localizedDescription])
    }
}

extension FbeAppPlugin {
    /// Un nonce aleatorio de 32 caracteres (SecRandomCopyBytes)
    static func nonceAleatorio(_ largo: Int = 32) -> String {
        let letras = Array("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-._")
        var bytes = [UInt8](repeating: 0, count: largo)
        guard SecRandomCopyBytes(kSecRandomDefault, largo, &bytes) == errSecSuccess else {
            return (UUID().uuidString + UUID().uuidString).replacingOccurrences(of: "-", with: "")
        }
        return String(bytes.map { letras[Int($0) % letras.count] })
    }

    @objc func entrarConApple(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let nonce = FbeAppPlugin.nonceAleatorio()
            let resumen = SHA256.hash(data: Data(nonce.utf8)).map { String(format: "%02x", $0) }.joined()
            let peticion = ASAuthorizationAppleIDProvider().createRequest()
            peticion.requestedScopes = [.fullName, .email]
            peticion.nonce = resumen
            let controlador = ASAuthorizationController(authorizationRequests: [peticion])
            let delegado = EntradaApple(call: call, nonce: nonce, ventana: self.bridge?.webView?.window)
            delegado.yo = delegado
            controlador.delegate = delegado
            controlador.presentationContextProvider = delegado
            controlador.performRequests()
        }
    }
}
