import { useEffect, useRef, useState } from 'preact/hooks';
import { useUnaVez, useApp, useCarga, Icono, Cargando, Hoja, cuando } from './comunes.jsx';
import { rellenarHuecos, mensajeSinContestar } from '../logica/mensajes.js';
import { perezoso } from './perezoso.jsx';
import { pluginNativo } from './nativo.js';
// (IA del iPhone, tercera tanda) «Elegir de tus respuestas»: solo en la app de iPhone, en su propio trozo
const TusFrasesIA = perezoso(() => import('./TusFrasesIA.jsx'), 'TusFrasesIA', { mientras: null });
// (165) cómo va lo que le corrigió la última vez: solo el coach, en un vídeo de técnica, en su propio trozo
const EstadoTecnica = perezoso(() => import('./tecnica/EstadoTecnica.jsx'), 'EstadoTecnica', { mientras: null });
import { RESPUESTAS_EJEMPLO } from '../datos/respuestas.js';
import { TextoConMomentos, BotonDibujo, reproductorDe, textoMomento } from './Video.jsx';
import { describirDibujo, dibujoValido } from '../logica/dibujo.js';
import { ponerCorrecciones } from './tecnica/correcciones.js';
import { ChipsFrases } from './tecnica/Frases.jsx';
import { insertarFrase, dibujoEnMomento, dibujoParaFrase, limpiarTextoFrase } from '../logica/correccion.js';
import { partirMomentos } from '../logica/momentos.js';
import { rellenarFrase } from '../logica/revisar.js';
import { Dictar } from './Dictar.jsx';
import { ResponderConVideo, VideoRespuesta, puedeResponderConVideo } from './tecnica/GrabarRevision.jsx';

// Conversación entre coach y atleta pegada a una sesión, un check-in o un vídeo.
// Al abrirla, lo que escribió la otra parte queda como leído (alLeer); al enviar, avisa con alCambiar.
// enChat (v0.55): el archivo es una foto, un vídeo o un PDF del chat: la respuesta va al chat, citando el último mensaje
// de la otra parte (no «pegada» a su archivo: la base no deja poner en un mensaje lo que subió el otro).
// v0.59 (4): en el hilo de un vídeo, el coach tiene sus frases de corrección a un toque (ejercicio: el del vídeo)
// v0.60 (1 y 2, 038): las respuestas en vídeo del hilo de un vídeo de técnica (la revisión grabada del coach, o un vídeo con
// la cámara de delante del coach o del atleta) se ven en su mensaje; «Responder con vídeo» graba una (hasta un minuto).
export function Hilo(props) {
  const h = useHilo(props);
  return <div class="hilo">{h.mensajes}{h.formulario}{h.frases}{h.guardar}{h.extras}{h.modales}</div>;
}

// (v0.226) Lo de dentro del hilo, por partes: los mensajes, el cuadro para escribir (con el dibujo pendiente), las frases,
// «Guardar como frase», las herramientas (dibujar sobre el vídeo, comentar el momento…) y sus hojas. Hilo las pone una debajo
// de otra, como siempre; con el vídeo en columnas en el ordenador, la parte de escribir va debajo del vídeo
// (tecnica/RevisionColumnas.jsx).
export function useHilo({ atletaId, sesionId = null, checkinId = null, archivoId = null, enChat = false, nombreAtleta = 'Atleta', placeholder, vacio, alCambiar, alLeer, ejercicio = null, frasesRapidas = null, variables = null, borrador = null }) {
  const { api, perfil, aviso } = useApp();
  const yo = perfil?.rol === 'coach' ? 'coach' : 'atleta';
  const hilo = useCarga(() => api.comentarios({ atletaId, sesionId, checkinId, archivoId }), [atletaId, sesionId, checkinId, archivoId]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [guardadas, setGuardadas] = useState(false);
  const [dibujo, setDibujo] = useState(null);         // el dibujo hecho sobre el vídeo, pendiente de enviar
  const [dibujando, setDibujando] = useState(false);
  const area = useRef(null);
  const primerNombre = nombreAtleta.split(' ')[0];
  const con037 = useCarga(() => (yo === 'coach' && archivoId && !enChat ? api.video037().catch(() => false) : Promise.resolve(false)), [archivoId, yo]);
  // (v0.60) ¿Es el hilo de un vídeo de técnica? ¿Y tiene la base la 038? (las respuestas en vídeo)
  const delVideo = useCarga(async () => {
    if (!archivoId || enChat) return null;
    const a = await api.archivo(archivoId).catch(() => null);
    return a?.tipo === 'video_tecnica' ? { video: a, con038: (await api.video038().catch(() => null)) !== false } : null;
  }, [archivoId, enChat]);
  const videosResp = useCarga(() => (hilo.datos?.some((c) => c.video_respuesta_id) ? api.videosDeRespuestas(hilo.datos) : Promise.resolve({})), [hilo.datos]);
  const [conVideo, setConVideo] = useState(false);
  // (v0.60) Una respuesta en vídeo enviada desde fuera del hilo («Grabar la revisión»): el hilo se vuelve a leer
  useEffect(() => {
    if (!archivoId) return undefined;
    const f = (e) => { if (e.detail === archivoId) hilo.recargar(true); };
    window.addEventListener('fbe-hilo', f);
    return () => window.removeEventListener('fbe-hilo', f);
  }, [archivoId]);
  const { atleta } = useApp();
  const puedeVideo = !!delVideo.datos && puedeResponderConVideo() && (yo === 'coach' || atleta?.estado !== 'baja');

  // (v0.57) lo que se dice del vídeo, para las marcas de su barra de tiempo y sus dibujos con tramo
  useEffect(() => { if (archivoId && hilo.datos) ponerCorrecciones(archivoId, 'comentarios', hilo.datos); }, [archivoId, hilo.datos]);
  useEffect(() => {
    const ids = (hilo.datos || []).filter((c) => c.autor !== yo && !c.leido_en).map((c) => c.id);
    if (ids.length) api.marcarLeidos(ids).then(() => alLeer?.()).catch(() => {});
  }, [hilo.datos]);

  async function enviar(e) {
    e?.preventDefault();
    if (!texto.trim() || enviando) return;
    setEnviando(true);
    try {
      if (enChat) {
        const cita = [...(hilo.datos || [])].reverse().find((c) => c.autor !== yo && !c.eliminado_en) || null;
        await api.enviarMensaje(atletaId, { texto, autor: yo, respondeA: cita?.id || null });
        aviso('Enviado al chat');
      } else await api.comentar({ atletaId, sesionId, checkinId, archivoId, texto, autor: yo, dibujo });
      setTexto(''); setDibujo(null);
      await hilo.recargar(true);
      alCambiar?.();
    } catch (err) { aviso(err.message, 'error'); } finally { setEnviando(false); }
  }

  // Una frase: al comentario, con el momento del vídeo delante, y su dibujo (si lo lleva) en ese momento
  const usarFrase = (f) => {
    const r = archivoId ? reproductorDe(archivoId) : null;
    const t = r ? Math.round(r.ahora() * 100) / 100 : null;
    const m = t != null ? textoMomento(t, true) : null;
    setTexto((x) => insertarFrase(x, f.texto, { momento: m }));
    if (f.dibujo && t != null) { const d = dibujoEnMomento(f.dibujo, t, dibujo); if (d) { setDibujo(d); r?.mostrar?.(d); } }
    area.current?.focus();
  };
  // «Guardar como frase»: lo escrito (sin los momentos) y el dibujo pendiente, para este ejercicio
  const textoFrase = limpiarTextoFrase(partirMomentos(texto).filter((p) => !p.momento).map((p) => p.texto).join(' '));
  const guardarComoFrase = async () => {
    try { await api.guardarFrase({ ejercicioId: ejercicio?.id || null, texto: textoFrase, dibujo: dibujo ? dibujoParaFrase(dibujo) : null }); aviso('Guardada como frase'); }
    catch (e) { aviso(e.message, 'error'); }
  };
  const lista = hilo.datos || [];
  const nombre = (autor) => (autor === yo ? 'Tú' : autor === 'coach' ? 'Tu coach' : nombreAtleta.split(' ')[0]);
  const mensajes = hilo.cargando && !hilo.datos ? <Cargando /> : !lista.length ? (vacio ? <p class="peq terciario">{vacio}</p> : null) : (
    <ol class="mensajes">
      {lista.map((c) => (
        <li key={c.id} class={`mensaje ${c.autor === yo ? 'mio' : 'suyo'}`}>
          <span class="quien">{nombre(c.autor)}</span>
          {/* v0.54: lo eliminado para todos, como en el chat; lo editado, con su «Editado» */}
          {c.eliminado_en ? <p class="burbuja-eliminada"><span aria-hidden="true">🚫 </span><em>Se eliminó este mensaje</em></p>
            : <p>{archivoId ? <TextoConMomentos texto={c.texto} archivoId={archivoId} /> : c.texto}</p>}
          {!c.eliminado_en && c.video_respuesta_id && <VideoRespuesta archivo={videosResp.datos?.[c.id] || (videosResp.cargando ? undefined : null)} deQuien={nombre(c.autor)} />}
          {!c.eliminado_en && dibujoValido(c.dibujo) && <BotonDibujo dibujo={c.dibujo} archivoId={archivoId} />}
          <span class="cuando">{cuando(c.creado_en)}{c.editado_en && !c.eliminado_en ? ', editado' : ''}{c.autor === yo && c.leido_en ? ', visto' : ''}</span>
        </li>
      ))}
    </ol>
  );
  const formulario = (
    <>
      {/* (2/1/2027, 165) el coach, en un vídeo de técnica: cómo va lo que le corrigió la última vez */}
      {yo === 'coach' && delVideo.datos && <EstadoTecnica video={delVideo.datos.video} alTexto={setTexto} />}
      <form class="responder" onSubmit={enviar}>
        <textarea ref={area} class="area" rows={2} aria-label={yo === 'coach' ? `Responder a ${nombreAtleta.split(' ')[0]}` : 'Escribir a tu coach'}
          placeholder={placeholder || (yo === 'coach' ? 'Responder…' : 'Escribe a tu coach…')} value={texto}
          onInput={(e) => setTexto(e.currentTarget.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) enviar(e); }} />
        <button class="btn btn-primario btn-icono" aria-label="Enviar" disabled={enviando || !texto.trim()}><Icono n="enviar" /></button>
      </form>
      {dibujo && (
        <div class="chip morado chip-dibujo"><Icono n="regla" /> Dibujo en {textoMomento(dibujo.t, true)}: {describirDibujo(dibujo, reproductorDe(archivoId)?.proporcion?.() || 1)}
          <button type="button" class="btn-texto mini" aria-label="Quitar el dibujo" onClick={() => setDibujo(null)}><Icono n="cerrar" /></button></div>
      )}
    </>
  );
  // (IA del iPhone, tercera tanda) lo último del atleta sin contestar: tu iPhone elige de tus respuestas guardadas
  const sinContestar = yo === 'coach' && pluginNativo('FbeApp')?.iaResponder ? mensajeSinContestar(lista) : null;
  const frases = (
    <>
      {sinContestar && !texto.trim() && (
        <TusFrasesIA mensaje={sinContestar} datos={{ nombre: primerNombre, ejercicio: variables?.ejercicio || ejercicio?.nombre || undefined }} clase="hilo-tf"
          alElegir={(t) => { setTexto(t); area.current?.focus(); }} />
      )}
      {yo === 'coach' && archivoId && !enChat && <ChipsFrases ejercicio={ejercicio} alElegir={usarFrase} />}
      {/* (v0.195) en «Revisar», tus frases de siempre a un toque (con su nombre) */}
      {yo === 'coach' && frasesRapidas?.length > 0 && (
        <div class="fila-envolver hilo-frases" role="group" aria-label="Frases rápidas">
          {frasesRapidas.slice(0, 6).map((fr) => {
            const t = rellenarFrase(fr, nombreAtleta, variables || {});
            return <button key={fr} type="button" class="chip hilo-frase" onClick={() => { setTexto((x) => (x.trim() ? `${x.trimEnd()} ${t}` : t)); area.current?.focus(); }}>{t}</button>;
          })}
        </div>
      )}
    </>
  );
  const guardar = con037.datos && textoFrase ? <button type="button" class="btn-texto mini" onClick={guardarComoFrase}><Icono n="mas" /> Guardar como frase{dibujo ? ' (con el dibujo)' : ''}</button> : null;
  const extras = (
    <div class="hilo-extras">
      {archivoId && !dibujando && (
        <button type="button" class="btn-texto mini" onClick={() => {
          const r = reproductorDe(archivoId);
          if (!r) return;
          setDibujando(true);
          r.dibujar((d) => { setDibujando(false); if (d) { setDibujo(d); const m = textoMomento(d.t, true); setTexto((x) => (x.includes(m) ? x : x.trim() ? `${x.trimEnd()}\n${m} ` : `${m} `)); area.current?.focus(); } });
        }}><Icono n="regla" /> Dibujar sobre el vídeo</button>
      )}
      {archivoId && (
        <button type="button" class="btn-texto mini" onClick={() => {
          const r = reproductorDe(archivoId);
          if (!r) return;
          const m = textoMomento(r.ahora(), true);
          setTexto((x) => (x.trim() ? `${x.trimEnd()}\n${m} ` : `${m} `));
          area.current?.focus();
        }}><Icono n="reloj" /> Comentar este momento</button>
      )}
      {yo === 'coach' && <button type="button" class="btn-texto mini responder-guardadas" onClick={() => setGuardadas(true)}><Icono n="rayo" /> Respuestas guardadas</button>}
      {/* (v0.197) en «Revisar», una respuesta ya redactada con sus datos */}
      {yo === 'coach' && borrador && <button type="button" class="btn-texto mini hilo-redactar" onClick={() => { setTexto((x) => (x.trim() ? `${x.trimEnd()} ${borrador}` : borrador)); area.current?.focus(); }}><Icono n="editar" /> Redactar con sus datos</button>}
      {/* (v0.196) en «Revisar», dictar la respuesta */}
      {yo === 'coach' && frasesRapidas && <Dictar alTexto={(t) => { setTexto((x) => (x.trim() ? `${x.trimEnd()} ${t}` : t)); area.current?.focus(); }} etiqueta="Dictar la respuesta" clase="btn-texto mini" />}
      {puedeVideo && (delVideo.datos.con038
        ? <button type="button" class="btn-texto mini" onClick={() => setConVideo(true)} aria-haspopup="dialog"><Icono n="camara" /> Responder con vídeo</button>
        : <span class="mini terciario">Responder con vídeo: Disponible tras la migración 038</span>)}
    </div>
  );
  const modales = (
    <>
      {conVideo && delVideo.datos?.video && (
        <ResponderConVideo video={delVideo.datos.video} autor={yo} nombre={yo === 'coach' ? primerNombre : 'tu coach'} alCerrar={() => setConVideo(false)}
          alEnviado={async () => { await hilo.recargar(true); alCambiar?.(); }} />
      )}
      {guardadas && (
        <HojaRespuestas nombre={primerNombre} texto={texto} alCerrar={() => setGuardadas(false)}
          alElegir={(t) => { setTexto((x) => (x.trim() ? `${x.trimEnd()}\n\n${t}` : t)); setGuardadas(false); }} />
      )}
    </>
  );
  return { mensajes, formulario, frases, guardar, extras, modales };
}

// Tus respuestas habituales: tocar una la pone en el cuadro ({nombre} = el nombre del atleta)
export function HojaRespuestas({ nombre, texto, alCerrar, alElegir }) {
  const { api, aviso } = useApp();
  const [ocupado, una] = useUnaVez();
  const lista = useCarga(() => api.respuestasGuardadas(), []);
  const [titulo, setTitulo] = useState('');
  const [editar, setEditar] = useState(false);
  const rellenar = (t) => rellenarHuecos(t, { nombre });
  // El nombre del atleta (palabra entera, también con tildes) pasa a ser {nombre}
  const comoPlantilla = (t) => {
    if (!nombre || nombre === 'Atleta') return t;
    const seguro = nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Sin «lookbehind» (Safari anterior a la 16.4 no lo entiende): se captura el carácter de antes y se devuelve
    return t.replace(new RegExp(`(^|[^\\p{L}])${seguro}(?!\\p{L})`, 'gu'), '$1{nombre}');
  };
  async function guardar() {
    try {
      await api.crear('respuestas_guardadas', { titulo: titulo.trim(), texto: comoPlantilla(texto.trim()), orden: (lista.datos?.length || 0) + 1 });
      setTitulo(''); aviso('Respuesta guardada'); lista.recargar(true);
    } catch (e) { aviso(e.message, 'error'); }
  }
  return (
    <Hoja titulo="Respuestas guardadas" alCerrar={alCerrar}>
      {lista.cargando && !lista.datos ? <Cargando /> : !lista.datos?.length ? (
        <div class="pila-s">
          <p class="secundario">Aún no tienes respuestas guardadas. Escribe una en el cuadro y guárdala aquí, o empieza con unas de ejemplo y edítalas a tu gusto.</p>
          <button class="btn" style="justify-self:start" disabled={ocupado} onClick={() => una(async () => {
            try { for (const [i, [t, x]] of RESPUESTAS_EJEMPLO.entries()) await api.crear('respuestas_guardadas', { titulo: t, texto: x, orden: i + 1 }); await lista.recargar(true); }
            catch (e) { aviso(e.message, 'error'); }
          })}><Icono n="mas" /> Añadir las de ejemplo</button>
        </div>
      ) : (
        <>
          <div class="lista-elegir">
            {lista.datos.map((r) => (
              <div key={r.id} class="respuesta-guardada">
                <button onClick={() => alElegir(rellenar(r.texto))} disabled={editar}>
                  <span style="font-weight:600">{r.titulo}</span>
                  <span class="mini terciario">{rellenar(r.texto).slice(0, 110)}{r.texto.length > 110 ? '…' : ''}</span>
                </button>
                {editar && <button class="btn btn-icono plano btn-peligro" aria-label={`Quitar «${r.titulo}»`} onClick={async () => { await api.borrar('respuestas_guardadas', r.id); lista.recargar(true); }}><Icono n="basura" /></button>}
              </div>
            ))}
          </div>
          <button class="btn-texto" style="justify-self:start" onClick={() => setEditar(!editar)}>{editar ? 'Hecho' : 'Quitar alguna'}</button>
        </>
      )}
      {texto.trim() && (
        <div class="panel-pad nota pila-s">
          <span class="peq">Guardar lo que has escrito como respuesta{nombre && texto.includes(nombre) ? ` (su nombre se guardará como «{nombre}»)` : ''}:</span>
          <div class="fila" style="gap:8px">
            <input class="entrada" aria-label="Título de la respuesta" placeholder="Título, por ejemplo: Sube la carga" maxLength={80} value={titulo} onInput={(e) => setTitulo(e.currentTarget.value)} />
            <button class="btn btn-primario" disabled={!titulo.trim()} onClick={guardar}>Guardar</button>
          </div>
        </div>
      )}
      <p class="mini terciario">Escribe {'{nombre}'} donde quieras que vaya el nombre del atleta.</p>
    </Hoja>
  );
}
