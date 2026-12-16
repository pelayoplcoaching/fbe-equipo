import AppIntents
import AVFoundation
import LockedCameraCapture
import SwiftUI
import UIKit

/// (Nativas, 14/12/2026: 1) La cámara de FBE Equipo con el iPhone bloqueado: graba la serie a cámara lenta (120 o 240 fps,
/// lo que pida la app) y deja el vídeo en su carpeta de la sesión (sessionContentURL) con una nota al lado (cuándo, a qué
/// fotogramas y la serie que tocaba). Al abrir la app, los recoge (FbeAppPlugin.camaraBloqueada) y la web los une a su serie.
/// La extensión no puede subir nada ni leer los datos de la app: solo graba. No abre la app (desde iOS 26, hacerlo deja a
/// veces la cámara sin volver a abrirse): se sale como de la cámara del iPhone y los vídeos esperan a que se abra la app.
@main
struct FBECamaraExtension: LockedCameraCaptureExtension {
    var body: some LockedCameraCaptureExtensionScene {
        LockedCameraCaptureUIScene { sesion in
            CamaraBloqueada(sesion: sesion)
                .ignoresSafeArea()
        }
    }
}

struct CamaraBloqueada: UIViewControllerRepresentable {
    let sesion: LockedCameraCaptureSession

    func makeUIViewController(context: Context) -> GrabadoraVideo {
        let g = GrabadoraVideo()
        g.opciones.seguida = true
        g.opciones.carpeta = sesion.sessionContentURL
        g.opciones.fps = 240
        g.opciones.bloqueada = true
        g.opciones.maximo = 45
        // Lo que toca en la sesión (si la app lo ha puesto hace poco)
        Task { @MainActor [weak g] in
            if let g, let c = try? await GrabarSerieIntent.appContext, c.vigente {
                g.ponerTitulo([c.ejercicio, c.serie].compactMap { $0 }.joined(separator: " · "))
                if let fps = c.fps, fps >= 60 { g.opciones.fps = fps }
                g.contexto = c
            }
        }
        g.alTerminar = { [weak g] r in
            guard let r else { return }
            let c = g?.contexto
            NotaVideo(t: Date().timeIntervalSince1970, fps: r.fps, segundos: r.segundos, ancho: r.ancho, alto: r.alto,
                      marca: c?.marca, ejercicio: c?.ejercicio, serie: c?.serie,
                      ejercicioId: c?.ejercicioId, sesionEjercicioId: c?.sesionEjercicioId).guardar(junto: r.url)
        }
        return g
    }

    func updateUIViewController(_ uiViewController: GrabadoraVideo, context: Context) {}
}
