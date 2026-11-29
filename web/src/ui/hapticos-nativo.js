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

export function vibrarNativo(patron, intensidad = 'normal', H = pluginNativo('Haptics')) {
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
