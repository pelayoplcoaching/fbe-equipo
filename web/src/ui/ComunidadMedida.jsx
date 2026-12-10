// La comunidad a tu medida (migración 113; la primera tanda de 20 mejoras de funcionalidad, aprobada por Pelayo el 30/11/2026):
// bloquear, editar lo tuyo en sus 15 minutos, seguir o dejar de seguir una publicación, pausar la comunidad, los avisos a tu
// medida (con el silencio de noche a la vista), las notas de voz en los comentarios y en las preguntas, los vídeos del canal en
// los avisos del coach, cuántos han visto sus avisos y la participación (solo números), las normas propias del equipo, tus
// mejores momentos en tu perfil, la frase que describe las fotos, los borradores, volver a donde lo dejaste en el muro y
// compartir una publicación en el chat con tu coach. Va con Comunidad.jsx (su mismo trozo perezoso).
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Avatar, Hoja, Cargando, cuando } from './comunes.jsx';
import { Interruptor } from './Interruptor.jsx';
import { useGrabadora, PanelGrabando, PanelRevisar, AyudaMicro, ActivarMicro, ReproductorVoz } from './chat/NotaVoz.jsx';
import { VideoYoutube } from './YouTube.jsx';
import { miniatura, urlConTramo } from '../logica/youtube.js';
import { MAX_POST, mencionesDeTexto } from '../logica/comunidad.js';
import {
  MAX_ALT_FOTO, MAX_NORMAS_EQUIPO, MAX_VOZ_COMUNIDAD, PAUSAS, MODOS_AVISOS, modoAvisos, enPausa, minutosParaEditar, soloVoz, textoVistos, GRUPOS_PARTICIPACION,
} from '../logica/comunidad-medida.js';
import { fmtProgramado } from '../logica/fechas.js';
import { leerBorrador, guardarBorrador, olvidarBorrador } from './comunidad-borradores.js';
import { modosConResumen } from '../logica/comunidad114.js';
import { medida } from '../datos/api-medida.js';
import { sinMovimiento } from './transiciones.js';

// Las funciones de la comunidad a tu medida (datos/api-medida.js: van con esta pantalla, no en el arranque)
export function useMedida() {
  const { api, backend } = useApp();
  return medida(api, backend);
}

// (FBE Esencial) quien va por su cuenta no tiene «tu coach»: en el equipo, quien lo lleva es Pelayo
const useTuCoach = () => { const { atleta } = useApp(); return atleta?.modalidad === 'por_su_cuenta' ? ['Pelayo', 'Pelayo'] : ['tu coach', 'Tu coach']; };

// ---------------------------------------------------------------- 3. Borradores
// Lo que empiezas a escribir se guarda en este móvil (por cuenta y por sitio: el cuadro del muro o los comentarios de una
// publicación) y vuelve si cierras sin publicar. Devuelve [texto, setTexto, limpiar, recuperado]
export function useBorrador(clave, inicial = '') {
  const { api } = useApp();
  const uid = api.uid();
  const [estado] = useState(() => { const b = clave ? leerBorrador(uid, clave) : null; return { texto: b ?? inicial, recuperado: !!b }; });
  const [texto, setTextoEstado] = useState(estado.texto);
  const t = useRef(null);
  const setTexto = (v) => {
    setTextoEstado(v);
    if (!clave) return;
    clearTimeout(t.current);
    t.current = setTimeout(() => guardarBorrador(uid, clave, v), 400);
  };
  useEffect(() => () => clearTimeout(t.current), []);
  const limpiar = () => { clearTimeout(t.current); setTextoEstado(''); if (clave) olvidarBorrador(uid, clave); };
  return [texto, setTexto, limpiar, estado.recuperado];
}
export function LineaBorrador({ alDescartar }) {
  return (
    <p class="mini terciario linea-borrador" role="status"><Icono n="editar" /> Tu borrador, como lo dejaste.
      <button type="button" class="btn-texto mini" onClick={alDescartar}>Descartarlo</button></p>
  );
}

// ---------------------------------------------------------------- 2. Editar lo tuyo (los 15 minutos)
export function HojaEditarPost({ post, alCerrar, alGuardado }) {
  const { api, aviso } = useApp();
  const medidas = useMedida();
  const [texto, setTexto] = useState(post.soloVoz ? '' : post.texto || '');
  const [alt, setAlt] = useState(post.foto_alt || '');
  const [ocupado, una] = useUnaVez();
  const conFotos = !!post.foto_ruta || (post.fotos || []).length > 0;
  const quedan = minutosParaEditar(post);
  const guardar = (e) => {
    e.preventDefault();
    una(async () => {
      try {
        await medidas.editarEnComunidad(post.id, { texto, menciones: mencionesDeTexto(texto, post.mencionados || []), alt });
        aviso('Cambios guardados');
        alGuardado();
      } catch (err) { aviso(err.message, 'error'); }
    });
  };
  return (
    <Hoja titulo="Editar la publicación" alCerrar={alCerrar}>
      <form class="pila" onSubmit={guardar}>
        <div class="campo"><label for="eq-editar-texto">El texto</label>
          <textarea id="eq-editar-texto" class="area" rows={4} maxLength={MAX_POST} value={texto} onInput={(e) => setTexto(e.currentTarget.value)} /></div>
        {conFotos && (
          <div class="campo"><label for="eq-editar-alt">Qué se ve en la foto (opcional)</label>
            <input id="eq-editar-alt" class="entrada" maxLength={MAX_ALT_FOTO} value={alt} onInput={(e) => setAlt(e.currentTarget.value)} placeholder="Por ejemplo: Ana en la sentadilla, con la barra a la espalda" />
            <span class="ayuda">Lo leen los lectores de pantalla a quien no ve la foto.</span></div>
        )}
        <p class="mini terciario">{quedan ? `Puedes editarla durante ${quedan} ${quedan === 1 ? 'minuto' : 'minutos'} más.` : 'Ya no se puede editar.'} Saldrá con la marca «editado».</p>
        <button class="btn btn-primario" disabled={ocupado || !quedan}><Icono n="hecho" /> {ocupado ? 'Guardando…' : 'Guardar los cambios'}</button>
      </form>
    </Hoja>
  );
}

// ---------------------------------------------------------------- 1. Bloquear
// Al bloquear o desbloquear, lo que se ve del equipo cambia: la pestaña Equipo lo vuelve a leer (DentroDelEquipo lo escucha)
export const avisarBloqueos = () => { try { window.dispatchEvent(new Event('fbe-equipo-bloqueos')); } catch { /* */ } };
export function HojaBloquear({ perfilId, nombre, alCerrar, alHecho }) {
  const { api, aviso } = useApp();
  const medidas = useMedida();
  const [tc] = useTuCoach();
  const [ocupado, una] = useUnaVez();
  return (
    <Hoja titulo={`Bloquear a ${nombre}`} alCerrar={alCerrar}>
      <div class="pila">
        <ul class="puntos secundario">
          <li>Dejáis de ver lo que publicáis y comentáis el uno del otro.</li>
          <li>No os podéis mencionar ni mandar ánimo, y lo que teníais en común (compañeros de racha, un duelo) se termina.</li>
          <li>No se le avisa. Lo desbloqueas cuando quieras en los ajustes del equipo.</li>
        </ul>
        <p class="mini terciario">Si lo que ha escrito no está bien, usa también «Avisar al coach»: así {tc} lo puede mirar.</p>
        <div class="fila-envolver">
          <button type="button" class="btn" onClick={alCerrar}>Cancelar</button>
          <button type="button" class="btn btn-peligro" disabled={ocupado} onClick={() => una(async () => {
            try { await medidas.bloquearEnComunidad(perfilId); aviso(`Has bloqueado a ${nombre}`); avisarBloqueos(); alHecho?.(); alCerrar(); } catch (e) { aviso(e.message, 'error'); }
          })}><Icono n="candado" /> Bloquear</button>
        </div>
      </div>
    </Hoja>
  );
}
// En los ajustes del equipo: a quién has bloqueado, con «Desbloquear»
export function PersonasBloqueadas() {
  const { api, aviso } = useApp();
  const medidas = useMedida();
  const lista = useCarga(() => medidas.bloqueadosComunidad({ forzar: true }), []);
  const [ocupado, una] = useUnaVez();
  if (!lista.datos?.length) return null;
  return (
    <section class="pila-s bloq-lista" aria-labelledby="eq-bloqueadas-t">
      <h3 id="eq-bloqueadas-t" class="pe-sub">Personas bloqueadas</h3>
      <div class="panel"><ul class="lista">
        {lista.datos.map((x) => (
          <li key={x.perfil_id} class="panel-pad fila bloq-fila">
            <Avatar nombre={x.nombre} foto={x.foto} clase="peq" />
            <span class="pila-xs bloq-texto"><strong class="peq">{x.nombre}</strong><span class="mini terciario">Bloqueada {cuando(x.desde)}</span></span>
            <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => una(async () => {
              try { await medidas.desbloquearEnComunidad(x.perfil_id); aviso(`Has desbloqueado a ${x.nombre}`); avisarBloqueos(); await lista.recargar(true); } catch (e) { aviso(e.message, 'error'); }
            })}>Desbloquear</button>
          </li>
        ))}
      </ul></div>
    </section>
  );
}

// ---------------------------------------------------------------- 6, 7 y 20. Pausar, los avisos a tu medida y el silencio de noche
export function AjustesAvisosEquipo({ miembro, alCambiar }) {
  const { api, aviso } = useApp();
  const medidas = useMedida();
  const [tc] = useTuCoach();
  const [ocupado, una] = useUnaVez();
  const modo = modoAvisos(miembro);
  const pausa = enPausa(miembro);
  const prefs = useCarga(() => api.preferenciasNotificaciones().catch(() => null), []);
  // (114) y el resumen diario, si la base lo tiene
  const con114 = useCarga(() => api.comunidad114().catch(() => false), []).datos === true;
  const hacer = (fn, texto) => una(async () => { try { await fn(); aviso(texto); await alCambiar?.(); } catch (e) { aviso(e.message, 'error'); } });
  const p = prefs.datos;
  return (
    <section class="pila-s avisos-equipo" aria-labelledby="eq-avisos-t">
      <h3 id="eq-avisos-t" class="pe-sub">Avisos del equipo</h3>
      <div class="panel" role="radiogroup" aria-labelledby="eq-avisos-t"><ul class="lista">
        {modosConResumen(MODOS_AVISOS, con114).map(([k, t, ayuda]) => (
          <li key={k}>
            <label class="panel-pad fila opcion-aviso">
              <input type="radio" name="eq-avisos" checked={modo === k} disabled={ocupado} onChange={() => hacer(() => medidas.avisosComunidad(k), k === 'nada' ? 'No te llegarán avisos del equipo' : k === 'resumen' ? 'Te llegará un resumen por la tarde' : 'Guardado')} />
              <span class="pila-xs"><strong class="peq">{t}</strong><span class="mini terciario">{ayuda.replace('tu coach', tc)}</span></span>
            </label>
          </li>
        ))}
      </ul></div>
      {/* (20) el silencio de noche ya existía para toda la app: aquí, a la vista */}
      {p && (
        <div class="panel"><ul class="lista">
          <Interruptor id="eq-noche" texto="De noche, sin avisos" icono="luna"
            ayuda={p.silencio_desde ? `De ${p.silencio_desde.slice(0, 5)} a ${p.silencio_hasta.slice(0, 5)}, lo que pase te llega al acabar. Vale para toda la app (las horas, en Avisos).` : 'Lo que pase de noche te llega por la mañana. Vale para toda la app.'}
            valor={!!p.silencio_desde} desactivado={ocupado}
            alCambiar={(v) => hacer(async () => { await api.guardarPreferenciasNotificaciones({ ...p, ...(v ? { silencio_desde: '22:30', silencio_hasta: '08:00' } : { silencio_desde: null, silencio_hasta: null }) }); await prefs.recargar(true); }, v ? 'De noche, sin avisos' : 'Los avisos te llegarán también de noche')} />
        </ul></div>
      )}
      <div class="pila-s pausa-equipo">
        <h3 class="pe-sub">Pausar la comunidad</h3>
        {pausa ? (
          <div class="nota pila-s"><span class="peq">En pausa hasta el {fmtProgramado(pausa)}: sin avisos ni números en la pestaña.</span>
            <button type="button" class="btn btn-peq" style="justify-self:start" disabled={ocupado} onClick={() => hacer(() => medidas.pausarComunidad(null), 'Pausa quitada')}>Quitar la pausa</button></div>
        ) : (
          <>
            <p class="mini terciario">Ni avisos ni números en la pestaña, sin salir del equipo. Puedes entrar y mirar cuando quieras.</p>
            <div class="fila-envolver">{PAUSAS.map(([d, t]) => <button key={d} type="button" class="btn btn-peq" disabled={ocupado} onClick={() => hacer(() => medidas.pausarComunidad(d), `Comunidad en pausa: ${t.toLowerCase()}`)}><Icono n="pausa" /> {t}</button>)}</div>
          </>
        )}
      </div>
    </section>
  );
}
// Arriba del muro, mientras dura la pausa
export function LineaPausa({ hasta, alQuitar }) {
  const { api, aviso } = useApp();
  const medidas = useMedida();
  const [ocupado, una] = useUnaVez();
  return (
    <p class="nota peq linea-pausa fila-envolver" role="status"><span><Icono n="pausa" /> Comunidad en pausa hasta el {fmtProgramado(hasta)}: sin avisos ni números.</span>
      <button type="button" class="btn-texto mini" disabled={ocupado} onClick={() => una(async () => { try { await medidas.pausarComunidad(null); aviso('Pausa quitada'); await alQuitar?.(); } catch (e) { aviso(e.message, 'error'); } })}>Quitar la pausa</button></p>
  );
}

// ---------------------------------------------------------------- 9. Notas de voz (comentarios y preguntas)
// La nota de voz de un comentario o de una pregunta: se pide su enlace al tocarla (caduca en 5 minutos)
export function VozComunidad({ ruta, seg, propio = false }) {
  const { api } = useApp();
  return <div class="voz-equipo"><ReproductorVoz pedirUrl={() => api.urlFotoComunidad(ruta)} duracion={seg || 0} propio={propio} compacto clave={`eq-voz:${ruta}`} titulo="Nota de voz" /></div>;
}
// Grabar una (hasta un minuto): «Nota de voz» empieza sin mantener; al acabar, se escucha y se envía (alEnviar({ blob, segundos }))
export function useVozComunidad({ alEnviar, clave = null }) {
  const { aviso } = useApp();
  const [hoja, setHoja] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const enviarRef = useRef(null);
  const g = useGrabadora({ alError: (m) => aviso(m, 'error'), alAviso: (m) => aviso(m), alAyuda: () => setHoja('micro'), alActivar: () => setHoja('activar'), alEnviar: (x) => enviarRef.current?.(x), limite: MAX_VOZ_COMUNIDAD, clave });
  enviarRef.current = async (x) => {
    if (enviando) return;
    setEnviando(true);
    try { await alEnviar({ blob: new Blob([x.blob], { type: x.tipo }), segundos: x.seg }); g.descartar(); } catch (e) { aviso(e?.message || 'No se ha podido enviar la nota de voz', 'error'); } finally { setEnviando(false); }
  };
  const grabando = g.estado === 'pidiendo' || g.estado === 'grabando' || g.estado === 'pausada';
  const panel = g.estado === 'revisar' ? <div class="voz-equipo-grabar"><PanelRevisar g={g} alEnviar={(x) => enviarRef.current(x)} enviando={enviando} /></div>
    : grabando ? <div class="voz-equipo-grabar"><PanelGrabando g={g} /></div> : null;
  const hojas = <>{hoja === 'micro' && <AyudaMicro alCerrar={() => setHoja(null)} />}{hoja === 'activar' && <ActivarMicro alCerrar={() => setHoja(null)} />}</>;
  return { g, panel, hojas, ocupada: !!panel, empezar: () => g.empezar({ manos: true }) };
}

// ---------------------------------------------------------------- 10. Los vídeos del canal (en los avisos del coach)
export function VideoCanalPost({ post }) {
  if (!post?.video_id) return null;
  return <div class="video-canal-post"><VideoYoutube url={urlConTramo(post.video_id)} titulo={post.video_titulo || 'Vídeo de YouTube'} compacto /></div>;
}
// Elegir uno de los últimos vídeos de tu canal
export function HojaVideosCanal({ alElegir, alCerrar }) {
  const { api } = useApp();
  const v = useCarga(() => api.videosCanal({ forzar: true }), []);
  const vids = v.datos?.videos || [];
  return (
    <Hoja titulo="Un vídeo de tu canal" alCerrar={alCerrar}>
      {v.cargando && !v.datos ? <Cargando texto="Cargando tus vídeos" /> : !vids.length ? (
        <p class="secundario">No hay vídeos de tu canal. Ponlo en Cuenta → YouTube.</p>
      ) : (
        <ul class="lista videos-canal-lista">
          {vids.map((x) => {
            const img = miniatura(x.id);
            return (
              <li key={x.id}><button type="button" class="vc-fila" onClick={() => alElegir({ id: x.id, titulo: x.titulo })}>
                {img ? <img class="vc-mini" src={img} alt="" loading="lazy" /> : <span class="vc-mini vc-mini-vacia" aria-hidden="true"><Icono n="video" /></span>}
                <span class="pila-xs"><span class="peq vc-titulo">{x.titulo}</span>{x.publicado && <span class="mini terciario">{cuando(x.publicado)}</span>}</span>
              </button></li>
            );
          })}
        </ul>
      )}
    </Hoja>
  );
}
export function VideoElegido({ video, alQuitar }) {
  const img = miniatura(video.id);
  return (
    <div class="video-elegido fila">
      {img ? <img class="vc-mini" src={img} alt="" /> : <span class="vc-mini vc-mini-vacia" aria-hidden="true"><Icono n="video" /></span>}
      <span class="peq vc-titulo">{video.titulo}</span>
      <button type="button" class="btn btn-icono btn-peq plano" aria-label={`Quitar el vídeo «${video.titulo}»`} onClick={alQuitar}><Icono n="cerrar" /></button>
    </div>
  );
}

// ---------------------------------------------------------------- 11. Cuántos han visto los avisos del coach (solo números)
// Los avisos y encuestas del coach que se ven en la pantalla (la mitad o más, un momento), apuntados de una vez. visita: al abrir
// el muro se apunta también la visita (para «Solo miran» y «Llevan dos semanas o más sin entrar» del panel del coach), aunque no
// haya ningún aviso nuevo
export function useAvisosVistos(caja, deps = [], visita = false) {
  const { api } = useApp();
  const medidas = useMedida();
  const vistos = useRef(new Set());
  useEffect(() => { if (visita) medidas.marcarVistosComunidad([]).catch(() => {}); }, [visita]);
  useEffect(() => {
    const el = caja.current;
    if (!el || typeof IntersectionObserver !== 'function') return undefined;
    let pendientes = [], t = null;
    const mandar = () => { const ids = pendientes; pendientes = []; if (ids.length) medidas.marcarVistosComunidad(ids).catch(() => {}); };
    const obs = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        const id = e.target.dataset.vistoId;
        if (!e.isIntersecting || !id || vistos.current.has(id)) continue;
        vistos.current.add(id);
        pendientes.push(id);
        obs.unobserve(e.target);
      }
      clearTimeout(t);
      if (pendientes.length) t = setTimeout(mandar, 1200);
    }, { threshold: 0.5 });
    el.querySelectorAll('[data-visto-id]').forEach((x) => { if (!vistos.current.has(x.dataset.vistoId)) obs.observe(x); });
    return () => { obs.disconnect(); clearTimeout(t); mandar(); };
  }, deps);
}
export function LineaVistos({ post }) {
  const { api } = useApp();
  const medidas = useMedida();
  const v = useCarga(() => medidas.vistosDeAviso(post.id).catch(() => null), [post.id]);
  const t = textoVistos(v.datos);
  return t ? <p class="mini terciario linea-vistos"><Icono n="ojo" /> {t}</p> : null;
}

// ---------------------------------------------------------------- 12. La participación (para el coach, solo números)
export function PanelParticipacion() {
  const { api } = useApp();
  const medidas = useMedida();
  const p = useCarga(() => medidas.participacionComunidad().catch(() => null), []);
  const x = p.datos;
  if (!x) return null;
  return (
    <section class="panel panel-pad pila-s part-panel" aria-labelledby="pc-part-t">
      <h2 id="pc-part-t" class="pr-t">Participación (últimas 4 semanas)</h2>
      <dl class="pc-cifras part-cifras">
        {GRUPOS_PARTICIPACION.map(([k, t]) => <div key={k} data-k={k}><dt>{t}</dt><dd class="num">{x[k]}</dd></div>)}
      </dl>
      <p class="mini terciario">De {x.miembros} {x.miembros === 1 ? 'persona' : 'personas'} en el equipo: {x.publicaciones} {x.publicaciones === 1 ? 'publicación' : 'publicaciones'}, {x.comentarios} {x.comentarios === 1 ? 'comentario' : 'comentarios'} y {x.reacciones} {x.reacciones === 1 ? 'reacción' : 'reacciones'}. Solo números, sin nombres.</p>
    </section>
  );
}

// ---------------------------------------------------------------- 15. Las normas propias del equipo
// El texto que escribe el coach (con sus saltos de línea), debajo de las normas de siempre
export function TextoNormasEquipo({ texto, nombreCoach = 'Tu coach', titulo = null }) {
  if (!texto) return null;
  return (
    <section class="pila-s normas-equipo" aria-labelledby="eq-normas-propias-t">
      <h3 id="eq-normas-propias-t" class="pe-sub">{titulo || `Las de ${nombreCoach === 'Tu coach' ? 'tu coach' : nombreCoach}`}</h3>
      {String(texto).split(/\n{2,}/).map((p, i) => <p key={i} class="peq normas-equipo-p">{p}</p>)}
    </section>
  );
}
// El coach las escribe (Cuenta → Comunidad o el panel del equipo)
export function HojaNormasEquipoCoach({ inicial = '', alCerrar, alGuardado }) {
  const { api, aviso } = useApp();
  const medidas = useMedida();
  const [texto, setTexto] = useState(inicial || '');
  const [ocupado, una] = useUnaVez();
  return (
    <Hoja titulo="Las normas del equipo" alCerrar={alCerrar}>
      <form class="pila" onSubmit={(e) => {
        e.preventDefault();
        una(async () => { try { await medidas.guardarNormasEquipo(texto); aviso(texto.trim() ? 'Normas guardadas: cada atleta las aceptará al entrar' : 'Sin normas propias'); alGuardado?.(); alCerrar(); } catch (err) { aviso(err.message, 'error'); } });
      }}>
        <p class="secundario peq">Van debajo de las normas de siempre. Cada atleta las acepta al entrar y, si las cambias, otra vez.</p>
        <div class="campo"><label for="eq-normas-coach">Tus normas</label>
          <textarea id="eq-normas-coach" class="area" rows={8} maxLength={MAX_NORMAS_EQUIPO} value={texto} onInput={(e) => setTexto(e.currentTarget.value)}
            placeholder="Por ejemplo: Los domingos no hay avisos del coach. Las fotos, mejor sin espejos de gimnasio con más gente." /></div>
        <span class="mini terciario num">{texto.length} de {MAX_NORMAS_EQUIPO} letras</span>
        <button class="btn btn-primario" disabled={ocupado || texto.trim() === String(inicial || '').trim()}><Icono n="escudo" /> {ocupado ? 'Guardando…' : 'Guardar las normas'}</button>
      </form>
    </Hoja>
  );
}
// El atleta, al entrar en Equipo, si hay normas nuevas sin aceptar
export function AceptarNormasEquipo({ texto, alAceptar }) {
  const { api, aviso } = useApp();
  const medidas = useMedida();
  const [, Tc] = useTuCoach();
  const [ocupado, una] = useUnaVez();
  return (
    <div class="panel panel-pad pila aceptar-normas-equipo">
      <h2 class="titulo-seccion"><Icono n="escudo" /> {Tc} ha escrito las normas del equipo</h2>
      <TextoNormasEquipo texto={texto} nombreCoach={Tc} />
      <button type="button" class="btn btn-primario" disabled={ocupado} onClick={() => una(async () => { try { await medidas.aceptarNormasEquipo(); aviso('Normas aceptadas'); await alAceptar?.(); } catch (e) { aviso(e.message, 'error'); } })}>
        <Icono n="hecho" /> {ocupado ? 'Guardando…' : 'Las he leído y las acepto'}</button>
    </div>
  );
}

// ---------------------------------------------------------------- 16. Tus mejores momentos (hasta 3, en tu perfil)
export function FijadasPerfil({ perfilId, yo = false, nombre = '', alAbrir = null, Resumen }) {
  const { api } = useApp();
  const medidas = useMedida();
  const l = useCarga(() => medidas.fijadasDePerfil(perfilId), [perfilId]);
  if (!l.datos?.length) return null;
  return (
    <section class="pila-s fijadas-perfil" aria-labelledby="pe-fijadas-t">
      <h3 id="pe-fijadas-t" class="pe-sub">{yo ? 'Tus mejores momentos' : `Los mejores momentos de ${nombre}`}</h3>
      <ul class="lista pe-fijadas">
        {l.datos.map((q) => (
          <li key={q.id} class="fijada-perfil">
            <Icono n="chincheta" />
            <span class="pila-xs"><span class="peq pe-post-texto">{Resumen ? <Resumen q={q} /> : String(q.texto || '').slice(0, 160)}</span><span class="mini terciario">{cuando(q.creado_en)}</span></span>
            {alAbrir && <button type="button" class="btn-texto mini" onClick={() => alAbrir(q)}>Ver</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- 19. Compartir en el chat con tu coach
export function HojaCompartirConCoach({ post, alCerrar }) {
  const { api, aviso, atleta } = useApp();
  const [tc, Tc] = useTuCoach();
  const [texto, setTexto] = useState('');
  const [ocupado, una] = useUnaVez();
  const extracto = textoParaChat(post);
  return (
    <Hoja titulo={`Compartir con ${tc}`} alCerrar={alCerrar}>
      <form class="pila" onSubmit={(e) => {
        e.preventDefault();
        una(async () => {
          try {
            await api.enviarMensaje(atleta.id, { texto: [texto.trim(), `De la comunidad, ${post.autor?.nombre || 'alguien del equipo'}: «${extracto}»`].filter(Boolean).join('\n\n'), autor: 'atleta' });
            aviso(`Enviado a ${tc}: lo tienes en Mensajes`);
            alCerrar();
          } catch (err) { aviso(err.message, 'error'); }
        });
      }}>
        <p class="cita peq">«{extracto}»<span class="mini terciario"> · {post.autor?.nombre || 'Alguien del equipo'}</span></p>
        <div class="campo"><label for="eq-chat-texto">¿Qué le quieres decir? (opcional)</label>
          <textarea id="eq-chat-texto" class="area" rows={3} maxLength={1000} value={texto} onInput={(e) => setTexto(e.currentTarget.value)} placeholder="Por ejemplo: ¿esto me vendría bien a mí?" /></div>
        <p class="mini terciario">{Tc} lo recibe en vuestro chat, en privado. En el equipo no se entera nadie.</p>
        <button class="btn btn-primario" disabled={ocupado}><Icono n="enviar" /> {ocupado ? 'Enviando…' : `Enviar a ${tc}`}</button>
      </form>
    </Hoja>
  );
}
export function textoParaChat(post) {
  const t = post?.soloVoz ? 'Una nota de voz' : post?.texto || (post?.tipo === 'entreno' ? `Entreno: ${post.resumen?.nombre || ''}` : post?.tipo === 'logro' ? `Logro: ${post.resumen?.titulo || ''}` : post?.encuesta ? 'Una encuesta' : (post?.fotos || []).length || post?.foto_ruta ? 'Una foto' : 'Una publicación');
  const s = String(t).replace(/\s+/g, ' ').trim();
  return s.length > 300 ? `${s.slice(0, 297)}…` : s;
}

// ---------------------------------------------------------------- 18. Volver a donde lo dejaste
// Al abrir el muro (sin filtro ni búsqueda), si la última publicación que viste sigue ahí y no es la primera, se abre en ella;
// arriba, «Ir a lo nuevo». Mientras se baja, se apunta la que está más arriba en la pantalla
export function useVolverAlMuro({ caja, posts, activo, uid, leer, guardar }) {
  const [hayArriba, setHayArriba] = useState(false);
  const hecho = useRef(false);
  useEffect(() => {
    if (!activo || hecho.current || !posts?.length) return;
    hecho.current = true;
    const ultimo = leer(uid);
    if (!ultimo || posts[0]?.id === ultimo) return;
    const el = caja.current?.querySelector(`[data-post-id="${CSS.escape(String(ultimo))}"]`);
    if (!el) return;
    requestAnimationFrame(() => { window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 76)); setHayArriba(true); });
  }, [activo, posts?.length]);
  useEffect(() => {
    if (!activo) return undefined;
    let t = null;
    const mirar = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const els = [...(caja.current?.querySelectorAll('[data-post-id]') || [])];
        const visible = els.find((e) => { const r = e.getBoundingClientRect(); return r.bottom > 80 && r.top < window.innerHeight * 0.6; });
        if (visible) guardar(uid, visible.dataset.postId);
        if (window.scrollY < 120) setHayArriba(false);
      }, 300);
    };
    window.addEventListener('scroll', mirar, { passive: true });
    return () => { window.removeEventListener('scroll', mirar); clearTimeout(t); };
  }, [activo]);
  return { hayArriba, irArriba: () => { setHayArriba(false); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
}
export function soloVozDe(x) { return soloVoz(x); }

// (belleza 42) Tras bajar un buen rato por el muro (más de dos pantallas), «Volver arriba» flotando sobre la barra de abajo.
// No sale mientras está «Ir a lo nuevo», que hace casi lo mismo
export function BotonVolverArriba({ oculto = false }) {
  const [ver, setVer] = useState(false);
  useEffect(() => {
    let t = 0;
    const mirar = () => {
      if (t) return;
      t = requestAnimationFrame(() => { t = 0; setVer(window.scrollY > Math.max(1400, window.innerHeight * 2)); });
    };
    window.addEventListener('scroll', mirar, { passive: true });
    mirar();
    return () => { window.removeEventListener('scroll', mirar); if (t) cancelAnimationFrame(t); };
  }, []);
  if (!ver || oculto) return null;
  return (
    <button type="button" class="btn btn-icono volver-arriba" aria-label="Volver arriba"
      onClick={() => window.scrollTo({ top: 0, behavior: sinMovimiento() ? 'auto' : 'smooth' })}><Icono n="arriba" /></button>
  );
}
