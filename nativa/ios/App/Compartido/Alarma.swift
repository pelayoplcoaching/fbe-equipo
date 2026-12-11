import Foundation
import SwiftUI
#if canImport(AlarmKit)
import AlarmKit
#endif

/// (Mejoras nativas, 11/12/2026) El final del descanso como una alarma (AlarmKit, iOS 26): suena aunque el iPhone esté en
/// silencio o en «No molestar», como el temporizador del reloj, y se para desde la pantalla. Solo si el atleta lo enciende
/// (Notificaciones → «El final del descanso, como una alarma»); si no, sigue el aviso de siempre. Una sola a la vez: la de
/// un descanso nuevo sustituye a la anterior. Lo llama la web desde FbeApp (alarmaEstado, alarmaPedir, alarmaProgramar,
/// alarmaCancelar). Va en la app y en la extensión de widgets (Descanso.swift, que compilan las dos, la usa); solo la app
/// la programa.
enum AlarmaDescanso {
    static let clave = "fbe-alarma-descanso"

    /// "no" (iOS de antes del 26), "pendiente", "si" o "denegado"
    static func estado() -> String {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
            switch AlarmManager.shared.authorizationState {
            case .authorized: return "si"
            case .denied: return "denegado"
            default: return "pendiente"
            }
        }
        #endif
        return "no"
    }

    static func pedir() async -> String {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
            do {
                switch try await AlarmManager.shared.requestAuthorization() {
                case .authorized: return "si"
                case .denied: return "denegado"
                default: return "pendiente"
                }
            } catch { return estado() }
        }
        #endif
        return "no"
    }

    /// Programa la alarma para dentro de `segundos`. Devuelve si quedó programada.
    static func programar(segundos: TimeInterval, titulo: String) async -> Bool {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
            guard AlarmManager.shared.authorizationState == .authorized, segundos > 0, segundos <= 1800 else { return false }
            cancelar()
            let parar = AlarmButton(text: "Listo", textColor: .white, systemImageName: "checkmark")
            let aviso = AlarmPresentation.Alert(title: LocalizedStringResource(stringLiteral: titulo), stopButton: parar)
            let atributos = AlarmAttributes<MetaDescanso>(presentation: AlarmPresentation(alert: aviso), metadata: MetaDescanso(),
                                                         tintColor: Color(red: 0.55, green: 0.36, blue: 0.96))
            let id = UUID()
            do {
                _ = try await AlarmManager.shared.schedule(id: id, configuration: .timer(duration: segundos, attributes: atributos))
                UserDefaults.standard.set(id.uuidString, forKey: clave)
                return true
            } catch { return false }
        }
        #endif
        return false
    }

    /// ¿Hay una alarma de descanso por sonar? (entonces «+30 s» en la pantalla bloqueada mueve la alarma)
    static func hayUna() -> Bool {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
            guard let s = UserDefaults.standard.string(forKey: clave), let id = UUID(uuidString: s) else { return false }
            return ((try? AlarmManager.shared.alarms) ?? []).contains { $0.id == id }
        }
        #endif
        return false
    }

    static func cancelar() {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
            guard let s = UserDefaults.standard.string(forKey: clave), let id = UUID(uuidString: s) else { return }
            try? AlarmManager.shared.cancel(id: id)
            UserDefaults.standard.removeObject(forKey: clave)
        }
        #endif
    }
}

#if canImport(AlarmKit)
@available(iOS 26.0, *)
struct MetaDescanso: AlarmMetadata {}
#endif
