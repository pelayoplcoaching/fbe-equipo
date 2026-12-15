import Foundation
import Capacitor
import StoreKit
import UIKit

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
extension FbeAppPlugin {
    static var escuchandoCompras: Task<Void, Never>?

    /// Las renovaciones y lo que llega con la app abierta: al plugin (la web lo manda al servidor) y se da por terminado
    func escucharCompras() {
        guard FbeAppPlugin.escuchandoCompras == nil else { return }
        FbeAppPlugin.escuchandoCompras = Task.detached { [weak self] in
            for await r in Transaction.updates {
                if case .verified(let t) = r { await t.finish() }
                self?.notifyListeners("compra", data: ["jws": r.jwsRepresentation], retainUntilConsumed: true)
            }
        }
    }

    @objc func comprasEntorno(_ call: CAPPluginCall) {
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
