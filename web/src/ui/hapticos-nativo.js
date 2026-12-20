// (app de iPhone) La vibración de verdad del iPhone, dentro de la app (plugin Haptics de Capacitor; en la web, Safari no
// deja vibrar). Los mismos patrones de ui/hapticos.js: cada pulso, un golpe más o menos fuerte según lo que dura (y la
// «Intensidad del tacto»); el récord y los anillos, con el aviso de éxito del sistema; el error, con el suyo.
import { pluginNativo } from './nativo.js';
import { PATRONES } from './hapticos.js';

const ESTILOS = ['LIGHT', 'MEDIUM', 'HEAVY'];
export const fuerza = (ms, intensidad = 'normal') => Math.max(0, Math.min(2, (ms <= 10 ? 0 : ms <= 20 ? 1 : 2) + (intensidad === 'suave' ? -1 : intensidad === 'marcado' ? 1 : 0)));

// Los golpes de un patrón: [[ms desde el principio, estilo]] (lo que se prueba sin iPhone)
export function golpes(patron, intensidad = 'normal') {
  const lista = Array.isArray(patron) ? patron : [Number(patron) || PATRONES.toque];
  const g = [];
  let t = 0;
  lista.forEach((ms, i) => { if (i % 2 === 0) g.push([t, ESTILOS[fuerza(ms, intensidad)]]); t += Math.max(0, Number(ms) || 0); });
  return g;
}

// (App Store, 15/12/2026) Las vibraciones del juego dibujadas para el motor de vibración del iPhone (Core Haptics, plugin
// FbeApp: hapticoPatron). Cada una, una lista de toques { t (s), i (intensidad), s (nitidez) } y zumbidos (con d, su
// duración, y si acaso su curva de intensidad). Clic fino en la estrella, golpe sordo al caer, zumbido que crece cuesta
// abajo, sacudida al tropezar y redoble en la meta. Sin ese motor (compilaciones de antes), los de siempre.
export const RICOS = {
  'tv-estrella': [{ t: 0, i: 0.45, s: 0.95 }],
  'tv-dorada': [{ t: 0, i: 0.6, s: 1 }, { t: 0.07, i: 0.5, s: 1 }, { t: 0.14, i: 0.8, s: 1 }],
  'tv-salto': [{ t: 0, i: 0.35, s: 0.55 }],
  'tv-doble': [{ t: 0, i: 0.35, s: 0.55 }, { t: 0.06, i: 0.5, s: 0.7 }],
  'tv-cae': [{ t: 0, i: 0.42, s: 0.08 }],
  'tv-roce': [{ t: 0, i: 0.6, s: 0.85 }, { t: 0.03, i: 0.3, s: 0.3, d: 0.12 }],
  'tv-tropiezo': [{ t: 0, i: 1, s: 0.2 }, { t: 0.02, i: 0.6, s: 0.1, d: 0.2, curva: [[0, 1], [0.2, 0]] }],
  'tv-combo': [{ t: 0, i: 0.5, s: 0.6 }, { t: 0.08, i: 0.65, s: 0.7 }, { t: 0.16, i: 0.85, s: 0.85 }],
  'tv-cuesta': [{ t: 0, i: 0.5, s: 0.25, d: 0.7, curva: [[0, 0.2], [0.55, 1], [0.7, 0]] }],
  'tv-prepara': [{ t: 0, i: 0.7, s: 0.5 }, { t: 0.18, i: 0.7, s: 0.5 }, { t: 0.36, i: 0.9, s: 0.6, d: 0.18 }],
  'tv-meta': [0, 0.07, 0.14, 0.21, 0.28].map((t, k) => ({ t, i: 0.5 + k * 0.1, s: 0.5 + k * 0.1 })).concat([{ t: 0.4, i: 1, s: 0.3, d: 0.25, curva: [[0, 1], [0.25, 0]] }]),
  // (mensajes con la app oficial) el chat: enviar es un clic seco; llegar, dos roces que bajan; reaccionar, un toque con su
  // rebote; borrar, un golpe sordo; el tic de los diez últimos segundos de una nota; y el final de escucharla, una caricia
  'chat-enviar': [{ t: 0, i: 0.55, s: 0.9 }],
  'chat-llega': [{ t: 0, i: 0.32, s: 0.4 }, { t: 0.09, i: 0.22, s: 0.3 }],
  'chat-reaccion': [{ t: 0, i: 0.5, s: 0.75 }, { t: 0.06, i: 0.3, s: 0.6 }],
  'chat-borrar': [{ t: 0, i: 0.7, s: 0.1 }],
  'chat-tic': [{ t: 0, i: 0.3, s: 1 }],
  'chat-fin-nota': [{ t: 0, i: 0.25, s: 0.2, d: 0.08 }],
};
const FUERZA = { suave: 0.6, normal: 1, marcado: 1.6 };

export function vibrarNativo(patron, intensidad = 'normal', H = pluginNativo('Haptics'), nombre = null) {
  const F = nombre && RICOS[nombre] ? pluginNativo('FbeApp') : null;
  if (F?.hapticoPatron) { Promise.resolve(F.hapticoPatron({ eventos: RICOS[nombre], fuerza: FUERZA[intensidad] ?? 1 })).catch(() => {}); return true; }
  // (los que solo existen con ese motor no tienen patrón de golpes)
  if (nombre && PATRONES[nombre] == null) return false;
  if (!H) return false;
  try {
    if (patron === PATRONES.error) { H.notification({ type: 'ERROR' }); return true; }
    if (patron === PATRONES.record || patron === PATRONES.anillo) { H.notification({ type: 'SUCCESS' }); return true; }
    for (const [t, style] of golpes(patron, intensidad)) {
      const uno = () => { try { H.impact({ style }); } catch { /* sin vibrar */ } };
      if (t > 0) setTimeout(uno, t); else uno();
    }
    return true;
  } catch { return false; }
}
