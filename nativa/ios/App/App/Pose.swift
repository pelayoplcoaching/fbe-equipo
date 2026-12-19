import CoreGraphics
import Foundation
import UIKit
import Vision

/// (19/12/2026, análisis automático de los vídeos, punto 2) Los puntos del cuerpo con el modelo del propio iPhone (Vision,
/// VNDetectHumanBodyPoseRequest): más rápido y preciso que el de la web y sin descargar nada. La web le pasa cada fotograma
/// reducido (el mismo que daría al modelo de la web) y recibe los 33 puntos en el orden de MediaPipe Pose, que es el que usa
/// logica/tecnica-auto.js. Vision da 19 articulaciones: las que MediaPipe tiene y Vision no (los talones, las puntas de los
/// pies, la boca, las manos) salen con visibilidad 0 y la web las da por no vistas (así, «talones apoyados» no se juzga).
/// La imagen se analiza en el propio iPhone y no se guarda.
enum PoseNativa {
    /// Cada articulación de Vision y su índice en MediaPipe Pose (izquierda y derecha son las de la persona en los dos)
    static let mapa: [(VNHumanBodyPoseObservation.JointName, Int)] = [
        (.nose, 0), (.leftEye, 2), (.rightEye, 5), (.leftEar, 7), (.rightEar, 8),
        (.leftShoulder, 11), (.rightShoulder, 12), (.leftElbow, 13), (.rightElbow, 14),
        (.leftWrist, 15), (.rightWrist, 16), (.leftHip, 23), (.rightHip, 24),
        (.leftKnee, 25), (.rightKnee, 26), (.leftAnkle, 27), (.rightAnkle, 28),
    ]

    /// Los 33 puntos [x, y, visibilidad] (x e y de 0 a 1, desde arriba a la izquierda), o nil si no hay nadie
    static func puntos(de imagen: CGImage) -> [[Double]]? {
        let peticion = VNDetectHumanBodyPoseRequest()
        let manejador = VNImageRequestHandler(cgImage: imagen, orientation: .up, options: [:])
        do { try manejador.perform([peticion]) } catch { return nil }
        // Si salen varias personas, la que más sitio ocupa (quien hace la serie suele ser quien está más cerca)
        guard let obs = (peticion.results ?? []).max(by: { area($0) < area($1) }),
              let todos = try? obs.recognizedPoints(.all) else { return nil }
        var salida = Array(repeating: [0.5, 0.5, 0.0], count: 33)
        var vistos = 0
        for (nombre, i) in mapa {
            guard let p = todos[nombre], p.confidence > 0 else { continue }
            // Vision cuenta la y desde abajo; la web, desde arriba
            salida[i] = [redondear(Double(p.location.x)), redondear(1 - Double(p.location.y)), redondear(Double(p.confidence), 100)]
            if p.confidence >= 0.3 { vistos += 1 }
        }
        return vistos >= 4 ? salida : nil
    }

    /// El sitio que ocupa una persona en la imagen (el rectángulo de sus puntos reconocidos)
    private static func area(_ o: VNHumanBodyPoseObservation) -> Double {
        guard let ps = try? o.recognizedPoints(.all).values.filter({ $0.confidence >= 0.3 }), ps.count >= 2 else { return 0 }
        let xs = ps.map { Double($0.location.x) }, ys = ps.map { Double($0.location.y) }
        return ((xs.max() ?? 0) - (xs.min() ?? 0)) * ((ys.max() ?? 0) - (ys.min() ?? 0))
    }

    private static func redondear(_ v: Double, _ f: Double = 10000) -> Double { (min(1, max(0, v)) * f).rounded() / f }

    /// La imagen que manda la web (JPEG en base64, como mucho unos 2 MB: es un fotograma reducido)
    static func imagen(base64: String) -> CGImage? {
        guard base64.count <= 2_800_000, let d = Data(base64Encoded: base64), let img = UIImage(data: d) else { return nil }
        return img.cgImage
    }
}
