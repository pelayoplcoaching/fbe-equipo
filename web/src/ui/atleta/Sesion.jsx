import { guiasACuento } from '../../logica/apuntes.js';
import { AntesDeEmpezar } from './AntesDeEmpezar.jsx';
import { leerTravesia } from '../travesia.js';
import { textoDistancia } from '../../logica/travesia.js';
// (remate, tanda 7) «La vuelta a casa»: se carga aparte (trae el pintor del juego)
const VueltaACasa = perezoso(() => import('./TravesiaVuelta.jsx'), 'VueltaACasa', { mientras: null });
import { Fragment } from 'preact';
import { GuiaSugerida } from '../Guias.jsx';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Siluetas, useApp, useCarga, Icono, Disco, Cargando, ErrorCaja, Hoja, Paso, Segmentos, usePreferencia, Pista, CifraSube, Odometro } from '../comunes.jsx';
import { BandaConexion } from '../App.jsx';
import { Hilo } from '../Hilo.jsx';
import { SubirArchivo } from '../Archivos.jsx';
import { RecuerdaEjercicio } from '../tecnica/Recordatorios.jsx';
import { BotonModelo } from '../tecnica/Modelos.jsx';
import { recordatoriosPorEjercicio } from '../../logica/correccion.js';
import { textoSerieVideo } from '../../logica/tecnica.js';
import { EVENTO_PENDIENTES, listarPendientes } from '../../datos/pendientes.js';
import { Calculadora, Aproximacion, HistorialEjercicio, Placas } from '../Herramientas.jsx';
import { HojaCompartir, dibujarTarjeta } from '../Compartir.jsx';
import { datosRecordDeSesion, PREF_RECORDATORIO } from '../../logica/compartir.js';
import { seriesPorEjercicio } from '../../logica/texto-strava.js';
import { guardarPreferencia, leerPreferencia } from '../preferencias.js';
import { leerAutoCompartir } from '../comunidad-local.js';
import { perezoso } from '../perezoso.jsx';
// (17/12/2026, «que sepa siempre qué hace», 12) el «?» de la cabecera, con la ayuda de esta pantalla (FBE Esencial; en su trozo)
const BotonAyuda = perezoso(() => import('./EsencialExplica.jsx'), 'BotonAyuda', { mientras: null });
const CentroRespuestasSes = perezoso(() => import('./EsencialAyuda.jsx'), 'CentroRespuestas', { mientras: null });
// (151) entrenar a la vez: la tira con las series de quienes entrenan contigo (solo si estás en uno en marcha)
const JuntosSesion = perezoso(() => import('../JuntosSesion151.jsx'), 'JuntosSesion', { mientras: null });

import { PictoEjercicio } from '../Pictograma.jsx';
import { prepararVocesCoach, sonarVozCoach } from '../voces-coach.js';
import { sonarFBE } from '../sonido.js';
import { tocaSeguimos } from '../../logica/sonido.js';
import { ponerAccionSerie } from '../pista-descanso.js';
import { AvisoPruebaSonido } from '../PruebaSonido.jsx';
import { PasadoDescanso, ALoQueToca, BloqueoPantalla, useMantener, useExplicaEsfuerzo } from './SerieExtras.jsx';
import { prepararAudio, celebrar, sonarSerie, sonarFinSesion, usePantallaEncendida, useAhora, problemaSerie, Temporizador, prepararEjercicio, NotaFijada, fijarPrimeraSerie, fijarPorSuCuenta } from './sesion-comun.jsx';
import { encendido } from '../../logica/esencial-respuestas.js';
import { FilaSerie } from './FilaSerie.jsx';
import { TarjetaCardio } from './TarjetaCardio.jsx';
import { useTecladoApp } from './Teclado.jsx';
import { pasoPeso, tipoCarga, pideRpe, rpeReloj, rpeDeFuera, discoMinimoValido, DISCO_MINIMO_DEFECTO, discosCon } from '../../logica/teclado.js';
import { zonaReps } from '../../logica/regla.js';
import { escalaArrastrable } from '../arrastrar-escala.js';
import { fotoTarjetas, viajarTarjetas, girarTarjeta } from './viaje-tarjetas.js';
import { enLibras, vista, deVista, pesoTxt, etiquetaPeso } from '../../logica/unidades.js';
import { barraDeEjercicio, conBarra, enVista } from '../../logica/barras.js';
import { textoAjuste } from '../../logica/ajuste-vivo.js';
import { propagarCambio, aplicarPropagacion, deshacerPropagacion, textoPropagacion } from '../../logica/propagar.js';
import { ahoraToca, serieQueToca } from '../../logica/ahora-toca.js';
import { leerExtras, guardarExtras, borrarExtras, conExtras, filasHechas } from '../../logica/series-extra.js';
import { duracionDesdeSeries, fraseRpe, textoCierreAuto } from '../../logica/cierre.js';
import { Dictar } from '../Dictar.jsx';
import { aplicarOrden, moverAlFinal, moverBloque, reordenarPendientes, puedeDejarLuego, bloquesPendientes, proximaTrasReordenar } from '../../logica/orden-sesion.js';
import { OrdenarSesion } from './OrdenarSesion.jsx';
import { Enfoque } from './Enfoque.jsx';
import { Metronomo } from './Metronomo.jsx';
import { Intervalos } from './Intervalos.jsx';
import { leerIntervalos, textoIntervalos } from '../../logica/intervalos.js';
import { tempoDe } from '../../logica/tempo.js';
// (nativas 4 y 5) el plan para el Apple Watch y la cola de «Hecha» de fuera: solo en la app, aparte (no pesa al abrir)
let planRelojM = null;
const cargarPlanReloj = () => (planRelojM ? Promise.resolve(planRelojM) : import('../../logica/plan-reloj.js').then((m) => { planRelojM = m; return m; }));
import { MapaMuscular } from '../MapaMuscular.jsx';
import { MapaVista } from '../MapaVista.jsx';
import { Preparacion, ConsejoDia } from './Preparacion.jsx';
import { consejoPreparacion, subeCarga, caraDe } from '../../logica/preparacion.js';
import { propuestaDelDia, aplicarPropuesta, esSemanaDeVuelta } from '../../logica/como-llegas.js';
import { planMinimoDe, propuestaPlanMinimo } from '../../logica/constancia.js';
import { aplicarCorta } from '../../logica/sesion-corta.js';
import { useUnToque } from './como-llegas-on.js';
import { pauta, textoSerie, num, mmss, e1rm, inicioDeTanda, gruposSuperserie, etiquetasSuperserie, descansoGrupo, trasSerie, recordsDeSesion, NOMBRE_PRIORIDAD, NOMBRE_INTENCION, NOMBRE_GRUPO, NOMBRE_TIPO_SESION,
  descansoEfectivo, resolverDescanso, textoDescanso, DESCANSOS_ATLETA, duracionEstimada, descansoTipo, descansoVuelta } from '../../logica/calculos.js';
import { esPorSuCuenta } from '../../logica/esencial.js';
import { consejoPeso } from '../../logica/esencial-primera.js';
import { seHaceEnCasa } from '../../logica/esencial-casa.js';
import { TEXTO_PRIMER_DIA, trasSeriePrimerDia, rpeObjetivoDe } from '../../logica/primer-dia.js';
import { saltoDe } from '../../logica/motor/lectura.js';
import { conCortos, CLAVE_ELEGIDO } from '../../logica/descanso-corto.js';
import { enArranqueSuave, conArranqueSuave, TEXTO_ARRANQUE } from '../../logica/arranque-suave.js';
import { enTemporada, CLAVE_TEMPORADA } from '../../logica/periodo-esencial.js';
import { lineaEsfuerzo, claveLinea, objetivoDe } from '../../logica/esfuerzo.js';
import { estadoProgreso, unaMas, claveUnaMas, LINEA_UNA_MAS } from '../../logica/progresar.js';
import { ChipEstado, PistaProgresar } from './Progresar.jsx';
import { useReferencia } from './SerieReferencia.jsx';
import { leerAjustes, aplicarTema } from '../ajustes.js';
import { leerDescansos, guardarDescanso } from '../descansos.js';
import { fmtCorta, hoyISO, lunesDe, sumarDias } from '../../logica/fechas.js';
import { cuandoDia } from '../../logica/plan.js';
import { siguienteTras, imagenCierre, textoComparacionHecho, esPrimerRecord } from '../../logica/sesion-final.js';
import { esCarrera as esCarreraCalendario } from '../../logica/semana-natural.js';
import { pesoAnterior } from '../../logica/nivel.js';
import { CARDIO_DE_SALUD } from '../../logica/cardio-salud.js';
import { MODALIDADES, NOMBRE_MODALIDAD, cardioValido, cardioHechoValido, limpiarCardioHecho, textoCardio, textoCardioHecho, textoSaludCardio, cardioHechoPublico, palabrasEsfuerzo, ritmo } from '../../logica/cardio.js';
import { DetalleCarreraSesion, pautaDeCarrera, leerSemaforo, olvidarSemaforo } from './Carrera.jsx';
import { TiempoSesion } from './Tiempo.jsx';
import { deFuera } from '../../logica/tiempo.js';
import { SEMAFORO } from '../../logica/carrera.js';
import { DondeEntrenas, HojaEntrenarFuera } from './DondeEntrenas.jsx';
const TodasLasBarras = perezoso(() => import('../TodasLasBarras.jsx'), 'TodasLasBarras', { mientras: null });
import { AjustesPuestos, HojaAjustes } from '../AjustesMaquina.jsx';
import { camposDe, conAjuste, sitioDe } from '../../logica/ajustes-maquina.js';
import { copia } from '../../datos/copia.js';
import { pideEnCasa, porSitio } from '../../logica/alli.js';
import { dondeEnSesion, textoCambio } from '../../logica/esencial-explica.js';
import { adaptarSesion, textoAdaptacion, PERFILES_DEFECTO } from '../../logica/material.js';
import { fraseSerie } from '../../logica/voz.js';
import { hablar } from '../voz.js';
import { useTrato } from '../trato.js';
import { avisoRecord, vozRecord, vozUltima, vozFin, titularResumen } from '../../logica/trato.js';
import { TextoConEnlaces } from '../Enlaces.jsx';
import { vibrar, alPintar, vibrarAlPintar } from '../hapticos.js';
import { Huella, LineaUltimas, AvisoSupera } from './datos-vista.jsx';
import { huellaDeResumen, lineaUltimas, superaUltima } from '../../logica/datos-vista.js';
import { conTransicion } from '../transiciones.js';
import { seVe } from '../../logica/vistas.js';
import { guardarEnCurso, borrarEnCurso, cambiarDescansoEnCurso, leerEnCurso } from '../en-curso.js';
import { descansoGuardable } from '../../logica/actividad.js';
import { sincronizarPista, prepararPista, EVENTO_PISTA } from '../pista-descanso.js';
import { textoAviso, pausaVigente } from '../../logica/pista.js';
import { resumenSeries, compararConAnterior, textoComparacion, pautadasHechas, seriesPautadasHechas } from '../../logica/visual.js';
import { tramosSesion, prepDeHoy, conSeriesDeHoy } from '../../logica/tablero.js';
import { resumenPautas } from '../../logica/diseno.js';
import { EscenaFinal, hayEscenaFinal } from './EscenaFinal.jsx';
import { HistoriaSesion, hayHistoriaSesion } from './HistoriaSesion.jsx';
import { lanzarEscenaInicio } from './EscenaInicio.js';
import { Portada, ArteSesion } from './Portada.jsx';
import { LOBO } from '../marca-lobo.js';
import { familiaPortada, imagenPortada, selloSesion, imagenCelebracion, imagenEjercicio, anadirImagenes } from '../../logica/imagenes.js';
import LISTA_TROZOS from '../../datos/imagenes-trozos.json';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { MensajeCoach, RecuerdoProgreso, usePersonal } from './Personal.jsx';
import { FraseAMedida, useGamberrada } from './AMedida.jsx';
import { semanaAdelantada } from '../../logica/a-medida.js';
import { mapaEvitados, apartarEvitados, textoMotivo } from '../../logica/perfil-mas.js';
import { useConocerte, AvisoZona, FraseUltimaVez, CostumbreDescanso, vueltaDeViaje } from './Conocerte.jsx';
import { FotoMotivacion } from './Suyo.jsx';
import { useAlternativaElegida, apuntarAlternativa, HaceUnAno } from './SesionTuya.jsx';
import { ordenarAlternativas, hastaHaceUnAno, calentamiento } from '../../logica/sesion-tuya.js';
import { Cadencia, CancionRecord, BotonMusica, PonTuCancion, useFicha } from './Musica.jsx';
import { tramosDeCarrera, faseDeSesion } from '../../logica/musica.js';
import { AnadirASalud } from './Conexiones.jsx';
import { prepMarcadas, marcarPrepHoy, desmarcarPrepHoy } from './prep-hoy.js';
import { apuntarRecord } from '../Bienvenida.jsx';
import { sesionConCola, enColaDe, CLAVES_COPIA } from '../../logica/sin-red.js';
import { VideoYoutube, MiniGlobal, abrirMini } from '../YouTube.jsx';
import { esYoutube, videoDe } from '../../logica/youtube.js';
import { useMarcaPagina } from '../marca-pagina.js';
import { avisaAlMovil, esApp, pluginNativo } from '../nativo.js';
import { PulsoSesion } from './PulsoSesion.jsx';
import { tecnicasDe, LINEA_ULTIMA, guiaTecnica, sinTecnicaHoy, LINEA_SIN_TECNICA, SE_APUNTA, masDe, conTecnicaArbol } from '../../logica/tecnicas.js';
import { basicoTrasPequenos, LINEA_ORDEN, porMovimiento, ordenPorPrioridad } from '../../logica/seleccion.js';
import { QueTal } from './QueTal.jsx';
import { RecordAnio } from './RecordAnio.jsx';
import { CheckinCorto } from './CheckinCorto.jsx';
import { pedirCompleto } from '../../logica/checkin-corto.js';
import { rpeParaBloqueo } from '../../logica/plan-bloqueo.js';
// (1.0.4) el tiempo en cada zona de pulso de un cardio, en su trozo
const MaterialEjercicio = perezoso(() => import('../MaterialEjercicio.jsx'), 'MaterialEjercicio', { mientras: null });
const BarraZonas = perezoso(() => import('../ZonasCardio.jsx'), 'BarraZonas', { mientras: null });

const TOQUES_SESION = '.ejercicio-cab, .video-sesion-cab, .tarjeta-intervalos, .hoja-dialogo .accion-fila';

// (belleza 164) el «después» de cada tipo de sesión para el resumen: su lista viaja con la sesión (datos/imagenes-trozos.json),
// no con el arranque
anadirImagenes(LISTA_TROZOS);

// (pulido 2.10) «Compartir con el equipo», al terminar: es de la pantalla Equipo, que se carga cuando hace falta
const HojaCompartirEquipo = perezoso(() => import('../Comunidad.jsx'), 'HojaCompartirEquipo', { mientras: null });
// (12/12/2026) «Traer de Salud» al terminar una sesión de cardio (app de iPhone; apagado hasta el visto bueno a la política)
const TraerDeSalud = perezoso(() => import('./CardioSalud.jsx'), 'TraerDeSalud', { mientras: null });
// (alta, tanda 3) lo de la primera semana de quien va por su cuenta, en su trozo
const GuiaPrimeraSesion = perezoso(() => import('./EsencialSesion.jsx'), 'GuiaPrimeraSesion', { mientras: null });
// (IA del iPhone, tercera tanda) la nota dictada, en limpio: solo en la app de iPhone, en su propio trozo
const NotaEnLimpio = perezoso(() => import('./NotaEnLimpio.jsx'), 'NotaEnLimpio', { mientras: null });
const TarjetaReferencia = perezoso(() => import('./SerieReferencia.jsx'), 'TarjetaReferencia', { mientras: null });
const ResultadoReferencia = perezoso(() => import('./SerieReferencia.jsx'), 'ResultadoReferencia', { mientras: null });
const HojaEscala = perezoso(() => import('./EscalaEsfuerzo.jsx'), 'HojaEscala', { mientras: null });
// (IA del iPhone, 13/12/2026) dictar la serie que toca
const DictarSerie = perezoso(() => import('./DictarSerie.jsx'), 'DictarSerie', { mientras: null });
const QuePesoPongo = perezoso(() => import('./EsencialSesion.jsx'), 'QuePesoPongo', { mientras: null });
const PrimerDia = perezoso(() => import('./EsencialSesion.jsx'), 'PrimerDia', { mientras: null });
const FinPrimeraSesion = perezoso(() => import('./EsencialSesion.jsx'), 'FinPrimeraSesion', { mientras: null });
// (4/12/2026, capítulo de técnicas avanzadas, puntos 6 y 7) el reloj de las myo-reps y del estiramiento y «¿Cuántas de más?»
const TecnicaMas = perezoso(() => import('./TecnicaGuiada.jsx'), 'TecnicaMas', { mientras: null });
// (v0.245) FBE Esencial: el «¿Por qué?» y las dudas de cada ejercicio, y al terminar, «¿Cómo ha ido?» y «Tu sesión, en claro»
const AyudaEjercicio = perezoso(() => import('./EsencialAyuda.jsx'), 'AyudaEjercicio', { mientras: null });
const TrasLaSesion = perezoso(() => import('./EsencialAyuda.jsx'), 'TrasLaSesion', { mientras: null });
// (v0.257, P: 'molestias_zona') FBE Esencial, el motor de molestias en la sesión: antes de empezar, durante, al terminar, el
// ajuste de la mañana siguiente (M5) y la alternativa en rojo (M7)
const DolorEnSesion = perezoso(() => import('./EsencialDolorSesion.jsx'), 'DolorEnSesion', { mientras: null });
const DolorDurante = perezoso(() => import('./EsencialDolorSesion.jsx'), 'DolorDurante', { mientras: null });
// (27/12/2026, claves 'potencia_60' y 'equilibrio_60') desde los 60: dos series rápidas antes de la pierna y dos minutos de equilibrio
const deMayores = (n) => perezoso(() => import('./EsencialMayores.jsx'), n, { mientras: null });
const EstadoMayores = deMayores('EstadoMayores'), PotenciaAntes = deMayores('PotenciaAntes'), Equilibrio = deMayores('Equilibrio');
const DolorDespues = perezoso(() => import('./EsencialDolorSesion.jsx'), 'DolorDespues', { mientras: null });
// (v0.258, P: 'como_llegas') FBE Esencial: «¿Cómo llegas hoy?» de un toque y lo que propone la app (con la 110)
const ComoLlegas = perezoso(() => import('./ComoLlegas.jsx'), 'ComoLlegas', { mientras: null });
// (M5) el ajuste de la mañana siguiente, solo en la sesión de hoy: { pauta: { series, carga_sugerida_kg, series_detalle } }
const conAjusteDolor = (xs, aj) => (aj && Object.keys(aj).length ? xs.map((e) => (aj[e.id] ? { ...e, ...aj[e.id] } : e)) : xs);

// (orden 984, 22/12/2026) Una pista por pantalla: la de deslizar una serie espera a que la de la sesión ya no salga. Se mira
// al abrir la sesión, no al marcar la primera serie: así no aparece una mientras la otra sigue en pantalla. A quien va por
// su cuenta no le sale la pista de la sesión (lleva su guía de la primera sesión): la de deslizar le sale como siempre.
let pistaDeslizar = true;

export function Sesion({ id, alCerrar, alLeer, salud = false, programa = null }) {
  const { api, atleta, cola, aviso, propio, modo, backend } = useApp();
  useState(() => { pistaDeslizar = (esPorSuCuenta(atleta) && !propio) || leerPreferencia('fbe-pista-sesion', false) === true; });
  // (personalización 2) cómo le hablamos: su nombre en el récord, la última serie y el final (también por voz)
  const trato = useTrato();
  // (v0.65) sin cobertura, de la copia del móvil; y en los dos casos, con lo que espera en la cola encima (lo apuntado sin
  // conexión sigue ahí al volver a abrir la sesión, aunque se haya cerrado la app)
  // (2/1/2027) si Hoy ya la ha traído (es la misma consulta, con la misma clave), se abre con eso al momento y se pone al
  // día por detrás, como Hoy. Si antes de que llegue ya se ha apuntado una serie, lo que llega no pisa lo apuntado (sinPisar).
  // Y si lo que Hoy había traído era la copia del móvil (al abrir la app), lo de la base se pone aquí cuando llega (copia)
  const det = useCarga(() => api.sesion(id, atleta.id).then((d) => sesionConCola(d, cola.operaciones())), [id],
    { recuerdo: `sesion-hoy:${atleta.id}:${id}`, sinPisar: true, copia: CLAVES_COPIA.sesion(id), transformar: (d) => sesionConCola(d, cola.operaciones()) });
  // Mejores marcas hasta hoy (sin esta sesión): para avisar de un récord en cuanto se registra la serie
  const previas = useCarga(() => api.marcasPrevias(atleta.id, id).catch(() => null), [id]);
  const [hechas, setHechas] = useState({});        // sesion_ejercicio_id → { numero → serie }
  const [enCola, setEnCola] = useState({});        // `${seId}-${n}` → true si quedó guardada en el móvil
  // Cuando la cola se vacía (ya se ha enviado todo), las series dejan de marcarse como «guardada en el móvil»
  useEffect(() => cola.alCambiar((n) => { if (!n) setEnCola({}); }), []);
  const [abiertos, setAbiertos] = useState(null);
  const [descanso, setDescanso] = useState(null);  // { fin, total, prioridad, texto }
  // (a medida, 080) la frase de su coach para cuando se pasa de lo pautado (una vez por sesión)
  const fraseGamberrada = useGamberrada(id);
  // v0.52: el descanso también queda en «Sesión en curso» (al momento: si se quita, el aviso al móvil se anula; si se
  // sale de la sesión con él en marcha, lo lleva la píldora de arriba)
  // v0.62: y la pista de «Avisar aunque bloquees el móvil», en el mismo toque (en el iPhone, el audio solo arranca ahí)
  const avisosPista = () => (api?.programarDescanso && avisaAlMovil()
    ? { programar: (f, t) => api.programarDescanso(f, t), cancelar: () => api.cancelarDescanso?.() } : null);
  // (belleza 526, v0.298) Pasarse del descanso, con calma: si el descanso se cierra porque ha acabado (solo, o con «Cerrar»;
  // no al saltarlo antes de tiempo ni en pausa), se apunta cuándo acabó: una pastilla discreta cuenta lo que pasa desde
  // entonces, hasta que se marca la serie (o empieza otro descanso)
  const [pasado, setPasado] = useState(null);
  const descansoAhora = useRef(null);
  const cambiarDescanso = (d) => {
    const antes = descansoAhora.current;
    setPasado(!d && antes && !Number.isFinite(antes.pausa) && antes.fin <= Date.now() ? antes.fin : null);
    descansoAhora.current = d;
    setDescanso(d); cambiarDescansoEnCurso(atleta.id, id, d); sincronizarPista(d, { atletaId: atleta.id, sesionId: id, avisos: avisosPista() });
  };
  const cambiarRef = useRef(cambiarDescanso);
  cambiarRef.current = cambiarDescanso;
  // (5/12/2026) los avisos que salen medio segundo después de guardar una serie («Una repetición más…», «Es normal que la
  // última…») no tapan el de «Deshacer» de un cambio de orden recién hecho («…, para luego»): esperan a que se vaya
  const ordenAvisado = useRef(0);
  const avisoTrasSerie = (texto) => setTimeout(function decir() {
    const falta = ordenAvisado.current + 6300 - Date.now();
    if (falta > 0) setTimeout(decir, falta); else aviso(texto, 'ok');
  }, 450);
  // (mejoras nativas) En la app de iPhone, la sesión entera en la pantalla bloqueada y la isla dinámica (ui/widgets-app.js)
  useEffect(() => { if (esApp() && atleta?.id) import('../widgets-app.js').then((m) => m.seguirSesion(atleta.id)).catch(() => {}); }, [atleta?.id]);
  useEffect(() => {
    prepararPista();
    // Lo que piden los botones de la pantalla de bloqueo (pausa, ±15 s, saltar), con la sesión abierta: como en la app
    const remoto = (e) => { e.preventDefault(); cambiarRef.current(e.detail); };
    window.addEventListener(EVENTO_PISTA, remoto);
    return () => window.removeEventListener(EVENTO_PISTA, remoto);
  }, []);
  // v0.52: lo que dice la píldora (se calcula al pintar, más abajo) y se guarda en el móvil tras cada pintado
  const enCurso = useRef(null);
  enCurso.current = null;
  // (16/12/2026) empezada con «Empezar» y aún sin series: solo para el Apple Watch y la pantalla bloqueada (ui/widgets-app.js)
  const empezadaReloj = useRef(null);
  empezadaReloj.current = null;
  // (hasta que las series de la sesión están en su sitio no se sabe si está a medias: no se borra nada antes)
  const seriesListas = useRef(false);
  useEffect(() => {
    if (!det.datos || !seriesListas.current) return;
    const x = enCurso.current;
    const r = empezadaReloj.current;
    if (esApp() && (r || det.datos.sesion?.completada)) import('../widgets-app.js').then((m) => m.sesionEmpezada(atleta.id, r, id)).catch(() => {});
    if (!x) { borrarEnCurso(atleta.id, id); return; }
    guardarEnCurso(atleta.id, { ...x, descanso: descansoGuardable(descanso) });
  });
  const [terminando, setTerminando] = useState(false);
  // (belleza 537) la pantalla, bloqueada: se mantiene pulsado el reloj; nada responde hasta deslizar el pomo de abajo
  const [bloqueada, setBloqueada] = useState(false);
  // (belleza 517) en una superserie, al marcar una serie la luz baja por la línea que une los ejercicios hasta el siguiente
  const [ssPasa, setSsPasa] = useState(null);
  const [resumen, setResumen] = useState(null);
  // (diseño, tanda 43) la escena del final (la luna y el lobo): null | { records, semana, saliendo }. El resumen se monta
  // cuando la escena empieza a irse (o al momento, si no hay escena)
  const [escena, setEscena] = useState(null);
  // (belleza 161) la historia de tres tarjetas, detrás de la escena (solo cuando sale la escena)
  const [historia, setHistoria] = useState(false);
  // (diseño, tanda 47) el ejercicio (o la superserie) que se acaba de completar: su tramo de la barra y su tarjeta lo
  // celebran un momento. Los tramos se calculan más abajo (tras los retornos tempranos): aquí llegan por una referencia.
  const tramosRef = useRef(null);
  const completosAntes = useRef(null);
  const [recienTramo, setRecienTramo] = useState(null);
  // (vista 265) «Ya has movido más que la última vez»: lo dice la cabecera, una vez por sesión
  const [supera, setSupera] = useState(null);
  const superaVista = useRef(null);
  useEffect(() => {
    const ahora = (tramosRef.current || []).filter((t) => t.completo).map((t) => t.id);
    const antes = completosAntes.current;
    completosAntes.current = ahora;
    if (!antes || !tramosRef.current) return;
    const nuevo = ahora.find((x) => !antes.includes(x));
    if (nuevo != null) setRecienTramo(nuevo);
  });
  useEffect(() => { if (recienTramo == null) return undefined; const t = setTimeout(() => setRecienTramo(null), 1600); return () => clearTimeout(t); }, [recienTramo]);
  const [verDinamica, setVerDinamica] = useState(true);
  const [calculadora, setCalculadora] = useState(false); // false | true | { kg } (desde el teclado: los discos de esa carga)
  const [pistas, setPistas] = useState(false);           // (25/12/2026) las pistas de atletismo, desde una carrera de calidad o un test
  const [intervalos, setIntervalos] = useState(null);       // null | { inicial }
  const [minutosHechos, setMinutosHechos] = useState(null); // lo que duró el temporizador de intervalos
  const [compartir, setCompartir] = useState(false);
  // v0.49: la serie que toca ahora (la que dijo trasSerie al marcar la anterior), para resaltarla
  const [proxima, setProxima] = useState(null);
  // Modo enfoque: se recuerda si el atleta lo prefiere; seFoco es el ejercicio que se ve
  const [enfoque, setEnfoque] = usePreferencia('fbe-enfoque', false);
  const [seFoco, setSeFoco] = useState(null);
  // Ejercicio con el que se está haciendo cada pauta, si se cambió por una alternativa (se recuerda en el móvil)
  const [sustitutos, setSustitutos] = usePreferencia(`fbe-sustitutos-${id}`, {});
  // (v0.257) lo que dice el motor de molestias de esta sesión: { ajustes (M5), zonas (tras qué ejercicios preguntar, M4),
  // antes (cómo estaba cada zona al empezar) }
  const [dolorSes, setDolorSes] = useState(null);
  const [mayores, setMayores] = useState(null);
  // v0.48: dónde entrena hoy (gimnasio, casa o viaje) y lo que se cambió por su material (para poder deshacerlo)
  // (28/12/2026) sin decir nada, en el gimnasio; quien va por su cuenta con un plan de casa, en casa (su plan ya es para allí: no hay
  // nada que cambiar)
  const planDeCasa = esPorSuCuenta(atleta) && !propio && seHaceEnCasa(programa?.bloque);
  const [lugarDicho, setLugar] = usePreferencia(`fbe-lugar-${id}`, null);
  const lugar = lugarDicho || (planDeCasa ? 'casa' : 'gimnasio');
  const [porLugar, setPorLugar] = usePreferencia(`fbe-lugar-cambios-${id}`, {});
  const [sinAlternativa, setSinAlternativa] = usePreferencia(`fbe-lugar-sin-${id}`, []);
  // v0.63: el teclado de la app (un ajuste del móvil) y el disco más pequeño de cada sitio (gimnasio, casa, viaje), en el móvil
  const tecladoApp = useTecladoApp();
  const [discosLugar, setDiscosLugar] = usePreferencia(`fbe-discos-${atleta.id}`, {});
  const [barrasDichas, setBarrasDichas] = usePreferencia(`fbe-barras-${atleta.id}`, {});   // (25/12/2026) { ejercicio: lo que pesa su barra, en kilos }
  // v0.64 (4): el orden de los ejercicios de esta sesión, si el atleta lo ha cambiado («Máquina ocupada · hacerlo luego» o
  // «Cambiar el orden»): solo en este móvil y para esta sesión (la pauta del coach no cambia); null = el del coach
  const [ordenSes, setOrdenSes] = usePreferencia(`fbe-orden-${id}`, null);
  const [ordenando, setOrdenando] = useState(false);
  // (3/12/2026, capítulo de selección) FBE Esencial: lo que prioriza en «Tus gustos» (glúteo y pierna, torso o sus marcas),
  // lo primero entre los ejercicios grandes; nunca un aislamiento delante de ellos. Solo antes de empezar y si no ha cambiado
  // el orden; después, como siempre, lo puede cambiar
  const prioridad = useCarga(() => (esPorSuCuenta(atleta) && !propio && !ordenSes ? api.cuestionario(atleta.id).then((c) => c?.gustos?.prioridad || null).catch(() => null) : Promise.resolve(null)),
    [atleta.id], { recuerdo: esPorSuCuenta(atleta) ? `prioridad-gustos:${atleta.id}` : null });
  useEffect(() => {
    if (!prioridad.datos || ordenSes || !det.datos?.ejercicios || det.datos.sesion?.completada) return;
    if (det.datos.ejercicios.some((x) => (x.hechas || []).length) || Object.values(hechas).some((h) => Object.keys(h || {}).length)) return;
    const o = ordenPorPrioridad(det.datos.ejercicios, prioridad.datos);
    if (o) setOrdenSes(o);
  }, [prioridad.datos, det.datos]);
  // Ejercicios elegidos fuera de las alternativas (de la biblioteca) y su «última vez»
  const [extra, setExtra] = useState({ ejercicios: {}, ultimas: {} });
  // Las series añadidas («Añadir serie») de cada ejercicio, guardadas en el móvil mientras dura la sesión (antes vivían en
  // la tarjeta y se perdían al plegarse o al recargar; y el descanso no las contaba)
  const [extras, setExtras] = useState(() => leerExtras(id));
  // (054) el esfuerzo de la sesión dicho en un toque al acabar la última serie (antes de «Terminar»): se guarda ya
  const [rpeRapido, setRpeRapido] = useState(null);
  const [escala, setEscala] = useState(false);
  // (capítulo de esfuerzo, migración 122) FBE Esencial: la serie de referencia de hoy, si toca
  const referencia = useReferencia(id, { previa: modo === 'demo' && typeof location !== 'undefined' && /[?&]previa=1(&|$)/.test(location.search) });
  const cambiarExtra = (seId, n) => setExtras((x) => guardarExtras(id, { ...x, [seId]: n }));
  // Notas fijadas del atleta por ejercicio (se cargan con la sesión y se guardan al momento)
  const [notas, setNotas] = useState({});
  // v0.52.2: el descanso que eligió para cada ejercicio (ejercicio_id → segundos), en este móvil
  const [descansosPropios, setDescansosPropios] = useState(() => leerDescansos(atleta.id));
  // (personalización 2, tanda 3) sus zonas que molestan (con su consentimiento de salud) y los avisos del coach
  const conocerte = useConocerte(salud);
  // (personalización 3, tanda 5) lo que hizo hace un año en cada ejercicio (lo último antes de hace 330 días)
  const idsAno = [...new Set((det.datos?.ejercicios || []).map((x) => x.ejercicio?.id || x.ejercicio_id).filter(Boolean))].join();
  const haceAno = useCarga(() => (idsAno ? api.ultimasPorEjercicio(atleta.id, idsAno.split(','), id, hastaHaceUnAno(hoyISO())).catch(() => ({})) : Promise.resolve({})), [idsAno]);
  // (revisión L3) el último aviso del cambio que pasa a las siguientes series: { texto, fn, t }
  const cambioReciente = useRef(null);
  usePantallaEncendida();
  // (sonido, tanda 3) las frases del coach, con su voz: se traen al entrar en la sesión (si las ha grabado)
  useEffect(() => { prepararVocesCoach(api).catch?.(() => {}); }, []);
  // (sonido 2, tanda 7) «Marcar la serie desde los auriculares»: pasado el aviso del descanso, play/pausa marca la serie que
  // toca con lo propuesto (si se sabe qué kilos y repeticiones), y la voz lo confirma
  const accionAuriculares = useRef(null);
  accionAuriculares.current = () => {
    try {
      // (prox y ejerciciosConExtras son de más abajo en este mismo pintado: se leen al tocar, ya calculados)
      const x = prox && ejerciciosConExtras.find((y) => y.id === prox.id);
      const pr = x ? propuestaDe(x, prox.numero) : null;
      if (!x || pr?.reps == null || pr.reps === '') { hablar('No sé qué serie marcar', { forzar: true }); return; }
      const kg = pr.kg == null ? '' : (enLibras() ? vista(pr.kg) : pr.kg);
      guardar(x, prox.numero, { kg, reps: pr.reps, rpe: '' });
      hablar(`Serie hecha: ${kg !== '' ? `${kg} ${enLibras() ? 'libras' : 'kilos'} por ` : ''}${pr.reps}`, { forzar: true });
    } catch { hablar('No sé qué serie marcar', { forzar: true }); }
  };
  useEffect(() => { ponerAccionSerie(() => accionAuriculares.current?.()); return () => ponerAccionSerie(null); }, []);
  // (tanda de diciembre) «Hecha» en la pantalla bloqueada, la isla o el Apple Watch: se apunta la serie que tocaba (solo si
  // sigue tocando), con lo propuesto o con lo que se cambió en el reloj, a la hora en que se marcó. Se recogen al volver a
  // la app, al llegar el aviso (si estaba despierta) y al abrir la sesión, cuando ya se sabe qué serie toca
  // (nativas 5) En cola: con el Apple Watch sin el iPhone llegan varias a la vez, y cada una espera a ser la que toca
  // (se apunta una por pintado, en orden; las de series ya hechas se olvidan)
  const hechasFuera = useRef(null);
  const colaFuera = useRef([]);
  const aplicarFuera = useRef(null);
  hechasFuera.current = (lista) => {
    const ya = new Set(colaFuera.current.map((h) => h.marca));
    colaFuera.current = [...colaFuera.current, ...(lista || []).filter((h) => h && typeof h.marca === 'string' && !ya.has(h.marca))];
    aplicarFuera.current?.();
  };
  aplicarFuera.current = () => {
    try {
      if (!planRelojM) { cargarPlanReloj().then(() => aplicarFuera.current?.()).catch(() => {}); return; }
      const { aplicar: h, resto } = planRelojM.siguienteFuera(colaFuera.current, prox, hechas);
      colaFuera.current = resto;
      if (!h) return;
      const [pid, n] = String(h.marca).split(':');
      const numero = Number(n);
      const x = ejerciciosConExtras.find((y) => y.id === pid);
      const pr = x ? propuestaDe(x, numero) : null;
      const reps = Number.isFinite(h.reps) ? h.reps : pr?.reps;
      if (!x || reps == null || reps === '') return;
      const kg = Number.isFinite(h.kg) ? h.kg : (pr?.kg == null ? '' : (enLibras() ? vista(pr.kg) : pr.kg));
      // (16/12/2026) con el RPE que se eligió en el reloj, si lo trae (y es de la escala)
      guardar(x, numero, { kg, reps, rpe: rpeDeFuera(h.rpe) }, { desde: Number(h.t) });
    } catch { /* (si no se sabe qué serie toca, se queda sin apuntar: la marca la ve en la sesión) */ }
  };
  useEffect(() => { if (colaFuera.current.length) aplicarFuera.current?.(); }, [hechas]);
  const listaHechas = !!det.datos && !det.datos.sesion?.completada;
  useEffect(() => { if (esApp()) cargarPlanReloj().catch(() => {}); }, []);
  useEffect(() => {
    if (!esApp() || !listaHechas) return undefined;
    const tomar = () => import('../widgets-app.js').then((m) => m.tomarHechas()).then((l) => { if (l.length) hechasFuera.current?.(l); }).catch(() => {});
    const al = (e) => { if (e?.detail?.accion === 'hecha') tomar(); };
    const vis = () => { if (document.visibilityState === 'visible') tomar(); };
    window.addEventListener('fbe-descanso', al);
    document.addEventListener('visibilitychange', vis);
    const t = setTimeout(tomar, 600);
    return () => { clearTimeout(t); window.removeEventListener('fbe-descanso', al); document.removeEventListener('visibilitychange', vis); };
  }, [listaHechas]);
  // (sonido 2, tanda 5) «¿Seguimos?»: si el descanso acabó y pasa un minuto sin marcar la serie, un recordatorio (y otro a los
  // tres minutos); al marcar una serie, se olvida
  const seguir = useRef({ fin: null, avisados: 0 });
  useEffect(() => { if (descanso?.fin && !Number.isFinite(descanso.pausa)) seguir.current = { fin: descanso.fin, avisados: 0 }; }, [descanso?.fin, Number.isFinite(descanso?.pausa)]);
  useEffect(() => {
    const id = setInterval(() => {
      const sg = seguir.current;
      if (!sg.fin || resumen || document.visibilityState !== 'visible') return;
      if (tocaSeguimos((Date.now() - sg.fin) / 1000, sg.avisados)) { sg.avisados += 1; if (sonarFBE('seguimos') && leerAjustes().voz) setTimeout(() => hablar('¿Seguimos?'), 900); }
    }, 5000);
    return () => clearInterval(id);
  }, [!!resumen]);
  // v0.49: al completar las series pautadas de un ejercicio, su tarjeta se pliega un momento después. El temporizador
  // de cada uno se guarda para cancelarlo (si se desmarca, si falla el guardado o al salir) y, al cumplirse, se
  // vuelve a mirar con lo que hay entonces.
  const hechasRef = useRef({});
  hechasRef.current = hechas;
  // (v0.64, revisión) el descanso de ahora, para «Deshacer» del orden: no se vuelve al de cuando se tocó «Máquina ocupada»
  const descansoRef = useRef(null);
  descansoRef.current = descanso;
  const plegar = useRef({});
  const cancelarPlegado = (seId) => { clearTimeout(plegar.current[seId]); delete plegar.current[seId]; };
  useEffect(() => () => { for (const t of Object.values(plegar.current)) clearTimeout(t); plegar.current = {}; }, []);
  useEffect(() => { if (det.datos?.notas) setNotas(det.datos.notas); }, [det.datos]);
  // v0.41: vídeos de técnica de cada ejercicio, enviados y guardados en el móvil sin enviar (se recuentan al
  // subir uno y cada vez que cambia la cola de pendientes: así el aviso pasa solo de «sin enviar» a «enviado»)
  const [videos, setVideos] = useState({ enviados: {}, pendientes: {} }); // seId → número
  const [recontarVideos, setRecontarVideos] = useState(0);
  useEffect(() => {
    if (!det.datos) return undefined;
    const ids = det.datos.ejercicios.map((e) => e.id);
    let vivo = true;
    const contar = async () => {
      const [enviados, guardados] = await Promise.all([api.videosSesion(atleta.id, ids).catch(() => null), listarPendientes(atleta.id)]);
      if (!vivo) return;
      const pendientes = {};
      for (const g of guardados) {
        const se = g.opciones?.sesion_ejercicio_id;
        if (se && ids.includes(se)) pendientes[se] = (pendientes[se] || 0) + 1;
      }
      setVideos((v) => ({ enviados: enviados || v.enviados, pendientes }));
    };
    contar();
    window.addEventListener(EVENTO_PENDIENTES, contar);
    return () => { vivo = false; window.removeEventListener(EVENTO_PENDIENTES, contar); };
  }, [det.datos, recontarVideos]);
  // v0.59 (037): los recordatorios de técnica de tu coach («Recuerda: …») y sus vídeos modelo, por ejercicio
  const idsEjSesion = [...new Set((det.datos?.ejercicios || []).map((e) => e.ejercicio?.id).concat(Object.values(sustitutos || {})).filter(Boolean))];
  const tecnica037 = useCarga(async () => {
    if (!idsEjSesion.length || propio) return { recs: {}, modelos: {} };
    // (2/1/2027, 165) y qué merece la pena grabar hoy, por lo que dijo el coach del último vídeo de cada ejercicio
    const [recs, mods, grabar] = await Promise.all([api.recordatoriosActivos(atleta.id).catch(() => []), api.videosModelo(idsEjSesion).catch(() => []),
      esPorSuCuenta(atleta) ? {} : import('../../datos/api-circulo.js').then((m) => m.paraSesion(api, backend, atleta.id, idsEjSesion.map((x) => ({ id: x, nuevo: (det.datos?.ejercicios || []).some((e) => e.ejercicio?.id === x && !e.ultimas) })))).catch(() => ({}))]);
    const modelos = {};
    for (const m of mods) (modelos[m.ejercicio_id] ||= []).push(m);
    return { recs: recordatoriosPorEjercicio(recs), modelos, grabar };
  }, [id, idsEjSesion.join(',')]);
  // «¿Cómo llegas hoy?»: lo contestado (se guarda en la sesión), si se saltó y si se está cambiando
  const [prep, setPrep] = useState(undefined);
  // v0.51: «Ahora no» vale para ese día (se guarda la fecha de Madrid; lo de antes, «true», ya no cuenta)
  const [prepSaltadaDia, setPrepSaltadaDia] = usePreferencia(`fbe-prep-saltada-${id}`, false);
  const prepSaltada = prepSaltadaDia === hoyISO();  // (v0.143) el día del móvil, como la sesión
  const setPrepSaltada = (v) => setPrepSaltadaDia(v ? hoyISO() : false);
  // v0.51: lo guardado de otro día (sin series): no cuenta como de hoy; se vuelve a preguntar y, si no contesta, se
  // borra al saltar la pregunta o al marcar la primera serie (el coach no lo verá como de esta sesión)
  const [prepAntigua, setPrepAntigua] = useState(false);
  const [editandoPrep, setEditandoPrep] = useState(false);
  const unToque = useUnToque();   // (v0.258) de un toque, en FBE Esencial
  // (v0.259, D6, P: 'primera_serie') en FBE Esencial, la segunda serie de cada ejercicio sale de cómo fue la primera
  let previaDemo = false;
  try { previaDemo = modo === 'demo' && /[?&]previa=1(&|$)/.test(location.search); } catch { /* sin location */ }
  fijarPrimeraSerie(esPorSuCuenta(atleta) && !propio && encendido('primera_serie', previaDemo));
  fijarPorSuCuenta(esPorSuCuenta(atleta) && !propio);
  // (v0.259, D10, P: 'sesion_corta') con 20-30 minutos, «Hacerlo así»: los multiarticulares primero y el resto en superserie
  const cortaOn = esPorSuCuenta(atleta) && !propio && encendido('sesion_corta', previaDemo);
  const [corta, setCorta] = usePreferencia(`fbe-corta-${id}`, null);
  // (4/12/2026, capítulo de descansos, punto 12, P: 'sesiones_cortas') con «Quiero sesiones más cortas», el descanso
  // acortado de cada ejercicio (lo guarda el árbol; la pauta no cambia)
  const cortosOn = esPorSuCuenta(atleta) && !propio && encendido('sesiones_cortas', previaDemo);
  const cortosEst = useCarga(() => (cortosOn ? import('../../datos/api-arbol.js').then((m) => m.estadosArbol(backend, atleta.id, 'descanso')).catch(() => ({})) : Promise.resolve({})), [cortosOn, atleta.id]);
  // (4/12/2026, capítulo de distribución y frecuencia, punto 9) FBE Esencial: el arranque suave de las rutinas de cuerpo entero
  // de 4 y 5 días (sus dos primeras semanas, «te sobran 3 o más»); se mira el bloque de la semana de esta sesión
  const bloqueId = esPorSuCuenta(atleta) && !propio ? det.datos?.semana?.bloque_id || null : null;
  const bloqueSes = useCarga(() => (bloqueId ? backend.select('bloques', { eq: { id: bloqueId }, cols: 'id,nombre,fecha_inicio,es_plantilla' }).then((xs) => xs?.[0] || null).catch(() => null) : Promise.resolve(null)), [bloqueId]);
  // (4/12/2026, capítulo de técnicas avanzadas, punto 12, P: 'arbol_tecnica') la técnica del segundo peldaño del árbol: la
  // pauta no cambia; la sesión le pone la nota de la técnica las dos semanas que dura
  const tecArbolOn = esPorSuCuenta(atleta) && !propio && encendido('arbol_tecnica', previaDemo);
  const atascos = useCarga(() => (tecArbolOn ? import('../../datos/api-arbol.js').then((m) => m.estadosArbol(backend, atleta.id, 'atasco')).catch(() => ({})) : Promise.resolve(null)), [tecArbolOn, atleta.id]);
  const tempOn = esPorSuCuenta(atleta) && !propio && encendido('temporada_corta', previaDemo);
  const periodoEst = useCarga(() => (tempOn ? import('../../datos/api-arbol.js').then((m) => m.estadosArbol(backend, atleta.id, 'periodo')).catch(() => ({})) : Promise.resolve(null)), [tempOn, atleta.id]);
  // (v0.260, C3, P: 'plan_minimo') con el plan mínimo en marcha: lo principal, con 2 series (o, ese día, «Entrenar normal»)
  const pmOn = esPorSuCuenta(atleta) && !propio && encendido('plan_minimo', previaDemo);
  const notasPm = useCarga(() => (pmOn ? import('../../datos/api-constancia.js').then((m) => m.notasConstancia(backend, atleta.id)).catch(() => null) : Promise.resolve(null)), [atleta.id, pmOn], { recuerdo: `constancia-notas:${atleta.id}` });
  const [pmNormal, setPmNormal] = usePreferencia(`fbe-pm-normal-${id}`, false);
  // En un día flojo o malo, si sube la carga o va con los pesos de la última vez (lo elige el atleta; se recuerda en el móvil)
  const [eleccionCarga, setEleccionCarga] = usePreferencia(`fbe-carga-dia-${id}`, null);
  // v0.51: la portada antes de empezar; al tocar «Empezar» (o con alguna serie hecha) se pasa a la sesión de siempre
  const [empezada, setEmpezada] = usePreferencia(`fbe-empezada-${id}`, false);
  // (sonido 2, tanda 6) el saludo del coach, con su voz, al empezar la sesión (si lo ha grabado; las frases se traen al entrar)
  const saludada = useRef(false);
  // (ojo: este efecto está antes de las salidas tempranas de la carga; solo usa lo declarado arriba: det y hechas)
  useEffect(() => {
    if (!empezada || saludada.current || !det.datos || det.datos.sesion?.completada) return;
    saludada.current = true;
    if ((det.datos.ejercicios || []).some((e) => (e.hechas || []).length) || Object.values(hechas).some((m) => Object.keys(m || {}).length)) return;   // (a media sesión, sin saludo)
    prepararVocesCoach(api).then(() => setTimeout(() => sonarVozCoach('saludo'), 600)).catch?.(() => {});
  }, [empezada, det.datos]);
  const [recienEmpezada, setRecienEmpezada] = useState(false);
  // v0.51: la altura real de la cabecera pegada (con los tramos y la letra grande), para que lo que se lleva a la vista
  // (scroll-margin-top de cada ejercicio) quede debajo y no tapado
  useEffect(() => {
    const cab = document.querySelector('.sesion-vista > .cabecera');
    if (!cab || typeof ResizeObserver === 'undefined') return undefined;
    const raiz = document.documentElement;
    const ro = new ResizeObserver(() => raiz.style.setProperty('--alto-cab', `${Math.ceil(cab.getBoundingClientRect().height)}px`));
    ro.observe(cab);
    return () => { ro.disconnect(); raiz.style.removeProperty('--alto-cab'); };
  }, [!!det.datos, empezada]);
  // La regla de «de hoy», la misma que el dial de Hoy (logica/tablero.js, prepDeHoy)
  useEffect(() => {
    if (!det.datos || prep !== undefined) return;
    const s = det.datos.sesion;
    const conSeries = det.datos.ejercicios.some((e) => e.hechas.length);
    const seriesHoy = det.datos.ejercicios.some((e) => conSeriesDeHoy(e.hechas)) ? [s.id] : [];
    if (s.completada || prepDeHoy(s, hoyISO(), { marcadas: prepMarcadas(), seriesHoy })) setPrep(s.preparacion || null);
    else { setPrep(null); setPrepAntigua(!!s.preparacion && !conSeries); }
  }, [det.datos]);
  async function guardarPrep(p) {
    setPrep(p); setEditandoPrep(false); setPrepAntigua(false);
    if (p) marcarPrepHoy(id); else desmarcarPrepHoy(id);
    try { await api.guardarPreparacion(id, p); } catch (err) { aviso(`No se ha podido guardar (${err.message}). El consejo vale igual.`, 'error'); }
  }
  // Lo de otro día que no se ha vuelto a contestar: fuera (sin avisar: no es nada que haya hecho hoy)
  function quitarPrepAntigua() {
    if (!prepAntigua) return;
    setPrepAntigua(false);
    api.guardarPreparacion(id, null).catch(() => {});
  }
  // (24/12/2026) el sitio donde entrena hoy, qué pide cada ejercicio y los ajustes de sus máquinas; sin ello (sin conexión), como siempre
  const alliQ = useCarga(() => import('../../datos/api-ajustes.js').then((m) => m.alliDe(backend, atleta.id, { cola, movil: copia() })).catch(() => null), [atleta.id], { recuerdo: `alli:${atleta.id}` });
  const [ajustesYa, setAjustesYa] = useState({});
  const alli = alliQ.datos && { lista: alliQ.datos.lista, gim: alliQ.datos.gim, lugar, sitio: sitioDe(lugar, alliQ.datos.gim), de: (id) => (id in ajustesYa ? ajustesYa[id] : alliQ.datos.ajustes[id]) || null,
    guardar: async (id, d) => { const m = await import('../../datos/api-ajustes.js'), antes = alli.de(id); await m.apuntarAjustes({ backend, cola }, atleta.id, id, alli.sitio, d); setAjustesYa((x) => ({ ...x, [id]: conAjuste(antes, alli.sitio, d) })); } };
  async function guardarNota(ejercicioId, texto) {
    try {
      const n = await api.guardarNotaEjercicio(atleta.id, ejercicioId, texto);
      setNotas((m) => { const x = { ...m }; if (n) x[ejercicioId] = n; else delete x[ejercicioId]; return x; });
      aviso(n ? 'Nota guardada' : 'Nota quitada');
    } catch (err) { aviso(err.message, 'error'); throw err; }
  }

  // Si se eligió un ejercicio que no venía con la sesión (p. ej. tras recargar), se carga
  useEffect(() => {
    if (!det.datos) return;
    const faltan = Object.values(sustitutos).filter((x) => x && !det.datos.ejerciciosPorId[x] && !extra.ejercicios[x]);
    if (faltan.length) cargarExtra(faltan);
  }, [det.datos]);
  async function cargarExtra(ids, objetos = []) {
    try {
      const [ejs, ult] = await Promise.all([
        objetos.length ? objetos : api.ejerciciosPorIds(ids),
        api.ultimasPorEjercicio(atleta.id, ids, id),
      ]);
      setExtra((x) => ({ ejercicios: { ...x.ejercicios, ...Object.fromEntries(ejs.map((e) => [e.id, e])) }, ultimas: { ...x.ultimas, ...ult } }));
    } catch { /* sin conexión: se queda con lo que hay */ }
  }

  useEffect(() => {
    if (!det.datos) return;
    const m = {};
    for (const e of det.datos.ejercicios) m[e.id] = Object.fromEntries(e.hechas.map((s) => [s.numero, s]));
    setHechas(m);
    setEnCola(enColaDe(det.datos, cola.operaciones()));
    seriesListas.current = true;
    // Si ya hay series hechas con una alternativa, esa es la que se está usando
    const desdeSeries = {};
    for (const e of det.datos.ejercicios) {
      const ultima = [...e.hechas].reverse().find((s) => s.sustituto_id);
      if (ultima && !(e.id in sustitutos)) desdeSeries[e.id] = ultima.sustituto_id;
    }
    if (Object.keys(desdeSeries).length) setSustitutos({ ...sustitutos, ...desdeSeries });
    // v0.52: al volver a la sesión con un descanso en marcha (lo llevaba la píldora de arriba), sigue donde iba (v0.62: o en pausa, si se pausó hace menos de media hora)
    const ec = leerEnCurso(atleta.id);
    if (ec?.id === id && ec.descanso && ((!Number.isFinite(ec.descanso.pausa) && ec.descanso.fin > Date.now() - 6000) || pausaVigente(ec.descanso)) && !det.datos.sesion.completada && det.datos.ejercicios.some((x) => x.hechas.length)) { descansoAhora.current = ec.descanso; setDescanso(ec.descanso); }
    if (abiertos === null) {
      const lista = aplicarOrden(det.datos.ejercicios, ordenSes);
      const primero = lista.find((e) => e.hechas.length < e.series) || lista[0];
      setAbiertos(new Set(primero ? [primero.id] : []));
    }
  }, [det.datos]);

  useMarcaPagina('hay-sesion-vista', !!det.datos && !det.error && !resumen);
  // (sesión bella, 886-1100) la marca de sus dos tandas de belleza: mientras hay sesión a la vista (la portada, las series,
  // el descanso, sus hojas y el resumen), sus estilos (sesion-bella-a.css y sesion-bella-b.css) viajan con este trozo
  useMarcaPagina('sbella');
  // (sesión bella 1007-1010) lo que más se toca en la sesión y no decía nada en la mano: plegar y desplegar un ejercicio, el
  // vídeo y los intervalos de arriba y las filas de la hoja «Más». Solo clases que ya nombra este trozo: nombrar aquí las
  // del descanso (que son de otro trozo) llevaría sus estilos al CSS común
  useEffect(() => {
    const alTocar = (ev) => { const el = ev.target?.closest?.(TOQUES_SESION); if (el && !el.disabled) vibrar('toque'); };
    document.addEventListener('click', alTocar, { capture: true, passive: true });
    return () => document.removeEventListener('click', alTocar, { capture: true });
  }, []);
  // (belleza 538) «La sesión, siempre de noche» (un ajuste): mientras se ve la sesión, el tema oscuro; al salir (o al
  // llegar al resumen), el de siempre
  const deNoche = leerAjustes().sesionNoche === true && !!det.datos && !det.error && !resumen;
  useLayoutEffect(() => {
    if (!deNoche) return undefined;
    document.documentElement.setAttribute('data-sesion-noche', '');
    aplicarTema();
    return () => { document.documentElement.removeAttribute('data-sesion-noche'); aplicarTema(); };
  }, [deNoche]);
  // (tanda del fin de semana, 18/12/2026) los copos de la temporada, quietos mientras se entrena (belleza.css); en el
  // resumen, otra vez como siempre
  const enSesion = !!det.datos && !det.error && !resumen;
  useLayoutEffect(() => {
    if (!enSesion) return undefined;
    document.documentElement.setAttribute('data-en-sesion', '');
    return () => document.documentElement.removeAttribute('data-en-sesion');
  }, [enSesion]);
  if (det.cargando && !det.datos) return <div class="contenido"><Siluetas forma="sesion" texto="Cargando la sesión" /></div>;
  if (det.error) return <div class="contenido"><ErrorCaja error={det.error} reintentar={det.recargar} /><button class="btn" onClick={alCerrar}>Volver</button></div>;
  const { sesion, semana, progresionAuto } = det.datos;
  // v0.64 (4): todo lo de la sesión sale de esta lista, en el orden de hoy (la serie que toca, «Ahora toca», la píldora, la
  // pantalla de bloqueo, los tramos y el modo enfoque)
  // (v0.258) con «Hacerlo así» de un día regular o malo, la sesión ajustada (lo ya hecho no desaparece)
  const suave = !sesion.completada && enArranqueSuave({ bloque: bloqueSes.datos, lunes: semana?.fecha_inicio });
  const enOrdenHoy = aplicarCorta(conCortos(conTecnicaArbol(conArranqueSuave(aplicarOrden(det.datos.ejercicios, ordenSes), suave), sesion.completada ? null : atascos.datos, semana?.fecha_inicio), cortosEst.datos, !sesion.completada && !!cortosEst.datos?.[CLAVE_ELEGIDO]), cortaOn && !sesion.completada ? corta : null);
  // (27/11) en una semana de vuelta tras un parón, «Regular» no quita otra serie (la nota de la semana dice si lo es)
  const deVuelta = esSemanaDeVuelta(semana?.nota_coach);
  const propDia = unToque && !sesion.completada && prep?.asi === true ? propuestaDelDia(prep, enOrdenHoy, { vuelta: deVuelta }) : null;
  // (4/12/2026, capítulo de periodización, punto 7, P: 'temporada_corta') en una temporada con menos tiempo, su plan mínimo
  const tempo = tempOn ? periodoEst.datos?.[CLAVE_TEMPORADA] || null : null;
  const planMin = (pmOn ? planMinimoDe({ notas: notasPm.datos?.planMinimo || [], hoy: hoyISO() }) : null)
    || (tempo && enTemporada(tempo, hoyISO()) ? { desde: String(tempo.desde).slice(0, 10), hasta: String(tempo.hasta).slice(0, 10), semana: 1, temporada: true } : null);
  const propPm = planMin && !pmNormal && !sesion.completada ? propuestaPlanMinimo(enOrdenHoy) : null;
  const ejercicios = conAjusteDolor(aplicarPropuesta(enOrdenHoy, propPm || propDia, hechas), sesion.completada ? null : dolorSes?.ajustes);
  const ejerciciosPorId = { ...det.datos.ejerciciosPorId, ...extra.ejercicios };
  const ultimas = { ...det.datos.ultimas, ...extra.ultimas };
  if (resumen) return <>{escena && <EscenaFinal key="escena" nombre={sesion?.nombre} records={escena.records} semana={escena.semana} primero={!!escena.primero} alSalir={() => setEscena((x) => x && { ...x, saliendo: true })} alAcabar={() => setEscena(null)} />}{(!escena || escena.saliendo) && <Resumen key="resumen" resumen={resumen} sesion={sesion} pautas={det.datos.ejercicios} familia={familiaPortada({ tipo: sesion?.tipo || 'fuerza', pautas: ejercicios, cardio: !!cardioHechoValido(resumen.cardio) })} alCerrar={alCerrar} programa={programa} salud={salud} />}{historia && !escena && <HistoriaSesion resumen={resumen} nombre={sesion?.nombre} alCerrar={() => setHistoria(false)} />}</>;


  const todas = Object.values(hechas).flatMap((m) => Object.values(m));
  // (personalización 2, tanda 4) la vuelta de un viaje: la última sesión con series fue de viaje y esta es en el gimnasio
  const vueltaViaje = vueltaDeViaje(atleta.id, id, { lugar, conSeries: todas.length > 0, completada: !!det.datos?.sesion?.completada });
  // El cronómetro cuenta desde la primera serie de la tanda en curso (pasar la medianoche no lo reinicia;
  // retomar la sesión horas después, sí)
  const inicio = inicioDeTanda(todas);
  const totalPautadas = ejercicios.reduce((t, e) => t + e.series, 0);
  // (belleza 151) lo que te queda, recalculado con cada serie: las series que faltan con sus descansos (la misma cuenta que
  // el modo enfoque y que «unos 30 min» de la portada)
  const pendientesSes = Object.fromEntries(ejercicios.map((x) => [x.id, Math.max(0, x.series + (extras[x.id] || 0) - Object.keys(hechas[x.id] || {}).length)]));
  const quedanSeries = Object.values(pendientesSes).reduce((t, n) => t + n, 0);
  const quedanMin = !sesion.completada && quedanSeries > 0 ? Math.max(5, duracionEstimada(ejercicios, pendientesSes)) : null;
  const conMayores = esPorSuCuenta(atleta) && !propio && !sesion.completada && atleta.estado !== 'baja' && (encendido('potencia_60', previaDemo) || encendido('equilibrio_60', previaDemo));
  const actualDe = (e) => (sustitutos[e.id] && ejerciciosPorId[sustitutos[e.id]]) || e.ejercicio;
  // (17/12/2026, «que sepa siempre qué hace», 3) FBE Esencial: mientras no ha visto la guía de la primera sesión (ui/atleta/EsencialSesion.jsx)
  const guiaSinVer = esPorSuCuenta(atleta) && !propio && (() => { try { return localStorage.getItem(`fbe-esencial-guia:${atleta.id}`) !== '1'; } catch { return false; } })();
  // v0.52.2: el descanso que vale para cada pauta: el del coach; si no puso, el que eligió el atleta para el ejercicio
  // que está haciendo; si no, el de por defecto de este móvil (Perfil → Sonido y vibración)
  // (3/12/2026, capítulo de descansos) el de por defecto sale según el ejercicio (1:30, 2:00 o 3:00), salvo que haya elegido
  // uno fijo en sus ajustes; y entre vueltas de una superserie en la que nadie ha puesto descanso, 0:45 o 1:30
  const { descansoDefecto: descansoFijo, descansoTipo: segunTipo } = leerAjustes();
  const defectoDe = (ej) => (segunTipo ? descansoTipo(ej) : descansoFijo);
  const infoDescanso = (x) => descansoEfectivo(x, { propio: descansosPropios[actualDe(x).id] ?? null, defecto: defectoDe(actualDe(x)) });
  const descansoDe = resolverDescanso({ propios: descansosPropios, defecto: (x) => defectoDe(actualDe(x)), ejercicioDe: (x) => actualDe(x).id,
    vuelta: (g) => (segunTipo && g.items.every((x) => infoDescanso(x).origen === 'defecto') ? descansoVuelta(g.items.map(actualDe)) : null) });
  function elegirDescanso(ej, seg) {
    setDescansosPropios(guardarDescanso(atleta.id, ej.id, seg));
    aviso(seg == null ? `${ej.nombre}: el descanso por defecto (${textoDescanso(defectoDe(ej))})` : `Descanso de ${ej.nombre}: ${textoDescanso(seg)}`);
  }

  const etiquetas = etiquetasSuperserie(ejercicios);
  // La serie que toca ahora: la que dijo la última serie marcada (si sigue sin hacer) o la primera sin hacer
  // (v0.63: la misma regla en logica/ahora-toca.js, para la tarjeta «Ahora toca» del descanso)
  // (con las series añadidas sumadas: una añadida sin hacer también «toca»)
  const ejerciciosConExtras = conExtras(ejercicios, extras);
  const prox = serieQueToca(ejerciciosConExtras, hechas, proxima, { completada: sesion.completada });
  const grupos = gruposSuperserie(ejercicios);
  // v0.51: antes de empezar, la portada (no en las hechas, ni con series, ni de baja)
  if (!sesion.completada && !empezada && todas.length === 0 && atleta.estado !== 'baja') {
    return (
      <Portada sesion={sesion} semana={semana} ejercicios={ejercicios} etiquetas={etiquetas} alCerrar={alCerrar} salud={salud} prep={prep} grabar={tecnica037.datos?.grabar || null}
        corta={cortaOn ? corta : null} alCorta={cortaOn ? setCorta : null}
        alEmpezar={() => {
          // (diseño, tanda 45) la escena de empezar: la noche se abre desde el botón pulsado (si se empieza desde él)
          lanzarEscenaInicio(document.activeElement?.closest?.('.portada-empezar .btn') || document.querySelector('.portada-empezar .btn'));
          prepararAudio(); setRecienEmpezada(true); setEmpezada(true); window.scrollTo(0, 0);
          requestAnimationFrame(() => document.querySelector('.sesion-vista .cabecera h1')?.focus({ preventScroll: true }));
        }} />
    );
  }
  // v0.51: un tramo por ejercicio (o superserie) arriba; tocarlo lleva a ese ejercicio
  const tramos = !sesion.completada && ejercicios.length > 0 ? tramosSesion(ejercicios, hechas, prox?.id || null) : [];
  tramosRef.current = tramos;
  // (música 3) la fase de la sesión, para su música (calentar, trabajo, vuelta a la calma)
  const faseMusica = faseDeSesion({ hechas: Object.values(hechas).reduce((t, h) => t + Object.keys(h || {}).length, 0), total: ejercicios.reduce((t, e) => t + (Number(e.series) || 0), 0) });
  const ultimoEj = ejercicios.length ? ejercicios[ejercicios.length - 1].id : null;
  function irAEjercicio(seId) {
    const art = document.querySelector(`[data-se="${seId}"]`);
    if (!art) return;
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // Con la altura real de la cabecera pegada (crece con la letra y con los tramos): la cabecera del ejercicio queda
    // justo debajo, nunca tapada
    const cab = document.querySelector('.sesion-vista > .cabecera');
    const tapa = cab ? cab.getBoundingClientRect().height + (parseFloat(getComputedStyle(cab).top) || 0) : 0;
    window.scrollTo({ top: Math.max(0, window.scrollY + art.getBoundingClientRect().top - tapa - 8), behavior: quieto ? 'auto' : 'smooth' });
    art.querySelector('.ejercicio-cab')?.focus({ preventScroll: true });
  }
  // Lleva la vista a la serie que toca del siguiente ejercicio (tras abrirlo)
  function llevarA(seId) {
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.querySelector(`[data-se="${seId}"] .serie.activa`) || document.querySelector(`[data-se="${seId}"]`);
      el?.scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' });
    }));
  }
  const nombreCon = (x) => `${etiquetas[x.id] ? `${etiquetas[x.id]} ` : ''}${actualDe(x).nombre}`;
  // Series de hoy en el orden en que se hicieron, con el ejercicio con que se hicieron
  const pautaDe = Object.fromEntries(ejercicios.map((x) => [x.id, x]));
  const enOrden = (h) => Object.values(h).flatMap((m) => Object.values(m))
    .map((x) => ({ ...x, ejercicio_id: x.sustituto_id || pautaDe[x.sesion_ejercicio_id]?.ejercicio_id }))
    .sort((a, b) => (a.registrada_en < b.registrada_en ? -1 : a.registrada_en > b.registrada_en ? 1 : a.numero - b.numero));
  const claveSerie = (x) => `${x.sesion_ejercicio_id}-${x.numero}`;
  const records = previas.datos ? recordsDeSesion(enOrden(hechas), previas.datos, claveSerie) : {};
  // (belleza 312) ¿La serie que toca sería récord con lo que lleva puesto (lo escrito o lo propuesto)? La misma cuenta que al
  // marcarla (recordsDeSesion, con las marcas de antes y lo de hoy). vv, en la unidad de la app (como llega a guardar)
  const seriaRecord = (e, numero, vv) => {
    if (!previas.datos || !vv) return false;
    const reps = Number(vv.reps);
    if (!(reps > 0)) return false;
    const kg = vv.kg == null || vv.kg === '' ? null : (enLibras() ? deVista(Number(vv.kg)) : Number(vv.kg));
    const local = { sesion_ejercicio_id: e.id, numero, kg, reps, rpe: vv.rpe == null || vv.rpe === '' ? null : Number(vv.rpe), sustituto_id: sustitutos[e.id] || null, registrada_en: '9999-12-31T23:59:59.999Z' };
    try { return !!recordsDeSesion(enOrden({ ...hechas, [e.id]: { ...hechas[e.id], [numero]: local } }), previas.datos, claveSerie)[`${e.id}-${numero}`]; } catch { return false; }
  };
  // (belleza 313) la última serie de toda la sesión: cuando solo queda una de las pautadas
  const quedanPautadas = ejerciciosConExtras.reduce((n, x) => n + Math.max(0, (x.pautadas ?? x.series ?? 0) - seriesPautadasHechas(x, hechas[x.id] || {})), 0);
  // Ejercicio del modo enfoque: el elegido o el primero con series pendientes
  const seActual = (seFoco && pautaDe[seFoco] ? seFoco : null)
    || (ejercicios.find((x) => Object.keys(hechas[x.id] || {}).length < x.series) || ejercicios[0])?.id;
  // En un día flojo o malo no se propone subir carga
  // Sin consentimiento de salud (p. ej. si lo retiró) lo guardado no se usa
  const consejo = salud ? consejoPreparacion(prep) : null;
  const frenar = !subeCarga(consejo, eleccionCarga);
  // La propuesta de una serie (kilos y repeticiones que te propone la app), la misma para la píldora «Sesión en curso», la
  // pantalla de bloqueo (al marcar, en guardar) y la tarjeta «Ahora toca» del descanso
  const ultimasDe = (x) => { const a = actualDe(x); return a.id !== x.ejercicio.id ? ultimas[a.id] || null : x.ultimas; };
  // (vista 265) superar a la última: lo de hoy frente a la última vez de esos mismos ejercicios (con kilos, en toneladas;
  // sin ellos, en repeticiones). La primera vez que lo pasa, la cabecera lo dice con un destello (una vez por sesión)
  if (!sesion.completada && !propio && superaVista.current !== sesion.id && todas.length > 0) {
    const hoyS = [], antesS = [];
    for (const pe of ejercicios) {
      const u = ultimasDe(pe);
      if (!u?.series?.length) continue;
      for (const x of u.series) antesS.push({ ejercicio: pe.id, kg: x.kg, reps: x.reps });
      for (const x of Object.values(hechas[pe.id] || {})) hoyS.push({ ejercicio: pe.id, kg: x.kg, reps: x.reps });
    }
    const sup = superaUltima(hoyS, antesS);
    if (sup.supera) {
      superaVista.current = sesion.id;
      if (marcarSupera(sesion.id)) setTimeout(() => { setSupera(sup); vibrar('hecho'); sonarFBE('progresion'); setTimeout(() => setSupera(null), 5200); }, 0);
    }
  }
  const propuestaDe = (pe, numero, h = hechas[pe.id] || {}) => {
    const a = actualDe(pe), cambiado = a.id !== pe.ejercicio.id;
    return prepararEjercicio(pe, cambiado ? a : null, ultimasDe(pe), semana?.foco, progresionAuto && !cambiado && !frenar).propuesta(numero, h);
  };
  // v0.52: lo que dirá la píldora «Sesión en curso» si sale de la sesión: el ejercicio y la serie que tocan
  // (16/12/2026) y, en la app, desde «Empezar» aunque no haya series: lo mismo va al reloj y a la pantalla bloqueada
  // (empezadaReloj); la píldora sigue saliendo desde la primera serie
  if (!sesion.completada && (todas.length > 0 || (empezada && esApp())) && atleta.estado !== 'baja') {
    const pe = prox && pautaDe[prox.id];
    let siguienteTxt = null;
    if (pe) {
      siguienteTxt = `Serie ${prox.numero} de ${pe.series}`;
      try {
        const prop = propuestaDe(pe, prox.numero);
        if (prop?.kg) siguienteTxt += `: ${pesoTxt(prop.kg, 2)} × ${prop.reps}`;
        else if (prop?.reps) siguienteTxt += `: ${prop.reps} repeticiones`;
      } catch { /* sin propuesta: la serie */ }
    }
    // (tanda de diciembre) y, para «Hecha» fuera de la app, la serie (su marca), sus kilos (en la unidad de la app) y
    // repeticiones propuestos, y el descanso que va detrás (0 en mitad de una ronda de superserie)
    let paraHecha = null;
    if (pe && esApp()) {
      try {
        const prop = propuestaDe(pe, prox.numero);
        if (prop?.reps != null && prop.reps !== '') {
          const cuentaSig = Object.fromEntries(ejercicios.map((x) => [x.id, Object.keys(hechas[x.id] || {}).length]));
          cuentaSig[pe.id] = (cuentaSig[pe.id] || 0) + 1;
          const rs = trasSerie(ejercicios, cuentaSig, pe.id, descansoDe);
          const kgV = prop.kg == null ? null : (enLibras() ? vista(prop.kg) : Number(prop.kg));
          paraHecha = { marca: `${prox.id}:${prox.numero}`, kg: kgV, reps: Number(prop.reps), descansoSig: rs.enRonda ? 0 : (Number(rs.descanso) || 0),
            unidad: enLibras() ? 'lb' : 'kg', paso: enLibras() ? 5 : kgV != null && kgV < 10 ? 1 : 2.5 };
          // (nativas 4 y 5) el tempo (el reloj lo marca en la muñeca) y las series que vienen (para seguir sin el iPhone)
          const tp = tempoDe(pe);
          if (tp) paraHecha.tempo = tp.texto;
          // (18/12/2026, Pelayo: «Sí, siempre») en la pantalla bloqueada y la isla, los cinco RPE en todas las series: sin
          // pautado, alrededor del de la serie anterior de este ejercicio (o de 8)
          // (23/12/2026, Pelayo: «es algo básico, para no tener que coger el móvil») y el Apple Watch, igual: lo pregunta tras
          // «Hecha» en todas (rpe), con «Saltar» para quien no lo quiera. Antes, solo si la serie lo llevaba en la pauta
          paraHecha.rpe = paraHecha.rpeBloqueo = rpeParaBloqueo(rpeReloj(pe, prop), hechas[pe.id], prox.numero);
          if (planRelojM) paraHecha.plan = planRelojM.planReloj({ ejercicios, hechas, prox, propuestaDe: (x, k) => propuestaDe(x, k), nombreDe: (x) => actualDe(x).nombre,
            tempoDe: (x) => tempoDe(x)?.texto || null, descansoDe, kgVista: (k) => (enLibras() ? vista(k) : k), rpeDe: (x, k, pr) => rpeReloj(x, pr), rpeSin: (x, k) => rpeParaBloqueo(null, hechas[x.id], k) });
        }
      } catch { /* sin propuesta: sin «Hecha» fuera de la app */ }
    }
    // (nativas) y, para la cámara de la pantalla bloqueada, el ejercicio (el que hace de verdad), el de la sesión y la serie
    const paraCamara = pe && esApp() ? { ejId: actualDe(pe).id || null, seId: pe.id || null, serieTxt: `Serie ${prox.numero} de ${pe.series}` } : null;
    const x = { id, nombre: sesion.nombre, ejercicio: pe ? actualDe(pe).nombre : null, siguiente: siguienteTxt, hechas: todas.length, total: totalPautadas, desde: Number.isFinite(inicio) ? inicio : null, ...(paraHecha || {}), ...(paraCamara || {}) };
    if (todas.length > 0) enCurso.current = x; else empezadaReloj.current = x;
  }
  // v0.63 (8): «Ahora toca» en el descanso: la serie que toca (la de la píldora), con su propuesta, la última vez, el
  // recordatorio o la nota de tu coach y los discos por lado
  // (apuntes) el ejercicio del que se está descansando (el que hace de verdad, si lo cambió por una variante)
  const ahora = descanso && !sesion.completada ? ahoraToca({
    ejercicios: ejerciciosConExtras, hechas, proxima, completada: sesion.completada, tras: descanso.tras, etiquetas,
    propuestaDe: (pe, k) => propuestaDe(pe, k), nombreDe: (x) => actualDe(x).nombre, ultimasDe,
    recordatoriosDe: (x) => tecnica037.datos?.recs?.[actualDe(x).id] || [], barraDe: (x) => barraDeEjercicio(actualDe(x).nombre, barrasDichas)?.kg || 0, imagenDe: (x) => imagenEjercicio(actualDe(x)),
  }) : null;
  // (apuntes) el ejercicio del que se está descansando (el que hace de verdad, si lo cambió por una variante), con lo suyo
  // de ahora: lo que le toca y lo que hizo la última vez (si la serie que viene es del mismo ejercicio), su vídeo, sus
  // grupos y las guías que vienen a cuento (semana de descarga, ha dormido mal, va sin energía)
  const ejDescanso = (() => {
    const e = descanso ? ejerciciosConExtras.find((x) => x.id === descanso.tras) : null; const a = e ? actualDe(e) : null;
    if (!a) return null;
    const mismo = ahora && ahora.id === e.id;
    return { id: a.id, nombre: a.nombre, toca: mismo ? ahora.carga : null, ultima: mismo ? ahora.anterior : null, video: a.video_url || null, grupo: a.grupos_musculares || null,
      guias: guiasACuento({ foco: semana?.foco, sueno: prep?.sueno, energia: prep?.energia }), principiante: atleta?.nivel === 'principiante' };
  })();
  // v0.63: el disco más pequeño de donde entrena hoy y lo que el teclado necesita de la sesión
  const discoMinimo = discoMinimoValido(discosLugar?.[lugar]) ? Number(discosLugar[lugar]) : DISCO_MINIMO_DEFECTO;
  const teclado = { app: tecladoApp, discoMinimo, lugar,
    alDisco: (d) => { setDiscosLugar({ ...(discosLugar || {}), [lugar]: d }); aviso(`Disco más pequeño ${lugar === 'casa' ? 'en casa' : lugar === 'viaje' ? 'de viaje' : 'en el gimnasio'}: ${num(d, 2)} kg`); },
    barraDe: (nombre) => barraDeEjercicio(nombre, barrasDichas),
    alBarra: (nombre, kg) => { setBarrasDichas(conBarra(barrasDichas, nombre, kg)); aviso(`${nombre}: barra de ${num(enVista(kg), 1)} ${etiquetaPeso()}`); },
    alCalculadora: (kg, nombre = null) => setCalculadora({ kg, nombre }),
    // (capítulo de esfuerzo) el «?» del teclado del esfuerzo
    alEscala: () => setEscala(true) };
  // (belleza 530 y 531, v0.298) «A lo que toca»: lleva la vista a la serie que toca (abre su ejercicio si está plegado),
  // sin abrir el teclado, y la deja a la altura del pulgar: en el tercio de abajo de la pantalla, no arriba del todo
  function aLoQueToca() {
    if (!prox) return;
    setAbiertos((a) => new Set([...(a || []), prox.id]));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const fila = document.querySelector(`[data-se="${prox.id}"] .serie[data-n="${prox.numero}"]`);
      if (!fila) { irAEjercicio(prox.id); return; }
      const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: Math.max(0, window.scrollY + fila.getBoundingClientRect().top - window.innerHeight * 0.56), behavior: quieto ? 'auto' : 'smooth' });
      vibrar('elegir');
    }));
  }
  // Tocar «Ahora toca»: a esa serie, con el teclado en los kilos (o, con el del móvil, el campo enfocado)
  function irASerie(seId, numero) {
    // (revisión L4) con el teclado del móvil, el campo se enfoca en el mismo toque (en el iPhone, si no, no sale el teclado)
    const yaFila = document.querySelector(`[data-se="${seId}"] .serie[data-n="${numero}"]`);
    if (yaFila && !tecladoApp) {
      const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      yaFila.querySelector('input.celda')?.focus({ preventScroll: true });
      yaFila.scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' });
      return;
    }
    setAbiertos((a) => new Set([...(a || []), seId]));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const fila = document.querySelector(`[data-se="${seId}"] .serie[data-n="${numero}"]`);
      if (!fila) { irAEjercicio(seId); return; }
      const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!tecladoApp) fila.scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' });
      fila.querySelector('input.celda')?.focus({ preventScroll: true });
    }));
  }
  const preguntarPrep = salud && ejercicios.length > 0 && !sesion.completada && atleta.estado !== 'baja'
    && ((!prep && !prepSaltada && todas.length === 0) || editandoPrep);
  // El modo enfoque espera a que conteste (o salte) cómo llega
  const verEnfoque = enfoque && ejercicios.length > 0 && !sesion.completada && !terminando && !preguntarPrep && (empezada || todas.length > 0);
  // Abrir el modo enfoque a mano cuenta como «ahora no» a la pregunta de cómo llega
  const abrirEnfoque = () => { prepararAudio(); setSeFoco(null); setEnfoque(true); if (preguntarPrep) { setPrepSaltada(true); setEditandoPrep(false); quitarPrepAntigua(); } };

  // (revisión L3) el aviso de la serie (récord, «sin descanso») junta el del cambio que pasa a las siguientes si acaba de
  // salir en el mismo toque (solo se ve un aviso a la vez): así «Deshacer» sigue a mano y el récord se ve
  const avisarCambio = (texto, fn) => { cambioReciente.current = { texto, fn, t: Date.now() }; aviso(texto, 'ok', { texto: 'Deshacer', fn }); };
  const avisoConCambio = (texto, tipo = 'ok') => {
    const c = cambioReciente.current;
    cambioReciente.current = null;
    if (c && Date.now() - c.t < 2000) aviso(`${texto} · ${c.texto}`, tipo, { texto: 'Deshacer', fn: c.fn });
    else aviso(texto, tipo);
  };
  // (belleza 314) La mitad: cada tramo de la barra de arriba crece un instante, de izquierda a derecha
  const pulsoMitad = () => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    requestAnimationFrame(() => {
      const partes = [...document.querySelectorAll('.sesion-vista .tramo-barra, .sesion-vista .barra-sesion')];
      partes.forEach((el, i) => { try { el.animate([{ transform: 'scaleY(1)', filter: 'brightness(1)' }, { transform: 'scaleY(2.2)', filter: 'brightness(1.4)', offset: 0.4 }, { transform: 'scaleY(1)', filter: 'brightness(1)' }], { duration: 620, delay: Math.min(i, 12) * 45, easing: 'cubic-bezier(.2, .9, .3, 1)' }); } catch { /* sin animaciones */ } });
    });
  };
  async function guardar(e, numero, valoresVista, { desde = null } = {}) {
    // (tanda de diciembre) marcada fuera de la app (pantalla bloqueada, isla o reloj): con la hora en que se marcó, y el
    // descanso, desde entonces (el mismo que ya corría allí)
    const t0 = Number.isFinite(desde) && desde <= Date.now() && desde > Date.now() - 6 * 3600 * 1000 ? desde : Date.now();
    // v0.112: lo de la fila y del modo enfoque llega en la unidad de la app (en libras, si las tiene puestas); la base, en kilos
    const valores = enLibras() && valoresVista.kg != null && valoresVista.kg !== '' ? { ...valoresVista, kg: deVista(valoresVista.kg) } : valoresVista;
    const problema = problemaSerie(valores);
    if (problema) { aviso(problema, 'error'); return; }
    prepararAudio();
    setPasado(null);   // (526) la serie ya está hecha: fuera la cuenta de lo que se pasó del descanso
    const sust = sustitutos[e.id] || null;
    const previa = hechas[e.id]?.[numero];
    // La hora de la serie es la de cuando se marcó por primera vez (corregirla no la cambia)
    const datos = { sesion_ejercicio_id: e.id, numero, kg: valores.kg, reps: valores.reps, rpe: valores.rpe === '' ? null : valores.rpe, sustituto_id: sust,
      registrada_en: previa?.registrada_en || new Date(t0).toISOString() };
    const local = { ...datos, id: previa?.id || `local-${e.id}-${numero}` };
    setHechas((h) => ({ ...h, [e.id]: { ...h[e.id], [numero]: local } }));
    // (pulido 7: y un tic suave; sonido, tanda 1: que sube de nota con cada serie del ejercicio y resuelve en la última)
    // (belleza 318) el toque y la nota, con la fila que se marca (en el fotograma en que se mueve, no antes)
    // (belleza 514) la última serie del ejercicio (la que completa sus filas) se nota distinta en la mano: dos toques
    if (!previa) { const ds = { n: Object.keys({ ...hechas[e.id], [numero]: local }).length, total: Number(e.series) || 0 }; const cierraEj = !filasHechas(e, extras[e.id], hechas[e.id]) && filasHechas(e, extras[e.id], { ...hechas[e.id], [numero]: local }); vibrarAlPintar(cierraEj ? 'cierre' : 'serie'); alPintar(() => sonarSerie(ds)); }
    if (!previa) quitarPrepAntigua();
    if (!previa) seguir.current = { fin: null, avisados: 0 };   // (sonido 2) marcada: nada de «¿Seguimos?»
    // (sonido 2, tanda 6) al llegar a la mitad de las series pautadas, la frase del coach (si la ha grabado)
    if (!previa) {
      const totalP = ejercicios.reduce((t, x) => t + (x.series || 0), 0), antesN = Object.values(hechas).reduce((n, h) => n + Object.keys(h || {}).length, 0);
      if (totalP >= 6 && antesN < totalP / 2 && antesN + 1 >= totalP / 2) setTimeout(() => sonarVozCoach('mitad_sesion'), 1300);
      // (belleza 314) y la barra de la sesión lo marca con un pulso, una vez: una ola que recorre sus tramos
      if (totalP >= 4 && antesN < totalP / 2 && antesN + 1 >= totalP / 2) pulsoMitad();
    }
    // v0.49: al completar las series pautadas (las de «Añadir serie» no cuentan), la tarjeta se pliega en una línea
    // un momento después, para ver el check
    // (y con una serie añadida sin hacer, tampoco: se pliega cuando están todas las filas)
    // (4/12/2026, técnicas avanzadas) con técnica en la última serie no se pliega sola: lo que toca hacer ahora (bajar el
    // peso, las parciales...) va escrito dentro de la tarjeta, y plegada no se vería
    if (!previa && !tecnicasDe(e).some((t) => t.ultima) && !filasHechas(e, extras[e.id], hechas[e.id]) && filasHechas(e, extras[e.id], { ...hechas[e.id], [numero]: local })) {
      cancelarPlegado(e.id);
      plegar.current[e.id] = setTimeout(() => { delete plegar.current[e.id]; plegarTarjeta(e); }, 700);
    }
    // (juego) el entreno empuja al lobo en el descanso que viene: tras un récord sale con ritmo; con la serie cumplida
    // como estaba pautada (las repeticiones mínimas), lleva un escudo
    const empuje = { ritmo: false, escudo: Number(valores.reps) >= Number(e.reps_min ?? e.reps_max ?? 1) && Number(valores.reps) > 0 };
    let recordAhora = false;
    if (!previa && previas.datos) {
      const r = recordsDeSesion(enOrden({ ...hechas, [e.id]: { ...hechas[e.id], [numero]: local } }), previas.datos, claveSerie)[`${e.id}-${numero}`];
      // (sonido) la frase del coach con su voz, si la ha grabado; si no, la del móvil (a su manera, personalización 2)
      if (r) { recordAhora = true; empuje.ritmo = true; celebrar('record', { tipo: r.tipo }); setTimeout(() => { if (!sonarVozCoach('record')) hablar(vozRecord(trato)); }, 900); avisoConCambio(avisoRecord(trato, actualDe(e).nombre), 'record'); if (!propio) apuntarRecord(atleta.id, actualDe(e).nombre); }
    }
    // (a medida, 080) muy por encima del RPE pautado, o una serie de más: lo que su coach le dejó escrito para eso (si
    // la serie es récord, manda el récord). También al corregir el RPE de una serie ya hecha.
    let dicho = false;
    if (!recordAhora) { const g = fraseGamberrada({ pauta: e, numero, rpe: valores.rpe }); if (g) { dicho = true; setTimeout(() => aviso(g, 'ok'), 350); } }
    // (4/12/2026, capítulo de carga y repeticiones, punto 6) el primer día con un ejercicio (sin kilos pautados ni ningún
    // registro suyo): tras cada serie, con cuánto seguir hasta caer en su zona; y ahí, su peso de partida (una vez por sesión)
    const primerDia = !previa && !recordAhora && !dicho && !propio && e.carga_sugerida_kg == null && !actualDe(e).por_tiempo && !ultimasDe(e)
      ? trasSeriePrimerDia({ kg: valores.kg, reps: valores.reps, rpe: valores.rpe }, { rpeObjetivo: rpeObjetivoDe(e), repsMin: e.reps_min ?? null, salto: saltoDe(actualDe(e).nombre, valores.kg),
        partidaSigue: esPorSuCuenta(atleta) && encendido('peso_partida', previaDemo) }) : null;
    if (primerDia) {
      const k = `fbe-partida:${atleta.id}:${id}:${e.id}`;
      let ya = false;
      if (primerDia.tipo === 'partida') { try { ya = !!localStorage.getItem(k); if (!ya) localStorage.setItem(k, '1'); } catch { /* sin almacenamiento: puede repetirse */ } }
      if (!ya) { dicho = true; setTimeout(() => aviso(primerDia.texto, 'ok'), 450); }
    }
    // (alta, 43) FBE Esencial: tras la primera serie de un ejercicio sin kilos, la regla de la guía (si le sobraban muchas,
    // que suba; si ninguna, que baje)
    if (!previa && !recordAhora && !dicho && numero === 1 && esPorSuCuenta(atleta) && e.carga_sugerida_kg == null && !actualDe(e).por_tiempo) {
      const c = consejoPeso(valores.rpe);
      if (c) { dicho = true; setTimeout(() => aviso(c, 'ok'), 450); }
    }
    // (3/12/2026, capítulo de esfuerzo) cuánto apretar: como mucho una línea, si no se le ha dicho ya otra cosa. «Es normal
    // que la última cueste más» y «el límite, mejor en la última serie», una vez por sesión; «en los grandes, deja margen»,
    // una vez por ejercicio y mes
    // (capítulo de esfuerzo, migración 122) si era su serie de referencia, se apunta y sale el resultado (y no se le dice nada más)
    const totalRef = ejerciciosConExtras.find((x) => x.id === e.id)?.series ?? e.series;
    const esReferencia = !previa && referencia.esLaSuya(e.id, numero, totalRef);
    if (esReferencia) { dicho = true; referencia.alGuardar(e, numero, valores, hechas[e.id], totalRef); }
    if (!previa && !recordAhora && !dicho && !propio && valores.rpe !== '' && valores.rpe != null) {
      const total = ejerciciosConExtras.find((x) => x.id === e.id)?.series ?? e.series;
      const sube = !!progresionAuto && e.carga_sugerida_kg == null && objetivoDe(e) != null && objetivoDe(e) - Number(valores.rpe) >= 1;
      const l = lineaEsfuerzo({ pauta: e, ejercicio: actualDe(e), numero, total, rpe: valores.rpe, sube });
      if (l) {
        const k = claveLinea(l.clave, { atletaId: atleta.id, sesionId: id, ejercicioId: actualDe(e).id, hoy: hoyISO() });
        let ya = false;
        try { ya = !!localStorage.getItem(k); if (!ya) localStorage.setItem(k, '1'); } catch { /* sin almacenamiento: puede repetirse */ }
        if (!ya) { dicho = true; avisoTrasSerie(l.texto); }
      }
    }
    // (3/12/2026, capítulo de sobrecarga progresiva) una repetición más que la semana pasada en esta serie, con el mismo
    // peso, también es progresar: se le dice una vez por sesión (si no se le ha dicho ya otra cosa)
    if (!previa && !recordAhora && !dicho && !propio) {
      const u = ultimasDe(e);
      const antes = (u?.series || []).find((q) => Number(q.numero) === Number(numero));
      if (unaMas({ ahora: local, antes, fechaAntes: u?.fecha, hoy: hoyISO() })) {
        const k = claveUnaMas({ atletaId: atleta.id, sesionId: id });
        let ya = false;
        try { ya = !!localStorage.getItem(k); if (!ya) localStorage.setItem(k, '1'); } catch { /* sin almacenamiento: puede repetirse */ }
        if (!ya) avisoTrasSerie(LINEA_UNA_MAS);
      }
    }
    // (3/12/2026, capítulo de descansos) descansar poco se nota en la serie siguiente: se le dice, cada cosa una vez por sesión
    if (!previa) import('../../logica/descansos.js').then((m) => {
      const a = m.avisoDescanso({ series: Object.values({ ...hechas[e.id], [numero]: local }), ejercicio: actualDe(e), descanso: infoDescanso(e).seg });
      if (!a) return;
      const k = m.claveDescanso({ clave: a.clave, atletaId: atleta.id, sesionId: id });
      let ya = false;
      try { ya = !!localStorage.getItem(k); if (!ya) localStorage.setItem(k, '1'); } catch { /* sin almacenamiento: puede repetirse */ }
      if (!ya) setTimeout(() => aviso(a.texto), 900);
    }).catch(() => {});
    if (!previa) {
      // Qué toca ahora: en una superserie se pasa al siguiente ejercicio de la ronda sin descanso
      const cuenta = Object.fromEntries(ejercicios.map((x) => [x.id, Object.keys(hechas[x.id] || {}).length]));
      cuenta[e.id] += 1;
      const r = trasSerie(ejercicios, cuenta, e.id, descansoDe);
      // La serie que toca, contando las pautadas y las añadidas (una serie guardada más allá no adelanta al ejercicio
      // siguiente; una añadida sin hacer, tampoco: «Después: serie 5 de press militar»)
      const lista = ejerciciosConExtras;
      const cuentaP = Object.fromEntries(lista.map((x) => [x.id, seriesPautadasHechas(x, x.id === e.id ? { ...hechas[e.id], [numero]: local } : hechas[x.id])]));
      const rP = trasSerie(lista, cuentaP, e.id, descansoDe);
      setProxima(rP.siguiente ? { id: rP.siguiente.id, numero: rP.siguiente.numero } : null);
      // (revisión L1) la siguiente, con la misma regla que la sesión, la píldora y «Ahora toca» (serieQueToca, con lo hecho ya
      // contando esta): así la pantalla de bloqueo, el aviso al móvil y la voz dicen la misma serie que la tarjeta (antes, al
      // saltarse una, contaban las hechas y decían otra). El descanso y la ronda, como siempre (trasSerie)
      const hechasTras = { ...hechas, [e.id]: { ...hechas[e.id], [numero]: local } };
      const { sig, texto, voz, aviso: avisoMovil } = textosSiguiente(lista, hechasTras, rP.siguiente, e.id);
      // v0.50: el temporizador sale en la página, debajo de este ejercicio (o de su superserie)
      // (sonido, tanda 1) cambia: tras este descanso toca otro ejercicio (suena su aviso propio)
      if (r.descanso) cambiarDescanso({ fin: t0 + r.descanso * 1000, total: r.descanso, prioridad: e.prioridad, texto, voz, aviso: avisoMovil, tras: e.id, inicio: t0, empuje, cambia: !!sig && sig.id !== e.id, ultimoEj: !!sig && sig.id !== e.id && lista.at(-1)?.id === sig.id });
      else if (r.enRonda) { cambiarDescanso(null); setSsPasa({ id: e.id, n: Date.now() }); avisoConCambio(`Ahora ${nombreCon(sig)}, sin descanso`); hablar(`Sin descanso. ${voz}`); setTimeout(() => sonarFBE('superserie'), 260); }   // (sonido 2) el paso de la superserie
      else hablar(voz);
      if (sig && sig.id !== e.id) {
        setAbiertos((a) => new Set([...a, sig.id]));
        if (r.enRonda) llevarA(sig.id);
      }
    }
    try {
      const r = await cola.enviar({ tipo: 'serie', datos, atletaId: atleta.id });
      setEnCola((c) => ({ ...c, [`${e.id}-${numero}`]: r.enCola }));
    } catch (err) {
      aviso(err.message, 'error');
      cancelarPlegado(e.id);
      setHechas((h) => { const m = { ...h[e.id] }; if (previa) m[numero] = previa; else delete m[numero]; return { ...h, [e.id]: m }; });
    }
  }

  // Lo que viene tras una serie (o tras reordenar en un descanso): la serie que toca y lo que dicen el temporizador
  // («Después: …»), la voz al acabar el descanso, el aviso al móvil y la pantalla de bloqueo. lista: los ejercicios en el orden
  // de ahora; sugerida: la que dijo trasSerie; tras: el ejercicio tras el que se descansa
  function textosSiguiente(lista, hechasTras, sugerida, tras) {
    const nx = serieQueToca(lista, hechasTras, sugerida);
    const sig = nx && lista.find((x) => x.id === nx.id);
    const texto = !sig ? 'terminar la sesión' : sig.id === tras || nx.numero > 1 ? `serie ${nx.numero} de ${nombreCon(sig)}` : nombreCon(sig);
    // v0.48: lo que dirá el entrenador por voz al acabar el descanso («Serie 3 de press banca: 80 kilos por 6»)
    let voz = vozFin(trato);
    // v0.62: el aviso al móvil y la pantalla de bloqueo, con la carga que le propone («serie 3 de press banca · 80 kg × 6»)
    let avisoMovil = texto;
    if (sig) {
      try {
        const a = actualDe(sig);
        const prop = propuestaDe(sig, nx.numero, hechasTras[sig.id] || {});
        voz = fraseSerie({ numero: nx.numero, series: sig.pautadas ?? sig.series, nombre: a.nombre, kg: prop?.kg, reps: prop?.reps });
        // (personalización 2) la última de la sesión, con su nombre
        if (lista.reduce((n, x) => n + Math.max(0, (x.pautadas ?? x.series ?? 0) - seriesPautadasHechas(x, hechasTras[x.id] || {})), 0) === 1) voz = vozUltima(trato, voz);
        avisoMovil = textoAviso({ texto, kg: prop?.kg, reps: prop?.reps }) || texto;
      } catch { voz = `Ahora, ${texto}.`; }
    }
    return { nx, sig, texto, voz, aviso: avisoMovil };
  }

  // v0.64 (4): cambiar el orden de lo que queda (nunca la pauta del coach). La serie que había dicho la última marcada se
  // olvida si su ejercicio ya no es el primero de lo que queda; con un descanso en marcha, lo que dice que viene después (el
  // temporizador, la voz, el aviso al móvil y la pantalla de bloqueo) pasa a ser lo del orden nuevo
  function cambiarOrden(nuevoOrden, { texto = null, deshacer = true, foco = false } = {}) {
    const antes = { orden: ordenSes, proxima };
    // (tacto 210) cada tarjeta viaja de donde estaba a donde queda
    const foto = fotoTarjetas();
    const lista = aplicarOrden(det.datos.ejercicios, nuevoOrden);
    const prox2 = proximaTrasReordenar(lista, hechas, proxima);
    setOrdenSes(nuevoOrden);
    setProxima(prox2);
    viajarTarjetas(foto);
    if (descanso && !sesion.completada) {
      const t = textosSiguiente(lista, hechas, prox2, descanso.tras);
      cambiarDescanso({ ...descanso, texto: t.texto, voz: t.voz, aviso: t.aviso });
    }
    const nx = serieQueToca(conExtras(lista, extras), hechas, prox2);
    if (foco && nx) {
      // Se abre lo que toca ahora y se lleva la vista a él
      setAbiertos((a) => new Set([...(a || []), nx.id]));
      // (revisión) con un descanso en marcha, la vista va al temporizador (va con el ejercicio que se acaba de hacer, que puede
      // haber pasado al final): ahí está la cuenta atrás y «Ahora toca», que lleva a la serie siguiente con un toque
      const conDescanso = descansoRef.current && !sesion.completada;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const reloj = conDescanso && document.querySelector('.temporizador');
        if (reloj) reloj.scrollIntoView({ block: 'center', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        else irAEjercicio(nx.id);
      }));
    }
    if (texto) {
      if (deshacer) ordenAvisado.current = Date.now();
      aviso(texto, 'ok', deshacer ? { texto: 'Deshacer', fn: () => {
        const foto2 = fotoTarjetas();
        setOrdenSes(antes.orden); setProxima(antes.proxima);
        viajarTarjetas(foto2);
        // (solo si hay un descanso en marcha ahora: uno saltado o terminado entretanto no vuelve, y uno nuevo se queda)
        const d = descansoRef.current;
        if (d && !sesion.completada) {
          const lista0 = aplicarOrden(det.datos.ejercicios, antes.orden);
          const t = textosSiguiente(lista0, hechasRef.current, antes.proxima, d.tras);
          cambiarDescanso({ ...d, texto: t.texto, voz: t.voz, aviso: t.aviso });
        }
      } } : undefined);
    }
  }
  // «Máquina ocupada · hacerlo luego»: el ejercicio (o su superserie) pasa detrás de lo que queda
  function dejarLuego(e) {
    const o = moverAlFinal(ejercicios, hechas, e.id);
    if (!o) return;
    const lista = aplicarOrden(det.datos.ejercicios, o);
    const nx = serieQueToca(conExtras(lista, extras), hechas, proximaTrasReordenar(lista, hechas, proxima));
    const sig = nx && lista.find((x) => x.id === nx.id);
    // La tarjeta que se deja para luego se cierra (si no tiene series): así lo siguiente queda a la vista
    if (!Object.keys(hechas[e.id] || {}).length) setAbiertos((a) => { const n = new Set(a || []); n.delete(e.id); return n; });
    // (3/12/2026, capítulo de selección) si es un básico y queda detrás de ejercicios pequeños, se recuerda (no impide nada)
    const pend = lista.filter((x) => !filasHechas(x, extras[x.id], hechas[x.id])).map((x) => ({ ...x, ejercicio: actualDe(x) }));
    const grande = basicoTrasPequenos(pend)?.id === e.id;
    cambiarOrden(o, { texto: `${actualDe(e).nombre}, para luego${sig ? `. Ahora: ${nombreCon(sig)}` : ''}${grande ? `. ${LINEA_ORDEN}` : ''}`, foco: true });
  }

  async function quitar(e, numero) {
    referencia.alQuitar(e.id, numero);
    const previa = hechas[e.id]?.[numero];
    cancelarPlegado(e.id);
    setHechas((h) => { const m = { ...h[e.id] }; delete m[numero]; return { ...h, [e.id]: m }; });
    try {
      await cola.enviar({ tipo: 'borrarSerie', datos: { sesion_ejercicio_id: e.id, numero }, atletaId: atleta.id });
      // (tacto 249) «Deshacer», en la misma pastilla: vuelve con lo que tenía apuntado
      aviso(`Serie ${numero} quitada`, 'ok', previa && previa.reps != null ? { texto: 'Deshacer', fn: () => guardar(e, numero, { kg: previa.kg != null && enLibras() ? vista(previa.kg) : previa.kg, reps: previa.reps, rpe: previa.rpe ?? '' }) } : null);
    } catch (err) {
      aviso(err.message, 'error');
      setHechas((h) => ({ ...h, [e.id]: { ...h[e.id], [numero]: previa } }));
    }
  }

  // Pliega la tarjeta si sigue completa: antes, el foco pasa a su cabecera (el botón que la vuelve a abrir) para que no
  // se pierda; y si la tarjeta empieza por encima de la pantalla (ya se ha bajado al siguiente), se compensa lo que
  // encoge para que lo que se está viendo no salte
  function plegarTarjeta(e) {
    if (!filasHechas(e, extras[e.id], hechasRef.current[e.id])) return;
    const art = document.querySelector(`[data-se="${e.id}"]`);
    const cab = art?.querySelector('.ejercicio-cab');
    if (art && cab && art.contains(document.activeElement) && document.activeElement !== cab) cab.focus({ preventScroll: true });
    const antes = art?.getBoundingClientRect();
    setAbiertos((a) => { const n = new Set(a || []); n.delete(e.id); return n; });
    if (!antes || antes.top >= 0) return;
    requestAnimationFrame(() => {
      const despues = art.isConnected ? art.getBoundingClientRect() : null;
      if (despues && despues.height < antes.height) window.scrollBy({ top: despues.height - antes.height, behavior: 'instant' });
    });
  }
  const alternar = (eid) => { cancelarPlegado(eid); setAbiertos((a) => { const n = new Set(a); n.has(eid) ? n.delete(eid) : n.add(eid); return n; }); };
  // v0.48: «¿Dónde entrenas hoy?». Se deshace lo que puso el lugar anterior (si aún no tiene series) y, fuera del
  // gimnasio, se cambia lo que no se puede hacer con ese material por la primera alternativa del coach que sí;
  // lo que se cambió a mano, o ya tiene series, no se toca
  function elegirLugar(nuevo, perfiles) {
    const s = { ...sustitutos };
    for (const [seId, ejId] of Object.entries(porLugar)) if (s[seId] === ejId && !Object.keys(hechas[seId] || {}).length) s[seId] = null;
    let cambios = {}, sin = [];
    if (nuevo !== 'gimnasio') {
      const fijos = new Set(Object.entries(s).filter(([, v]) => v).map(([k]) => k));
      const r = adaptarSesion(ejercicios.map((x) => ({ ...x, hechas: Object.values(hechas[x.id] || {}) })), perfiles?.[nuevo] || [], { fijos, ...(alli ? { pide: (x) => pideEnCasa(x, alli.lista) } : {}) });
      for (const [seId, alt] of Object.entries(r.cambios)) { s[seId] = alt.id; cambios[seId] = alt.id; if (!ejerciciosPorId[alt.id]) cargarExtra([alt.id], [alt]); }
      sin = r.sinAlternativa;
      aviso(textoAdaptacion(r, nuevo));
    } else if (lugar !== 'gimnasio') aviso(esPorSuCuenta(atleta) ? 'En el gimnasio: la sesión tal y como está en tu plan' : 'En el gimnasio: la sesión tal y como la pautó tu coach');
    setSustitutos(s); setPorLugar(cambios); setSinAlternativa(sin); setLugar(nuevo);
  }
  const deshacerLugar = (seId) => {
    setSustitutos({ ...sustitutos, [seId]: null });
    const { [seId]: _, ...resto } = porLugar;
    setPorLugar(resto);
    aviso(esPorSuCuenta(atleta) ? 'Vuelve el ejercicio de tu plan' : 'Vuelve el ejercicio que pautó tu coach');
  };
  const ultimaHecha = todas.sort((a, b) => (a.registrada_en < b.registrada_en ? 1 : -1))[0];
  // Intervalos escritos por el coach en la sesión («8 × 30 s / 90 s», «EMOM 12»…)
  const delCoach = leerIntervalos(sesion.dinamica);

  return (
    <>
    <div class={`contenido sesion-vista ${recienEmpezada ? 'sesion-tras-portada' : ''} ${sesion.completada ? 'sesion-hecha' : ''}`} inert={verEnfoque ? '' : undefined} aria-hidden={verEnfoque ? 'true' : undefined}
      style={{ '--sj-calor': totalPautadas > 0 ? Math.min(1, todas.length / totalPautadas).toFixed(2) : 0 }}>
      {/* (0.370.1) con el botón de ayuda de Esencial hay un botón más y al nombre no le quedaba sitio («Día 1» en dos líneas a
          390 y 402 puntos; en la app, «D…» y «1»): cab-llena baja el reloj a la fila de los tramos, como ya se hace en los
          móviles estrechos (belleza-a.css, A10) */}
      <header class={`cabecera ${tramos.length ? 'con-tramos' : ''}${tramos.length && quedanMin != null ? ' con-queda' : ''}${!sesion.completada && esApp() ? ' bnp-cab' : ''}${esPorSuCuenta(atleta) && !propio ? ' cab-llena' : ''}`}>
        {supera && <AvisoSupera s={supera} />}
        <button class="btn btn-icono plano bnp-ico" onClick={alCerrar} aria-label="Volver"><Icono n="atras" /></button>
        {/* (belleza 42, 12/12/2026) en la app de iPhone (con el pulso), la cabecera hace sitio al nombre: bnp-cab, bnp-ico y bnp-titulo */}
        <div class={`titulo${!sesion.completada && esApp() ? ' bnp-titulo' : ''}`}>
          <h1 tabIndex={-1} class={!sesion.completada && esApp() ? 'bnp-h1' : undefined}>{sesion.nombre}</h1>
          <div class="sub">{sesion.tipo !== 'fuerza' ? NOMBRE_TIPO_SESION[sesion.tipo] : NOMBRE_INTENCION[sesion.intencion] || 'Sesión'}{sesion.completada ? ', hecha' : ''}</div>
        </div>
        {ejercicios.length > 0 && !sesion.completada && <button class="btn btn-icono plano bnp-ico" onClick={() => abrirEnfoque()} aria-label="Modo enfoque"><Icono n="enfoque" /></button>}
        {!ejercicios.length && <button class="btn btn-icono plano" onClick={() => setIntervalos({ inicial: delCoach })} aria-label="Temporizador de intervalos"><Icono n="intervalos" /></button>}
        <button class="btn btn-icono plano bnp-ico" onClick={() => setCalculadora(true)} aria-label="Calculadora"><Icono n="calculadora" /></button>
        {esPorSuCuenta(atleta) && !propio && <BotonAyuda pantalla="sesion" Centro={CentroRespuestasSes} />}
        {/* (mejoras nativas) el pulso de la banda de pecho, en la app de iPhone */}
        {!sesion.completada && esApp() && <PulsoSesion />}
        {ejercicios.length > 0 && <Cronometro inicio={sesion.completada ? null : inicio} minutos={sesion.completada ? sesion.duracion_min : null} hechas={todas.length} total={totalPautadas} queda={tramos.length ? null : quedanMin}
          alBloquear={sesion.completada ? null : () => { vibrar('hecho'); setBloqueada(true); }} />}
        {tramos.length > 0 ? (
          <nav class="tramos" aria-label="Ejercicios de la sesión">
            <ol>
              {tramos.map((t) => {
                const nombre = t.letra ? `Superserie ${t.letra}: ${t.ids.map((x) => actualDe(pautaDe[x]).nombre).join(' y ')}` : actualDe(pautaDe[t.id]).nombre;
                return (
                  <li key={t.id}>
                    <a href={`#ej-${t.id}`} class={`${t.completo ? 'completo' : ''}${t.id === recienTramo ? ' recien' : ''}`} aria-current={t.actual ? 'step' : undefined}
                      aria-label={`${nombre}: ${t.hechas} de ${t.series} series${t.actual ? ', ahora' : ''}`} onClick={(ev) => { ev.preventDefault(); irAEjercicio(t.id); }}>
                      <span class="tramo-barra" aria-hidden="true"><span class="tramo-lleno" style={{ transform: `translateX(${(Math.min(1, Math.max(0, t.frac)) * 100 - 100).toFixed(2)}%)` }} /></span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : totalPautadas > 0 && (
          <div class="barra-sesion" role="progressbar" aria-label="Series hechas" aria-valuemin="0" aria-valuemax={totalPautadas} aria-valuenow={Math.min(todas.length, totalPautadas)}>
            <span style={{ transform: `translateX(${(Math.min(100, (todas.length / totalPautadas) * 100) - 100).toFixed(2)}%)` }} />
          </div>
        )}
        {/* (belleza B59, v0.285) lo que falta, a la derecha de los tramos, como el tiempo junto a la barra de un vídeo: dentro
            del reloj ensanchaba su columna y el nombre de la sesión se partía («Torso» / «B») */}
        {tramos.length > 0 && quedanMin != null && <span class="queda-min ses-queda">faltan unos {quedanMin} min</span>}
      </header>
      {/* (17/12/2026, «que sepa siempre qué hace», 4) FBE Esencial: dónde está dentro de la sesión y qué viene después */}
      {esPorSuCuenta(atleta) && !propio && !sesion.completada && (() => {
        const d = dondeEnSesion(enOrdenHoy.map((x) => ({ id: x.id, nombre: actualDe(x)?.nombre || '', series: x.series })), Object.fromEntries(Object.entries(hechas).map(([k, v]) => [k, Object.keys(v || {}).length])));
        return d && <p class="ses-donde mini secundario" data-ses-donde="" role="status">{d}</p>;
      })()}
      {/* (054) la sesión que se cerró sola: pedir cómo fue */}
      {(() => { const c = textoCierreAuto(sesion); return c && (
        <section class="panel panel-pad cierre-auto pila-xs" aria-label="Sesión cerrada por la app">
          <p class="peq"><strong>{c.titulo}</strong> · {c.texto}</p>
          <button type="button" class="btn btn-peq btn-primario" style="justify-self:start" onClick={() => setTerminando(true)}><Icono n="editar" /> {sesion.rpe_sesion == null ? 'Decir cómo fue' : 'Corregir o añadir una nota'}</button>
        </section>
      ); })()}
      {/* (YouTube) «sigue este vídeo»: el que pone el coach a la sesión (un calentamiento, movilidad, un cardio) */}
      {sesion.video_url && <VideoDeSesion sesion={sesion} />}
      {!sesion.completada && ejercicios.length > 0 && (esPorSuCuenta(atleta) && !propio ? <GuiaPrimeraSesion ejercicios={ejercicios} casa={planDeCasa} />
        : <Pista id="sesion" icono="hoy">Apunta los kilos y las repeticiones de cada serie y márcala como hecha: el descanso arranca solo. El esfuerzo (RPE) va del 6 al 10: 10 es que no podías hacer ni una más; 8, que te quedaban dos.</Pista>)}
      <BandaConexion />
      {!sesion.completada && !propio && <JuntosSesion />}
      {/* (sonido 2, tanda 4) «¿Se oye bien?», una vez */}
      {/* (17/12/2026, 3) en FBE Esencial, no el primer día: la guía de la primera sesión va antes, y el primer ejercicio, a la vista */}
      {!sesion.completada && !propio && ejercicios.length > 0 && todas.length === 0 && !guiaSinVer && <AvisoPruebaSonido />}

      {sesion.dinamica && (
        <div class="nota-coach con-lobo">
          <img class="nota-lobo" src={LOBO} alt="" width="24" height="24" aria-hidden="true" />
          <div>
            <button class="btn-texto" style="padding:0;min-height:32px;color:var(--tinta);font-weight:700" onClick={() => setVerDinamica(!verDinamica)} aria-expanded={verDinamica}>Cómo es la sesión</button>
            {verDinamica && <p style="margin-top:4px;white-space:pre-line">{sesion.dinamica}</p>}
          </div>
        </div>
      )}

      {unToque && salud && !sesion.completada && ejercicios.length > 0 && atleta.estado !== 'baja' && (preguntarPrep || caraDe(prep)) ? (
        <ComoLlegas prep={prep} pautas={enOrdenHoy} vuelta={deVuelta} calent={prep?.agujetas ? calentamiento(enOrdenHoy) : []} sesion={sesion} alGuardar={guardarPrep} editando={editandoPrep} alEditar={setEditandoPrep} alCerrar={alCerrar}
          alSaltar={() => { setPrepSaltada(true); quitarPrepAntigua(); }} />
      ) : preguntarPrep ? <Preparacion inicial={prep} alGuardar={guardarPrep} alSaltar={editandoPrep ? () => setEditandoPrep(false) : () => { setPrepSaltada(true); quitarPrepAntigua(); }} />
        : consejo && !sesion.completada && <ConsejoDia consejo={consejo} prep={prep} eleccion={eleccionCarga} alElegir={(v) => { setEleccionCarga(v); aviso(v === 'subir' ? 'Hoy vas con la carga que toca' : 'Hoy vas con los pesos de la última vez'); }} alCambiar={() => setEditandoPrep(true)} alQuitar={async () => { await guardarPrep(null); setPrepSaltada(true); }} />}

      {/* (capítulo de distribución y frecuencia, punto 9) las dos primeras semanas de una rutina de cuerpo entero de 4 o 5 días */}
      {suave && ejercicios.length > 0 && <p class="peq secundario fb9-suave" role="note" data-arranque-suave="">{/* (belleza 9.13) en su tarjeta con la franja del acento y su icono */}<Icono n="sol" width="16" height="16" style={{ marginTop: 'var(--esp-2)', color: 'var(--morado)' }} /><span>{TEXTO_ARRANQUE}</span></p>}
      {/* (v0.260, C3) el plan mínimo en marcha: lo principal, con 2 series, o «Entrenar normal» ese día */}
      {planMin && !sesion.completada && ejercicios.length > 0 && (
        <div class={propPm ? 'cns-linea' : 'cns-linea cns-linea-normal'} role="status" data-cns="sesion">
          <Icono n="pausa" />
          <span class="peq">{propPm ? propPm.texto : 'Hoy entrenas con tu plan de siempre.'}</span>
          <button type="button" class="btn-texto mini" onClick={() => setPmNormal(!pmNormal)}>{propPm ? 'Entrenar normal' : 'Volver al plan mínimo'}</button>
        </div>
      )}
      {/* (v0.257, P: 'molestias_zona') con una molestia abierta en lo que carga hoy: antes de empezar, el ajuste y el rojo */}
      {esPorSuCuenta(atleta) && !propio && !sesion.completada && ejercicios.length > 0 && atleta.estado !== 'baja' && (
        <DolorEnSesion sesion={sesion} semana={semana} pautas={det.datos.ejercicios} ejerciciosPorId={ejerciciosPorId} sustitutos={sustitutos} hechas={hechas} alEstado={setDolorSes}
          alCambiarVarios={(mapa, nuevos = []) => {
            setSustitutos({ ...sustitutos, ...mapa });
            const faltan = nuevos.filter((x) => x && !ejerciciosPorId[x.id]);
            if (faltan.length) cargarExtra(faltan.map((x) => x.id), faltan);
          }} />
      )}
      {conMayores && <EstadoMayores semana={semana} pautas={ejercicios} actualDe={actualDe} porPauta={dolorSes?.zonas} suave={!!propPm || suave} previa={previaDemo} alEstado={setMayores} />}
      {/* (v0.129) la música de la portada, a mano durante la sesión */}
      {!sesion.completada && (
        <BotonMusica sesion={sesion} semana={semana} cardio={cardioValido(sesion.cardio) ? sesion.cardio : null} prep={prep} fase={faseMusica}
          familia={familiaPortada({ tipo: sesion.tipo || 'fuerza', pautas: ejercicios, cardio: cardioValido(sesion.cardio) })} />
      )}
      {delCoach && !sesion.completada && (
        <button class="tarjeta-intervalos" onClick={() => setIntervalos({ inicial: delCoach })}>
          <Icono n="intervalos" />
          <span class="pila-xs"><strong>Intervalos de hoy</strong><span class="num">{textoIntervalos(delCoach)}</span></span>
          <span class="btn btn-peq btn-primario" aria-hidden="true">Abrir</span>
        </button>
      )}
      {cardioValido(sesion.cardio) && <TarjetaCardio pauta={sesion.cardio} hecho={sesion.cardio_hecho} completada={sesion.completada} sesionId={sesion.id} alPistas={() => setPistas(true)} />}
      {vueltaViaje && <MensajeCoach momento="viaje" clase="viaje-coach" />}
      {/* (a medida, 080) empieza la semana antes de tiempo: lo que su coach le dejó escrito (y su imagen) */}
      {!sesion.completada && atleta.estado !== 'baja' && <FraseAMedida momento="antes" clave={`semana:${semana?.id || ''}`} hueco="antes" clase="a-medida-antes" activa={semanaAdelantada(semana, hoyISO())} />}
      {!sesion.completada && ejercicios.length > 0 && atleta.estado !== 'baja' && (
        <DondeEntrenas atletaId={atleta.id} lugar={lugar} alElegir={elegirLugar}
          cambios={Object.fromEntries(Object.entries(porLugar).filter(([k, v]) => sustitutos[k] === v))} sinAlternativa={sinAlternativa} />
      )}
      {!ejercicios.length && !cardioValido(sesion.cardio) && (
        <div class="panel panel-pad pila-s">
          <strong>{sesion.tipo === 'cardio' ? 'Sesión de cardio' : sesion.tipo === 'movilidad' ? 'Sesión de movilidad' : 'Sesión sin ejercicios'}</strong>
          <p class="secundario peq">{esPorSuCuenta(atleta) ? 'Haz lo que indica la nota de arriba.' : 'Haz lo que indica tu coach arriba.'} Al terminar, apunta cuánto ha durado y cuánto te ha costado.</p>
          {/* (filosofía) en una sesión de cardio, cómo se combina con la fuerza */}
          {sesion.tipo === 'cardio' && !delCoach && <GuiaSugerida ocasion="cardio" />}
          {!delCoach && !sesion.completada && <button class="btn btn-peq" style="justify-self:start" onClick={() => setIntervalos({ inicial: null })}><Icono n="intervalos" /> Temporizador de intervalos</button>}
        </div>
      )}

      {grupos.map((g) => {
        const tarjetas = g.items.map((e) => {
          const actual = actualDe(e);
          const cambiado = actual.id !== e.ejercicio.id;
          const zonaDur = !sesion.completada && dolorSes?.zonas?.[e.id];
          const durante = zonaDur && Object.keys(hechas[e.id] || {}).length > 0 ? <DolorDurante key={'durante' + e.id} zona={zonaDur} sesionId={sesion.id} pautaId={e.id} ejercicioId={actual.id} inicio={dolorSes?.antes?.[zonaDur] ?? null} /> : null;
          const tarjeta = (
            <Ejercicio key={e.id} sesionId={sesion.id} esUltimo={e.id === ultimoEj} recienHecho={!!recienTramo && tramos.some((t) => t.id === recienTramo && t.ids.includes(e.id))} e={e} actual={cambiado ? actual : null} ultimas={cambiado ? ultimas[actual.id] || null : e.ultimas}
              foco={semana?.foco} progresionAuto={progresionAuto && !cambiado && !frenar} etiqueta={etiquetas[e.id]} records={records}
              referencia={cambiado ? null : referencia.de(e.id)} alReferencia={referencia}
              nota={notas[actual.id]} guardarNota={(t) => guardarNota(actual.id, t)} alli={alli}
              coach={det.datos.coach?.[actual.id] || null}
              recordatorios={tecnica037.datos?.recs?.[actual.id] || []} modelos={tecnica037.datos?.modelos?.[actual.id] || []} grabar={tecnica037.datos?.grabar?.[actual.id] || null}
              avisoZona={conocerte.avisoDe(actual)} diaMalo={consejo?.nivel === 'malo'} haceAno={haceAno.datos?.[actual.id] || null}
              descanso={infoDescanso(e)} descansoPropio={descansosPropios[actual.id] ?? null} descansoDefecto={defectoDe(actual)} elegirDescanso={(seg) => elegirDescanso(actual, seg)}
              lugar={porLugar[e.id] && sustitutos[e.id] === porLugar[e.id] ? lugar : null} deshacerLugar={() => deshacerLugar(e.id)}
              sinMaterial={lugar !== 'gimnasio' && sinAlternativa.includes(e.id) && !cambiado ? lugar : null}
              videos={videos.enviados[e.id] || 0} videosPendientes={videos.pendientes[e.id] || 0} alSubirVideo={() => setRecontarVideos((n) => n + 1)}
              hechas={hechas[e.id] || {}} enCola={enCola} abierto={abiertos?.has(e.id)} siguiente={prox?.id === e.id ? prox.numero : null} teclado={teclado} avisarCambio={avisarCambio}
              seriaRecord={sesion.completada ? null : (n, vv) => seriaRecord(e, n, vv)} ultimaDeSesion={!sesion.completada && quedanPautadas === 1 && prox?.id === e.id ? prox.numero : null}
              extra={extras[e.id] || 0} setExtra={(n) => cambiarExtra(e.id, n)}
              luego={!sesion.completada && atleta.estado !== 'baja' && puedeDejarLuego(ejercicios, hechas, e.id) ? () => dejarLuego(e) : null}
              ordenar={!sesion.completada && atleta.estado !== 'baja' && bloquesPendientes(ejercicios, hechas).length > 1 ? () => setOrdenando(true) : null}
              alternar={() => alternar(e.id)} guardar={(n, v) => guardar(e, n, v)} quitar={(n) => quitar(e, n)}
              cambiar={(ej, { siempre = false } = {}) => {
                const antes = sustitutos[e.id] ?? null, nuevo = ej.id === e.ejercicio.id ? null : ej.id;
                setSustitutos({ ...sustitutos, [e.id]: nuevo });
                if (ej.id !== e.ejercicio.id && !ejerciciosPorId[ej.id]) cargarExtra([ej.id], [ej]);
                // (tacto 211) la tarjeta gira al nuevo y, en la misma pastilla, «Deshacer» (el cambio «para siempre» ya lo
                // ha dicho con su aviso, y ese no se deshace desde aquí)
                if (nuevo === antes) return;
                girarTarjeta(e.id);
                if (!siempre) aviso(`Ahora: ${ej.nombre}`, 'ok', { texto: 'Deshacer', fn: () => { setSustitutos({ ...sustitutos, [e.id]: antes }); girarTarjeta(e.id); } });
              }} />
          );
          const antesDe = conMayores && mayores?.potencia?.id === e.id && !Object.keys(hechas[e.id] || {}).length && <PotenciaAntes key={'pot' + e.id} sesionId={sesion.id} x={mayores.potencia} />;
          return durante || antesDe ? [antesDe, tarjeta, durante] : tarjeta;
        });
        const conReloj = descanso && !verEnfoque && g.items.some((e) => e.id === descanso.tras);
        const reloj = conReloj && <Temporizador key={`reloj-${descanso.tras}`} {...descanso} alCambiar={cambiarDescanso} toca={ahora} alToca={irASerie} discoMinimo={discoMinimo} sesionId={id} ejercicio={ejDescanso} />;
        if (!g.letra) return reloj ? [...tarjetas, reloj] : tarjetas;
        const d = descansoGrupo(g, descansoDe);
        // (tuyo): si el de la ronda no es uno que puso el coach
        const dTuyo = d && descansoDe.vuelta(g) == null && !g.items.some((x) => { const i = infoDescanso(x); return i.origen === 'coach' && i.seg === d; });
        return [
          <section class="superserie" key={`ss-${g.items[0].id}`} aria-label={`Superserie ${g.letra}`}>
            <div class="superserie-cab">
              <span class="ss-letra" aria-hidden="true">{g.letra}</span>
              <span><strong>Superserie</strong>: alterna una serie de cada ejercicio{d ? <> y descansa <strong class="num">{mmss(d)}</strong>{dTuyo && !esPorSuCuenta(atleta) ? ' (tuyo)' : ''} al acabar la ronda</> : ' y descansa al acabar la ronda'}.</span>
            </div>
            {tarjetas}
            {ssPasa && g.items.some((x) => x.id === ssPasa.id) && <i class="sj-ss-luz" key={ssPasa.n} aria-hidden="true" />}
          </section>,
          reloj,
        ];
      })}
      {/* (belleza 526) lo que llevas de más tras un descanso que acabó solo */}
      {pasado && !descanso && !verEnfoque && !sesion.completada && prox && <PasadoDescanso desde={pasado} alTocar={aLoQueToca} />}
      {/* (belleza 531) la serie que toca se ha quedado fuera de la vista: «A lo que toca» */}
      {!pasado && !descanso && !verEnfoque && !sesion.completada && !terminando && prox && todas.length > 0 && <ALoQueToca seId={prox.id} numero={prox.numero} clave={`${[...(abiertos || [])].join()}|${todas.length}`} alTocar={aLoQueToca} />}
      {/* (un descanso sin su ejercicio en la lista, por si acaso: antes de terminar) */}
      {descanso && !verEnfoque && !ejercicios.some((e) => e.id === descanso.tras) && <Temporizador {...descanso} alCambiar={cambiarDescanso} toca={ahora} alToca={irASerie} discoMinimo={discoMinimo} sesionId={id} ejercicio={ejDescanso} />}

      {conMayores && mayores?.equilibrio && todas.length > 0 && <Equilibrio sesionId={sesion.id} {...mayores.equilibrio} />}
      {/* (054) con todas las pautadas hechas, el esfuerzo de la sesión en un toque (y la duración sale sola de las series) */}
      {!sesion.completada && totalPautadas > 0 && todas.length >= totalPautadas && atleta.estado !== 'baja' && (
        <section class="panel panel-pad rpe-rapido pila-xs" aria-labelledby="rpe-rapido-t">
          <p id="rpe-rapido-t" class="peq"><strong>¿Cuánto te ha costado la sesión entera?</strong> {rpeRapido == null && sesion.rpe_sesion == null ? 'Un toque y listo; lo demás, en «Terminar».' : <>{fraseRpe(rpeRapido ?? sesion.rpe_sesion)} · guardado</>}</p>
          <Segmentos etiqueta="Esfuerzo de la sesión" valor={rpeRapido ?? sesion.rpe_sesion ?? null} alCambiar={(v) => { if (v == null) return; setRpeRapido(v); vibrar('serie'); cola.enviar({ tipo: 'sesion', datos: { id: sesion.id, cambios: { rpe_sesion: v } }, atletaId: atleta.id }).catch(() => {}); }}
            opciones={[5, 6, 7, 8, 9, 10].map((x) => [x, String(x)])} />
        </section>
      )}
      <button class={`btn btn-primario btn-grande btn-ancho btn-terminar${!sesion.completada && totalPautadas > 0 && todas.length >= totalPautadas ? ' lista' : ''}`} onClick={() => setTerminando(true)}>
        <Icono n="hecho" /> {sesion.completada ? 'Cambiar la valoración' : 'Terminar sesión'}
        {/* (belleza 542) lo que falta, en pequeño (desde la primera serie hecha y mientras falte alguna pautada) */}
        {(() => { const f = sesion.completada || !todas.length ? 0 : ejercicios.reduce((t, x) => t + Math.max(0, (x.series || 0) - seriesPautadasHechas(x, hechas[x.id])), 0); return f > 0 && <span class="sj-faltan">{f === 1 ? 'falta 1 serie' : `faltan ${f} series`}</span>; })()}
      </button>
      {sesion.completada && todas.length > 0 && (
        <button class="btn btn-ancho" onClick={() => setCompartir(true)}><Icono n="compartir" /> Compartir la sesión</button>
      )}

      {!propio && !esPorSuCuenta(atleta) && (
        <section class="seccion">
          <h2 class="h2-con-lobo"><img class="h2-lobo" src={LOBO} alt="" />Comentarios con tu coach</h2>
          <div class="panel panel-pad">
            <Hilo atletaId={atleta.id} sesionId={sesion.id} alLeer={alLeer}
              vacio="¿Algo que contarle de esta sesión? Un cambio, una molestia, una duda. Tu coach te responde aquí." />
          </div>
        </section>
      )}

      {compartir && <HojaCompartir plantillas datos={datosTarjeta(sesion, ejercicios, hechas, records, ejerciciosPorId, sesion.duracion_min)} alCerrar={() => setCompartir(false)} />}
      {intervalos && <Intervalos inicial={intervalos.inicial} alCerrar={() => setIntervalos(null)}
        alTerminar={sesion.completada ? null : ({ minutos }) => {
          // En una sesión con ejercicios, el temporizador es solo una parte (el «para acabar»): manda el reloj de la sesión
          setIntervalos(null); setMinutosHechos(ejercicios.length ? null : minutos + 5); setTerminando(true);
        }} />}
      {escala && <HojaEscala alCerrar={() => setEscala(false)} />}
      {referencia.resultado && <ResultadoReferencia resultado={referencia.resultado} alCerrar={referencia.cerrar} alContestar={referencia.contestar} />}
      {pistas && <HojaEntrenarFuera inicial="pistas" alCerrar={() => setPistas(false)} />}
      {calculadora && <Calculadora pie={<TodasLasBarras />} inicial={calculadora.kg ? { kg: calculadora.kg, reps: 5, rpe: 8 } : ultimaHecha ? { kg: vista(Number(ultimaHecha.kg)) || (enLibras() ? 135 : 60), reps: ultimaHecha.reps || 5, rpe: ultimaHecha.rpe ? Math.round(ultimaHecha.rpe) : 8 } : {}}
        discos={discosCon(discoMinimo)} delEjercicio={calculadora.nombre ? barraDeEjercicio(calculadora.nombre, barrasDichas) : null} alBarra={calculadora.nombre ? (n) => teclado.alBarra(calculadora.nombre, n) : null} alCerrar={() => setCalculadora(false)} />}
      {ordenando && (
        <OrdenarSesion ejercicios={ejercicios} hechas={hechas} etiquetas={etiquetas} nombreDe={(x) => actualDe(x).nombre}
          alMover={(o) => cambiarOrden(o, { deshacer: false })}
          reordenar={(claves) => reordenarPendientes(ejercicios, hechas, claves)} subir={(seId, d) => moverBloque(ejercicios, hechas, seId, d)}
          alCerrar={() => setOrdenando(false)} />
      )}
      {terminando && (
        <Terminar sesion={rpeRapido != null && sesion.rpe_sesion == null ? { ...sesion, rpe_sesion: rpeRapido } : sesion} semana={semana} inicio={inicio} minutosSugeridos={minutosHechos} duracionSeries={duracionDesdeSeries(hechas)} conEjercicios={ejercicios.length > 0} salud={salud} alCerrar={() => { setTerminando(false); setMinutosHechos(null); }}
          alGuardar={async (cambios) => {
            const r = await cola.enviar({ tipo: 'sesion', datos: { id: sesion.id, cambios }, atletaId: atleta.id });
            setTerminando(false);
            cambiarDescanso(null);
            borrarExtras(sesion.id);
            // La sesión ya está guardada: si el resumen falla por lo que sea, se enseña uno mínimo (nunca se queda colgada)
            let res;
            // (diseño, tanda 43) la escena del final solo la primera vez que se termina (no al cambiar la valoración); y,
            // con conexión, se mira a la vez si con esta sesión se completa la semana (para que llegue la manada)
            const conEscena = !sesion.completada && hayEscenaFinal();
            // (v0.124) con un tope de 2,5 s: si la red se queda colgada justo después de guardar, la escena sale sin manada
            // y el resumen no espera
            const semanaHecha = conEscena && !r.enCola ? Promise.race([
              api.constancia(atleta.id).then((c) => (c?.actual?.completa && c.actual.hechas === c.actual.objetivo ? { hechas: c.actual.hechas } : null)),
              new Promise((ok) => setTimeout(() => ok(null), 2500)),
            ]).catch(() => null) : null;
            try { res = await calcularResumen(api, atleta.id, ejercicios, hechas, cambios, r.enCola, ejerciciosPorId, records, sesion); }
            catch (e) {
              console.error('No se pudo preparar el resumen', e);
              res = { series: Object.values(hechas).reduce((n, h) => n + Object.keys(h || {}).length, 0), tonelaje: 0, minutos: cambios.duracion_min, rpe: cambios.rpe_sesion, cardio: cardioHechoPublico(cambios.cardio_hecho), records: [], enCola: r.enCola, musculos: {}, tarjeta: null };
            }
            // (belleza 315) ¿el primer récord de su vida? Ninguno antes en todo su historial (una sola vez: se apunta en el móvil)
            const primero = conEscena && (res.records?.length || 0) > 0 && !propio ? await esPrimerRecord((x) => api.historial(x), atleta.id, sesion.id) : false;
            if (conEscena) { setEscena({ records: res.records?.length || 0, semana: await semanaHecha, primero }); setHistoria(hayHistoriaSesion() && ((res.series || 0) > 0 || !!cardioHechoValido(res.cardio))); }
            setResumen(res);
            const adorno = (res.records?.length || 0) > 0 || !!(await semanaHecha);
            alPintar(() => sonarFinSesion(adorno), 2);   // (pulido 7; sonido: con adorno si hay récord o semana completa; 318: con el primer fotograma de la escena)
            setTimeout(() => sonarVozCoach('buen_trabajo', 'fin_sesion'), 1300);   // (sonido, tanda 3) y la frase del coach, si la ha grabado
          }} />
      )}
    </div>
    {verEnfoque && (
        <Enfoque ejercicios={ejercicios} extras={extras} hechas={hechas} records={records} etiquetas={etiquetas} actualDe={actualDe}
          ultimasDe={(x) => { const a = actualDe(x); return a.id !== x.ejercicio.id ? ultimas[a.id] || null : x.ultimas; }}
          foco={semana?.foco} progresionAuto={progresionAuto && !frenar} notas={notas} guardarNota={guardarNota} alli={alli}
          guardar={guardar} quitar={quitar} descanso={descanso} setDescanso={cambiarDescanso} ahora={ahora} teclado={teclado} sesionId={id} ejDescanso={ejDescanso}
          seId={seActual} setSeId={setSeFoco} inicio={inicio} alTerminar={() => setTerminando(true)}
          alSalir={() => { setEnfoque(false); setAbiertos((a) => new Set([...(a || []), seActual])); llevarA(seActual); }} />
      )}
      {/* (YouTube) el vídeo de un ejercicio, en pequeño encima de todo, mientras se sigue apuntando y descansando */}
      <MiniGlobal />
      {bloqueada && !sesion.completada && <BloqueoPantalla alDesbloquear={() => setBloqueada(false)} />}
    </>
  );
}

function Cronometro({ inicio, minutos, hechas, total, queda = null, alBloquear = null }) {
  const ahora = useAhora(1000);
  const { aviso } = useApp();
  // (belleza B59, v0.285) junto a las series, un aro fino con lo hecho (decorativo: el número lo dice)
  const frac = total > 0 ? Math.min(1, hechas / total) : 0;
  // (belleza 537) mantener pulsado el reloj bloquea la pantalla; un toque corto lo cuenta
  const mnt = useMantener(() => alBloquear?.(), { alToque: () => aviso('Mantén pulsado el reloj para bloquear la pantalla') });
  const Caja = alBloquear ? 'button' : 'div';
  return (
    <Caja class={`crono${alBloquear ? ' sj-crono' : ''}`} style="text-align:right" {...(alBloquear ? { type: 'button', title: 'Bloquear la pantalla', 'data-sj-llena': mnt.llena ? '' : undefined, ...mnt.gesto } : {})}>
      <div class={`num crono-reloj${minutos == null && inicio ? ' corre' : ''}`} style="font-size:1.0625rem">{minutos != null ? `${minutos} min` : inicio ? mmss((ahora - inicio) / 1000) : '0:00'}</div>
      <div class="sesion-cab-num">{total > 0 && <svg class="ses-aro" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle class="ses-aro-c" cx="10" cy="10" r="7.5" /><circle class="ses-aro-a" cx="10" cy="10" r="7.5" pathLength="1" style={`stroke-dashoffset:${(1 - frac).toFixed(3)}`} /></svg>}<Odometro texto={String(hechas)} />/{total} series</div>
      {queda != null && <div class="queda-min">faltan unos {queda} min</div>}
      {alBloquear && <span class="sr">Bloquear la pantalla</span>}
    </Caja>
  );
}

// (diseño, tanda 47) La misma serie de la última vez (kilos en la unidad que se ve y repeticiones), para la pastilla
// «+2,5 kg que la última vez» de FilaSerie; null si ese día no hizo esa serie
// (vista 264) tus últimas seis veces en un ejercicio (lo de hoy no cuenta): del historial (guardado en el móvil)
function LineaEjercicio({ ejercicioId }) {
  const { api, atleta } = useApp();
  // (3/12/2026, capítulo de sobrecarga progresiva) y cómo va: «Subiendo», «Tomando impulso», «Igual» o «Atascado»
  const r = useCarga(() => api.historialEjercicio(atleta.id, ejercicioId).then((x) => ({ puntos: lineaUltimas(x?.series || [], { antesDe: hoyISO() }), estado: estadoProgreso(x?.series || [], { antesDe: hoyISO(), hoy: hoyISO() }) })).catch(() => null), [atleta.id, ejercicioId], { recuerdo: `linea-estado-ej:${atleta.id}:${ejercicioId}` });
  if (!r.datos) return null;
  // (5/12/2026, belleza 7.12) la línea y su estado («Atascado»), juntos en una fila
  return <div class="fb7-linea"><LineaUltimas puntos={r.datos.puntos} />{r.datos.estado && <p class="estado-ejercicio"><ChipEstado e={r.datos.estado} /></p>}</div>;
}

// (vista 265) una vez por sesión (se recuerdan las últimas 30, solo su id): devuelve si es la primera vez
function marcarSupera(id) {
  try {
    const l = JSON.parse(localStorage.getItem('fbe-supera') || '[]');
    if (Array.isArray(l) && l.includes(id)) return false;
    localStorage.setItem('fbe-supera', JSON.stringify([id, ...(Array.isArray(l) ? l : [])].slice(0, 30)));
  } catch { /* sin almacenamiento: vale para esta visita */ }
  return true;
}

function serieDeAntes(ultimas, numero) {
  const x = (ultimas?.series || []).find((q) => Number(q.numero) === numero);
  if (!x || x.reps == null) return null;
  // (sin kilos, con el peso del cuerpo: cuentan las repeticiones)
  const kg = Number(x.kg) > 0 ? Number(x.kg) : 0;
  return { kg: kg && enLibras() ? vista(kg) : kg, reps: Number(x.reps) };
}

function Ejercicio({ sesionId = null, esUltimo = false, recienHecho = false, referencia = null, alReferencia = null, e, actual, ultimas, foco, progresionAuto, etiqueta, records = {}, hechas, enCola, abierto, siguiente = null, alternar, guardar, quitar, cambiar, nota, guardarNota, alli = null, videos = 0, videosPendientes = 0, alSubirVideo, coach = null, lugar = null, deshacerLugar, sinMaterial = null, recordatorios = [], modelos = [], grabar = null,
  descanso = { seg: null, origen: null }, descansoPropio = null, descansoDefecto = null, elegirDescanso, teclado = null, avisarCambio = null, avisoZona = null, diaMalo = false, haceAno = null,
  luego = null, ordenar = null, extra = 0, setExtra = () => {}, seriaRecord = null, ultimaDeSesion = null }) {
  // (belleza 520) la fila que se acaba de añadir con «Añadir serie» (para que nazca de la última)
  const nacida = useRef({ k: 0, t: 0 });
  const { atleta, propio, aviso } = useApp();
  const [hoja, setHoja] = useState(null); // tecnica | cambiar | historial | aproximacion
  const [editandoNota, setEditandoNota] = useState(false);
  // (2/12/2026) la técnica de la última serie y la superserie, con su ficha
  const tecnicas = tecnicasDe(e);
  // (3/12/2026, capítulo de técnicas avanzadas) la de la última serie: guiada al acabarla, y los días que no toca
  const tecUltima = tecnicas.find((t) => t.ultima) || null;
  const tecHoyNo = !!tecUltima && sinTecnicaHoy({ foco, diaMalo, molestia: !!avisoZona });
  const tecGuia = tecUltima && !tecHoyNo && hechas[e.series] ? guiaTecnica(tecUltima.id, { kg: hechas[e.series].kg, textoKg: (x) => pesoTxt(x, 2) }) : null;
  const [fichaTec, setFichaTec] = useState(null);
  // (FBE Esencial) quien va por su cuenta lee el esfuerzo como en la guía («Te sobran 4-5»); la plancha va por tiempo (y si
  // cambió a una alternativa, cuenta la alternativa)
  const sobran = esPorSuCuenta(atleta);
  const porTiempo = !!(actual ? actual.por_tiempo : e.ejercicio?.por_tiempo);
  const pa = pauta({ ...e, por_tiempo: porTiempo }, { sobran });
  // (belleza 534) mantener pulsado «RIR 2» o «RPE 8» lo explica en una línea
  const explica = useExplicaEsfuerzo(pa.esfuerzo, aviso);
  // (FBE Esencial) la plancha, pasados los 50 s, sube con peso: cómo ponérselo (o la versión difícil, apuntando 0 kg)
  const planchaConPeso = sobran && porTiempo && !actual && Number(e.carga_sugerida_kg) > 0;
  const n = Object.keys(hechas).length;
  // (las series añadidas las lleva la sesión, guardadas en el móvil: no se pierden al plegar la tarjeta ni al recargar)
  // Las series añadidas suman a las pautadas; marcar una añadida no abre otra fila vacía detrás
  const filas = Math.max(e.series + extra, ...Object.keys(hechas).map(Number), 0);
  // La última fila se puede quitar si es una añadida sin hacer (si está hecha, primero se desmarca)
  const quitable = filas > e.series && !hechas[filas] && !enCola[`${e.id}-${filas}`] ? filas : null;
  const activa = Array.from({ length: filas }, (_, i) => i + 1).find((k) => !hechas[k]);
  const { ej, prescripcion, sugerencia, barra, conAproximacion, kgTrabajo, propuesta, top } = prepararEjercicio(e, actual, ultimas, foco, progresionAuto);
  // (capítulo de carga) «por qué este rango»: una línea en la hoja «Más», si las repeticiones son las del motor para él
  // (capítulo de descansos) y «por qué este descanso», ahí y en la hoja «Descanso», si lleva el de su tipo de ejercicio
  const [porQue, setPorQue] = useState(null);
  const [porQueD, setPorQueD] = useState(null);
  useEffect(() => {
    if (hoja !== 'mas' && hoja !== 'descanso') return undefined;
    let vivo = true;
    if (hoja === 'mas') import('../../logica/carga.js').then((m) => { if (vivo) setPorQue(m.porQueRango({ ejercicio: ej, pauta: e })); }).catch(() => {});
    import('../../logica/descansos.js').then((m) => { if (vivo) setPorQueD(m.porQueDescanso(ej, descansoPropio == null ? descanso.seg : null)); }).catch(() => {});
    return () => { vivo = false; };
  }, [hoja, ej.id, descanso.seg]);
  // (sonido 2, tanda 5) al abrir un ejercicio en el que la app propone subir carga (y aún sin series), un «ding» que sube
  useEffect(() => { if (abierto && n === 0 && sugerencia?.tipo === 'subir') { sonarFBE('progresion'); setTimeout(() => sonarVozCoach('a_por_record'), 550); } }, [abierto]);
  // v0.63: lo escrito en cada serie (lo lleva el ejercicio, no cada fila: un cambio puede pasar a las siguientes). Las hechas
  // se rellenan con lo guardado cada vez que cambia la serie guardada (como antes en cada fila)
  const fmtV = (v, d) => (v == null ? '' : num(v, d));
  // v0.112: en libras, todo lo que ve y escribe la fila va en libras (enV); se pasa a kilos al guardar
  const enV = (p) => (!p || !enLibras() || p.kg == null || p.kg === '' ? p : { ...p, kg: vista(p.kg) });
  const deHecha = (h) => ({ kg: fmtV(enLibras() ? vista(h.kg) : h.kg, 2), reps: fmtV(h.reps, 0), rpe: h.rpe ?? '' });
  const sincronizadas = useRef(null);
  const [borr, setBorr] = useState(() => {
    sincronizadas.current = {};
    const b = {};
    for (const [k, h] of Object.entries(hechas)) if (h) { b[k] = deHecha(h); sincronizadas.current[k] = h.id; }
    return b;
  });
  const firmaHechas = Object.entries(hechas).map(([k, h]) => `${k}:${h?.id ?? ''}`).join(',');
  useEffect(() => {
    let nuevos = null;
    for (const [k, h] of Object.entries(hechas)) {
      if (!h || sincronizadas.current[k] === h.id) continue;
      sincronizadas.current[k] = h.id;
      (nuevos ||= {})[k] = deHecha(h);
    }
    for (const k of Object.keys(sincronizadas.current)) if (!hechas[k]) delete sincronizadas.current[k];
    if (nuevos) setBorr((b) => ({ ...b, ...nuevos }));
  }, [firmaHechas]);
  const hechasEj = useRef(hechas);
  hechasEj.current = hechas;
  const cambiarBorr = (k, c, t) => setBorr((b) => ({ ...b, [k]: { ...(b[k] || { kg: '', reps: '', rpe: '' }), [c]: t } }));
  // v0.63 (2): al soltar los kilos o las repeticiones de una serie sin hacer, el cambio pasa a las siguientes sin hacer que
  // llevaban lo mismo (misma pauta y sin tocar), con «Deshacer» en el aviso
  function comprometer(k, c, antes, despues) {
    const filasP = Array.from({ length: filas }, (_, i) => i + 1).map((x) => ({
      numero: x, hecha: !!hechas[x], pautada: x <= e.series, tipo: tipoDe(x),
      prescrito: (() => { try { return enV(propuesta(x, hechas))?.[c] ?? null; } catch { return null; } })(),
      texto: x === k ? antes : String(borr[x]?.[c] ?? ''),
    }));
    const cambios = propagarCambio(filasP, k, antes, despues);
    if (!cambios.length) return;
    setBorr((b) => aplicarPropagacion(b, c, cambios));
    const deshacer = () => {
      // (las que ya se han marcado como hechas no se tocan: lo guardado manda)
      const vivos = cambios.filter((x) => !hechasEj.current[x.numero]);
      setBorr((b) => deshacerPropagacion(b, c, vivos));
    };
    if (avisarCambio) avisarCambio(textoPropagacion(cambios.map((x) => x.numero)), deshacer);
    else aviso(textoPropagacion(cambios.map((x) => x.numero)), 'ok', { texto: 'Deshacer', fn: deshacer });
  }
  const conRpe = pideRpe(prescripcion);
  const conDiscos = tipoCarga(ej.nombre) === 'discos';
  // Sin carga pautada (a RPE): en cada serie, su peso de la última vez como referencia
  const conAnterior = prescripcion.carga_sugerida_kg == null;
  const tipoDe = (k) => (!top || k > e.series ? null : k === 1 ? 'top' : 'backoff');
  const kgBackoff = top ? propuesta(2, hechas)?.kg : null;
  const tempo = tempoDe(e);
  // v0.49: hecho del todo y cerrado, el ejercicio es una sola línea (nombre, lo hecho y el check); se abre al tocarlo
  // (con una serie añadida sin hacer, no está completo: ni se pliega ni se da por terminado)
  const completo = pautadasHechas(e, hechas) && filasHechas(e, extra, hechas);
  const nPautadas = seriesPautadasHechas(e, hechas);
  const plegado = !abierto && completo;
  // Las herramientas del ejercicio, en la hoja «Más» (fuera de la tarjeta, para que no estorben entre serie y serie)
  // v0.52.2: el descanso: el del coach se ve y no se cambia aquí (en el temporizador, sí, con ±15 s y ±1 min);
  // sin él, el que eliges tú para este ejercicio (o el de por defecto)
  const delCoach = descanso.origen === 'coach';
  const detalleDescanso = delCoach ? `${sobran ? 'El de tu plan' : 'Te lo ha puesto tu coach'}: ${textoDescanso(descanso.seg, { delCoach: true })}`
    : descanso.origen === 'propio' ? `Tuyo: ${textoDescanso(descanso.seg)}` : `Por defecto: ${textoDescanso(descanso.seg)}`;
  // (28/12/2026) en casa no hay ninguna máquina ocupada: solo «Hacerlo luego»
  const enCasaHoy = teclado?.lugar === 'casa', dejarlo = enCasaHoy ? 'Hacerlo luego' : 'Máquina ocupada · hacerlo luego';
  const herramientas = [
    // v0.64 (4): dejarlo para luego y cambiar el orden de lo que queda (solo hoy: la pauta de tu coach no cambia)
    luego && !completo && { id: 'luego', ico: 'reloj', texto: dejarlo, detalle: etiqueta ? 'La superserie entera pasa detrás de lo que te queda' : sobran ? 'Pasa detrás de lo que te queda' : 'Pasa detrás de lo que te queda; tu coach verá el orden en que lo hiciste' },
    ordenar && { id: 'orden', ico: 'ordenar', texto: 'Cambiar el orden', detalle: 'De lo que te queda de la sesión, solo hoy' },
    { id: 'cambiar', ico: 'intercambiar', texto: 'Cambiar', detalle: enCasaHoy ? 'Por una alternativa, si algo no te sienta bien' : 'Por una alternativa, si la máquina está ocupada o algo no te sienta bien' },
    { id: 'historial', ico: 'historial', texto: 'Historial', detalle: 'Tus series, gráficas y récords de este ejercicio' },
    { id: 'descanso', ico: 'reloj', texto: 'Descanso', detalle: detalleDescanso, fijo: delCoach },
    tempo && { id: 'tempo', ico: 'altavoz', texto: `Tempo ${tempo.texto}`, nombre: `Metrónomo de tempo ${tempo.texto}`, detalle: 'Metrónomo que marca la bajada, la pausa y la subida' },
    alli && camposDe(ej, alli.lista).length > 0 && { id: 'ajustes', ico: 'ajustes', texto: 'Tus ajustes', detalle: 'El asiento, el respaldo, la altura de la polea… Te salen cada vez' },
    !nota && !editandoNota && { id: 'nota', ico: 'chincheta', texto: 'Nota', detalle: 'Una nota fija para ti en este ejercicio' },
    conAproximacion && kgTrabajo > 0 && { id: 'aproximacion', ico: 'llama', texto: 'Aproximación', detalle: `Series de calentamiento hasta ${pesoTxt(kgTrabajo, 2)}` },
    (ej.instrucciones || ej.errores) && { id: 'tecnica', ico: 'biblioteca', texto: 'Técnica', detalle: 'Las claves y los errores comunes' },
    ej.video_url && (esYoutube(ej.video_url) ? { id: 'tutorial', ico: 'video', texto: 'Tutorial', detalle: 'El vídeo del ejercicio, en pequeño mientras sigues entrenando' } : { id: 'tutorial', ico: 'video', texto: 'Tutorial', detalle: 'El vídeo del ejercicio (se abre aparte)', href: ej.video_url }),
  ].filter(Boolean);
  const usar = (h) => {
    if (h.id === 'tempo') prepararAudio();
    if (h.id === 'tutorial' && !h.href) { setHoja(null); abrirMini({ url: ej.video_url, titulo: ej.nombre, notas: [ej.instrucciones, ej.errores].filter(Boolean).join('\n') }); return; }
    if (h.id === 'nota') { setHoja(null); setEditandoNota(true); return; }
    if (h.id === 'luego') { setHoja(null); luego?.(); return; }
    if (h.id === 'orden') { setHoja(null); ordenar?.(); return; }
    // v0.52: el nombre y el pictograma del ejercicio pasan a la cabecera de su ficha (elemento compartido)
    // (si la cabecera de la tarjeta se ha quedado fuera de la pantalla, el nombre sale del título de la hoja «Más»)
    if (h.id === 'historial') {
      const cab = document.querySelector(`[data-se="${e.id}"] .ejercicio-cab`);
      const aLaVista = (el) => !!el && seVe(el.getBoundingClientRect(), innerWidth, innerHeight);
      const nombre = cab?.querySelector('.nombre');
      const tituloMas = [...document.querySelectorAll('.hoja-dialogo .hoja-cab h2')].pop();
      conTransicion(() => setHoja('historial'), 'morph', [
        { nombre: 'vt-ej-nombre', desde: aLaVista(nombre) ? nombre : tituloMas, hasta: '.ficha-ejercicio .hoja-cab h2' },
        // (v0.127) con la imagen del ejercicio, la miniatura de la tarjeta crece hasta la figura de la ficha; sin ella, el pictograma
        cab?.querySelector('img.miniatura-ej')
          ? { nombre: 'vt-ej-picto', desde: cab.querySelector('img.miniatura-ej'), hasta: '.ficha-ejercicio .ficha-ej-foto-btn img' }
          : { nombre: 'vt-ej-picto', desde: cab?.querySelector('.picto'), hasta: '.ficha-ejercicio .ficha-ej-cab .picto' },
      ]);
      return;
    }
    setHoja(h.id);
  };

  return (
    <article id={`ej-${e.id}`} class={`ejercicio ${plegado ? 'plegado' : ''} ${siguiente ? 'en-curso' : ''} ${recienHecho ? 'recien-hecho' : ''}`} data-se={e.id} aria-label={etiqueta ? `${etiqueta}: ${ej.nombre}` : ej.nombre}>
      <button class="ejercicio-cab" onClick={alternar} aria-expanded={abierto ? 'true' : 'false'}>
        {/* v0.50: el pictograma de su patrón de movimiento, con el disco de la prioridad en la esquina */}
        <span class="ej-marca"><Imagen id={imagenEjercicio(ej)} clase="miniatura-ej ej-mini" tamanos="48px" alternativa={<PictoEjercicio ejercicio={ej} />} /><Disco prioridad={e.prioridad} titulo={NOMBRE_PRIORIDAD[e.prioridad]} /></span>
        <span>
          <span class="nombre">{etiqueta && <span class="ss-etq">{etiqueta}</span>}{ej.nombre}</span>
          {plegado && <span class="resumen-ej num">{resumenSeries(Object.keys(hechas).map(Number).sort((a, b) => a - b).map((k) => hechas[k]))}</span>}
          {!plegado && actual && <span class="cambiado">{lugar ? `Por tu material ${lugar === 'viaje' ? 'de viaje' : 'de casa'}: en lugar de` : 'En lugar de'} {e.ejercicio.nombre}</span>}
          {!plegado && sinMaterial && <span class="video-aviso pendiente"><Icono n="alerta" />Sin alternativa con tu material {sinMaterial === 'viaje' ? 'de viaje' : 'de casa'}</span>}
          {!plegado && e.variante && <span class="variante">{e.variante}</span>}
          {!plegado && e.tempo && tempo && <span class="variante variante-tempo">Tempo {tempo.texto}</span>}
          {!plegado && <span class="pauta">
            <span class="num">{pa.series}</span>
            {pa.detalle && <span>serie a serie</span>}
            {pa.esfuerzo && <span {...explica}>{pa.esfuerzo}</span>}
            {pa.carga && !actual && <span class="num">{pa.carga}</span>}
            {/* (17/12/2026, «que sepa siempre qué hace», 11) en FBE Esencial, sin «(tuyo)», que no se entendía: solo si lo ha cambiado él */}
            {descanso.seg && !etiqueta && <span class="pauta-descanso">descanso {mmss(descanso.seg)}{delCoach ? '' : sobran ? (descanso.origen === 'propio' ? ' (el que elegiste)' : '') : ' (tuyo)'}</span>}
          </span>}
          {videosPendientes > 0
            ? <span class="video-aviso pendiente"><Icono n="reloj" />{videosPendientes === 1 ? 'Vídeo guardado en el móvil, sin enviar' : `${videosPendientes} vídeos guardados en el móvil, sin enviar`}</span>
            : videos > 0 && <span class="video-aviso"><Icono n="hecho" />{videos === 1 ? 'Vídeo enviado' : `${videos} vídeos enviados`}</span>}
        </span>
        <span class={`progreso-series ${completo ? 'hecho' : ''}`} style={{ '--f': Math.min(1, nPautadas / (e.series || 1)) }}>{completo ? <Icono n="hecho" width="22" height="22" titulo="Hecho" /> : `${nPautadas}/${e.series}`}</span>
      </button>
      {abierto && (
        <div class="ejercicio-cuerpo">
          {siguiente && !ultimas && !Object.keys(hechas).length && <AntesDeEmpezar ej={ej} alVerFicha={() => setHoja('ficha-tecnica')} />}
          {/* (personalización 2, tanda 4) la primera vez con este ejercicio: el mensaje de su coach, si lo ha escrito */}
          {!ultimas && !Object.keys(hechas).length && <MensajeCoach momento="primera_vez" ejercicio={ej.nombre} clase="primera-vez-coach" />}
          {/* (a medida, 080) lo que su coach le dejó escrito para este ejercicio (antes de empezarlo) */}
          {sesionId && !Object.keys(hechas).length && <FraseAMedida momento="ejercicio" ejercicio={ej.nombre} clave={`sesion:${sesionId}`} clase="a-medida-ejercicio" />}
          <RecuerdaEjercicio recordatorios={recordatorios} />
          <AvisoZona aviso={avisoZona} />
          {/* (música 3) antes de la serie grande: su canción de récord, a un toque */}
          {siguiente && e.prioridad === 'alta' && !Object.keys(hechas).length && <PonTuCancion sesionId={sesionId} />}
          {/* (música 3, tanda 2) en el último ejercicio, a una serie del final: su himno de la última serie */}
          {esUltimo && Object.keys(hechas).length > 0 && Object.keys(hechas).length === e.series - 1 && <PonTuCancion sesionId={sesionId} himno="ultima" />}
          {alli && <AjustesPuestos valor={alli.de(ej.id)} sitio={alli.sitio} alAbrir={() => setHoja('ajustes')} />}
          <NotaFijada nota={nota} alGuardar={guardarNota} editando={editandoNota} alEditar={setEditandoNota} />
          {/* (alta, 42) FBE Esencial: la primera vez, sin kilos pautados, «¿Qué peso pongo?» (el texto de la guía) */}
          {/* (capítulo de carga y repeticiones, punto 6) el primer día con este ejercicio (las dos apps) */}
          {!propio && !porTiempo && e.carga_sugerida_kg == null && !ultimas && !Object.keys(hechas).length && !completo && (sobran ? <PrimerDia texto={TEXTO_PRIMER_DIA} /> : <p class="peq secundario fb10-primer" data-primer-dia="">{/* (belleza 10.9) en su tarjeta con el disco */}<Icono n="disco" width="18" height="18" style={{ color: 'var(--morado)' }} /><span>{TEXTO_PRIMER_DIA}</span></p>)}
          {sobran && !propio && !porTiempo && e.carga_sugerida_kg == null && !ultimas && !completo && <QuePesoPongo rir={e.rir_objetivo} ejercicioId={ej?.id || null} nombre={ej?.nombre || ''} />}
          {/* (17/12/2026, «que sepa siempre qué hace», 7 y 14) con el descanso de la tarjeta y sus herramientas («Cambiar») */}
          {sobran && !propio && sesionId && !completo && <AyudaEjercicio pauta={e} sesionId={sesionId} alHoja={setHoja} descansoSeg={descanso.seg || null} porTiempo={!!porTiempo} />}
          {referencia && !completo && <TarjetaReferencia r={referencia} alAceptar={alReferencia.aceptar} alRechazar={alReferencia.rechazar} />}
          {/* (3/12/2026, capítulo de sobrecarga progresiva) antes de su primera serie, como mucho una línea: que hoy sube de
              peso, o cómo hacer cada repetición */}
          {sesionId && !Object.keys(hechas).length && !completo && !(referencia && referencia.fase === 'propuesta') && <PistaProgresar ej={ej} pauta={e} kgHoy={actual ? null : (kgTrabajo ?? e.carga_sugerida_kg)} ultimas={ultimas} sesionId={sesionId} />}
          {lugar && <p class="cambio-lugar"><span>Cambiado por tu material. Lo que apuntes queda como {ej.nombre}.</span><button class="btn-texto" onClick={deshacerLugar}><Icono n="reiniciar" /> Deshacer</button></p>}
          {sinMaterial && <p class="cambio-lugar"><span>{sobran ? 'No hay una alternativa marcada que puedas hacer con tu material. Hazlo como puedas o cámbialo tú.' : 'Tu coach no ha marcado una alternativa que puedas hacer con tu material. Hazlo como puedas, cámbialo tú o coméntaselo.'}</span></p>}
          {coach?.lista?.length > 0 && <LoQueTeDijo coach={coach} nombre={ej.nombre} />}
          {/* (2/1/2027, 165) si hoy merece la pena grabarlo o ya lo hace bien (hasta que manda el vídeo) */}
          {grabar && !completo && !(videos + videosPendientes) && <p class={`fila peq que-grabar ${grabar.toca ? '' : 'secundario'}`}><Icono n={grabar.toca ? 'video' : 'hecho'} /><span>{grabar.texto}</span></p>}
          {(e.notas_coach || e.prioridad === 'muy_baja' || planchaConPeso || tecnicas.length > 0) && (
            <div class="ejercicio-extra">
              {e.notas_coach && <p><strong>Nota: </strong><TextoConEnlaces texto={e.notas_coach} como="span" /></p>}
              {tecnicas.length > 0 && (
                <p class="fila-envolver tec-fila">
                  {tecnicas.map((t) => (
                    <button key={t.id} type="button" class="chip tec-chip" data-tec={t.id} onClick={() => setFichaTec(t)} aria-label={`${t.ultima ? `Última serie: ${t.nombre.toLocaleLowerCase('es')}` : t.nombre}: qué es`}>
                      {/* (5/12/2026, belleza 12.5) el rayo de la técnica: el icono «info» no existe y no se veía nada */}
                      <Icono n="rayo" width={14} height={14} />{t.ultima ? `Última serie: ${t.nombre.toLocaleLowerCase('es')}` : t.nombre}
                    </button>
                  ))}
                </p>
              )}
              {tecHoyNo && <p class="fb12-hoyno" data-tecnica-hoy-no>{LINEA_SIN_TECNICA}</p>}
              {tecGuia && <p role="status" class="fb12-guia" data-tec={tecUltima.id} data-tecnica-guia><strong>{tecGuia}</strong></p>}
              {/* (4/12/2026, capítulo de técnicas avanzadas, puntos 6 y 7) el reloj de la pausa y «¿Cuántas de más?» (con la 125) */}
              {tecGuia && SE_APUNTA.includes(tecUltima.id) && <TecnicaMas tecnica={tecUltima.id} pautaId={e.id} numero={e.series} serie={hechas[e.series]} />}
              {planchaConPeso && <p><strong>Con peso: </strong>un disco en la parte alta de la espalda (que te lo coloque alguien) o un chaleco con lastre. Si no puedes, hazla más difícil, con los codos más adelantados o un pie en el aire, y apunta 0 kg.</p>}
              {e.prioridad === 'muy_baja' && <p>Si vas justo de tiempo, este es el que puedes saltarte.</p>}
            </div>
          )}
          {ultimas && (
            <p class="ultima-vez">
              La última vez ({fmtCorta(ultimas.fecha)}):{' '}
              {ultimas.series.map((s, i) => <span key={i}>{i ? ', ' : ''}<span class="uv-serie"><span class="num">{textoSerie({ ...s, rpe: null })}</span>{s.rpe ? <span class="fb7-uv-rpe" style={{ '--esf': 'var(--esf-' + Math.min(10, Math.max(6, Math.floor(Number(s.rpe)))) + ')' }}>{`\u00a0@${num(s.rpe)}`}</span> : ''}{masDe(s) ? ` (${masDe(s)})` : ''}</span></span>)}
            </p>
          )}
          {/* (vista 264) y, junto a ella, tu línea: tus últimas seis veces (1RM estimado) */}
          {ultimas && <LineaEjercicio ejercicioId={ej.id} />}
          {/* (personalización 2, tanda 3) lo de la última vez contado como persona y el descanso que de verdad hizo */}
          {ultimas && <FraseUltimaVez ultimas={ultimas} />}
          {haceAno && <HaceUnAno ultimas={haceAno} />}
          {ultimas && !completo && elegirDescanso && !etiqueta && <CostumbreDescanso ej={ej} ultimas={ultimas} descanso={descanso} elegir={elegirDescanso} />}
          {/* Se queda hasta acabar el ejercicio: si desapareciera tras la primera serie, las filas subirían bajo el dedo */}
          {sugerencia && n < e.series && <p class={`sugerencia ${sugerencia.tipo}`}><Icono n={sugerencia.tipo === 'mantener' ? 'reiniciar' : 'arriba'} />{sugerencia.texto}</p>}
          {/* v0.63 (3): la primera vez, en el móvil (con el dedo), cómo marcar sin apuntar y cómo abrir el teclado */}
          {siguiente && !completo && tactil() && pistaDeslizar && <Pista id="deslizar-serie" icono="hecho">Desliza una serie a la derecha para marcarla como hecha.</Pista>}
          <div class="series-cab zd-cab" aria-hidden="true"><span>Serie</span><span>{enLibras() ? 'Lb' : 'Kg'}</span><span>{porTiempo ? 'Seg' : 'Reps'}</span><span>Esfuerzo</span><span /></div>
          {Array.from({ length: filas }, (_, i) => i + 1).map((k) => {
            const prop = enV(propuesta(k, hechas));
            // (belleza 312) la que toca, si con lo que lleva puesto sería récord: con su filo dorado antes de hacerla
            const bk = borr[k] || VACIA;
            const alcance = k === siguiente && !hechas[k] && !!seriaRecord?.(k, { kg: bk.kg !== '' && bk.kg != null ? bk.kg : prop?.kg, reps: bk.reps !== '' && bk.reps != null ? bk.reps : prop?.reps, rpe: bk.rpe });
            return (
              <Fragment key={k}>
                <FilaSerie numero={k} hecha={enV(hechas[k])} propuesta={prop} activa={k === activa} siguiente={k === siguiente} barra={barra} record={hechas[k] ? records[`${e.id}-${k}`] : null}
                  alcance={alcance} ultimaSesion={k === ultimaDeSesion && !hechas[k]} nueva={nacida.current.k === k && Date.now() - nacida.current.t < 700}
                  anterior={conAnterior ? (enLibras() ? vista(pesoAnterior(ultimas, k)) : pesoAnterior(ultimas, k)) : null}
                  ultima={serieDeAntes(ultimas, k)}
                  pendiente={enCola[`${e.id}-${k}`]} nombre={ej.nombre} tipo={tipoDe(k)}
                  guardar={(v) => guardar(k, v)} quitar={() => quitar(k)}
                  valores={borr[k] || VACIA} cambiar={(c, t) => cambiarBorr(k, c, t)} alComprometer={comprometer}
                  teclado={teclado} conRpe={conRpe || prop?.rpe != null} objetivoEsfuerzo={pa.esfuerzo} conDiscos={conDiscos} sobran={sobran} porTiempo={porTiempo} zona={zonaReps(e, prop)}
                  paso={pasoPeso({ nombre: ej.nombre, valor: aNum((borr[k] || VACIA).kg) ?? prop?.kg ?? null, discoMinimo: teclado?.discoMinimo })} />
                {/* (ajuste en vivo) la serie que toca, corregida porque la anterior se fue del RPE pautado */}
                {prop?.ajuste && k === activa && !hechas[k] && (() => {
                  // (si ya hay kilos escritos en esa serie, p. ej. pasados desde la primera, se ofrece usar los ajustados)
                  const escrito = aNum((borr[k] || VACIA).kg);
                  const otro = escrito != null && Math.abs(escrito - Number(prop.kg)) > 1e-9;
                  return (
                    <p class="backoff-nota ajuste-nota fb10-ajuste" data-sentido={prop.ajuste.sentido} role="status">
                      <Icono n={prop.ajuste.sentido === 'bajar' ? 'abajo' : 'arriba'} />
                      {/* (belleza 10.2) los kilos nuevos, en negrita (mismo texto) */}
                      <span>{(() => { const kgT = pesoTxt(propuesta(k, hechas)?.kg ?? prop.ajuste.kg, 2); const t = textoAjuste(prop.ajuste, kgT); const i = kgT ? t.indexOf(kgT) : -1; return i < 0 ? t : <>{t.slice(0, i)}<strong>{kgT}</strong>{t.slice(i + kgT.length)}</>; })()}.</span>
                      {otro && <button type="button" class="btn btn-peq" onClick={() => cambiarBorr(k, 'kg', fmtV(prop.kg, 2))}>Usar {fmtV(prop.kg, 2)}</button>}
                    </p>
                  );
                })()}
                {k === 1 && top && n < e.series && (
                  <p class="backoff-nota">
                    <Icono n="abajo" />
                    {hechas[1]
                      ? <span>Back-off: un {num(e.backoff_pct)} % menos que tu top, <strong class="num">{pesoTxt(kgBackoff, 2)}</strong>.</span>
                      : <span>Las back-off se calculan con lo que hagas en la top ({num(e.backoff_pct)} % menos).</span>}
                  </p>
                )}
              </Fragment>
            );
          })}
          <div class="series-acciones">
            {luego && !completo && <button class="btn-texto btn-luego" onClick={luego} aria-label={`${dejarlo}: ${etiqueta ? 'la superserie' : ej.nombre}`}><Icono n="reloj" /> {enCasaHoy ? dejarlo : <>Máquina ocupada{'\u00a0'}· hacerlo luego</>}</button>}
            <button class="btn-texto" onClick={() => { nacida.current = { k: filas + 1, t: Date.now() }; setExtra(filas - e.series + 1); }}><Icono n="mas" /> Añadir serie</button>
            {quitable && <button class="btn-texto btn-quitar-serie" onClick={() => { setExtra(Math.max(0, quitable - 1 - e.series)); setBorr((b) => { const n = { ...b }; delete n[quitable]; return n; }); }} aria-label={`Quitar la serie ${quitable}, la añadida`}><Icono n="menos" /> Quitar serie {quitable}</button>}
            {/* (IA del iPhone) dicha en voz alta, se rellena la serie que toca (no se marca sola) */}
            {activa && !completo && <DictarSerie numero={activa} porTiempo={porTiempo} libras={enLibras()} quedan={Array.from({ length: filas }, (_, i) => i + 1).filter((k) => k >= activa && !hechas[k]).length} alEntenderVarias={(lista) => {
              // (21/12/2026) varias seguidas: se rellenan las que quedan, en orden (no se marca ninguna)
              const libres = Array.from({ length: filas }, (_, i) => i + 1).filter((k) => k >= activa && !hechas[k]);
              const pone = lista.slice(0, libres.length);
              pone.forEach((r, i) => {
                if (r.kg != null) cambiarBorr(libres[i], 'kg', fmtV(r.kg, 2));
                cambiarBorr(libres[i], 'reps', String(r.reps));
                if (r.rpe != null) cambiarBorr(libres[i], 'rpe', r.rpe);
              });
              const dichas = pone.map((r) => (r.kg != null ? `${r.reps} × ${num(r.kg, 2)}` : `${r.reps}${porTiempo ? ' s' : ''}`)).join(', ');
              aviso(`${pone.length} series rellenadas: ${dichas}.${lista.length > libres.length ? ` Has dicho ${lista.length} y ${libres.length === 1 ? 'queda 1' : `quedan ${libres.length}`}.` : ''} Revísalas y márcalas al hacerlas`);
            }} alEntender={(r) => {
              if (r.kg != null) cambiarBorr(activa, 'kg', fmtV(r.kg, 2));
              if (r.reps != null) cambiarBorr(activa, 'reps', String(r.reps));
              if (r.rpe != null) cambiarBorr(activa, 'rpe', r.rpe);
              const partes = [r.reps != null ? (porTiempo ? `${r.reps} s` : `${r.reps} rep.`) : null, r.kg != null ? `${num(r.kg, 2)} ${enLibras() ? 'lb' : 'kg'}` : null, r.rpe != null ? `esfuerzo ${num(r.rpe)}` : null].filter(Boolean);
              aviso(`Serie ${activa}: ${partes.join(', ')}. Revísala y márcala como hecha`);
            }} />}
          </div>
          {/* (3/12/2026, capítulo de selección) FBE Esencial: al acabarlo, una vez, «¿Qué tal este ejercicio?» (si no es básico) */}
          {completo && <QueTal e={e} ej={ej} sesionId={sesionId} />}
          <div class="acciones-ej">
            {!propio && !sobran && <SubirArchivo atletaId={atleta.id} sesionEjercicioId={e.id} ejercicioId={ej.id} titulo={`Vídeo: ${ej.nombre}`} etiqueta={videos + videosPendientes > 0 ? 'Enviar otro vídeo' : undefined} alSubir={alSubirVideo}
              alContar={porTiempo ? null : (n) => { if (!activa || completo) return; cambiarBorr(activa, 'reps', String(n)); aviso(`Serie ${activa}: ${n} ${n === 1 ? 'repetición contada' : 'repeticiones contadas'} por la cámara. Revísala y márcala como hecha`); }}
              ejercicio={ej} series={Array.from({ length: filas }, (_, i) => i + 1).map((k) => ({ numero: k, texto: hechas[k] ? textoSerieVideo(hechas[k]) : null, rpe: hechas[k]?.rpe != null && Number(hechas[k].rpe) > 0 ? Number(hechas[k].rpe) : null }))}
              serieInicial={Math.max(0, ...Object.keys(hechas).map(Number).filter((k) => hechas[k])) || null} />}
            <BotonModelo ejercicio={ej} modelos={modelos} clase="btn-texto" />
            <button class="btn-texto btn-mas" onClick={() => setHoja('mas')} aria-haspopup="dialog" aria-label={`Más herramientas de ${ej.nombre}`}><Icono n="opciones" /> Más</button>
          </div>
        </div>
      )}
      {hoja === 'mas' && (
        <Hoja titulo={ej.nombre} alCerrar={() => setHoja(null)}>
          {/* (5/12/2026, belleza 10.13 y 10.14) el rango y el descanso, cada uno en su tarjeta con su icono */}
          {porQue && <p class="peq secundario fb10-porque" data-porque-rango><Icono n="regla" /><span>{porQue}{e.reps_min != null && e.reps_max != null && Number(e.reps_max) <= 20 && <span class="fb10-regla" aria-hidden="true" style={{ '--a': (Math.max(0, Number(e.reps_min) - 1) * 5) + '%', '--b': (Number(e.reps_max) * 5) + '%' }} />}</span></p>}
          {porQueD && <p class="peq secundario fb10-porque" data-porque-descanso><Icono n="reloj" /><span>{porQueD}</span></p>}
          <ul class="lista hoja-acciones">
            {herramientas.map((h) => (
              <li key={h.id} data-h={h.id}>
                {h.fijo ? (
                  <div class="accion-fila accion-fija">
                    <span class="ico"><Icono n={h.ico} /></span>
                    <span class="pila-xs"><strong>{h.texto}</strong><span class="peq secundario">{h.detalle}</span><span class="peq terciario">En el descanso puedes alargarlo o acortarlo con ±15 s y ±1 min.</span></span>
                    <span />
                  </div>
                ) : h.href
                  ? <a class="accion-fila" href={h.href} target="_blank" rel="noopener" onClick={() => setHoja(null)}><span class="ico"><Icono n={h.ico} /></span><span class="pila-xs"><strong>{h.texto}</strong><span class="peq secundario">{h.detalle}</span></span><Icono n="enlace" class="cola" /></a>
                  // (tanda del fin de semana, accesibilidad, axe 4.14) su nombre es el de siempre y la explicación se dibuja
                  // desde data-t (estilos: .acc-det), así lo que se ve dentro del nombre es solo lo de arriba y la sigue leyendo como descripción
                  : <button class="accion-fila" aria-label={h.nombre || h.texto} aria-describedby={`acc-${e.id}-${h.id}`} onClick={() => usar(h)}><span class="ico"><Icono n={h.ico} /></span><span class="pila-xs"><strong>{h.texto}</strong>{' '}<span class="peq secundario acc-det" id={`acc-${e.id}-${h.id}`} data-t={h.detalle} /></span><Icono n="derecha" class="cola" /></button>}
              </li>
            ))}
          </ul>
        </Hoja>
      )}
      {hoja === 'ajustes' && alli && <HojaAjustes ejercicio={ej} lista={alli.lista} valor={alli.de(ej.id)} sitio={alli.sitio} nota={nota?.texto || null} alGuardar={(d) => alli.guardar(ej.id, d)} alCerrar={() => setHoja(null)} />}
      {hoja === 'tecnica' && <Tecnica ej={ej} alCerrar={() => setHoja(null)} />}
      {fichaTec && (
        <Hoja titulo={fichaTec.nombre} alCerrar={() => setFichaTec(null)}>
          <div class="pila tec-ficha" data-tec={fichaTec.id}>
            {/* (5/12/2026, belleza 12.1 y 12.2) la imagen en franja panorámica (antes, tan alta que el texto quedaba fuera de la
                pantalla) y «Solo en la última serie», como chip con su icono */}
            {hayImagen(fichaTec.imagen) && <span class="fb12-img"><Imagen id={fichaTec.imagen} clase="tec-img" tamanos="(min-width: 720px) 640px, 100vw" /></span>}
            {fichaTec.ultima && <p class="peq secundario fb12-ultima"><Icono n="diana" />{LINEA_ULTIMA}</p>}
            <p>{fichaTec.texto}</p>
          </div>
        </Hoja>
      )}
      {hoja === 'descanso' && <ElegirDescanso nombre={ej.nombre} propio={descansoPropio} defecto={descansoDefecto} porque={porQueD}
        alElegir={(seg) => { elegirDescanso(seg); setHoja(null); }} alCerrar={() => setHoja(null)} />}
      {hoja === 'cambiar' && <Cambiar e={e} actual={ej} sesionId={sesionId} alli={alli} alCerrar={() => setHoja(null)} alElegir={(x, o) => { cambiar(x, o); setHoja(null); }} />}
      {hoja === 'historial' && <HistorialEjercicio atletaId={atleta.id} ejercicio={ej} inicial="historial" alCerrar={() => setHoja(null)} />}
      {/* (3/12/2026, técnica 1) desde «Es nuevo para ti»: su ficha, en «Técnica» */}
      {hoja === 'ficha-tecnica' && <HistorialEjercicio atletaId={atleta.id} ejercicio={ej} inicial="tecnica" alCerrar={() => setHoja(null)} />}
      {hoja === 'tempo' && <Metronomo tempo={tempo} nombre={ej.nombre} reps={e.reps_max ?? e.reps_min ?? 8} alCerrar={() => setHoja(null)} />}
      {hoja === 'aproximacion' && <Aproximacion nombre={ej.nombre} kg={kgTrabajo} reps={e.reps_max ?? e.reps_min ?? 5} conBarra={barra} delEjercicio={teclado.barraDe(ej.nombre)} alCerrar={() => setHoja(null)} />}
    </article>
  );
}

const VACIA = { kg: '', reps: '', rpe: '' };
const tactil = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const aNum = (t) => { const x = String(t ?? '').replace(',', '.').trim(); return x === '' || !Number.isFinite(Number(x)) ? null : Number(x); };

// «Lo que te dijo tu coach» (v0.48): sus últimos comentarios de este ejercicio (en tus vídeos o en sesiones
// anteriores en que lo nombró)
// (YouTube) El vídeo de la sesión: plegado en una fila hasta que se toca; al acabarlo (o verlo casi entero), «Hecho».
// Lo hecho sale de lo visto (videos_vistos), así se ve igual en otro móvil y lo ve el coach.
function VideoDeSesion({ sesion }) {
  const { api, atleta } = useApp();
  const v = videoDe(sesion.video_url);
  const vistos = useCarga(() => (atleta?.id ? api.videosVistos(atleta.id) : Promise.resolve([])), [atleta?.id, sesion.id]);
  const [abierto, setAbierto] = useState(false);
  const [hecho, setHecho] = useState(false);
  if (!v) return null;
  const visto = hecho || (vistos.datos || []).some((x) => x.video === v.id && x.completo);
  const titulo = sesion.video_titulo || 'Sigue este vídeo';
  return (
    <section class={`panel panel-pad pila-s video-sesion ${visto ? 'hecho' : ''}`} aria-labelledby={`video-sesion-${sesion.id}`}>
      <button type="button" class="separa video-sesion-cab" aria-expanded={abierto ? 'true' : 'false'} onClick={() => setAbierto(!abierto)}>
        <span class="pila-xs"><span class="mini terciario">{esPorSuCuenta(atleta) ? 'El vídeo de esta sesión' : 'Tu coach te pone este vídeo'}</span><strong id={`video-sesion-${sesion.id}`}>{titulo}</strong></span>
        {visto ? <span class="chip ok"><Icono n="hecho" />Hecho</span> : <Icono n={abierto ? 'arriba' : 'play'} />}
      </button>
      {abierto && <VideoYoutube url={sesion.video_url} titulo={`${sesion.nombre}: ${titulo}`} abierto alTerminar={() => setHecho(true)} />}
    </section>
  );
}

function LoQueTeDijo({ coach, nombre }) {
  const [abierto, setAbierto] = useState(false);
  const [x, ...resto] = coach.lista;
  const corto = (t) => (t.length > 140 ? `${t.slice(0, 138)}…` : t);
  return (
    <div class="dijo-coach">
      <span class="mini dijo-coach-cab"><Icono n="mensaje" /> Lo que te dijo tu coach <span class="terciario">· {x.donde}, {fmtCorta(x.fecha)}</span></span>
      <p class="peq">«{corto(x.texto)}»</p>
      {(resto.length > 0 || x.texto.length > 140 || coach.total > coach.lista.length) && <button class="btn-texto mini" onClick={() => setAbierto(true)}>Ver {coach.total > 1 ? `lo que te ha dicho (${coach.total})` : 'entero'}</button>}
      {abierto && (
        <Hoja titulo={`Tu coach sobre ${nombre}`} alCerrar={() => setAbierto(false)}>
          <ul class="lista">
            {coach.lista.map((c, i) => <li key={i} class="panel-pad pila-xs"><span class="mini terciario">{c.donde}, {fmtCorta(c.fecha)}</span><TextoConEnlaces texto={c.texto} clase="peq" /></li>)}
          </ul>
          {coach.total > coach.lista.length && <p class="mini terciario">Y {coach.total - coach.lista.length} más en tus mensajes.</p>}
        </Hoja>
      )}
    </div>
  );
}

function Tecnica({ ej, alCerrar }) {
  const { atleta } = useApp();
  return (
    <Hoja titulo={ej.nombre} alCerrar={alCerrar}>
      <div class="pila">
        {ej.rango_reps && <p class="peq"><span class="terciario">Rango recomendado: </span>{ej.rango_reps}</p>}
        <MaterialEjercicio ejercicio={ej} atletaId={atleta.id} />
        {ej.instrucciones && <section class="pila-s"><h3 class="peq">Claves</h3>{ej.instrucciones.split(/\n{2,}/).map((p, i) => <p key={i} class="secundario" style="white-space:pre-line">{p}</p>)}</section>}
        {ej.errores && <section class="pila-s"><h3 class="peq">Errores comunes</h3>{ej.errores.split(/\n{2,}/).map((p, i) => <p key={i} class="secundario" style="white-space:pre-line">{p}</p>)}</section>}
        {ej.video_url && (esYoutube(ej.video_url) ? (
          <>
            <VideoYoutube url={ej.video_url} titulo={`Técnica: ${ej.nombre}`} notas={[ej.instrucciones, ej.errores].filter(Boolean).join('\n')} />
            <button class="btn btn-ancho" onClick={() => { alCerrar(); abrirMini({ url: ej.video_url, titulo: ej.nombre, notas: [ej.instrucciones, ej.errores].filter(Boolean).join('\n') }); }}><Icono n="video" /> Verlo en pequeño mientras entrenas</button>
          </>
        ) : <a class="btn btn-ancho" href={ej.video_url} target="_blank" rel="noopener"><Icono n="video" /> Ver el vídeo</a>)}
      </div>
    </Hoja>
  );
}

// Cambiar el ejercicio por una alternativa equivalente (las que marca el coach en la biblioteca)
// v0.52.2: el descanso de un ejercicio en el que el coach no ha puesto uno (se guarda en este móvil, para ese
// ejercicio en todas las sesiones). Elegir uno lo guarda y cierra, como «Cambiar».
function ElegirDescanso({ nombre, propio, defecto, porque = null, alElegir, alCerrar }) {
  const { atleta } = useApp();
  const tuyo = DESCANSOS_ATLETA.includes(propio) ? propio : null;
  const Opcion = ({ valor, texto, nota = null }) => {
    const elegida = valor === tuyo;
    return (
      <button type="button" class={elegida ? 'elegida' : ''} data-op={valor === null ? 'defecto' : !valor ? 'sin' : undefined} aria-pressed={elegida ? 'true' : 'false'} onClick={() => alElegir(valor)}>
        <span class="separa"><span style="font-weight:600">{texto}</span>{elegida && <Icono n="hecho" />}</span>
        {nota && <span class="mini terciario">{nota}</span>}
      </button>
    );
  };
  return (
    <Hoja titulo="Descanso" alCerrar={alCerrar}>
      <Imagen id="descanso" clase="franja-ilu franja-hoja franja-descanso" tamanos="(min-width: 640px) 560px, 92vw" />
      <p class="peq secundario">{esPorSuCuenta(atleta) ? `${nombre} no lleva descanso pautado.` : `Tu coach no te ha puesto descanso en ${nombre}.`} El que elijas arranca solo al marcar cada serie, en todas tus sesiones, y se guarda en este móvil.</p>
      {porque && <p class="peq secundario fb10-porque" data-porque-descanso><Icono n="reloj" /><span>{porque}</span></p>}
      {/* (5/12/2026, belleza 11.1 a 11.5) las opciones como teclas en dos columnas; la de por defecto y «sin descanso», a lo ancho */}
      <div class="lista-elegir lista-descansos fb11-desc" role="group" aria-label={`Descanso de ${nombre}`}>
        <Opcion valor={null} texto="Usar el de por defecto" nota={<>{/* (belleza 11.2) el tiempo, en negrita (mismo texto) */}Ahora, <b>{textoDescanso(defecto)}</b>. Se cambia en Perfil, en «Sonido y vibración».</>} />
        {DESCANSOS_ATLETA.map((s) => <Opcion key={s} valor={s} texto={s ? mmss(s) : 'Sin descanso automático'} />)}
      </div>
    </Hoja>
  );
}

function Cambiar({ e, actual, sesionId = null, alli = null, alCerrar, alElegir: elegir }) {
  const { api, atleta, aviso } = useApp();
  const elegidaAntes = useAlternativaElegida(e.ejercicio.id);
  // (FBE Esencial, 094) «En mi gimnasio no está»: la alternativa para siempre (sus sesiones sin hacer y las semanas que le
  // prepare la app). Esta sesión la cambia la app como siempre. Si lo que tiene pautado ya es la alternativa de otro, puede
  // volver a ese otro.
  const suyo = esPorSuCuenta(atleta);
  const [siempre, setSiempre] = useState(false);
  const guia = suyo ? Object.entries(atleta?.esencial_alternativas || {}).find(([, alt]) => alt === e.ejercicio.id)?.[0] || null : null;
  const deGuia = useCarga(() => (guia ? api.ejerciciosPorIds([guia]).then((l) => l[0] || null).catch(() => null) : Promise.resolve(null)), [guia]);
  const paraSiempre = async (x, volver = false) => {
    try {
      await api.esencialAlternativa(e.ejercicio.id, volver ? null : x.id, { excepto: sesionId });
      aviso(volver ? `Vuelves a ${x.nombre} en tus próximas sesiones` : `Hecho: tus próximas sesiones ya llevan ${x.nombre}`);
      return true;
    } catch (err) { aviso(err.message, 'error'); return false; }
  };
  const alElegir = async (x) => {
    const fijo = suyo && siempre && x && x.id !== e.ejercicio.id && !x.por_tiempo && e.alternativas.some((a) => a.id === x.id);
    if (fijo && !(await paraSiempre(x))) return;
    apuntarAlternativa(atleta?.id, e.ejercicio.id, x?.id); elegir(x, { siempre: !!fijo });
    // (17/12/2026, «que sepa siempre qué hace», 15) FBE Esencial: qué cambia y desde cuándo, con «Deshacer» (para siempre ya lo dice el aviso de arriba)
    if (suyo && !fijo && x && x.id !== actual.id) aviso(textoCambio('ejercicio', { de: actual.nombre, a: x.nombre, desde: 'hoy' }), 'ok', { texto: 'Deshacer', fn: () => { apuntarAlternativa(atleta?.id, e.ejercicio.id, actual.id); elegir(actual, { siempre: false }); } });
  };
  const [otros, setOtros] = useState(false);
  const biblioteca = useCarga(() => (otros ? api.biblioteca() : Promise.resolve([])), [otros]);
  const principal = e.ejercicio.grupos_musculares?.[0];
  // (perfil, tanda 4) los que prefiere evitar no salen entre las alternativas (se dice cuántos y cuáles)
  const evitados = mapaEvitados(usePersonal().datos);
  // (3/12/2026, capítulo de selección) las del mismo movimiento primero; la que eligió otras veces, delante de todo
  const alternativas = apartarEvitados(ordenarAlternativas(porMovimiento(e.ejercicio, e.alternativas), elegidaAntes), evitados);
  const delGrupo = apartarEvitados((biblioteca.datos || []).filter((x) => x.activo !== false && x.grupos_musculares?.[0] === principal && x.id !== e.ejercicio.id && !e.alternativas.some((a) => a.id === x.id)), evitados).quedan;
  // (24/12/2026) primero, los que puede hacer donde entrena hoy; de los demás se dice qué falta allí
  const [enCasa] = usePreferencia(`fbe-material-${atleta.id}`, PERFILES_DEFECTO);
  const aqui = alli && (alli.lugar === 'gimnasio' ? { tipo: 'gimnasio', hay: alli.gim?.hay || null } : { tipo: alli.lugar, material: enCasa?.[alli.lugar] || [] });
  const conSitio = (xs) => porSitio(xs, alli?.lista, aqui), [elPautado] = conSitio([e.ejercicio]);
  // (YouTube) cada variante lleva su propio vídeo: se dice cuál lo tiene y se puede ver antes de elegirla
  const [verVideo, setVerVideo] = useState(null);
  const Opcion = ({ x, nota, falta = '' }) => (
    <div class="opcion-con-video">
      <button key={x.id} class={x.id === actual.id ? 'elegida' : ''} aria-pressed={x.id === actual.id ? 'true' : 'false'} onClick={() => alElegir(x)}>
        <span style="font-weight:600">{x.nombre}</span>
        <span class="mini terciario">{[nota, falta].filter(Boolean).join('. ') || (x.grupos_musculares || []).map((g) => NOMBRE_GRUPO[g]).join(', ')}</span>
      </button>
      {x.video_url && esYoutube(x.video_url) && <button type="button" class="btn btn-icono plano" aria-label={`Ver el vídeo de ${x.nombre}`} onClick={() => setVerVideo(x)}><Icono n="video" /></button>}
    </div>
  );
  return (
    <Hoja titulo="Cambiar ejercicio" alCerrar={alCerrar}>
      <div class="intro-ilu">
        <Imagen id="alternativas" clase="intro-ilu-img" tamanos="64px" />
        <p class="peq secundario">Si la máquina está ocupada o algo no te sienta bien, cámbialo. Las series que registres quedarán a nombre del ejercicio que hagas{esPorSuCuenta(atleta) ? '' : ' y tu coach verá el cambio'}.</p>
      </div>
      {suyo && !e.ejercicio?.por_tiempo && e.alternativas.some((a) => !a.por_tiempo) && (
        <label class="casilla">
          <input type="checkbox" checked={siempre} onChange={(ev) => setSiempre(ev.currentTarget.checked)} />
          <span>En mi gimnasio no está: dejarlo cambiado para siempre <span class="mini terciario">(tus próximas sesiones ya vendrán con la que elijas)</span></span>
        </label>
      )}
      {suyo && guia && deGuia.datos && (
        <button type="button" class="btn-texto" onClick={async () => { if (await paraSiempre(deGuia.datos, true)) { apuntarAlternativa(atleta?.id, e.ejercicio.id, deGuia.datos.id); elegir(deGuia.datos, { siempre: true }); } }}>
          <Icono n="reiniciar" /> Volver a {deGuia.datos.nombre} (para siempre)</button>
      )}
      <div class="lista-elegir">
        <Opcion x={e.ejercicio} nota="El que tienes pautado" falta={elPautado.falta} />
        {/* (personalización 3, tanda 5) la que eligió la última vez, delante */}
        {conSitio(alternativas.quedan).map(({ x, falta }) => <Opcion x={x} key={x.id} falta={falta} nota={x.id === elegidaAntes ? 'La que elegiste la última vez' : null} />)}
        {!e.alternativas.length && <div class="panel-pad peq secundario fbA5-sin"><Icono n="pregunta" width="16" height="16" style={{ flex: 'none', marginTop: '2px' }} /><span>{suyo ? 'Este ejercicio no tiene alternativas marcadas.' : 'Tu coach no ha marcado alternativas para este ejercicio.'}</span></div>}
      </div>
      {alternativas.apartados.length > 0 && <p class="mini terciario alternativas-evitadas">Sin {alternativas.apartados.map((x) => `${x.nombre} (${textoMotivo(x.motivo).toLowerCase()})`).join(', ')}: lo prefieres evitar. Se cambia en tu perfil.</p>}
      {!otros ? (
        principal && <button class="btn btn-ancho fbA5-otros" onClick={() => setOtros(true)}><Icono n="buscar" /> Ver otros de {NOMBRE_GRUPO[principal]?.toLowerCase()}</button>
      ) : biblioteca.cargando ? <Cargando /> : delGrupo.length > 0 && (
        <div class="pila-s">
          <span class="peq secundario">Otros ejercicios de {NOMBRE_GRUPO[principal]?.toLowerCase()} {esPorSuCuenta(atleta) ? '' : '(coméntaselo a tu coach)'}</span>
          <div class="lista-elegir">{conSitio(delGrupo).map(({ x, falta }) => <Opcion x={x} key={x.id} falta={falta} />)}</div>
        </div>
      )}
      {verVideo && (
        <Hoja titulo={verVideo.nombre} alCerrar={() => setVerVideo(null)}>
          <div class="pila"><VideoYoutube url={verVideo.video_url} titulo={`Técnica: ${verVideo.nombre}`} notas={[verVideo.instrucciones, verVideo.errores].filter(Boolean).join('\n')} abierto />
            <button class="btn btn-primario btn-grande" onClick={() => { setVerVideo(null); alElegir(verVideo); }}>Hacer este</button></div>
        </Hoja>
      )}
    </Hoja>
  );
}

// (v0.207) TarjetaCardio, en su propio archivo (Hoy la usa y así no carga la sesión entera al abrir la app)
export { TarjetaCardio };

// ---------- terminar ----------
function Terminar({ sesion, semana, inicio, minutosSugeridos = null, duracionSeries = null, conEjercicios = false, alCerrar, alGuardar, salud = false }) {
  const { propio, atleta } = useApp();
  const suyo = propio || esPorSuCuenta(atleta);   // (FBE Esencial) sin coach que lo lea: la nota es suya
  // (054) la duración sale de las series guardadas (de la primera a la última): vale aunque la app se haya recargado o
  // se termine otro día; si no hay series, del cronómetro de la sesión; si no, lo de siempre
  const estimado = minutosSugeridos || duracionSeries || (inicio ? Math.max(5, Math.round((Date.now() - inicio) / 60000) + 5) : sesion.cardio?.minutos || (sesion.tipo !== 'fuerza' ? 40 : null));
  const hoy = hoyISO();
  // Si la sesión es de otra semana (se apunta una que se hizo otro día), se pregunta el día
  const deOtraSemana = !!semana?.fecha_inicio && semana.fecha_inicio !== lunesDe(hoy);
  // Por defecto: lo que ya tuviera; si es de una semana pasada, su domingo; si no, hoy
  const finSemana = semana?.fecha_inicio ? sumarDias(semana.fecha_inicio, 6) : hoy;
  const [fecha, setFecha] = useState(sesion.fecha_realizada || (deOtraSemana && finSemana < hoy ? finSemana : hoy));
  const [rpe, setRpe] = useState(sesion.rpe_sesion ?? null);
  const [min, setMin] = useState(sesion.duracion_min ?? estimado);
  const [nota, setNota] = useState(sesion.nota_atleta || '');
  const [dictada, setDictada] = useState(false);   // (IA del iPhone) la ha dictado: se puede dejar en limpio
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);
  // Cardio: si la sesión lo lleva pautado (o es de cardio), se apunta modalidad y kilómetros; los minutos son los de la sesión
  const conCardio = cardioValido(sesion.cardio) || sesion.tipo === 'cardio';
  // En una sesión con ejercicios y cardio al final, los minutos de cardio van aparte de la duración de la sesión;
  // en una sesión solo de cardio, son los mismos
  const cardioAparte = conCardio && conEjercicios;
  const h0 = cardioHechoValido(sesion.cardio_hecho) ? sesion.cardio_hecho : null;
  const [modalidad, setModalidad] = useState(h0?.modalidad || sesion.cardio?.modalidad || 'carrera');
  // Si ya lo registró sin kilómetros, no se le vuelven a proponer los de la pauta
  const [km, setKm] = useState(h0 ? (h0.km ?? null) : (sesion.cardio?.km ?? null));
  const [minCardio, setMinCardio] = useState(h0?.minutos ?? sesion.cardio?.minutos ?? null);
  // (v0.133) Carrera: cómo llegó (el semáforo que eligió al empezar), los segundos (en una carrera o un test), el desnivel
  // y, con su consentimiento de datos de salud, la FC media y máxima y el dolor
  const [semaforo, setSemaforo] = useState(h0?.semaforo || leerSemaforo(sesion.id));
  const [segExtra, setSegExtra] = useState(h0?.seg ?? null);
  const [desnivel, setDesnivel] = useState(h0?.desnivel ?? null);
  const [fcMedia, setFcMedia] = useState(h0?.fc_media ?? null);
  const [fcMax, setFcMax] = useState(h0?.fc_max ?? null);
  const [dolor, setDolor] = useState(h0?.dolor ?? null);
  // (1.0.4) el tiempo en cada zona de pulso, al traer el cardio de Salud (con su consentimiento de datos de salud)
  const [zonasC, setZonasC] = useState(h0?.zonas ?? null);
  const esCarrera = conCardio && modalidad === 'carrera';
  const conSegundos = esCarrera && ['carrera', 'test'].includes(sesion.cardio?.tipo);
  const guardarTodo = async () => {
    const cambios = { completada: true, fecha_realizada: fecha > hoy ? hoy : fecha, rpe_sesion: rpe, duracion_min: min, nota_atleta: nota.trim() || null };
    if (conCardio) {
      const minutos = cardioAparte ? minCardio : min;
      if (!minutos) throw new Error('Para el cardio hacen falta los minutos.');
      const extra = esCarrera ? { desnivel, ...(conSegundos ? { seg: segExtra } : {}), ...(salud ? { semaforo, fc_media: fcMedia || null, fc_max: fcMax || null, dolor } : {}) } : {};
      if (salud && zonasC) extra.zonas = zonasC;
      if (extra.fc_media && extra.fc_max && extra.fc_max < extra.fc_media) throw new Error('La FC máxima no puede ser menor que la media.');
      const hecho = limpiarCardioHecho({ modalidad, minutos, km, ...extra });
      if (!hecho) throw new Error(esCarrera ? 'Revisa lo de la carrera: minutos, kilómetros y, si las pones, pulsaciones de 40 a 240.' : 'Revisa los minutos y los kilómetros del cardio.');
      cambios.cardio_hecho = hecho;
    }
    await alGuardar(cambios);
    olvidarSemaforo(sesion.id);
  };
  return (
    <Hoja titulo={sesion.completada ? 'Valoración de la sesión' : 'Terminar sesión'} alCerrar={alCerrar}>
      {conCardio && (
        <div class="campo">
          <span class="etq">{cardioAparte ? 'Cardio al final' : 'Qué has hecho'}</span>
          <div class="fila-campos">
            <select class="selector" aria-label="Modalidad de cardio" value={modalidad} onChange={(e) => setModalidad(e.currentTarget.value)}>{MODALIDADES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
            {cardioAparte ? <Paso id="t-min-cardio" valor={minCardio} paso={1} min={0} max={600} dec={0} etiqueta="minutos de cardio" alCambiar={setMinCardio} />
              : <Paso id="t-km" valor={km} paso={0.5} min={0} max={200} dec={1} etiqueta="kilómetros" alCambiar={setKm} />}
          </div>
          {cardioAparte && <div class="fila-campos"><span class="peq secundario" style="align-self:center">Kilómetros, si los sabes</span><Paso id="t-km" valor={km} paso={0.5} min={0} max={200} dec={1} etiqueta="kilómetros" alCambiar={setKm} /></div>}
          <span class="ayuda">{km && (cardioAparte ? minCardio : min) ? `Ritmo: ${ritmo(cardioAparte ? minCardio : min, km, modalidad)}` : cardioAparte ? 'Minutos de cardio aparte de la sesión; los kilómetros, si los sabes (si no, déjalos a 0).' : 'Kilómetros, si los sabes (si no, déjalo a 0).'}</span>
          {CARDIO_DE_SALUD && esApp() && <TraerDeSalud fecha={fecha} conPulso={!!salud} alElegir={(x) => { setModalidad(x.modalidad); if (cardioAparte) setMinCardio(x.minutos); else setMin(x.minutos); setKm(x.km ?? null); setZonasC(null); }}
            alPulso={(x) => { setZonasC(x.zonas || null); if (x.fc_media && !fcMedia) setFcMedia(x.fc_media); if (x.fc_max && !fcMax) setFcMax(x.fc_max); }} />}
          {salud && zonasC && <BarraZonas zonas={zonasC} />}
        </div>
      )}
      {esCarrera && (
        <div class="campo campos-carrera-hecho">
          {salud && <>
            <span class="etq">¿Cómo llegaste?</span>
            <Segmentos etiqueta="Cómo llegaste" valor={semaforo} alCambiar={(x) => setSemaforo(x === semaforo ? null : x)} opciones={['verde', 'ambar', 'rojo'].map((k) => [k, SEMAFORO[k].titulo])} />
          </>}
          {conSegundos && <div class="fila-campos"><span class="peq secundario" style="align-self:center">Y segundos (para tu tiempo exacto)</span><Paso id="t-seg" valor={segExtra} paso={1} min={0} max={59} dec={0} etiqueta="segundos" alCambiar={setSegExtra} /></div>}
          <details class="mas-carrera" open={!!(h0?.fc_media || h0?.fc_max || h0?.dolor != null || h0?.desnivel)}>
            <summary class="peq">{salud ? 'Pulsaciones, dolor y desnivel' : 'Desnivel'}</summary>
            <div class="pila-s">
              {salud ? <>
                <div class="fila-campos"><span class="peq secundario" style="align-self:center">FC media</span><Paso id="t-fc-media" valor={fcMedia} paso={1} min={0} max={230} dec={0} etiqueta="pulsaciones medias" alCambiar={setFcMedia} /></div>
                <div class="fila-campos"><span class="peq secundario" style="align-self:center">FC máxima</span><Paso id="t-fc-max" valor={fcMax} paso={1} min={0} max={240} dec={0} etiqueta="pulsaciones máximas" alCambiar={setFcMax} /></div>
                <label class="fila-campos" for="t-dolor"><span class="peq secundario" style="align-self:center">Dolor (0 nada, 10 máximo)</span>
                  <select id="t-dolor" class="selector" value={dolor == null ? '' : String(dolor)} onChange={(e) => setDolor(e.currentTarget.value === '' ? null : Number(e.currentTarget.value))}>
                    <option value="">—</option>{Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i}</option>)}
                  </select></label>
                <span class="ayuda">{esPorSuCuenta(atleta) ? 'Si el dolor pasa de 3, apunta dónde en la nota.' : 'Lo ve solo tu coach. Si el dolor pasa de 3, cuéntale dónde en la nota.'}</span>
              </> : <span class="ayuda">Para apuntar cómo llegaste, las pulsaciones y el dolor hace falta tu consentimiento de datos de salud (en tu perfil).</span>}
              <div class="fila-campos"><span class="peq secundario" style="align-self:center">Desnivel positivo (m)</span><Paso id="t-desnivel" valor={desnivel} paso={10} min={0} max={10000} dec={0} etiqueta="metros de desnivel" alCambiar={setDesnivel} /></div>
            </div>
          </details>
        </div>
      )}
      {/* (tacto 204) la escala también se arrastra: el dedo va eligiendo el número por el que pasa */}
      <div class="campo" ref={(el) => escalaArrastrable(el?.querySelector('.segmentos'))}>
        <span class="etq" id="t-rpe">¿Cuánto te ha costado la sesión entera? (RPE)</span>
        <Segmentos etiqueta="RPE de la sesión" clase="seg-rpe-sesion" valor={rpe} alCambiar={setRpe} opciones={[5, 6, 7, 8, 9, 10].map((x) => [x, String(x)])} />
        <span class="escala-frase">{rpe == null ? 'Elige un valor del 5 (cómoda) al 10 (máxima).' : ['Cómoda', 'Moderada', 'Exigente', 'Dura', 'Muy dura', 'Máxima'][rpe - 5]}</span>
      </div>
      {(deOtraSemana || sesion.fecha_realizada) && (
        <div class="campo">
          <label for="t-fecha">Día en que la hiciste</label>
          <input id="t-fecha" type="date" class="entrada" value={fecha} max={hoy} onInput={(e) => setFecha(e.currentTarget.value || hoy)} />
        </div>
      )}
      <div class="campo">
        <label for="t-min">{conCardio && !cardioAparte ? 'Minutos de cardio' : 'Duración (minutos)'}</label>
        <Paso id="t-min" valor={min} paso={conCardio && !cardioAparte ? 1 : 5} max={conCardio && !cardioAparte ? 600 : 300} dec={0} etiqueta={conCardio && !cardioAparte ? 'minutos de cardio' : 'minutos de sesión'} alCambiar={setMin} />
      </div>
      <div class="campo">
        <div class="separa"><label for="t-nota">{suyo ? 'Nota' : 'Nota para tu coach'}</label><Dictar alTexto={(t) => { setNota((n) => (n ? `${n.trimEnd()} ${t}` : t)); setDictada(true); }} etiqueta="Dictar la nota" /></div>
        <textarea id="t-nota" class="area" placeholder="Cómo te has sentido, molestias, cambios que hayas hecho…" value={nota} onInput={(e) => setNota(e.currentTarget.value)} />
        {dictada && pluginNativo('FbeApp')?.iaResponder && <NotaEnLimpio texto={nota} alUsar={setNota} />}
        {duracionSeries && !sesion.completada && <span class="ayuda">La duración la hemos sacado de tus series (de la primera a la última). Cámbiala si no cuadra.</span>}
      </div>
      {error && <div class="error" role="alert">{error}</div>}
      <button class="btn btn-primario btn-grande" disabled={ocupado} onClick={async () => {
        setOcupado(true); setError(null);
        try { await guardarTodo(); }
        catch (e) { setError(e.message); setOcupado(false); }
      }}>{sesion.completada ? 'Guardar' : 'Guardar y terminar'}</button>
    </Hoja>
  );
}

async function calcularResumen(api, atletaId, ejercicios, hechas, cambios, enCola, ejerciciosPorId, records = {}, sesion = {}) {
  const series = ejercicios.flatMap((e) => Object.values(hechas[e.id] || {}).map((s) => ({
    ...s, ejercicio_id: s.sustituto_id || e.ejercicio_id,
    nombre: (s.sustituto_id && ejerciciosPorId[s.sustituto_id]?.nombre) || e.ejercicio.nombre,
  })));
  const tonelaje = series.reduce((t, s) => t + (Number(s.kg) || 0) * (Number(s.reps) || 0), 0);
  // Un récord por ejercicio: el de 1RM estimado si lo hay; si no, el primero
  const porEjercicio = {};
  for (const s of series) {
    const r = records[`${s.sesion_ejercicio_id}-${s.numero}`];
    if (!r) continue;
    const ya = porEjercicio[s.ejercicio_id];
    if (!ya || (r.tipo === 'e1rm' && (ya.r.tipo !== 'e1rm' || r.valor > ya.r.valor))) porEjercicio[s.ejercicio_id] = { nombre: s.nombre, s, r };
  }
  // Series por músculo de hoy (el principal cuenta 1 y los secundarios, media)
  const musculos = {};
  for (const s of series) {
    if (!(Number(s.reps) > 0)) continue;
    const grupos = ejerciciosPorId[s.ejercicio_id]?.grupos_musculares || ejercicios.find((e) => e.ejercicio_id === s.ejercicio_id)?.ejercicio.grupos_musculares || [];
    grupos.forEach((g, i) => { musculos[g] = (musculos[g] || 0) + (i === 0 ? 1 : 0.5); });
  }
  // (vista 263) la sesión de un vistazo: por ejercicio, sus series en orden (su esfuerzo y si fue récord)
  const huella = huellaDeResumen(ejercicios.map((e) => {
    const ss = Object.values(hechas[e.id] || {}).sort((a, b) => Number(a.numero) - Number(b.numero));
    const sus = ss.find((x) => x.sustituto_id)?.sustituto_id;
    return { nombre: (sus && ejerciciosPorId[sus]?.nombre) || e.ejercicio.nombre, series: ss.map((x) => ({ rpe: x.rpe, record: !!records[`${x.sesion_ejercicio_id}-${x.numero}`] })) };
  }));
  return {
    huella,
    series: series.length, tonelaje, minutos: cambios.duracion_min, rpe: cambios.rpe_sesion, cardio: cardioHechoPublico(cambios.cardio_hecho), records: Object.values(porEjercicio), enCola, musculos,
    // (récord del año) lo de hoy y los ejercicios que ya llevan récord de siempre
    deHoy: series, conRecord: Object.keys(porEjercicio),
    // (compartir) la tarjeta de una sesión de cardio lleva lo hecho (minutos, km y ritmo)
    tarjeta: { ...datosTarjeta({ ...sesion, ...cambios }, ejercicios, hechas, records, ejerciciosPorId, cambios.duracion_min), cardio: cardioHechoPublico(cambios.cardio_hecho) },
  };
}

// Lo que va en la tarjeta para compartir: sin datos de salud (ni peso corporal ni esfuerzo)
function datosTarjeta(sesion, ejercicios, hechas, records, ejerciciosPorId, minutos) {
  const series = ejercicios.flatMap((e) => Object.values(hechas[e.id] || {}).map((s) => ({
    ...s, ejercicio_id: s.sustituto_id || e.ejercicio_id,
    nombre: (s.sustituto_id && ejerciciosPorId[s.sustituto_id]?.nombre) || e.ejercicio.nombre,
  })));
  const porEjercicio = new Map();
  for (const s of series) {
    const x = porEjercicio.get(s.ejercicio_id) || { ejercicio_id: s.ejercicio_id, nombre: s.nombre, mejor: null, record: null };
    const valor = e1rm({ ...s, rpe: s.rpe ?? null }) ?? (Number(s.reps) || 0);
    if (!x.mejor || valor > x.valor) { x.mejor = s; x.valor = valor; }
    const r = records[`${s.sesion_ejercicio_id}-${s.numero}`];
    if (r && (!x.record || (r.tipo === 'e1rm' && (x.record.tipo !== 'e1rm' || r.valor > x.record.valor)))) x.record = r;
    porEjercicio.set(s.ejercicio_id, x);
  }
  const lista = [...porEjercicio.values()];
  return {
    nombre: sesion.nombre,
    // v0.51: el tipo y el patrón principal, para el dibujo de las plantillas (el mismo de la portada)
    tipo: sesion.tipo || 'fuerza', patron: resumenPautas(ejercicios).patrones[0] || null,
    subtitulo: sesion.tipo && sesion.tipo !== 'fuerza' ? NOMBRE_TIPO_SESION[sesion.tipo] : NOMBRE_INTENCION[sesion.intencion] || null,
    fecha: sesion.fecha_realizada || hoyISO(),  // sesion ya trae los cambios encima
    series: series.length,
    tonelaje: series.reduce((t, s) => t + (Number(s.kg) || 0) * (Number(s.reps) || 0), 0),
    minutos,
    records: lista.filter((x) => x.record).map((x) => ({ nombre: x.nombre, texto: x.record.texto })),
    porSerie: seriesPorEjercicio(ejercicios, hechas, ejerciciosPorId),   // (29/12/2026) para «Copiar para Strava»; no sale en la tarjeta
    mejores: lista.map((x) => ({ ejercicio_id: x.ejercicio_id, nombre: x.nombre, serie: textoSerie({ ...x.mejor, rpe: null }), kg: Number(x.mejor.kg) > 0 ? Number(x.mejor.kg) : null, reps: x.mejor.reps ?? null, e1rm: e1rm({ ...x.mejor, rpe: x.mejor.rpe ?? null }) })),
  };
}

// v0.69: las sesiones compartidas solas que se han deshecho (para no volver a compartirlas al volver a este resumen)
const deshechasEquipo = new Set();

// (diseño, tanda 17) La tarjeta para compartir, en pequeño, asomando en su botón: se pinta en el móvil con lo mismo que la
// hoja de compartir (no sale de él) un momento después de abrir el resumen. Si no se puede pintar, no sale y ya está.
function MiniTarjeta({ datos }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let vivo = true, hecha = null;
    const t = setTimeout(() => {
      dibujarTarjeta(datos, { plantilla: 'cifras' }).then((blob) => { if (!vivo) return; hecha = URL.createObjectURL(blob); setUrl(hecha); }).catch(() => {});
    }, 700);
    return () => { vivo = false; clearTimeout(t); if (hecha) URL.revokeObjectURL(hecha); };
  }, []);
  return url ? <img class="resumen-mini" src={url} alt="" aria-hidden="true" width="36" height="45" /> : null;
}

function Resumen({ resumen, sesion, pautas = [], familia, alCerrar, programa = null, salud = false }) {
  // (música 3) la imagen del récord lleva su canción (el nombre de su ficha), si la tiene
  const personalR = usePersonal();
  // (música 3, tanda 2) «Lo batiste con…»: la última música que abrió en esta sesión; si no abrió ninguna, su canción
  const { api: apiR } = useApp();
  const conRecord = (resumen.records || []).length > 0;
  const musicaHoy = useCarga(() => (conRecord ? apiR.musicaDeSesiones([sesion.id]).then((m) => m?.[sesion.id] || null).catch(() => null) : Promise.resolve(null)), [sesion.id, conRecord]);
  const tituloHoy = useFicha(musicaHoy.datos || null).datos?.titulo || null;
  const tituloCancion = useFicha(personalR.datos?.cancion_url || null).datos?.titulo || null;
  const cancionRecord = tituloHoy || tituloCancion;
  const trato = useTrato();
  const { api, atleta, propio, aviso } = useApp();
  const travesia = leerTravesia(atleta.id).sesiones[sesion.id] || null;
  const [compartir, setCompartir] = useState(false);
  // (compartir) un récord suelto, como tarjeta de logro; y el recordatorio de Hoy («tu récord de ayer merece una historia»)
  const [compartirRecord, setCompartirRecord] = useState(null);
  useEffect(() => {
    if (propio || !sesion?.id || !resumen?.records?.length || resumen.enCola) return;
    const fecha = resumen.tarjeta?.fecha || hoyISO();
    guardarPreferencia(PREF_RECORDATORIO, { sesionId: sesion.id, fecha, records: resumen.records.map((x) => x.nombre), tarjetas: resumen.records.slice(0, 3).map((x) => datosRecordDeSesion(x, fecha)), compartida: false });
  }, [sesion?.id]);
  const marcarCompartida = () => guardarPreferencia(PREF_RECORDATORIO, null);
  // v0.43: «Compartir con el equipo», si la comunidad está abierta y está dentro (y la sesión no está ya compartida)
  const [equipo, setEquipo] = useState(false);
  const [compartida, setCompartida] = useState(false);
  const equipoPosible = !propio && atleta?.estado !== 'baja' && resumen.series > 0 && !!resumen.tarjeta && !resumen.enCola && !!sesion?.id;
  const estadoEquipo = useCarga(async () => {
    if (!equipoPosible) return false;
    const [c, m] = await Promise.all([api.comunidad(), api.miembroComunidad()]);
    return c.activa && api.dentroDeComunidad(m) && !(await api.sesionCompartida(sesion.id));
  }, [sesion?.id]);
  // v0.69: «Compartir mis entrenos sin preguntar» (Equipo → ajustes, en este móvil): se comparte sola, sin los kilos, con
  // «Deshacer» (borra la publicación). Solo estando dentro del equipo y una vez por sesión.
  const auto = useRef(false);
  useEffect(() => {
    if (estadoEquipo.datos !== true || auto.current || deshechasEquipo.has(sesion.id) || !leerAutoCompartir(api.uid())) return;
    auto.current = true;
    (async () => {
      try {
        const id = await api.compartirEnEquipo(sesion.id, { texto: '', kilos: false });
        setCompartida(true);
        aviso('Compartido con el equipo', 'ok', { texto: 'Deshacer', fn: async () => {
          try { await api.borrarDeComunidad({ id }); deshechasEquipo.add(sesion.id); setCompartida(false); aviso('Ya no está en el muro'); } catch (e) { aviso(e.message, 'error'); }
        } });
      } catch (e) { aviso(`No se ha podido compartir con el equipo: ${e.message}`, 'error'); }
    })();
  }, [estadoEquipo.datos]);
  // v0.49: comparado con la última vez que hizo esta misma sesión (sale de sus entrenamientos; sin conexión, no sale)
  const cardio = cardioHechoValido(resumen.cardio);
  // (solo las de ese nombre, las más recientes: no hace falta el historial entero)
  const anteriores = useCarga(() => (cardio || !resumen.series || resumen.enCola ? Promise.resolve([]) : api.sesionesHechas(atleta.id, { nombre: sesion.nombre, limite: 4 }).catch(() => [])), [sesion?.id]);
  const comparacion = anteriores.datos ? compararConAnterior({ id: sesion.id, nombre: sesion.nombre, fecha: resumen.tarjeta?.fecha, tonelaje: resumen.tonelaje, series: resumen.series, minutos: resumen.minutos }, anteriores.datos) : null;
  const cifras = cardio ? [
    { k: 'minutos', v: resumen.cardio.minutos, u: 'min', t: NOMBRE_MODALIDAD[resumen.cardio.modalidad] },
    resumen.cardio.km && { k: 'km', v: num(resumen.cardio.km, 1), u: 'km', t: 'Distancia' },
    resumen.cardio.km && { k: 'ritmo', v: ritmo(resumen.cardio.minutos, resumen.cardio.km, resumen.cardio.modalidad).split(' ')[0], u: ritmo(resumen.cardio.minutos, resumen.cardio.km, resumen.cardio.modalidad).split(' ')[1], t: 'Ritmo' },
  ] : [
    { k: 'minutos', v: resumen.minutos ?? '—', u: resumen.minutos != null ? 'min' : '', t: 'Duración' },
    { k: 'series', v: resumen.series, u: '', t: resumen.series === 1 ? 'Serie' : 'Series' },
    { k: 'tonelaje', v: num(Math.round(resumen.tonelaje / 10) / 100, 1), u: 't', t: 'Tonelaje' },
  ];
  const nRecords = resumen.records.length;
  // (imágenes) el sello: la copa si hay récord; el farol la primera vez que hace esta sesión (lo mismo que dice abajo)
  const primera = !cardio && resumen.series > 0 && !resumen.enCola && !anteriores.cargando && !!anteriores.datos && !comparacion;
  const sello = selloSesion({ records: nRecords, primera });
  // (belleza 164) de fondo, el «después» de su tipo de sesión; si aún no está, su portada
  const modFin = resumen.cardio?.modalidad || sesion?.cardio?.modalidad;
  const cierre = imagenCierre(familia, modFin, sesion?.id, hayImagen);
  const fondoFin = hayImagen(cierre) ? cierre : imagenPortada(familia, modFin, sesion?.id);
  // (belleza 166) bajo «Volver a hoy», lo que viene: la siguiente de la semana y su día (o que esta era la última)
  const sigue = siguienteTras(programa, sesion?.id, { excluir: programa?.carril ? esCarreraCalendario : null });
  return (
    <div class="contenido resumen-sesion">
      <section class={`resumen-hero ${nRecords ? 'con-record' : ''}`} aria-labelledby="resumen-titulo" style={{ '--i': 0 }}>
        {/* (diseño, tanda 17) el dibujo de la sesión, de fondo, como en la tarjeta de Hoy */}
        {/* (imágenes) la ilustración de la sesión: su «después» o, si aún no está, la de su portada; si no se puede, el dibujo */}
        {sesion?.nombre && <Imagen key={fondoFin} id={fondoFin} clase="hero-arte hero-foto" tamanos="(min-width: 600px) 420px, 70vw"
          alternativa={<ArteSesion nombre={sesion.nombre} tipo={sesion.tipo || (cardio ? 'cardio' : 'fuerza')} patron={null} clase="hero-arte" />} />}
        {/* (ilustraciones vivas) al levantarse el telón, un barrido de luz cruza la portada del resumen */}
        {sesion?.nombre && <span class="hero-brillo" aria-hidden="true" />}
        <span class={`resumen-medalla ${hayImagen(sello) ? 'con-ilu' : ''}`} aria-hidden="true">
          <Imagen key={sello} id={sello} clase="resumen-medalla-img" tamanos="72px" alternativa={<Icono n={nRecords ? 'trofeo' : 'hecho'} />} />
        </span>
        <div class="pila-xs">
          <h1 id="resumen-titulo">Sesión terminada</h1>
          {(() => { const tt = titularResumen(trato, { records: nRecords, completa: !resumen.enCola }); return <p class="resumen-para">{tt.titulo}{tt.sub ? <span> {tt.sub}</span> : null}</p>; })()}
          <p class="resumen-sub">{sesion.nombre}{resumen.tarjeta?.fecha ? ` · ${fmtCorta(resumen.tarjeta.fecha)}` : ''}</p>
        </div>
        {nRecords > 0 && <span class="resumen-pr num" style={{ '--i': 1 }}><Icono n="trofeo" />{nRecords === 1 ? '1 récord' : `${nRecords} récords`}</span>}
      </section>
      {/* (personalización 2, tanda 4) su foto de motivación, también al terminar */}
      <FotoMotivacion clase="en-resumen" />
      <dl class="resumen-num">
        {cifras.filter(Boolean).map((c, i) => (
          <div key={c.k} data-k={c.k} style={{ '--i': i + 2 }}>
            <dt>{c.t}</dt>
            <dd><span class="v num"><CifraSube texto={c.v} espera={380 + i * 90} /></span>{c.u && <span class="u">{c.u}</span>}</dd>
          </div>
        ))}
      </dl>
      {!cardio && resumen.series > 0 && !resumen.enCola && (
        <p class={`resumen-compara ${!comparacion ? 'vacia' : comparacion.tonelaje > 0 ? 'sube' : ''}`} style={{ '--i': 5 }} aria-live="polite">
          {anteriores.cargando && !anteriores.datos ? <span class="sil" style="width:70%;height:14px" />
            // (belleza 162) hoy, menos que la última vez: lo que has hecho, con un ✓ y sin flecha de bajada
            : comparacion && comparacion.tonelaje < 0 ? <><Icono n="hecho" /><span><strong class="num">{textoComparacionHecho(comparacion)}</strong><span class="secundario"> (la última vez, {pesoTxt(comparacion.antes, 0)}{comparacion.fecha ? `, el ${fmtCorta(comparacion.fecha)}` : ''})</span></span></>
            : comparacion ? <><Icono n="arriba" /><span><strong class="num">{textoComparacion(comparacion)}</strong>{comparacion.fecha ? <span class="secundario"> ({fmtCorta(comparacion.fecha)}{comparacion.series ? `, ${comparacion.series > 0 ? '+' : '\u2212'}${Math.abs(comparacion.series)}\u00a0${Math.abs(comparacion.series) === 1 ? 'serie' : 'series'}` : ''})</span> : null}</span></>
              : <><Icono n="estrella" /><span>La primera vez que haces esta sesión: la próxima te dirá cómo vas.</span></>}
        </p>
      )}
      {/* (2/1/2027) el check-in corto, al acabar la última de la semana (FBE Equipo) */}
      {salud && !propio && !esPorSuCuenta(atleta) && !resumen.enCola && <CheckinCorto sigue={sigue} conSemana={!!programa?.actual} alCompleto={() => { pedirCompleto(); alCerrar(); setTimeout(() => { location.hash = '#checkin'; }, 0); }} />}
      {/* (alta, 46 y 49) FBE Esencial: su primera sesión, cuándo es la siguiente y las agujetas */}
      {esPorSuCuenta(atleta) && !propio && !cardio && <FinPrimeraSesion sesion={sesion} />}
      {esPorSuCuenta(atleta) && !propio && !cardio && <TrasLaSesion sesion={sesion} enCola={!!resumen.enCola} />}
      {/* (v0.257, P: 'molestias_zona') «¿Cómo ha quedado tu rodilla?» */}
      {esPorSuCuenta(atleta) && !propio && !cardio && !resumen.enCola && <DolorDespues sesion={sesion} pautas={pautas} />}
      {/* «La travesía»: lo que ha corrido su lobo en los descansos de esta sesión (si ha jugado) */}
      {travesia?.metros > 0 && (
        <div class="resumen-travesia" style={{ '--i': 5 }}>
          <VueltaACasa atletaId={atleta.id} metros={travesia.metros} estrellas={travesia.estrellas || 0} />
        </div>
      )}
      {nRecords > 0 && (
        <section class="seccion resumen-records" style={{ '--i': 6 }}>
          <h2>{nRecords === 1 ? 'Récord de hoy' : `${nRecords} récords hoy`}</h2>
          <div class="panel">
            <ul class="lista">
              {resumen.records.map((x) => (
                <li class="record" key={x.nombre}>
                  <span class="ico"><Icono n="trofeo" /></span>
                  <span><strong>{x.nombre}</strong><br /><span class="peq secundario">{x.r.texto}</span></span>
                  <span class="num peq">{textoSerie(x.s)}</span>
                  {!propio && <button type="button" class="btn btn-icono plano resumen-record-compartir" aria-label={`Compartir el récord en ${x.nombre}`} onClick={() => setCompartirRecord(x)}><Icono n="compartir" /></button>}
                </li>
              ))}
            </ul>
          </div>
          {tituloHoy && <p class="peq lo-batiste-con"><Icono n="altavoz" /> Lo batiste con <strong>«{tituloHoy}»</strong></p>}
          <p class="peq secundario">1RM estimado con la fórmula de Epley, contando las repeticiones que te quedaban en recámara.</p>
          {/* (v0.104) lo que tu coach dejó escrito para un récord */}
          <MensajeCoach momento="record" ejercicio={resumen.records[0]?.nombre || ''} />
          {/* (a medida, 080) y lo que le dejó a él para sus récords, con su imagen */}
          <FraseAMedida momento="record" clave={`sesion:${sesion.id}`} hueco="record" clase="a-medida-record" imagenSola />
          {/* (v0.104) y su canción de récord, si la eligió */}
          <CancionRecord />
        </section>
      )}
      {/* (2/1/2027) y la mejor marca del año, donde hoy no hay récord de siempre */}
      {!resumen.enCola && resumen.deHoy && <RecordAnio series={resumen.deHoy} conSiempre={resumen.conRecord} sesionId={sesion.id} fecha={sesion.fecha_realizada || null} />}
      {/* (v0.104) «Hace seis meses…»: el ejercicio de hoy que más ha subido desde entonces */}
      {!cardio && resumen.series > 0 && !resumen.enCola && <div style={{ '--i': 6 }} class="resumen-recuerdo"><RecuerdoProgreso sesionId={sesion.id} /></div>}
      {/* (v0.105) apuntar el entreno en Salud del iPhone, con su atajo */}
      <AnadirASalud sesion={sesion} resumen={resumen} />
      {/* (vista 263) la sesión de un vistazo: una fila de puntos por ejercicio, uno por serie */}
      {resumen.huella?.length > 0 && (
        <section class="seccion resumen-huella" style={{ '--i': 7 }}>
          <h2>Serie a serie</h2>
          <div class="panel panel-pad"><Huella filas={resumen.huella} nombres /></div>
        </section>
      )}
      {Object.keys(resumen.musculos || {}).length > 0 && (
        <section class="seccion resumen-musculos" style={{ '--i': 7 }}>
          <h2>Músculos de hoy</h2>
          {/* (23/12/2026) plano o en la figura que se gira: ui/MapaVista.jsx */}
          <div class="panel panel-pad pila-s"><MapaVista series={resumen.musculos} etiqueta="Series por músculo de hoy" /></div>
        </section>
      )}
      {resumen.enCola && <div class="banda-conexion"><Icono n="sinred" />{esPorSuCuenta(atleta) ? 'Guardado en el móvil. Se enviará cuando vuelva la conexión.' : 'Guardado en el móvil. Se enviará a tu coach cuando vuelva la conexión.'}</div>}
      <div class="resumen-acciones pila" style={{ '--i': 8 }}>
        {(resumen.series > 0 || cardio) && resumen.tarjeta && <button class="btn btn-grande btn-compartir-sesion" onClick={() => setCompartir(true)}><MiniTarjeta datos={resumen.tarjeta} /><Icono n="compartir" /> Compartir la sesión</button>}
        {compartida ? <p class="nota peq compartida-equipo"><Icono n="hecho" /> Compartida con el equipo</p>
          : estadoEquipo.datos === true && <button class="btn btn-grande" onClick={() => setEquipo(true)}><Icono n="equipo" /> Compartir con el equipo</button>}
        <button class="btn btn-primario btn-grande" onClick={() => { try { sessionStorage.setItem('fbe-recien-hecha', '1'); } catch { /* */ } alCerrar(); }}>Volver a hoy</button>
        {sigue && (
          <p class="peq secundario resumen-sigue"><Icono n="semana" />
            {sigue.ultima ? <span>Era la última de esta semana.</span>
              : <span>Lo siguiente: <strong>{sigue.nombre}</strong>{sigue.dia ? `, ${cuandoDia(sigue.dia)}` : ''}</span>}
          </p>
        )}
      </div>
      {compartir && <HojaCompartir plantillas datos={resumen.tarjeta} alCerrar={() => { setCompartir(false); marcarCompartida(); }} />}
      {compartirRecord && <HojaCompartir logro tipo="record" titulo="Compartir el récord" datos={datosRecordDeSesion(compartirRecord, resumen.tarjeta?.fecha || hoyISO(), { cancion: cancionRecord })} equipo={estadoEquipo.datos === true || compartida ? { tema: 'logros' } : null} alCerrar={() => { setCompartirRecord(null); marcarCompartida(); }} />}
      {equipo && (
        <HojaCompartirEquipo alCerrar={() => setEquipo(false)} alCompartir={() => { setEquipo(false); setCompartida(true); }}
          datos={{ sesionId: sesion.id, nombre: resumen.tarjeta.nombre, fecha: resumen.tarjeta.fecha, minutos: resumen.minutos ?? resumen.tarjeta.minutos, series: resumen.series,
            mejores: resumen.tarjeta.mejores,
            textoInicial: travesia?.metros > 0 ? `En los descansos, mi lobo ha recorrido ${textoDistancia(travesia.metros)}.` : '' }} />
      )}
    </div>
  );
}
