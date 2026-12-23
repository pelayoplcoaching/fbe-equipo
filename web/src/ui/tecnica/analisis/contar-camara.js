// (21/12/2026, punto 13 de «claude/propuesta-alto-nivel-fable.md») Contar las repeticiones mientras se graba con la cámara guiada: cada
// ~0,1 s (o lo que tarde el modelo), la imagen reducida pasa por el modelo de los puntos del cuerpo de este dispositivo (en el
// iPhone, el suyo) y logica/contar-vivo.js cuenta. Nada sale del móvil ni se guarda. Se carga solo al ir a grabar contando.
import { crearDetector } from './pose.js';
import { crearContador } from '../../../logica/contar-vivo.js';

const CADA_MS = 100;
// video(): el <video> de la cámara; alContar(n) cuando cambia. Devuelve { acabar(segundos) → { n, reps, recorte } }
export function contarMientras({ video, ejercicio = null, demo = false, alContar }) {
  let parado = false, det = null, t = null, n = 0;
  const inicio = performance.now();
  // (23/12/2026, Pelayo: «también puedes activar todo») con el modo experimental en todos los ejercicios: en 516 series reales mejora
  // 45 y no empeora ninguna (validacion-camara/INFORME.md, 0 bis.8). Los otros tres ajustes, que sí estropean alguna, apagados
  const contador = crearContador({ ejercicio, experimental: true });
  const lienzo = document.createElement('canvas');
  const ctx = lienzo.getContext('2d');
  (async () => {
    try { det = await crearDetector({ demo, complejidad: 0 }); } catch { return; }
    if (parado) { det.cerrar(); return; }
    const vuelta = async () => {
      if (parado) return;
      const v = video(), t0 = performance.now();
      if (v && v.readyState >= 2 && v.videoWidth && ctx) {
        const k = Math.min(1, 256 / Math.max(v.videoWidth, v.videoHeight));
        lienzo.width = Math.round(v.videoWidth * k); lienzo.height = Math.round(v.videoHeight * k);
        try {
          ctx.drawImage(v, 0, 0, lienzo.width, lienzo.height);
          const s = (t0 - inicio) / 1000;
          const kp = await det.detectar(lienzo, s);
          if (!parado) {
            const r = contador.poner(s, Array.isArray(kp) ? kp.map((p) => [p.x, p.y, p.visibility ?? 1]) : null);
            if (r.n !== n) { n = r.n; alContar?.(n); }
          }
        } catch { /* un fotograma que no se ha podido leer: el siguiente */ }
      }
      if (!parado) t = setTimeout(vuelta, Math.max(10, CADA_MS - (performance.now() - t0)));
    };
    vuelta();
  })();
  return { acabar(segundos) { parado = true; clearTimeout(t); det?.cerrar(); det = null; return contador.acabar(segundos); } };
}
