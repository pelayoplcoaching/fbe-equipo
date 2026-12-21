import Foundation
import Capacitor

/// (1.0.4, 15/12/2026) Lo que se ha compartido con FBE Equipo desde Fotos (la extensión FBECompartir lo deja en el grupo de
/// apps: Compartido/CompartirDatos.swift). La web lo pide al abrirse y al volver a la app (web/src/ui/compartido-nativo.js):
///   · compartidosHay() -> { n } (cuántos esperan; no mueve nada)
///   · compartidosTomar() -> { archivos: [{ ruta, nombre, tipo, bytes } o, si es un enlace o un texto, { texto, tipo }] }: los pasa a la carpeta de la app
///     (Caches/fbe-compartidos, de donde la web los lee, los recorta o los sube por detrás como los vídeos de la cámara) y
///     vacía el grupo. Lo de esa carpeta con más de 7 días se borra (ya se envió o se descartó).
extension FbeAppPlugin {
    static var carpetaCompartidos: URL {
        let d = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("fbe-compartidos", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }

    @objc func compartidosHay(_ call: CAPPluginCall) {
        call.resolve(["n": CompartirDatos.leer().count])
    }

    @objc func compartidosTomar(_ call: CAPPluginCall) {
        let fm = FileManager.default
        let destino = FbeAppPlugin.carpetaCompartidos
        // (lo viejo de la carpeta de la app, fuera)
        let limite = Date().addingTimeInterval(-7 * 24 * 3600)
        for u in (try? fm.contentsOfDirectory(at: destino, includingPropertiesForKeys: [.contentModificationDateKey])) ?? [] {
            if let f = (try? u.resourceValues(forKeys: [.contentModificationDateKey]))?.contentModificationDate, f < limite { try? fm.removeItem(at: u) }
        }
        var archivos: [[String: Any]] = []
        if let origen = CompartirDatos.carpeta {
            for p in CompartirDatos.leer() {
                // (153) un enlace o un texto: sin archivo
                // (1.0.10, F15) «para»: la conversación elegida en la fila de arriba de «Compartir»
                var extra: [String: Any] = [:]
                if let para = p.para { extra["para"] = para }
                if p.archivo.isEmpty {
                    if let t = p.texto, !t.isEmpty { archivos.append(["texto": String(t.prefix(CompartirDatos.maxTexto)), "tipo": "text/plain", "nombre": p.nombre].merging(extra) { a, _ in a }) }
                    continue
                }
                let de = origen.appendingPathComponent(p.archivo), a = destino.appendingPathComponent(p.archivo)
                try? fm.removeItem(at: a)
                guard (try? fm.moveItem(at: de, to: a)) != nil else { continue }
                archivos.append(["ruta": a.path, "nombre": p.nombre, "tipo": p.tipo, "bytes": p.bytes].merging(extra) { a, _ in a })
            }
        }
        CompartirDatos.vaciar()
        call.resolve(["archivos": archivos])
    }
}
