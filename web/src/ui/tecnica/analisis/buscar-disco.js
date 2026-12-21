// (21/12/2026, punto 18 de «claude/propuesta-alto-nivel-fable.md») Encontrar el disco solo en el primer fotograma del tramo, para no
// tener que tocarlo: la imagen reducida pasa por logica/disco.js. Si este dispositivo tiene el modelo de los puntos del cuerpo del
// iPhone, con ellos sabe por dónde tiene que estar la barra y no confunde el disco con la cabeza (el modelo de la web, que se
// descarga, no se pide para esto). Se carga solo al pedirlo. Nada sale del dispositivo.
import { buscarDisco, pistaDeLaBarra, cabezaDe } from '../../../logica/disco.js';
import { reglaDe } from '../../../logica/tecnica-auto.js';
import { abrirVideo, irA, leerGris } from './procesar.js';
import { crearDetector, hayPoseNativa } from './pose.js';

const LADO = 320;
// Devuelve { c: [x, y] (0 a 1), r (en píxeles del vídeo), t } o null
export async function discoEn({ src, t, ejercicio = null, demo = false }) {
  const { v, cerrar } = await abrirVideo(src);
  let det = null;
  try {
    await irA(v, t);
    const k = Math.min(1, LADO / Math.max(v.videoWidth, v.videoHeight)), w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k);
    const lienzo = document.createElement('canvas'); lienzo.width = w; lienzo.height = h;
    const gris = leerGris(v, lienzo.getContext('2d', { willReadFrequently: true }), w, h);
    let kp = null;
    if (!demo && hayPoseNativa()) {
      try { det = await crearDetector({ complejidad: 0 }); const p = await det.detectar(lienzo, t); kp = Array.isArray(p) ? p.map((q) => [q.x, q.y, q.visibility ?? 1]) : null; } catch { kp = null; }
    }
    const lim = {};
    // El tamaño que puede tener, por la persona: del hombro al tobillo hay unas tres veces un disco de 45 cm
    const de = (a, b) => (kp?.[a]?.[2] >= 0.4 ? kp[a] : kp?.[b]?.[2] >= 0.4 ? kp[b] : null), hom = de(11, 12), tob = de(27, 28);
    if (hom && tob) { const alto = Math.hypot((hom[0] - tob[0]) * w, (hom[1] - tob[1]) * h) / Math.max(w, h); if (alto > 0.2) { lim.min = Math.max(0.035, alto * 0.09); lim.max = Math.min(0.24, alto * 0.24); } }
    const d = buscarDisco(gris, w, h, { pista: kp ? pistaDeLaBarra(kp, reglaDe(ejercicio)?.clave) : null, evitar: kp ? cabezaDe(kp) : null, ...lim });
    return d ? { c: [d.x, d.y], r: Math.max(6, Math.round(d.r * Math.max(v.videoWidth, v.videoHeight))), t: Math.round(v.currentTime * 1000) / 1000 } : null;
  } finally { det?.cerrar(); cerrar(); }
}
