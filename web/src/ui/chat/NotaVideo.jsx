// (1.0.10, F22; Pelayo, 21/12/2026: la quiere) La nota de vídeo del chat, como en Telegram: un vídeo de hasta un minuto que se
// graba y se ve en un círculo. Va como un vídeo más del chat (logica/chat.js, esNotaVideo): sube, se reenvía y se borra como
// los demás. Para la técnica de un ejercicio sigue estando el vídeo de técnica (lo dice al grabar).
//   · GrabarNotaVideo: la cámara (la de delante de entrada), el anillo con el tiempo, «Grabar» / «Parar» (al minuto, sola),
//     «Cambiar de cámara», y al parar, cómo se verá con «Repetir» y «Enviar». La cámara se suelta al parar, al cerrar y si falla.
//   · NotaVideoChat: en la burbuja, redonda. Se mueve sin sonido solo mientras está a la vista (y nada con «reducir
//     movimiento» o «ahorro de datos»); un toque la pone desde el principio con sonido y el anillo avanza; otro, la para.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icono, Capa, useAtraparFoco, useApp } from '../comunes.jsx';
import { useBarraDeNoche } from '../barra-color.js';
import { formatoVideo, errorCamara } from '../../logica/tecnica.js';
import { mmss } from '../../logica/notasVoz.js';
import { NOTA_VIDEO_MAX_SEG } from '../../logica/chat.js';
import { TextoVoz } from './TextoVoz.jsx';
import { haySubtitulos } from '../../datos/ia-iphone.js';

const sinMovimiento = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const ahorroDatos = () => typeof navigator !== 'undefined' && !!navigator.connection?.saveData;
export const puedeNotaVideo = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof globalThis.MediaRecorder === 'function'
  && !!formatoVideo((t) => globalThis.MediaRecorder.isTypeSupported?.(t));

function Anillo({ p, clase }) {
  return (
    <svg class={clase} viewBox="0 0 100 100" aria-hidden="true">
      <circle class="nv-anillo-fondo" cx="50" cy="50" r="48" pathLength="100" />
      <circle class="nv-anillo-p" cx="50" cy="50" r="48" pathLength="100" style={{ strokeDasharray: `${Math.max(0, Math.min(1, p)) * 100} 100` }} />
    </svg>
  );
}

export function GrabarNotaVideo(props) { return <Capa><Grabadora {...props} /></Capa>; }

function Grabadora({ alCerrar, alEnviar }) {
  const raiz = useRef(null);
  useAtraparFoco(raiz);
  useBarraDeNoche();
  const camara = useRef(null);
  const r = useRef({});
  const [frontal, setFrontal] = useState(true);
  const [abrir, setAbrir] = useState(0);
  const [estado, setEstado] = useState('abriendo'); // abriendo | lista | grabando | revisar | error
  const [error, setError] = useState(null);
  const [seg, setSeg] = useState(0);
  const [grabado, setGrabado] = useState(null); // { archivo, url, seg }
  const [conSonido, setConSonido] = useState(false);
  const fmt = useRef(formatoVideo((t) => globalThis.MediaRecorder?.isTypeSupported?.(t))).current;

  const soltar = () => {
    try { r.current.flujo?.getTracks().forEach((t) => t.stop()); } catch { /* */ }
    r.current.flujo = null;
    if (camara.current) camara.current.srcObject = null;
  };
  // La cámara: al entrar, al girarla y al repetir
  useEffect(() => {
    if (grabado) return undefined;
    let vivo = true;
    setEstado('abriendo'); setError(null);
    if (!navigator.mediaDevices?.getUserMedia || !fmt) { setError(errorCamara({ name: 'NoSoportado' })); setEstado('error'); return undefined; }
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: frontal ? 'user' : 'environment', width: { ideal: 480 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
      audio: { echoCancellation: true, noiseSuppression: true },
    }).then((f) => {
      if (!vivo) { f.getTracks().forEach((t) => t.stop()); return; }
      r.current.flujo = f;
      if (camara.current) { camara.current.srcObject = f; camara.current.play?.().catch(() => {}); }
      setEstado('lista');
    }).catch((e) => { if (vivo) { setError(errorCamara(e)); setEstado('error'); } });
    return () => { vivo = false; soltar(); };
  }, [frontal, abrir]);
  useEffect(() => () => {
    clearInterval(r.current.tic);
    try { if (r.current.grabador?.state === 'recording') { r.current.grabador.onstop = null; r.current.grabador.stop(); } } catch { /* */ }
    soltar();
    if (r.current.url) URL.revokeObjectURL(r.current.url);
  }, []);

  const parar = () => {
    clearInterval(r.current.tic);
    try { if (r.current.grabador?.state === 'recording') r.current.grabador.stop(); } catch { /* */ }
  };
  const empezar = () => {
    const f = r.current.flujo;
    if (!f || estado !== 'lista') return;
    const trozos = [];
    let g;
    try { g = new MediaRecorder(f, { mimeType: fmt.grabar, videoBitsPerSecond: 1200000, audioBitsPerSecond: 64000 }); }
    catch { try { g = new MediaRecorder(f, { mimeType: fmt.grabar }); } catch { setError(errorCamara({ name: 'NoSoportado' })); setEstado('error'); return; } }
    g.ondataavailable = (e) => { if (e.data?.size) trozos.push(e.data); };
    g.onstop = () => {
      clearInterval(r.current.tic);
      const s = Math.min(NOTA_VIDEO_MAX_SEG, Math.max(1, Math.round((Date.now() - r.current.t0) / 1000)));
      const blob = new Blob(trozos, { type: fmt.tipo });
      if (!blob.size) { setError('No se ha grabado nada. Vuelve a probar.'); setEstado('lista'); return; }
      const archivo = new File([blob], `nota-de-video.${fmt.ext}`, { type: fmt.tipo });
      const url = URL.createObjectURL(blob);
      r.current.url = url;
      soltar();
      setGrabado({ archivo, url, seg: s });
      setConSonido(false);
      setEstado('revisar');
    };
    r.current.grabador = g;
    r.current.t0 = Date.now();
    setSeg(0);
    g.start(1000);
    setEstado('grabando');
    r.current.tic = setInterval(() => {
      const s = (Date.now() - r.current.t0) / 1000;
      setSeg(s);
      if (s >= NOTA_VIDEO_MAX_SEG) parar();
    }, 200);
  };
  const repetir = () => {
    if (r.current.url) URL.revokeObjectURL(r.current.url);
    r.current.url = null;
    setGrabado(null); setSeg(0);
    setAbrir((x) => x + 1);
  };
  const enviar = () => { if (!grabado) return; r.current.url = null; alEnviar(grabado); };
  const cerrar = () => { parar(); alCerrar(); };
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') { e.preventDefault(); cerrar(); } };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, []);

  const p = estado === 'revisar' ? 1 : seg / NOTA_VIDEO_MAX_SEG;
  const grabando = estado === 'grabando';
  return (
    <div ref={raiz} class="nv-capa" role="dialog" aria-modal="true" aria-label="Nota de vídeo">
      <div class="nv-cab">
        <button type="button" class="btn btn-icono plano" aria-label="Cancelar la nota de vídeo" onClick={cerrar}><Icono n="cerrar" /></button>
        <strong>Nota de vídeo</strong>
        <span class={`num nv-tiempo ${grabando ? 'nv-grabando' : ''}`}>{mmss(Math.floor(estado === 'revisar' ? grabado?.seg || 0 : seg))} / {mmss(NOTA_VIDEO_MAX_SEG)}</span>
      </div>
      <div class={`nv-circulo ${grabando ? 'nv-grabando' : ''}`}>
        {estado === 'revisar' && grabado
          ? <video key={grabado.url} class="nv-video" src={grabado.url} playsInline autoPlay loop muted={!conSonido} />
          : <video ref={camara} class={`nv-video ${frontal ? 'nv-espejo' : ''}`} muted playsInline autoPlay />}
        <Anillo p={p} clase="nv-anillo" />
        {estado === 'abriendo' && <span class="nv-nota peq">Abriendo la cámara…</span>}
      </div>
      {error && <p class="nv-error peq" role="alert">{error}</p>}
      <p class="mini nv-ayuda" aria-live="polite">{grabando ? 'Grabando. Toca el botón para parar.' : estado === 'revisar' ? 'Así se verá en el chat.' : 'Hasta 1 minuto, en un círculo. Para la técnica de un ejercicio, mejor un vídeo de técnica.'}</p>
      <div class="nv-botones">
        {estado === 'revisar' ? (
          <>
            <button type="button" class="btn" onClick={repetir}><Icono n="reiniciar" /> Repetir</button>
            <button type="button" class="btn btn-icono plano" aria-pressed={conSonido ? 'true' : 'false'} aria-label={conSonido ? 'Sin sonido' : 'Con sonido'} onClick={() => setConSonido((x) => !x)}><Icono n="altavoz" /></button>
            <button type="button" class="btn btn-primario" onClick={enviar}><Icono n="enviar" /> Enviar</button>
          </>
        ) : (
          <>
            <button type="button" class="btn btn-icono plano" aria-label="Cambiar de cámara" disabled={estado !== 'lista'} onClick={() => setFrontal((x) => !x)}><Icono n="girar" /></button>
            <button type="button" class={`nv-grabar ${grabando ? 'nv-grabando' : ''}`} aria-label={grabando ? 'Parar' : 'Grabar'} disabled={estado !== 'lista' && !grabando} onClick={grabando ? parar : empezar}><span aria-hidden="true" /></button>
            <span class="nv-hueco" aria-hidden="true" />
          </>
        )}
      </div>
    </div>
  );
}

// En la burbuja
export function NotaVideoChat({ archivo, mio = false }) {
  const { api } = useApp();
  const v = useRef(null);
  const caja = useRef(null);
  const [url, setUrl] = useState(null);
  const [poster, setPoster] = useState(null);
  const [sonando, setSonando] = useState(false);
  const [p, setP] = useState(0);
  const [fallo, setFallo] = useState(false);
  const mudo = sinMovimiento() || ahorroDatos();
  useEffect(() => {
    let vivo = true;
    setUrl(null); setPoster(null); setFallo(false);
    if (archivo.poster_ruta) api.urlArchivo(archivo.poster_ruta).then((u) => vivo && setPoster(u)).catch(() => {});
    if (!ahorroDatos()) api.urlArchivo(archivo.ruta).then((u) => vivo && setUrl(u)).catch(() => vivo && setFallo(true));
    return () => { vivo = false; };
  }, [archivo.ruta, archivo.poster_ruta]);
  // Sin sonido y en bucle, solo mientras se ve (y no con «reducir movimiento»)
  useEffect(() => {
    const el = caja.current;
    if (!el || !url || mudo || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => {
      const vid = v.current;
      if (!vid || vid.dataset.sonando) return;
      if (e.isIntersecting) vid.play?.().catch(() => {}); else vid.pause?.();
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [url, mudo]);
  const cargarYTocar = async () => {
    if (!url) {
      try { const u = await api.urlArchivo(archivo.ruta); setUrl(u); setTimeout(tocar, 60); } catch { setFallo(true); }
      return;
    }
    tocar();
  };
  function tocar() {
    const el = v.current;
    if (!el) return;
    if (!el.dataset.sonando) {
      el.dataset.sonando = '1';
      el.loop = false; el.muted = false; el.currentTime = 0;
      el.play?.().catch(() => {});
      setSonando(true);
    } else {
      delete el.dataset.sonando;
      el.pause?.(); el.muted = true; el.loop = true;
      setSonando(false); setP(0);
    }
  }
  const acabar = () => {
    const el = v.current;
    if (!el) return;
    delete el.dataset.sonando;
    el.muted = true; el.loop = true; el.currentTime = 0;
    setSonando(false); setP(0);
    if (!mudo) el.play?.().catch(() => {});
  };
  const dur = archivo.duracion_seg || 0;
  return (
    <>
    <div ref={caja} class={`nvc-nota ${sonando ? 'sonando' : ''} ${fallo ? 'fallo' : ''}`}>
      <button type="button" class="nvc-boton" onClick={cargarYTocar}
        aria-label={sonando ? 'Parar la nota de vídeo' : `Reproducir la nota de vídeo${dur ? ` de ${mmss(dur)}` : ''} con sonido`}>
        {url
          ? <video ref={v} src={url} poster={poster || undefined} muted playsInline loop preload="metadata"
            onTimeUpdate={(e) => { if (sonando) setP(e.currentTarget.duration ? e.currentTarget.currentTime / e.currentTarget.duration : 0); }} onEnded={acabar} onError={() => setFallo(true)} />
          : poster ? <img src={poster} alt="" /> : <span class="nvc-vacio" aria-hidden="true" />}
        <Anillo p={sonando ? p : 0} clase="nvc-aro" />
        {!sonando && <span class="nvc-pie num" aria-hidden="true"><Icono n={fallo ? 'video' : 'altavoz'} />{dur ? mmss(dur) : null}</span>}
      </button>
    </div>
    {!mio && haySubtitulos() && <TextoVoz id={String(archivo.id || archivo.ruta)} esVideo pedirUrl={() => api.urlArchivo(archivo.ruta)} />}
    </>
  );
}
