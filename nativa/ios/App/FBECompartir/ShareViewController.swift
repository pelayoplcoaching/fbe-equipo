import UIKit
import UniformTypeIdentifiers
import ImageIO

/// (1.0.4, 15/12/2026) «Compartir → FBE Equipo» desde Fotos (u otra app que comparta fotos o vídeos). Pelayo, 09:15: «…y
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
        let pila = UIStackView(arrangedSubviews: [rueda, icono, titulo, texto, boton])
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

    private func terminar(_ r: Guardador.Resultado) {
        CompartirDatos.sumar(r.nuevos)
        rueda.stopAnimating()
        rueda.isHidden = true
        icono.isHidden = false
        boton.isHidden = false
        if r.nuevos.isEmpty {
            icono.image = UIImage(systemName: "exclamationmark.triangle.fill")
            titulo.text = "No se ha podido guardar"
            texto.text = "Solo se pueden compartir fotos y vídeos de hasta 200 MB."
        } else {
            icono.image = UIImage(systemName: "checkmark.circle.fill")
            titulo.text = "Listo para enviar"
            var t = "\(resumen(r)). Abre FBE Equipo y lo tendrás preparado para enviarlo."
            if r.grandes > 0 { t += r.grandes == 1 ? " Un vídeo pasa de 200 MB y no se ha guardado." : " \(r.grandes) vídeos pasan de 200 MB y no se han guardado." }
            texto.text = t
            UINotificationFeedbackGenerator().notificationOccurred(.success)
        }
        UIAccessibility.post(notification: .screenChanged, argument: titulo)
    }

    private func resumen(_ r: Guardador.Resultado) -> String {
        var partes: [String] = []
        if r.fotos > 0 { partes.append(r.fotos == 1 ? "1 foto" : "\(r.fotos) fotos") }
        if r.videos > 0 { partes.append(r.videos == 1 ? "1 vídeo" : "\(r.videos) vídeos") }
        return partes.joined(separator: " y ")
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
    }
    private var nuevos: [CompartirDatos.Pendiente] = []
    private var fotos = 0, videos = 0, grandes = 0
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
        guard i < lista.count else { alAcabar?(Resultado(nuevos: nuevos, fotos: fotos, videos: videos, grandes: grandes)); return }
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
        } else {
            siguiente()
        }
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
