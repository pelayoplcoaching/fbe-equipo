// (IA del iPhone, 13/12/2026) «Pasar a texto» bajo una nota de voz recibida: el iPhone la escucha y la escribe, en el propio
// móvil (nada sale de él). El texto se queda guardado en este móvil (no en la base): la próxima vez sale ya escrito.
// Solo en la app de iPhone con el reconocimiento de voz sin internet (si no, no sale nada).
import { useEffect, useState } from 'preact/hooks';
import { Icono, useApp } from '../comunes.jsx';
import { estadoIA, pedirVoz, transcribir, extDeAudio } from '../../datos/ia-iphone.js';

const CLAVE = 'fbe-transcripciones';
const MAX = 300;
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch { return {}; } };
export const transcripcionDe = (id) => (id ? leer()[id]?.t || null : null);
function guardar(id, t) {
  try {
    const m = leer();
    m[id] = { t, f: Date.now() };
    const ids = Object.keys(m).sort((a, b) => (m[b].f || 0) - (m[a].f || 0));
    for (const x of ids.slice(MAX)) delete m[x];
    localStorage.setItem(CLAVE, JSON.stringify(m));
  } catch { /* (sin sitio: se queda solo en pantalla) */ }
}

export function TextoVoz({ id, mime, pedirUrl }) {
  const { aviso } = useApp();
  const [texto, setTexto] = useState(() => transcripcionDe(id));
  const [voz, setVoz] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { let vivo = true; estadoIA().then((e) => { if (vivo) setVoz(e.voz); }).catch(() => {}); return () => { vivo = false; }; }, []);
  if (texto) return <p class="peq voz-texto" lang="es"><span class="sr">Nota de voz pasada a texto: </span>{texto}</p>;
  if (!voz || voz === 'no' || (mime && !extDeAudio(mime))) return null;
  const pasar = async () => {
    let v = voz;
    if (v === 'permiso') { v = await pedirVoz(); setVoz(v); }
    if (v !== 'si') { aviso('Para pasar audios a texto, permite el reconocimiento de voz a FBE Equipo en Ajustes del iPhone', 'error'); return; }
    setOcupado(true);
    try {
      const url = await pedirUrl();
      const blob = await (await fetch(url)).blob();
      const r = await transcribir(blob, mime || blob.type);
      if (r.texto) { guardar(id, r.texto); setTexto(r.texto); } else aviso(r.motivo === 'formato' ? 'Este audio no se puede pasar a texto en el iPhone' : 'No se ha entendido el audio', 'error');
    } catch { aviso('No se ha podido descargar el audio. Prueba otra vez', 'error'); }
    setOcupado(false);
  };
  return (
    <button type="button" class="btn-texto mini voz-a-texto" onClick={pasar} disabled={ocupado} aria-busy={ocupado ? 'true' : undefined}>
      <Icono n="texto" /> {ocupado ? 'Pasando a texto…' : 'Pasar a texto'}
    </button>
  );
}
