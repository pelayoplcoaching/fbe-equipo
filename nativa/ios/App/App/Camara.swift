import AppIntents
import AVFoundation
import UIKit
#if canImport(LockedCameraCapture)
import LockedCameraCapture
#endif

/// (Nativas, 14/12/2026: 1 y 2) La cámara de los vídeos de técnica del propio iPhone, para la web (FbeAppPlugin):
///   - grabar: la cámara lenta de verdad (GrabadoraVideo, hasta 240 fps), a pantalla completa;
///   - recortar: quedarse con la serie sin volver a comprimir (los fotogramas siguen siendo los mismos: la web recorta
///     reproduciendo a 30 fps y perdería la cámara lenta);
///   - los de la pantalla bloqueada (FBECamara): se traen de su carpeta de la sesión a una de la app, se avisa al sistema de
///     que ya no hacen falta allí, y esperan hasta que se envían o se borran;
///   - el contexto: lo que toca en la sesión, para que la cámara bloqueada lo enseñe y lo guarde con el vídeo.
enum CamaraNativa {
    /// Lo grabado en la app (se puede perder si iOS limpia la caché: solo hace falta hasta enviarlo)
    static var carpeta: URL {
        let d = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("fbe-camara", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }
    /// Lo de la pantalla bloqueada, hasta que se envía o se borra (en Application Support: no se borra solo; fuera de la copia)
    static var carpetaBloqueada: URL {
        var d = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("fbe-camara-bloqueada", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        var v = URLResourceValues()
        v.isExcludedFromBackup = true
        try? d.setResourceValues(v)
        return d
    }

    static func capacidad() -> [String: Any] {
        var bloqueada = false
        if #available(iOS 18.0, *) { bloqueada = true }
        return ["fps": GrabadoraVideo.maxFps(trasera: true), "bloqueada": bloqueada]
    }

    // MARK: grabar

    @MainActor
    static func grabar(desde vc: UIViewController, opciones o: GrabadoraVideo.Opciones, listo: @escaping (GrabadoraVideo.Resultado?) -> Void) {
        let g = GrabadoraVideo()
        g.opciones = o
        g.opciones.carpeta = carpeta
        g.modalPresentationStyle = .fullScreen
        g.alTerminar = { [weak g] r in
            if let g, g.presentingViewController != nil { g.dismiss(animated: true) { listo(r) } } else { listo(r) }
        }
        vc.present(g, animated: true)
    }

    static func describir(_ r: GrabadoraVideo.Resultado) -> [String: Any] {
        ["ruta": r.url.path, "fps": r.fps, "segundos": r.segundos, "ancho": r.ancho, "alto": r.alto, "bytes": tamano(r.url)]
    }

    static func tamano(_ u: URL) -> Int { (try? FileManager.default.attributesOfItem(atPath: u.path)[.size] as? Int) ?? 0 }

    /// Solo dentro de las dos carpetas de la cámara (la web no puede pedir otra cosa)
    static func valida(_ ruta: String) -> URL? {
        let u = URL(fileURLWithPath: ruta).standardizedFileURL
        let dentro = [carpeta, carpetaBloqueada].contains { u.path.hasPrefix($0.standardizedFileURL.path + "/") }
        return dentro && FileManager.default.fileExists(atPath: u.path) ? u : nil
    }

    // MARK: recortar (sin volver a comprimir)

    static func recortar(_ origen: URL, inicio: Double, fin: Double, listo: @escaping (URL?) -> Void) {
        let asset = AVURLAsset(url: origen)
        guard fin > inicio + 0.2, let s = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetPassthrough) else { listo(nil); return }
        let destino = carpeta.appendingPathComponent("recorte-\(Int(Date().timeIntervalSince1970 * 1000)).mov")
        s.outputURL = destino
        s.outputFileType = .mov
        s.timeRange = CMTimeRange(start: CMTime(seconds: max(0, inicio), preferredTimescale: 600), end: CMTime(seconds: fin, preferredTimescale: 600))
        s.exportAsynchronously {
            if s.status == .completed { listo(destino) } else { try? FileManager.default.removeItem(at: destino); listo(nil) }
        }
    }

    // MARK: la pantalla bloqueada

    /// Trae lo nuevo de la cámara bloqueada y devuelve todo lo que espera (lo más antiguo primero)
    static func recoger() async -> [[String: Any]] {
        #if canImport(LockedCameraCapture)
        if #available(iOS 18.0, *) {
            let m = LockedCameraCaptureManager.shared
            for dir in m.sessionContentURLs {
                let hay = (try? FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil)) ?? []
                var todo = true
                for v in hay where ["mov", "mp4"].contains(v.pathExtension.lowercased()) {
                    let destino = carpetaBloqueada.appendingPathComponent(v.lastPathComponent)
                    do {
                        if !FileManager.default.fileExists(atPath: destino.path) { try FileManager.default.copyItem(at: v, to: destino) }
                        let nota = NotaVideo.url(de: v)
                        let notaDestino = NotaVideo.url(de: destino)
                        if FileManager.default.fileExists(atPath: nota.path), !FileManager.default.fileExists(atPath: notaDestino.path) {
                            try? FileManager.default.copyItem(at: nota, to: notaDestino)
                        }
                    } catch { todo = false }
                }
                // (si algo no se ha podido copiar, se queda allí para la próxima vez)
                if todo { try? await m.invalidateSessionContent(at: dir) }
            }
        }
        #endif
        return pendientes()
    }

    static func pendientes() -> [[String: Any]] {
        let hay = (try? FileManager.default.contentsOfDirectory(at: carpetaBloqueada, includingPropertiesForKeys: [.creationDateKey])) ?? []
        return hay.filter { ["mov", "mp4"].contains($0.pathExtension.lowercased()) }.map { v -> [String: Any] in
            var o: [String: Any] = ["ruta": v.path, "bytes": tamano(v)]
            if let n = NotaVideo.leer(de: v) {
                o["t"] = n.t * 1000
                o["fps"] = n.fps
                o["segundos"] = n.segundos
                if let x = n.marca { o["marca"] = x }
                if let x = n.ejercicio { o["ejercicio"] = x }
                if let x = n.serie { o["serie"] = x }
                if let x = n.ejercicioId { o["ejercicioId"] = x }
                if let x = n.sesionEjercicioId { o["sesionEjercicioId"] = x }
            } else {
                let f = (try? v.resourceValues(forKeys: [.creationDateKey]).creationDate) ?? Date()
                o["t"] = f.timeIntervalSince1970 * 1000
            }
            return o
        }.sorted { ($0["t"] as? Double ?? 0) < ($1["t"] as? Double ?? 0) }
    }

    static func borrar(_ ruta: String) {
        guard let u = valida(ruta) else { return }
        try? FileManager.default.removeItem(at: u)
        try? FileManager.default.removeItem(at: NotaVideo.url(de: u))
    }

    /// Lo que toca en la sesión, para la cámara bloqueada (sin nada: se quita)
    static func contexto(_ d: [String: Any]?) async {
        guard #available(iOS 18.0, *) else { return }
        let corto: (String) -> String? = { k in (d?[k] as? String).map { String($0.prefix(80)) }.flatMap { $0.isEmpty ? nil : $0 } }
        let c = ContextoCamara(ejercicio: corto("ejercicio"), serie: corto("serie"), marca: corto("marca"),
                               ejercicioId: corto("ejercicioId"), sesionEjercicioId: corto("sesionEjercicioId"),
                               fps: d?["fps"] as? Int, t: d == nil ? 0 : Date().timeIntervalSince1970)
        try? await GrabarSerieIntent.updateAppContext(c)
    }
}
