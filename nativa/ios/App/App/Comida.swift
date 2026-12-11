import UIKit
import Vision
import VisionKit
#if canImport(FoundationModels)
import FoundationModels
#endif

/// (Mejoras nativas, 11/12/2026) Lo del iPhone para apuntar la comida (ui/atleta/Productos.jsx):
///   · Escáner del código de barras con el de Apple (VisionKit), más rápido y fiable que el de la web.
///   · Leer la etiqueta de un envase: el escáner de documentos de Apple recorta la foto y Vision lee el texto en el propio
///     iPhone (no sale de él). Devuelve las líneas; los números los saca la web (logica/etiqueta.js).
///   · Entender lo que has comido dicho con tus palabras («200 g de pollo con arroz y un plátano»), con el modelo de
///     Apple Intelligence que va dentro del iPhone (iOS 26, iPhone 15 Pro o posterior, con Apple Intelligence activado):
///     devuelve cada alimento con sus gramos aproximados; la web los busca en los alimentos básicos y el atleta lo revisa.
enum ComidaNativa {

    // MARK: código de barras

    @MainActor
    static var escanerDisponible: Bool {
        if #available(iOS 16.0, *) { return DataScannerViewController.isSupported && DataScannerViewController.isAvailable }
        return false
    }

    /// Abre el escáner encima de todo; `listo` recibe el código, o nil si se cancela
    @MainActor
    static func escanearCodigo(desde vc: UIViewController, listo: @escaping (String?) -> Void) {
        guard #available(iOS 16.0, *) else { listo(nil); return }
        guard escanerDisponible else { listo(nil); return }
        let escaner = DataScannerViewController(recognizedDataTypes: [.barcode(symbologies: [.ean13, .ean8, .upce])],
                                                qualityLevel: .balanced, recognizesMultipleItems: false,
                                                isHighFrameRateTrackingEnabled: false, isHighlightingEnabled: true)
        let control = ControlEscaner(listo: listo)
        escaner.delegate = control
        let nav = UINavigationController(rootViewController: escaner)
        escaner.navigationItem.title = "Escanea el código"
        escaner.navigationItem.leftBarButtonItem = UIBarButtonItem(systemItem: .cancel, primaryAction: UIAction { _ in control.terminar(nil) })
        nav.modalPresentationStyle = .fullScreen
        control.nav = nav
        objc_setAssociatedObject(nav, &claveControl, control, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
        vc.present(nav, animated: true) { try? escaner.startScanning() }
    }

    // MARK: la etiqueta

    @MainActor
    static var documentosDisponible: Bool { VNDocumentCameraViewController.isSupported }

    /// Abre el escáner de documentos; `listo` recibe las líneas leídas (de arriba abajo), o nil si se cancela
    @MainActor
    static func leerEtiqueta(desde vc: UIViewController, listo: @escaping ([String]?) -> Void) {
        guard documentosDisponible else { listo(nil); return }
        let camara = VNDocumentCameraViewController()
        let control = ControlDocumento(listo: listo)
        camara.delegate = control
        objc_setAssociatedObject(camara, &claveControl, control, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
        vc.present(camara, animated: true)
    }

    /// El texto de una imagen, en líneas de arriba abajo (español e inglés), en el propio iPhone
    static func lineas(de imagen: CGImage, listo: @escaping ([String]) -> Void) {
        let peticion = VNRecognizeTextRequest { p, _ in
            let obs = (p.results as? [VNRecognizedTextObservation]) ?? []
            // (de arriba abajo y, en la misma altura, de izquierda a derecha: así una fila de la tabla queda junta)
            let orden = obs.sorted { a, b in
                abs(a.boundingBox.midY - b.boundingBox.midY) > 0.012 ? a.boundingBox.midY > b.boundingBox.midY : a.boundingBox.minX < b.boundingBox.minX
            }
            var filas: [String] = []
            var ultimaY: CGFloat? = nil
            for o in orden {
                guard let t = o.topCandidates(1).first?.string else { continue }
                if let y = ultimaY, abs(y - o.boundingBox.midY) <= 0.012, !filas.isEmpty { filas[filas.count - 1] += "  " + t }
                else { filas.append(t) }
                ultimaY = o.boundingBox.midY
            }
            listo(filas)
        }
        peticion.recognitionLevel = .accurate
        peticion.recognitionLanguages = ["es-ES", "en-US"]
        peticion.usesLanguageCorrection = true
        DispatchQueue.global(qos: .userInitiated).async {
            do { try VNImageRequestHandler(cgImage: imagen, options: [:]).perform([peticion]) } catch { listo([]) }
        }
    }

    // MARK: con tus palabras (Apple Intelligence)

    /// "si", "no" (iPhone o iOS sin el modelo), "apagado" (Apple Intelligence sin activar) o "preparando" (se está bajando)
    static func estadoIA() -> String {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            switch SystemLanguageModel.default.availability {
            case .available: return "si"
            case .unavailable(.appleIntelligenceNotEnabled): return "apagado"
            case .unavailable(.modelNotReady): return "preparando"
            default: return "no"
            }
        }
        #endif
        return "no"
    }

    /// [{nombre, gramos}] de lo dicho, o nil si no se puede. El modelo contesta una línea por alimento, «nombre | gramos»
    static func entender(_ texto: String) async -> [[String: Any]]? {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            guard case .available = SystemLanguageModel.default.availability else { return nil }
            let sesion = LanguageModelSession(instructions: """
                Eres un ayudante que apunta comidas. Del texto del usuario, saca cada alimento que dice haber comido. \
                Contesta solo con una línea por alimento, con este formato exacto: nombre | gramos. El nombre, corto, en \
                español y en singular (por ejemplo «pechuga de pollo», «arroz blanco cocido», «plátano»). Los gramos, un \
                número entero: si dice los gramos, esos; si dice una cantidad casera (una pieza, un plato, una taza, una \
                cucharada), los gramos aproximados de esa cantidad. No inventes alimentos que no diga. Nada más.
                """)
            do {
                let r = try await sesion.respond(to: String(texto.prefix(400)))
                return Self.leerLineas(r.content)
            } catch { return nil }
        }
        #endif
        return nil
    }

    /// «pechuga de pollo | 200» → ["nombre": "pechuga de pollo", "gramos": 200] (lo que no tenga esa forma, fuera)
    static func leerLineas(_ t: String) -> [[String: Any]] {
        var salida: [[String: Any]] = []
        for linea in t.split(whereSeparator: \.isNewline) {
            let partes = linea.split(separator: "|", maxSplits: 1).map { $0.trimmingCharacters(in: .whitespaces.union(CharacterSet(charactersIn: "-•*·«»\""))) }
            guard partes.count == 2, !partes[0].isEmpty else { continue }
            let cifras = partes[1].prefix { $0.isNumber }
            guard let g = Int(cifras), g > 0, g <= 3000 else { continue }
            salida.append(["nombre": String(partes[0].prefix(60)), "gramos": g])
            if salida.count >= 12 { break }
        }
        return salida
    }
}

/// (el escáner guarda su delegado mientras está abierto)
private var claveControl = 0

@available(iOS 16.0, *)
@MainActor
private final class ControlEscaner: NSObject, DataScannerViewControllerDelegate {
    let listo: (String?) -> Void
    weak var nav: UINavigationController?
    private var hecho = false
    init(listo: @escaping (String?) -> Void) { self.listo = listo }

    func terminar(_ codigo: String?) {
        guard !hecho else { return }
        hecho = true
        let l = listo
        if let n = nav { n.dismiss(animated: true) { l(codigo) } } else { l(codigo) }
    }
    func dataScanner(_ dataScanner: DataScannerViewController, didAdd addedItems: [RecognizedItem], allItems: [RecognizedItem]) {
        for item in addedItems {
            if case .barcode(let b) = item, let v = b.payloadStringValue, v.count >= 8 {
                UINotificationFeedbackGenerator().notificationOccurred(.success)
                dataScanner.stopScanning()
                terminar(v)
                return
            }
        }
    }
    func dataScanner(_ dataScanner: DataScannerViewController, becameUnavailableWithError error: DataScannerViewController.ScanningUnavailable) {
        terminar(nil)
    }
}

@MainActor
private final class ControlDocumento: NSObject, VNDocumentCameraViewControllerDelegate {
    let listo: ([String]?) -> Void
    init(listo: @escaping ([String]?) -> Void) { self.listo = listo }

    func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFinishWith scan: VNDocumentCameraScan) {
        let l = listo
        guard scan.pageCount > 0, let img = scan.imageOfPage(at: 0).cgImage else { controller.dismiss(animated: true) { l([]) }; return }
        controller.dismiss(animated: true) { ComidaNativa.lineas(de: img) { filas in DispatchQueue.main.async { l(filas) } } }
    }
    func documentCameraViewControllerDidCancel(_ controller: VNDocumentCameraViewController) {
        let l = listo
        controller.dismiss(animated: true) { l(nil) }
    }
    func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFailWithError error: Error) {
        let l = listo
        controller.dismiss(animated: true) { l([]) }
    }
}
