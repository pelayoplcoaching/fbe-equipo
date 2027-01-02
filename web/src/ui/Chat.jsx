import { leerTarjetaInforme, textoMes } from '../logica/informeTecnica.js';
import { HojaInforme } from './tecnica/InformeMes.jsx';
import { Component, Fragment } from 'preact';
import { tecladoNativo, barraTeclado } from './teclado-nativo.js';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Cargando, Hoja, cuando, Vacio, copiar, Pestanas, useSondeo } from './comunes.jsx';
import { Hilo, HojaRespuestas } from './Hilo.jsx';
import { VerArchivo, capturarPoster } from './Archivos.jsx';
import { LIMITE_ARCHIVO_MB } from '../datos/api.js';
import { aISO, fmtProgramado } from '../logica/fechas.js';
import { TextoChat } from './Enlaces.jsx';
import { HojaProgramar } from './Programar.jsx';
import { gruposChat } from '../logica/visual.js';
import { sinMovimiento } from './transiciones.js';
import { leerAjustes, soloBotones } from './ajustes.js';
import { vibrar } from './hapticos.js';
import {
  REACCIONES_CHAT, MAX_FOTOS, extractoCita, separadorNoLeidos, textoNoLeidos, coincidencias, resumenReacciones, puedeEditar, puedeEliminar,
  puedeReaccionar, infoMensaje, estadoConexion, enlacesDe, mediosDe, consultaRapida, filtrarRapidas, leerBorrador, guardarBorrador, borrarBorrador,
  esMarcador, cuandoInfo, rellenarHuecos, mensajeSinContestar,
} from '../logica/mensajes.js';
import {
  soloEmojis, recortarLargo, etiquetaDia, estadoEnvio, TEXTO_ESTADO, conPendientes, reenviable, accionesSeleccion, textoCopiado,
  esPdf, paginasPdf, PDF_MAX_MB, tamanoTexto, nombreSeguroPdf, DURACIONES_FIJAR, fijadoVigente, silenciado, textoSilencio, apuntarLeidos, ecoDeLeido,
} from '../logica/chat.js';
import { apuntarReciente, insertarEnTexto } from '../logica/emojis.js';
import { textoPlano } from '../logica/formato.js';
import { salidaDe } from '../datos/salida.js';
import { PanelEmojis, BotonEmojis } from './chat/Emojis.jsx';
// (pegatinas del chat, 154) el panel, el dibujo de cada una y las sugerencias al escribir un emoji
import { PanelPegatinas, DibujoPegatina, SugerenciasPegatina } from './chat/Pegatinas.jsx';
import { archivoDeMia } from './chat/mis-pegatinas.js';
import { esPegatina, apuntarRecientePeg, alternarFavoritaPeg, leerFavoritasPeg } from '../logica/pegatinas.js';
// (155) los eventos del chat y el aviso de ausencia del coach
import { EventoChat, HojaEvento } from './chat/Evento.jsx';
import { UnaVezChat, VisorUnaVez } from './chat/UnaVez.jsx';
import { transcripcionDe as textoDeVoz, claveVoz } from './chat/voz-textos.js';
import { vocesSinEscuchar, esNotaVoz } from '../logica/resumenVoz.js';
import { mmss as mmssVoz } from '../logica/notasVoz.js';
import { textoAusencia, diaLargo } from '../logica/chat-tanda2.js';
import { Visor } from './chat/Visor.jsx';
import { HojaReenviar } from './chat/Reenviar.jsx';
import { HojaConvertir } from './chat/Convertir.jsx';
import { InfoContacto, HojaSilenciar } from './chat/InfoContacto.jsx';
import { DocumentoChat } from './chat/Documento.jsx';
import { useGrabadora, BotonMicro, PanelGrabando, PanelRevisar, NotaVozChat, AyudaMicro, ActivarMicro, useEstadoMicro, ponerOrdenVoz, posicionVoz } from './chat/NotaVoz.jsx';
import { LIMITE_VOZ_SIN_081 } from '../logica/notasVoz.js';
import { EditorFoto } from './chat/EditorFoto.jsx';
import { EncuestaChat, HojaEncuesta } from './chat/Encuesta.jsx';
// (1.0.10, F22) la nota de vídeo: grabarla y verla en su círculo
import { GrabarNotaVideo, NotaVideoChat, puedeNotaVideo } from './chat/NotaVideo.jsx';
import { HojaReaccionesRapidas } from './chat/Emojis.jsx';
import { cacheChat } from '../datos/cacheChat.js';
import { tomarParaChat } from './Compartido.jsx';
import { sonar } from './sonidos.js';
import { prepararFoto } from './fotos.js';
import { debeSonar, animEmoji, porTipo, TIPOS_BUSQUEDA, primeroDesde, ultimoEditable, hayAnteriores, inicioVentana, ampliarVentana, claveMsg, indiceClave, esNotaVideo } from '../logica/chat.js';
import { leerReacciones, emojiValido } from '../logica/emojis.js';
import { comprimible } from '../logica/imagen.js';
import { useMarcaPagina } from './marca-pagina.js';
import { perezoso } from './perezoso.jsx';
import { pluginNativo } from './nativo.js';
// (mensajes con la app oficial, 20/12/2026) el mosaico de fotos, los mensajes con efecto, «Recuérdamelo», «Volver» tras saltar y
// el resumen de lo que no has leído (el coach, con el iPhone)
import { gruposMosaico, efectoDe, horasRecordar, saltoLargo } from '../logica/chat-mas.js';
import { recordar, recordatorioDe, quitarRecordatorio, mensajePendiente } from './recordar-chat.js';
const ResumenSinLeer = perezoso(() => import('./chat/ResumenSinLeer.jsx'), 'ResumenSinLeer', { mientras: null });
// (audios, A3) las notas de voz sin escuchar, resumidas por el iPhone (su trozo, el de «Pasar a texto»)
const ResumenVoces = perezoso(() => import('./chat/TextoVoz.jsx'), 'ResumenVoces', { mientras: null });
// (IA del iPhone, tercera tanda) «Elegir de tus respuestas»: solo en la app de iPhone, en su propio trozo
const TusFrasesIA = perezoso(() => import('./TusFrasesIA.jsx'), 'TusFrasesIA', { mientras: null });

// El chat (v0.18): todos los mensajes con una persona en un solo hilo, como en WhatsApp. Lo que viene de una sesión,
// un check-in o un vídeo lleva su etiqueta, que abre ese sitio; lo que se escribe aquí es un mensaje general.
// v0.54, como WhatsApp: responder (deslizando la burbuja a la derecha o desde su menú), reacciones, menú al mantener
// pulsado (o con el botón derecho, «Más opciones» o Mayús+F10), editar (15 min), eliminar para todos (48 h), destacados,
// info, formato (*negrita*…), «escribiendo…» y «en línea», «N MENSAJES SIN LEER», buscar, archivos y enlaces, fondo con
// dibujos, borradores, varias fotos con un pie y, para el coach, respuestas rápidas con «/».
// v0.55, aún más WhatsApp: el mensaje sale al momento (⏱ → ✓ → ✓✓ gris al llegarle → ✓✓ azul al leerlo), sin cobertura
// espera en la bandeja de salida y sale solo; si falla, «!» con «Reintentar» o «Eliminar»; emojis, adjuntar (cámara,
// galería y PDF), la hora y los ✓ dentro de la burbuja, el pico en la primera de cada grupo, los mensajes de 1 a 3
// emojis en grande, «Leer más» en los largos, la píldora del día y el botón ⌄ con lo nuevo, el visor de fotos y vídeos,
// fijar un mensaje (el coach), seleccionar varios, «Info del contacto», reenviar (el coach), silenciar y animaciones.
// v0.56: abre al momento (y sin cobertura) con lo guardado en el móvil; carga lo anterior al subir sin saltos; tonos al
// enviar y al recibir; las fotos se reducen (sin EXIF) con «HD» y un editor (recortar, girar, dibujar, texto); el progreso
// de cada envío dentro de su burbuja, con «Cancelar»; pegar o soltar archivos (ordenador); encuestas (el coach); ir a una
// fecha y buscar por tipo; tonos de piel y tus seis reacciones; Ctrl/Cmd+F, Escape y ↑ para editar; y notas de voz de
// hasta dos minutos (v0.179; antes, uno).
// yo: 'coach' o 'atleta'. irContexto({tipo, id}): abrir la sesión, el check-in o el archivo.
// cabecera: { izquierda, titulo, sub, derecha, verFicha } para pintar aquí la cabecera de la pantalla (con su estado, la
// búsqueda y el menú); sin ella (en la ficha), una fila de herramientas. perfilOtro: el perfil del atleta (para el coach).
const NOMBRE_EMOJI_FIJO = { '❤️': 'corazón', '👍': 'pulgar arriba', '💪': 'bíceps', '😂': 'risa', '😮': 'sorpresa', '🙏': 'gracias' };
// (v0.56: cualquier emoji; de los que no tienen nombre aquí, el propio emoji)
const NOMBRE_EMOJI = new Proxy(NOMBRE_EMOJI_FIJO, { get: (o, k) => o[k] || String(k) });
const almacen = () => { try { return window.localStorage; } catch { return null; } };
// En el ordenador (ratón y teclado), Enter envía; en el móvil, salta de línea (como WhatsApp)
const enOrdenador = () => typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
const ahorroDatos = () => typeof navigator !== 'undefined' && !!navigator.connection?.saveData;
// (fluidez, 20/12/2026) en una pantalla muy estrecha (menos de 360 px), el texto de ayuda de la caja, corto: en una línea no cabía
const estrecho = () => typeof window !== 'undefined' && window.innerWidth < 360;

export function Chat({ atletaId, nombreAtleta = 'Atleta', nombreCoach = 'Tu coach', fotoOtro = null, irContexto, alLeer, alCambiar, cabecera = null, perfilOtro = null, saltarA = null, archivosIniciales = null, insertar = null }) {
  const { api, perfil, aviso, modo } = useApp();
  const yo = perfil?.rol === 'coach' ? 'coach' : 'atleta';
  const miId = perfil?.id || null;
  const [limite, setLimite] = useState(400);
  // (v0.58.1) cuántos se pidieron para cada respuesta: mientras llega la página siguiente, lo que se ve sigue siendo de la
  // anterior (y «hay más» se calcula con su límite, no con el nuevo)
  const limiteDe = useRef(new WeakMap());
  const conv = useCarga(async () => { const d = await api.conversacion(atletaId, { limite }); if (d && typeof d === 'object') limiteDe.current.set(d, limite); return d; }, [atletaId, limite]);
  const borradorInicial = useMemo(() => leerBorrador(almacen(), miId, atletaId), [miId, atletaId]);
  const [texto, setTexto] = useState(borradorInicial?.texto || '');
  // (mensajes, B24) el borrador que estaba, con un brillo suave al volver (una vez)
  const [luzBorrador, setLuzBorrador] = useState(!!borradorInicial?.texto);
  useEffect(() => { if (!luzBorrador) return undefined; const t = setTimeout(() => setLuzBorrador(false), 1700); return () => clearTimeout(t); }, []);
  // (v0.193) desde la revisión semanal: un dato que se cita entra en lo que se está escribiendo
  useEffect(() => { if (insertar?.texto) setTexto((t) => (t ? `${t.trimEnd()} ${insertar.texto}` : insertar.texto)); }, [insertar?.n]);
  const [adjuntos, setAdjuntos] = useState([]);      // [{ id, archivo, url, esVideo, esPdf, paginas }]
  const [enDiario, setEnDiario] = useState(true);    // los vídeos del atleta, a su diario (como vídeo de técnica)
  const [enviando, setEnviando] = useState(false);
  const [progreso, setProgreso] = useState(null);    // { i, n } al enviar varias
  const [guardadas, setGuardadas] = useState(false);
  const [abierto, setAbierto] = useState(null);      // un vídeo o foto del diario (con su hilo)
  const [visor, setVisor] = useState(null);          // v0.55: { inicio } el visor de fotos y vídeos del chat
  const [programar, setProgramar] = useState(null);  // v0.48: null | { nuevo: true } | mensaje programado a cambiar
  const [citando, setCitando] = useState(null);      // v0.54: el mensaje al que se responde
  // (1.0.10, F9) el coach marca lo siguiente que envía como importante: su aviso pasa el modo Concentración del iPhone
  const [importante, setImportante] = useState(false);
  // (pegatinas del chat, 154) ¿las tiene la base? y qué enseña el panel de abajo: los emojis o las pegatinas (se recuerda)
  const [con154, setCon154] = useState(false);
  useEffect(() => { let vivo = true; Promise.resolve(api.pegatinas154?.()).then((x) => { if (vivo) setCon154(x === true); }).catch(() => {}); return () => { vivo = false; }; }, [api]);
  const [vistaPanel, setVistaPanel] = useState(() => { try { return window.localStorage.getItem('fbe-panel-vista') === 'pegatinas' ? 'pegatinas' : 'emojis'; } catch { return 'emojis'; } });
  const cambiarVista = (v) => { setVistaPanel(v); try { window.localStorage.setItem('fbe-panel-vista', v); } catch { /* */ } };
  // (155) los eventos del chat y el aviso de ausencia del coach (si la base los tiene)
  const [con155, setCon155] = useState(false);
  // (156, W14) ver una vez: si la base lo tiene, la marca «1» al mandar una foto o un vídeo, y el que se está viendo
  const [con156, setCon156] = useState(false);
  const [unaVez, setUnaVez] = useState(false);
  const [viendoUnaVez, setViendoUnaVez] = useState(null);
  // (1.0.11, W16) lo que puede este iPhone (traducir en el propio móvil)
  const [nativoPuede, setNativoPuede] = useState({});
  useEffect(() => { const pl = pluginNativo('FbeApp'); if (typeof pl?.pegatinasPuede === 'function') pl.pegatinasPuede().then((x) => setNativoPuede(x || {})).catch(() => {}); }, []);
  const [ausencia, setAusencia] = useState(null);
  useEffect(() => { let vivo = true; Promise.resolve(api.chat156?.()).then((x) => { if (vivo && x === true) setCon156(true); }).catch(() => {}); return () => { vivo = false; }; }, [api]);
  useEffect(() => { let vivo = true; Promise.resolve(api.chat155?.()).then((x) => { if (!vivo || x !== true) return; setCon155(true); api.ausenciaCoach().then((a) => { if (vivo) setAusencia(a); }).catch(() => {}); }).catch(() => {}); return () => { vivo = false; }; }, [api]);
  const [editando, setEditando] = useState(null);
  const [menu, setMenu] = useState(null);            // el mensaje con su menú abierto
  const [recordarDe, setRecordarDe] = useState(null);   // (mensajes, F31) «Recuérdamelo»
  const [eliminar, setEliminar] = useState(null);    // [mensajes] a eliminar para todos
  const [info, setInfo] = useState(null);
  const [quien, setQuien] = useState(null);          // quién ha reaccionado a un mensaje
  const [hoja, setHoja] = useState(null);            // 'menu' | 'destacados' | 'archivos' | 'contacto' | 'adjuntar' | 'silenciar'
  const [pestArchivos, setPestArchivos] = useState('multimedia');
  const [buscando, setBuscando] = useState(false);
  const [consulta, setConsulta] = useState('');
  const [actualId, setActualId] = useState(null);
  const [resaltada, setResaltada] = useState(null);
  const [rapidas, setRapidas] = useState(null);
  const [iRapida, setIRapida] = useState(0);
  const [rapidasFuera, setRapidasFuera] = useState(false);
  const [emojis, setEmojis] = useState(false);       // v0.55: el panel de emojis
  const [seleccion, setSeleccion] = useState(null);  // v0.55: null | Set de ids (modo seleccionar)
  const [reenviar, setReenviar] = useState(null);    // v0.55: [mensajes] a reenviar (el coach)
  const [convertir, setConvertir] = useState(null);  // (054) [mensajes] a guardar como nota, tarea o recordatorio (el coach)
  const [fijar, setFijar] = useState(null);          // v0.55: el mensaje a fijar (elegir cuánto)
  const [fallido, setFallido] = useState(null);      // v0.55: el mensaje que no salió («Reintentar» / «Eliminar»)
  const [subidas, setSubidas] = useState([]);
  const [sinLimpiar, setSinLimpiar] = useState(null); // (revisión) fotos que no se han podido limpiar: avisar antes de enviarlas        // v0.56: fotos, vídeos, PDF y notas de voz saliendo (con su progreso)
  const [editarFoto, setEditarFoto] = useState(null); // v0.56: el adjunto que se está editando
  const [hd, setHd] = useState(() => leerAjustes().fotosHd === true);
  const [filtroTipo, setFiltroTipo] = useState(null); // v0.56: buscar por tipo (foto, vídeo, enlace, documento, audio)
  const [soltando, setSoltando] = useState(false);   // v0.56: arrastrando archivos encima (ordenador)
  const [rapidasEmoji, setRapidasEmoji] = useState(() => leerReacciones(almacen(), perfil?.id));
  const lista = useRef(null);
  const raiz = useRef(null);
  const fin = useRef(null);
  const barra = useRef(null);
  // v0.49 + v0.55: lo nuevo que llega mientras lees más arriba (el número del botón ⌄) y el primero de ello
  const [nuevos, setNuevos] = useState(0);
  const primerNuevo = useRef(null);
  const [abajo, setAbajo] = useState(true);
  const abajoRef = useRef(true);
  abajoRef.current = abajo;
  const area = useRef(null);
  const input = useRef(null);
  const inputCamara = useRef(null);
  const inputDoc = useRef(null);
  const inputBusqueda = useRef(null);
  const recargar = useRef(null);
  recargar.current = conv.recargar;
  const [fondo, setFondo] = useState(leerAjustes().fondoChat !== 'liso');

  // v0.56: lo guardado en el móvil, mientras llega la base (o si no hay cobertura)
  const [copia, setCopia] = useState(null);
  useEffect(() => { let vivo = true; setCopia(null); cacheChat().leer(miId, atletaId).then((x) => vivo && x && setCopia(x)); return () => { vivo = false; }; }, [miId, atletaId]);
  const limiteDatos = conv.datos ? limiteDe.current.get(conv.datos) ?? limite : limite;
  useEffect(() => { if (conv.datos) cacheChat().guardar(miId, atletaId, conv.datos, { completa: !hayAnteriores({ cargados: conv.datos.length, limite: limiteDatos }) }); }, [conv.datos]);
  const enCache = copia?.mensajes || null;
  const datos = conv.datos || enCache;
  const desdeCache = !conv.datos && !!enCache;
  const mensajes = datos || [];
  const porId = useMemo(() => Object.fromEntries(mensajes.map((c) => [c.id, c])), [mensajes]);
  // (v0.58.1) con la copia del móvil (los últimos 200), hay más salvo que la copia sea la conversación entera
  const hayMas = hayAnteriores({ cargados: mensajes.length, limite: limiteDatos, desdeCache, cacheCompleta: copia?.completa === true });
  const primerNombre = nombreAtleta.split(' ')[0];
  const otro = yo === 'coach' ? primerNombre : nombreCoach;
  const nombreDe = (autor) => (autor === yo ? 'Tú' : yo === 'coach' ? primerNombre : 'Tu coach');

  // v0.55: la bandeja de salida (lo que se está enviando, o espera la cobertura) y lo recién salido (con su ✓ hasta que
  // llega la conversación de la base)
  const salida = useMemo(() => salidaDe(api), [api]);
  // (mejoras nativas, 11/12/2026) «Responder» desde el aviso del iPhone: lo escrito sale por la bandeja de salida en
  // cuanto se abre esta conversación (ui/respuesta-aviso.js)
  useEffect(() => {
    if (!salida || !globalThis.Capacitor?.isNativePlatform?.()) return undefined;
    let vivo = true;
    const tomar = () => import('./respuesta-aviso.js').then((m) => {
      const t = vivo ? m.tomarRespuesta({ atletaId, yo }) : null;
      if (t) { try { salida.encolar({ atletaId, autor: yo, texto: t, respondeA: null }); } catch (err) { aviso(err.message, 'error'); } }
    }).catch(() => {});
    tomar();
    window.addEventListener('fbe-respuesta-aviso', tomar);
    return () => { vivo = false; window.removeEventListener('fbe-respuesta-aviso', tomar); };
  }, [salida, atletaId, yo]);
  const [pend, setPend] = useState(() => salida?.pendientes(atletaId) || []);
  const pendRef = useRef(pend);
  pendRef.current = pend;
  const [recien, setRecien] = useState([]);
  useEffect(() => {
    if (!salida) return undefined;
    setPend(salida.pendientes(atletaId));
    const quitar = salida.oir(() => setPend(salida.pendientes(atletaId)));
    const enviado = (e) => {
      if (e.detail?.atletaId !== atletaId) return;
      const x = pendRef.current.find((p) => p.cliente_id === e.detail.cliente_id);
      if (x) { setRecien((r) => [...r.filter((y) => y.cliente_id !== x.cliente_id), { ...x, estado: 'enviado' }]); sonarSi('enviado'); }
      recargar.current?.(true);
      alCambiar?.();
    };
    window.addEventListener('fbe-salida-enviado', enviado);
    salida.vaciar();
    return () => { quitar(); window.removeEventListener('fbe-salida-enviado', enviado); };
  }, [salida, atletaId]);
  useEffect(() => {
    salida?.confirmar(mensajes);
    if (!recien.length) return;
    const ids = new Set(mensajes.map((c) => c.cliente_id).filter(Boolean));
    if (recien.some((x) => ids.has(x.cliente_id))) setRecien((r) => r.filter((x) => !ids.has(x.cliente_id)));
  }, [mensajes]);
  // v0.56: y lo que se está subiendo (fotos, vídeos, PDF, notas de voz), con su progreso, antes de lo programado
  const vista = useMemo(() => {
    const base = conPendientes(mensajes, [...pend, ...recien], { perfil: miId, atletaId });
    if (!subidas.length) return base;
    const futuro = base.findIndex((c) => c.programado);
    const extra = subidas.map((x) => ({ id: `subida-${x.id}`, cliente_id: `subida-${x.id}`, atleta_id: atletaId, autor: yo, texto: x.texto || '', creado_en: x.creado_en,
      pendiente: true, subida: x, archivo: null, leido_en: null, reacciones: [], responde_a: x.respondeA || null }));
    return futuro < 0 ? [...base, ...extra] : [...base.slice(0, futuro), ...extra, ...base.slice(futuro)];
  }, [mensajes, pend, recien, subidas, miId, atletaId]);

  // Al momento: por Realtime (fbe-mensaje), tras cualquier escritura propia (fbe-cambio), al llegar una
  // notificación y, por si acaso, cada medio minuto mientras la pantalla está visible (cada vez menos si no se toca nada)
  useSondeo(() => recargar.current?.(true), 30000);
  useEffect(() => {
    let t = null;
    const pronto = () => { clearTimeout(t); t = setTimeout(() => recargar.current?.(true), 250); };
    const visible = () => { if (document.visibilityState === 'visible') pronto(); };
    // (2/1/2027) el eco de «leído»: al abrir un chat con mensajes sin leer se marcan como leídos y la base avisa de ese
    // mismo cambio, uno por mensaje. Con cada aviso se volvía a pedir la conversación entera (400 mensajes, sus reacciones,
    // sus archivos…) sin que hubiera nada nuevo: en los registros, casi cada chat abierto se pedía dos veces
    const mensaje = (e) => { const f = e?.detail; if (f && ecoDeLeido(leidosAqui.current, f, (datosAhora.current || []).find((c) => c.id === f.id) || null)) return; pronto(); };
    window.addEventListener('fbe-mensaje', mensaje);
    window.addEventListener('fbe-notificacion', pronto);
    document.addEventListener('visibilitychange', visible);
    return () => { clearTimeout(t); window.removeEventListener('fbe-mensaje', mensaje); window.removeEventListener('fbe-notificacion', pronto); document.removeEventListener('visibilitychange', visible); };
  }, []);

  // v0.54: el separador «N MENSAJES SIN LEER», calculado una vez al abrir (antes de marcarlos leídos); se va al enviar
  const separador = useRef(undefined);
  // (los que se acaban de marcar como leídos desde aquí: su eco no recarga la conversación, y no se marcan dos veces)
  const leidosAqui = useRef(new Map());
  const datosAhora = useRef(null);
  datosAhora.current = conv.datos;
  if (separador.current === undefined && conv.datos) separador.current = separadorNoLeidos(conv.datos, yo);

  // Lo que escribió la otra parte queda leído al verlo: solo con la pantalla a la vista (un mensaje que llega
  // con la pestaña en segundo plano sigue sin leer hasta que vuelves)
  useEffect(() => {
    const marcar = () => {
      if (document.visibilityState !== 'visible') return;
      const ids = (conv.datos || []).filter((c) => c.autor !== yo && !c.leido_en && !leidosAqui.current.has(c.id)).map((c) => c.id);
      if (!ids.length) return;
      apuntarLeidos(leidosAqui.current, ids);
      api.marcarLeidos(ids).then(() => alLeer?.()).catch(() => { for (const id of ids) leidosAqui.current.delete(id); });
    };
    marcar();
    document.addEventListener('visibilitychange', marcar);
    return () => document.removeEventListener('visibilitychange', marcar);
  }, [conv.datos]);

  // Al abrir, en el separador de los sin leer (si los hay) o abajo del todo; después, abajo al mandar algo y cuando
  // llega un mensaje estando ya cerca del final (si estás leyendo más arriba, no te mueve: lo cuenta el botón ⌄). Al
  // cargar mensajes anteriores (arriba), tampoco.
  const ultimo = vista.length ? vista[vista.length - 1] : null;
  const ultimoClave = ultimo ? ultimo.cliente_id || ultimo.id : null;
  const ultimoMio = ultimo ? ultimo.autor === yo : false;
  const primeraCarga = useRef(true);
  const ultimoPrevio = useRef(null);
  const cuantosPrevio = useRef(0);
  // (chat rápido, 21/12/2026) Pintar y colocar las 400 burbujas de la primera página era casi todo lo que tardaba el chat en
  // abrirse. Ahora se pintan los últimos (inicioVentana) y lo de antes al subir (el aviso de arriba, con el mismo anclaje
  // que la página anterior de la base) o al ir a un mensaje que aún no está pintado (una cita, la búsqueda, una fecha). Al
  // abrir para ir a un mensaje (saltarA), todo. Escribir y enviar también van más ligeros: hay menos burbujas en pantalla.
  const desde = useRef(undefined); // undefined: sin decidir; null: todo; si no, la clave del primer mensaje que se pinta
  const sepVentana = useRef(false);
  const ampliando = useRef(false);
  const [, setVentana] = useState(0);
  const vistaRef = useRef(vista);
  vistaRef.current = vista;
  if (desde.current === undefined && vista.length) desde.current = saltarA ? null : inicioVentana(vista);
  // Con la copia del móvil aún no se sabe dónde empiezan los sin leer: al llegar la base, si empiezan antes, desde ahí
  if (!sepVentana.current && conv.datos) {
    sepVentana.current = true;
    const s = separador.current?.id ? vista.findIndex((c) => c.id === separador.current.id) : -1;
    if (desde.current && s >= 0) { const i = indiceClave(vista, desde.current); if (i < 0 || s < i + 3) desde.current = inicioVentana(vista, s); }
  }
  const iDesde = desde.current ? indiceClave(vista, desde.current) : -1;
  const vistaPintada = useMemo(() => (iDesde > 0 ? vista.slice(iDesde) : vista), [vista, iDesde]);
  // Pinta PASO_CHAT mensajes más por arriba (o todos); false si ya estaban todos
  const ampliar = (todo = false) => {
    const r = ampliarVentana(vistaRef.current, desde.current, todo);
    desde.current = r.desde;
    if (!r.cambia) return false;
    ampliando.current = true;
    setVentana((n) => n + 1);
    return true;
  };
  // (v0.58.1) El anclaje del desplazamiento, hecho aquí: Safari (iPhone) no lo tiene y, al entrar mensajes por arriba
  // (la página anterior, la conversación de la base en lugar de la copia del móvil, el más antiguo que sale al llegar uno
  // nuevo), la pantalla se movía. Justo antes de pintar la lista cambiada se mide el mensaje que se está leyendo (el
  // primero bajo la cabecera) y, ya pintada, se vuelve a poner donde estaba (overflow-anchor: none en el chat, para que
  // Chromium no lo haga a su manera encima). Se mide aquí, al pintar, porque aún está la lista de antes en pantalla.
  const anclaje = useRef(null);
  const primeroPrevio = useRef(null);
  const copiaPrevia = useRef(false);
  const primeroVista = vistaPintada.length ? claveMsg(vistaPintada[0]) : null;
  if ((primeroVista !== primeroPrevio.current && primeroPrevio.current) || (conv.datos && copiaPrevia.current)) {
    const a = medirAncla(raiz.current);
    // (chat rápido) al pintar más por arriba también con la copia del móvil (antes de que conteste la base)
    anclaje.current = a ? { ...a, copia: copiaPrevia.current, ventana: ampliando.current } : null;
  }
  ampliando.current = false;
  primeroPrevio.current = primeroVista;
  copiaPrevia.current = desdeCache;
  useLayoutEffect(() => {
    const a = anclaje.current;
    if (!a || (primeraCarga.current && !a.ventana)) return;
    anclaje.current = null;
    volverAlAncla(a);
  });
  useLayoutEffect(() => {
    if (!datos) return;
    const doc = document.documentElement;
    // (v0.56) con lo guardado en el móvil, abajo del todo al momento; al llegar la base, ya en su sitio (los sin leer)
    if (primeraCarga.current && !conv.datos) { window.scrollTo(0, doc.scrollHeight); return; }
    if (primeraCarga.current) {
      primeraCarga.current = false;
      const a = anclaje.current;
      anclaje.current = null;
      const sep = separador.current ? document.getElementById('chat-sin-leer') : null;
      // (v0.58.1) si con la copia ya se había subido a leer, al llegar la base no salta abajo: sigue en ese mensaje
      // (y lo anterior queda encima). Antes volvía al final (o a los sin leer) y se perdía por dónde iba.
      if (a?.copia && a.fin > 240 && volverAlAncla(a)) { /* donde estaba */ } else if (sep) {
        const cab = document.querySelector('.cabecera');
        // (48 y no 12: la píldora del día, que sale al colocarse, no tapa el separador. Y con lo que baja la cabecera en el
        // iPhone por la hora, su «top»: sin contarlo, el separador y el primer sin leer se quedaban debajo de ella)
        const tapa = cab ? cab.getBoundingClientRect().height + (parseFloat(getComputedStyle(cab).top) || 0) : 0;
        window.scrollTo(0, Math.max(0, sep.getBoundingClientRect().top + window.scrollY - tapa - 48));
      } else window.scrollTo(0, doc.scrollHeight);
    } else if (ultimoClave !== ultimoPrevio.current) {
      const cerca = doc.scrollHeight - doc.scrollTop - window.innerHeight < 240;
      if (cerca || ultimoMio) window.scrollTo(0, doc.scrollHeight);
      else {
        const llegados = vista.slice(cuantosPrevio.current).filter((c) => c.autor !== yo);
        if (llegados.length) { primerNuevo.current ||= llegados[0].id; setNuevos((n) => n + llegados.length); }
      }
      // (v0.56) un tono suave por lo que acaba de llegar de la otra parte (nunca al abrir ni al cargar lo anterior)
      // (sonido, tanda 1) lo que manda el coach suena con el motivo de FBE (y lo de una difusión, como un mensaje más)
      { const nuevos = vista.slice(cuantosPrevio.current).filter((c) => c.autor !== yo && !c.eliminado_en);
        if (!ultimoMio && nuevos.length) {
          sonarSi(yo === 'atleta' && nuevos.some((c) => c.autor === 'coach' && !c.difusion_id && !c.difusion) ? 'coach' : 'recibido');
          // (mensajes, B57) y su toque: dos roces suaves (con el chat a la vista)
          if (document.visibilityState === 'visible') vibrar('chat-llega', { sonido: false });
        } }
      // Lo que acaba de llegar de la otra parte quita su «escribiendo…»
      if (!ultimoMio) setEscribe(false);
    }
    ultimoPrevio.current = ultimoClave;
    cuantosPrevio.current = vista.length;
  }, [ultimoClave, !!conv.datos, !!datos]);
  useLayoutEffect(() => { if (adjuntos.length) window.scrollTo(0, document.documentElement.scrollHeight); }, [adjuntos.length]);
  // v0.56: lo anterior se carga solo al llegar arriba y la pantalla se queda donde estaba (sin saltos). (v0.58.1) Con el
  // anclaje de arriba, en el mensaje que se lee al llegar la página (antes: donde se estaba al pedirla, ~300 px más abajo
  // si el dedo seguía subiendo, como pasa siempre con la inercia del iPhone). Con la copia del móvil aún no se pide nada:
  // la primera página de la base ya trae lo de antes de la copia.
  const pidiendo = useRef(false);
  const tope = useRef(null);
  const cargarAnteriores = () => {
    if (ampliar()) return;
    if (!hayMas || desdeCache || conv.cargando || pidiendo.current) return;
    pidiendo.current = true;
    setLimite((l) => l + 200);
  };
  useEffect(() => { if (!conv.cargando) pidiendo.current = false; }, [conv.cargando]);
  useEffect(() => {
    const el = tope.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    // (chat rápido) lo que ya está cargado se pinta al llegar arriba, también con la copia del móvil; a la base, solo tras abrir
    // (y con más margen: se pinta antes de llegar, para no esperar arriba)
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; if (desde.current) { ampliar(); return; } if (!primeraCarga.current) cargarAnteriores(); }, { rootMargin: `${iDesde > 0 ? 1000 : 300}px 0px 0px 0px` });
    io.observe(el);
    return () => io.disconnect();
  }, [hayMas, conv.cargando, !!datos, iDesde]);
  // El final de la lista a la vista (sin escuchar el scroll)
  useEffect(() => {
    const el = fin.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => { setAbajo(e.isIntersecting); if (e.isIntersecting) { setNuevos(0); primerNuevo.current = null; } }, { rootMargin: '0px 0px 120px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [!!datos]);
  // Lo que mide la cabecera (y la barra del mensaje fijado): ahí se quedan la píldora del día y lo fijado
  useLayoutEffect(() => {
    const cab = document.querySelector('.cabecera');
    const el = raiz.current;
    if (!cab || !el) return undefined;
    // (v0.331.1) más lo que baja la cabecera con la píldora de la sesión en curso arriba (--chat-act; si no, lo fijado y el día
    // se quedaban debajo de ella)
    const poner = () => el.style.setProperty('--chat-sep-top', `calc(${Math.round(cab.getBoundingClientRect().height)}px + var(--chat-act, 0px))`);
    poner();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(poner) : null;
    ro?.observe(cab);
    return () => ro?.disconnect();
  }, [!!seleccion]);
  // (v0.331.1) Lo que mide de verdad la caja de escribir (--chat-barra-alto, en la página del chat): con eso se deja el
  // hueco del final (estilos.css), y el último mensaje se ve entero encima de ella aunque crezca (varias líneas, una
  // respuesta, fotos, los emojis). Si estabas abajo del todo y crece, sigues abajo.
  useLayoutEffect(() => {
    const el = barra.current;
    const pag = raiz.current?.closest('.chat-pagina');
    if (!el || !pag) return undefined;
    let antes = 0;
    const poner = () => {
      const h = Math.round(el.offsetHeight);
      if (!h || h === antes) return;
      const crece = antes > 0 && h > antes;
      antes = h;
      pag.style.setProperty('--chat-barra-alto', `${h}px`);
      if (crece && abajoRef.current) requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight));
    };
    poner();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(poner) : null;
    ro?.observe(el);
    return () => { ro?.disconnect(); pag.style.removeProperty('--chat-barra-alto'); };
  }, []);
  const irAbajo = () => {
    const destino = primerNuevo.current && document.getElementById(`msg-${primerNuevo.current}`);
    setNuevos(0); primerNuevo.current = null;
    const sep = !destino && separador.current ? document.getElementById('chat-sin-leer') : null;
    const objetivo = destino || (sep && sep.getBoundingClientRect().top > window.innerHeight ? sep : null);
    if (objetivo) objetivo.scrollIntoView({ block: 'center', behavior: sinMovimiento() ? 'auto' : 'smooth' });
    else window.scrollTo({ top: document.documentElement.scrollHeight, behavior: sinMovimiento() ? 'auto' : 'smooth' });
  };

  // v0.55: el cuadro de escribir, pegado encima del teclado del móvil (visualViewport: lo que tapa el teclado se pone
  // en --teclado y la barra sube eso); si estabas abajo del todo, sigues abajo al abrirse
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const raizDoc = document.documentElement;
    let raf = 0;
    let antes = 0;
    let primeraVez = true;
    // (fluidez, app de iPhone 1.0.9) con el teclado del sistema (teclado-nativo.js) la vista se encoge sola y data-teclado lo
    // pone él: aquí solo se sigue abajo del todo si se estaba al empezar a abrirse o a cerrarse
    let altoVista = window.innerHeight;
    let pegar = 0;
    const alTeclado = (e) => {
      if (abajoRef.current) pegar = Date.now();
      // (en el chat, la caja y sus flechas, pegadas abajo y sin el menú: data-teclado con --teclado a 0, que ya no tapa nada)
      if (!tecladoNativo().activo) return;
      if (e?.detail?.abierto) { raizDoc.style.setProperty('--teclado', '0px'); raizDoc.dataset.teclado = ''; } else delete raizDoc.dataset.teclado;
    };
    window.addEventListener('fbe-teclado', alTeclado);
    // (y en el chat, sin la barra de flechas y «OK» encima del teclado)
    barraTeclado(false);
    const poner = () => {
      raf = 0;
      if (tecladoNativo().activo) {
        const alto = window.innerHeight;
        if (alto !== altoVista) { altoVista = alto; if (pegar && Date.now() - pegar < 1500) requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight)); }
        return;
      }
      // (lo que tapa menos de 80 px es la barra del navegador o un pellizco, no el teclado)
      const medida = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      const tapa = medida > 80 && vv.scale <= 1.01 ? medida : 0;
      const estaba = abajoRef.current;
      // (v0.58.1) solo si se abre o se cierra el teclado: en el iPhone, visualViewport también avisa al moverse la barra de
      // Safari o al rebotar, y eso devolvía abajo del todo a quien empezaba a subir
      const cambia = tapa !== antes;
      antes = tapa;
      // (fluidez, 20/12/2026) y solo entonces se toca la página: --teclado está en <html> y cambiarlo, aunque fuera al mismo
      // valor, recalculaba el estilo de toda la app en cada aviso de visualViewport (al desplazar, varios por segundo)
      if (!cambia && primeraVez === false) return;
      primeraVez = false;
      raizDoc.style.setProperty('--teclado', `${tapa}px`);
      if (tapa) raizDoc.dataset.teclado = ''; else delete raizDoc.dataset.teclado;
      if (estaba && cambia) requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight));
    };
    const al = () => { if (!raf) raf = requestAnimationFrame(poner); };
    vv.addEventListener('resize', al);
    vv.addEventListener('scroll', al);
    return () => {
      vv.removeEventListener('resize', al); vv.removeEventListener('scroll', al); window.removeEventListener('fbe-teclado', alTeclado); cancelAnimationFrame(raf);
      barraTeclado(true);
      raizDoc.style.removeProperty('--teclado'); delete raizDoc.dataset.teclado;
    };
  }, []);

  // v0.54: ir a un mensaje (una cita, un destacado, la búsqueda): se desplaza a él y lo resalta un momento. Si es más
  // antiguo que lo cargado, se cargan los anteriores (hasta encontrarlo)
  const salto = useRef(null);
  const tResalte = useRef(null);
  // (mensajes, B48) tras saltar lejos a una cita o a un destacado, «Volver a donde estabas»
  const [volverA, setVolverA] = useState(null);
  const tVolver = useRef(null);
  function irA(id, { resaltar = true, volver = false } = {}) {
    const el = document.getElementById(`msg-${id}`);
    if (el) {
      salto.current = null;
      if (volver) {
        const desde = window.scrollY;
        const hasta = el.getBoundingClientRect().top + window.scrollY - window.innerHeight / 2;
        if (saltoLargo(desde, hasta, window.innerHeight)) {
          setVolverA({ y: desde, abajo: desde > hasta });
          clearTimeout(tVolver.current); tVolver.current = setTimeout(() => setVolverA(null), 12000);
        }
      }
      el.scrollIntoView({ block: 'center', behavior: sinMovimiento() ? 'auto' : 'smooth' });
      el.focus({ preventScroll: true });
      if (resaltar) { setResaltada(id); clearTimeout(tResalte.current); tResalte.current = setTimeout(() => setResaltada(null), 1800); }
      return true;
    }
    // (chat rápido) ya está cargado, pero aún sin pintar: se pinta todo y se va a él
    if (desde.current && vistaRef.current.some((c) => c.id === id)) { ampliar(true); setTimeout(() => irA(id, { resaltar, volver }), 40); return false; }
    if (hayMas && (!salto.current || salto.current.intentos < 6)) {
      salto.current = { id, resaltar, intentos: (salto.current?.id === id ? salto.current.intentos : 0) + 1 };
      setLimite((l) => l + 400);
      return false;
    }
    salto.current = null;
    aviso('Ese mensaje ya no está en el chat');
    return false;
  }
  useEffect(() => { if (salto.current && conv.datos && !conv.cargando) { const s = salto.current; setTimeout(() => irA(s.id, { resaltar: s.resaltar }), 0); } }, [conv.datos]);
  useEffect(() => () => clearTimeout(tResalte.current), []);
  // Al abrir desde la búsqueda de la lista de conversaciones: directo a ese mensaje
  const saltoInicial = useRef(saltarA);
  useEffect(() => { if (saltoInicial.current && conv.datos) { const id = saltoInicial.current; saltoInicial.current = null; setTimeout(() => irA(id), 80); } }, [!!conv.datos]);

  // v0.54: buscar en el chat (de lo más reciente a lo más antiguo, como WhatsApp); al llegar a lo más antiguo
  // cargado, carga los anteriores
  // (v0.56) también por tipo (fotos, vídeos, enlaces, documentos, notas de voz), con o sin texto
  const encontrados = useMemo(() => {
    if (!buscando) return [];
    // (audios, A4) también en lo que dicen las notas de voz ya pasadas a texto en este móvil
    const enVoz = (c) => (c.archivo && c.archivo.tipo === 'audio' ? textoDeVoz(claveVoz(c.archivo)) : null);
    if (!filtroTipo) return coincidencias(mensajes, consulta, enVoz).reverse();
    const delTipo = porTipo(mensajes, filtroTipo);
    if (consulta.trim().length < 2) return delTipo;
    const conTexto = new Set(coincidencias(mensajes, consulta, enVoz));
    return delTipo.filter((id) => conTexto.has(id));
  }, [buscando, mensajes, consulta, filtroTipo]);
  const pos = actualId ? encontrados.indexOf(actualId) : -1;
  const masAntiguos = useRef(false);
  useEffect(() => { setActualId(encontrados[0] || null); }, [consulta, buscando, filtroTipo]);
  useEffect(() => {
    if (masAntiguos.current && !conv.cargando) {
      masAntiguos.current = false;
      const i = encontrados.indexOf(actualId);
      if (i >= 0 && encontrados[i + 1]) setActualId(encontrados[i + 1]);
    }
  }, [encontrados.length, conv.cargando]);
  useEffect(() => { if (actualId) setTimeout(() => irA(actualId, { resaltar: false }), 0); }, [actualId]);
  const anterior = () => {
    if (pos >= 0 && pos + 1 < encontrados.length) setActualId(encontrados[pos + 1]);
    else if (hayMas) { masAntiguos.current = true; setLimite((l) => l + 400); }
  };
  const siguiente = () => { if (pos > 0) setActualId(encontrados[pos - 1]); };
  const abrirBusqueda = () => { setHoja(null); setSeleccion(null); setBuscando(true); setTimeout(() => inputBusqueda.current?.focus(), 0); };
  const cerrarBusqueda = () => { setBuscando(false); setConsulta(''); setActualId(null); setFiltroTipo(null); };
  // v0.56: ir a una fecha (el calendario de la búsqueda): el primer mensaje de ese día (o del siguiente que tenga); si es
  // más antiguo que lo cargado, se carga hasta ahí
  const fechaPendiente = useRef(null);
  async function irAFecha(fecha) {
    if (!fecha) return;
    const id = primeroDesde(mensajes, fecha, (iso) => aISO(new Date(iso)));
    const primero = mensajes[0];
    if (hayMas && (!primero || aISO(new Date(primero.creado_en)) > fecha)) {
      try {
        const n = await api.mensajesDesde(atletaId, new Date(`${fecha}T00:00:00`).toISOString());
        fechaPendiente.current = fecha;
        setLimite((l) => Math.max(l, n + 50));
        return;
      } catch { /* con lo cargado */ }
    }
    if (id) irA(id); else aviso('No hay mensajes desde ese día');
  }
  useEffect(() => { if (fechaPendiente.current && conv.datos && !conv.cargando) { const f = fechaPendiente.current; fechaPendiente.current = null; setTimeout(() => irAFecha(f), 0); } }, [conv.datos, conv.cargando]);
  // v0.56: Ctrl/Cmd+F busca en el chat (en lugar de en la página) y Escape cierra la búsqueda
  useEffect(() => {
    const tecla = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'f' || e.key === 'F') && !document.querySelector('[aria-modal="true"]')) { e.preventDefault(); abrirBusqueda(); return; }
      if (e.key === 'Escape' && buscando && !document.querySelector('[aria-modal="true"]') && !e.defaultPrevented) { e.preventDefault(); cerrarBusqueda(); }
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [buscando]);
  const contador = consulta.trim().length < 2 && !filtroTipo ? '' : encontrados.length ? `${pos + 1} de ${encontrados.length}${hayMas ? '+' : ''}` : hayMas ? 'Sin resultados aquí' : 'Sin resultados';

  // v0.54: «escribiendo…», «en línea» y «últ. vez» (canal privado de la conversación). «Mostrar cuándo estoy en línea»
  // apagado: ni se comparte la mía ni se ve la del otro (lo impone también la base)
  const [rtVersion, setRtVersion] = useState(0);
  const [miVisible, setMiVisible] = useState(true);
  const [escribe, setEscribe] = useState(false);
  const [enLinea, setEnLinea] = useState(false);
  const [minuto, setMinuto] = useState(0);
  const canal = useRef(null);
  useEffect(() => {
    const ev = () => setRtVersion((v) => v + 1);
    window.addEventListener('fbe-presencia', ev);
    const t = setInterval(() => { if (document.visibilityState === 'visible') setMinuto((m) => m + 1); }, 60000);
    return () => { window.removeEventListener('fbe-presencia', ev); clearInterval(t); };
  }, []);
  useEffect(() => { let vivo = true; api.miPresencia().then((p) => vivo && setMiVisible(p.visible !== false)).catch(() => {}); return () => { vivo = false; }; }, [rtVersion]);
  useEffect(() => {
    let t = null;
    const h = api.canalChat(atletaId, {
      rol: yo, visible: miVisible,
      alEscribir: (q, que) => { if (q === yo) return; setEscribe(que === 'voz' ? 'voz' : true); clearTimeout(t); t = setTimeout(() => setEscribe(false), 5000); },
      alPresencia: (x) => setEnLinea(!!x),
      alCambio: () => { recargar.current?.(true); fijado.recargar(true); },
      alEstado: (ok) => { if (!ok) { setEscribe(false); setEnLinea(false); } },
    });
    canal.current = h;
    return () => { clearTimeout(t); h?.soltar(); canal.current = null; setEnLinea(false); setEscribe(false); };
  }, [atletaId, miVisible, rtVersion]);
  const ultima = useCarga(() => (!miVisible || (yo === 'coach' && !perfilOtro) ? Promise.resolve(null) : api.ultimaConexion(yo === 'coach' ? perfilOtro : null)), [perfilOtro, miVisible, rtVersion, minuto]);
  const estado = estadoConexion({ escribiendo: escribe, enLinea: enLinea && miVisible, ultima: ultima.datos });
  const avisarCambio = () => { canal.current?.cambio(); alCambiar?.(); };

  // v0.55: el mensaje fijado (lo ven los dos; lo pone el coach), si esta conversación está silenciada, y el nombre del
  // coach (para «Info del contacto» del atleta)
  const fijado = useCarga(() => api.fijado(atletaId), [atletaId]);
  const silencios = useCarga(() => api.silencios(), [atletaId]);
  const silencio = silencios.datos?.[atletaId] || null;
  // v0.56: los tonos, si toca (con el chat a la vista, los sonidos activados y la conversación sin silenciar)
  const silencioRef = useRef(null);
  silencioRef.current = silencio;
  const sonarSi = (tipo) => { if (debeSonar({ activado: leerAjustes().sonidosChat !== false, silenciada: silenciado(silencioRef.current), visible: document.visibilityState === 'visible' })) sonar(tipo); };
  const nombreDelCoach = useCarga(() => (yo === 'atleta' ? api.nombreCoach() : Promise.resolve(null)), [yo]);

  // v0.54: el borrador de esta conversación se queda en el móvil (no lo que se está editando)
  useEffect(() => {
    if (editando) return undefined;
    const t = setTimeout(() => guardarBorrador(almacen(), miId, atletaId, texto, { respondeA: citando?.id || null }), 400);
    return () => clearTimeout(t);
  }, [texto, citando?.id, !!editando]);
  // La cita del borrador, cuando ya está cargado su mensaje
  const citaBorrador = useRef(borradorInicial?.respondeA || null);
  useEffect(() => { if (citaBorrador.current && porId[citaBorrador.current]) { setCitando(porId[citaBorrador.current]); citaBorrador.current = null; } }, [porId]);
  useLayoutEffect(() => { if (area.current && texto) ajustarAlto(area.current); }, []);

  // Las fotos, los vídeos y (v0.55) los PDF: varios a la vez, hasta 10, con un pie para todos
  useEffect(() => () => { for (const a of adjuntosRef.current) if (a.url) URL.revokeObjectURL(a.url); }, []);
  const adjuntosRef = useRef([]);
  adjuntosRef.current = adjuntos;
  function anadir(nuevosArchivos) {
    if (!nuevosArchivos.length) return;
    if (editando) { setEditando(null); setTexto(''); }
    setAdjuntos((xs) => [...xs, ...nuevosArchivos].slice(0, MAX_FOTOS));
    setEmojis(false);
    area.current?.focus();
  }
  // v0.56: de la galería, la cámara, el PDF, al pegar (Ctrl/Cmd+V) o al soltarlos encima: fotos, vídeos y PDF, con las
  // mismas comprobaciones de siempre (tipo, tamaño, que un PDF lo sea de verdad), hasta 10 a la vez
  // (mensajes con la app oficial, 153) la cámara de documentos del iPhone (1.0.9): las páginas, en un PDF que se añade como otro
  async function escanearDocumento() {
    try {
      const r = await pluginNativo('FbeApp').escanearDocumento();
      if (!r?.ok || !r.ruta) { if (r?.motivo === 'error') aviso('No se ha podido escanear', 'error'); return; }
      const u = globalThis.Capacitor?.convertFileSrc?.(r.ruta);
      const b = u ? await (await fetch(u)).blob() : null;
      if (!b?.size) { aviso('No se ha podido escanear', 'error'); return; }
      if (b.size > PDF_MAX_MB * 1024 * 1024) { aviso(`El documento pasa de ${PDF_MAX_MB} MB: escanea menos páginas`, 'error'); return; }
      anadirArchivos([new File([b], String(r.nombre || 'Documento.pdf'), { type: 'application/pdf' })]);
    } catch { aviso('No se ha podido escanear', 'error'); }
  }
  async function anadirArchivos(archivos, { deFuera = false } = {}) {
    const nuevas = [];
    for (const f of archivos) {
      if (adjuntos.length + nuevas.length >= MAX_FOTOS) { aviso(`Como mucho ${MAX_FOTOS} a la vez`, 'error'); break; }
      const pdf = f.type === 'application/pdf' || (!f.type && /\.pdf$/i.test(f.name || ''));
      if (pdf) {
        if (f.size > PDF_MAX_MB * 1024 * 1024) { aviso(`El PDF pesa más de ${PDF_MAX_MB} MB`, 'error'); continue; }
        let cab;
        try { cab = new Uint8Array(await f.slice(0, 1024).arrayBuffer()); } catch { cab = new Uint8Array(); }
        if (!esPdf(cab)) { aviso(`«${nombreSeguroPdf(f.name)}» no es un PDF`, 'error'); continue; }
        let paginas = null;
        try { if (f.size <= 8 * 1048576) paginas = paginasPdf(new TextDecoder('latin1').decode(await f.arrayBuffer())); } catch { /* sin páginas */ }
        const doc = f.type === 'application/pdf' ? f : new File([f], f.name, { type: 'application/pdf' });
        nuevas.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, archivo: doc, esPdf: true, paginas, nombre: nombreSeguroPdf(f.name), deFuera });
        continue;
      }
      if (!/^(image|video)\//.test(f.type || '')) { aviso('Solo fotos, vídeos y PDF', 'error'); continue; }
      if (f.size > LIMITE_ARCHIVO_MB * 1024 * 1024) { aviso(`Pesa más de ${LIMITE_ARCHIVO_MB} MB. Graba solo la serie (unos 30 segundos).`, 'error'); continue; }
      let url = null;
      try { url = URL.createObjectURL(f); } catch { /* */ }
      nuevas.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, archivo: f, url, esVideo: /^video\//.test(f.type || ''), deFuera });
    }
    anadir(nuevas);
  }
  function elegido(e) {
    const archivos = [...(e.currentTarget.files || [])];
    e.currentTarget.value = '';
    if (!archivos.length) return;
    const malos = archivos.filter((f) => !/^(image|video)\//.test(f.type || ''));
    if (malos.length) aviso('Solo fotos y vídeos', 'error');
    anadirArchivos(archivos.filter((f) => /^(image|video)\//.test(f.type || '')));
  }
  async function elegidoDoc(e) {
    const archivos = [...(e.currentTarget.files || [])];
    e.currentTarget.value = '';
    const malos = archivos.filter((f) => f.type && f.type !== 'application/pdf');
    for (const f of malos) aviso(`«${nombreSeguroPdf(f.name)}» no es un PDF`, 'error');
    await anadirArchivos(archivos.filter((f) => !f.type || f.type === 'application/pdf').map((f) => (f.type ? f : new File([f], f.name || 'documento.pdf', { type: 'application/pdf' }))));
  }
  // v0.56: pegar una captura (o un archivo) en el cuadro de escribir y soltar archivos encima del chat (ordenador)
  const pegar = (e) => {
    const fs = [...(e.clipboardData?.files || [])];
    if (!fs.length || editando) return;
    e.preventDefault();
    anadirArchivos(fs);
  };
  const conArchivos = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  const arrastrar = {
    onDragEnter: (e) => { if (conArchivos(e) && !editando) { e.preventDefault(); setSoltando(true); } },
    onDragOver: (e) => { if (conArchivos(e) && !editando) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } },
    onDragLeave: (e) => { if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget)) setSoltando(false); },
    onDrop: (e) => { if (!conArchivos(e)) return; e.preventDefault(); setSoltando(false); if (!editando) anadirArchivos([...(e.dataTransfer.files || [])]); },
  };
  // v0.56: lo que llega desde «Compartir» (Android) para esta conversación: a la bandeja de adjuntos, sin enviarlo
  useEffect(() => {
    if (archivosIniciales?.length) anadirArchivos(archivosIniciales);
    // (153, app de iPhone) y un enlace o un texto compartido desde otra app: se deja escrito, sin enviarlo
    const coger = () => {
      const x = tomarParaChat(atletaId, { conTexto: true });
      if (x?.archivos?.length) anadirArchivos(x.archivos, { deFuera: true });
      if (x?.texto) setTexto((t) => (t.trim() ? `${t.trimEnd()} ${x.texto}` : x.texto));
    };
    coger();
    window.addEventListener('fbe-compartidos', coger);
    return () => window.removeEventListener('fbe-compartidos', coger);
  }, [archivosIniciales, atletaId]);
  const quitarAdjunto = (a) => { if (a.url) URL.revokeObjectURL(a.url); setAdjuntos((xs) => xs.filter((x) => x.id !== a.id)); };

  // Un mensaje de una sesión, un check-in o un vídeo del diario se contesta en ese mismo hilo (lo pide la base)
  const enElChat = (c) => !c || (!c.sesion_id && !c.checkin_id && (!c.archivo_id || c.adjunto));
  const limpiarCompositor = () => {
    setTexto(''); setCitando(null); setEditando(null); setRapidasFuera(false); setImportante(false); setUnaVez(false);
    borrarBorrador(almacen(), miId, atletaId);
    if (area.current) { area.current.style.height = 'auto'; area.current.classList.remove('desborda'); area.current._fbeLargo = -1; }
  };

  // (pegatinas del chat, 154) una pegatina sale al momento por la bandeja de salida, como un texto (con la cita si la hay)
  function enviarPegatina(k, t, { limpiar = false } = {}) {
    if (!salida || !con154 || editando) return;
    vibrar('chat-enviar', { sonido: false });
    const cita = enElChat(citando) ? citando : null;
    try { salida.encolar({ atletaId, autor: yo, texto: t, respondeA: cita?.id || null, pegatina: k }); } catch (err) { aviso(err.message, 'error'); return; }
    apuntarRecientePeg(almacen(), miId, k);
    if (limpiar) limpiarCompositor(); else setCitando(null);
    separador.current = null;
    requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight));
  }

  // (1.0.11, W13) una pegatina tuya (hecha de una foto) sale como foto: PNG con su fondo transparente, sin recomprimir
  function enviarMia(m) {
    if (editando) return;
    try {
      const archivo = archivoDeMia(m);
      const cita = enElChat(citando) ? citando : null;
      vibrar('chat-enviar', { sonido: false });
      encolarSubidas([{ archivo, url: URL.createObjectURL(archivo), preparada: true, respondeA: cita?.id || null }]);
      setCitando(null);
      separador.current = null;
    } catch (err) { aviso(err?.message || 'No se ha podido mandar', 'error'); }
  }

  async function enviar(e) {
    e?.preventDefault();
    if (enviando) return;
    const t = texto.trim();
    if (editando) {
      if (!t) return;
      setEnviando(true);
      try {
        await api.editarMensaje(editando.id, t);
        limpiarCompositor();
        await conv.recargar(true); avisarCambio();
      } catch (err) { aviso(err.message, 'error'); } finally { setEnviando(false); }
      return;
    }
    if ((!t && !adjuntos.length)) return;
    // (mensajes, B57) enviar, con su clic seco
    vibrar('chat-enviar', { sonido: false });
    const cita = citando;
    // v0.55: el texto suelto, a la bandeja de salida: sale en el chat al momento (⏱) y se envía (o espera la cobertura)
    if (!adjuntos.length && enElChat(cita) && salida) {
      try { salida.encolar({ atletaId, autor: yo, texto: t, respondeA: cita?.id || null, importante: yo === 'coach' && importante, respondeSeg: cita?._seg ?? null }); } catch (err) { aviso(err.message, 'error'); return; }
      // (iPhone 1.0.10, F15) con quién hablas, al iPhone (para sugerirlo al compartir desde otra app)
      if (typeof pluginNativo('FbeApp')?.donarConversacion === 'function') import('./compartir-sugerencias.js').then((s) => s.donarConversacion({ conversacion: s.conversacionDe(yo, atletaId), nombre: yo === 'coach' ? nombreAtleta : nombreCoach })).catch(() => {});
      limpiarCompositor();
      separador.current = null;
      requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight));
      return;
    }
    // v0.56: las fotos, los vídeos y los PDF salen al momento como burbujas con su progreso (y «Cancelar»); el pie va con
    // la primera (como WhatsApp con varias fotos), y la cita también
    // (revisión) las fotos se preparan antes (reducidas y sin sus datos); si alguna no se ha podido limpiar, se avisa
    if (adjuntos.length) {
      const pendientes = [...adjuntos];
      const citaId = cita && enElChat(cita) ? cita.id : null;
      setEnviando(true);
      let preparadas;
      try {
        preparadas = await Promise.all(pendientes.map(async (a) => {
          if (a.esVideo || a.esPdf || a.editada || a.preparada) return a;
          const r = await prepararFoto(a.archivo, { hd });
          return { ...a, archivo: r.archivo, preparada: true, sucia: !r.limpia };
        }));
      } finally { setEnviando(false); }
      // (156) ver una vez: una sola foto o un solo vídeo, sin pie (lo escrito sale antes, como un mensaje)
      const v1 = con156 && unaVez && preparadas.length === 1 && !preparadas[0].esPdf && !preparadas[0].esAudio;
      if (v1 && t && salida) { try { salida.encolar({ atletaId, autor: yo, texto: t, respondeA: citaId, importante: yo === 'coach' && importante }); } catch (err) { aviso(err.message, 'error'); return; } }
      const items = preparadas.map((a, i) => (v1 ? { ...a, texto: '', respondeA: t ? null : citaId, enDiario: false, hd, importante: false, unaVez: true }
        : { ...a, texto: i === 0 ? t : '', respondeA: i === 0 ? citaId : null, enDiario: a.esVideo && yo === 'atleta' && enDiario, hd, importante: i === 0 && yo === 'coach' && importante }));
      if (items.some((a) => a.sucia)) { setSinLimpiar(items); return; }
      salirConAdjuntos(items);
      return;
    }
    setEnviando(true);
    try {
      if (cita && !enElChat(cita)) {
        await api.comentar({ atletaId, sesionId: cita.sesion_id, checkinId: cita.checkin_id, archivoId: cita.archivo_id, texto: t, autor: yo, respondeA: cita.id });
      } else {
        await api.enviarMensaje(atletaId, { texto: t, autor: yo, respondeA: cita?.id || null, importante: yo === 'coach' && importante });
      }
      limpiarCompositor();
      separador.current = null;
      await conv.recargar(true);
      alCambiar?.();
    } catch (err) { aviso(err.message, 'error'); } finally { setEnviando(false); setProgreso(null); }
  }

  // v0.48: el coach programa el mensaje para más tarde (solo texto)
  async function enviarProgramado({ enviarEn }) {
    const t = texto.trim();
    try {
      await api.enviarMensaje(atletaId, { texto: t, autor: yo, enviarEn, respondeA: citando && enElChat(citando) ? citando.id : null });
      limpiarCompositor(); setProgramar(null);
      aviso(`Programado para el ${fmtProgramado(enviarEn)}`);
      await conv.recargar(true); alCambiar?.();
    } catch (err) { aviso(err.message, 'error'); }
  }
  async function reprogramar(c, cambios) {
    try {
      await api.reprogramarMensaje(c.id, cambios);
      setProgramar(null);
      aviso(cambios.enviarEn ? `Ahora sale el ${fmtProgramado(cambios.enviarEn)}` : 'Enviado');
      await conv.recargar(true); alCambiar?.();
    } catch (err) { aviso(err.message, 'error'); }
  }

  // Las fotos (ya preparadas), los vídeos y los PDF, a la cola de subidas; la bandeja y el cuadro se vacían
  const salirConAdjuntos = (items) => {
    setAdjuntos([]);
    limpiarCompositor();
    separador.current = null;
    setSinLimpiar(null);
    encolarSubidas(items);
  };
  // v0.56: la cola de lo que se sube (una a una, en orden): cada una con su progreso y «Cancelar». Sin cobertura, o si la
  // base lo rechaza, se queda con «!» para reintentarla o quitarla. Las fotos se reducen antes (sin EXIF), salvo las ya
  // editadas (ya lo están).
  const subidasRef = useRef([]);
  subidasRef.current = subidas;
  const senales = useRef(new Map());
  const subiendo = useRef(false);
  const cambiarSubida = (id, c) => setSubidas((xs) => xs.map((x) => (x.id === id ? { ...x, ...c } : x)));
  const quitarSubida = (id) => { const x = subidasRef.current.find((y) => y.id === id); if (x?.url && !x.compartidaUrl) URL.revokeObjectURL(x.url); setSubidas((xs) => xs.filter((y) => y.id !== id)); };
  function encolarSubidas(items) {
    const ahora = Date.now();
    const nuevas = items.map((a, i) => ({ id: `${ahora}-${i}-${Math.random().toString(36).slice(2, 8)}`, archivo: a.archivo, url: a.url || null, esVideo: !!a.esVideo, esPdf: !!a.esPdf,
      esAudio: !!a.esAudio, nombre: a.nombre || null, paginas: a.paginas || null, seg: a.seg || null, onda: a.onda || null, editada: !!a.editada, preparada: !!a.preparada, hd: !!a.hd, enDiario: !!a.enDiario,
      texto: a.texto || '', respondeA: a.respondeA || null, importante: !!a.importante, notaVideo: !!a.notaVideo, unaVez: !!a.unaVez, progreso: 0, estado: 'espera', error: null, creado_en: new Date(ahora + i).toISOString() }));
    subidasRef.current = [...subidasRef.current, ...nuevas];
    setSubidas(subidasRef.current);
    requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight));
    procesarSubidas();
  }
  async function procesarSubidas() {
    if (subiendo.current) return;
    subiendo.current = true;
    try {
      for (;;) {
        const x = subidasRef.current.find((y) => y.estado === 'espera');
        if (!x) break;
        cambiarSubida(x.id, { estado: 'subiendo', progreso: 0.02 });
        subidasRef.current = subidasRef.current.map((y) => (y.id === x.id ? { ...y, estado: 'subiendo' } : y));
        const senal = {};
        senales.current.set(x.id, senal);
        try {
          let archivo = x.archivo, poster = null, duracion_seg = x.seg;
          if (!x.esVideo && !x.esPdf && !x.esAudio && !x.editada && !x.preparada && comprimible(archivo.type)) archivo = (await prepararFoto(archivo, { hd: x.hd })).archivo;
          if (x.esVideo) { const cap = await capturarPoster(archivo).catch(() => null); poster = cap?.poster || null; duracion_seg = cap?.duracion ?? null; }
          if (!subidasRef.current.some((y) => y.id === x.id)) continue; // cancelada mientras se preparaba
          await api.enviarMensaje(atletaId, { texto: x.texto, archivo, autor: yo, enDiario: x.enDiario, poster, duracion_seg, paginas: x.paginas, onda: x.onda, respondeA: x.respondeA, importante: !!x.importante, notaVideo: !!x.notaVideo, unaVez: !!x.unaVez,
            alProgreso: (p) => cambiarSubida(x.id, { progreso: Math.max(0.02, Math.min(1, p)) }), senal });
          quitarSubida(x.id);
          subidasRef.current = subidasRef.current.filter((y) => y.id !== x.id);
          sonarSi('enviado');
          await conv.recargar(true);
          alCambiar?.();
        } catch (err) {
          if (err?.cancelado || !subidasRef.current.some((y) => y.id === x.id)) continue;
          const m = err?.sinConexion ? 'Sin conexión: se ha quedado sin enviar' : err?.message || 'No se ha podido enviar';
          cambiarSubida(x.id, { estado: 'fallo', error: m });
          subidasRef.current = subidasRef.current.map((y) => (y.id === x.id ? { ...y, estado: 'fallo' } : y));
        } finally { senales.current.delete(x.id); }
      }
    } finally { subiendo.current = false; }
  }
  const cancelarSubida = (id) => {
    const senal = senales.current.get(id);
    subidasRef.current = subidasRef.current.filter((y) => y.id !== id);
    quitarSubida(id);
    if (senal) senal.cancelada = true;
    try { senal?.abortar?.(); } catch { /* */ }
    aviso('Envío cancelado');
  };
  const reintentarSubida = (id) => { cambiarSubida(id, { estado: 'espera', error: null, progreso: 0 }); subidasRef.current = subidasRef.current.map((y) => (y.id === id ? { ...y, estado: 'espera', error: null } : y)); procesarSubidas(); };

  // (v0.180) una nota de voz que no pudo salir (sin conexión) se vuelve a enviar sola al volver la conexión
  useEffect(() => {
    const vuelve = () => { for (const x of subidasRef.current) if (x.estado === 'fallo' && x.esAudio) reintentarSubida(x.id); };
    window.addEventListener('online', vuelve);
    return () => window.removeEventListener('online', vuelve);
  }, []);

  // v0.56: las notas de voz; al enviarla, sale como las fotos: al momento, con su progreso
  // (v0.179) hasta dos minutos con la migración 081 (sin ella, el minuto de siempre); al soltar el micro, sale; y el orden
  // de los mensajes, para que al acabar una nota suene la siguiente
  const [limiteVoz, setLimiteVoz] = useState(LIMITE_VOZ_SIN_081);
  useEffect(() => { let vivo = true; api.vozLimite?.().then((n) => { if (vivo && n) setLimiteVoz(n); }).catch(() => {}); return () => { vivo = false; }; }, []);
  useEffect(() => { ponerOrdenVoz(mensajes); return () => ponerOrdenVoz([]); }, [mensajes]);
  const enviarVozRef = useRef(null);
  // (v0.180) el estado del micro (bloqueado: el botón lo avisa), la hoja «Activar el micro» la primera vez, y «grabando audio…» para la otra parte
  const micro = useEstadoMicro();
  const grab = useGrabadora({ alError: (m) => aviso(m, 'error'), alAviso: (m) => aviso(m), alAyuda: () => setHoja('micro'), alActivar: () => setHoja('activar-micro'), alGrabando: () => canal.current?.escribiendo(yo, 'voz'), alEnviar: (x) => enviarVozRef.current?.(x), limite: limiteVoz, clave: atletaId ? `chat-${miId || ''}-${atletaId}` : null });
  // (1.0.10, F13) «Nota de voz a mi coach» (atajo o botón de Acción): al abrir el chat, ya grabando (sin el dedo). El aviso
  // (widgets-app.js, fbeequipo://ir/grabar) vale 8 segundos: si no se abre un chat en ese rato, nada
  const grabRef = useRef(grab);
  grabRef.current = grab;
  const editandoRef = useRef(editando);
  editandoRef.current = editando;
  useEffect(() => {
    const ir = () => { if (!editandoRef.current) setTimeout(() => grabRef.current.empezar({ manos: true }), 350); };
    const t = globalThis.__fbeGrabarAlAbrir;
    if (t) { globalThis.__fbeGrabarAlAbrir = 0; if (Date.now() - t < 8000) ir(); }
    window.addEventListener('fbe-grabar-voz', ir);
    return () => window.removeEventListener('fbe-grabar-voz', ir);
  }, []);
  const enviarVoz = (x) => {
    const archivo = new File([x.blob], `nota-de-voz.${x.ext}`, { type: x.tipo });
    let url = null;
    try { url = URL.createObjectURL(x.blob); } catch { /* */ }
    grab.descartar();
    const citaId = citando && enElChat(citando) ? citando.id : null;
    setCitando(null);
    encolarSubidas([{ archivo, url, esAudio: true, seg: x.seg, onda: x.onda, respondeA: citaId }]);
  };
  enviarVozRef.current = enviarVoz;

  // v0.54: lo del menú de cada mensaje
  const responder = (c) => { setMenu(null); setEditando(null); setSeleccion(null); setCitando(c); setTimeout(() => area.current?.focus(), 0); };
  const editar = (c) => { setMenu(null); setCitando(null); setAdjuntos([]); setEditando(c); setTexto(c.texto); setTimeout(() => { if (area.current) { ajustarAlto(area.current); area.current.focus(); } }, 0); };
  // (pulido 5) la reacción se ve al tocarla y se guarda por detrás (si no se puede guardar, se quita y se avisa)
  async function reaccionar(c, emoji) {
    setMenu(null);
    const mia = (c.reacciones || []).find((r) => r.usuario_id === miId)?.emoji || null;
    const queda = mia === emoji ? null : emoji;
    if (queda) vibrar('chat-reaccion', { sonido: false });
    const cambio = (lista) => (Array.isArray(lista) ? lista.map((x) => (x.id !== c.id ? x : {
      ...x, reacciones: [...(x.reacciones || []).filter((r) => r.usuario_id !== miId), ...(queda ? [{ comentario_id: c.id, usuario_id: miId, emoji: queda }] : [])],
    })) : lista);
    try { await conv.alMomento(cambio, () => api.reaccionarMensaje(c.id, emoji)); avisarCambio(); } catch (err) { aviso(err.message, 'error'); }
  }
  async function destacar(cs, si = null) {
    setMenu(null);
    const lista = Array.isArray(cs) ? cs : [cs];
    const poner = si ?? !lista.every((c) => c.destacado);
    try {
      for (const c of lista) if (!!c.destacado !== poner) await api.destacar(c.id, poner);
      aviso(poner ? (lista.length > 1 ? `${lista.length} destacados` : 'Destacado') : 'Ya no está destacado');
      setSeleccion(null);
      await conv.recargar(true);
    } catch (err) { aviso(err.message, 'error'); }
  }
  async function confirmarEliminar(cs) {
    let pendienteStorage = false, cancelados = 0, n = 0;
    try {
      for (const c of cs) {
        const r = await api.eliminarMensaje(c);
        n++;
        if (r.estado === 'cancelado') cancelados++;
        if (yo === 'coach' && r.almacenamiento === 'pendiente') pendienteStorage = true;
        if (citando?.id === c.id) setCitando(null);
      }
      // (si el coach no ha podido borrar la foto de Storage, lo dice: queda en la cola y se reintenta)
      if (n) vibrar('chat-borrar', { sonido: false });
      if (pendienteStorage) aviso('No se pudo borrar el archivo del almacenamiento; se reintentará', 'error');
      else aviso(cancelados && cancelados === n ? 'Envío cancelado' : n > 1 ? `${n} mensajes eliminados` : 'Mensaje eliminado');
    } catch (err) { aviso(err.message, 'error'); }
    setEliminar(null); setSeleccion(null);
    await conv.recargar(true); fijado.recargar(true); avisarCambio();
  }
  const copiarMensaje = async (c) => { setMenu(null); aviso((await copiar(c.texto)) ? 'Copiado' : 'No se ha podido copiar'); };
  async function fijarCon(c, duracion) {
    setFijar(null);
    try { await api.fijarMensaje(atletaId, c.id, duracion); aviso(`Fijado ${DURACIONES_FIJAR.find(([k]) => k === duracion)?.[1] || ''}`.trim()); await fijado.recargar(true); avisarCambio(); }
    catch (err) { aviso(err.message, 'error'); }
  }
  async function desfijar() {
    setMenu(null);
    try { await api.desfijarMensaje(atletaId); aviso('Ya no está fijado'); await fijado.recargar(true); avisarCambio(); } catch (err) { aviso(err.message, 'error'); }
  }
  async function silenciar(opcion) {
    setHoja((h) => (h === 'silenciar' ? null : h));
    try { await api.silenciar(atletaId, opcion); aviso(opcion ? 'Silenciado: no te sonará nada de esta conversación' : 'Notificaciones activadas'); await silencios.recargar(true); alCambiar?.(); }
    catch (err) { aviso(err.message, 'error'); }
  }

  // v0.55: seleccionar varios (desde el menú de un mensaje); Escape sale
  const elegidos = seleccion ? vista.filter((c) => seleccion.has(c.id)) : [];
  const acciones = accionesSeleccion(elegidos, yo);
  const alternar = (c) => setSeleccion((s) => { const n = new Set(s || []); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n; });
  const seleccionar = (c) => { setMenu(null); setBuscando(false); setSeleccion(new Set([c.id])); };
  useEffect(() => {
    if (!seleccion) return undefined;
    const tecla = (e) => { if (e.key === 'Escape' && !document.querySelector('[aria-modal="true"]')) { e.preventDefault(); setSeleccion(null); } };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [!!seleccion]);
  async function copiarSeleccion() {
    const t = textoCopiado(elegidos, nombreDe);
    aviso((await copiar(t)) ? (elegidos.length > 1 ? `${elegidos.length} mensajes copiados` : 'Copiado') : 'No se ha podido copiar');
    setSeleccion(null);
  }

  // v0.55: lo que no salió: reintentar o eliminar (de la bandeja)
  const reintentar = (c) => { setFallido(null); salida?.reintentar(c.cliente_id); };
  const descartar = (c) => { setFallido(null); salida?.descartar(c.cliente_id); };

  // v0.55: emojis donde está el cursor (y a los recientes)
  const cursor = useRef({ a: null, b: null });
  const recordarCursor = () => { const el = area.current; if (el) cursor.current = { a: el.selectionStart, b: el.selectionEnd }; };
  function ponerEmoji(e) {
    const { texto: t, cursor: k } = insertarEnTexto(texto, e, cursor.current.a, cursor.current.b);
    setTexto(t);
    cursor.current = { a: k, b: k };
    apuntarReciente(almacen(), e);
    setTimeout(() => { const el = area.current; if (el) { ajustarAlto(el); if (enOrdenador()) { el.focus(); el.setSelectionRange(k, k); } } }, 0);
  }
  const alternarEmojis = () => {
    if (emojis) { setEmojis(false); setTimeout(() => area.current?.focus(), 0); return; }
    recordarCursor();
    // En el móvil, el panel ocupa el sitio del teclado: el cuadro deja de tener el foco y el teclado se va
    if (!enOrdenador()) area.current?.blur();
    setEmojis(true);
    requestAnimationFrame(() => { if (abajoRef.current) window.scrollTo(0, document.documentElement.scrollHeight); });
  };

  // v0.54: respuestas rápidas con «/» al principio (el coach)
  const qRapida = yo === 'coach' && !editando && !rapidasFuera ? consultaRapida(texto) : null;
  useEffect(() => { if (qRapida !== null && rapidas === null) api.respuestasGuardadas().then(setRapidas).catch(() => setRapidas([])); }, [qRapida !== null]);
  const filtradas = qRapida !== null ? filtrarRapidas(rapidas || [], qRapida).slice(0, 5) : [];
  const verRapidas = qRapida !== null && filtradas.length > 0;
  useEffect(() => { setIRapida(0); }, [qRapida]);
  // (v0.201) {nombre} y {apodo} (sin apodo, su nombre); los demás huecos se quedan a la vista para completarlos
  const rellenar = (t) => rellenarHuecos(t, { nombre: primerNombre });
  // (IA del iPhone, tercera tanda) lo último del atleta sin contestar: tu iPhone elige de tus respuestas guardadas
  const sinContestar = useMemo(() => (yo === 'coach' && pluginNativo('FbeApp')?.iaResponder ? mensajeSinContestar(vista) : null), [vista, yo]);
  const elegirRapida = (r) => { setTexto(rellenar(r.texto)); setTimeout(() => { if (area.current) { ajustarAlto(area.current); area.current.focus(); } }, 0); };
  function teclaArea(e) {
    if (verRapidas) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setIRapida((i) => (i + 1) % filtradas.length); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setIRapida((i) => (i - 1 + filtradas.length) % filtradas.length); return; }
      if (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); elegirRapida(filtradas[Math.min(iRapida, filtradas.length - 1)]); return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setRapidasFuera(true); return; }
    }
    if (e.key === 'Escape' && emojis) { e.preventDefault(); setEmojis(false); return; }
    if (e.key === 'Escape' && (editando || citando)) { e.preventDefault(); if (editando) limpiarCompositor(); else setCitando(null); return; }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { enviar(e); return; }
    // (v0.56) ↑ con el cuadro vacío: editar tu último mensaje (si aún se puede, en sus 15 minutos)
    if (e.key === 'ArrowUp' && !texto && !adjuntos.length && !editando && !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey) {
      const c = ultimoEditable(vista, yo, (x) => puedeEditar(x, yo) && !x.encuesta);
      if (c) { e.preventDefault(); editar(c); }
      return;
    }
    // (v0.55) En el ordenador, Enter envía (Mayús+Enter salta de línea); en el móvil, Enter salta de línea
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.isComposing && enOrdenador()) { e.preventDefault(); enviar(e); }
  }

  // Separadores por día (v0.55: «Hoy», «Ayer», «martes», «12 de octubre»). (v0.211) Memorizados: al escribir no cambian
  const grupos = useMemo(() => {
    const gs = [];
    for (const c of vistaPintada) {
      const clave = aISO(new Date(c.creado_en));
      const g = gs[gs.length - 1];
      if (g && g.clave === clave) g.items.push(c); else gs.push({ clave, dia: etiquetaDia(c.creado_en), items: [c] });
    }
    return gs;
  }, [vistaPintada]);
  const etiqueta = (c) => {
    if (!c.contexto) return null;
    if (c.contexto.tipo === 'sesion') return `En ${c.contexto.nombre}`;
    if (c.contexto.tipo === 'checkin') return yo === 'coach' ? 'En su check-in' : 'En tu check-in';
    if (!c.contexto.nombre) return null;
    return yo === 'coach' ? `En su ${c.contexto.nombre}` : `En tu ${c.contexto.nombre}`;
  };
  // v0.49: los mensajes seguidos de la misma persona van juntos (v0.55: el pico, en el primero de cada grupo)
  const agrupado = useMemo(() => Object.fromEntries(gruposChat(vista.map((c) => ({ ...c, contexto: etiqueta(c) ? c.contexto : null })), { dia: (iso) => aISO(new Date(iso)) }).map((x) => [x.id, x])), [vista, yo]);
  const sep = separador.current;
  const sinLeerDelOtro = useMemo(() => {
    if (!sep?.id) return [];
    const i = vista.findIndex((c) => c.id === sep.id);
    return i < 0 ? [] : vista.slice(i).filter((c) => c.autor !== yo);
  }, [sep?.id, vista, yo]);
  // v0.55: lo nuevo desde que se abrió el chat entra deslizándose (lo que ya estaba, o lo anterior que se carga, no)
  const conocidos = useRef(null);
  const abiertoEn = useRef(Date.now());
  if (!conocidos.current && conv.datos) conocidos.current = new Set(vista.map((c) => c.cliente_id || c.id));
  const esNueva = (c) => !!conocidos.current && !conocidos.current.has(c.cliente_id || c.id) && (c.pendiente || c.fallo || Date.parse(c.creado_en) >= abiertoEn.current - 5000);

  // (v0.211, rendimiento) lo que hacen las burbujas, siempre lo último (BurbujaFija no se vuelve a pintar si no cambia lo suyo)
  const enBurbuja = useRef({});
  // v0.55: las fotos y los vídeos del chat, en orden, para el visor
  const medios = useMemo(() => mediosDe(mensajes).filter((m) => m.tipo === 'foto' || m.tipo === 'video').reverse().map((m) => ({ mensaje: porId[m.mensajeId], archivo: m.archivo })), [mensajes]);
  const abrirMedio = (c) => {
    if (!c.archivo) return;
    if (c.archivo.tipo === 'video_tecnica' || c.archivo.tipo === 'foto_progreso') { setAbierto(c); return; }
    const i = medios.findIndex((m) => m.archivo.id === c.archivo.id);
    if (i >= 0) setVisor({ inicio: i }); else setAbierto(c);
  };
  const cuentas = useMemo(() => {
    const ms = mediosDe(mensajes);
    return { medios: ms.filter((m) => m.tipo === 'foto' || m.tipo === 'video').length, docs: ms.filter((m) => m.tipo === 'documento' || m.tipo === 'archivo').length, enlaces: enlacesDe(mensajes).length };
  }, [mensajes]);
  const vigente = fijadoVigente(fijado.datos) ? fijado.datos : null;

  // (mensajes, B32) las fotos sueltas seguidas del mismo autor, en mosaico; cada una sigue siendo su mensaje
  const fotoSola = (c) => !!c.archivo && (c.archivo.tipo === 'adjunto' || c.archivo.tipo === 'foto_progreso') && /^image\//.test(c.archivo.mime || '') && esMarcador(c) && !etiqueta(c) && !c.encuesta;
  const cortesMosaico = new Set(sep?.id ? [sep.id] : []);
  const separadorSinLeer = sep ? (
    <>
      <div id="chat-sin-leer" class="chat-sin-leer" role="separator" aria-label={textoNoLeidos(sep.n).toLowerCase()}><span>{textoNoLeidos(sep.n)}</span></div>
      {/* (mensajes, F30) el coach, con 5 o más sin leer: «Resumir lo que no has leído» (con el iPhone; si no, nada) */}
      {yo === 'coach' && <ResumenSinLeer mensajes={sinLeerDelOtro} nombre={primerNombre} />}
    </>
  ) : null;
  const pintar = (c, enMosaico = false) => (
    <BurbujaFija c={c} enMosaico={enMosaico} yo={yo} miId={miId} gr={agrupado[c.id] || { primero: true, ultimo: true }} etq={etiqueta(c)} citado={c.responde_a ? porId[c.responde_a] || null : null}
        nombreDe={nombreDe} quienes={primerNombre} consulta={buscando ? consulta : ''} actual={buscando && actualId === c.id} resaltada={resaltada === c.id} hayMas={hayMas}
        nueva={esNueva(c)} fijado={vigente?.comentario_id === c.id}
        seleccionando={!!seleccion} seleccionado={!!seleccion?.has(c.id)} alAlternar={() => enBurbuja.current.alternar(c)}
        alMenu={() => (c.fallo ? setFallido(c) : c.pendiente ? null : setMenu(c))} alResponder={() => enBurbuja.current.responder(c)} alIrA={(...a) => enBurbuja.current.irA(...a)} alAbrir={() => enBurbuja.current.abrirMedio(c)}
        alContexto={() => (c.contexto.tipo === 'archivo' ? setAbierto(c) : enBurbuja.current.irContexto?.(c.contexto))} alReacciones={() => setQuien(c)} alFallo={() => setFallido(c)}
        alCancelarSubida={(id) => enBurbuja.current.cancelarSubida(id)} alReintentarSubida={(id) => enBurbuja.current.reintentarSubida(id)} alRecargar={() => enBurbuja.current.recargar()}
        alDobleToque={puedeReaccionar(c) && !c.pendiente && !c.fallo ? () => enBurbuja.current.dobleToque?.(c) : null} alUnaVez={() => enBurbuja.current.abrirUnaVez(c)} />
  );
  // (fluidez, 20/12/2026) La lista, memorizada: al escribir (cada tecla cambia «texto») el chat se vuelve a pintar, pero lo de
  // dentro de la lista es el mismo y Preact se lo salta entero (antes repasaba las 400 burbujas en cada tecla). Aquí va todo
  // lo que usa la lista; si una burbuja pasa a depender de algo más, hay que añadirlo.
  const listaPintada = useMemo(() => grupos.map((g) => (
          <section key={g.clave} class="chat-dia" data-dia={g.dia} aria-label={g.dia}>
            <span class="chat-sep">{g.dia}</span>
            {gruposMosaico(g.items, fotoSola, cortesMosaico).map((x) => (x.tipo === 'mosaico' ? (
              <Fragment key={x.clave}>
                {sep?.id === x.cs[0].id && separadorSinLeer}
                <div class={`chat-mosaico ${x.cs[0].autor === yo ? 'mio' : 'suyo'}`} data-n={Math.min(x.cs.length, 4)} role="group" aria-label={`${x.cs.length} fotos`}>
                  {x.cs.map((c) => <Fragment key={c.cliente_id || c.id}>{pintar(c, true)}</Fragment>)}
                </div>
              </Fragment>
            ) : (
              <Fragment key={x.c.cliente_id || x.c.id}>
                {sep?.id === x.c.id && separadorSinLeer}
                {pintar(x.c)}
              </Fragment>
            )))}
          </section>
        )), [grupos, agrupado, porId, yo, miId, primerNombre, buscando, consulta, actualId, resaltada, hayMas, vigente?.comentario_id, seleccion, sep?.id, sep?.n, sinLeerDelOtro, !!conocidos.current]);
  const herramientas = (
    <>
      <button type="button" class="btn btn-icono plano" aria-label="Buscar en el chat" onClick={abrirBusqueda}><Icono n="buscar" /></button>
      <button type="button" class="btn btn-icono plano" aria-label="Más opciones del chat" onClick={() => setHoja('menu')}><Icono n="opciones" /></button>
    </>
  );
  const barraBusqueda = (
    <div class="chat-busqueda" role="search">
      <input ref={inputBusqueda} class="entrada" type="search" aria-label="Buscar en el chat" placeholder="Buscar en el chat…" value={consulta}
        onInput={(e) => setConsulta(e.currentTarget.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (e.shiftKey) siguiente(); else anterior(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrarBusqueda(); } }} />
      <span class="mini secundario num chat-busqueda-n" role="status">{contador}</span>
      <button type="button" class="btn btn-icono plano" aria-label="Coincidencia anterior (más antigua)" disabled={!encontrados.length || (pos + 1 >= encontrados.length && !hayMas)} onClick={anterior}><Icono n="arriba" /></button>
      <button type="button" class="btn btn-icono plano" aria-label="Coincidencia siguiente (más reciente)" disabled={pos <= 0} onClick={siguiente}><Icono n="abajo" /></button>
      <button type="button" class="btn btn-icono plano" aria-label="Cerrar la búsqueda" onClick={cerrarBusqueda}><Icono n="cerrar" /></button>
    </div>
  );
  // v0.56: debajo de la búsqueda, buscar por tipo e ir a una fecha
  const filtrosBusqueda = buscando && (
    <div class="chat-busqueda-filtros" role="group" aria-label="Buscar por tipo o ir a una fecha">
      <div class="chat-busqueda-tipos" role="radiogroup" aria-label="Qué buscar">
        {[[null, 'Todo'], ...TIPOS_BUSQUEDA].map(([k, t]) => (
          <button key={k || 'todo'} type="button" role="radio" aria-checked={filtroTipo === k ? 'true' : 'false'} class={`btn btn-peq chip ${filtroTipo === k ? 'activo' : ''}`} onClick={() => setFiltroTipo(k)}>{t}</button>
        ))}
      </div>
      <label class="chat-busqueda-fecha"><Icono n="calendario" /><span class="sr">Ir a una fecha</span>
        <input type="date" class="entrada" max={aISO(new Date())} aria-label="Ir a una fecha" onChange={(e) => irAFecha(e.currentTarget.value)} /></label>
    </div>
  );
  // v0.55: con mensajes seleccionados, la cabecera dice cuántos y qué se puede hacer con ellos
  const barraSeleccion = seleccion && (
    <div class="chat-seleccion" role="toolbar" aria-label="Mensajes seleccionados">
      <button type="button" class="btn btn-icono plano" aria-label="Salir de la selección" onClick={() => setSeleccion(null)}><Icono n="cerrar" /></button>
      <strong class="chat-seleccion-n" role="status">{elegidos.length === 1 ? '1 seleccionado' : `${elegidos.length} seleccionados`}</strong>
      <button type="button" class="btn btn-icono plano" aria-label="Copiar" disabled={!acciones.copiar} onClick={copiarSeleccion}><Icono n="copiar" /></button>
      <button type="button" class="btn btn-icono plano" aria-label={elegidos.length && elegidos.every((c) => c.destacado) ? 'Quitar destacado' : 'Destacar'} disabled={!acciones.destacar} onClick={() => destacar(elegidos)}><Icono n="estrella" /></button>
      <button type="button" class={`btn btn-icono plano ${acciones.eliminar.ok ? '' : 'no-disponible'}`} aria-label={acciones.eliminar.ok ? 'Eliminar para todos' : `Eliminar para todos (no disponible: ${acciones.eliminar.motivo})`}
        aria-disabled={acciones.eliminar.ok ? undefined : 'true'} title={acciones.eliminar.motivo || 'Eliminar para todos'}
        onClick={() => (acciones.eliminar.ok ? setEliminar(elegidos) : aviso(acciones.eliminar.motivo))}><Icono n="basura" /></button>
      {yo === 'coach' && <button type="button" class="btn btn-icono plano" aria-label="Reenviar" disabled={!acciones.reenviar} onClick={() => setReenviar(elegidos)}><Icono n="reenviar" /></button>}
      {yo === 'coach' && <button type="button" class="btn btn-icono plano" aria-label="Guardar como nota, tarea o recordatorio" disabled={!acciones.copiar} onClick={() => setConvertir(elegidos)}><Icono n="guardar" /></button>}
    </div>
  );
  const abrirContacto = () => { setHoja('contacto'); };

  const conTexto = !!texto.trim();
  const mostrarEnviar = conTexto || adjuntos.length > 0 || !!editando;
  const grabandoVoz = grab.estado === 'grabando' || grab.estado === 'pidiendo' || grab.estado === 'pausada';
  // (v0.209) en <html>, que hay chat (la lista y su barra): sin «:has()» que mire la página entera
  // (mensajes, B29 ◆) un mensaje con 🎉 o «¡felicidades!» de la otra parte suelta confeti una vez, la primera vez que lo ves
  // (los de los últimos tres días; se recuerda en este móvil). Respeta lo que cada uno quiere celebrar y «reducir movimiento»
  useEffect(() => {
    if (!conv.datos || !vista.length) return;
    let vistos;
    try { vistos = new Set(JSON.parse(localStorage.getItem('fbe-chat-efectos') || '[]')); } catch { vistos = new Set(); }
    const desde = Date.now() - 3 * 864e5;
    const nuevos = vista.slice(-30).filter((c) => c.autor !== yo && !vistos.has(c.id) && Date.parse(c.creado_en) >= desde && efectoDe(c));
    if (!nuevos.length) return;
    for (const c of nuevos) vistos.add(c.id);
    try { localStorage.setItem('fbe-chat-efectos', JSON.stringify([...vistos].slice(-200))); } catch { /* */ }
    if (document.visibilityState === 'visible') import('./confeti.js').then((m) => m.lanzarConfeti({ vibracion: 'chat-reaccion', momento: 'otros' })).catch(() => {});
  }, [ultimoClave, !!conv.datos]);

  // (mensajes, F31 y F32) al llegar desde un aviso o un recordatorio con un mensaje concreto, a ese mensaje
  // (iPhone 1.0.10, F14) si lo ha encendido, lo último de esta conversación al buscador del iPhone (un rato después de cargar)
  useEffect(() => {
    const lista = conv.datos;
    if (typeof pluginNativo('FbeApp')?.indexarMensajes !== 'function' || !Array.isArray(lista) || !lista.length) return undefined;
    const t = setTimeout(() => import('./buscador-mensajes.js').then((b) => b.indexarChat({ uid: miId, atletaId, yo, nombreOtro: yo === 'coach' ? nombreAtleta : nombreCoach, mensajes: lista })).catch(() => {}), 2500);
    return () => clearTimeout(t);
  }, [conv.datos]);
  // (iPhone 1.0.10, F27) el atleta, si lo ha encendido: lo último del chat al Apple Watch (también lo que acaba de escribir)
  useEffect(() => {
    const lista = conv.datos;
    if (yo !== 'atleta' || typeof pluginNativo('FbeWidgets')?.relojMensajes !== 'function' || !Array.isArray(lista) || !lista.length) return undefined;
    const t = setTimeout(() => import('./reloj-mensajes.js').then((r) => r.mandarAlReloj({ uid: miId, lista, coach: nombreCoach })).catch(() => {}), 1500);
    return () => clearTimeout(t);
  }, [conv.datos]);
  useEffect(() => {
    if (!conv.datos) return undefined;
    const ir = () => { const m = mensajePendiente(); if (m) setTimeout(() => irA(m), 120); };
    ir();
    window.addEventListener('fbe-ir-mensaje', ir);
    return () => window.removeEventListener('fbe-ir-mensaje', ir);
  }, [!!conv.datos]);

  // (mensajes, B11) con el teclado abierto, arrastrar el chat hacia abajo lo cierra (como en las apps de mensajes)
  useEffect(() => {
    const el = lista.current;
    if (!el) return undefined;
    let y0 = null;
    const empieza = (e) => { const r = document.documentElement; y0 = (r.dataset.teclado != null || r.hasAttribute('data-teclado-sistema')) && e.touches?.length === 1 ? e.touches[0].clientY : null; };
    const mueve = (e) => {
      if (y0 == null) return;
      if (e.touches[0].clientY - y0 > 48 && document.activeElement === area.current) { area.current.blur(); y0 = null; }
    };
    el.addEventListener('touchstart', empieza, { passive: true });
    el.addEventListener('touchmove', mueve, { passive: true });
    return () => { el.removeEventListener('touchstart', empieza); el.removeEventListener('touchmove', mueve); };
  }, []);

  useMarcaPagina('hay-chat-lista');
  useMarcaPagina('hay-chat-barra');
  // (W7) dos toques: tu reacción del doble toque (si ya era esa, se queda; si está apagado, nada)
  const dobleToque = (c) => {
    const e = leerAjustes().dobleToque ?? '💪';
    if (!e || !emojiValido(e)) return;
    if ((c.reacciones || []).find((r) => r.usuario_id === miId)?.emoji === e) { vibrar('chat-reaccion', { sonido: false }); return; }
    reaccionar(c, e);
  };
  enBurbuja.current = { abrirUnaVez: (c) => setViendoUnaVez(c), dobleToque, alternar, responder, irA: (id, o) => irA(id, { volver: true, ...o }), abrirMedio, irContexto, cancelarSubida, reintentarSubida, recargar: () => { conv.recargar(true); avisarCambio(); } };
  return (
    <div class={`chat msjc ${fondo && cabecera ? 'con-fondo' : ''} ${vigente ? 'con-fijado' : ''} ${seleccion ? 'seleccionando' : ''} ${emojis ? 'con-emojis' : ''} ${soltando ? 'soltando' : ''}`} ref={raiz} aria-label={`Chat con ${otro}`} {...arrastrar}>
      {soltando && <div class="chat-soltar" aria-hidden="true"><Icono n="clip" /><strong>Suelta aquí para adjuntarlo</strong><span class="peq">Fotos, vídeos o PDF</span></div>}
      {fondo && cabecera && <FondoChat />}
      {cabecera ? (
        <header class={`cabecera cabecera-chat ${buscando ? 'buscando' : ''} ${seleccion ? 'eligiendo' : ''}`}>
          {seleccion ? <><h1 class="sr">{cabecera.titulo}</h1>{barraSeleccion}</> : buscando ? <><h1 class="sr">{cabecera.titulo}</h1>{barraBusqueda}</> : (
            <>
              {cabecera.izquierda}
              <div class="titulo cabecera-contacto">
                <h1><button type="button" class="cabecera-contacto-boton" aria-haspopup="dialog" aria-label={`${cabecera.titulo}: info del contacto`} onClick={abrirContacto}>{cabecera.titulo}</button></h1>
                <div class={`sub ${escribe ? 'escribiendo' : ''}`}>{silenciado(silencio) && <Icono n="silencio" titulo="Silenciada" class="sub-silencio" />}{estado || cabecera.sub || ''}</div>
              </div>
              {cabecera.derecha}
              {herramientas}
            </>
          )}
        </header>
      ) : (
        <div class="chat-herramientas">
          {seleccion ? barraSeleccion : buscando ? barraBusqueda : <><span class={`peq secundario chat-estado ${escribe ? 'escribiendo' : ''}`}>{estado || ''}</span>{herramientas}</>}
        </div>
      )}
      {filtrosBusqueda}
      {/* (054) el coach, con los datos del atleta delante mientras escribe: la semana, el esfuerzo, el peso, el check-in */}
      {cabecera?.resumen?.length > 0 && !seleccion && !buscando && (
        <div class="chat-resumen" role="group" aria-label={`Resumen de ${cabecera.titulo}`}>
          {cabecera.resumen.map((ch) => <button type="button" key={ch.k} class={`chip ${ch.nivel || ''}`} onClick={() => cabecera.verResumen?.(ch.k)}>{ch.texto}</button>)}
        </div>
      )}
      {desdeCache && conv.error && <p class="chat-sin-red mini" role="status"><Icono n="sinred" /> Sin conexión: esto es lo guardado en este móvil</p>}
      {vigente && (
        <div class="chat-fijado">
          <button type="button" class="chat-fijado-ir" onClick={() => irA(vigente.comentario_id)}>
            <Icono n="chincheta" /><span class="pila-xs"><strong class="mini">Mensaje fijado</strong>{' '}<span class="peq chat-fijado-texto">{extractoCita(porId[vigente.comentario_id] || vigente.mensaje, 120)}</span></span>
            <span class="sr">. Ir al mensaje</span>
          </button>
          {yo === 'coach' && <button type="button" class="btn btn-icono plano" aria-label="Desfijar el mensaje" onClick={desfijar}><Icono n="cerrar" /></button>}
        </div>
      )}
      <div class="chat-lista" ref={lista}>
        <span ref={tope} class="chat-tope" aria-hidden="true" />
        {(hayMas || iDesde > 0) && datos && (
          <button type="button" class="btn btn-peq chat-anteriores" disabled={conv.cargando && iDesde <= 0} onClick={desdeCache && iDesde <= 0 ? () => conv.recargar() : cargarAnteriores}><Icono n="arriba" /> {conv.cargando && iDesde <= 0 ? 'Cargando los anteriores…' : 'Ver mensajes anteriores'}</button>
        )}
        {!datos && (conv.cargando || !conv.error) ? <Cargando texto="Cargando los mensajes" /> : !vista.length ? (
          <div class="chat-vacio">
            <Vacio ilustracion="mensajes" imagen="vacio-mensajes" titulo={yo === 'coach' ? `Tu conversación con ${primerNombre}` : `Tu conversación con ${nombreCoach}`}
              accion={<button type="button" class="btn btn-peq" onClick={() => raiz.current?.querySelector('.chat-area')?.focus()}><Icono n="editar" /> Escribir el primer mensaje</button>}>
              {yo === 'coach'
                ? 'Para lo que no es de una sesión concreta: le llega al momento, y lo de sus sesiones, check-ins y vídeos también sale aquí.'
                : 'Para lo que no es de una sesión concreta (un viaje, una molestia, una duda): tu coach lo recibe al momento, también fotos, vídeos y PDF.'}
            </Vacio>
          </div>
        ) : listaPintada}
        {/* (mensajes, B41) «escribiendo…» también abajo, como una burbuja en su sitio */}
        {escribe && vista.length > 0 && <div class={`chat-escribe-burbuja ${escribe === 'voz' ? 'voz' : ''}`} aria-hidden="true"><i /><i /><i /></div>}
        {modo === 'demo' && !conv.cargando && <p class="mini terciario chat-nota">En la demo no hay nadie al otro lado: lo que escribas se queda aquí.</p>}
        <span ref={fin} class="chat-fin" aria-hidden="true" />
      </div>
      <PildoraDia />
      {/* (fluidez, 20/12/2026) los botones que van y vienen, dentro de su caja: al salir «⌄» o «Volver» directamente en el
          chat, el navegador recalculaba el estilo del chat entero (reglas con «* + *»); dentro, solo el de la caja */}
      <div class="chat-flotantes" style="display:contents">
        {volverA && (
          <button type="button" class={`chat-volver ${volverA.abajo ? 'abajo' : 'arriba'}`} aria-label="Volver a donde estabas"
            onClick={() => { const y = volverA.y; setVolverA(null); window.scrollTo({ top: y, behavior: sinMovimiento() ? 'auto' : 'smooth' }); }}>
            <Icono n={volverA.abajo ? 'abajo' : 'arriba'} />
          </button>
        )}
        {!abajo && !!conv.datos && vista.length > 0 && (
          <button type="button" class={`chat-abajo ${nuevos > 0 && fotoOtro ? 'con-foto' : ''}`} onClick={irAbajo} aria-label={nuevos ? `${nuevos} ${nuevos === 1 ? 'mensaje nuevo' : 'mensajes nuevos'}: ir al primero` : 'Ir al final del chat'}>
            {nuevos > 0 && fotoOtro && <img class="chat-abajo-foto" src={fotoOtro} alt="" />}
            <Icono n="abajo" />{nuevos > 0 && <span class="chat-abajo-n num" aria-hidden="true">{nuevos > 99 ? '99+' : nuevos}</span>}
          </button>
        )}
      </div>
      <p class="sr" aria-live="polite">{nuevos && !abajo ? 'Hay mensajes nuevos más abajo' : ''}</p>

      <form class="chat-barra" ref={barra} onSubmit={enviar}>
        <div class="chat-barra-in">
          {sinContestar && !texto && !editando && !adjuntos.length && (
            <TusFrasesIA mensaje={sinContestar} datos={{ nombre: primerNombre }} clase="chat-tf"
              alElegir={(t) => { setTexto(t); setTimeout(() => { if (area.current) { ajustarAlto(area.current); area.current.focus(); } }, 0); }} />
          )}
          {verRapidas && (
            <ul class="chat-rapidas" id="chat-rapidas" role="listbox" aria-label="Respuestas rápidas">
              {filtradas.map((r, i) => (
                <li key={r.id} id={`rapida-${r.id}`} role="option" aria-selected={i === iRapida ? 'true' : 'false'} class={i === iRapida ? 'activa' : ''}
                  onMouseDown={(e) => e.preventDefault()} onClick={() => elegirRapida(r)}>
                  <strong>{r.titulo}</strong><span class="mini secundario">{rellenar(r.texto).slice(0, 90)}{r.texto.length > 90 ? '…' : ''}</span>
                </li>
              ))}
            </ul>
          )}
          {importante && yo === 'coach' && !editando && (
            <div class="chat-importante-compositor" role="status">
              <Icono n="alerta" />
              <div class="pila-xs">
                <strong class="peq">Mensaje importante</strong>
                <span class="mini secundario">Su aviso le llega aunque tenga puesto un modo Concentración. Solo para lo urgente.</span>
              </div>
              <button type="button" class="btn btn-icono plano" aria-label="Que no sea importante" onClick={() => setImportante(false)}><Icono n="cerrar" /></button>
            </div>
          )}
          {(citando || editando) && (
            <div class={`chat-cita-compositor ${editando ? 'editando' : ''} ${!editando && citando?.autor === yo ? 'de-mi' : 'de-otro'}`}>
              <Icono n={editando ? 'editar' : 'mensaje'} />
              <div class="pila-xs">
                <strong class="peq">{editando ? 'Editando el mensaje' : citando.autor === yo ? 'Respondiendo a tu mensaje' : `Respondiendo a ${nombreDe(citando.autor).replace(/^Tu coach$/, 'tu coach')}`}</strong>
                <span class="mini secundario chat-cita-texto">{extractoCita(editando || citando)}{!editando && Number.isInteger(citando?._seg) ? ` · en ${mmssVoz(citando._seg)}` : ''}</span>
              </div>
              <button type="button" class="btn btn-icono plano" aria-label={editando ? 'Cancelar la edición' : 'Cancelar la respuesta'} onClick={() => (editando ? limpiarCompositor() : setCitando(null))}><Icono n="cerrar" /></button>
            </div>
          )}
          {adjuntos.length > 0 && (
            <div class="chat-adjunto">
              <div class="chat-adjunto-tira">
                <div class="chat-adjunto-lista" role="list" aria-label={`${adjuntos.length} ${adjuntos.length === 1 ? 'archivo' : 'archivos'} para enviar`}>
                  {adjuntos.map((a, i) => (
                    <div key={a.id} class={`chat-adjunto-item ${a.esPdf ? 'es-pdf' : ''}`} role="listitem">
                      {a.esPdf ? <span class="chat-adjunto-pdf" title={a.nombre}><Icono n="documento" /><span class="mini">PDF</span></span>
                        : a.url && (a.esVideo ? <video src={a.url} muted playsInline preload="metadata" /> : <img src={a.url} alt="" />)}
                      {a.esVideo && <span class="chat-adjunto-video" aria-hidden="true"><Icono n="video" /></span>}
                      {!a.esVideo && !a.esPdf && comprimible(a.archivo.type) && <button type="button" class="chat-adjunto-editar" aria-label={`Editar la foto ${i + 1} (recortar, girar, dibujar, texto)`} onClick={() => setEditarFoto(a)}><Icono n="editar" /></button>}
                      <button type="button" class="chat-adjunto-quitar" aria-label={`Quitar ${a.esPdf ? `el documento ${a.nombre}` : a.esVideo ? 'el vídeo' : 'la foto'} ${i + 1}`} onClick={() => quitarAdjunto(a)}><Icono n="cerrar" /></button>
                    </div>
                  ))}
                </div>
                {adjuntos.length < MAX_FOTOS && <button type="button" class="chat-adjunto-mas" aria-label="Añadir más archivos" onClick={() => setHoja('adjuntar')}><Icono n="mas" /></button>}
              </div>
              <div class="pila-xs chat-adjunto-pie">
                <strong class="peq">{textoAdjuntos(adjuntos)} <span class="terciario">({mb(adjuntos.reduce((t, a) => t + a.archivo.size, 0))} MB{adjuntos.length > 1 ? `, máx. ${MAX_FOTOS}` : ''})</span></strong>
                {adjuntos.length === 1 && adjuntos[0].esPdf && <span class="mini secundario">{[adjuntos[0].nombre, adjuntos[0].paginas ? `${adjuntos[0].paginas} ${adjuntos[0].paginas === 1 ? 'página' : 'páginas'}` : null].filter(Boolean).join(' · ')}</span>}
                {adjuntos.some((a) => a.esVideo) && yo === 'atleta' && (
                  <label class="casilla mini"><input type="checkbox" checked={enDiario} onChange={(e) => setEnDiario(e.currentTarget.checked)} /><span>{adjuntos.filter((a) => a.esVideo).length > 1 ? 'Guardar los vídeos en mi diario como vídeos de técnica (tu coach los revisa)' : 'Guardarlo en mi diario como vídeo de técnica (tu coach lo revisa)'}</span></label>
                )}
                {adjuntos.some((a) => a.deFuera) && <span class="mini nota-coach chat-de-fuera" role="note"><Icono n="alerta" /><span>Te llega desde otra app: comprueba que es tuyo (y lo que se ve) antes de enviarlo.</span></span>}
                {adjuntos.some((a) => !a.esVideo && !a.esPdf) && (
                  <button type="button" class={`btn btn-peq chat-hd ${hd ? 'activo' : ''}`} aria-pressed={hd ? 'true' : 'false'} onClick={() => setHd((v) => !v)}
                    title={hd ? 'Las fotos salen en HD (más grandes)' : 'Las fotos salen reducidas (pesan menos)'}><Icono n="hd" /> HD</button>
                )}
                {/* (156, W14) ver una vez: con una sola foto o un solo vídeo */}
                {con156 && adjuntos.length === 1 && !adjuntos[0].esPdf && !adjuntos[0].esAudio && (
                  <button type="button" class={`btn btn-peq uv-boton ${unaVez ? 'activo' : ''}`} aria-pressed={unaVez ? 'true' : 'false'} onClick={() => setUnaVez((v) => !v)}
                    title={unaVez ? 'Se podrá ver una sola vez' : 'Mandar para ver una vez'}><span class="uv-ico" aria-hidden="true">1</span> Ver una vez</button>
                )}
                {unaVez && adjuntos.length === 1 && <span class="mini secundario uv-nota" role="note">Se abre una sola vez, no se puede guardar ni reenviar desde la app y se borra al verla (o a los 14 días).</span>}
              </div>
            </div>
          )}
          {/* (audios, A3) dos o más notas de voz sin escuchar: resumirlas juntas (solo en la app de iPhone) */}
          {!editando && pluginNativo('FbeApp')?.vozTranscribir && (() => { const v = vocesSinEscuchar(mensajes, yo); return v.length >= 2 ? <ResumenVoces notas={v.map((c) => ({ c, pedirUrl: () => api.urlArchivo(c.archivo.ruta, { tipo: 'audio' }) }))} nombre={yo === 'coach' ? primerNombre : ''} /> : null; })()}
          {/* (155, W8) el aviso de ausencia del coach: al atleta, su frase y su nota; al coach, que lo tiene puesto */}
          {ausencia && (yo === 'atleta' ? (
            <div class="cht2-ausencia" role="note"><Icono n="sol" /><span class="pila-xs"><strong class="peq">{textoAusencia(ausencia, (nombreDelCoach.datos || nombreCoach || 'Tu coach').split(' ')[0])}</strong>{ausencia.texto && <span class="mini">{ausencia.texto}</span>}</span></div>
          ) : (
            <div class="cht2-ausencia cht2-ausencia-coach" role="note"><Icono n="sol" /><span class="mini">Tienes puesto el aviso de ausencia hasta {diaLargo(ausencia.hasta)}: tus atletas lo ven encima de su chat.</span></div>
          ))}
          {/* (pegatinas del chat, 154, W3) un emoji solo en el cuadro: hasta tres pegatinas que lo llevan */}
          {con154 && !editando && !adjuntos.length && soloEmojis(texto) === 1 && <SugerenciasPegatina texto={texto.trim()} alEnviar={(k, t) => enviarPegatina(k, t, { limpiar: true })} />}
          {grab.estado === 'revisar' ? <PanelRevisar g={grab} alEnviar={enviarVoz} /> : (
          <div class="chat-escribir">
            <input ref={input} type="file" accept="image/*,video/*" multiple class="sr" tabIndex={-1} aria-label="Elegir fotos o vídeos de la galería" onChange={elegido} />
            <input ref={inputCamara} type="file" accept="video/*,image/*" capture="environment" class="sr" tabIndex={-1} aria-label="Hacer una foto o un vídeo" onChange={elegido} />
            <input ref={inputDoc} type="file" accept="application/pdf,.pdf" multiple class="sr" tabIndex={-1} aria-label="Elegir un PDF" onChange={elegidoDoc} />
            {grabandoVoz ? <PanelGrabando g={grab} /> : (
            <div class="chat-campo">
              <BotonEmojis abierto={emojis} alCambiar={alternarEmojis} />
              <textarea ref={area} class={`area chat-area ${luzBorrador ? 'con-borrador' : ''}`} rows={1} data-alto-fijo aria-label={editando ? 'Editar el mensaje' : yo === 'coach' ? `Escribir a ${primerNombre}` : 'Escribir a tu coach'}
                aria-autocomplete={yo === 'coach' ? 'list' : undefined} aria-controls={verRapidas ? 'chat-rapidas' : undefined}
                aria-activedescendant={verRapidas && filtradas[iRapida] ? `rapida-${filtradas[iRapida].id}` : undefined}
                placeholder={adjuntos.length ? 'Pie (opcional)…' : estrecho() ? 'Escribe…' : yo === 'coach' ? (enOrdenador() ? `Escribe a ${primerNombre}… («/» para tus respuestas)` : `Escribe a ${primerNombre}…`) : 'Escribe a tu coach…'} value={texto}
                onFocus={() => { if (emojis && !enOrdenador()) setEmojis(false); }} onSelect={recordarCursor} onKeyUp={recordarCursor} onClick={recordarCursor}
                onInput={(e) => { setTexto(e.currentTarget.value); setRapidasFuera(false); ajustarAlto(e.currentTarget); recordarCursor(); if (e.currentTarget.value.trim()) canal.current?.escribiendo(yo); }}
                onKeyDown={teclaArea} onPaste={pegar} />
              <button type="button" class="btn btn-icono plano" aria-label="Adjuntar" aria-haspopup="dialog" disabled={!!editando} onClick={() => setHoja('adjuntar')}><Icono n="clip" /></button>
              {!conTexto && !adjuntos.length && !editando && <button type="button" class="btn btn-icono plano chat-camara" aria-label="Cámara" onClick={() => inputCamara.current?.click()}><Icono n="camara" /></button>}
              {yo === 'coach' && conTexto && !adjuntos.length && !editando && <button type="button" class="btn btn-icono plano" aria-label="Programar envío" title="Programar envío" onClick={() => setProgramar({ nuevo: true })}><Icono n="reloj" /></button>}
            </div>
            )}
            {mostrarEnviar ? <button class="btn btn-primario btn-icono chat-enviar" aria-label={editando ? 'Guardar el cambio' : 'Enviar'} disabled={enviando || (!conTexto && !adjuntos.length)}><Icono n={editando ? 'hecho' : 'enviar'} /></button>
              : !(grabandoVoz && grab.bloqueada) && <BotonMicro g={grab} bloqueado={micro.estado === 'denied'} />}
          </div>
          )}
          {emojis && con154 && !editando && (
            <div class="chp-cambio" role="tablist" aria-label="Qué mandar">
              <button type="button" role="tab" aria-selected={vistaPanel !== 'pegatinas' ? 'true' : 'false'} onMouseDown={(e) => e.preventDefault()} onClick={() => cambiarVista('emojis')}><span aria-hidden="true">😊</span> Emojis</button>
              <button type="button" role="tab" aria-selected={vistaPanel === 'pegatinas' ? 'true' : 'false'} onMouseDown={(e) => e.preventDefault()} onClick={() => cambiarVista('pegatinas')}><span aria-hidden="true">🐺</span> Pegatinas</button>
            </div>
          )}
          {emojis && (con154 && !editando && vistaPanel === 'pegatinas' ? <PanelPegatinas uid={miId} alEnviar={(k, t) => enviarPegatina(k, t)} alAviso={(t) => aviso(t)} conWhatsApp={!!nativoPuede.whatsapp} alEnviarMia={enviarMia} conMias={!!nativoPuede.recortar} /> : <PanelEmojis alElegir={ponerEmoji} />)}
        </div>
      </form>

      {abierto && (
        <Hoja titulo={abierto.archivo?.tipo === 'adjunto' ? (/^image\//.test(abierto.archivo.mime || '') ? 'Foto' : 'Vídeo') : abierto.archivo?.tipo === 'foto_progreso' ? 'Foto de progreso' : 'Vídeo de técnica'} alCerrar={() => setAbierto(null)} ancho={760}>
          {abierto.archivo && <VerArchivo archivo={abierto.archivo} />}
          {abierto.archivo?.tipo !== 'adjunto' && <Hilo atletaId={atletaId} archivoId={abierto.archivoId} nombreAtleta={nombreAtleta} alCambiar={() => { conv.recargar(true); alCambiar?.(); }} vacio="Sin comentarios en este vídeo." />}
        </Hoja>
      )}
      {viendoUnaVez && <VisorUnaVez c={viendoUnaVez} quien={nombreDe(viendoUnaVez.autor)} alCerrar={() => { setViendoUnaVez(null); conv.recargar(true); }} />}
      {visor && medios.length > 0 && (
        <Visor medios={medios} inicio={visor.inicio} nombreDe={nombreDe} alCerrar={() => setVisor(null)} alResponder={(c) => responder(c)}
          alReenviar={yo === 'coach' ? (c) => setReenviar([c]) : null} puedeReenviar={(c) => reenviable(c, yo)} />
      )}
      {programar?.nuevo && <HojaProgramar titulo={`Programar el mensaje a ${primerNombre}`} alCerrar={() => setProgramar(null)} alGuardar={enviarProgramado} />}
      {programar && !programar.nuevo && (
        <HojaProgramar titulo="Cambiar el mensaje programado" inicial={programar.enviar_en} conTexto texto={programar.texto} boton="Guardar"
          alCerrar={() => setProgramar(null)} alGuardar={({ enviarEn, texto: t }) => reprogramar(programar, { enviarEn, texto: t })}
          alEnviarYa={({ texto: t }) => reprogramar(programar, { enviarEn: null, texto: t })} />
      )}
      {guardadas && (
        <HojaRespuestas nombre={primerNombre} texto={texto} alCerrar={() => setGuardadas(false)}
          alElegir={(t) => { setTexto((x) => (x.trim() ? `${x.trimEnd()}\n\n${t}` : t)); setGuardadas(false); area.current?.focus(); }} />
      )}
      {hoja === 'micro' && <AyudaMicro alCerrar={() => setHoja(null)} />}
      {hoja === 'activar-micro' && <ActivarMicro alCerrar={() => setHoja(null)} />}
      {hoja === 'adjuntar' && (
        <Hoja titulo="Adjuntar" alCerrar={() => setHoja(null)}>
          <ul class="lista hoja-acciones chat-adjuntar">
            <li><button type="button" class="accion-fila" onClick={() => { setHoja(null); inputCamara.current?.click(); }}><span class="ico"><Icono n="camara" /></span><span class="pila-xs"><strong>Cámara</strong><span class="peq secundario">Hacer una foto o un vídeo</span></span><span /></button></li>
            <li><button type="button" class="accion-fila" onClick={() => { setHoja(null); input.current?.click(); }}><span class="ico"><Icono n="imagen" /></span><span class="pila-xs"><strong>Galería</strong><span class="peq secundario">Fotos y vídeos (hasta {MAX_FOTOS} a la vez)</span></span><span /></button></li>
            <li><button type="button" class="accion-fila" onClick={() => { setHoja(null); inputDoc.current?.click(); }}><span class="ico"><Icono n="documento" /></span><span class="pila-xs"><strong>Documento</strong><span class="peq secundario">Un PDF de hasta {PDF_MAX_MB} MB</span></span><span /></button></li>
            {typeof pluginNativo('FbeApp')?.escanearDocumento === 'function' && <li><button type="button" class="accion-fila" onClick={() => { setHoja(null); escanearDocumento(); }}><span class="ico"><Icono n="camara" /></span><span class="pila-xs"><strong>Escanear un documento</strong><span class="peq secundario">Con la cámara, en PDF: bordes rectos y sin sombras</span></span><span /></button></li>}
            {puedeNotaVideo() && !editando && <li><button type="button" class="accion-fila" onClick={() => setHoja('nota-video')}><span class="ico"><Icono n="video" /></span><span class="pila-xs"><strong>Nota de vídeo</strong><span class="peq secundario">Hasta 1 minuto, en un círculo</span></span><span /></button></li>}
            {yo === 'coach' && !editando && <li><button type="button" class="accion-fila" onClick={() => { setHoja(null); setImportante(true); setTimeout(() => area.current?.focus(), 0); }}><span class="ico"><Icono n="alerta" /></span><span class="pila-xs"><strong>Mensaje importante</strong><span class="peq secundario">Para lo urgente: le avisa aunque tenga puesto un modo Concentración</span></span><span /></button></li>}
            {yo === 'coach' && con155 && !editando && <li><button type="button" class="accion-fila" onClick={() => setHoja('evento')}><span class="ico"><Icono n="calendario" /></span><span class="pila-xs"><strong>Evento</strong><span class="peq secundario">Una videollamada o una cita: día, hora y «Voy» o «No puedo»</span></span><span /></button></li>}
            {yo === 'coach' && <li><button type="button" class="accion-fila" onClick={() => setHoja('encuesta')}><span class="ico"><Icono n="encuesta" /></span><span class="pila-xs"><strong>Encuesta</strong><span class="peq secundario">Una pregunta con opciones (de 2 a 12)</span></span><span /></button></li>}
            {yo === 'coach' && <li><button type="button" class="accion-fila" onClick={() => { setHoja(null); setGuardadas(true); }}><span class="ico"><Icono n="rayo" /></span><span class="pila-xs"><strong>Respuestas guardadas</strong></span><span /></button></li>}
          </ul>
        </Hoja>
      )}
      {menu && (
        <HojaMensaje c={menu} yo={yo} miId={miId} fijado={vigente?.comentario_id === menu.id} rapidas={rapidasEmoji} alElegirReacciones={() => { setMenu(null); setHoja('reacciones'); }} alCerrar={() => setMenu(null)} alResponder={() => responder(menu)} alReaccionar={(e) => reaccionar(menu, e)}
          alCopiar={() => copiarMensaje(menu)} alEditar={() => editar(menu)} alEliminar={() => { setMenu(null); setEliminar([menu]); }} alDestacar={() => destacar(menu)}
          alInfo={() => { setMenu(null); setInfo(menu); }} alCambiar={() => { setMenu(null); setProgramar(menu); }} alSeleccionar={() => seleccionar(menu)}
          alFijar={() => { setMenu(null); setFijar(menu); }} alDesfijar={desfijar} alReenviar={() => { setMenu(null); setReenviar([menu]); }}
          alRecordar={() => { const m = menu; setMenu(null); if (recordatorioDe(m.id)) { quitarRecordatorio(m.id); aviso('Recordatorio quitado'); } else setRecordarDe(m); }}
          alResponderEn={esNotaVoz(menu) && posicionVoz(claveVoz(menu.archivo)) > 0 ? () => { const m = menu; responder({ ...m, _seg: posicionVoz(claveVoz(m.archivo)) }); } : null}
          enSeg={esNotaVoz(menu) ? posicionVoz(claveVoz(menu.archivo)) : 0}
          alTraducir={nativoPuede.traducir ? () => { const m = menu; setMenu(null); pluginNativo('FbeApp')?.traducirTexto?.({ texto: textoPlano(m.texto || '') }).catch(() => {}); } : null}
          favoritaPeg={esPegatina(menu) && leerFavoritasPeg(almacen(), miId).includes(menu.pegatina)}
          alFavoritaPeg={() => { const m = menu; setMenu(null); const n = alternarFavoritaPeg(almacen(), miId, m.pegatina); aviso(n.includes(m.pegatina) ? 'Añadida a tus pegatinas favoritas' : 'Quitada de tus pegatinas favoritas'); }}
          alRincon={yo === 'atleta' && api.fijarAnimo ? () => { const m = menu; setMenu(null); api.fijarAnimo('chat', m.id, true).then(() => aviso('Guardado en tu rincón de ánimo, en tu perfil')).catch((e) => aviso(e.message, 'error')); } : null} />
      )}
      {recordarDe && (
        <Hoja titulo="Recuérdamelo" alCerrar={() => setRecordarDe(null)}>
          <p class="peq secundario hoja-mensaje-texto">{extractoCita(recordarDe)}</p>
          <ul class="lista hoja-acciones">
            {horasRecordar().map((h) => (
              <li key={h.k}><button type="button" class="accion-fila" onClick={async () => {
                const m = recordarDe; setRecordarDe(null);
                const r = await recordar({ c: m, yo, atletaId, en: h.en });
                aviso(r === 'movil' ? `Te lo recordaré: ${h.t.toLowerCase()}` : `Te lo recordaré al abrir la app: ${h.t.toLowerCase()}`);
              }}><span class="ico"><Icono n="reloj" /></span><span class="pila-xs"><strong>{h.t}</strong></span><span /></button></li>
            ))}
          </ul>
          <p class="mini terciario">En la app del móvil te avisa el propio móvil; en el navegador, al abrir la app. Solo en este dispositivo.</p>
        </Hoja>
      )}
      {fijar && (
        <Hoja titulo="Fijar el mensaje" alCerrar={() => setFijar(null)}>
          <p class="peq secundario">Sale arriba del chat, para los dos, hasta que lo quites o pase el tiempo{vigente ? ' (sustituye al que está fijado ahora)' : ''}.</p>
          <ul class="lista hoja-acciones">
            {DURACIONES_FIJAR.map(([k, t]) => <li key={k}><button type="button" class="accion-fila" onClick={() => fijarCon(fijar, k)}><span class="ico"><Icono n="chincheta" /></span><span class="pila-xs"><strong>{t}</strong></span><span /></button></li>)}
          </ul>
        </Hoja>
      )}
      {fallido && (
        <Hoja titulo="No se ha enviado" alCerrar={() => setFallido(null)}>
          <p class="peq secundario">{fallido.error || 'El mensaje no ha podido salir.'}</p>
          <div class="fila-envolver">
            <button type="button" class="btn btn-primario" onClick={() => reintentar(fallido)}><Icono n="reiniciar" /> Reintentar</button>
            <button type="button" class="btn btn-peligro" onClick={() => descartar(fallido)}><Icono n="basura" /> Eliminar</button>
          </div>
        </Hoja>
      )}
      {eliminar && (() => {
        const prog = eliminar.length === 1 && eliminar[0].programado;
        return (
          <Hoja titulo={prog ? 'Cancelar el envío' : '¿Eliminar para todos?'} alCerrar={() => setEliminar(null)}>
            <p class="secundario">{prog ? `No le llegará a ${primerNombre}: el mensaje se borra.` : `${eliminar.length > 1 ? `Los ${eliminar.length} mensajes se quitarán` : 'Se quitará'} también del chat de ${otro}. En su lugar quedará «Se eliminó este mensaje».`}</p>
            <div class="fila-envolver">
              <button type="button" class="btn btn-peligro" onClick={() => confirmarEliminar(eliminar)}><Icono n="basura" /> {prog ? 'Cancelar el envío' : 'Eliminar para todos'}</button>
              <button type="button" class="btn plano" onClick={() => setEliminar(null)}>{prog ? 'Mantenerlo' : 'No eliminar'}</button>
            </div>
          </Hoja>
        );
      })()}
      {info && (
        <Hoja titulo="Info del mensaje" alCerrar={() => setInfo(null)}>
          <p class="peq secundario chat-info-texto">{extractoCita(porId[info.id] || info)}</p>
          <dl class="chat-info">
            {infoMensaje(porId[info.id] || info, Date.now(), { horaLeido: miVisible }).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </Hoja>
      )}
      {quien && (
        <Hoja titulo="Reacciones" alCerrar={() => setQuien(null)}>
          <ul class="lista chat-quien">
            {(porId[quien.id]?.reacciones || []).map((r) => (
              <li key={r.usuario_id} class="panel-pad separa">
                <span><span class="chat-quien-emoji" aria-hidden="true">{r.emoji}</span> {r.usuario_id === miId ? 'Tú' : yo === 'coach' ? primerNombre : 'Tu coach'}<span class="sr">: {NOMBRE_EMOJI[r.emoji] || r.emoji}</span></span>
                {r.usuario_id === miId && <button type="button" class="btn btn-peq" onClick={() => { setQuien(null); reaccionar(quien, r.emoji); }}>Quitar la mía</button>}
              </li>
            ))}
          </ul>
        </Hoja>
      )}
      {hoja === 'menu' && (
        <Hoja titulo="Opciones del chat" alCerrar={() => setHoja(null)}>
          <ul class="lista hoja-acciones">
            <li><button type="button" class="accion-fila" onClick={() => setHoja('contacto')}><span class="ico"><Icono n="perfil" /></span><span class="pila-xs"><strong>Info del contacto</strong></span><Icono n="derecha" class="cola" /></button></li>
            <li><button type="button" class="accion-fila" onClick={abrirBusqueda}><span class="ico"><Icono n="buscar" /></span><span class="pila-xs"><strong>Buscar en el chat</strong></span><Icono n="derecha" class="cola" /></button></li>
            <li><button type="button" class="accion-fila" onClick={() => setHoja('destacados')}><span class="ico"><Icono n="estrella" /></span><span class="pila-xs"><strong>Mensajes destacados</strong><span class="peq secundario">Los que has marcado con la estrella (solo los ves tú)</span></span><Icono n="derecha" class="cola" /></button></li>
            <li><button type="button" class="accion-fila" onClick={() => { setPestArchivos('multimedia'); setHoja('archivos'); }}><span class="ico"><Icono n="imagen" /></span><span class="pila-xs"><strong>Archivos, enlaces y documentos</strong></span><Icono n="derecha" class="cola" /></button></li>
            <li><button type="button" class="accion-fila" onClick={() => (silenciado(silencio) ? silenciar(null) : setHoja('silenciar'))}><span class="ico"><Icono n={silenciado(silencio) ? 'campana' : 'silencio'} /></span><span class="pila-xs"><strong>{silenciado(silencio) ? 'Activar las notificaciones' : 'Silenciar notificaciones'}</strong>{silenciado(silencio) && <span class="peq secundario">{textoSilencio(silencio)}</span>}</span><span /></button></li>
          </ul>
        </Hoja>
      )}
      {hoja === 'silenciar' && <HojaSilenciar alCerrar={() => setHoja(null)} alElegir={silenciar} />}
      {hoja === 'contacto' && (
        <InfoContacto yo={yo} nombre={yo === 'coach' ? nombreAtleta : nombreDelCoach.datos || 'Tu coach'} foto={fotoOtro} estado={estado} cuentas={cuentas} silencio={silencio}
          alSilenciar={silenciar} alCerrar={() => setHoja(null)} alBuscar={abrirBusqueda} alDestacados={() => setHoja('destacados')}
          alArchivos={(p) => { setPestArchivos(p); setHoja('archivos'); }} alFondo={(v) => setFondo(v !== 'liso')}
          alVerFicha={yo === 'coach' && cabecera?.verFicha ? () => { setHoja(null); cabecera.verFicha(); } : null} />
      )}
      {hoja === 'destacados' && <HojaDestacados atletaId={atletaId} nombreDe={nombreDe} alCerrar={() => setHoja(null)} alIr={(id) => { setHoja(null); setTimeout(() => irA(id), 60); }} />}
      {hoja === 'archivos' && <HojaArchivosChat mensajes={mensajes} hayMas={hayMas} pestana={pestArchivos} yo={yo} alCerrar={() => setHoja(null)} alAbrir={(c) => { setHoja(null); abrirMedio(c); }}
        alIr={(id) => { setHoja(null); setTimeout(() => irA(id), 60); }} alMas={() => setLimite((l) => l + 400)} />}
      {reenviar && <HojaReenviar mensajes={reenviar} alCerrar={() => setReenviar(null)} alHecho={() => { setReenviar(null); setSeleccion(null); alCambiar?.(); }} />}
      {convertir && <HojaConvertir mensajes={convertir} atleta={{ id: atletaId, nombre: nombreAtleta }} alCerrar={() => setConvertir(null)} alHecho={() => { setConvertir(null); setSeleccion(null); }} />}
      {editarFoto && (
        <EditorFoto archivo={editarFoto.archivo} hd={hd} alCerrar={() => setEditarFoto(null)}
          alListo={(f) => {
            const a = editarFoto;
            let url = null;
            try { url = URL.createObjectURL(f); } catch { /* */ }
            if (a.url) URL.revokeObjectURL(a.url);
            setAdjuntos((xs) => xs.map((x) => (x.id === a.id ? { ...x, archivo: f, url, editada: true } : x)));
            setEditarFoto(null);
          }} />
      )}
      {sinLimpiar && (
        <Hoja titulo="Foto sin limpiar" alCerrar={() => setSinLimpiar(null)}>
          <p class="nota-coach" role="alert"><Icono n="alerta" /><span>{sinLimpiar.filter((a) => a.sucia).length === 1 ? 'Esta foto no se ha podido limpiar' : `${sinLimpiar.filter((a) => a.sucia).length} fotos no se han podido limpiar`}: puede llevar la ubicación (GPS) y otros datos del móvil. Pasa con algunas HEIC del iPhone en este navegador.</span></p>
          <div class="fila-envolver">
            <button type="button" class="btn btn-primario" onClick={() => salirConAdjuntos(sinLimpiar)}><Icono n="enviar" /> Enviar igualmente</button>
            <button type="button" class="btn" onClick={() => { const malas = new Set(sinLimpiar.filter((a) => a.sucia).map((a) => a.id)); setAdjuntos((xs) => xs.filter((x) => { if (malas.has(x.id) && x.url) URL.revokeObjectURL(x.url); return !malas.has(x.id); })); setSinLimpiar(null); }}><Icono n="basura" /> Quitar {sinLimpiar.filter((a) => a.sucia).length === 1 ? 'esa foto' : 'esas fotos'}</button>
          </div>
        </Hoja>
      )}
      {hoja === 'nota-video' && (
        <GrabarNotaVideo alCerrar={() => setHoja(null)} alEnviar={(g) => {
          setHoja(null);
          const cita = citando && enElChat(citando) ? citando.id : null;
          encolarSubidas([{ archivo: g.archivo, url: g.url, esVideo: true, notaVideo: true, seg: g.seg, texto: '', respondeA: cita, importante: yo === 'coach' && importante }]);
          setCitando(null); setImportante(false);
          separador.current = null;
          vibrar('chat-enviar', { sonido: false });
        }} />
      )}
      {hoja === 'evento' && <HojaEvento atletaId={atletaId} para={primerNombre} alCerrar={() => setHoja(null)} alEnviado={() => { setHoja(null); conv.recargar(true); alCambiar?.(); sonarSi('enviado'); }} />}
      {hoja === 'encuesta' && <HojaEncuesta atletaId={atletaId} para={primerNombre} alCerrar={() => setHoja(null)} alEnviada={() => { setHoja(null); conv.recargar(true); alCambiar?.(); sonarSi('enviado'); }} />}
      {hoja === 'reacciones' && <HojaReaccionesRapidas uid={miId} alCerrar={() => { setRapidasEmoji(leerReacciones(almacen(), miId)); setHoja(null); }} />}
    </div>
  );
}

// (v0.58.1) El anclaje del chat: el primer mensaje bajo la cabecera (búsqueda binaria: van en orden de arriba abajo), dónde
// está en pantalla y cuánto queda por debajo; y volver a ponerlo ahí
function medirAncla(raiz) {
  const bs = raiz?.querySelectorAll('.chat-lista .burbuja[id]');
  if (!bs?.length) return null;
  const tope = document.querySelector('.cabecera')?.getBoundingClientRect().bottom || 0;
  let lo = 0, hi = bs.length - 1, i = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (bs[m].getBoundingClientRect().bottom > tope) { i = m; hi = m - 1; } else lo = m + 1; }
  if (i < 0) return null;
  const doc = document.documentElement;
  return { id: bs[i].id, top: bs[i].getBoundingClientRect().top, fin: doc.scrollHeight - window.scrollY - window.innerHeight };
}
function volverAlAncla(a) {
  const el = a && document.getElementById(a.id);
  if (!el) return false;
  const d = el.getBoundingClientRect().top - a.top;
  if (Math.abs(d) >= 1) window.scrollTo(0, window.scrollY + d);
  return true;
}

function ajustarAlto(el) {
  // Hasta unas 6 líneas; después, se desplaza dentro. (fluidez, 20/12/2026) El tope se mide una vez por tamaño de letra (antes,
  // en cada tecla). Al escribir, solo se toca el alto si el texto ya no cabe (antes se ponía «auto» y se volvía a medir en
  // cada tecla: dos cambios de estilo y dos recálculos por letra); al borrar o al cambiarlo entero, sí se mide de nuevo.
  const clave = document.documentElement.className.match(/\bletra-\S+/)?.[0] || '';
  if (!el._fbeMax || el._fbeMaxClave !== clave) {
    el._fbeMax = Math.round(parseFloat(getComputedStyle(el).lineHeight || '20') * 6 + 20) || 150;
    el._fbeMaxClave = clave;
    el._fbeLargo = -1;
  }
  const largo = el.value.length;
  const crece = el._fbeLargo >= 0 && largo >= el._fbeLargo;
  el._fbeLargo = largo;
  if (crece) {
    if (el.scrollHeight > el.clientHeight + 1 && el.clientHeight < el._fbeMax) el.style.height = `${Math.min(el._fbeMax, el.scrollHeight + (el.offsetHeight - el.clientHeight))}px`;
  } else {
    const antes = el.style.height;
    el.style.height = 'auto';
    const alto = `${Math.min(el._fbeMax, el.scrollHeight + (el.offsetHeight - el.clientHeight))}px`;
    el.style.height = alto === antes ? antes : alto;
  }
  // (el degradado de arriba, solo si ya no cabe todo: mensajes-a.css B16)
  el.classList.toggle('desborda', el.scrollHeight > el.clientHeight + 1);
}
// (fluidez) true desde que «valor» cambia con el componente ya montado (y para siempre): la animación de llegada va
// solo en lo que cambia a la vista, no en todo lo que se pinta al abrir
function useCambio(valor) {
  const r = useRef(null);
  if (r.current === null) r.current = { v: valor, cambio: false };
  else if (r.current.v !== valor) { r.current.v = valor; r.current.cambio = true; }
  return r.current.cambio;
}
const textoAdjuntos = (xs) => {
  if (xs.length === 1) return xs[0].esPdf ? 'Documento PDF' : xs[0].esVideo ? 'Vídeo' : 'Foto';
  if (xs.every((a) => a.esPdf)) return `${xs.length} documentos`;
  if (xs.some((a) => a.esPdf)) return `${xs.length} archivos`;
  return `${xs.length} fotos y vídeos`;
};

// Los ✓ de un mensaje propio: ⏱ (sale), ✓ (en la base), ✓✓ gris (le ha llegado), ✓✓ azul (lo ha leído)
function Ticks({ estado: e }) {
  if (!e) return null;
  if (e === 'pendiente') return <span class="visto pendiente" role="img" aria-label="enviando" title="Enviando"><Icono n="reloj" /></span>;
  if (e === 'fallo') return null;
  return <span class={`visto ${e === 'leido' ? 'leido' : e === 'entregado' ? 'entregado' : ''}`} title={TEXTO_ESTADO[e][0].toUpperCase() + TEXTO_ESTADO[e].slice(1)} aria-label={e === 'leido' ? 'visto' : TEXTO_ESTADO[e]}>{e === 'enviado' ? '✓' : '✓✓'}</span>;
}

// Una burbuja: deslizarla a la derecha responde (dedo o lápiz; touch-action: pan-y deja el desplazamiento vertical al
// navegador); mantenerla pulsada, el botón derecho, «Más opciones» o Mayús+F10 abren su menú. v0.55: la hora y los ✓
// dentro, abajo a la derecha (el texto deja su hueco), el pico en la primera del grupo, 1 a 3 emojis en grande y sin
// burbuja, «Leer más», «↪ Reenviado», los PDF y, al seleccionar varios, se marcan al tocarlas.
// (v0.61, 17) La tarjeta del informe del mes en el chat: «Ver el informe» lo abre en la app (se calcula al abrirlo)
function TarjetaInformeChat({ mes, atletaId, yo }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div class="tarjeta-informe-chat">
      <span class="tarjeta-informe-ico" aria-hidden="true"><Icono n="progreso" /></span>
      <span class="pila-xs"><strong class="peq">Informe de técnica</strong><span class="mini secundario">{textoMes(mes)}</span></span>
      <button type="button" class="btn btn-peq" onClick={(e) => { e.stopPropagation(); setAbierto(true); }} aria-haspopup="dialog">Ver el informe</button>
      {abierto && <HojaInforme atletaId={atletaId} mes={mes} esCoach={yo === 'coach'} alCerrar={() => setAbierto(false)} />}
    </div>
  );
}

// (v0.211, rendimiento) Una burbuja solo se vuelve a pintar si cambia lo suyo: al escribir en un chat largo, cada tecla
// repasaba todas (400 mensajes: en un móvil lento, unos 0,3 s por tecla). Las funciones no se comparan: las que pasa el
// chat llaman a lo último (enBurbuja); «quienes» lleva el nombre que usa nombreDe, para que cambie con él.
class BurbujaFija extends Component {
  shouldComponentUpdate(n) {
    const a = this.props;
    for (const k in n) {
      if (typeof n[k] === 'function') continue;
      if (k === 'gr') { if (a.gr?.primero !== n.gr?.primero || a.gr?.ultimo !== n.gr?.ultimo) return true; continue; }
      if (a[k] !== n[k]) return true;
    }
    for (const k in a) if (!(k in n)) return true;
    return false;
  }
  render(p) { return <Burbuja {...p} />; }
}

// (W4) la animación de un emoji solo que llega con el chat abierto (mensajes-a.css)
const CLASE_ANIM = { late: 'emo-late', agita: 'emo-agita', sube: 'emo-sube', salta: 'emo-salta' };
function Burbuja({ c, yo, miId, gr, etq, enMosaico = false, citado, nombreDe, consulta, actual, resaltada, hayMas, nueva, fijado, seleccionando, seleccionado, alAlternar, alMenu, alResponder, alIrA, alAbrir, alContexto, alReacciones, alFallo, alDobleToque = null, alUnaVez = null,
  alCancelarSubida, alReintentarSubida, alRecargar }) {
  const mio = c.autor === yo;
  const eliminado = !!c.eliminado_en;
  const ref = useRef(null);
  const gesto = useRef(null);
  const doble = useRef(null);
  const suprimirClic = useRef(false);
  const [entero, setEntero] = useState(false);
  const responder = !eliminado && !c.programado && !c.pendiente && !c.fallo && !seleccionando;
  const conMenu = (!eliminado || mio) && !c.pendiente;
  const reacciones = resumenReacciones(c.reacciones, miId);
  // (fluidez, 20/12/2026) la reacción y la estrella saltan solo si llegan con el chat abierto (no al abrirlo, en todas)
  const saltaReaccion = useCambio(reacciones.map((r) => r.emoji).join(''));
  const saltaEstrella = useCambio(!!c.destacado);
  const est = estadoEnvio(c, yo);
  // (pegatinas del chat, 154) una pegatina: sin burbuja, grande, con la hora encima
  const peg = esPegatina(c);
  const emojis = !peg && !c.archivo && !citado && !etq && !eliminado && !c.responde_a && !c.reenviado ? soloEmojis(c.texto) : 0;
  const largo = !eliminado && !entero && !esMarcador(c) && !peg ? recortarLargo(c.texto) : { texto: c.texto, cortado: false };
  const esDoc = c.archivo && (c.archivo.tipo === 'documento' || c.archivo.mime === 'application/pdf');
  // (v0.56) una nota de voz, una encuesta o algo que aún se está subiendo
  const esVoz = !!c.archivo && (c.archivo.tipo === 'audio' || /^audio\//.test(c.archivo.mime || ''));
  const conEncuesta = !!c.encuesta && !eliminado;
  // (155, W9) un evento: su tarjeta (sin el texto, que es para las versiones que no lo conocen)
  const conEvento = !!c.evento && !eliminado;
  // (156, W14) una foto o un vídeo de ver una vez: su píldora (nunca la imagen en el chat)
  const conUnaVez = !!c.una_vez && !eliminado;
  // (v0.61) el informe de técnica del mes que manda el coach: su tarjeta, con «Ver el informe»
  const mesInforme = !eliminado && !c.programado ? leerTarjetaInforme(c) : null;
  const sub = c.subida || null;
  const soloMedio = !!c.archivo && !esDoc && !esVoz && esMarcador(c) && !eliminado;
  // (1.0.10, F22) una nota de vídeo: en su círculo, sin el marco de la burbuja (también mientras sube)
  const notaVideo = !eliminado && (esNotaVideo(c.archivo) || !!sub?.notaVideo);
  const soltar = (e) => {
    const g = gesto.current;
    gesto.current = null;
    if (!g) return;
    clearTimeout(g.t);
    // (21/12/2026, W7) dos toques seguidos (dedo o lápiz, sin moverse, sin mantener y fuera de un botón): tu reacción del
    // doble toque (Ajustes, «Dos toques en un mensaje»)
    if (e?.type === 'pointerup' && alDobleToque && !g.activo && !g.largo && !g.control && g.tipo !== 'mouse' && (g.mov || 0) < 10) {
      const ahora = Date.now(), d = doble.current;
      if (d && ahora - d.t < 320 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 30) {
        doble.current = null;
        suprimirClic.current = true;
        setTimeout(() => { suprimirClic.current = false; }, 350);
        alDobleToque();
        ref.current?.classList.add('doble-toque');
        setTimeout(() => ref.current?.classList.remove('doble-toque'), 600);
        return;
      }
      doble.current = { t: ahora, x: e.clientX, y: e.clientY };
    }
    // El clic que sigue a soltar (tras deslizar o mantener pulsado) no cuenta; el siguiente, sí
    if (suprimirClic.current) setTimeout(() => { suprimirClic.current = false; }, 350);
    const el = ref.current;
    if (g.activo && el) {
      el.classList.remove('arrastrando');
      el.style.transform = '';
      el.style.removeProperty('--deslizado');
      if (g.dx > 56) alResponder();
    }
  };
  const bajar = (e) => {
    if (e.button > 0 || !conMenu || seleccionando || soloBotones()) return;
    if (e.target.closest('a, input, textarea')) return;
    const tipo = e.pointerType || 'mouse';
    gesto.current = { x0: e.clientX, y0: e.clientY, tipo, dx: 0, activo: false, largo: false, umbral: false, id: e.pointerId, mov: 0, control: !!e.target.closest('button, video, audio, img, svg'),
      t: tipo === 'mouse' ? null : setTimeout(() => { if (gesto.current) { gesto.current.largo = true; suprimirClic.current = true; vibrar('toque'); alMenu(); } }, 480) };
  };
  const mover = (e) => {
    const g = gesto.current;
    if (!g) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    g.mov = Math.max(g.mov || 0, Math.abs(dx), Math.abs(dy));
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) clearTimeout(g.t);
    if (!g.activo && g.tipo !== 'mouse' && responder && dx > 12 && Math.abs(dy) < 20) {
      g.activo = true;
      ref.current?.classList.add('arrastrando');
      try { ref.current?.setPointerCapture?.(g.id); } catch { /* */ }
    }
    if (g.activo) {
      g.dx = Math.max(0, dx);
      const x = Math.min(80, g.dx);
      ref.current.style.transform = `translateX(${x}px)`;
      ref.current.style.setProperty('--deslizado', String(Math.min(1, x / 56)));
      // (v0.55) al llegar al punto en que suelta y responde, un toque suave (con «Vibración al tocar»)
      if (!g.umbral && g.dx > 56) { g.umbral = true; vibrar('toque'); ref.current.classList.add('umbral'); }
      else if (g.umbral && g.dx <= 56) { g.umbral = false; ref.current.classList.remove('umbral'); }
      suprimirClic.current = true;
    }
  };
  const tecla = (e) => { if (conMenu && !seleccionando && (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) { e.preventDefault(); alMenu(); } };
  const clases = ['burbuja', mio ? 'mia' : 'suya', notaVideo ? 'nvc-burbuja' : '', c.archivo || (sub && !sub.esAudio && !sub.esPdf) ? 'con-medio' : '', esVoz || sub?.esAudio ? 'con-voz' : '', conEncuesta ? 'con-encuesta' : '', conEvento ? 'cht2-con-evento' : '', conUnaVez ? 'uv-burbuja' : '', sub ? 'subiendo' : '', soloMedio ? 'solo-medio' : '', peg ? 'chp-burbuja' : '', peg && nueva ? 'chp-llega' : '', c.programado ? 'programada' : '', gr.primero ? 'cola' : 'sigue sin-cola', gr.ultimo ? 'ultimo' : '', enMosaico ? 'en-mosaico' : '',
    eliminado ? 'eliminada' : '', reacciones.length ? 'con-reacciones' : '', actual ? 'actual' : '', resaltada ? 'resaltada' : '', emojis ? `solo-emojis emojis-${emojis}` : '',
    nueva ? 'nueva' : '', c.pendiente ? 'pendiente' : '', c.fallo ? 'fallida' : '', seleccionado ? 'seleccionada' : ''].filter(Boolean).join(' ');
  const hora = horaDe(c.creado_en);
  const pieDentro = (
    <>
      {fijado && <span class="burbuja-fijada" title="Fijado"><Icono n="chincheta" /><span class="sr">Fijado</span></span>}
      {c.destacado && <span class={`burbuja-estrella ${saltaEstrella ? 'salta' : ''}`} title="Destacado"><Icono n="estrella" /><span class="sr">Destacado</span></span>}
      {c.editado_en && !eliminado && <span class="burbuja-editado">Editado</span>}
      {c.programado ? <span class="programado"><Icono n="reloj" />Programado para el {fmtProgramado(c.enviar_en)}</span> : <span class="burbuja-hora">{hora}</span>}
      <Ticks estado={est} />
    </>
  );
  const textoVisible = largo.texto;
  // El hueco al final del texto (lo que ocupan la hora y los ✓, que van encima, abajo a la derecha)
  const anchoPie = 3.3 + (est ? 1.5 : 0) + (c.editado_en && !eliminado ? 3.9 : 0) + (c.destacado ? 1.2 : 0) + (fijado ? 1.2 : 0);
  const hueco = <span class="burbuja-hueco" aria-hidden="true" style={{ width: `${anchoPie.toFixed(1)}em` }} />;
  return (
    <article id={`msg-${c.id}`} ref={ref} tabIndex={-1} class={clases}
      onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} onKeyDown={tecla}
      onContextMenu={(e) => { if (!conMenu || seleccionando) return; e.preventDefault(); if (!gesto.current?.largo) { soltar(); alMenu(); } }}
      onClickCapture={(e) => { if (suprimirClic.current) { suprimirClic.current = false; e.preventDefault(); e.stopPropagation(); } }}>
      {responder && <span class="burbuja-deslizar" aria-hidden="true"><Icono n="mensaje" /></span>}
      {seleccionando && (
        <button type="button" class="burbuja-elegir" aria-pressed={seleccionado ? 'true' : 'false'} onClick={alAlternar}
          aria-label={`${seleccionado ? 'Quitar de la selección' : 'Seleccionar'}: ${nombreDe(c.autor)}, ${hora}, ${extractoCita(c, 60)}`}>
          <span class="burbuja-elegir-marca" aria-hidden="true">{seleccionado && <Icono n="hecho" />}</span>
        </button>
      )}
      {c.fallo && <button type="button" class="burbuja-fallo" aria-label="No se ha enviado: reintentar o eliminar" onClick={alFallo}>!</button>}
      {c.reenviado && !eliminado && <span class="burbuja-reenviado"><Icono n="reenviar" />Reenviado</span>}
      {c.importante && !eliminado && <span class="chat-imp-burbuja"><Icono n="alerta" />Importante</span>}
      {c.responde_a && !eliminado && (
        <button type="button" class={`burbuja-cita ${citado?.autor === yo ? 'de-mi' : ''}`} onClick={() => { alIrA(c.responde_a); if (citado && Number.isInteger(c.responde_seg)) setTimeout(() => { try { window.dispatchEvent(new CustomEvent('fbe-voz-desde', { detail: { id: c.responde_a, seg: c.responde_seg } })); } catch { /* */ } }, 450); }}>
          <strong>{citado ? nombreDe(citado.autor) : 'Mensaje anterior'}</strong>{' '}
          <span>{citado ? extractoCita(citado) : hayMas ? 'Tócalo para cargarlo' : 'Ya no está en el chat'}{citado && Number.isInteger(c.responde_seg) ? ` · en ${mmssVoz(c.responde_seg)}` : ''}</span>
          <span class="sr">{citado ? `. Responde a ${nombreDe(citado.autor) === 'Tú' ? 'tu mensaje' : 'su mensaje'}. Ir al mensaje` : '. Responde a un mensaje anterior. Ir al mensaje'}</span>
        </button>
      )}
      {etq && !eliminado && (
        <button type="button" class="burbuja-ctx" onClick={alContexto}>
          <Icono n={c.contexto.tipo === 'sesion' ? 'hoy' : c.contexto.tipo === 'checkin' ? 'checkin' : 'video'} />{etq}
        </button>
      )}
      {sub && <SubidaChat x={sub} alCancelar={() => alCancelarSubida(sub.id)} alReintentar={() => alReintentarSubida(sub.id)} />}
      {c.archivo && !eliminado && (esDoc ? <DocumentoChat archivo={c.archivo} /> : notaVideo ? <NotaVideoChat archivo={c.archivo} mio={mio} /> : esVoz ? <NotaVozChat c={c} mio={mio} alEscuchada={alRecargar} de={mio ? null : String(nombreDe(c.autor) || '').replace(/^Tu coach$/, 'tu coach')} /> : <MedioChat archivo={c.archivo} alAbrir={alAbrir} />)}
      {conEncuesta && <EncuestaChat key={`${c.encuesta.id}:${(c.encuesta.voto || []).join(',')}`} c={c} yo={yo} alVotado={alRecargar} />}
      {conEvento && <EventoChat key={`${c.evento.id}:${c.evento.respuesta || ''}`} c={c} yo={yo} conQuien={nombreDe(yo === 'coach' ? 'atleta' : 'coach')} alCambio={alRecargar} />}
      {conUnaVez && <UnaVezChat c={c} mio={mio} alAbrir={alUnaVez} />}
      {eliminado ? <p class="burbuja-texto burbuja-eliminada"><span aria-hidden="true">🚫 </span><em>Se eliminó este mensaje</em>{hueco}</p>
        : conEncuesta || conEvento || (sub && !c.texto) ? null
        : peg ? <DibujoPegatina k={c.pegatina} texto={c.texto} clase="chp-en-chat" />
        : !esMarcador(c) ? (
          <div class="burbuja-cuerpo">
            <TextoChat id={entero || !largo.cortado ? c.id : `${c.id}-corto`} texto={textoVisible} clase={emojis && nueva ? `burbuja-texto ${CLASE_ANIM[animEmoji(c.texto)] || ''}` : 'burbuja-texto'} resaltar={consulta} fin={largo.cortado || c.programado ? null : hueco} />
            {largo.cortado && <button type="button" class="burbuja-leer-mas" onClick={() => setEntero(true)}>Leer más</button>}
          </div>
        ) : null}
      {mesInforme && <TarjetaInformeChat mes={mesInforme} atletaId={c.atleta_id} yo={yo} />}
      <span class={`burbuja-pie ${c.programado ? 'pie-bloque' : ''} ${soloMedio ? 'sobre-medio' : ''} ${peg ? 'chp-pie' : ''}`}>{pieDentro}</span>
      {conMenu && !seleccionando && <button type="button" class="burbuja-mas" aria-label="Más opciones" aria-haspopup="dialog" onClick={alMenu} style={soloBotones() ? 'opacity:1;pointer-events:auto' : undefined}><Icono n="abajo" /></button>}
      {reacciones.length > 0 && (
        <button type="button" class={`burbuja-reacciones ${saltaReaccion ? 'salta' : ''}`} key={reacciones.map((r) => r.emoji).join('')} onClick={alReacciones}
          aria-label={`Reacciones: ${reacciones.map((r) => `${NOMBRE_EMOJI[r.emoji]} ${r.n}`).join(', ')}. Ver quién ha reaccionado`}>
          {reacciones.map((r) => <span key={r.emoji} aria-hidden="true">{r.emoji}</span>)}
          {c.reacciones.length > 1 && <span class="num" aria-hidden="true">{c.reacciones.length}</span>}
        </button>
      )}
    </article>
  );
}

// El menú de un mensaje (una hoja: en el móvil, abajo): las reacciones arriba y, debajo, lo que se puede hacer
function HojaMensaje({ c, yo, miId, fijado, rapidas = REACCIONES_CHAT, alElegirReacciones, alCerrar, alResponder, alReaccionar, alCopiar, alEditar, alEliminar, alDestacar, alInfo, alCambiar, alSeleccionar, alFijar, alDesfijar, alReenviar, alRincon = null, alRecordar = null, alFavoritaPeg = null, favoritaPeg = false, alTraducir = null, alResponderEn = null, enSeg = 0 }) {
  const mio = c.autor === yo;
  const eliminado = !!c.eliminado_en;
  const mia = (c.reacciones || []).find((r) => r.usuario_id === miId)?.emoji || null;
  const [todos, setTodos] = useState(false);
  const acciones = [
    !eliminado && !c.programado && ['responder', 'mensaje', 'Responder', alResponder],
    // (audios, A8) a una nota de voz que has dejado a medias: responder a ese momento
    alResponderEn && !eliminado && !c.programado && ['responder-en', 'micro', `Responder en ${mmssVoz(enSeg)}`, alResponderEn],
    !eliminado && !esMarcador(c) && ['copiar', 'copiar', 'Copiar', alCopiar],
    reenviable(c, yo) && ['reenviar', 'reenviar', 'Reenviar', alReenviar],
    yo === 'coach' && puedeReaccionar(c) && (fijado ? ['desfijar', 'chincheta', 'Desfijar', alDesfijar] : ['fijar', 'chincheta', 'Fijar', alFijar]),
    c.programado && mio && ['cambiar', 'reloj', 'Cambiar el texto o la hora', alCambiar],
    puedeEditar(c, yo) && !c.encuesta && ['editar', 'editar', 'Editar', alEditar],
    puedeReaccionar(c) && ['destacar', 'estrella', c.destacado ? 'Quitar destacado' : 'Destacar', alDestacar],
    // (perfil, tanda 4) un mensaje de su coach, a su rincón de ánimo (en su perfil; solo lo ve él)
    alRincon && yo === 'atleta' && c.autor === 'coach' && !eliminado && !c.programado && !esMarcador(c) && c.texto && ['rincon', 'sol', 'A tu rincón de ánimo', alRincon],
    // (mensajes, F31) a la hora que elijas, un aviso que te trae a este mensaje
    alRecordar && !eliminado && !c.programado && !c.pendiente && ['recordar', 'reloj', recordatorioDe(c.id) ? 'Quitar el recordatorio' : 'Recuérdamelo', alRecordar],
    // (pegatinas del chat, 154) una pegatina (no las de texto), a tus favoritas del panel
    alFavoritaPeg && esPegatina(c) && c.pegatina[0] !== 't' && ['favorita-peg', 'estrella', favoritaPeg ? 'Quitar de tus pegatinas favoritas' : 'Añadir a tus pegatinas favoritas', alFavoritaPeg],
    // (1.0.11, W16) traducir, en el propio iPhone (lo que te escriben)
    alTraducir && !mio && !eliminado && !esMarcador(c) && !esPegatina(c) && !c.evento && String(c.texto || '').trim() && ['traducir', 'texto', 'Traducir', alTraducir],
    ['seleccionar', 'seleccionar', 'Seleccionar', alSeleccionar],
    mio && !c.programado && ['info', 'pregunta', 'Info', alInfo],
    puedeEliminar(c, yo) && ['eliminar', 'basura', c.programado ? 'Cancelar el envío' : 'Eliminar para todos', alEliminar],
  ].filter(Boolean);
  return (
    <Hoja titulo="Mensaje" alCerrar={alCerrar} clase="hoja-mensaje">
      <p class={`peq hoja-mensaje-texto msjh-burbuja ${mio ? 'mia' : 'suya'}`}>{extractoCita(c)}</p>
      {puedeReaccionar(c) && (
        <div class="menu-reacciones" role="group" aria-label="Reaccionar">
          {/* v0.56: tus seis (y la tuya, si es otra); «+» para cualquier emoji */}
          {[...rapidas, ...(mia && !rapidas.includes(mia) ? [mia] : [])].map((e) => (
            <button key={e} type="button" class="menu-reaccion" aria-pressed={mia === e ? 'true' : 'false'} aria-label={mia === e ? `Quitar tu reacción (${NOMBRE_EMOJI[e]})` : `Reaccionar con ${NOMBRE_EMOJI[e]}`} onClick={() => alReaccionar(e)}>
              <span aria-hidden="true">{e}</span>
            </button>
          ))}
          <button type="button" class="menu-reaccion menu-reaccion-mas" aria-expanded={todos ? 'true' : 'false'} aria-label="Reaccionar con otro emoji" onClick={() => setTodos((v) => !v)}><Icono n="mas" /></button>
        </div>
      )}
      {todos && puedeReaccionar(c) && (
        <div class="pila-xs">
          <PanelEmojis alElegir={(e) => { if (emojiValido(e)) alReaccionar(e); }} />
          <button type="button" class="btn btn-peq" onClick={alElegirReacciones}><Icono n="editar" /> Elegir tus seis reacciones</button>
        </div>
      )}
      <ul class="lista hoja-acciones">
        {acciones.map(([id, ico, t, f]) => (
          <li key={id}><button type="button" class={`accion-fila accion-${id}`} onClick={f}><span class="ico"><Icono n={ico} /></span><span class="pila-xs"><strong>{t}</strong></span><span /></button></li>
        ))}
      </ul>
    </Hoja>
  );
}

// Mis destacados de esta conversación: tocar uno lleva a su mensaje
function HojaDestacados({ atletaId, nombreDe, alCerrar, alIr }) {
  const { api } = useApp();
  const lista = useCarga(() => api.destacados(atletaId), [atletaId]);
  return (
    <Hoja titulo="Mensajes destacados" alCerrar={alCerrar}>
      {lista.cargando && !lista.datos ? <Cargando /> : !lista.datos?.length ? (
        <Vacio icono="estrella" imagen="vacio-destacados" titulo="Sin mensajes destacados">Mantén pulsado un mensaje (o abre su menú) y toca «Destacar» para encontrarlo aquí. Solo los ves tú.</Vacio>
      ) : (
        <ul class="lista chat-destacados">
          {lista.datos.map((c) => (
            <li key={c.id}>
              <button type="button" class="chat-destacado" onClick={() => alIr(c.id)}>
                <span class="separa"><strong class="peq">{nombreDe(c.autor)}</strong><span class="mini terciario">{cuandoInfo(c.creado_en)}</span></span>
                <span class="peq secundario">{extractoCita(c)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Hoja>
  );
}

// «Archivos, enlaces y documentos»: lo de los mensajes cargados (lo que ya se puede ver), en tres pestañas
function HojaArchivosChat({ mensajes, hayMas, pestana = 'multimedia', yo, alCerrar, alAbrir, alIr, alMas }) {
  const [pest, setPest] = useState(pestana);
  const medios = mediosDe(mensajes).filter((m) => m.tipo === 'foto' || m.tipo === 'video');
  const docs = mediosDe(mensajes).filter((m) => m.tipo === 'documento' || m.tipo === 'archivo');
  const enlaces = enlacesDe(mensajes);
  const voces = mediosDe(mensajes).filter((m) => m.tipo === 'audio');
  const porId = Object.fromEntries(mensajes.map((c) => [c.id, c]));
  return (
    <Hoja titulo="Archivos, enlaces y documentos" alCerrar={alCerrar} ancho={720}>
      <Pestanas opciones={[['multimedia', `Multimedia (${medios.length})`], ['enlaces', `Enlaces (${enlaces.length})`], ['documentos', `Documentos (${docs.length})`], ['voz', `Notas de voz (${voces.length})`]]} valor={pest} alCambiar={setPest} etiqueta="Qué ver" idBase="chat-arch" />
      <div role="tabpanel" id="chat-arch-panel" aria-labelledby={`chat-arch-${pest}`} class="chat-arch-panel">
        {pest === 'multimedia' && (!medios.length ? <Vacio icono="imagen" imagen="vacio-fotos" titulo="Sin fotos ni vídeos">Las fotos y los vídeos que os enviéis por aquí salen en esta pestaña.</Vacio> : (
          <ul class="chat-rejilla">
            {medios.map((m) => <li key={m.archivo.id}><MedioChat archivo={m.archivo} mini alAbrir={() => alAbrir(porId[m.mensajeId])} /></li>)}
          </ul>
        ))}
        {pest === 'enlaces' && (!enlaces.length ? <Vacio icono="enlace" imagen="vacio-enlaces" titulo="Sin enlaces">Los enlaces que os mandéis (vídeos de YouTube, artículos…) salen aquí.</Vacio> : (
          <ul class="lista chat-enlaces">
            {enlaces.map((x) => (
              <li key={x.url} class="panel-pad chat-enlace">
                <a href={x.url} target="_blank" rel="noopener noreferrer" class="enlace-texto">{x.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 70)}</a>
                <span class="mini terciario">{cuandoInfo(x.creado_en)}</span>
                <button type="button" class="btn btn-peq" onClick={() => alIr(x.mensajeId)}>Ir al mensaje</button>
              </li>
            ))}
          </ul>
        ))}
        {pest === 'documentos' && (!docs.length ? <Vacio icono="bandeja" imagen="vacio-documentos" titulo="Sin documentos">Los PDF que os mandéis por el chat (un plan, una analítica, una guía) salen aquí.</Vacio> : (
          <ul class="lista chat-docs">
            {docs.map((m) => (
              <li key={m.archivo.id} class="panel-pad chat-doc">
                {m.tipo === 'documento' ? <DocumentoChat archivo={m.archivo} mini /> : <span>📄 Archivo</span>}
                <span class="mini terciario">{cuandoInfo(porId[m.mensajeId]?.creado_en)}</span>
                <button type="button" class="btn btn-peq" onClick={() => alIr(m.mensajeId)}>Ir al mensaje</button>
              </li>
            ))}
          </ul>
        ))}
        {pest === 'voz' && (!voces.length ? <Vacio icono="micro" imagen="vacio-notas-voz" titulo="Sin notas de voz">Las notas de voz que os mandéis salen aquí.</Vacio> : (
          <ul class="lista chat-docs">
            {voces.map((m) => (
              <li key={m.archivo.id} class="panel-pad chat-doc">
                <NotaVozChat c={porId[m.mensajeId] || { id: m.mensajeId, archivo: m.archivo }} mio={porId[m.mensajeId]?.autor === yo} encadena={false} />
                <span class="mini terciario">{cuandoInfo(porId[m.mensajeId]?.creado_en)}</span>
                <button type="button" class="btn btn-peq" onClick={() => alIr(m.mensajeId)}>Ir al mensaje</button>
              </li>
            ))}
          </ul>
        ))}
        {hayMas && <button type="button" class="btn btn-peq" onClick={alMas}><Icono n="arriba" /> Buscar también en los mensajes anteriores</button>}
      </div>
    </Hoja>
  );
}

// v0.54: el fondo del chat, con dibujos propios de FBE (pesas, un disco, una kettlebell, el pulso…), muy suaves y del
// color de acento; dibujado en la propia página (sin imágenes de fuera). Con el negro puro (OLED), sin dibujos.
function FondoChat() {
  return (
    <div class="chat-fondo" aria-hidden="true">
      <svg width="100%" height="100%">
        <defs>
          <pattern id="fbe-chat-dibujos" width="240" height="240" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 40h30M16 32v16M58 32v16M10 36v8M64 36v8" transform="rotate(-18 37 40)" />
              <path d="M142 46c0-9 18-9 18 0M151 78a15 15 0 1 0 0-30a15 15 0 1 0 0 30" />
              <path d="M30 128h16l6-12 8 24 6-12h18" />
              <path d="M196 108h10M195 113h12v30a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3z" transform="rotate(12 201 127)" />
              <path d="M112 206a16 16 0 1 0 0-32a16 16 0 1 0 0 32M112 194a4 4 0 1 0 0-8a4 4 0 1 0 0 8" />
              <path d="M40 178l-9 15h8l-3 13 10-17h-8l4-11z" />
              <path d="M98 34l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" />
              <path d="M198 222a11 11 0 1 0 0-22a11 11 0 1 0 0 22M198 194v6M198 206v-5l3 3" />
              <path d="M160 156h24a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-14l-6 5v-5h-4a4 4 0 0 1-4-4v-12a4 4 0 0 1 4-4z" />
              <path d="M226 64c-3-5-10-4-10 2 0 5 10 10 10 10s10-5 10-10c0-6-7-7-10-2z" transform="translate(-20 0)" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#fbe-chat-dibujos)" />
      </svg>
    </div>
  );
}

// v0.56: lo que se está enviando, al momento en el chat (como WhatsApp): su vista previa (lo que está en el móvil), un
// anillo con lo que lleva subido y «Cancelar»; si no sale, «!» con «Reintentar» o «Quitar»
function SubidaChat({ x, alCancelar, alReintentar }) {
  const pct = Math.round((x.progreso || 0) * 100);
  const R = 18, C = 2 * Math.PI * R;
  const que = x.esAudio ? 'la nota de voz' : x.esPdf ? `el PDF ${x.nombre || ''}`.trim() : x.notaVideo ? 'la nota de vídeo' : x.esVideo ? 'el vídeo' : 'la foto';
  return (
    <div class={`subida-chat ${x.esAudio ? 'es-voz' : x.esPdf ? 'es-pdf' : ''} ${x.estado === 'fallo' ? 'fallida' : ''}`}>
      {x.esAudio ? <span class="subida-icono"><Icono n="micro" /><span class="mini num">{mmssCorto(x.seg || 0)}</span></span>
        : x.esPdf ? <span class="subida-icono"><Icono n="documento" /><span class="mini">{x.nombre || 'PDF'}</span></span>
        : x.url ? (x.esVideo ? <video src={x.url} muted playsInline preload="metadata" aria-hidden="true" /> : <img src={x.url} alt="" />) : <span class="subida-icono"><Icono n="imagen" /></span>}
      {x.estado === 'fallo' ? (
        <span class="subida-fallo" role="alert">
          <span class="mini">{x.error}</span>
          <span class="fila-envolver">
            <button type="button" class="btn btn-peq" onClick={alReintentar}><Icono n="reiniciar" /> Reintentar</button>
            <button type="button" class="btn btn-peq" onClick={alCancelar}><Icono n="basura" /> Quitar</button>
          </span>
        </span>
      ) : (
        <span class="subida-anillo">
          <svg viewBox="0 0 44 44" aria-hidden="true"><circle class="pista" cx="22" cy="22" r={R} /><circle class="hecho" cx="22" cy="22" r={R} stroke-dasharray={C} stroke-dashoffset={C * (1 - (x.progreso || 0))} transform="rotate(-90 22 22)" /></svg>
          <button type="button" class="subida-cancelar" aria-label={`Cancelar el envío de ${que}`} onClick={alCancelar}><Icono n="cerrar" /></button>
          <span class="sr" role="progressbar" aria-label={`Enviando ${que}`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct}>{pct} %</span>
        </span>
      )}
    </div>
  );
}

// v0.55: la píldora del día arriba mientras se desplaza (se va al parar). Solo transform y opacidad; lo que se mide va
// en un requestAnimationFrame y el estado solo cambia cuando cambia el día o aparece/se va. (fluidez, 20/12/2026) En su
// propio componente: al salir y al irse ya no se vuelve a pintar el chat entero (con 400 mensajes, a cada rato al desplazar)
function PildoraDia() {
  const [pildora, setPildora] = useState({ dia: '', ver: false });
  useEffect(() => {
    let raf = 0, t = null;
    const medir = () => {
      raf = 0;
      const tope = (document.querySelector('.cabecera')?.getBoundingClientRect().bottom || 0) + (document.querySelector('.chat-fijado')?.getBoundingClientRect().height || 0) + 8;
      // (de abajo arriba con búsqueda por mitades: antes medía todos los días, del primero al de la pantalla)
      const dias = document.querySelectorAll('.chat-lista .chat-dia');
      let a = 0, b = dias.length - 1, dia = '';
      while (a <= b) { const m = (a + b) >> 1; if (dias[m].getBoundingClientRect().top <= tope) { dia = dias[m].dataset.dia || ''; a = m + 1; } else b = m - 1; }
      setPildora((p) => (p.dia === dia && p.ver === !!dia ? p : { dia, ver: !!dia }));
      clearTimeout(t);
      t = setTimeout(() => setPildora((p) => (p.ver ? { ...p, ver: false } : p)), 1300);
    };
    const al = () => { if (!raf) raf = requestAnimationFrame(medir); };
    window.addEventListener('scroll', al, { passive: true });
    return () => { window.removeEventListener('scroll', al); cancelAnimationFrame(raf); clearTimeout(t); };
  }, []);
  return <span class={`chat-dia-flotante ${pildora.ver ? 'visible' : ''}`} aria-hidden="true">{pildora.dia}</span>;
}

// La foto o el vídeo dentro de la burbuja: la miniatura si la hay; si no (o si no carga), el propio archivo.
// v0.49: mientras llega, un hueco neutro con un brillo suave; al cargar, aparece fundido; si falla, lo dice con
// «Reintentar» (en lugar del icono de imagen rota del navegador). mini (v0.54): en la rejilla de «Multimedia».
// v0.55: un vídeo sale con su miniatura, su duración y el ▶ (nunca se reproduce solo); sin miniatura, del vídeo solo se
// pide lo justo para el primer fotograma (y nada con el «ahorro de datos» del móvil) hasta que se toca.
function MedioChat({ archivo, alAbrir, mini = false }) {
  const { api } = useApp();
  const [url, setUrl] = useState(null);
  const [sinPoster, setSinPoster] = useState(false);
  const [lista, setLista] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [intento, setIntento] = useState(0);
  const esFoto = archivo.tipo === 'foto_progreso' || /^image\//.test(archivo.mime || '');
  const conPoster = !!archivo.poster_ruta && !sinPoster;
  const ahorro = !esFoto && !conPoster && ahorroDatos();
  useEffect(() => {
    let vivo = true;
    setUrl(null); setLista(false); setFallo(false);
    if (ahorro) return undefined;
    api.urlArchivo(conPoster ? archivo.poster_ruta : archivo.ruta).then((u) => vivo && setUrl(u)).catch(() => { if (!vivo) return; if (conPoster) setSinPoster(true); else setFallo(true); });
    return () => { vivo = false; };
  }, [archivo.ruta, archivo.poster_ruta, conPoster, intento]);
  const error = () => { if (conPoster) setSinPoster(true); else setFallo(true); };
  if (fallo) {
    return (
      <div class={`medio-chat medio-fallo ${mini ? 'mini' : ''}`} role="group" aria-label={esFoto ? 'Imagen no disponible' : 'Vídeo no disponible'}>
        <Icono n={esFoto ? 'imagen' : 'video'} />
        {!mini && <span class="peq">{esFoto ? 'No se pudo cargar la imagen' : 'No se pudo cargar el vídeo'}</span>}
        {/* «Abrir» como siempre: un vídeo HEVC o una foto HEIC que aquí no se pintan pueden verse o descargarse en el visor */}
        <span class="fila-envolver medio-fallo-acciones">
          {!mini && <button type="button" class="btn btn-peq" onClick={() => setIntento((x) => x + 1)}><Icono n="reiniciar" /> Reintentar</button>}
          <button type="button" class="btn btn-peq" onClick={alAbrir} aria-label={esFoto ? 'Abrir la foto' : 'Abrir el vídeo'}><Icono n="ojo" /> Abrir</button>
        </span>
      </div>
    );
  }
  return (
    <button type="button" class={`medio-chat ${lista ? 'listo' : ''} ${mini ? 'mini' : ''} ${esFoto ? '' : 'es-video'}`} data-tipo={archivo.tipo} onClick={alAbrir} aria-label={esFoto ? 'Abrir la foto' : `Reproducir el vídeo${archivo.duracion_seg ? ` de ${mmssCorto(archivo.duracion_seg)}` : ''}`}>
      <span class="medio-chat-hueco" aria-hidden="true" />
      {url && (esFoto || conPoster
        ? <img key={`${url}:${intento}`} src={url} alt="" loading="lazy" onLoad={() => setLista(true)} onError={error} />
        : <video key={`${url}:${intento}`} src={url} muted playsInline preload="metadata" onLoadedData={() => setLista(true)} onError={error} />)}
      {!esFoto && <span class="medio-chat-reproducir" aria-hidden="true"><Icono n="play" /></span>}
      {!esFoto && archivo.duracion_seg ? <span class="medio-chat-play" aria-hidden="true"><Icono n="video" /><span class="num">{mmssCorto(archivo.duracion_seg)}</span></span> : null}
    </button>
  );
}

const horaDe = (iso) => { const d = new Date(iso); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const mb = (bytes) => (bytes < 104858 ? '<0,1' : (bytes / 1048576).toLocaleString('es-ES', { maximumFractionDigits: 1 }));
export const mmssCorto = (seg) => `${Math.floor(seg / 60)}:${String(Math.round(seg % 60)).padStart(2, '0')}`;
export { cuando, textoPlano, tamanoTexto };
