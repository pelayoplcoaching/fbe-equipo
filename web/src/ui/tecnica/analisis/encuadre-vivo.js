// (19/12/2026, análisis automático, punto 1) El encuadre comprobado antes de grabar: mientras la cámara guiada está abierta
// (y durante la cuenta atrás, que es cuando uno se coloca), cada ~0,35 s la imagen reducida pasa por el modelo «lite» de los
// puntos del cuerpo (en este dispositivo) y logica/tecnica-auto.js dice si se te ve entero, si ocupas lo bastante y si
// estás como pide el ejercicio. Al empezar a grabar se para (para no quitarle fuerza a la grabación). Nada sale del móvil.
import { crearDetector, poseDisponible } from './pose.js';
import { revisarEncuadre, crearEstabilizador } from '../../../logica/tecnica-auto.js';

// (en la demo, solo con los puntos de prueba de las pruebas de punta a punta)
export const poseParaCamara = (demo = false) => (demo ? typeof globalThis.__fbePosePrueba === 'function' : poseDisponible(false));
export const CADA_MS = 350;

// video(): el <video> de la cámara; vista: 'lado' | 'frente' | '45'; alCambio(resultado). Devuelve con qué pararlo.
export function vigilarEncuadre({ video, vista = 'lado', demo = false, alCambio }) {
  let parado = false, det = null, t = null;
  const estable = crearEstabilizador(3);
  const lienzo = document.createElement('canvas');
  const ctx = lienzo.getContext('2d');
  (async () => {
    try { det = await crearDetector({ demo, complejidad: 0 }); } catch { return; }
    if (parado) { det.cerrar(); return; }
    const vuelta = async () => {
      if (parado) return;
      const v = video();
      if (v && v.readyState >= 2 && v.videoWidth && ctx) {
        const k = Math.min(1, 256 / v.videoWidth);
        lienzo.width = Math.round(v.videoWidth * k); lienzo.height = Math.round(v.videoHeight * k);
        try {
          ctx.drawImage(v, 0, 0, lienzo.width, lienzo.height);
          const kp = await det.detectar(lienzo, (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000);
          const puntos = Array.isArray(kp) ? kp.map((p) => [p.x, p.y, p.visibility ?? 1]) : null;
          if (!parado) alCambio(estable(revisarEncuadre(puntos, { vista, w: lienzo.width, h: lienzo.height })));
        } catch { /* un fotograma que no se ha podido leer: el siguiente */ }
      }
      if (!parado) t = setTimeout(vuelta, CADA_MS);
    };
    vuelta();
  })();
  return () => { parado = true; clearTimeout(t); det?.cerrar(); det = null; };
}
