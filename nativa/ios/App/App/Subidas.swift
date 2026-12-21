// (Tanda de diciembre, 14/12/2026) Los vídeos que se suben solos: la web le pasa el archivo a la app (a trozos), la app lo
// comprime si es muy grande (a 1080p, en el mismo formato) y lo sube con una sesión en segundo plano de iOS
// (URLSessionConfiguration.background): sigue aunque se bloquee el móvil o se salga de la app. Si la app se cierra del todo
// (deslizándola hacia arriba), iOS corta la subida: la web la reintenta al volver, como siempre.
// La dirección es una «subida firmada» de Supabase Storage, de un solo uso y para esa ruta (la pide la web con la sesión de
// la persona, después de registrar el archivo): aquí no se guarda ningún token de sesión.
import Foundation
import AVFoundation
import UIKit
#if canImport(ActivityKit)
import ActivityKit
#endif

final class SubidasFondo: NSObject, URLSessionTaskDelegate, URLSessionDataDelegate {
    static let shared = SubidasFondo()
    static let identificador = "com.fuerzabasadaenevidencia.equipo.subidas"
    /// (estado, id, bytes enviados, total) → FbeAppPlugin lo pasa a la web
    var alCambiar: (([String: Any]) -> Void)?
    /// Lo que iOS da al despertar la app para acabar los eventos de la sesión (AppDelegate)
    var alAcabarEventos: (() -> Void)?

    private let claveEstado = "fbe.subidas.estado"
    private lazy var sesion: URLSession = {
        let c = URLSessionConfiguration.background(withIdentifier: Self.identificador)
        c.isDiscretionary = false
        c.sessionSendsLaunchEvents = true
        return URLSession(configuration: c, delegate: self, delegateQueue: nil)
    }()

    private var carpeta: URL {
        let d = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("fbe-subidas", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }
    private func limpio(_ id: String) -> String { String(id.unicodeScalars.filter { CharacterSet.alphanumerics.contains($0) || $0 == "-" }.prefix(60).map(Character.init)) }
    private func archivo(_ id: String, _ ext: String = "dat") -> URL { carpeta.appendingPathComponent("\(limpio(id)).\(ext)") }

    /// Despierta la sesión (al abrir la app: así recoge lo que acabó mientras no estaba)
    func activar() { _ = sesion }

    // MARK: el archivo, a trozos desde la web
    func anadirTrozo(id: String, datos: Data, primero: Bool) throws {
        let url = archivo(id)
        if primero { try? FileManager.default.removeItem(at: url); FileManager.default.createFile(atPath: url.path, contents: nil) }
        let h = try FileHandle(forWritingTo: url)
        defer { try? h.close() }
        try h.seekToEnd()
        try h.write(contentsOf: datos)
    }

    /// (nativas) Un vídeo que ya está en el iPhone (la cámara nativa): se copia como si hubiera llegado a trozos
    func usarArchivo(id: String, desde u: URL) throws {
        let url = archivo(id)
        try? FileManager.default.removeItem(at: url)
        try FileManager.default.copyItem(at: u, to: url)
    }

    // MARK: subir
    /// url: la subida firmada; tipo: el del archivo; ext: la de su ruta (mov, mp4…); comprimir: si es un vídeo
    func subir(id: String, url: URL, tipo: String, ext: String, apikey: String, comprimir: Bool, alEmpezar: @escaping (Bool, String?) -> Void) {
        let origen = archivo(id)
        guard FileManager.default.fileExists(atPath: origen.path) else { alEmpezar(false, "Sin archivo"); return }
        let lanzar: (URL) -> Void = { [weak self] fichero in
            guard let self else { return }
            var r = URLRequest(url: url)
            r.httpMethod = "PUT"
            r.setValue(tipo, forHTTPHeaderField: "Content-Type")
            r.setValue("false", forHTTPHeaderField: "x-upsert")
            r.setValue("max-age=3600", forHTTPHeaderField: "Cache-Control")
            if !apikey.isEmpty { r.setValue(apikey, forHTTPHeaderField: "apikey"); r.setValue("Bearer \(apikey)", forHTTPHeaderField: "Authorization") }
            let t = self.sesion.uploadTask(with: r, fromFile: fichero)
            t.taskDescription = id
            self.guardarEstado(id, ["estado": "subiendo", "fichero": fichero.lastPathComponent])
            t.resume()
            // (1.0.10, F23) un vídeo grande: «Subiendo tu vídeo» en la pantalla bloqueada
            #if canImport(ActivityKit)
            if comprimir, #available(iOS 16.2, *), let tam = (try? FileManager.default.attributesOfItem(atPath: fichero.path)[.size]) as? Int64 {
                DispatchQueue.main.async { SubidaVivo.shared.empezar(id: id, total: tam) }
            }
            #endif
            alEmpezar(true, nil)
        }
        guard comprimir else { lanzar(origen); return }
        // (comprimir lleva unos segundos: si se sale de la app justo entonces, iOS le deja acabar)
        var tarea = UIBackgroundTaskIdentifier.invalid
        DispatchQueue.main.async { tarea = UIApplication.shared.beginBackgroundTask(withName: "fbe-comprimir") { UIApplication.shared.endBackgroundTask(tarea); tarea = .invalid } }
        comprimirVideo(origen, ext: ext, id: id) { comprimido in
            lanzar(comprimido ?? origen)
            DispatchQueue.main.async { if tarea != .invalid { UIApplication.shared.endBackgroundTask(tarea); tarea = .invalid } }
        }
    }

    func cancelar(id: String) {
        sesion.getAllTasks { tareas in
            for t in tareas where t.taskDescription == id { t.cancel() }
        }
    }

    func estado(id: String) -> [String: Any]? { (UserDefaults.standard.dictionary(forKey: claveEstado) ?? [:])[limpio(id)] as? [String: Any] }

    // Comprime solo si merece la pena: más de 1080p o más de 12 Mb/s; en el mismo formato (mov o mp4), en H.264, que se ve
    // en cualquier navegador. Si falla, se sube el original.
    private func comprimirVideo(_ origen: URL, ext: String, id: String, listo: @escaping (URL?) -> Void) {
        let asset = AVURLAsset(url: origen)
        Task {
            guard let pista = try? await asset.loadTracks(withMediaType: .video).first,
                  let tam = try? await pista.load(.naturalSize), let tasa = try? await pista.load(.estimatedDataRate) else { listo(nil); return }
            let lado = max(abs(tam.width), abs(tam.height))
            // (nativas) la cámara lenta del iPhone graba en HEVC: se pasa siempre a H.264, con los mismos fotogramas
            let ritmo = (try? await pista.load(.nominalFrameRate)) ?? 30
            guard lado > 1920 || tasa > 12_000_000 || ritmo > 61 else { listo(nil); return }
            let tipo: AVFileType = ext.lowercased() == "mp4" ? .mp4 : .mov
            guard let s = AVAssetExportSession(asset: asset, presetName: AVAssetExportPreset1920x1080) else { listo(nil); return }
            let destino = archivo(id, "c.\(ext.lowercased() == "mp4" ? "mp4" : "mov")")
            try? FileManager.default.removeItem(at: destino)
            s.outputURL = destino
            s.outputFileType = tipo
            s.shouldOptimizeForNetworkUse = true
            s.exportAsynchronously {
                if s.status == .completed, let a = try? FileManager.default.attributesOfItem(atPath: destino.path)[.size] as? Int,
                   let b = try? FileManager.default.attributesOfItem(atPath: origen.path)[.size] as? Int, a > 0, a < b {
                    listo(destino)
                } else {
                    try? FileManager.default.removeItem(at: destino)
                    listo(nil)
                }
            }
        }
    }

    // MARK: URLSessionTaskDelegate
    func urlSession(_ session: URLSession, task: URLSessionTask, didSendBodyData bytesSent: Int64, totalBytesSent: Int64, totalBytesExpectedToSend: Int64) {
        guard let id = task.taskDescription else { return }
        DispatchQueue.main.async {
            self.alCambiar?(["id": id, "estado": "subiendo", "enviado": totalBytesSent, "total": totalBytesExpectedToSend])
            #if canImport(ActivityKit)
            if #available(iOS 16.2, *) { SubidaVivo.shared.progreso(id: id, enviado: totalBytesSent, total: totalBytesExpectedToSend) }
            #endif
        }
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        guard let id = task.taskDescription else { return }
        let codigo = (task.response as? HTTPURLResponse)?.statusCode ?? 0
        // 409: ya estaba (llegó el archivo y no la respuesta): vale
        let ok = error == nil && ((200..<300).contains(codigo) || codigo == 409)
        let cancelada = (error as? URLError)?.code == .cancelled
        let sinRed = (error as? URLError).map { [.notConnectedToInternet, .networkConnectionLost, .timedOut, .cannotConnectToHost].contains($0.code) } ?? false
        let e: [String: Any] = ["id": id, "estado": ok ? "hecha" : cancelada ? "cancelada" : "fallo", "codigo": codigo, "sinConexion": sinRed]
        guardarEstado(id, e)
        // el archivo ya no hace falta (ni el comprimido)
        for x in ["dat", "c.mov", "c.mp4"] { try? FileManager.default.removeItem(at: archivo(id, x)) }
        DispatchQueue.main.async {
            self.alCambiar?(e)
            #if canImport(ActivityKit)
            if #available(iOS 16.2, *) { SubidaVivo.shared.acabar(id: id, resultado: ok ? "hecha" : cancelada ? "cancelada" : "fallo") }
            #endif
        }
    }

    func urlSessionDidFinishEvents(forBackgroundURLSession session: URLSession) {
        DispatchQueue.main.async { self.alAcabarEventos?(); self.alAcabarEventos = nil }
    }

    // Lo de cada subida, para preguntarlo al volver (las de más de un día se olvidan)
    private func guardarEstado(_ id: String, _ e: [String: Any]) {
        var todo = UserDefaults.standard.dictionary(forKey: claveEstado) ?? [:]
        var x = e; x["t"] = Date().timeIntervalSince1970
        todo[limpio(id)] = x
        let corte = Date().addingTimeInterval(-86400).timeIntervalSince1970
        todo = todo.filter { (($0.value as? [String: Any])?["t"] as? Double ?? 0) > corte }
        UserDefaults.standard.set(todo, forKey: claveEstado)
    }
}

#if canImport(ActivityKit)
/// (1.0.10, F23) «Subiendo tu vídeo» en la pantalla bloqueada y en la isla, con lo que va de todos los vídeos que se suben (de
/// 15 MB o más; los pequeños acaban antes de bloquear el móvil). Al acabar: «Vídeo subido» un minuto o, si alguno falla, «No se
/// ha podido subir» unos minutos (la app lo reintenta al abrirla). Solo en el hilo principal.
@available(iOS 16.2, *)
final class SubidaVivo {
    static let shared = SubidaVivo()
    static let minimo: Int64 = 15 * 1024 * 1024
    private var subidas: [String: (enviado: Int64, total: Int64)] = [:]
    private var fallos = 0
    private var hechas = 0
    private var ultimoP: Double = -1
    private var ultimaVez = Date.distantPast

    func empezar(id: String, total: Int64) {
        guard total >= Self.minimo, ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        subidas[id] = (0, total)
        publicar(forzar: true)
    }

    func progreso(id: String, enviado: Int64, total: Int64) {
        guard subidas[id] != nil else { return }
        subidas[id] = (enviado, max(total, 1))
        publicar(forzar: false)
    }

    func acabar(id: String, resultado: String) {
        let estaba = subidas.removeValue(forKey: id) != nil
        if estaba, resultado == "fallo" { fallos += 1 }
        if estaba, resultado == "hecha" { hechas += 1 }
        if subidas.isEmpty { cerrar() } else if estaba { publicar(forzar: true) }
    }

    private var estado: SubidaAtributos.ContentState {
        let e = subidas.values.reduce(Int64(0)) { $0 + $1.enviado }, t = subidas.values.reduce(Int64(0)) { $0 + $1.total }
        return .init(p: t > 0 ? min(1, Double(e) / Double(t)) : 0, estado: "subiendo", n: subidas.count)
    }

    /// Como mucho cada 4 % o cada 5 segundos (iOS limita cuántas veces se puede cambiar)
    private func publicar(forzar: Bool) {
        let s = estado
        guard forzar || abs(s.p - ultimoP) >= 0.04 || Date().timeIntervalSince(ultimaVez) >= 5 else { return }
        ultimoP = s.p
        ultimaVez = Date()
        let contenido = ActivityContent(state: s, staleDate: nil, relevanceScore: 30)
        if let a = Activity<SubidaAtributos>.activities.first {
            Task { await a.update(contenido) }
        } else {
            _ = try? Activity.request(attributes: SubidaAtributos(titulo: "Subiendo"), content: contenido, pushType: nil)
        }
    }

    private func cerrar() {
        let fallo = fallos > 0, alguna = hechas > 0
        fallos = 0
        hechas = 0
        ultimoP = -1
        let final = SubidaAtributos.ContentState(p: 1, estado: fallo ? "fallo" : "hecha", n: 0)
        // (si se cancelaron todas, se quita sin decir nada)
        let politica: ActivityUIDismissalPolicy = fallo ? .after(Date().addingTimeInterval(300)) : alguna ? .after(Date().addingTimeInterval(60)) : .immediate
        Task {
            for a in Activity<SubidaAtributos>.activities {
                await a.end(ActivityContent(state: final, staleDate: nil), dismissalPolicy: politica)
            }
        }
    }
}
#endif
