import UIKit
import UniformTypeIdentifiers
import ImageIO
import Intents

/// (1.0.4, 15/12/2026) «Compartir → FBE Equipo» desde Fotos (u otra app que comparta fotos o vídeos; desde la 1.0.9, también
/// PDF, enlaces y textos, que la app deja escritos en el chat). Pelayo, 09:15: «…y
/// compartir desde fotos». Guarda lo compartido en el grupo de apps (CompartirDatos) y lo dice; al abrir FBE Equipo, la app lo
/// pone para enviarlo, igual que al compartir en Android (web/src/ui/Compartido.jsx): un vídeo, como vídeo de un ejercicio o
/// por el chat; fotos y varios, al chat. Desde aquí no se envía nada ni se abre la app (una extensión de compartir no puede).
///   · Fotos: en JPEG de hasta 4096 px (sin la ubicación ni los demás datos de la foto). Vídeos: tal cual, hasta 200 MB.
///   · Hasta 10 a la vez, uno detrás de otro (la extensión tiene poca memoria).
final class ShareViewController: UIViewController {
    private let morado = UIColor(red: 0x54 / 255, green: 0x38 / 255, blue: 0xD8 / 255, alpha: 1)
    private let icono = UIImageView()
    private let titulo = UILabel()
    private let texto = UILabel()
    private let rueda = UIActivityIndicatorView(style: .large)
    private let boton = UIButton(type: .system)
    /// (1.0.10, F16) un texto o un enlace, directo a tu coach (con la llave del móvil, como «Escribir a mi coach» de Siri)
    private let caja = UITextView()
    private let enviar = UIButton(type: .system)
    private let paraLaApp = UIButton(type: .system)
    private var pendientes: [CompartirDatos.Pendiente] = []

    override func viewDidLoad() {
        super.viewDidLoad()
        montar()
        let proveedores = (extensionContext?.inputItems as? [NSExtensionItem] ?? []).flatMap { $0.attachments ?? [] }
        Guardador().procesar(Array(proveedores.prefix(CompartirDatos.maximo))) { r in
            Task { @MainActor in self.terminar(r) }
        }
    }

    // MARK: - Lo que se ve

    private func montar() {
        view.backgroundColor = .systemBackground
        view.tintColor = morado
        icono.image = UIImage(systemName: "tray.and.arrow.down.fill")
        icono.tintColor = morado
        icono.contentMode = .scaleAspectFit
        icono.isHidden = true
        icono.preferredSymbolConfiguration = UIImage.SymbolConfiguration(pointSize: 44, weight: .semibold)
        titulo.font = .preferredFont(forTextStyle: .title2)
        titulo.adjustsFontForContentSizeCategory = true
        titulo.textAlignment = .center
        titulo.numberOfLines = 0
        titulo.text = "Guardando…"
        texto.font = .preferredFont(forTextStyle: .body)
        texto.adjustsFontForContentSizeCategory = true
        texto.textColor = .secondaryLabel
        texto.textAlignment = .center
        texto.numberOfLines = 0
        rueda.startAnimating()
        var c = UIButton.Configuration.filled()
        c.title = "Hecho"
        c.baseBackgroundColor = morado
        c.cornerStyle = .large
        c.buttonSize = .large
        boton.configuration = c
        boton.isHidden = true
        boton.addTarget(self, action: #selector(cerrar), for: .touchUpInside)
        // (1.0.10, F16) la caja con el texto y los dos botones (ocultos hasta que toque)
        caja.font = .preferredFont(forTextStyle: .body)
        caja.adjustsFontForContentSizeCategory = true
        caja.layer.cornerRadius = 12
        caja.backgroundColor = .secondarySystemBackground
        caja.textContainerInset = UIEdgeInsets(top: 10, left: 8, bottom: 10, right: 8)
        caja.isHidden = true
        caja.accessibilityLabel = "Mensaje para tu coach"
        caja.heightAnchor.constraint(greaterThanOrEqualToConstant: 110).isActive = true
        var e = UIButton.Configuration.filled()
        e.title = "Enviar a tu coach"
        e.image = UIImage(systemName: "paperplane.fill")
        e.imagePadding = 8
        e.baseBackgroundColor = morado
        e.cornerStyle = .large
        e.buttonSize = .large
        enviar.configuration = e
        enviar.isHidden = true
        enviar.addTarget(self, action: #selector(enviarAlCoach), for: .touchUpInside)
        var a = UIButton.Configuration.plain()
        a.title = "Dejarlo para la app"
        paraLaApp.configuration = a
        paraLaApp.isHidden = true
        paraLaApp.addTarget(self, action: #selector(dejarParaLaApp), for: .touchUpInside)
        let pila = UIStackView(arrangedSubviews: [rueda, icono, titulo, texto, caja, enviar, paraLaApp, boton])
        pila.axis = .vertical
        pila.alignment = .fill
        pila.spacing = 16
        pila.setCustomSpacing(28, after: texto)
        pila.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(pila)
        NSLayoutConstraint.activate([
            pila.centerYAnchor.constraint(equalTo: view.safeAreaLayoutGuide.centerYAnchor),
            pila.leadingAnchor.constraint(equalTo: view.readableContentGuide.leadingAnchor, constant: 8),
            pila.trailingAnchor.constraint(equalTo: view.readableContentGuide.trailingAnchor, constant: -8),
        ])
    }

    /// (1.0.10, F15) si se ha tocado a tu coach (o, al coach, a un atleta) en la fila de arriba de «Compartir»: su conversación.
    /// Las sugiere el iPhone con lo que la app le cuenta al recibir y al enviar mensajes (INInteraction: FBEAvisos y
    /// FbeAppPlugin.donarConversacion): «coach» en el iPhone del atleta; el id del atleta en el del coach
    private var para: (id: String, nombre: String?)? {
        guard let i = extensionContext?.intent as? INSendMessageIntent, let id = i.conversationIdentifier?.lowercased(),
              id == "coach" || id.range(of: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", options: .regularExpression) != nil else { return nil }
        return (id, i.speakableGroupName?.spokenPhrase ?? i.recipients?.first?.displayName ?? i.sender?.displayName)
    }

    private func terminar(_ r: Guardador.Resultado) {
        let destino = para
        // (1.0.10, F16) solo textos o enlaces, en el iPhone de un atleta (con la llave del móvil) y sin elegir a un atleta: se
        // pueden mandar a tu coach desde aquí, sin abrir la app
        if !r.nuevos.isEmpty, r.nuevos.allSatisfy({ $0.archivo.isEmpty }), destino == nil || destino?.id == "coach",
           AjustesChat.actual().llaveViva != nil {
            pendientes = r.nuevos.map { var x = $0; x.para = destino?.id; return x }
            componer(r.nuevos.compactMap { $0.texto }.joined(separator: "\n"))
            return
        }
        CompartirDatos.sumar(destino == nil ? r.nuevos : r.nuevos.map { var x = $0; x.para = destino?.id; return x })
        rueda.stopAnimating()
        rueda.isHidden = true
        icono.isHidden = false
        boton.isHidden = false
        if r.nuevos.isEmpty {
            icono.image = UIImage(systemName: "exclamationmark.triangle.fill")
            titulo.text = "No se ha podido guardar"
            texto.text = "Solo se pueden compartir fotos, vídeos de hasta 200 MB, PDF de hasta 20 MB, enlaces y textos."
        } else {
            icono.image = UIImage(systemName: "checkmark.circle.fill")
            titulo.text = "Listo para enviar"
            var t = "\(resumen(r)). Abre FBE Equipo y lo tendrás preparado para enviarlo."
            if let d = destino { t = "\(resumen(r)). Abre FBE Equipo: estará en el chat\(d.nombre.map { " con \($0)" } ?? ""), listo para enviarlo." }
            if r.grandes > 0 { t += r.grandes == 1 ? " Uno pasa del tamaño máximo y no se ha guardado." : " \(r.grandes) pasan del tamaño máximo y no se han guardado." }
            texto.text = t
            UINotificationFeedbackGenerator().notificationOccurred(.success)
        }
        UIAccessibility.post(notification: .screenChanged, argument: titulo)
    }

    private func resumen(_ r: Guardador.Resultado) -> String {
        var partes: [String] = []
        if r.fotos > 0 { partes.append(r.fotos == 1 ? "1 foto" : "\(r.fotos) fotos") }
        if r.videos > 0 { partes.append(r.videos == 1 ? "1 vídeo" : "\(r.videos) vídeos") }
        if r.pdfs > 0 { partes.append(r.pdfs == 1 ? "1 PDF" : "\(r.pdfs) PDF") }
        if r.textos > 0 { partes.append(r.textos == 1 ? "1 texto" : "\(r.textos) textos") }
        guard let ultima = partes.popLast() else { return "" }
        return partes.isEmpty ? ultima : partes.joined(separator: ", ") + " y " + ultima
    }

    // MARK: - (1.0.10, F16) Enviar a tu coach sin abrir la app

    private func componer(_ t: String) {
        rueda.stopAnimating()
        rueda.isHidden = true
        icono.isHidden = false
        icono.image = UIImage(systemName: "bubble.left.and.text.bubble.right.fill")
        titulo.text = "Para tu coach"
        texto.text = "Puedes cambiarlo antes de enviarlo."
        caja.text = String(t.prefix(CompartirDatos.maxTexto))
        caja.isHidden = false
        enviar.isHidden = false
        paraLaApp.isHidden = false
        UIAccessibility.post(notification: .screenChanged, argument: titulo)
    }

    @objc private func enviarAlCoach() {
        let t = caja.text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty, let llave = AjustesChat.actual().llaveViva else { dejarParaLaApp(); return }
        enviar.isEnabled = false
        paraLaApp.isEnabled = false
        caja.isEditable = false
        var c = enviar.configuration
        c?.showsActivityIndicator = true
        enviar.configuration = c
        ChatAviso.pedir(llave, ["accion": "responder", "texto": String(t.prefix(4000)), "cliente": UUID().uuidString.lowercased()]) { res in
            Task { @MainActor in self.enviado(res != nil, texto: t) }
        }
    }

    private func enviado(_ ok: Bool, texto t: String) {
        caja.isHidden = true
        enviar.isHidden = true
        paraLaApp.isHidden = true
        boton.isHidden = false
        if ok {
            icono.image = UIImage(systemName: "checkmark.circle.fill")
            titulo.text = "Enviado a tu coach"
            texto.text = "Lo verás en el chat al abrir FBE Equipo."
            UINotificationFeedbackGenerator().notificationOccurred(.success)
        } else {
            // (si no sale, se queda en la app con lo escrito, para enviarlo desde allí)
            if var p = pendientes.first {
                p.texto = String(t.prefix(CompartirDatos.maxTexto))
                CompartirDatos.sumar([p])
            }
            icono.image = UIImage(systemName: "exclamationmark.triangle.fill")
            titulo.text = "No se ha podido enviar"
            texto.text = "Abre FBE Equipo y lo tendrás escrito en el chat para enviarlo."
            UINotificationFeedbackGenerator().notificationOccurred(.warning)
        }
        UIAccessibility.post(notification: .screenChanged, argument: titulo)
    }

    @objc private func dejarParaLaApp() {
        CompartirDatos.sumar(pendientes)
        caja.isHidden = true
        enviar.isHidden = true
        paraLaApp.isHidden = true
        boton.isHidden = false
        icono.image = UIImage(systemName: "checkmark.circle.fill")
        titulo.text = "Listo para enviar"
        texto.text = "Abre FBE Equipo: lo tendrás escrito en el chat."
        UIAccessibility.post(notification: .screenChanged, argument: titulo)
    }

    @objc private func cerrar() {
        extensionContext?.completeRequest(returningItems: nil, completionHandler: nil)
    }
}

/// Guarda lo compartido en el grupo, uno detrás de otro, fuera del hilo principal (las respuestas de NSItemProvider llegan en
/// otro hilo; el archivo que dan solo existe mientras dura la respuesta, así que se copia ahí mismo)
final class Guardador: @unchecked Sendable {
    struct Resultado: Sendable {
        let nuevos: [CompartirDatos.Pendiente]
        let fotos: Int, videos: Int, grandes: Int
        var pdfs = 0, textos = 0
    }
    private var nuevos: [CompartirDatos.Pendiente] = []
    private var fotos = 0, videos = 0, grandes = 0, pdfs = 0, textos = 0
    private var alAcabar: (@Sendable (Resultado) -> Void)?

    /// El nombre que se ve, sin su extensión (se pone la del archivo guardado)
    static func base(_ nombre: String?, _ defecto: String) -> String {
        let b = ((nombre ?? "") as NSString).deletingPathExtension.trimmingCharacters(in: .whitespacesAndNewlines)
        return b.isEmpty ? defecto : String(b.prefix(100))
    }

    func procesar(_ lista: [NSItemProvider], alAcabar: @escaping @Sendable (Resultado) -> Void) {
        self.alAcabar = alAcabar
        paso(lista, desde: 0)
    }

    private func paso(_ lista: [NSItemProvider], desde i: Int) {
        guard i < lista.count else { alAcabar?(Resultado(nuevos: nuevos, fotos: fotos, videos: videos, grandes: grandes, pdfs: pdfs, textos: textos)); return }
        let siguiente = { self.paso(lista, desde: i + 1) }
        let p = lista[i]
        if p.hasItemConformingToTypeIdentifier(UTType.movie.identifier) {
            p.loadFileRepresentation(forTypeIdentifier: UTType.movie.identifier) { url, _ in
                if let url { self.guardarVideo(url, nombre: p.suggestedName) }
                siguiente()
            }
        } else if p.hasItemConformingToTypeIdentifier(UTType.image.identifier) {
            p.loadFileRepresentation(forTypeIdentifier: UTType.image.identifier) { url, _ in
                if let url, let origen = CGImageSourceCreateWithURL(url as CFURL, nil) {
                    self.guardarFoto(origen, nombre: p.suggestedName)
                    siguiente()
                } else {
                    // (alguna app la da solo en datos, sin archivo)
                    p.loadDataRepresentation(forTypeIdentifier: UTType.image.identifier) { datos, _ in
                        if let datos, let origen = CGImageSourceCreateWithData(datos as CFData, nil) { self.guardarFoto(origen, nombre: p.suggestedName) }
                        siguiente()
                    }
                }
            }
        } else if p.hasItemConformingToTypeIdentifier(UTType.pdf.identifier) {
            // (153) un PDF (una analítica, un informe), tal cual
            p.loadFileRepresentation(forTypeIdentifier: UTType.pdf.identifier) { url, _ in
                if let url { self.guardarPdf(url, nombre: p.suggestedName) }
                siguiente()
            }
        } else if p.hasItemConformingToTypeIdentifier(UTType.url.identifier) {
            // (153) un enlace (Safari, YouTube, Instagram…): se deja escrito en el chat
            p.loadItem(forTypeIdentifier: UTType.url.identifier, options: nil) { item, _ in
                if let u = item as? URL, let esquema = u.scheme?.lowercased(), esquema == "https" || esquema == "http" { self.guardarTexto(u.absoluteString, enlace: true) }
                siguiente()
            }
        } else if p.hasItemConformingToTypeIdentifier(UTType.plainText.identifier) {
            p.loadItem(forTypeIdentifier: UTType.plainText.identifier, options: nil) { item, _ in
                if let t = item as? String { self.guardarTexto(t, enlace: false) }
                siguiente()
            }
        } else {
            siguiente()
        }
    }

    /// (153) Un PDF, hasta 20 MB (como en el chat: PDF_MAX_MB)
    private func guardarPdf(_ url: URL, nombre: String?) {
        let bytes = Int64((try? url.resourceValues(forKeys: [.fileSizeKey]))?.fileSize ?? 0)
        guard bytes > 0 else { return }
        guard bytes <= CompartirDatos.maxPdfBytes else { grandes += 1; return }
        guard let carpeta = CompartirDatos.carpeta else { return }
        let archivo = "\(UUID().uuidString).pdf"
        do { try FileManager.default.copyItem(at: url, to: carpeta.appendingPathComponent(archivo)) } catch { return }
        let visible = Guardador.base(nombre ?? url.lastPathComponent, "documento") + ".pdf"
        nuevos.append(.init(archivo: archivo, nombre: visible, tipo: "application/pdf", bytes: bytes, t: Date().timeIntervalSince1970))
        pdfs += 1
    }

    /// (153) Un enlace o un texto: se queda escrito para el chat (no se envía hasta que lo envías tú)
    private func guardarTexto(_ t: String, enlace: Bool) {
        let limpio = t.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !limpio.isEmpty else { return }
        // (si llegan el enlace y su texto, no se repite)
        if nuevos.contains(where: { ($0.texto ?? "").contains(limpio) || limpio.contains($0.texto ?? "\u{0}") }) { return }
        nuevos.append(.init(archivo: "", nombre: enlace ? "enlace" : "texto", tipo: "text/plain", bytes: Int64(limpio.utf8.count),
                            t: Date().timeIntervalSince1970, texto: String(limpio.prefix(CompartirDatos.maxTexto))))
        textos += 1
    }

    private func guardarVideo(_ url: URL, nombre: String?) {
        let ext = url.pathExtension.lowercased()
        let tipo: String
        switch ext {
        case "mov", "qt": tipo = "video/quicktime"
        case "mp4", "m4v": tipo = "video/mp4"
        default: return
        }
        let bytes = Int64((try? url.resourceValues(forKeys: [.fileSizeKey]))?.fileSize ?? 0)
        guard bytes > 0 else { return }
        guard bytes <= CompartirDatos.maxVideoBytes else { grandes += 1; return }
        guard let carpeta = CompartirDatos.carpeta else { return }
        let archivo = "\(UUID().uuidString).\(ext == "qt" ? "mov" : ext)"
        do { try FileManager.default.copyItem(at: url, to: carpeta.appendingPathComponent(archivo)) } catch { return }
        let visible = Guardador.base(nombre, "video") + "." + (ext == "qt" ? "mov" : ext)
        nuevos.append(.init(archivo: archivo, nombre: visible, tipo: tipo, bytes: bytes, t: Date().timeIntervalSince1970))
        videos += 1
    }

    private func guardarFoto(_ origen: CGImageSource, nombre: String?) {
        guard let carpeta = CompartirDatos.carpeta else { return }
        let opciones: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: 4096,
        ]
        guard let imagen = CGImageSourceCreateThumbnailAtIndex(origen, 0, opciones as CFDictionary) else { return }
        let archivo = "\(UUID().uuidString).jpg"
        let destino = carpeta.appendingPathComponent(archivo)
        guard let d = CGImageDestinationCreateWithURL(destino as CFURL, UTType.jpeg.identifier as CFString, 1, nil) else { return }
        CGImageDestinationAddImage(d, imagen, [kCGImageDestinationLossyCompressionQuality: 0.9] as CFDictionary)
        guard CGImageDestinationFinalize(d) else { return }
        let bytes = Int64((try? destino.resourceValues(forKeys: [.fileSizeKey]))?.fileSize ?? 0)
        guard bytes > 0 else { try? FileManager.default.removeItem(at: destino); return }
        let visible = Guardador.base(nombre, "foto") + ".jpg"
        nuevos.append(.init(archivo: archivo, nombre: visible, tipo: "image/jpeg", bytes: bytes, t: Date().timeIntervalSince1970))
        fotos += 1
    }
}
