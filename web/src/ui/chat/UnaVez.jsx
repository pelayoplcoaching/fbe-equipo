// (156, W14) Fotos y vídeos de «ver una vez» (doc del proyecto «claude/propuesta-whatsapp-pegatinas.md»):
//   · en el chat, en vez de la foto, una píldora: quien lo recibe la toca para verla (una vez); quien lo manda ve si ya se ha
//     abierto. No se reenvía ni se edita (logica/chat.js y logica/mensajes.js).
//   · el visor: la imagen o el vídeo, de la memoria (api.abrirUnaVez lo descarga sin caché y lo borra al momento), sin
//     guardar, compartir ni reenviar, y sin el menú de mantener pulsado. Al cerrarlo, se va.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Capa, Icono, useApp, useAtraparFoco } from '../comunes.jsx';
import { useBarraDeNoche } from '../barra-color.js';
import { estadoUnaVez } from '../../logica/mensajes.js';

const TEXTOS = {
  cerrada: (video, mio) => (mio ? 'Sin abrir' : `Toca para ${video ? 'verlo' : 'verla'} una vez`),
  abierta: () => 'Abierta',
  fuera: () => 'Ya no está',
};

// La píldora en el chat. alAbrir: solo para quien lo recibe, mientras está sin abrir
export function UnaVezChat({ c, mio, alAbrir }) {
  const video = c.texto === 'Vídeo';
  const est = estadoUnaVez(c) || 'cerrada';
  const puede = !mio && est === 'cerrada' && !!c.archivo_id && !c.pendiente && !c.subida;
  const cuerpo = (
    <>
      <span class={`uv-ico uv-${est}`} aria-hidden="true">1</span>
      <span class="pila-xs">
        <strong>{video ? 'Vídeo' : 'Foto'} de ver una vez</strong>
        <span class="mini uv-estado">{TEXTOS[est](video, mio)}</span>
      </span>
    </>
  );
  return puede
    ? <button type="button" class="uv-pildora uv-toca" onClick={alAbrir}>{cuerpo}</button>
    : <div class="uv-pildora">{cuerpo}</div>;
}

export function VisorUnaVez(props) { return <Capa><VisorDentro {...props} /></Capa>; }

function VisorDentro({ c, quien = '', alCerrar }) {
  const { api, aviso } = useApp();
  const [medio, setMedio] = useState(null); // { url, video }
  const ref = useRef(null);
  const url = useRef(null);
  useAtraparFoco(ref);
  useBarraDeNoche();
  useEffect(() => {
    let vivo = true;
    api.abrirUnaVez(c.id).then((x) => {
      url.current = x.url;
      if (vivo) setMedio(x); else URL.revokeObjectURL(x.url);
    }).catch((e) => { if (vivo) { aviso(e?.message || 'No se ha podido abrir', 'error'); alCerrar(); } });
    const tecla = (e) => { if (e.key === 'Escape') alCerrar(); };
    document.addEventListener('keydown', tecla);
    ref.current?.focus();
    return () => { vivo = false; document.removeEventListener('keydown', tecla); if (url.current) URL.revokeObjectURL(url.current); url.current = null; };
  }, []);
  const sinMenu = (e) => e.preventDefault();
  return (
    <div class="visor uv-visor" role="dialog" aria-modal="true" aria-label={`${c.texto === 'Vídeo' ? 'Vídeo' : 'Foto'} de ver una vez${quien ? ` de ${quien}` : ''}`} ref={ref} tabIndex={-1} onContextMenu={sinMenu}>
      <header class="visor-cab">
        <button type="button" class="btn btn-icono visor-cerrar" aria-label="Cerrar" onClick={alCerrar}><Icono n="atras" /></button>
        <div class="visor-quien"><strong>{quien || 'Ver una vez'}</strong><span class="mini">Ver una vez</span></div>
      </header>
      <div class="uv-centro">
        {!medio ? <span class="visor-cargando" role="status" aria-live="polite">Abriendo…</span>
          : medio.video ? <video class="visor-medio uv-medio" src={medio.url} autoplay playsInline controls controlsList="nodownload noremoteplayback noplaybackrate" disablePictureInPicture disableRemotePlayback onContextMenu={sinMenu} />
          : <img class="visor-medio uv-medio" src={medio.url} alt={`Foto de ver una vez${quien ? ` de ${quien}` : ''}`} draggable={false} onContextMenu={sinMenu} />}
      </div>
      <p class="mini uv-pie" role="note"><span class="uv-ico" aria-hidden="true">1</span> Al cerrarla ya no se puede volver a ver.</p>
    </div>
  );
}
