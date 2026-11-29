// El sonido del aullido (v0.305): un MP3 corto hecho por nosotros (sonidos/aullido.mp3), sin grabaciones de nadie. Va
// aparte del arranque: lo piden la escena del aullido (ui/aullido-escena.js) y Ajustes, al encender «Aullido al abrir».
import { contexto, salida } from './sonido.js';
import { enSilencio, volumenDe } from '../logica/sonido.js';
import { leerAjustes } from './ajustes.js';
import { pluginNativo } from './nativo.js';

const SONIDO = 'sonidos/aullido.mp3';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// El sonido, listo para sonar: { c, bufer, destino, volumen }, o null si el navegador no deja sonar sin un toque (iPhone),
// si es el horario sin sonidos o si algo falla.
export async function prepararVoz({ comprobarSilencio = true } = {}) {
  const a = leerAjustes();
  if (comprobarSilencio && enSilencio(a)) return null;
  // (app de iPhone) dentro de la app suena con el audio nativo, que no espera al primer toque como la web; mezclado con la
  // música y respetando el modo silencio (como «ambient» en la web)
  const A = pluginNativo('NativeAudio');
  if (A) {
    try { await A.configure?.({ focus: false, background: false, ignoreSilent: false }); } catch { /* como venga */ }
    try { await A.preload({ assetId: 'aullido', assetPath: `public/${SONIDO}`, audioChannelNum: 1, isUrl: false }); } catch { /* ya estaba cargado */ }
    return { nativo: A, volumen: volumenDe(a, 'avisos') };
  }
  const c = contexto();
  if (!c) return null;
  if (c.state !== 'running') {
    await Promise.race([c.resume().catch(() => {}), espera(300)]);
    if (c.state !== 'running') return null;
  }
  const r = await fetch(SONIDO);
  if (!r.ok) return null;
  const datos = await r.arrayBuffer();
  const bufer = await new Promise((ok, ko) => { const p = c.decodeAudioData(datos, ok, ko); if (p && p.catch) p.catch(ko); });
  return { c, bufer, destino: salida(c), volumen: volumenDe(a, 'avisos') };
}

// Suena dentro de «tras» segundos; devuelve cómo callarlo (con un fundido corto, sin chasquido)
export function sonar(voz, tras) {
  if (voz.nativo) {
    const A = voz.nativo;
    let parado = false;
    const t = setTimeout(() => { if (parado) return; try { A.setVolume?.({ assetId: 'aullido', volume: 0.8 * voz.volumen }); A.play({ assetId: 'aullido' }); } catch { /* sin sonido */ } }, Math.max(0, tras * 1000));
    return () => { parado = true; clearTimeout(t); try { A.stop({ assetId: 'aullido' }); } catch { /* ya acabó */ } };
  }
  const { c, bufer, destino, volumen } = voz;
  const s = c.createBufferSource(); s.buffer = bufer;
  const g = c.createGain(); g.gain.value = 0.8 * volumen;
  s.connect(g); g.connect(destino);
  const lat = Number(c.outputLatency || c.baseLatency || 0) || 0;
  s.start(c.currentTime + Math.max(0, tras - lat));
  return () => { try { const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.08); s.stop(t + 0.1); } catch { /* ya acabó */ } };
}

// Para oírlo en Ajustes al encender «Aullido al abrir» (Ajustes prepara el audio con el toque)
export function sonarAullido() {
  prepararVoz({ comprobarSilencio: false }).then((v) => { if (v) sonar(v, 0.05); }).catch(() => {});
}

