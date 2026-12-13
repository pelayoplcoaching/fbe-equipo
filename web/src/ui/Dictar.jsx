// (054) Dictar en vez de escribir: un botón que escucha con el reconocimiento de voz del navegador (en el iPhone, el de Safari;
// en Android, el de Chrome) y va pasando el texto a quien lo pide. Si el navegador no lo tiene, el botón no sale.
// Nada se graba ni se guarda: el texto reconocido va al campo como si se hubiera tecleado.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icono, useApp } from './comunes.jsx';
import { pluginNativo } from './nativo.js';

const Reconocedor = () => (typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null);
// (IA del iPhone, 13/12/2026) en la app de iPhone, el dictado del propio iPhone (sin internet: datos/ia-iphone.js)
const enElIphone = () => !!pluginNativo('FbeApp')?.vozEscuchar;
export const hayDictado = () => enElIphone() || !!Reconocedor();

export function Dictar({ alTexto, etiqueta = 'Dictar', idioma = 'es-ES', clase = '' }) {
  const { aviso } = useApp();
  const [escuchando, setEscuchando] = useState(false);
  const rec = useRef(null);
  useEffect(() => () => { try { rec.current?.abort(); } catch { /* nada */ } }, []);
  if (!hayDictado()) return null;
  const parar = () => { try { rec.current?.stop(); } catch { /* nada */ } if (enElIphone()) import('../datos/ia-iphone.js').then((m) => m.pararEscucha()).catch(() => {}); setEscuchando(false); };
  const empezar = async () => {
    const ia = enElIphone() ? await import('../datos/ia-iphone.js') : null;
    let voz = ia ? (await ia.estadoIA()).voz : 'no';
    if (ia && voz === 'no' && !Reconocedor()) { aviso('El dictado no está disponible en este iPhone', 'error'); return; }
    if (ia && voz !== 'no') {
      if (voz === 'permiso') voz = await ia.pedirVoz();
      if (voz !== 'si') { aviso('Para dictar, permite el micrófono y el reconocimiento de voz a FBE Equipo en Ajustes del iPhone', 'error'); return; }
      setEscuchando(true);
      const r = await ia.escuchar({ maxSeg: 30 });
      setEscuchando(false);
      if (r.texto) alTexto(r.texto.charAt(0).toUpperCase() + r.texto.slice(1));
      else if (r.motivo !== 'otra') aviso('No se ha entendido: prueba otra vez o escríbelo', 'error');
      return;
    }
    const R = Reconocedor();
    if (!R) return;
    try {
      const r = new R();
      r.lang = idioma; r.interimResults = false; r.continuous = false; r.maxAlternatives = 1;
      r.onresult = (ev) => {
        const t = Array.from(ev.results).map((x) => x[0]?.transcript || '').join(' ').replace(/\s+/g, ' ').trim();
        if (t) alTexto(t.charAt(0).toUpperCase() + t.slice(1));
      };
      r.onerror = (ev) => { setEscuchando(false); if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') aviso('Para dictar, permite el micrófono a la app en los ajustes del navegador', 'error'); else if (ev.error !== 'aborted' && ev.error !== 'no-speech') aviso('No se ha entendido: prueba otra vez o escríbelo', 'error'); };
      r.onend = () => setEscuchando(false);
      rec.current = r;
      r.start();
      setEscuchando(true);
    } catch { setEscuchando(false); aviso('El dictado no está disponible en este navegador', 'error'); }
  };
  return (
    <button type="button" class={`btn btn-peq dictar ${escuchando ? 'escuchando' : ''} ${clase}`} aria-pressed={escuchando ? 'true' : 'false'} aria-label={escuchando ? 'Parar el dictado' : etiqueta}
      onClick={() => (escuchando ? parar() : empezar())}>
      <Icono n="micro" /> {escuchando ? 'Escuchando…' : etiqueta}
    </button>
  );
}
