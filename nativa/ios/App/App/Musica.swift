import Foundation
import Capacitor
import MusicKit

/// (1.0.4, 15/12/2026) Tu música en la sesión. Pelayo, 09:15: «la de tu música en la sesión». Las listas de Apple Music de
/// la persona (su biblioteca), que suenan con la app Música del iPhone (SystemMusicPlayer): sigue sonando al bloquear o al
/// salir de la app, y sus mandos salen en la pantalla bloqueada y en el Centro de control. Necesita que el identificador de
/// la app tenga MusicKit activado (developer.apple.com → Identifiers → App Services). Desde la web: ui/atleta/AppleMusica.jsx.
///   · musicaEstado() -> { permiso: 'si' | 'no' | 'sin-pedir' | 'version', sonando, titulo? }
///   · musicaPermiso() -> { permiso } (la primera vez, el iPhone pregunta)
///   · musicaListas() -> { listas: [{ id, nombre }] }
///   · musicaPoner({ id }) -> { ok, motivo? } (la lista, desde el principio)
///   · musicaMando({ que: 'pausa' | 'sigue' | 'siguiente' }) -> { ok, sonando }
extension FbeAppPlugin {
    @available(iOS 16.0, *)
    static func textoPermisoMusica(_ p: MusicAuthorization.Status) -> String {
        switch p {
        case .authorized: return "si"
        case .notDetermined: return "sin-pedir"
        default: return "no"
        }
    }

    @objc func musicaEstado(_ call: CAPPluginCall) {
        guard #available(iOS 16.0, *) else { call.resolve(["permiso": "version"]); return }
        Task { @MainActor in
            let r = SystemMusicPlayer.shared
            var out: [String: Any] = ["permiso": FbeAppPlugin.textoPermisoMusica(MusicAuthorization.currentStatus), "sonando": r.state.playbackStatus == .playing]
            if let t = r.queue.currentEntry?.title { out["titulo"] = t }
            call.resolve(out)
        }
    }

    @objc func musicaPermiso(_ call: CAPPluginCall) {
        guard #available(iOS 16.0, *) else { call.resolve(["permiso": "version"]); return }
        Task {
            let p = await MusicAuthorization.request()
            call.resolve(["permiso": FbeAppPlugin.textoPermisoMusica(p)])
        }
    }

    @objc func musicaListas(_ call: CAPPluginCall) {
        guard #available(iOS 16.0, *) else { call.resolve(["listas": []]); return }
        Task {
            guard MusicAuthorization.currentStatus == .authorized else { call.resolve(["listas": []]); return }
            do {
                var req = MusicLibraryRequest<Playlist>()
                req.limit = 100
                let r = try await req.response()
                call.resolve(["listas": r.items.map { ["id": $0.id.rawValue, "nombre": $0.name] }])
            } catch {
                call.resolve(["listas": [], "motivo": "biblioteca"])
            }
        }
    }

    @objc func musicaPoner(_ call: CAPPluginCall) {
        guard #available(iOS 16.0, *) else { call.resolve(["ok": false, "motivo": "version"]); return }
        guard let id = call.getString("id"), !id.isEmpty else { call.resolve(["ok": false, "motivo": "lista"]); return }
        Task { @MainActor in
            guard MusicAuthorization.currentStatus == .authorized else { call.resolve(["ok": false, "motivo": "permiso"]); return }
            do {
                // (entre sus listas: las mismas que se le enseñaron)
                var req = MusicLibraryRequest<Playlist>()
                req.limit = 200
                guard let lista = try await req.response().items.first(where: { $0.id.rawValue == id }) else { call.resolve(["ok": false, "motivo": "lista"]); return }
                let r = SystemMusicPlayer.shared
                r.queue = MusicPlayer.Queue(for: [lista], startingAt: nil)
                try await r.play()
                call.resolve(["ok": true])
            } catch {
                call.resolve(["ok": false, "motivo": "reproducir"])
            }
        }
    }

    @objc func musicaMando(_ call: CAPPluginCall) {
        guard #available(iOS 16.0, *) else { call.resolve(["ok": false]); return }
        let que = call.getString("que") ?? ""
        Task { @MainActor in
            let r = SystemMusicPlayer.shared
            do {
                switch que {
                case "pausa": r.pause()
                case "sigue": try await r.play()
                case "siguiente": try await r.skipToNextEntry()
                default: break
                }
                call.resolve(["ok": true, "sonando": r.state.playbackStatus == .playing])
            } catch {
                call.resolve(["ok": false, "sonando": r.state.playbackStatus == .playing])
            }
        }
    }
}
