import Foundation

/// (1.0.4, 15/12/2026) «Compartir desde Fotos». Pelayo, 09:15: «…y compartir desde fotos». Lo que se comparte con FBE Equipo
/// desde Fotos (u otra app) lo guarda la extensión FBECompartir en el contenedor del grupo de apps (lo ven la extensión y la
/// app, y nadie más), con una lista de lo que espera. Al abrir o volver a la app, la web lo pide (FbeApp.compartidosHay y
/// compartidosTomar, App/Compartir.swift): la app lo pasa a su propia carpeta y vacía el grupo. Lo compilan la app y la
/// extensión.
///   · Como mucho 10 a la vez (como al compartir en Android); si se comparte otra vez antes de abrir la app, se suma y se
///     quedan los 10 últimos.
///   · Fotos, en JPEG (la extensión las convierte); vídeos tal cual (MOV o MP4), hasta 200 MB, como en la web.
enum CompartirDatos {
    static let grupo = "group.com.fuerzabasadaenevidencia.equipo"
    static let maximo = 10
    static let maxVideoBytes: Int64 = 200 * 1024 * 1024

    /// (mensajes con la app oficial, 153) también PDF (application/pdf) y un enlace o un texto (text/plain, sin archivo: va
    /// en «texto» y la app lo deja escrito en el chat)
    static let maxPdfBytes: Int64 = 20 * 1024 * 1024
    static let maxTexto = 4000

    struct Pendiente: Codable {
        let archivo: String   // nombre del archivo dentro de la carpeta del grupo («» si es un texto)
        let nombre: String    // el que se ve («IMG_1234.MOV»)
        let tipo: String      // image/jpeg, video/quicktime, video/mp4, application/pdf o text/plain
        let bytes: Int64
        let t: Double         // cuándo se compartió (segundos desde 1970)
        var texto: String? = nil
        /// (1.0.10, F15) a qué conversación va, si se compartió tocando a tu coach (o, al coach, a un atleta) en la fila de
        /// arriba de «Compartir» (INSendMessageIntent.conversationIdentifier: el id del atleta de esa conversación)
        var para: String? = nil
    }

    static var carpeta: URL? {
        guard let c = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: grupo) else { return nil }
        let d = c.appendingPathComponent("compartidos", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }

    private static var lista: URL? { carpeta?.appendingPathComponent("pendientes.json") }

    static func leer() -> [Pendiente] {
        guard let l = lista, let d = try? Data(contentsOf: l), let x = try? JSONDecoder().decode([Pendiente].self, from: d) else { return [] }
        return x
    }

    static func guardar(_ x: [Pendiente]) {
        guard let l = lista, let d = try? JSONEncoder().encode(x) else { return }
        try? d.write(to: l, options: .atomic)
    }

    /// Suma los nuevos a los que ya esperaban; se quedan los `maximo` últimos y se borran los archivos de los que salen
    static func sumar(_ nuevos: [Pendiente]) {
        var todos = leer() + nuevos
        if todos.count > maximo {
            let fuera = todos.prefix(todos.count - maximo)
            if let c = carpeta { for p in fuera where !p.archivo.isEmpty { try? FileManager.default.removeItem(at: c.appendingPathComponent(p.archivo)) } }
            todos = Array(todos.suffix(maximo))
        }
        guardar(todos)
    }

    /// Vacía la carpeta del grupo (lo que se ha tomado ya está en la de la app)
    static func vaciar() {
        guard let c = carpeta, let hay = try? FileManager.default.contentsOfDirectory(at: c, includingPropertiesForKeys: nil) else { return }
        for u in hay { try? FileManager.default.removeItem(at: u) }
    }
}
