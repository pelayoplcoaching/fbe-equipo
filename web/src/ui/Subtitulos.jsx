// (iPhone 1.0.12, 21/12/2026, punto 7 de «claude/propuesta-alto-nivel-fable.md») Los subtítulos de los vídeos en los que te habla
// tu coach: al tocar «Subtítulos», el propio iPhone los hace (el reconocimiento de voz de Apple; el vídeo no va a ningún
// sitio) y salen en el vídeo, también a pantalla completa. Se quedan guardados en este móvil (los 40 últimos vídeos).
// Solo en la app de iPhone desde la 1.0.12: si no, no sale nada.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Icono, useApp } from './comunes.jsx';
import { estadoIA, pedirVoz, subtitular, haySubtitulos } from '../datos/ia-iphone.js';
import { frasesDe, guardarFrases, abrirFrases, vtt } from '../logica/frases-voz.js';

const CLAVE = 'fbe-subtitulos', MAX = 40; // (al salir los borra olvidarTextosVoz, de chat/voz-textos.js)
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch { return {}; } };
function guardar(id, frases) {
  try {
    const m = leer();
    m[id] = { p: guardarFrases(frases), f: Date.now() };
    for (const k of Object.keys(m).sort((a, b) => (m[b].f || 0) - (m[a].f || 0)).slice(MAX)) delete m[k];
    localStorage.setItem(CLAVE, JSON.stringify(m));
  } catch { /* (sin sitio: valen mientras se ve) */ }
}

// video: () => el <video>. id: el del archivo. url: su enlace
export function Subtitulos({ id, url, video }) {
  const { aviso } = useApp();
  const [frases, setFrases] = useState(() => abrirFrases(leer()[id]?.p));
  const [puestos, setPuestos] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const pista = useMemo(() => (frases.length ? URL.createObjectURL(new Blob([vtt(frases)], { type: 'text/vtt' })) : null), [frases]);
  useEffect(() => () => { if (pista) URL.revokeObjectURL(pista); }, [pista]);
  useEffect(() => {
    const v = video();
    if (!v || !pista || !puestos) return undefined;
    const t = Object.assign(document.createElement('track'), { kind: 'captions', srclang: 'es', label: 'Español', src: pista, default: true });
    v.appendChild(t);
    try { t.track.mode = 'showing'; } catch { /* */ }
    return () => { try { t.track.mode = 'disabled'; } catch { /* */ } t.remove(); };
  }, [pista, puestos]);
  if (!id || !url || !haySubtitulos()) return null;
  const alternar = async () => {
    if (puestos) { setPuestos(false); return; }
    if (frases.length) { setPuestos(true); return; }
    let { voz } = await estadoIA();
    if (voz === 'permiso') voz = await pedirVoz();
    if (voz !== 'si') { aviso(voz === 'no' ? 'Este iPhone no puede hacer los subtítulos sin internet' : 'Para los subtítulos, permite el reconocimiento de voz a FBE Equipo en Ajustes del iPhone', 'error'); return; }
    setOcupado(true);
    const r = await subtitular(url);
    setOcupado(false);
    const fs = frasesDe(r.trozos, { palabras: 10 });
    if (!fs.length) { aviso(r.motivo === 'red' ? 'No se ha podido descargar el vídeo. Prueba otra vez' : 'No se ha entendido la voz de este vídeo', 'error'); return; }
    guardar(id, fs); setFrases(fs); setPuestos(true);
  };
  return (
    <button type="button" class="btn btn-peq" aria-pressed={puestos ? 'true' : 'false'} disabled={ocupado} aria-busy={ocupado ? 'true' : undefined} onClick={alternar}>
      <Icono n="texto" /> {ocupado ? 'Haciendo los subtítulos…' : puestos ? 'Quitar los subtítulos' : 'Subtítulos'}
    </button>
  );
}
