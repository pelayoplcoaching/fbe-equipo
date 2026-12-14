import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, Hoja, Icono } from '../comunes.jsx';
import { SubirArchivo } from '../archivos-perezoso.jsx';
import { useEjerciciosParaVideo, ElegirEjercicio } from '../Compartido.jsx';
import { videosBloqueada, borrarBloqueada, archivoNativo, urlNativa } from '../tecnica/camara-nativa.js';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { mmss } from '../../logica/notasVoz.js';

// (Nativas, 14/12/2026: 1) Los vídeos grabados con el iPhone bloqueado (el control «Grabar la serie», FBECamara) esperan
// en la app hasta que se envían o se borran. Al abrir la app (o volver a ella) con alguno nuevo, sale esta hoja: cada vídeo
// con el ejercicio y la serie que tocaban al grabarlo (si había una sesión en marcha) y «Enviar a tu coach» con el recorte
// y la subida de siempre, a cámara lenta si se grabó así. Sin ejercicio, se elige como en «Compartir → FBE Equipo».
// Quien va por su cuenta (FBE Esencial) o está de baja no envía vídeos: puede guardarlos en el móvil o borrarlos.
const hora = (t) => {
  try {
    const d = new Date(Number(t));
    const hoy = new Date().toDateString() === d.toDateString();
    return `${hoy ? 'Hoy' : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
  } catch { return ''; }
};
const numeroDe = (marca) => { const n = Number(String(marca || '').split(':')[1]); return Number.isInteger(n) && n > 0 ? n : null; };

// (belleza de lo nuevo, 14/12/2026, noche) La miniatura: el primer fotograma del propio vídeo (sin copiarlo), con lo que
// dura abajo y los fotogramas por segundo arriba (en oro, la cámara lenta); si no se puede enseñar, el icono de siempre
function Miniatura({ v }) {
  const [mal, setMal] = useState(false);
  const u = urlNativa(v.ruta);
  return (
    <span class="video-bloqueada-mini" aria-hidden="true">
      {u && !mal ? <video src={`${u}#t=0.1`} preload="metadata" muted playsInline onError={() => setMal(true)} /> : <Icono n="video" />}
      <span class="vbm-play"><Icono n="play" /></span>
      {v.fps >= 50 && <span class={`vbm-fps${v.fps >= 120 ? ' vbm-lenta' : ''}`}>{`${v.fps} fps`}</span>}
      {v.segundos > 0 && <span class="vbm-dura num">{mmss(v.segundos)}</span>}
    </span>
  );
}

export function VideosBloqueada({ programa }) {
  const { atleta, aviso } = useApp();
  const [lista, setLista] = useState([]);
  const [abierta, setAbierta] = useState(false);
  const [envio, setEnvio] = useState(null); // { v, archivo, ejercicioId }
  const [eligiendo, setEligiendo] = useState(null); // el vídeo sin ejercicio
  const [ejercicio, setEjercicio] = useState('');
  const [ocupado, setOcupado] = useState(null);
  const vistos = useRef(0);
  const puedeEnviar = atleta?.estado !== 'baja' && atleta?.modalidad !== 'por_su_cuenta';
  const opciones = useEjerciciosParaVideo(programa, !!eligiendo);

  const mirar = () => videosBloqueada().then((l) => {
    setLista(l);
    // (se abre sola cuando hay alguno nuevo; si se cierra con «Luego», no vuelve hasta que llegue otro)
    if (l.length > vistos.current) setAbierta(true);
    vistos.current = l.length;
  });
  useEffect(() => {
    mirar();
    const alVolver = () => { if (document.visibilityState === 'visible') mirar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, []);

  const quitar = async (v) => { await borrarBloqueada(v.ruta); const l = await videosBloqueada(); setLista(l); vistos.current = l.length; if (!l.length) setAbierta(false); };
  const abrirArchivo = async (v) => {
    setOcupado(v.ruta);
    try { return await archivoNativo(v.ruta, `grabacion-${Math.round(Number(v.t) || Date.now())}.mov`); } catch { return null; } finally { setOcupado(null); }
  };
  const enviar = async (v, ejercicioId = v.ejercicioId) => {
    const archivo = await abrirArchivo(v);
    if (!archivo) { aviso('No se ha podido abrir el vídeo', 'error'); return; }
    setEligiendo(null);
    setEnvio({ v, archivo, ejercicioId });
  };
  const guardar = async (v) => {
    const archivo = await abrirArchivo(v);
    if (!archivo) { aviso('No se ha podido abrir el vídeo', 'error'); return; }
    try { if (navigator.canShare?.({ files: [archivo] })) await navigator.share({ files: [archivo] }); } catch (err) { if (err?.name !== 'AbortError') aviso('No se ha podido guardar el vídeo en el móvil', 'error'); }
  };

  if (envio) {
    const { v, archivo, ejercicioId } = envio;
    const n = numeroDe(v.marca);
    const mismaSesion = ejercicioId === v.ejercicioId && v.sesionEjercicioId;
    const nombre = mismaSesion ? v.ejercicio : (opciones.datos || []).find((e) => e.id === ejercicioId)?.nombre || v.ejercicio || 'vídeo de técnica';
    return <SubirArchivo atletaId={atleta.id} ejercicioId={ejercicioId} sesionEjercicioId={mismaSesion ? v.sesionEjercicioId : null} titulo={`Vídeo: ${nombre}`}
      inicial={archivo} fpsInicial={v.fps || null}
      series={mismaSesion && n ? [{ numero: n, texto: '' }] : null} serieInicial={mismaSesion && n ? n : null}
      alSubir={() => { setEnvio(null); quitar(v); }} alGuardarEnMovil={() => { setEnvio(null); quitar(v); }} alCancelar={() => setEnvio(null)} />;
  }
  if (!abierta || !lista.length) return null;

  if (eligiendo) {
    const elegido = (opciones.datos || []).find((e) => e.id === ejercicio);
    return (
      <Hoja titulo="Enviar el vídeo a tu coach" alCerrar={() => setEligiendo(null)}>
        <div class="pila">
          <ElegirEjercicio id="bloqueada-ej" opciones={opciones} valor={ejercicio} alCambiar={setEjercicio} />
          <button class="btn btn-primario btn-grande" disabled={!elegido || ocupado != null} onClick={() => enviar(eligiendo, elegido.id)}><Icono n="enviar" /> Seguir</button>
          <button class="btn" onClick={() => setEligiendo(null)}>Volver</button>
        </div>
      </Hoja>
    );
  }

  return (
    <Hoja titulo="Vídeos grabados con el iPhone bloqueado" alCerrar={() => setAbierta(false)}>
      <div class="pila">
        {hayImagen('videos-bloqueada') && <Imagen id="videos-bloqueada" clase="vb-cab-img" tamanos="(min-width: 720px) 640px, 100vw" />}
        <ul class="lista videos-bloqueada">
          {lista.map((v, i) => (
            <li key={v.ruta} class="video-bloqueada" style={`--i:${i}`}>
              <Miniatura v={v} />
              <div class="video-bloqueada-texto">
                <strong>{v.ejercicio || 'Sin ejercicio'}</strong>
                {/* (lo que dura y los fps, en la miniatura; para el lector de pantalla, también aquí) */}
                <span class="mini secundario">{[v.serie, hora(v.t)].filter(Boolean).join(' · ')}</span>
                <span class="sr">{[v.segundos ? mmss(v.segundos) : null, v.fps >= 50 ? `${v.fps} fps` : null].filter(Boolean).join(' · ')}</span>
              </div>
              <div class="fila-envolver video-bloqueada-acciones">
                {puedeEnviar && <button class="btn btn-peq btn-primario" disabled={ocupado != null} onClick={() => (v.ejercicioId ? enviar(v) : (setEjercicio(''), setEligiendo(v)))}><Icono n="enviar" /> Enviar a tu coach</button>}
                <button class="btn btn-peq" disabled={ocupado != null} onClick={() => guardar(v)}><Icono n="descargar" /> Guardar en mi móvil</button>
                <button class="btn btn-peq" disabled={ocupado != null} onClick={() => quitar(v)}><Icono n="basura" /> Borrar</button>
              </div>
            </li>
          ))}
        </ul>
        <button class="btn" onClick={() => setAbierta(false)}>Luego</button>
      </div>
    </Hoja>
  );
}
