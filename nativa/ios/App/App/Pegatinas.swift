// (1.0.11) El chat más como WhatsApp, tanda 3 (doc del proyecto «claude/propuesta-whatsapp-pegatinas.md»):
//   · W16 traducir un mensaje en el propio iPhone (iOS 17.4 o posterior): la hoja de traducción del sistema; el texto no sale
//     del móvil.
//   · W13 crear una pegatina de una foto: el iPhone recorta lo que sale (iOS 17 o posterior, Vision) y devuelve un PNG con
//     el fondo transparente, de 512 px como mucho.
//   · W15 llevarse las pegatinas FBE a WhatsApp: el paquete (de 3 a 30) va por el portapapeles con su tipo y se abre
//     WhatsApp, como pide su guía para apps de pegatinas.
import UIKit
import SwiftUI
import Vision
import CoreImage
#if canImport(Translation)
import Translation
#endif

// MARK: W16 traducir

enum TraducirMensaje {
    static var puede: Bool {
        #if canImport(Translation)
        if #available(iOS 17.4, *) { return true }
        #endif
        return false
    }

    static func presentar(_ texto: String, desde vc: UIViewController?, alTerminar al: @escaping (Bool) -> Void) {
        #if canImport(Translation)
        if #available(iOS 17.4, *), let vc {
            weak var host: UIViewController?
            let vista = HojaTraducir(texto: texto) { host?.dismiss(animated: false) { al(true) } }
            let h = UIHostingController(rootView: vista)
            h.view.backgroundColor = .clear
            h.modalPresentationStyle = .overFullScreen
            host = h
            vc.present(h, animated: false)
            return
        }
        #endif
        al(false)
    }
}

#if canImport(Translation)
@available(iOS 17.4, *)
private struct HojaTraducir: View {
    let texto: String
    let alCerrar: () -> Void
    @State private var abierta = false
    var body: some View {
        Color.clear
            .translationPresentation(isPresented: $abierta, text: texto)
            .onAppear { abierta = true }
            .onChange(of: abierta) { _, v in if !v { alCerrar() } }
    }
}
#endif

// MARK: W13 la pegatina de una foto

enum RecortarSujeto {
    static var puede: Bool { if #available(iOS 17.0, *) { return true } else { return false } }

    /// De una imagen (en base64, sin el «data:…,») a un PNG con solo lo que sale delante, de 512 px como mucho.
    static func recortar(_ base64: String, completar: @escaping (String?, String?) -> Void) {
        guard #available(iOS 17.0, *) else { completar(nil, "Necesita iOS 17 o posterior"); return }
        guard let datos = Data(base64Encoded: base64), datos.count < 25_000_000, let imagen = UIImage(data: datos), let cg = imagen.cgImage else {
            completar(nil, "No se ha podido abrir la foto"); return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let orientacion = CGImagePropertyOrientation(imagen.imageOrientation)
            let manejador = VNImageRequestHandler(cgImage: cg, orientation: orientacion)
            let pedido = VNGenerateForegroundInstanceMaskRequest()
            do {
                try manejador.perform([pedido])
                guard let r = pedido.results?.first, !r.allInstances.isEmpty else { completar(nil, "No se ve nada delante para recortar"); return }
                let buffer = try r.generateMaskedImage(ofInstances: r.allInstances, from: manejador, croppedToInstancesExtent: true)
                let ci = CIImage(cvPixelBuffer: buffer)
                let ctx = CIContext()
                guard let salida = ctx.createCGImage(ci, from: ci.extent) else { completar(nil, "No se ha podido recortar"); return }
                let lado = max(ci.extent.width, ci.extent.height)
                let esc = min(1, 512 / max(1, lado))
                let tam = CGSize(width: max(1, ci.extent.width * esc), height: max(1, ci.extent.height * esc))
                let formato = UIGraphicsImageRendererFormat.default()
                formato.scale = 1
                formato.opaque = false
                let png = UIGraphicsImageRenderer(size: tam, format: formato).pngData { _ in UIImage(cgImage: salida).draw(in: CGRect(origin: .zero, size: tam)) }
                completar(png.base64EncodedString(), nil)
            } catch {
                completar(nil, "No se ha podido recortar")
            }
        }
    }
}

private extension CGImagePropertyOrientation {
    init(_ o: UIImage.Orientation) {
        switch o {
        case .up: self = .up
        case .upMirrored: self = .upMirrored
        case .down: self = .down
        case .downMirrored: self = .downMirrored
        case .left: self = .left
        case .leftMirrored: self = .leftMirrored
        case .right: self = .right
        case .rightMirrored: self = .rightMirrored
        @unknown default: self = .up
        }
    }
}

// MARK: W15 las pegatinas FBE, a WhatsApp

enum PegatinasWhatsApp {
    static let tipo = "net.whatsapp.third-party.sticker-pack"
    static let url = URL(string: "whatsapp://stickerPack")!

    static var hayWhatsApp: Bool { UIApplication.shared.canOpenURL(url) }

    /// paquete: { identifier, name, publisher, tray_image (PNG 96 px en base64), stickers: [{ image_data (WebP 512 en base64), emojis }] }
    static func anadir(_ paquete: [String: Any], completar: @escaping (Bool, String?) -> Void) {
        guard let pegatinas = paquete["stickers"] as? [[String: Any]], (3...30).contains(pegatinas.count),
              let id = paquete["identifier"] as? String, !id.isEmpty, id.count <= 128,
              let nombre = paquete["name"] as? String, !nombre.isEmpty, nombre.count <= 128,
              let bandeja = paquete["tray_image"] as? String, !bandeja.isEmpty else {
            completar(false, "El paquete no tiene la forma que pide WhatsApp"); return
        }
        var limpio: [String: Any] = [
            "identifier": id, "name": nombre, "publisher": (paquete["publisher"] as? String) ?? "FBE",
            "tray_image": bandeja, "stickers": pegatinas.map { ["image_data": $0["image_data"] ?? "", "emojis": ($0["emojis"] as? [String]) ?? []] },
            "ios_app_store_link": (paquete["ios_app_store_link"] as? String) ?? "", "android_play_store_link": "",
        ]
        limpio["animated_sticker_pack"] = false
        guard let datos = try? JSONSerialization.data(withJSONObject: limpio) else { completar(false, "No se ha podido preparar"); return }
        DispatchQueue.main.async {
            guard hayWhatsApp else { completar(false, "No tienes WhatsApp en este iPhone"); return }
            UIPasteboard.general.setItems([[tipo: datos]], options: [.localOnly: true, .expirationDate: Date().addingTimeInterval(60)])
            UIApplication.shared.open(url, options: [:]) { ok in completar(ok, ok ? nil : "No se ha podido abrir WhatsApp") }
        }
    }
}
