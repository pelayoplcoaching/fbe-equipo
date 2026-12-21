import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Fragment } from 'preact';
import { CabeceraGrande, useApp, useCarga, Siluetas, Icono, Avatar, ErrorCaja, Vacio, Hoja, cuando, useSondeo } from '../comunes.jsx';
import { Chat } from '../Chat.jsx';
import { BandaDemo } from '../App.jsx';
import { ordenarConversaciones, filtrarConversaciones, vistaPrevia, leerBorrador, resaltar, normalLetras, medioDe } from '../../logica/mensajes.js';
import { soloBotones } from '../ajustes.js';
import { vibrar } from '../hapticos.js';
import { tramoConversacion } from '../../logica/chat-mas.js';
import { silenciado, textoSilencio } from '../../logica/chat.js';
import { chipsResumenChat } from '../../logica/cierre.js';
import { conTransicion } from '../transiciones.js';
import { useAtras } from '../atras.js';
import { HojaDifusion } from './Difusion.jsx';
import { HojaSilenciar } from '../chat/InfoContacto.jsx';
import { useEstrecha } from '../BarraMas.jsx';
import { cacheChat } from '../../datos/cacheChat.js';
import { useMarcaPagina } from '../marca-pagina.js';
// (155) el aviso de ausencia y las etiquetas de las conversaciones
import { HojaAusencia } from './Ausencia.jsx';
import { perezoso } from '../perezoso.jsx';
import { esPreguntaDeAtletas } from '../../logica/busca-atletas.js';
import { ETIQUETAS_CHAT, etiquetasDe, alternarEtiqueta, nombreEtiqueta, diaLargo } from '../../logica/chat-tanda2.js';

// Mensajes del coach (v0.18): una conversación por atleta, como la lista de chats de WhatsApp.
// v0.54, más WhatsApp: fijar (3), archivar (con su fila «Archivados» arriba; un mensaje nuevo del atleta la saca),
// «Marcar como no leído», los filtros «Todos / No leídos / Fijados», buscar por nombre y en el texto de los mensajes, y
// en cada fila la foto, el nombre, la hora, el último mensaje (con ✓/✓✓ en lo tuyo y «📷 Foto»), lo sin leer,
// «escribiendo…» y «Borrador: …». Lo de fijar, archivar y «no leído» se guarda en la base (conversacion_estado: solo
// lo ve el coach).
// v0.55: el chat entra y sale deslizándose desde la derecha (en el móvil), 🔇 en las silenciadas (y «Silenciar» en sus
// opciones), «Nuevo mensaje de difusión» y, al tocar una notificación, se abre esa conversación.
// (21/12/2026) «Busca en lo que te escriben»: también en las notas de sus sesiones y sus check-ins
const LoEscrito = perezoso(() => import('./LoEscrito.jsx'), 'LoEscrito', { mientras: null });
const FILTROS = [['todos', 'Todos'], ['no-leidos', 'No leídos'], ['fijados', 'Fijados']];
const almacen = () => { try { return window.localStorage; } catch { return null; } };
const ICONO_ULTIMO = { foto: 'imagen', video: 'video', documento: 'documento', archivo: 'documento', audio: 'micro' };

export function Conversaciones({ abrirAtleta, alCambiar, peticion = null }) {
  const { api, perfil, aviso } = useApp();
  // (pulido 4) al volver a Mensajes se enseña al momento la última lista y se pone al día por detrás
  const lista = useCarga(() => api.conversaciones(), [], { recuerdo: `conversaciones:${api.uid()}` });
  const [abierta, setAbierta] = useState(null); // { atleta, saltarA }
  const [buscar, setBuscar] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [archivadas, setArchivadas] = useState(false);
  const [opciones, setOpciones] = useState(null); // la fila con su hoja de opciones
  const [vuelta, setVuelta] = useState(0);        // para releer los borradores al volver de un chat
  const [difusion, setDifusion] = useState(false);
  const [silenciar, setSilenciar] = useState(null); // la fila a silenciar (elegir cuánto)
  // (155) el aviso de ausencia (si la base lo tiene) y las etiquetas
  const con155 = useCarga(() => Promise.resolve(api.chat155?.()).catch(() => false), []);
  const ausencia = useCarga(() => (con155.datos === true ? api.ausenciaCoach() : Promise.resolve(null)), [con155.datos]);
  const [hojaAusencia, setHojaAusencia] = useState(false);
  // (diseño) En un ordenador con la ventana ancha, la lista a la izquierda y la conversación abierta a la derecha, a la
  // vez. En el móvil y en ventanas estrechas, como siempre: la conversación sustituye a la lista.
  const dos = !useEstrecha(1099);
  useMarcaPagina('hay-mensajes-dos', dos);
  // Pulido 3: en el móvil, «atrás» con una conversación abierta vuelve a la lista
  const volverRef = useRef(null);
  useAtras(!!abierta && !dos, () => volverRef.current?.(), 2);
  const silencios = useCarga(() => api.silencios(), [vuelta]);
  const recargar = useRef(null);
  recargar.current = lista.recargar;
  // (revisión) En este móvil no se guarda la copia del chat de quien ya no está (borrado o de baja)
  useEffect(() => {
    if (!lista.datos || !perfil?.id) return;
    cacheChat().purgar(perfil.id, { conservar: lista.datos.filter((r) => r.atleta.estado !== 'baja').map((r) => r.atleta.id) }).catch(() => {});
  }, [lista.datos]);
  // (una vez por petición: al volver a la lista, no se vuelve a abrir esa conversación)
  const atendida = useRef(null);
  useEffect(() => {
    if (!peticion?.atletaId || atendida.current === peticion.id) return;
    const a = lista.datos?.find((x) => x.atleta.id === peticion.atletaId)?.atleta;
    if (a) { atendida.current = peticion.id; abrir(a); }
  }, [peticion?.id, lista.datos]);
  // Al momento: por Realtime o notificación, y por si acaso cada medio minuto (cada vez menos si no tocas nada: useSondeo)
  useEffect(() => {
    let t = null;
    const pronto = () => { clearTimeout(t); t = setTimeout(() => recargar.current?.(true), 300); };
    for (const ev of ['fbe-mensaje', 'fbe-notificacion', 'fbe-cambio']) window.addEventListener(ev, pronto);
    return () => { clearTimeout(t); for (const ev of ['fbe-mensaje', 'fbe-notificacion', 'fbe-cambio']) window.removeEventListener(ev, pronto); };
  }, []);
  useSondeo(() => recargar.current?.(true), 30000);

  // «escribiendo…» en cada fila (el canal privado de cada conversación; sin él, nada)
  const filasTodas = useMemo(() => ordenarConversaciones(lista.datos || []), [lista.datos]);
  const escribiendo = useEscribiendo(abierta && !dos ? [] : filasTodas.map((x) => x.atleta.id).filter((id) => id !== abierta?.atleta.id).slice(0, 40));

  // Buscar en los mensajes (en la base, solo el coach), con una pausa al escribir
  const q = buscar.trim();
  const [enMensajes, setEnMensajes] = useState({ q: '', filas: [] });
  useEffect(() => {
    if (q.length < 2 || esPreguntaDeAtletas(q)) { setEnMensajes({ q: '', filas: [] }); return undefined; }
    const t = setTimeout(() => { api.buscarMensajes(q).then((filas) => setEnMensajes({ q, filas })).catch((e) => { setEnMensajes({ q, filas: [] }); aviso(e.message, 'error'); }); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  async function abrir(atleta, saltarA = null) {
    if (dos) { setAbierta({ atleta, saltarA }); setVuelta((v) => v + 1); } else conTransicion(() => setAbierta({ atleta, saltarA }), 'abrir');
    const e = (lista.datos || []).find((x) => x.atleta.id === atleta.id)?.estado;
    if (e?.no_leida) api.cambiarEstadoConversacion(atleta.id, { noLeida: false }).then(() => lista.recargar(true)).catch(() => {});
  }
  async function cambiarSilencio(fila, opcion) {
    setOpciones(null); setSilenciar(null);
    try { await api.silenciar(fila.atleta.id, opcion); aviso(opcion ? `${fila.atleta.nombre.split(' ')[0]}: silenciada` : 'Notificaciones activadas'); await silencios.recargar(true); }
    catch (err) { aviso(err.message, 'error'); }
  }
  // (155, W10) una etiqueta, sí o no (la hoja sigue abierta: se pueden poner varias)
  async function cambiarEtiqueta(fila, k) {
    const nuevas = alternarEtiqueta(etiquetasDe(fila.estado), k);
    setOpciones({ ...fila, estado: { ...(fila.estado || {}), etiquetas: nuevas } });
    try { await api.cambiarEstadoConversacion(fila.atleta.id, { etiquetas: nuevas }); await lista.recargar(true); }
    catch (err) { aviso(err.message, 'error'); setOpciones(fila); }
  }
  async function cambiarEstado(fila, cambios, hecho) {
    setOpciones(null);
    try { await api.cambiarEstadoConversacion(fila.atleta.id, cambios); aviso(hecho); await lista.recargar(true); alCambiar?.(); }
    catch (err) { aviso(err.message, 'error'); }
  }

  // (054) el resumen de la semana del atleta abierto (si la base ya tiene la 054; si no, sin chips)
  const resumenAbierta = useCarga(() => (abierta ? api.resumenSemanaAtleta(abierta.atleta.id).catch(() => null) : Promise.resolve(null)), [abierta?.atleta.id]);
  let chat = null;
  if (abierta) {
    const a = abierta.atleta;
    const volver = () => { conTransicion(() => setAbierta(null), 'cerrar'); setVuelta((v) => v + 1); lista.recargar(true); alCambiar?.(); };
    volverRef.current = volver;
    chat = (
      <Chat key={a.id} atletaId={a.id} nombreAtleta={a.nombre} fotoOtro={a.foto} perfilOtro={a.perfil_id || null} saltarA={abierta.saltarA}
        alCambiar={() => { lista.recargar(true); alCambiar?.(); }} alLeer={() => { lista.recargar(true); alCambiar?.(); }}
        irContexto={(ctx) => abrirAtleta(a.id, ctx.tipo === 'sesion' ? 'registro' : ctx.tipo === 'checkin' ? 'seguimiento' : 'videos')}
        cabecera={{
          izquierda: <>{!dos && <button class="btn btn-icono plano" onClick={volver} aria-label="Volver a mensajes"><Icono n="atras" /></button>}<Avatar nombre={a.nombre} foto={a.foto} ampliable perfilId={a.perfil_id || null} /></>,
          titulo: a.nombre, sub: a.objetivo || '', verFicha: () => abrirAtleta(a.id, 'programa'),
          derecha: <button class="btn btn-peq" onClick={() => abrirAtleta(a.id, 'programa')}>Ficha</button>,
          // (054) los chips de su semana; cada uno lleva a la parte de la ficha que toca
          resumen: resumenAbierta.datos ? chipsResumenChat(resumenAbierta.datos) : [],
          verResumen: (k) => abrirAtleta(a.id, k === 'videos' ? 'videos' : k === 'abiertas' || k === 'sesiones' || k === 'rpe' ? 'registro' : 'seguimiento'),
        }} />
    );
    if (!dos) return <BordeVolver alVolver={volver}><div class="contenido coach chat-pagina">{chat}</div></BordeVolver>;
  }

  const nq = normalLetras(q);
  const porNombre = (x) => !nq || normalLetras(x.atleta.nombre).includes(nq);
  const nArchivadas = filasTodas.filter((x) => x.estado?.archivada_en).length;
  // (155) las etiquetas que se usan, como filtros más («et:pago»…)
  const etiquetasUsadas = ETIQUETAS_CHAT.filter((e) => filasTodas.some((x) => etiquetasDe(x.estado).includes(e.k)));
  const filtroEt = !q && filtro.startsWith('et:') ? filtro.slice(3) : null;
  const filas = filtrarConversaciones(filasTodas, q || filtroEt ? 'todos' : filtro, { archivadas: archivadas && !q }).filter(porNombre)
    .filter((x) => !filtroEt || etiquetasDe(x.estado).includes(filtroEt));
  const nFijadas = filasTodas.filter((x) => x.estado?.fijada_en).length;
  const sinLeer = (lista.datos || []).reduce((t, x) => t + x.sinLeer, 0);
  const A = Object.fromEntries((lista.datos || []).map((x) => [x.atleta.id, x.atleta]));
  const mensajesEncontrados = enMensajes.q && enMensajes.q === q ? enMensajes.filas.filter((m) => A[m.atleta_id]) : [];
  const titulo = (
    <>
      <div class="titulo"><h1>{archivadas ? 'Archivados' : 'Mensajes'}</h1><div class="sub">{archivadas ? `${nArchivadas} ${nArchivadas === 1 ? 'conversación' : 'conversaciones'}` : sinLeer ? `${sinLeer} sin leer` : 'Al día'}</div></div>
      {archivadas && <button type="button" class="btn btn-peq" onClick={() => setArchivadas(false)}><Icono n="atras" /> Todas</button>}
    </>
  );
  const pantalla = (
    <div class="contenido coach">
      {/* A dos paneles, la cabecera de la lista no es la de la página (la del chat sí: es la que el chat mide) */}
      {dos ? <div class="mensajes-cab">{titulo}</div> : <CabeceraGrande>{titulo}</CabeceraGrande>}
      <BandaDemo />
      <ErrorCaja error={lista.error} reintentar={lista.recargar} />
      <div class="buscador"><Icono n="buscar" /><input class="entrada" type="search" placeholder="Buscar atleta, mensaje o «¿quién…?»" aria-label="Buscar atleta o mensaje" value={buscar} onInput={(e) => setBuscar(e.currentTarget.value)} /></div>
      {!q && !archivadas && (
        <div class="selector-chips conv-filtros" role="group" aria-label="Qué conversaciones ver">
          {FILTROS.map(([v, t]) => <button type="button" key={v} aria-pressed={filtro === v ? 'true' : 'false'} onClick={() => setFiltro(v)}>{t}</button>)}
          {etiquetasUsadas.map((e) => <button type="button" key={e.k} class={`cht2-filtro-et cht2-et-${e.k}`} aria-pressed={filtro === `et:${e.k}` ? 'true' : 'false'} onClick={() => setFiltro(filtro === `et:${e.k}` ? 'todos' : `et:${e.k}`)}>{e.t}</button>)}
        </div>
      )}
      {/* (155, W8) el aviso de ausencia */}
      {!q && !archivadas && con155.datos === true && (
        <button type="button" class="conv-difusion cht2-conv-ausencia" onClick={() => setHojaAusencia(true)}>
          <span class="ico" aria-hidden="true"><Icono n="sol" /></span>
          <span class="pila-xs"><strong>Aviso de ausencia</strong><span class="mini secundario">{ausencia.datos ? `Puesto hasta ${diaLargo(ausencia.datos.hasta)}` : 'Para vacaciones: tus atletas lo ven encima de su chat'}</span></span>
          <Icono n="derecha" class="cola" />
        </button>
      )}
      {!q && !archivadas && (
        <button type="button" class="conv-difusion" onClick={() => setDifusion(true)}>
          <span class="ico" aria-hidden="true"><Icono n="altavoz" /></span><strong>Nuevo mensaje de difusión</strong><Icono n="derecha" class="cola" />
        </button>
      )}
      {lista.cargando && !lista.datos ? <Siluetas forma="filas" n={5} texto="Cargando las conversaciones" /> : (
        <>
          {!q && !archivadas && nArchivadas > 0 && (
            <button type="button" class="conv-archivados" onClick={() => setArchivadas(true)}>
              <span class="ico" aria-hidden="true"><Icono n="bandeja" /></span><strong>Archivados</strong><span class="num secundario">{nArchivadas}</span>
            </button>
          )}
          {!filas.length ? (
            <div class="panel"><Vacio ilustracion="mensajes" imagen="vacio-mensajes" icono="mensaje" titulo={q ? 'Ningún atleta con ese nombre' : archivadas ? 'Nada archivado' : filtro === 'no-leidos' ? 'Todo leído' : filtro === 'fijados' ? 'Sin conversaciones fijadas' : 'Sin conversaciones'}>
              {q ? (q.length >= 2 ? 'Mira abajo si sale en algún mensaje.' : 'Escribe al menos dos letras.') : filtro === 'fijados' ? 'Fija hasta 3 desde las opciones de cada conversación.' : !lista.datos?.length ? 'Cuando des de alta a un atleta, su chat aparecerá aquí.' : 'Nada por aquí.'}
            </Vacio></div>
          ) : (
            <div class="panel">
              {q && <h2 class="conv-titulo-busqueda mini terciario">Chats</h2>}
              <ul class="lista conversaciones">
                {filas.map((fila, i) => {
                  const tramo = !q && filtro === 'todos' && !archivadas ? tramoConversacion(fila) : null;
                  const otro = tramo && (i === 0 || tramoConversacion(filas[i - 1]) !== tramo);
                  return (
                    <Fragment key={fila.atleta.id}>
                      {otro && <li class={`conv-tramo ${i === 0 ? 'primero' : ''}`}><span class="mini">{tramo}</span></li>}
                      <FilaConversacion fila={fila} perfilId={perfil?.id} escribiendo={escribiendo.has(fila.atleta.id)} vuelta={vuelta} consulta={q} silencio={silencios.datos?.[fila.atleta.id] || null}
                        actual={dos && abierta?.atleta.id === fila.atleta.id} alAbrir={() => abrir(fila.atleta)} alOpciones={() => setOpciones(fila)}
                        alArchivar={() => cambiarEstado(fila, { archivada: !fila.estado?.archivada_en }, fila.estado?.archivada_en ? 'Ya no está archivada' : 'Archivada: vuelve sola si te escribe')}
                        alLeido={() => ((fila.sinLeer > 0 || fila.estado?.no_leida)
                          ? (fila.estado?.no_leida ? cambiarEstado(fila, { noLeida: false }, 'Marcada como leída') : abrir(fila.atleta))
                          : cambiarEstado(fila, { noLeida: true }, 'Marcada como no leída'))} />
                    </Fragment>
                  );
                })}
              </ul>
            </div>
          )}
          {q.length >= 3 && <LoEscrito q={q} atletas={A} abrirMensaje={(a, id) => abrir(a, id)} abrirAtleta={abrirAtleta} />}
          {q.length >= 2 && !esPreguntaDeAtletas(q) && (
            <section class="seccion" aria-labelledby="conv-en-mensajes">
              <h2 id="conv-en-mensajes" class="mini terciario conv-titulo-busqueda">Mensajes</h2>
              {enMensajes.q !== q ? <p class="peq terciario">Buscando…</p> : !mensajesEncontrados.length ? <p class="peq terciario">Ningún mensaje con «{q}».</p> : (
                <div class="panel">
                  <ul class="lista conversaciones">
                    {mensajesEncontrados.map((m) => (
                      <li key={m.id}>
                        <button type="button" class="conversacion conv-resultado" onClick={() => abrir(A[m.atleta_id], m.id)}>
                          <Avatar nombre={A[m.atleta_id].nombre} foto={A[m.atleta_id].foto} clase="grande" />
                          <span class="conv-texto">
                            <span class="conv-cab"><strong>{A[m.atleta_id].nombre}</strong><span class="mini terciario">{cuando(m.creado_en)}</span></span>
                            <span class="conv-ultimo">{m.autor === 'coach' && <span class="terciario">Tú: </span>}{resaltar(m.texto.replace(/\s+/g, ' '), q).map((p, i) => (p.marca ? <mark key={i} class="chat-marca">{p.v}</mark> : <Fragment key={i}>{p.v}</Fragment>))}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
        </>
      )}
      {difusion && <HojaDifusion alCerrar={() => setDifusion(false)} alEnviado={() => { lista.recargar(true); alCambiar?.(); }} />}
      {hojaAusencia && <HojaAusencia actual={ausencia.datos} nombre={(perfil?.nombre || 'Tu coach').split(' ')[0]} alCerrar={() => setHojaAusencia(false)} alCambio={() => ausencia.recargar(true)} />}
      {silenciar && <HojaSilenciar alCerrar={() => setSilenciar(null)} alElegir={(o) => cambiarSilencio(silenciar, o)} />}
      {opciones && (
        <Hoja titulo={opciones.atleta.nombre} alCerrar={() => setOpciones(null)}>
          {con155.datos === true && (
            <div class="cht2-etiquetas-elegir" role="group" aria-label="Etiquetas (solo las ves tú)">
              <p class="mini secundario">Etiquetas (solo las ves tú)</p>
              <div class="fila-envolver">
                {ETIQUETAS_CHAT.map((e) => (
                  <button type="button" key={e.k} class={`cht2-et cht2-et-${e.k}`} aria-pressed={etiquetasDe(opciones.estado).includes(e.k) ? 'true' : 'false'} onClick={() => cambiarEtiqueta(opciones, e.k)}>{e.t}</button>
                ))}
              </div>
            </div>
          )}
          <ul class="lista hoja-acciones">
            {!opciones.estado?.archivada_en && (
              <li><button type="button" class="accion-fila" disabled={!opciones.estado?.fijada_en && nFijadas >= 3}
                onClick={() => cambiarEstado(opciones, { fijada: !opciones.estado?.fijada_en }, opciones.estado?.fijada_en ? 'Ya no está fijada' : 'Fijada arriba')}>
                <span class="ico"><Icono n="chincheta" /></span>
                <span class="pila-xs"><strong>{opciones.estado?.fijada_en ? 'Desfijar' : 'Fijar arriba'}</strong>{!opciones.estado?.fijada_en && nFijadas >= 3 && <span class="peq secundario">Ya tienes 3 fijadas: desfija alguna antes</span>}</span><span />
              </button></li>
            )}
            <li><button type="button" class="accion-fila" onClick={() => cambiarEstado(opciones, { archivada: !opciones.estado?.archivada_en }, opciones.estado?.archivada_en ? 'Ya no está archivada' : 'Archivada: vuelve sola si te escribe')}>
              <span class="ico"><Icono n="bandeja" /></span><span class="pila-xs"><strong>{opciones.estado?.archivada_en ? 'Desarchivar' : 'Archivar'}</strong>{!opciones.estado?.archivada_en && <span class="peq secundario">Sale de la lista hasta que te vuelva a escribir</span>}</span><span />
            </button></li>
            <li><button type="button" class="accion-fila" onClick={() => { const f = opciones; if (silenciado(silencios.datos?.[f.atleta.id])) cambiarSilencio(f, null); else { setOpciones(null); setSilenciar(f); } }}>
              <span class="ico"><Icono n={silenciado(silencios.datos?.[opciones.atleta.id]) ? 'campana' : 'silencio'} /></span>
              <span class="pila-xs"><strong>{silenciado(silencios.datos?.[opciones.atleta.id]) ? 'Activar las notificaciones' : 'Silenciar'}</strong><span class="peq secundario">{textoSilencio(silencios.datos?.[opciones.atleta.id]) || 'Sin avisos de esta conversación (sigue contando como sin leer)'}</span></span><span />
            </button></li>
            {opciones.estado?.no_leida ? (
              <li><button type="button" class="accion-fila" onClick={() => cambiarEstado(opciones, { noLeida: false }, 'Marcada como leída')}><span class="ico"><Icono n="hecho" /></span><span class="pila-xs"><strong>Marcar como leído</strong></span><span /></button></li>
            ) : opciones.sinLeer === 0 && (
              <li><button type="button" class="accion-fila" onClick={() => cambiarEstado(opciones, { noLeida: true }, 'Marcada como no leída')}><span class="ico"><Icono n="mensaje" /></span><span class="pila-xs"><strong>Marcar como no leído</strong><span class="peq secundario">Para acordarte de contestar</span></span><span /></button></li>
            )}
          </ul>
        </Hoja>
      )}
    </div>
  );
  if (!dos) return pantalla;
  return (
    <div class="mensajes-dos">
      {pantalla}
      <div class="chat-pagina mensajes-chat">
        {chat || <div class="mensajes-vacio"><Vacio ilustracion="mensajes" imagen="vacio-mensajes" titulo="Elige una conversación">Se abre aquí, con la lista siempre a la vista.</Vacio></div>}
      </div>
    </div>
  );
}

// Una fila de la lista: tocarla abre el chat; mantenerla pulsada (o el botón derecho, o «Opciones») abre sus opciones
function FilaConversacion({ fila, perfilId, escribiendo, vuelta, consulta, silencio = null, actual = false, alAbrir, alOpciones, alArchivar = null, alLeido = null }) {
  const { atleta, ultimo, sinLeer: n, estado } = fila;
  const borrador = useMemo(() => leerBorrador(almacen(), perfilId, atleta.id)?.texto || null, [perfilId, atleta.id, vuelta]);
  const prev = vistaPrevia(ultimo, { borrador });
  const medio = prev && !prev.borrador ? medioDe(ultimo) : null;
  const largo = useRef(null);
  const suprimir = useRef(false);
  // (mensajes con la app oficial, B68) deslizar la fila: a la izquierda, archivar; a la derecha, «leído» o «no leído». Lo mismo
  // está en sus opciones (y con «Solo botones», solo ahí)
  const boton = useRef(null);
  const gesto = useRef(null);
  const bajar = (e) => {
    if (e.pointerType === 'mouse') return;
    clearTimeout(largo.current); largo.current = setTimeout(() => { suprimir.current = true; alOpciones(); }, 500);
    gesto.current = soloBotones() || (!alArchivar && !alLeido) ? null : { x0: e.clientX, y0: e.clientY, dx: 0, activo: false, umbral: false, id: e.pointerId };
  };
  const cancelar = () => clearTimeout(largo.current);
  const mover = (e) => {
    if (Math.abs(e.movementY) > 4) cancelar();
    const g = gesto.current;
    if (!g) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) cancelar();
    if (!g.activo && Math.abs(dx) > 14 && Math.abs(dy) < 14) { g.activo = true; try { boton.current?.setPointerCapture?.(g.id); } catch { /* */ } }
    if (!g.activo) return;
    g.dx = Math.max(-120, Math.min(120, dx));
    const el = boton.current;
    el.style.transform = `translateX(${g.dx}px)`;
    el.parentNode.dataset.lado = g.dx < 0 ? 'izq' : 'der';
    const pasa = Math.abs(g.dx) > 80;
    if (pasa !== g.umbral) { g.umbral = pasa; el.parentNode.classList.toggle('umbral', pasa); if (pasa) vibrar('toque'); }
    suprimir.current = true;
  };
  const soltar = () => {
    cancelar();
    const g = gesto.current;
    gesto.current = null;
    if (!g?.activo) return;
    const el = boton.current;
    el.style.transform = '';
    el.parentNode.classList.remove('umbral');
    delete el.parentNode.dataset.lado;
    setTimeout(() => { suprimir.current = false; }, 350);
    if (g.dx < -80) alArchivar?.(); else if (g.dx > 80) alLeido?.();
  };
  const noLeida = n > 0 || !!estado?.no_leida;
  const nombre = consulta ? resaltar(atleta.nombre, consulta).map((p, i) => (p.marca ? <mark key={i} class="chat-marca">{p.v}</mark> : <Fragment key={i}>{p.v}</Fragment>)) : atleta.nombre;
  return (
    <li class={`conv-fila ${escribiendo ? 'escribe' : ''}`}>
      {(alArchivar || alLeido) && <span class="conv-desliza izq" aria-hidden="true"><Icono n="bandeja" /></span>}
      {(alArchivar || alLeido) && <span class="conv-desliza der" aria-hidden="true"><Icono n={noLeida ? 'hecho' : 'mensaje'} /></span>}
      <button ref={boton} class={`conversacion ${noLeida ? 'sin-leer' : ''} ${estado?.fijada_en ? 'fijada' : ''}${actual ? ' actual' : ''}`} aria-current={actual ? 'true' : undefined} onClick={() => { if (suprimir.current) { suprimir.current = false; return; } alAbrir(); }}
        onPointerDown={bajar} onPointerUp={soltar} onPointerCancel={soltar} onPointerMove={mover}
        onContextMenu={(e) => { e.preventDefault(); cancelar(); alOpciones(); }}>
        <Avatar nombre={atleta.nombre} foto={atleta.foto} clase="grande" />
        <span class="conv-texto">
          <span class="conv-cab"><strong>{nombre}</strong>{etiquetasDe(estado).length > 0 && <span class="cht2-et-fila">{etiquetasDe(estado).map((k) => <span key={k} class={`cht2-et-mini cht2-et-${k}`}>{nombreEtiqueta(k)}</span>)}</span>}<span class="conv-hora mini terciario">{silenciado(silencio) && <Icono n="silencio" titulo="Silenciada" class="conv-silencio" />}{estado?.fijada_en && <Icono n="chincheta" titulo="Fijada" />}{ultimo && cuando(ultimo.creado_en)}</span></span>
          <span class="conv-ultimo">
            {escribiendo ? <span class="conv-escribiendo">escribiendo…</span>
              : !prev ? <span class="terciario">Sin mensajes todavía</span>
              : prev.borrador ? <><span class="conv-borrador"><Icono n="editar" />Borrador:</span> {prev.texto}</>
              : <>{prev.mio && <span class={`visto ${prev.visto ? 'leido' : prev.entregado ? 'entregado' : ''}`} aria-label={prev.visto ? 'Tú, visto:' : prev.entregado ? 'Tú, entregado:' : 'Tú, enviado:'}>{prev.visto || prev.entregado ? '✓✓' : '✓'} </span>}{medio && !prev.eliminado ? <><Icono n={ICONO_ULTIMO[medio]} class="conv-medio" /><span>{prev.texto.replace(/^\S+\s/u, '')}{medio === 'audio' && ultimo.archivo?.duracion_seg ? ` · ${Math.floor(ultimo.archivo.duracion_seg / 60)}:${String(Math.round(ultimo.archivo.duracion_seg % 60)).padStart(2, '0')}` : ''}</span></> : <span class={prev.eliminado ? 'conv-eliminado' : ''}>{prev.texto}</span>}</>}
          </span>
        </span>
        {n > 0 ? <span key={n} class="conv-n num" aria-label={`${n} sin leer`}>{n}</span> : estado?.no_leida ? <span class="conv-n conv-punto" role="img" aria-label="Marcada como no leída" /> : null}
      </button>
      <button type="button" class="btn btn-icono plano conv-opciones" aria-label={`Opciones de la conversación con ${atleta.nombre}`} onClick={alOpciones}><Icono n="opciones" /></button>
    </li>
  );
}

// Quién está escribiendo (por los canales privados de esas conversaciones): un Set de atleta_id
function useEscribiendo(ids) {
  const { api } = useApp();
  const [quien, setQuien] = useState(new Set());
  const clave = [...ids].sort().join(',');
  useEffect(() => {
    let vivo = true;
    const tiempos = new Map();
    const handles = [];
    const quitar = (id) => { tiempos.delete(id); setQuien((s) => { if (!s.has(id)) return s; const n = new Set(s); n.delete(id); return n; }); };
    api.miPresencia().catch(() => ({ visible: true })).then(({ visible }) => {
      if (!vivo) return;
      for (const id of ids) {
        const h = api.canalChat(id, {
          rol: 'coach', visible,
          alEscribir: (r) => {
            if (r === 'coach') return;
            clearTimeout(tiempos.get(id));
            tiempos.set(id, setTimeout(() => quitar(id), 5000));
            setQuien((s) => (s.has(id) ? s : new Set([...s, id])));
          },
          alCambio: () => {},
        });
        if (h) handles.push(h);
      }
    });
    const releer = () => { for (const id of [...tiempos.keys()]) quitar(id); };
    window.addEventListener('fbe-mensaje', releer);
    return () => { vivo = false; for (const h of handles) h.soltar(); for (const t of tiempos.values()) clearTimeout(t); window.removeEventListener('fbe-mensaje', releer); };
  }, [clave]);
  return quien;
}

// (mensajes con la app oficial, B45) en el móvil, el gesto de volver: desde el borde izquierdo, el chat sigue al dedo y, al
// soltarlo pasada una cuarta parte de la pantalla, vuelve a la lista (el botón ← sigue ahí; con «Solo botones», solo él)
function BordeVolver({ alVolver, children }) {
  const caja = useRef(null);
  const g = useRef(null);
  const bajar = (e) => { g.current = e.pointerType === 'touch' && e.clientX < 16 && !e.target.closest?.('.burbuja') && !soloBotones() ? { x0: e.clientX, y0: e.clientY, dx: 0, activo: false, id: e.pointerId } : null; };
  const mover = (e) => {
    const x = g.current;
    if (!x) return;
    const dx = e.clientX - x.x0, dy = e.clientY - x.y0;
    if (!x.activo) { if (Math.abs(dy) > 14) { g.current = null; return; } if (dx > 12) { x.activo = true; try { caja.current?.setPointerCapture?.(x.id); } catch { /* */ } } else return; }
    x.dx = Math.max(0, dx);
    if (caja.current) { caja.current.style.transform = `translateX(${x.dx}px)`; caja.current.classList.add('volviendo'); }
  };
  const soltar = () => {
    const x = g.current;
    g.current = null;
    if (!x?.activo || !caja.current) return;
    caja.current.classList.remove('volviendo');
    caja.current.style.transform = '';
    if (x.dx > window.innerWidth / 4) { vibrar('toque'); alVolver(); }
  };
  return <div ref={caja} class="borde-volver" onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}>{children}</div>;
}
