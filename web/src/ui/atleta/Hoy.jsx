import { ApunteAlPaso } from './ApunteAlPaso.jsx';
import { pedirVistaPerfil } from './perfil-vista.js';
import { CuentaMeta } from './Trato.jsx';
import { TarjetaVida, BotonSemanaDificil } from './Vida.jsx';
import { RetoDelMes } from './Compania.jsx';
import { useTrato } from '../trato.js';
import { MensajeCoach } from './Personal.jsx';
import { FraseDeHoy, AvisoRitmoPeso } from './AMedida.jsx';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { vibrar } from '../hapticos.js';
import { sonarFBE } from '../sonido.js';
import { Fragment } from 'preact';
import { GuiaSugerida, MitoDeLaSemana } from '../GuiasHoy.jsx';
import { pedirSubProgreso } from './sub-progreso.js';
import { FinDePagina, Siluetas, Reserva, useApp, useCarga, Icono, Disco, Cargando, Vacio, ErrorCaja, Marca, Hoja, Paso, usePreferencia, cuando, Pista, pistaHecha, Avatar, useApuntar, IcoIos, CapaIcono } from '../comunes.jsx';
import { resumenDia, ordenDia, colocarDia } from '../../logica/dia.js';
import { BandaConexion, BandaDemo } from '../App.jsx';
import { VerArchivo } from '../archivos-perezoso.jsx';
import { TarjetaSemana, HistoriaSemana, viajeHistoria } from './TuSemana.jsx';
import { Bienvenida, PrimerosPasos, PrimeraSesion } from './Bienvenida.jsx';
import { AvisosCoach } from '../Avisos.jsx';
import { dondeEstas } from '../../logica/donde-estas.js';
import { lineaSemana, textoConociendo, TEXTO_DISCOS, PISTA_CIFRAS, semanaDelPlan } from '../../logica/esencial-explica-corto.js';
import { NOMBRE_GRUPO, pauta, NOMBRE_FOCO, NOMBRE_INTENCION, NOMBRE_PRIORIDAD, NOMBRE_TIPO_SESION, etiquetasSuperserie, duracionEstimada, tendenciaPeso, ritmoPeso, estadoPeso, num, signo } from '../../logica/calculos.js';
import { esPorSuCuenta, sinTuCoach, CORREO_CONTACTO, nombreBloque, NOMBRE_PRIMERAS_4 } from '../../logica/esencial.js';
import { Bienvenida as BienvenidaDia, useBienvenida, leerRecord, FranjaSaludo } from '../Bienvenida.jsx';
import { leerEnCurso } from '../en-curso.js';
import { useMarcaPagina } from '../marca-pagina.js';
import { sinMovimiento } from '../transiciones.js';
import { hitoPortada } from '../../rendimiento.js';
import { LOBO } from '../marca-lobo.js';
import { cabeCorto, tocaCompleto } from '../../logica/checkin-corto.js';
import { semanaCheckin, diaDeCheckin, fmtConDia, hoyISO, desdeISO, rangoSemana, diasEntre, sumarDias, lunesDe, fechaMadrid } from '../../logica/fechas.js';
import { cicloDeHoy } from '../../logica/ciclo-hoy.js';
import { queToca, diaPrevistoValido, cuandoDia } from '../../logica/plan.js';
import { sesionSaltada, textoSaltada, cambiosSaltada, BOTON_SALTADA, BOTON_LA_DE_HOY } from '../../logica/saltada.js';
import { HabitosHoy } from './Habitos.jsx';
import { TarjetaNotificaciones } from '../Notificaciones.jsx';
import { enlaceAppStore, ofrecerAppStore, PASO_APP_STORE } from '../../logica/app-store.js';
import { esApp as dentroDeLaApp, usePiezaWidget, pluginNativo } from '../nativo.js';
import { esIOS } from '../pulido.js';
import { NutricionHoy, ComidaEsencialPendiente } from './Nutricion.jsx';
import { conNutricion, conEntrenamiento } from '../../logica/nivel.js';
import { conCarrera } from '../../logica/carrera.js';
import { tonoDia } from '../../logica/paleta.js';
import { MenuHoy } from './MenuHoy.jsx';
import { planVigente, planParaPeso } from '../../logica/nutricion.js';
import { ajuste } from '../ajustes.js';
import { AvisoCobro } from './Cobro.jsx';
import { TarjetaCuestionario } from './CuestionarioTarjeta.jsx';
import { pendiente } from '../../logica/cuestionario.js';
import { useObjetivosPropuestos, useSuplementos } from './cargas-hoy.js';
import { AvisoPausa } from '../Pausas.jsx';
import { TarjetaCardio } from './TarjetaCardio.jsx';
import { ArteSesion } from './ArteSesion.jsx';
import { cardioValido, cardioHechoValido, textoCardio, textoCardioHecho } from '../../logica/cardio.js';
import { RecordatorioCompartir } from '../RecordatorioCompartir.jsx';
import { textoCierreAuto } from '../../logica/cierre.js';
import { TarjetaAniversario } from '../Celebracion.jsx';
import { CieloHora, fiestaAhora } from '../Cielo.jsx';
import { ConAro } from '../Aro.jsx';
import { PantallaRacha, HitoRacha, useHitoRacha } from './Racha.jsx';
import { useTurnoCelebracion } from '../turno-celebracion.js';
import { lanzarConfeti } from '../confeti.js';
import { TextoConEnlaces } from '../Enlaces.jsx';
import { Ilustracion } from '../Ilustraciones.jsx';
import { imagenEjercicio, imagenIcono } from '../../logica/imagenes.js';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { Pictograma, PictoEjercicio } from '../Pictograma.jsx';
import { estadoHoy, sugerenciaDescanso, escenaHoy, urlSegura, resumenPautas } from '../../logica/diseno.js';
import { Diales } from './Diales.jsx';
import { leerPanel, seccionesHoy, alternarSeccion } from '../../logica/hoy-panel.js';
import { deFuera } from '../../logica/tiempo.js';
import { useTiempo, TiempoHoy, resumenParaHoy } from './Tiempo.jsx';
import { semanasObjetivo, semanaEnCurso, cardioDelCalendario, esCarrera, carrerasDeLaSemana } from '../../logica/semana-natural.js';
import { sesionConCola, CLAVES_COPIA } from '../../logica/sin-red.js';
import { perezoso } from '../perezoso.jsx';
import { AvisoLogros } from '../Logros.jsx';
// (18/12/2026) Las tarjetas de Hoy que solo salen en algunos días o a algunos atletas (la carrera, el informe del bloque, tu
// mes y tu año, el viaje, los suplementos, los objetivos, el vídeo de la semana y el directo), en sus trozos: no se cargan
// al abrir la app, sino al salir. Los datos de suplementos y objetivos se piden igual desde el principio (./cargas-hoy.js).
// El aviso de medallas nuevas no: abre su hoja solo al entrar y, llegando un momento después, tapaba lo que se tocaba
const CarreraHoy = perezoso(() => import('./Carrera.jsx'), 'CarreraHoy', { mientras: null });
const TuCarrera = perezoso(() => import('./Carrera.jsx'), 'TuCarrera', { mientras: null });
const InformeBloque = perezoso(() => import('../InformeBloque.jsx'), 'InformeBloque', { mientras: null });
const TarjetaBloque = perezoso(() => import('../InformeBloque.jsx'), 'TarjetaBloque', { mientras: null });
const TarjetaMes = perezoso(() => import('./TuMes.jsx'), 'TarjetaMes', { mientras: null });
const TarjetaBloqueNuevo = perezoso(() => import('./BloqueNuevo.jsx'), 'TarjetaBloqueNuevo', { mientras: null });
const TarjetaAnio = perezoso(() => import('./TuAnio.jsx'), 'TarjetaAnio', { mientras: null });
const AvisoViaje = perezoso(() => import('./Viaje.jsx'), 'AvisoViaje', { mientras: null });
const TarjetaSuplementos = perezoso(() => import('./Suplementos.jsx'), 'TarjetaSuplementos', { mientras: null });
const TarjetaObjetivos = perezoso(() => import('./ObjetivosTuyos.jsx'), 'TarjetaObjetivos', { mientras: null });
const VideoSemanaHoy = perezoso(() => import('../Videos.jsx'), 'VideoSemanaHoy', { mientras: null });
const DirectoHoy = perezoso(() => import('../Videos.jsx'), 'DirectoHoy', { mientras: null });
// (y lo del estante «Para aprender», que está más abajo y con su hueco guardado, y el plan de la semana, que se abre al tocar)
const TarjetaApuntes = perezoso(() => import('./ApuntesTarjeta.jsx'), 'TarjetaApuntes', { mientras: null });
const TarjetaTravesia = perezoso(() => import('./TravesiaTarjeta.jsx'), 'TarjetaTravesia', { mientras: null });
// (iPhone 1.0.9) «Tu equipo hoy» y los ánimos en el reloj: solo en la app (en el navegador no pide nada)
const PiezaEquipo = perezoso(() => import('./PiezaEquipo.jsx'), 'PiezaEquipo', { mientras: null });
const PlanSemana = perezoso(() => import('./Plan.jsx'), 'PlanSemana', { mientras: null });
// (17/12/2026, «que sepa siempre qué hace», 12) el «?» de la cabecera, con la ayuda de esta pantalla (FBE Esencial; en su trozo)
const BotonAyuda = perezoso(() => import('./EsencialExplica.jsx'), 'BotonAyuda', { mientras: null });

// (10/12/2026) el aviso del App Store va en su trozo: casi nadie lo ve, y solo cuando se encienda (logica/app-store.js)
const AvisoAppStore = perezoso(() => import('./AvisoAppStore.jsx'), 'AvisoAppStore', { mientras: null });
import { seguirInclinacion } from '../inclinacion.js';
// (FBE Esencial) lo de quien va por su cuenta, en su propio trozo: el resto de atletas no lo descarga
const BienvenidaEsencial = perezoso(() => import('./Esencial.jsx'), 'BienvenidaEsencial', { mientras: null });
// (FBE Esencial en el App Store) quien compró con Apple y su suscripción terminó: volver desde aquí
const VolverEsencial = perezoso(() => import('../EsencialCompra.jsx'), 'VolverEsencial', { mientras: null });
// (16/12/2026) quien compró FBE Esencial con Apple: si falla el cobro, si quitó la renovación, añadir la nutrición o el anual
const TarjetaSuscripcionApple = perezoso(() => import('../EsencialSuscripcion.jsx'), 'TarjetaSuscripcionApple', { mientras: null });
// (Hoy bello, 1094-1152) su belleza y lo poco que sabe, aparte: con su trozo viaja su CSS (hoy-bello.css)
const HoyBella = perezoso(() => import('./HoyBella.jsx'), 'HoyBella', { mientras: null });
const HeroEsencial = perezoso(() => import('./Esencial.jsx'), 'HeroEsencial', { mientras: null });
const BienvenidaInicioEsencial = perezoso(() => import('./Esencial.jsx'), 'BienvenidaInicioEsencial', { mientras: null });
const HojaTusDias = perezoso(() => import('./Esencial.jsx'), 'HojaTusDias', { mientras: null });
const HojaAvisosEsencial = perezoso(() => import('./Esencial.jsx'), 'HojaAvisosEsencial', { mientras: null });
// (3/12/2026) «Entrenar con cabeza»: lo de esta semana (las 8 primeras) y, para quien ya estaba, el aviso de Aprende
const ConceptosHoy = perezoso(() => import('../Conceptos.jsx'), 'ConceptosHoy', { mientras: null });
// (v0.245) todo lo suyo de Hoy (sus tarjetas, en su orden), en una pieza: lo que se le añada no pesa al abrir la app
const HoyEsencial = perezoso(() => import('./Esencial.jsx'), 'HoyEsencial', { mientras: null });
// (17/12/2026, punto 5; 137) no ha entrado su cobro de la web: el aviso, justo bajo el héroe
const TarjetaPago = perezoso(() => import('./Esencial.jsx'), 'TarjetaPago', { mientras: null });
// (1.0.5, punto 13) la racha compartida, de FBE Esencial y de FBE Equipo
const RachaHoy = perezoso(() => import('./RachaCompartida.jsx'), 'RachaHoy', { mientras: null });

// (v0.208, rendimiento) Lo que solo sale al tocar algo (el hilo de un mensaje del coach, una tarea, tu bloque, «Ordenar
// Hoy») se carga entonces, o antes, con la app quieta (precargarHoy): ya no va en lo que se descarga al abrir la app
const Hilo = perezoso(() => import('../Hilo.jsx'), 'Hilo', { mientras: <Cargando texto="Cargando la conversación" /> });
const HojaTarea = perezoso(() => import('../Tareas.jsx'), 'HojaTarea', { mientras: null });
// (tacto 203) la regla de «Tu peso»: llega al abrir la hoja
const ReglaPeso = perezoso(() => import('../Regla.jsx'), 'Regla', { mientras: null });
const HojaBloque = perezoso(() => import('./TuBloque.jsx'), 'HojaBloque', { mientras: null });
const OrdenarHoy = perezoso(() => import('./OrdenarHoy.jsx'), 'OrdenarHoy', { mientras: null });
const HojaCuestionario = perezoso(() => import('./Cuestionario.jsx'), 'HojaCuestionario', { mientras: null });
// (115) los protocolos FBE que tiene activados, para marcarlos (sin ninguno, nada)
const TarjetaProtocolos = perezoso(() => import('../TarjetaProtocolos.jsx'), 'TarjetaProtocolos', { mientras: null });
// (8/12/2026) los lunes, «Tu semana base» de la semana pasada en una línea (Movimiento y entrenamiento, en Protocolos)
const LineaSemanaBase = perezoso(() => import('../SemanaBase.jsx'), 'LineaSemanaBase', { mientras: null });
export const precargarHoy = [Hilo, HojaTarea, HojaBloque, OrdenarHoy, HojaCuestionario];

// Minutos aproximados: cada serie ~40 s de trabajo más su descanso
export { duracionEstimada };

export function Hoy({ programa, abrirSesion, irA, checkinSemana, salud, noLeidos, releer, recargarConsentimientos }) {
  const { api, atleta, perfil, propio } = useApp();
  const { datos: p, cargando, error, recargar } = programa;
  const sesSemana = p?.actual ? (p.sesiones?.[p.actual.id] || []) : [];
  const [aulla, setAulla] = useState(false);
  const toquesLobo = useRef([]);
  const tocarLobo = () => {
    const ahora = Date.now();
    toquesLobo.current = [...toquesLobo.current.filter((t) => ahora - t < 1200), ahora];
    if (toquesLobo.current.length < 3 || aulla) return;
    toquesLobo.current = [];
    setAulla(true);
    vibrar('anillo');
    try { sonarFBE('hito', { tipo: 'aniversario' }); } catch { /* sin sonido */ }
    setTimeout(() => setAulla(false), 1900);
  };
  // Solo nutrición (v0.26): sin nada de entrenamiento
  const entrena = conEntrenamiento(atleta);
  // (FBE Esencial) quien va por su cuenta: sin coach que conteste ni cuestionario de objetivos para él
  const porSuCuenta = esPorSuCuenta(atleta);
  // Atleta nuevo: bienvenida (una vez) y primeros pasos hasta completarlos u ocultarlos
  const hechos = useCarga(() => api.primerosPasos(atleta.id, { esencial: porSuCuenta }).catch(() => null), [atleta.id, p, checkinSemana.datos], { recuerdo: `pasos:${atleta.id}` });
  // (alta, 37) sus avisos y sus días, desde sus primeros pasos
  const [verAvisos, setVerAvisos] = useState(false);
  const [verDias, setVerDias] = useState(false);
  // Cuestionario inicial: un paso de los primeros pasos y, si el coach lo pide, una tarjeta
  const cuestionario = useCarga(() => api.cuestionario(atleta.id).catch(() => null), [atleta.id], { recuerdo: `cuestionario:${atleta.id}` });
  const [verCuestionario, setVerCuestionario] = useState(false);
  // (La llegada a FBE Esencial, 16/12/2026, 9) lo que contestó en su iPhone antes de suscribirse (su objetivo, su tiempo, dónde
  // entrena y sus gustos) pasa a su cuestionario la primera vez: al abrirlo solo le queda lo de salud. Nada de salud viene de
  // ahí. (El módulo, solo si hay algo guardado.)
  useEffect(() => {
    if (!porSuCuenta || atleta.estado === 'baja' || cuestionario.cargando || cuestionario.datos || cuestionario.error) return;
    let hay = false;
    try { hay = !!localStorage.getItem('fbe-llegada-esencial'); } catch { /* */ }
    if (!hay) return;
    import('../../logica/esencial-llegada.js').then(async (l) => {
      const x = l.leerLlegada();
      if (!l.llegadaPendiente(x)) return;
      await api.guardarCuestionario(atleta.id, l.cuestionarioDeLlegada(x.respuestas));
      l.marcarLlegadaUsada();
      cuestionario.recargar(true); hechos.recargar(true);
    }).catch(() => {});
  }, [porSuCuenta, cuestionario.cargando, cuestionario.datos, cuestionario.error]);
  // (v0.173) el cuestionario de objetivos: la primera vez y al empezar cada bloque (lo que propone le llega a su coach)
  const objetivosTuyos = useObjetivosPropuestos();
  // (v0.174) sus suplementos, para marcarlos con un toque
  const suplementos = useSuplementos();
  const [bienvenidaVista, setBienvenidaVista] = usePreferencia('fbe-bienvenida-vista', false);
  // (belleza 476, v0.295) al acabar las pantallas de la primera vez: «Tu primera sesión te espera» (si hoy hay sesión)
  // (en un navegador automático, las pruebas la piden con «fbe-probar-primera»)
  const [verPrimera, setVerPrimera] = useState(() => { try { return !!navigator.webdriver && localStorage.getItem('fbe-probar-primera') === '1'; } catch { return false; } });
  // (y tampoco sale sola tras las pantallas de la primera vez si la prueba no la pide: las pruebas de siempre cierran la
  // bienvenida y siguen, y una ventana más las taparía, como pasa con la bienvenida del día)
  const pidePrimera = () => { try { return !navigator.webdriver || localStorage.getItem('fbe-probar-primera') === '1'; } catch { return true; } };
  const [pasosOcultos, setPasosOcultos] = usePreferencia('fbe-primeros-pasos-oculto', false);
  const [instalada, setInstalada] = usePreferencia('fbe-instalada', false);
  // (10/12/2026) con el enlace del App Store puesto (logica/app-store.js), en un iPhone y fuera de la app, el paso es descargarla
  const [appStoreVisto, setAppStoreVisto] = usePreferencia('fbe-aviso-appstore', false);
  const appStore = enlaceAppStore();
  const conAppStore = ofrecerAppStore({ enlace: appStore, ios: esIOS(), enLaApp: dentroDeLaApp(), atleta, propio });
  const [faqVista, setFaqVista] = usePreferencia('fbe-faq-vista', false);
  const esApp = typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone);
  const siguienteId = p?.actual ? (p.sesiones[p.actual.id] || []).find((x) => !x.completada && !(p.carril && esCarrera(x)))?.id : null;
  const ios = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const { personal: persHoy } = useTrato();
  const pasos = hechos.datos ? [
    { id: 'cuenta', texto: 'Activa tu cuenta', hecho: true },
    { id: 'cuestionario', texto: 'Rellena tu cuestionario inicial', hecho: hechos.datos.cuestionario, etiqueta: 'Empezar', accion: () => setVerCuestionario(true) },
    conAppStore
      ? { id: 'instalar', texto: PASO_APP_STORE.texto, hecho: appStoreVisto, etiqueta: PASO_APP_STORE.boton, accion: () => { try { window.open(appStore, '_blank', 'noopener'); } catch { /* */ } setAppStoreVisto(true); } }
      : { id: 'instalar', texto: 'Ponla en tu pantalla de inicio', hecho: esApp || instalada, etiqueta: 'Ya la tengo', accion: () => setInstalada(true),
        ayuda: ios ? 'En Safari, toca Compartir y luego «Añadir a pantalla de inicio».' : 'En Chrome, toca el menú ⋮ y luego «Instalar aplicación».' },
    // (FBE Esencial: antes de su lunes, la sesión no se empieza desde aquí)
    ...(entrena ? [{ id: 'sesion', texto: 'Haz tu primera sesión', hecho: hechos.datos.sesion, etiqueta: 'Empezar', accion: siguienteId && !(porSuCuenta && p?.bloque?.fecha_inicio > hoyISO()) ? () => abrirSesion(siguienteId) : null }] : []),
    // (3/12/2026) si al rellenar el cuestionario no tenía cinta, le queda medirse la cintura
    ...(salud && hechos.datos.sinCinta ? [{ id: 'cintura', texto: 'Mide tu cintura', hecho: false, etiqueta: 'Apuntar', accion: () => setVerCuestionario('medidas') }] : []),
    ...(salud ? [
      { id: 'peso', texto: 'Apunta tu peso', hecho: hechos.datos.peso, etiqueta: 'Apuntar', accion: () => { abrirPlegableHoy('peso'); const el = document.querySelector('.peso-hoy button'); el?.scrollIntoView({ block: 'center' }); el?.click(); } },
      { id: 'checkin', texto: 'Envía tu primer check-in', hecho: hechos.datos.checkin, etiqueta: 'Ir', accion: () => irA('checkin') },
    ] : []),
    // (personalización 3, tanda 9) su primer mes, guiado: lo suyo (porqué, cómo le hablamos, su meta)
    { id: 'porque', texto: 'Escribe tu porqué', hecho: !!persHoy?.porque, etiqueta: 'Escribir', accion: () => irA('perfil') },
    { id: 'trato', texto: 'Elige cómo te hablamos', hecho: !!(persHoy?.genero || persHoy?.tono), etiqueta: 'Elegir', accion: () => irA('perfil') },
    { id: 'meta', texto: 'Ponte una meta (si quieres)', hecho: !!persHoy?.meta_nombre, etiqueta: 'Ponerla', accion: () => irA('perfil') },
    { id: 'faq', texto: 'Echa un vistazo a las preguntas frecuentes', hecho: faqVista, etiqueta: 'Ver', accion: () => { setFaqVista(true); pedirVistaPerfil('ajustes'); irA('perfil'); } },
  ] : null;
  // (alta, 37) Quien va por su cuenta: sus pasos propios (cuestionario, avisos, instalarla, sus días, su plan de comida si lo
  // lleva y su primera sesión), sin los que hablan de su coach
  const sesSem1 = p?.actual ? (p.sesiones[p.actual.id] || []) : [];
  const diasOk = (() => { try { if (JSON.parse(localStorage.getItem(`fbe-esencial-dias:${atleta.id}`) || 'null')?.dias?.length) return true; } catch { /* */ } return sesSem1.length > 0 && sesSem1.every((s) => s.dia_previsto || s.completada); })();
  const pasosEsencial = porSuCuenta && hechos.datos ? [
    { id: 'cuenta', texto: 'Activa tu cuenta', hecho: true },
    { id: 'cuestionario', texto: 'Rellena tu cuestionario', hecho: hechos.datos.cuestionario, etiqueta: 'Empezar', accion: () => setVerCuestionario(true) },
    { id: 'avisos', texto: 'Activa los avisos', hecho: !!hechos.datos.avisos, etiqueta: 'Activar', accion: () => setVerAvisos(true) },
    pasos.find((x) => x.id === 'instalar'),
    { id: 'dias', texto: 'Elige tus días', hecho: diasOk, etiqueta: 'Elegir', accion: () => setVerDias(true) },
    ...(salud && conNutricion(atleta) ? [{ id: 'comida', texto: 'Prepara tu plan de comida', hecho: !!hechos.datos.comida, etiqueta: 'Preparar', accion: () => {
      const b = [...document.querySelectorAll('section.seccion-nutricion button')].find((x) => /Preparar mi plan/.test(x.textContent || ''));
      b?.scrollIntoView({ block: 'center' }); b?.click();
    } }] : []),
    ...(entrena ? [pasos.find((x) => x.id === 'sesion')].filter(Boolean) : []),
  ] : null;
  const misPasos = pasosEsencial || pasos;
  // Solo para quien acaba de llegar (su primer mes): a quien ya lleva tiempo no se le enseña
  const nuevo = !atleta.fecha_alta || diasEntre(atleta.fecha_alta, hoyISO()) <= 30;
  // En el modo atleta del coach no hay bienvenida, primeros pasos, avisos, cuestionario ni respuestas: es él
  const verPasos = !propio && misPasos && nuevo && !pasosOcultos && misPasos.some((x) => !x.hecho);
  // (análisis 8/12, 10) FBE Esencial antes de su lunes: la tarjeta «Empiezas el lunes» va lo primero; la bienvenida, debajo; y
  // una sola lista de lo que le falta (la de «Hasta tu lunes»): sin «Primeros pasos», que repetía los avisos y los días
  const esperaEsencial = porSuCuenta && !propio && atleta.estado !== 'baja' && !!p?.bloque?.fecha_inicio && p.bloque.fecha_inicio > hoyISO();
  const verBienvenida = !propio && hechos.datos && (!entrena || !hechos.datos.sesion) && !bienvenidaVista;
  // (17/12/2026, «que sepa siempre qué hace», 1) FBE Esencial con su plan en marcha, su primer mes: Hoy empieza por lo que toca
  // (la tarjeta de la sesión); la bienvenida, los primeros pasos y los avisos de Pelayo, justo debajo
  const bajoHeroe = porSuCuenta && !propio && entrena && !!p && verPasos && !esperaEsencial;

  return (
    <>
    <div class="contenido" inert={verBienvenida ? '' : undefined} aria-hidden={verBienvenida ? 'true' : undefined}>
      <header class="cabecera">
        <h1 class="sr">Hoy</h1>
        {/* (v0.200) el lobo de arriba aúlla con tres toques seguidos (un guiño; solo adorno) */}
        <div class={`titulo${aulla ? ' lobo-aulla' : ''}`} onClick={tocarLobo}><Marca nombre={porSuCuenta ? 'FBE Esencial' : undefined} /></div>
        <span class="sub">{fmtConDia(hoyISO())}</span>
        {/* (v0.200) con el aro de su semana alrededor: lo hecho de lo previsto (las sesiones publicadas de esta semana) */}
        {porSuCuenta && !propio && <BotonAyuda pantalla="hoy" />}
        {!propio && <button class="btn-avatar" onClick={() => irA('perfil')} aria-label="Tu perfil"><ConAro hechas={sesSemana.filter((s) => s.completada).length} total={entrena ? sesSemana.length : 0}><Avatar nombre={atleta.nombre} foto={perfil?.foto} /></ConAro></button>}
      </header>
      <BandaDemo />
      <BandaConexion />
      <HoyBella />
      <ErrorCaja error={error} reintentar={recargar} />
      {/* v0.73: el día de su aniversario en FBE (1 mes, 6 meses, 1 año…), con su confeti */}
      {!verBienvenida && <TarjetaAniversario />}
      {atleta.estado !== 'baja' && !propio && !porSuCuenta && <AvisoCobro irA={irA} />}
      {/* (v0.175, 078) su asesoría está en pausa: hasta cuándo y el mensaje de su coach */}
      {!propio && !verBienvenida && <AvisoPausa />}
      {atleta.estado !== 'baja' && porSuCuenta && !propio && !verBienvenida && atleta.esencial_apple && pluginNativo('FbeApp')?.comprasProductos && <TarjetaSuscripcionApple />}
      {atleta.estado === 'baja' && porSuCuenta && atleta.esencial_apple && pluginNativo('FbeApp')?.comprasProductos ? <VolverEsencial /> : atleta.estado === 'baja' && (
        <div class="nota-coach"><Icono n="alerta" /><div>Tu cuenta está de baja: puedes ver tu historial y descargar tus datos desde Perfil, pero ya no se guarda nada nuevo. {porSuCuenta ? `Si quieres volver, escribe a ${CORREO_CONTACTO}.` : 'Si quieres volver, escribe a tu coach.'}</div></div>
      )}
      {/* (28/12/2026, OK de Pelayo) el cuestionario del bloque nuevo, lo primero: en «De tu coach» quedaba casi dos pantallas más
          abajo. Aquí le sale también a quien no tiene ahora un bloque en marcha */}
      {entrena && !propio && !porSuCuenta && !verBienvenida && atleta.estado === 'activo' && <TarjetaBloqueNuevo salud={salud} />}
      {verPasos && !esperaEsencial && !bajoHeroe && (porSuCuenta ? <BienvenidaEsencial bloque={p?.bloque} /> : <MensajeCoach momento="bienvenida" clase="bienvenida-coach" />)}
      {verPasos && !esperaEsencial ? !bajoHeroe && <PrimerosPasos pasos={misPasos} alOcultar={() => setPasosOcultos(true)} /> : !propio && <AvisoInstalar />}
      {/* (análisis 8/12, 11) quien solo lleva nutrición los tiene debajo de su tarjeta grande (ContenidoNutricion), como quien entrena */}
      {!propio && !bajoHeroe && ((verPasos && !esperaEsencial) || (entrena && !p && !cargando)) && <Reserva id="hoy-avisos"><AvisosCoach /></Reserva>}
      {!entrena ? (
        <ContenidoNutricion irA={irA} checkinSemana={checkinSemana} salud={salud} recargarConsentimientos={recargarConsentimientos}
          deCoach={!propio && !verPasos ? <Reserva id="hoy-avisos"><AvisosCoach /></Reserva> : null}
          sinBienvenida={propio || !hechos.datos || verBienvenida}
          entre={(
            <>
              {!verPasos && atleta.estado !== 'baja' && <Reserva id="hoy-tu-dia"><TuDia p={null} salud={salud} checkinSemana={checkinSemana} abrirSesion={abrirSesion} irA={irA} abrirCuestionario={() => setVerCuestionario(true)} version={cuestionario.datos?.actualizado_en} recargarConsentimientos={recargarConsentimientos} /></Reserva>}
              {!propio && <Reserva id="hoy-mes"><TarjetaMes salud={salud} /></Reserva>}
              {pendiente(cuestionario.datos) && !(verPasos && !hechos.datos?.cuestionario) && <TarjetaCuestionario cuestionario={cuestionario.datos} abrir={() => setVerCuestionario(true)} />}
              {!verPasos && !propio && !verBienvenida && <TarjetaSuplementos estado={suplementos} />}
              {!verPasos && !verBienvenida && <TarjetaProtocolos irA={irA} />}
              {!verPasos && !propio && !verBienvenida && !porSuCuenta && <TarjetaObjetivos estado={objetivosTuyos} programa={p} salud={salud} />}
              {noLeidos.some((c) => !api.esMensaje(c)) && <Respuestas noLeidos={noLeidos.filter((c) => !api.esMensaje(c))} programa={p} releer={releer} abrirSesion={abrirSesion} />}
              {!verPasos && <TarjetaNotificaciones />}
            </>
          )} />
      ) : cargando && !p ? <Siluetas forma="hoy" texto="Cargando tu programa" /> : p && (
        <Contenido p={p} atleta={atleta} abrirSesion={abrirSesion} irA={irA} checkinSemana={checkinSemana} salud={salud} noLeidos={noLeidos} recargar={() => recargar(true)}
          sinBienvenida={propio || !hechos.datos || verBienvenida} alVerPrimera={verPrimera ? () => setVerPrimera(false) : null}
          esencial={porSuCuenta && !propio && atleta.estado !== 'baja' ? { cuestionario: cuestionario.datos, abrirCuestionario: (desde = null) => setVerCuestionario(desde || true) } : null}
          trasHeroe={!propio && porSuCuenta && atleta.estado === 'pausado' && atleta.esencial_stripe === true ? <TarjetaPago /> : esperaEsencial && verPasos ? <BienvenidaEsencial bloque={p?.bloque} /> : bajoHeroe ? (
            <>
              <BienvenidaEsencial bloque={p?.bloque} />
              <PrimerosPasos pasos={misPasos} alOcultar={() => setPasosOcultos(true)} />
              <Reserva id="hoy-avisos"><AvisosCoach /></Reserva>
            </>
          ) : null}
          tuDia={<>{!verPasos && atleta.estado !== 'baja' && <Reserva id="hoy-tu-dia"><TuDia p={p} salud={salud} checkinSemana={checkinSemana} abrirSesion={abrirSesion} irA={irA} abrirCuestionario={() => setVerCuestionario(true)} version={cuestionario.datos?.actualizado_en} recargarConsentimientos={recargarConsentimientos} /></Reserva>}</>}
          deCoach={(
            <>
              {noLeidos.some((c) => !api.esMensaje(c)) && <Respuestas noLeidos={noLeidos.filter((c) => !api.esMensaje(c))} programa={p} releer={releer} abrirSesion={abrirSesion} />}
              {(!verPasos || esperaEsencial) && !propio && <AvisosCoach enTramo />}
            </>
          )}
          entre={(
            <>
              {/* (FBE Esencial) quien va por su cuenta: sus tarjetas (marcas, antes de empezar, sus días, el cierre de la semana, su
                  revisión, la sesión que no pudo hacer, la semana hecha, Equipo, la semana siguiente, la lección, sus días y
                  «¿Qué necesitas?»), en ui/atleta/Esencial.jsx (HoyEsencial) */}
              {!propio && porSuCuenta && <HoyEsencial p={p} cuestionario={cuestionario.datos} recargar={() => recargar(true)} abrirSesion={abrirSesion} irA={irA} />}
              {!propio && atleta.estado !== 'baja' && <RachaHoy />}
              {/* (FBE Esencial con nutrición, 093) mientras no tenga plan de comida, la tarjeta para prepararlo */}
              {!propio && porSuCuenta && salud && conNutricion(atleta) && atleta.estado !== 'baja' && <ComidaEsencialPendiente />}
              {!verPasos && !propio && <CuentaMeta />}
              {!verPasos && !propio && <RetoDelMes />}
              {!verPasos && !propio && <TarjetaVida sesiones={p.actual ? (p.sesiones[p.actual.id] || []) : []} />}
{/* (vista 258) «Tu día» ya no va aquí: sube, justo debajo de los diales (tuDia) */}
              {pendiente(cuestionario.datos) && !(verPasos && !hechos.datos?.cuestionario) && <TarjetaCuestionario cuestionario={cuestionario.datos} abrir={() => setVerCuestionario(true)} />}
              {!propio && !porSuCuenta && !verBienvenida && atleta.estado !== 'baja' && <ConceptosHoy p={p} irA={irA} />}
              {!verPasos && !propio && !verBienvenida && <TarjetaSuplementos estado={suplementos} />}
              {!verPasos && !verBienvenida && <TarjetaProtocolos irA={irA} />}
              {!verPasos && !verBienvenida && !esperaEsencial && atleta.estado !== 'baja' && new Date(`${hoyISO()}T12:00:00Z`).getUTCDay() === 1 && <LineaSemanaBase irA={irA} salud={salud} />}
              {!verPasos && !propio && !verBienvenida && !porSuCuenta && <TarjetaObjetivos estado={objetivosTuyos} programa={p} salud={salud} />}
              {!verPasos && !propio && hechos.datos?.sesion && <TarjetaNotificaciones />}
            </>
          )} />
      )}
      {p && <FinDePagina texto="Eso es todo por hoy." />}
    </div>
    {/* (alta, 11) quien va por su cuenta, su bienvenida propia: cómo funciona, hasta su lunes, los avisos e instalarla */}
    {verBienvenida && (porSuCuenta
      ? <BienvenidaInicioEsencial nombre={(perfil?.nombre || atleta.nombre || '').split(' ')[0]} alTerminar={() => setBienvenidaVista(true)} />
      : <Bienvenida nombre={(perfil?.nombre || atleta.nombre || '').split(' ')[0]} nutricion={!entrena} alTerminar={() => { setBienvenidaVista(true); if (pidePrimera()) setVerPrimera(true); }} />)}
    {verAvisos && <HojaAvisosEsencial alCerrar={() => { setVerAvisos(false); hechos.recargar(true); }} />}
    {verDias && <HojaTusDias p={p} cuestionario={cuestionario.datos} alCerrar={() => setVerDias(false)} alGuardar={() => { hechos.recargar(true); recargar(true); }} />}
    {verCuestionario && (
      <HojaCuestionario inicial={cuestionario.datos} salud={salud} darConsentimiento={async () => { await api.darConsentimientos(['datos_salud']); recargarConsentimientos?.(); }}
        desde={['salud', 'medidas'].includes(verCuestionario) ? verCuestionario : null}
        alCerrar={() => setVerCuestionario(false)} alGuardar={() => { cuestionario.recargar(true); hechos.recargar(true); }} />
    )}
    <AvisoLogros salud={salud} irA={irA} pausado={!hechos.datos || verBienvenida} />
    </>
  );
}

// (belleza 553) lo que tarda la fila recién cumplida en irse al final (lo justo para ver su ✓ asentarse)
export const BAJA_TRAS_MS = 1300;
// (belleza 570 ◆, v0.300) «Mañana»: a partir de las nueve de la noche, una fila fina con la sesión que tienes prevista para
// mañana (si has puesto día a tus sesiones) y su dibujo. Tocarla la enseña, como desde «Tu semana».
export const MANANA_DESDE_H = 21;
function FilaManana({ sesion, abrir }) {
  return (
    <button type="button" class="kd-manana" onClick={abrir}>
      <ArteSesion nombre={sesion.nombre} tipo={sesion.tipo || 'fuerza'} patron={null} clase="kd-manana-arte" />
      <span class="kd-manana-t"><span class="kd-manana-e">Mañana</span><strong>{sesion.nombre}</strong></span>
      <Icono n="derecha" />
    </button>
  );
}

// «Tu día»: lo que toca hoy, en una lista corta. Tocar una fila lleva a esa parte de la pantalla (o abre la sesión).
const ICONO_DIA = { sesion: 'hoy', habitos: 'llama', nutricion: 'nutricion', menu: 'receta', peso: 'bascula', checkin: 'checkin', cuestionario: 'pregunta' };
// (análisis 8/12, 2) cada fila con su dibujo: la cámara (tarea de foto de progreso) no tiene ilustración y la foto sí
const iconoFila = (x) => { const n = x.icono || ICONO_DIA[x.id] || 'hoy'; return n === 'camara' ? 'imagen' : n; };
function TuDia({ p, salud, checkinSemana, abrirSesion, irA, abrirCuestionario, version, recargarConsentimientos }) {
  const { api, atleta } = useApp();
  // v0.48: la tarea del coach abierta
  const [tarea, setTarea] = useState(null);
  const dia = useCarga(() => api.tuDia(atleta.id, { programa: p, checkin: checkinSemana.datos, salud, nutricion: conNutricion(atleta), entrenamiento: conEntrenamiento(atleta), pesoDiario: atleta.peso_frecuencia !== 'semanal' }).catch(() => null), [atleta.id, p, checkinSemana.datos, salud, version, atleta.peso_frecuencia], { recuerdo: `tu-dia:${atleta.id}` });
  // Tras apuntar algo en cualquier parte de la pantalla (un hábito, la nutrición, el peso), la lista se pone al día
  const recargarRef = useRef(null);
  recargarRef.current = dia.recargar;
  // Con todo hecho, la lista se recoge en una línea (antes se quedaba entera, tachada, hasta el día siguiente)
  const [verHecho, setVerHecho] = useState(false);
  useEffect(() => {
    let t = null;
    const alCambiar = () => { clearTimeout(t); t = setTimeout(() => recargarRef.current?.(true), 700); };
    window.addEventListener('fbe-cambio', alCambiar);
    return () => { clearTimeout(t); window.removeEventListener('fbe-cambio', alCambiar); };
  }, []);
  // (tanda 24) Lo que acaba de pasar a hecho (no lo que ya lo estaba al llegar) da un salto con su ✓
  const estados = useRef(null), recien = useRef({});
  if (dia.datos && estados.current) for (const x of dia.datos) if (x.estado === 'hecho' && estados.current[x.id] && estados.current[x.id] !== 'hecho' && !recien.current[x.id]) recien.current[x.id] = Date.now();
  useEffect(() => {
    if (!dia.datos) return;
    estados.current = Object.fromEntries(dia.datos.map((x) => [x.id, x.estado]));
    for (const x of dia.datos) if (x.estado !== 'hecho') delete recien.current[x.id];
  });
  // (belleza de hoy) Lo que queda, arriba; lo hecho, debajo. El orden se fija al llegar (con lo que diga la base): lo
  // que se va marcando con la pantalla abierta se queda en su sitio con su ✓, sin que la lista salte bajo el dedo.
  const orden = useRef(null);
  const fecha = new Date().toDateString();   // (con la app abierta de un día para otro, la lista nueva se ordena de nuevo)
  if (dia.datos && orden.current?.fecha !== fecha) orden.current = Object.assign(ordenDia(dia.datos), { fecha });
  const items = dia.datos && colocarDia(dia.datos, orden.current);
  // (belleza 553 ◆, v0.300) Lo hecho baja: la fila que se acaba de cumplir con la pantalla abierta se asienta con su ✓ y, al
  // poco, viaja al final de la lista, con las demás hechas; arriba queda lo que falta. Si en ese rato se toca la lista, no
  // se mueve (nada salta bajo el dedo): se recoloca al volver a entrar. Con «reducir movimiento», cambia de sitio sin viaje.
  const lista = useRef(null), viaje = useRef(null);
  const [, recolocar] = useState(0);
  useEffect(() => {
    if (!dia.datos || !orden.current) return undefined;
    const nuevo = ordenDia(dia.datos);
    if (nuevo.join() === colocarDia(dia.datos, orden.current).map((x) => x.id).join()) return undefined;
    if (!Object.values(recien.current).some((t) => Date.now() - t < 4000)) return undefined;
    const el = lista.current;
    let tocada = false;
    const alTocar = () => { tocada = true; };
    el?.addEventListener('pointerdown', alTocar, { passive: true });
    const t = setTimeout(() => {
      if (tocada || !lista.current) return;
      viaje.current = new Map([...lista.current.children].map((li) => [li.dataset.id, li.getBoundingClientRect().top]));
      orden.current = Object.assign(nuevo, { fecha: orden.current.fecha });
      recolocar((n) => n + 1);
    }, BAJA_TRAS_MS);
    return () => { clearTimeout(t); el?.removeEventListener('pointerdown', alTocar); };
  });
  useLayoutEffect(() => {
    const de = viaje.current;
    viaje.current = null;
    if (!de || !lista.current || sinMovimiento()) return;
    for (const li of lista.current.children) {
      const y0 = de.get(li.dataset.id);
      const d = y0 == null ? 0 : y0 - li.getBoundingClientRect().top;
      if (Math.abs(d) > 1) try { li.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' }); } catch { /* sin animaciones: ya está en su sitio */ }
    }
  });
  // (belleza 554 ◆, v0.300) El día redondo: al cerrar la última con la pantalla abierta (no si ya lo estaba al llegar), la
  // mano lo celebra una vez. El aro y el sello pasan a dorado (dia.css)
  const redondo = !!(items && items.length && resumenDia(items)?.todo);
  const eraRedondo = useRef(null);
  useEffect(() => {
    if (!items || !items.length) return;
    if (eraRedondo.current === false && redondo) vibrar('celebrar');
    eraRedondo.current = redondo;
  }, [redondo, !!(items && items.length)]);
  if (!items || !items.length) return null;
  const r = resumenDia(items);
  // (tanda 25) La sección se abre creciendo (bloque 53 de diseno.css): el desplazamiento empezaba con la página aún corta
  // y se quedaba a medias. Se desplaza al abrirse y otra vez al acabar de crecer, que continúa el mismo movimiento.
  const bajarA = (sel) => {
    const ir = (enfocar) => { const el = document.querySelector(sel); if (!el) return; el.scrollIntoView({ behavior: sinMovimiento() ? 'auto' : 'smooth', block: 'start' }); if (enfocar) el.focus?.({ preventScroll: true }); };
    requestAnimationFrame(() => requestAnimationFrame(() => ir(true)));
    if (!sinMovimiento()) setTimeout(() => ir(false), 320);
  };
  const ir = (x) => {
    pistaHecha('tu-dia');
    if (x.accion === 'sesion' && x.sesionId) abrirSesion(x.sesionId);
    else if (x.accion === 'sesion' || x.accion === 'semana' || x.accion === 'plan') { abrirPlegableHoy('semana'); bajarA('.semana-dias'); }
    else if (x.accion === 'habitos') { abrirPlegableHoy('habitos'); bajarA('.seccion-habitos'); }
    else if (x.accion === 'nutricion') { abrirPlegableHoy('nutricion'); bajarA('.seccion-nutricion'); }
    else if (x.accion === 'peso') { abrirPlegableHoy('peso'); const el = document.querySelector('.peso-hoy button'); el?.scrollIntoView({ block: 'center' }); if (!items.find((y) => y.id === 'peso' && y.estado === 'hecho')) el?.click(); }
    else if (x.accion === 'checkin') irA('checkin');
    else if (x.accion === 'comidas') irA('comidas');
    else if (x.accion === 'cuestionario') abrirCuestionario();
    else if (x.accion === 'tarea') api.tareas(atleta.id).then((l) => setTarea(l.find((t) => t.id === x.tareaId) || null));
  };
  // (belleza 557 ◆, v0.300) lo siguiente que toca, para la cápsula de encima de la barra: la primera fila pendiente, salvo
  // que hoy haya sesión por empezar (entonces la cápsula es la de la sesión)
  const sigueDia = items.some((x) => x.id === 'sesion' && x.estado === 'toca') ? null : items.find((x) => x.estado === 'toca') || null;
  // (nativas, 14/12/2026) con «Tu ciclo» activado en la app de iPhone, el día de hoy (sin fase ni consejos)
  const ciclo = dentroDeLaApp() ? (() => { try { return cicloDeHoy(JSON.parse(localStorage.getItem('fbe-salud-extra') || 'null'), atleta.id, fechaMadrid()); } catch { return null; } })() : null;
  return (
    <section class="panel tu-dia" aria-label="Tu día">
      <div class="panel-pad separa">
        {ciclo ? <span class="pila-xs"><strong>Tu día</strong><span class="mini terciario ciclo-hoy">{`Día ${ciclo} de tu ciclo`}</span></span> : <strong>Tu día</strong>}
        {r && <span class="tu-dia-cuenta"><AnilloDia hechas={r.hechas} total={r.total} />{!r.todo && <span class="peq num secundario">{`${r.hechas} de ${r.total}`}</span>}</span>}
      </div>
      {r?.todo && (
        <div class="panel-pad tu-dia-hecho kd-redondo">
          <span class="dia-marca kd-sello" aria-hidden="true"><Icono n="hecho" /></span>
          {/* (554) el sello del día: «Día redondo» (palabra aprobada por Pelayo el 28/11/2026); debajo, lo que ya decía */}
          <span class="pila-xs"><strong>Día redondo</strong><span class="mini terciario">Todo hecho por hoy. Mañana tendrás tu lista nueva.</span></span>
          <button class="btn-texto" aria-expanded={verHecho} onClick={() => setVerHecho(!verHecho)}>{verHecho ? 'Ocultar' : 'Ver lo de hoy'}</button>
        </div>
      )}
      {(!r?.todo || verHecho) && <ul class="lista" ref={lista}>
        {items.map((x) => (
          <li key={x.id} data-id={x.id}>
            <button class={`fila-dia ${x.estado}${Date.now() - (recien.current[x.id] || 0) < 1500 ? ' recien' : ''}`} data-tipo={x.accion === 'tarea' ? 'tarea' : x.id} onClick={() => ir(x)}>
              <span class={`dia-marca${x.estado !== 'hecho' && hayImagen(imagenIcono(iconoFila(x))) ? ' con-img' : ''}`} aria-hidden="true">{x.estado === 'hecho' ? <Icono n="hecho" /> : <><Icono n={iconoFila(x)} /><CapaIcono n={iconoFila(x)} /></>}</span>
              <span class="pila-xs"><span class={x.estado === 'hecho' ? 'tachado' : ''}>{x.texto}</span><span class="mini terciario">{sinTuCoach(x.detalle, atleta)}</span></span>
              <span class="sr">{x.estado === 'hecho' ? 'hecho' : x.estado === 'toca' ? 'pendiente' : ''}</span>
              {x.estado === 'toca' && <span class="punto-dia" aria-hidden="true" />}
              <Icono n="derecha" />
            </button>
          </li>
        ))}
      </ul>}
      <Pista id="tu-dia">Esta lista es lo que te toca hoy. Lo demás es detalle.</Pista>
      {/* (belleza 557 ◆) sin sesión por empezar (ese día manda su cápsula, BarraEmpezar), lo siguiente de la lista queda a mano */}
      {sigueDia && <LoSiguiente key={sigueDia.id} item={sigueDia} ir={() => ir(sigueDia)} />}
      {tarea && <HojaTarea tarea={tarea} salud={salud} alCerrar={() => setTarea(null)} alCambiar={() => dia.recargar(true)}
        darConsentimiento={async () => { await api.darConsentimientos(['datos_salud']); recargarConsentimientos?.(); }} />}
    </section>
  );
}

// (belleza de hoy) Al bajar por la pantalla, el botón de empezar se queda a mano: una barra fina sobre las pestañas con
// el nombre de la sesión, que sale cuando el botón grande ya no se ve y se va al volver arriba.
function BarraEmpezar({ nombre, empezada, abrir }) {
  const [fuera, setFuera] = useState(false);
  useEffect(() => {
    const boton = document.querySelector('.hero-dia .btn-hero');
    if (!boton || typeof IntersectionObserver === 'undefined') return undefined;
    // solo cuenta si se ha ido por arriba (al bajar): si aún no ha entrado en pantalla, no hace falta
    const o = new IntersectionObserver(([x]) => setFuera(!x.isIntersecting && x.boundingClientRect.bottom < 0));
    o.observe(boton);
    return () => o.disconnect();
  }, []);
  // (belleza A5) mientras se ve, el final de Hoy le deja su hueco (encima de la barra)
  useMarcaPagina('hay-a-mano', fuera);
  return (
    <>
      {fuera && (
        <button class="hoy-a-mano" onClick={abrir}>
          <span class="hoy-a-mano-texto"><span class="mini">{empezada ? 'A medias' : 'Tu sesión'}</span>{' '}<strong>{nombre}</strong></span>{' '}
          <span class="hoy-a-mano-ir"><Icono n="play" />{empezada ? 'Continuar' : 'Empezar'}</span>
        </button>
      )}
    </>
  );
}

// (belleza 557 ◆, v0.300) Lo siguiente, encima de la barra: cuando «Tu día» ya se ha ido por arriba (al bajar por Hoy), una
// cápsula como la de la sesión lleva lo próximo de la lista; tocarla hace lo mismo que su fila. Con un navegador automático
// solo sale si la prueba lo pide («fbe-probar-siguiente»): las pruebas de siempre bajan por Hoy sin contar con ella.
const pideSiguiente = () => { try { return !navigator.webdriver || localStorage.getItem('fbe-probar-siguiente') === '1'; } catch { return true; } };
function LoSiguiente({ item, ir }) {
  const [fuera, setFuera] = useState(false);
  useEffect(() => {
    const lista = document.querySelector('.tu-dia');
    if (!lista || typeof IntersectionObserver === 'undefined' || !pideSiguiente()) return undefined;
    // (con el margen de abajo sin fin, «no se ve» solo puede ser «se ha ido por arriba»: así vale también cuando se llega
    // de un salto, sin pasar por delante de la lista; un vigilante solo avisa cuando cambia)
    const o = new IntersectionObserver(([x]) => setFuera(!x.isIntersecting), { rootMargin: '0px 0px 100000px 0px' });
    o.observe(lista);
    return () => o.disconnect();
  }, []);
  useMarcaPagina('hay-a-mano', fuera);
  if (!fuera) return null;
  return (
    <button class="hoy-a-mano kd-sigue" onClick={ir} aria-label={`Tu día: ${item.texto}`}>
      <span class="hoy-a-mano-texto"><span class="mini">Tu día</span><strong>{item.texto}</strong></span>
      <span class="hoy-a-mano-ir kd-sigue-ir" aria-hidden="true"><Icono n="derecha" /></span>
    </button>
  );
}

// Anillo pequeño de «Tu día»: cuánto de lo de hoy está hecho
function AnilloDia({ hechas, total }) {
  const R = 10, C = 2 * Math.PI * R;
  const f = total ? hechas / total : 0;
  return (
    <svg class={`anillo-dia ${total && hechas >= total ? 'todo' : ''}`} viewBox="0 0 26 26" aria-hidden="true">
      <circle class="pista" cx="13" cy="13" r={R} />
      <circle class="lleno" cx="13" cy="13" r={R} stroke-dasharray={C} stroke-dashoffset={C * (1 - f)} transform="rotate(-90 13 13)" />
    </svg>
  );
}

// Lo que el coach ha contestado y aún no has leído
function Respuestas({ noLeidos, programa, releer, abrirSesion }) {
  const { atleta } = useApp();
  const [abierta, setAbierta] = useState(null);
  const sesiones = Object.values(programa?.sesiones || {}).flat();
  const grupos = [];
  for (const c of noLeidos) {
    const clave = c.sesion_id || c.checkin_id || c.archivo_id || 'general';
    let g = grupos.find((x) => x.clave === clave);
    if (!g) { g = { clave, c, n: 0 }; grupos.push(g); }
    g.n++;
  }
  const titulo = (c) => {
    if (c.sesion_id) return sesiones.find((s) => s.id === c.sesion_id)?.nombre || 'Una sesión';
    if (c.checkin_id) return 'Tu check-in';
    if (c.archivo_id) return 'Tu vídeo de técnica';
    return 'Mensaje de tu coach';
  };
  return (
    <section class="panel respuestas" aria-label="Respuestas de tu coach">
      <div class="panel-pad separa"><strong><Icono n="mensaje" /> Tu coach te ha respondido</strong></div>
      <ul class="lista">
        {grupos.map(({ clave, c, n }) => (
          <li key={clave}>
            <button class="respuesta respuesta-coach" onClick={() => setAbierta(c)}>
              <img class="respuesta-lobo" src={LOBO} alt="" width="36" height="36" aria-hidden="true" />
              <span class="respuesta-cab"><span class="nombre">{titulo(c)}</span><span class="mini terciario">{cuando(c.creado_en)}</span></span>
              <span class="detalle">«{c.texto.length > 90 ? c.texto.slice(0, 88) + '…' : c.texto}»{n > 1 ? ` y ${n - 1} más` : ''}</span>
            </button>
          </li>
        ))}
      </ul>
      {abierta && (
        <Hoja titulo={titulo(abierta)} alCerrar={() => { setAbierta(null); releer(); }}>
          {abierta.archivo_id && <ArchivoDe id={abierta.archivo_id} />}
          <Hilo atletaId={atleta.id} sesionId={abierta.sesion_id} checkinId={abierta.checkin_id} archivoId={abierta.archivo_id} />
          {abierta.sesion_id && sesiones.some((s) => s.id === abierta.sesion_id) && (
            <button class="btn" onClick={() => { const id = abierta.sesion_id; setAbierta(null); abrirSesion(id); }}>Abrir la sesión</button>
          )}
        </Hoja>
      )}
    </section>
  );
}

function ArchivoDe({ id }) {
  const { api, atleta } = useApp();
  const a = useCarga(() => api.archivos(atleta.id).then((l) => l.find((x) => x.id === id) || null), [id]);
  return a.datos ? <VerArchivo archivo={a.datos} /> : null;
}

// Aviso para instalar la app en el móvil (solo fuera de la demo y si aún no está instalada)
function AvisoInstalar() {
  const { modo, atleta, propio } = useApp();
  const [cerrado, setCerrado] = usePreferencia('fbe-aviso-instalar', false);
  const [appStoreVisto, setAppStoreVisto] = usePreferencia('fbe-aviso-appstore', false);
  const [ver, setVer] = useState(false);
  // (10/12/2026) en un iPhone, con la app ya en el App Store: invitar a descargarla (también a quien ya tiene la web en la
  // pantalla de inicio, que es a quien más le sirve). Sale también en la demo, para verlo
  const enlace = enlaceAppStore();
  if (!appStoreVisto && ofrecerAppStore({ enlace, ios: esIOS(), enLaApp: dentroDeLaApp(), atleta, propio })) return <AvisoAppStore enlace={enlace} alCerrar={() => setAppStoreVisto(true)} />;
  const instalada = typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone);
  if (modo === 'demo' || cerrado || instalada) return null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const prompt = window.__fbeInstalar;
  // (belleza 193) con su ilustración (el móvil en la mesilla), en lugar del icono
  const conImg = hayImagen('estado-instalar');
  return (
    <div class={`aviso-instalar${conImg ? ' amb-con-img' : ''}`}>
      {conImg ? <Imagen id="estado-instalar" clase="amb-instalar-img" tamanos="72px" alternativa={<Icono n="movil" />} /> : <Icono n="movil" />}
      <div class="pila-s">
        <strong>Ponla en tu pantalla de inicio</strong>
        <span class="peq secundario">Se abre como una app, a pantalla completa, y funciona sin cobertura.</span>
        {ver && (ios
          ? <span class="peq">En Safari, toca <strong>Compartir</strong> y luego <strong>Añadir a pantalla de inicio</strong>.</span>
          : <span class="peq">En Chrome, toca el menú <strong>⋮</strong> y luego <strong>Instalar aplicación</strong>.</span>)}
        <span class="fila-envolver">
          {prompt && !ios
            ? <button class="btn btn-peq btn-primario" onClick={async () => { try { await prompt.prompt(); } catch { /* */ } window.__fbeInstalar = null; setCerrado(true); }}>Instalar</button>
            : !ver && <button class="btn btn-peq" onClick={() => setVer(true)}>Cómo se hace</button>}
          <button class="btn btn-peq plano" onClick={() => setCerrado(true)}>Ahora no</button>
        </span>
      </div>
    </div>
  );
}

// Hoy de quien solo lleva la nutrición (v0.26): su menú de hoy, su nutrición, hábitos y peso
function ContenidoNutricion({ irA, checkinSemana, salud, recargarConsentimientos, entre = null, sinBienvenida = false, deCoach = null }) {
  const { api, atleta, propio } = useApp();
  const checkinHecho = !!checkinSemana.datos?.checkin;
  // (diseño, tanda 14) la bienvenida del día también para quien solo lleva nutrición: su menú de hoy, las comidas hechas
  // y la semana. Pide lo mismo que piden «Tu menú de hoy» y «Nutrición de hoy» (solo el día que sale la bienvenida).
  const [verDia, cerrarDia, masDia] = useBienvenida(sinBienvenida ? null : api.uid());
  // (belleza 438) en «A veces»: quien solo lleva nutrición no tiene nada que contar al abrir
  useEffect(() => { if (masDia.espera) masDia.resolver(false); }, [masDia.espera]);
  const hoy = hoyISO();
  const conPanel = verDia && !!salud;
  const paraDia = useCarga(() => (conPanel ? Promise.all([api.menuSemana(atleta.id, hoy).catch(() => []), api.resumenNutricion(atleta.id, hoy, { entrenaHoy: false }).catch(() => null)]) : Promise.resolve(null)), [atleta.id, conPanel]);
  // (v0.292) el panel se calcula en el trozo de la bienvenida (logica/bienvenida-panel.js): aquí, solo con qué
  const panelDia = conPanel && paraDia.datos ? {
    nutricion: true, menu: (paraDia.datos[0] || []).filter((e) => e.fecha === hoy), objetivo: paraDia.datos[1]?.objetivoHoy || null, semana: paraDia.datos[1]?.semana || null,
  } : null;
  return (
    <>
      {verDia && <BienvenidaDia nombre={atleta.nombre} atletaId={atleta.id} datos={{ estado: 'nutricion' }} paraPanel={panelDia} ajustarAnimo={(t) => sinTuCoach(t, atleta)} alCerrar={cerrarDia} marca={esPorSuCuenta(atleta) ? 'FBE Esencial' : 'FBE Equipo'} />}
      <Reserva id="hoy-menu"><MenuHoy irA={irA} salud={salud} heroe darConsentimiento={async () => { await api.darConsentimientos(['datos_salud']); recargarConsentimientos?.(); }} /></Reserva>
      {deCoach}
      {/* (YouTube) un directo de tu coach: desde el día antes y, a su hora, para verlo aquí (en FBE Esencial, solo con «El directo de dudas» encendido: lo pone HoyEsencial) */}
      {!propio && !esPorSuCuenta(atleta) && <DirectoHoy />}
      {entre}
      {salud && <Reserva id="hoy-nutricion"><NutricionHoy /></Reserva>}
      {salud && <Reserva id="hoy-habitos"><HabitosHoy /></Reserva>}
      {salud && !ajuste('ocultar')?.peso && <Reserva id="hoy-peso"><PesoHoy irA={irA} /></Reserva>}
      {salud && !checkinHecho && diaDeCheckin() && (
        <button class="nota-coach" style="border:0;text-align:left;cursor:pointer" onClick={() => irA('checkin')}>
          <Icono n="checkin" /><div><strong>Check-in semanal pendiente.</strong> Un minuto: peso, sueño, energía y cómo vas.</div>
        </button>
      )}
      {urlSegura(atleta.notion_url) && <a class="btn btn-ancho plano" href={urlSegura(atleta.notion_url)} target="_blank" rel="noopener">Abrir mi página de Notion</a>}
    </>
  );
}

function Contenido({ p, atleta, abrirSesion, irA, checkinSemana, salud, noLeidos, recargar, entre, tuDia = null, deCoach = null, sinBienvenida = false, esencial = null, alVerPrimera = null, trasHeroe = null }) {
  const { api, propio, cola } = useApp();
  const constancia = useCarga(() => api.constancia(atleta.id).catch(() => null), [atleta.id, p], { recuerdo: `constancia:${atleta.id}` });
  // v0.68: la bienvenida del día (la primera vez que abre la app hoy; nunca con una sesión a medias ni en el modo atleta del coach)
  const [verDia, cerrarDia, masDia] = useBienvenida(sinBienvenida ? null : api.uid(), { sesionEnCurso: !!leerEnCurso(atleta.id) });
  const [planAbierto, setPlanAbierto] = useState(false);
  const [bloqueAbierto, setBloqueAbierto] = useState(false);
  const [carreraAbierta, setCarreraAbierta] = useState(false);  // (v0.133) «Tu carrera»
  // (v0.140) Hoy a tu gusto: el orden y lo oculto, en este móvil (por cuenta: el coach en su modo atleta tiene el suyo)
  const [panel, fijarPanel] = usePreferencia(`fbe-hoy-panel:${api.uid()}`, null);
  const P = leerPanel(panel);
  const [ordenando, setOrdenando] = useState(false);
  // v0.52: la pantalla de la racha y, al llegar a un hito (4, 8, 12, 26 o 52 semanas), su momento, una vez en este móvil
  const [verRacha, setVerRacha] = useState(false);
  const [hito, hitoVisto] = useHitoRacha(atleta.id, constancia.datos ? constancia.datos.racha : null);
  // (v0.207) y por turnos con la hoja de las medallas nuevas: una celebración a la vez (turno-celebracion.js)
  // (belleza 436, v0.291) y nunca encima de la bienvenida del día: espera a que se cierre
  const turnoHito = useTurnoCelebracion(!!hito && !verRacha && !verDia);
  // Detalle de la siguiente sesión (ejercicios, duración): lo usan la tarjeta del día y la lista de debajo
  const hoy = hoyISO();
  const semana = p.actual;
  // (v0.218) «la carrera va por calendario» (microciclos y plan de carrera): la semana del microciclo, con su fuerza; las
  // carreras, las de esta semana de calendario, aparte (de la semana del programa en que estén)
  const carril = !!p.carril;
  const sesiones = semana ? (p.sesiones[semana.id] || []).filter((s) => !(carril && esCarrera(s))) : [];
  const carreras = carril ? carrerasDeLaSemana(p, hoy) : [];
  const toca = semana ? queToca(sesiones, semana, hoy) : { siguiente: null };
  const siguiente = toca.siguiente;
  // (v0.65) con lo apuntado sin conexión encima («Continuar sesión» y las series hechas, también sin cobertura)
  const conCola = (d) => sesionConCola(d, cola.operaciones());
  // (2/1/2027) al abrir la app, de la copia del móvil sin esperar a la base (alInstante); lo de la base llega enseguida y se pone en su sitio
  const det = useCarga(() => (siguiente ? api.sesion(siguiente.id, atleta.id, { alInstante: true }).then(conCola) : Promise.resolve(null)), [siguiente?.id],
    { copia: siguiente ? CLAVES_COPIA.sesion(siguiente.id) : null, transformar: conCola, recuerdo: siguiente ? `sesion-hoy:${atleta.id}:${siguiente.id}` : null });
  // (2/1/2027) la tarjeta de arriba está entera cuando llega lo de la sesión de hoy: se apunta cuánto ha tardado desde que se abrió la app
  useEffect(() => { if (!det.cargando) hitoPortada(); }, [det.cargando]);
  // v0.50: la tarjeta de arriba según cómo va el día (entreno, descanso, hecha, semana completa o sin semana)
  const e0 = estadoHoy({ bloque: p.bloque, semana, sesiones, hoy });
  // v0.53: con objetivo de días por semana (microciclos), la semana de lunes a domingo con ese objetivo: la de la
  // constancia (de todos sus bloques) o, mientras carga, la de este bloque. La sesión que sigue es la de su microciclo
  // (p.actual ya es el que le toca); con la semana natural hecha, la tarjeta de arriba dice «Semana hecha» y cuál sigue.
  const dias = p.diasSemana || null;
  const natural = !dias ? null : constancia.datos ? constancia.datos.actual
    : semanaEnCurso(semanasObjetivo({ diasSemana: dias, sesiones: Object.values(p.sesiones || {}).flat(), semanas: p.semanas || [], hoy }), hoy);
  const e = natural?.completa && !['sin_semana', 'semana'].includes(e0.tipo) ? { ...e0, tipo: 'semana', siguienteMicrociclo: e0.siguiente || toca.siguiente } : e0;
  // (diseño, tanda 20) La semana completa se celebra una vez: confeti la primera vez que Hoy la enseña (y la tarjeta
  // lo recuerda, por atleta y semana), no cada vez que se vuelve. Con «reducir movimiento», el confeti no sale.
  const [semanaCelebrada, setSemanaCelebrada] = usePreferencia('fbe-semana-celebrada', null);
  // (capítulo de distribución, punto 6) «Empezar por la que se saltó», contestada esta semana
  const [saltadaVista, setSaltadaVista] = usePreferencia('fbe-saltada-vista', null);
  // (diseño, tanda 47) se vuelve del resumen de la sesión recién terminada («Volver a hoy»): la tarjeta lo celebra una vez
  const recienHecha = useRef(null);
  // (vista 285) con el móvil inclinado (si se puede: inclinacion.js), el cielo y la escena se mueven distinto
  // (con una referencia que avisa: la tarjeta no siempre está en el primer pintado)
  const quitarIncl = useRef(null);
  const heroRef = useRef((el) => {
    quitarIncl.current?.();
    quitarIncl.current = el ? seguirInclinacion(el, (h, x, y) => { h.style.setProperty('--incl-x', x.toFixed(3)); h.style.setProperty('--incl-y', y.toFixed(3)); }) : null;
  }).current;
  if (recienHecha.current === null) { try { recienHecha.current = sessionStorage.getItem('fbe-recien-hecha') === '1'; sessionStorage.removeItem('fbe-recien-hecha'); } catch { recienHecha.current = false; } }
  // (con objetivo de días por semana, se espera a la constancia: la clave lleva el lunes de la semana natural)
  // (v0.200) el estreno del bloque (su primera semana, el primer día y el siguiente) y la fiesta de fin de año
  const estreno = semana?.numero === 1 && !!semana.fecha_inicio && diasEntre(semana.fecha_inicio, hoy) >= 0 && diasEntre(semana.fecha_inicio, hoy) <= 1;
  const fiesta = fiestaAhora() ? (hoy.slice(5) === '01-01' ? `¡Feliz ${hoy.slice(0, 4)}!` : '¡Último día del año!') : null;
  const claveSemana = e.tipo === 'semana' && semana && (!dias || constancia.datos) ? `${atleta.id}:${semana.id}:${natural?.lunes || semana.fecha_inicio || ''}` : null;
  useEffect(() => {
    if (!claveSemana || semanaCelebrada === claveSemana) return;
    setSemanaCelebrada(claveSemana);
    // (v0.200) con su fanfarria, si celebra las semanas con todo y tiene el sonido puesto
    const t = setTimeout(() => lanzarConfeti({ vibracion: 'anillo', momento: 'semana', sonido: ['hito', { tipo: 'semana' }] }), 420);
    return () => clearTimeout(t);
  }, [claveSemana]);
  // (Widgets, 11/12/2026) la sesión de hoy y la semana, para los widgets de la app de iPhone (solo en la app; también en el
  // modo atleta del coach, que es su propia ficha). Con lo que ya ha calculado Hoy, sin consultas nuevas (logica/widgets.js).
  const sigueW = e.tipo === 'semana' ? (e.siguienteMicrociclo || null) : (e.siguiente || siguiente || null);
  const ejW = det.datos && sigueW && siguiente?.id === sigueW.id ? (det.datos.ejercicios || []) : [];
  const resW = ejW.length ? resumenPautas(ejW) : null;
  usePiezaWidget('hoy', {
    hoy, tipo: e.tipo, nombre: sigueW?.nombre || null, minutos: resW?.minutos || 0, ejercicios: resW?.ejercicios || 0,
    pautas: ejW.map((x) => ({ nombre: x.ejercicio?.nombre || x.nombre || '', series: x.series, reps_min: x.reps_min ?? null, reps_max: x.reps_max ?? null })),
    hechaHoy: e.hechaHoy?.nombre || null, semanaN: semana?.numero || null, bloque: nombreBloque(p.bloque?.nombre) || null, todoHecho: !!(dias && natural && !natural.completa),
  });
  usePiezaWidget('semana', !semana ? null : {
    hoy, diasHechos: Object.values(p.sesiones || {}).flat().filter((s) => s.completada && s.fecha_realizada).map((s) => s.fecha_realizada),
    diasPrevistos: sesiones.filter((s) => !s.completada).map((s) => diaPrevistoValido(s, semana)).filter(Boolean),
    hechas: dias && natural ? natural.hechas : sesiones.filter((s) => s.completada).length, total: dias && natural ? natural.objetivo : sesiones.length,
    racha: constancia.datos?.racha ?? null,
  });
  // (mejoras nativas, 11/12/2026) lo de mañana, para los widgets pasada la medianoche si no se abre la app: la sesión que
  // toca según el plan (la semana, el bloque y su número los pone ui/widgets-app.js de las dos piezas de arriba). Solo si
  // mañana sigue en esta semana del plan y sin objetivo de días por semana (ahí depende de lo que haga hoy)
  const mananaW = sumarDias(hoy, 1);
  const eM = semana?.fecha_inicio && !dias && semana.fecha_inicio <= mananaW && mananaW <= sumarDias(semana.fecha_inicio, 6) ? estadoHoy({ bloque: p.bloque, semana, sesiones, hoy: mananaW }) : null;
  usePiezaWidget('manana', !eM || eM.tipo === 'sin_semana' ? null : { fecha: mananaW, tipo: eM.tipo, nombre: eM.siguiente?.nombre || null });
  // (FBE Esencial) quien va por su cuenta, sin plan o antes de su lunes: la tarjeta de antes de empezar (cuestionario,
  // visto bueno y la fecha); sin la sesión de hoy ni la lista de la semana (la ve en Semana)
  const esperaEsencial = !!esencial && !!p.bloque?.fecha_inicio && p.bloque.fecha_inicio > hoy;
  if (e.tipo === 'sin_semana' || esperaEsencial) {
    return (
      <>
        {esencial ? <HeroEsencial p={p} cuestionario={esencial.cuestionario} abrirCuestionario={esencial.abrirCuestionario} recargarPrograma={recargar} irA={irA} />
          : <HeroEspera bloque={p.bloque} notion={urlSegura(atleta.notion_url)} irA={irA} propio={propio} />}
        {trasHeroe}
        {/* (vista 258) como con semana: «Tu día» y, debajo, lo de tu coach (sus respuestas, sus avisos y su directo) */}
        {tuDia}
        <Reserva id="hoy-de-coach">
          <Tramo titulo={esPorSuCuenta(atleta) ? 'De Pelayo' : 'De tu coach'} apilado>
            {deCoach}
            {/* (YouTube) un directo de tu coach: desde el día antes y, a su hora, para verlo aquí (en FBE Esencial, solo con «El directo de dudas» encendido: lo pone HoyEsencial) */}
            {!propio && !esPorSuCuenta(atleta) && <DirectoHoy />}
          </Tramo>
        </Reserva>
        {entre}
        {salud && conNutricion(atleta) && <MenuHoy irA={irA} salud={salud} compacto />}
        {salud && conNutricion(atleta) && <NutricionHoy />}
      </>
    );
  }
  // Con plan: la de hoy, una atrasada o la próxima prevista; sin plan, la primera pendiente
  const enSemana = !!semana.fecha_inicio && semana.fecha_inicio <= hoy && hoy <= sumarDias(semana.fecha_inicio, 6);
  const descanso = e.tipo === 'descanso';
  const previsto = siguiente && diaPrevistoValido(siguiente, semana);
  // (capítulo de distribución, punto 6) la sesión que se quedó sin hacer la semana pasada: se propone empezar por ella
  // (una vez por semana; si acepta, se le pone hoy como día previsto y el plan de siempre hace el resto)
  const saltada = e.tipo === 'entreno' && enSemana && !propio && saltadaVista !== semana.id
    ? sesionSaltada({ semanas: p.semanas || [], sesiones: p.sesiones || {}, actual: semana, hoy, microciclos: !!dias, cuenta: (s) => !esCarrera(s) }) : null;
  const empezarPorSaltada = async () => {
    for (const c of cambiosSaltada(saltada, semana, hoy)) await cola.enviar({ tipo: 'sesion', datos: { id: c.id, cambios: { dia_previsto: c.dia_previsto } }, atletaId: atleta.id });
    setSaltadaVista(semana.id);
    recargar();
  };
  const hechas = sesiones.filter((s) => s.completada).length;
  const cardioCal = carril ? null : cardioDelCalendario(p, hoy);
  const proximaCarrera = carreras.find((x) => !x.sesion.completada && x.sesion.dia_previsto === hoy) || carreras.find((x) => !x.sesion.completada && (!x.sesion.dia_previsto || x.sesion.dia_previsto >= hoy)) || null;
  const checkinHecho = !!checkinSemana.datos?.checkin;
  const checkinCorto = !esPorSuCuenta(atleta) && !!checkinSemana.datos?.recientes && cabeCorto(checkinSemana.datos.apartados) && !tocaCompleto(checkinSemana.datos.recientes, semanaCheckin(hoyISO()));
  const conMensajes = new Set(noLeidos.map((c) => c.sesion_id).filter(Boolean));
  // (belleza 570) la sesión prevista para mañana, de noche (dentro de la semana que se ve)
  const manana = enSemana && atleta.estado !== 'baja' && new Date().getHours() >= MANANA_DESDE_H
    ? sesiones.find((s) => !s.completada && diaPrevistoValido(s, semana) === sumarDias(hoy, 1)) || null : null;

  const ejercicios = det.datos?.ejercicios || [];
  const empezada = ejercicios.some((e) => e.hechas.length);

  // (la bienvenida del día: con lo que ya carga Hoy, sin consultas nuevas)
  const datosDia = constancia.datos ? {
    primeraVez: !constancia.datos.algunaVez, ultimoDia: constancia.datos.ultimoDia || null, haceMucho: !!constancia.datos.algunaVez && !constancia.datos.ultimoDia,
    racha: constancia.datos.racha || 0, estado: e.tipo, toca: e.tipo === 'entreno' ? (e.siguiente?.nombre || siguiente?.nombre || null) : null,
  } : null;
  // (tanda 11 de diseño) y su panel: lo que toca o lo siguiente, la semana, la racha, el bloque y sus últimas 12 semanas
  const sigue = e.tipo === 'semana' ? (e.siguienteMicrociclo || null) : (e.siguiente || siguiente || null);
  const resumenSigue = sigue && det.datos && siguiente?.id === sigue.id ? resumenPautas(ejercicios) : null;
  // (el atleta solo ve las semanas ya publicadas: cuántas tiene el bloque sale de sus fechas, si las tiene)
  const semanasBloque = p.bloque?.fecha_inicio && p.bloque?.fecha_fin && p.bloque.fecha_fin >= p.bloque.fecha_inicio ? Math.ceil((diasEntre(p.bloque.fecha_inicio, p.bloque.fecha_fin) + 1) / 7) : null;
  // (v0.292: se calcula en el trozo de la bienvenida, logica/bienvenida-panel.js; aquí, solo con qué)
  const panelDia = verDia && constancia.datos ? {
    hoy, estado: e.tipo, racha: constancia.datos.racha || 0, semanas: constancia.datos.semanas || [],
    ultimoDia: constancia.datos.ultimoDia || null, primeraVez: !constancia.datos.algunaVez, haceMucho: !!constancia.datos.algunaVez && !constancia.datos.ultimoDia,
    sigue: sigue ? { nombre: sigue.nombre, minutos: resumenSigue?.minutos || 0, ejercicios: resumenSigue?.ejercicios || 0, grupos: (resumenSigue?.grupos || []).map((g) => NOMBRE_GRUPO[g] || g),
      ...(resumenSigue ? { tipo: sigue.tipo || 'fuerza', patron: resumenSigue.patrones?.[0] || null } : {}) } : null,
    semana: natural ? { hechas: natural.hechas, objetivo: natural.objetivo } : { hechas, objetivo: sesiones.length },
    bloque: semana?.numero ? { semana: semana.numero, de: semanasBloque, nombre: nombreBloque(p.bloque?.nombre) || null, estreno, conociendo: !propio && esPorSuCuenta(atleta) && p.bloque?.nombre === NOMBRE_PRIMERAS_4 && semana.numero <= 4 } : null,
    // (belleza 410-418, v0.292) la semana con sus días, la sesión con su dibujo, la hecha hoy y el récord de estos días
    diasHechos: Object.values(p.sesiones || {}).flat().filter((s) => s.completada && s.fecha_realizada).map((s) => s.fecha_realizada),
    diasPrevistos: sesiones.filter((s) => !s.completada).map((s) => diaPrevistoValido(s, semana)).filter(Boolean),
    hechaHoy: e.hechaHoy?.nombre || null, record: leerRecord(atleta.id),
  } : null;
  // (belleza 428) lo que le espera dentro, en dos fichas como mucho: su revisión de la semana, un vídeo revisado o mensajes
  const mensajesDia = noLeidos.filter((c) => api.esMensaje(c)).length;
  const esperanDia = verDia ? [
    noLeidos.some((c) => !api.esMensaje(c) && c.checkin_id) ? { id: 'revision' } : null,
    noLeidos.some((c) => !api.esMensaje(c) && c.archivo_id) ? { id: 'video' } : null,
    mensajesDia > 0 ? { id: 'mensajes', n: mensajesDia } : null,
  ].filter(Boolean).slice(0, 2) : null;
  // (belleza 437) el hito de racha de hoy va dentro de la bienvenida (su ficha lo abre); si se cierra sin abrirlo, queda visto
  const hitoDentro = useRef(false);
  if (verDia && hito) hitoDentro.current = true;
  const abrirHitoDeDia = useRef(false);
  const cerrarBienvenida = () => { if (hitoDentro.current && !abrirHitoDeDia.current && hito) hitoVisto(); cerrarDia(); };
  // (belleza 438) con «Bienvenida del día» en «A veces», solo si hay algo que contar: un hito, el estreno de un bloque, la
  // semana completa, la primera vez, la vuelta tras unos días, un récord de estos días o tu cumpleaños
  useEffect(() => {
    if (!masDia.espera || !constancia.datos) return;
    const c = constancia.datos, rec = leerRecord(atleta.id);
    let cumple = null;
    try { cumple = localStorage.getItem('fbe-portada-cumple'); } catch { /* sin almacenamiento */ }
    masDia.resolver(!!hito || estreno || e.tipo === 'semana' || !c.algunaVez || (c.ultimoDia ? diasEntre(c.ultimoDia, hoy) >= 4 : true)
      || (!!rec && diasEntre(rec.fecha, hoy) >= 0 && diasEntre(rec.fecha, hoy) <= 2) || cumple === hoy.slice(5));
  }, [masDia.espera, !!constancia.datos]);
  // (v0.140) Las secciones de debajo, cada una con su condición de siempre; el orden y lo oculto, los del atleta
  const tarjetaMes = <Reserva id="hoy-mes"><TarjetaMes salud={salud} /></Reserva>;
  const tarjetaMito = <Reserva id="hoy-mito"><MitoDeLaSemana /></Reserva>;
  const bloquesHoy = {
    sesion: e.tipo === 'entreno' && siguiente ? (
      <Plegable id="sesion" titulo="Lo que vas a hacer" icono="hoy" abiertaDeSerie={esPorSuCuenta(atleta)} detalle={ejercicios.length ? `${ejercicios.length} ${ejercicios.length === 1 ? 'ejercicio' : 'ejercicios'}, uno a uno` : 'La sesión que te toca'}>
        <SiguienteSesion sesion={siguiente} ejercicios={ejercicios} cargando={det.cargando && !det.datos} />
      </Plegable>
    ) : null,
    semana: (
      <Plegable id="semana" titulo="Esta semana" icono="semana" detalle={`${dias && natural ? natural.hechas : hechas} de ${dias && natural ? natural.objetivo : sesiones.length} sesiones hechas`}>
      <section class="seccion">
        <div class="seccion-cab">
          <h2>Esta semana</h2>
          <span class="fila-envolver">
            <button class="btn-texto" onClick={() => setBloqueAbierto(true)}><Icono n="semana" /> Tu bloque</button>
            {enSemana && sesiones.some((s) => !s.completada) && <button class="btn-texto" onClick={() => setPlanAbierto(true)}><Icono n="calendario" /> {sesiones.some((s) => diaPrevistoValido(s, semana)) ? 'Tu plan' : 'Planificar'}</button>}
          </span>
        </div>
        <div class="semana-dias">
          {sesiones.map((s) => <DiaSesion key={s.id} sesion={s} semana={semana} actual={e.tipo === 'entreno' && s.id === siguiente?.id} mensajes={conMensajes.has(s.id)} abrir={() => abrirSesion(s.id)} />)}
        </div>
        {/* v0.218: la carrera por calendario, la de esta semana (la fuerza, arriba, la de su microciclo) */}
        {carreras.length > 0 && (
          <>
            <p class="peq secundario cardio-cal">Tu carrera de esta semana</p>
            <div class="semana-dias">
              {carreras.map(({ sesion: s, semana: w }) => <DiaSesion key={s.id} sesion={s} semana={w} actual={false} carrera mensajes={conMensajes.has(s.id)} abrir={() => abrirSesion(s.id)} />)}
            </div>
          </>
        )}
        {/* v0.175: con microciclos, el cardio de la semana del calendario aunque quede fuerza de la anterior */}
        {cardioCal && (
          <>
            <p class="peq secundario cardio-cal">Tu cardio de esta semana (semana {cardioCal.semana.numero})</p>
            <div class="semana-dias">
              {cardioCal.sesiones.map((s) => <DiaSesion key={s.id} sesion={s} semana={cardioCal.semana} actual={false} mensajes={conMensajes.has(s.id)} abrir={() => abrirSesion(s.id)} />)}
            </div>
          </>
        )}
      </section>
      </Plegable>
    ),
    // (v0.142) el tiempo para salir: si lo que toca es cardio de fuera, o si corre (carrera)
    tiempo: (e.tipo === 'entreno' && deFuera(siguiente?.cardio)) || (conCarrera(atleta) && !propio)
      ? <SeccionTiempo modalidad={e.tipo === 'entreno' && deFuera(siguiente?.cardio) ? siguiente.cardio.modalidad : 'carrera'} ocultar={() => fijarPanel(alternarSeccion(panel, 'tiempo'))} />
      : null,
    // (v0.218) con la carrera por calendario, debajo, la próxima de esta semana (la de hoy, si toca), para abrirla de un toque
    carrera: conCarrera(atleta) && !propio ? (
      <>
        <CarreraHoy abrir={() => setCarreraAbierta(true)} />
        {proximaCarrera && (
          <div class="carrera-proxima">
            <p class="peq secundario cardio-cal">{proximaCarrera.sesion.dia_previsto === hoy ? 'Hoy toca correr' : 'Tu próxima carrera'}</p>
            <div class="semana-dias">
              <DiaSesion sesion={proximaCarrera.sesion} semana={proximaCarrera.semana} actual={proximaCarrera.sesion.dia_previsto === hoy} carrera mensajes={conMensajes.has(proximaCarrera.sesion.id)} abrir={() => abrirSesion(proximaCarrera.sesion.id)} />
            </div>
          </div>
        )}
      </>
    ) : null,
    menu: salud && conNutricion(atleta) ? <Plegable id="menu" titulo="Tu menú de hoy" icono="receta" detalle="Márcalo o hazle una foto a tu plato"><MenuHoy irA={irA} salud={salud} compacto /><ApunteAlPaso guia="dieta-flexible" /></Plegable> : null,
    nutricion: salud && conNutricion(atleta) ? (
      <Plegable id="nutricion" titulo="Nutrición de hoy" icono="nutricion" abiertaDeSerie={esPorSuCuenta(atleta)} detalle="Apunta lo que has comido">
        <NutricionHoy entrenaHoy={(enSemana && (!!toca.hoy || sesiones.some((s) => s.completada && s.fecha_realizada === hoy))) || carreras.some(({ sesion: s }) => (s.completada ? s.fecha_realizada : s.dia_previsto) === hoy)} />
      </Plegable>
    ) : null,
    habitos: salud ? <Plegable id="habitos" titulo="Tus hábitos" icono="llama" detalle="Márcalos según los vas haciendo"><HabitosHoy /><ApunteAlPaso guia="sueno" /></Plegable> : null,
    peso: salud && !ajuste('ocultar')?.peso ? <Plegable id="peso" titulo="Tu peso" icono="bascula" detalle="Apúntalo y mira cómo va tu tendencia"><PesoHoy irA={irA} /><ApunteAlPaso guia="composicion" /></Plegable> : null,
  };
  const disponibles = Object.keys(bloquesHoy).filter((id) => bloquesHoy[id]);
  const { visibles, ocultas: ocultasAbajo } = seccionesHoy(panel, disponibles);
  const ocultasHoy = [...(propio ? [] : ['mes', 'mito'].filter((id) => P.ocultas.has(id))), ...ocultasAbajo];
  return (
    <>
      {verDia && <BienvenidaDia nombre={atleta.nombre} atletaId={atleta.id} datos={datosDia} paraPanel={panelDia} alCerrar={cerrarBienvenida} marca={esPorSuCuenta(atleta) ? 'FBE Esencial' : 'FBE Equipo'}
        ajustarAnimo={esPorSuCuenta(atleta) ? (t) => sinTuCoach(t, atleta) : null}
        hito={hito} alAbrirHito={hito ? () => { abrirHitoDeDia.current = true; cerrarDia(); } : null}
        esperan={esperanDia} alIrEspera={(id) => { cerrarBienvenida(); if (id === 'mensajes') irA('mensajes'); else setTimeout(() => { try { document.querySelector('.respuestas')?.scrollIntoView({ block: 'center', behavior: sinMovimiento() ? 'auto' : 'smooth' }); } catch { /* se queda en Hoy */ } }, 120); }}
        alEmpezarSesion={e.tipo === 'entreno' && siguiente?.id && !(esPorSuCuenta(atleta) && p?.bloque?.fecha_inicio > hoy) ? () => abrirSesion(siguiente.id) : null}
        fechaAlta={propio ? null : atleta.fecha_alta} alVerAnio={() => { cerrarBienvenida(); verTuAnio(irA); }} />}
      {/* (belleza 476, v0.295) al acabar las pantallas de la primera vez: «Tu primera sesión te espera», con su ficha */}
      {alVerPrimera && (e.tipo === 'entreno' && siguiente?.id && !esPorSuCuenta(atleta) ? (
        <PrimeraSesion alEmpezar={() => { alVerPrimera(); abrirSesion(siguiente.id); }} alVer={alVerPrimera}
          sesion={{ titulo: siguiente.nombre, arte: { nombre: siguiente.nombre, tipo: siguiente.tipo || 'fuerza', patron: resumenSigue?.patrones?.[0] || null },
            meta: [resumenSigue?.minutos > 0 ? `Unos ${resumenSigue.minutos} min` : null, resumenSigue?.ejercicios > 0 ? `${resumenSigue.ejercicios} ${resumenSigue.ejercicios === 1 ? 'ejercicio' : 'ejercicios'}` : null].filter(Boolean).join(' · ') || null }} />
      ) : <SinPrimera cerrar={alVerPrimera} />)}
      {/* (belleza 441) quien llega de un aviso o de un atajo: su saludo, en una franja que se recoge sola */}
      {masDia.franja && <FranjaSaludo nombre={atleta.nombre} alAcabar={cerrarDia} />}
      {/* (a medida, 080) lo que su coach le ha dejado escrito para hoy: el saludo, el día de pierna o la semana completa */}
      <section ref={heroRef} class={`hero-dia hero-${e.tipo}${recienHecha.current ? ' recien-hecha' : ''}`} data-tono={tonoDia({ hero: e.tipo, sesion: siguiente?.tipo, foco: semana?.foco })} aria-label={e.tipo === 'entreno' ? 'Tu sesión de hoy' : e.tipo === 'descanso' ? 'Hoy descansas' : e.tipo === 'hecha' ? 'Sesión de hoy hecha' : 'Semana completa'}>
        {/* (v0.200) el cielo de la hora detrás de todo: amanecer, día, atardecer o noche, con el sol de Madrid de cada mes */}
        <CieloHora clase="hero-cielo" conTiempo />
        {e.tipo !== 'entreno' && !hayImagen(escenaHoy(e.tipo, hoy)) && <Ilustracion n={e.tipo === 'hecha' ? 'hecha' : e.tipo === 'semana' ? 'semana' : 'descanso'} clase="hero-ilu" />}
        {/* (diseño, tanda 15) el dibujo de la sesión (el mismo de su portada), al fondo de la tarjeta: cada día, el suyo.
            Sale cuando ya se sabe qué ejercicios lleva (su patrón principal decide el dibujo): así es el mismo que verá al abrirla */}
        {/* (imágenes, tanda 8) descanso, hecha y semana completa: su escena, al fondo y a la derecha, como el dibujo */}
        {e.tipo !== 'entreno' && escenaHoy(e.tipo, hoy) && <Imagen key={escenaHoy(e.tipo, hoy)} id={escenaHoy(e.tipo, hoy)} clase="hero-arte hero-escena-img" tamanos="(min-width: 640px) 480px, 80vw" />}
        {e.tipo === 'entreno' && siguiente && det.datos && <ArteSesion nombre={siguiente.nombre} tipo={siguiente.tipo || 'fuerza'} patron={resumenSigue?.patrones?.[0] || null} clase="hero-arte" />}
        <div class="titular">
          <div class="contexto">
            <span>Bloque {p.bloque.numero}: {nombreBloque(p.bloque.nombre)}</span>
            {/* (4/12/2026, capítulo de periodización, punto 3) «Dónde estás»: la semana de cuántas, el foco y cuándo llega la descarga */}
            {(() => { const esen = esPorSuCuenta(atleta), primeras = p.bloque.nombre === NOMBRE_PRIMERAS_4;
              // (17/12/2026, «que sepa siempre qué hace», 2) FBE Esencial: la semana de su plan, la misma que dicen la nota de Pelayo
              // y su revisión, y aparte la de esta rutina (antes, «Semana 1 de 12 con esta rutina» junto a «semana 5»); sin «Foco:»
              const d = esen ? lineaSemana({ plan: semanaDelPlan(p.bloques, semana.fecha_inicio), rutina: semana.numero, primeras })
                : dondeEstas({ semana, semanas: p.semanas, bloque: dias ? null : p.bloque, esencial: false, primeras });
              // (5/12/2026, belleza 13.1, 13.3 y 13.4) y la tira de sus semanas: las pasadas, la de ahora y, en verde, la de descarga
              const m = d && /(\d+) de (\d+)/.exec(d), n = m ? Number(m[1]) : 0, t = m ? Number(m[2]) : 0;
              const tira = t >= 2 && t <= 16 ? <i class="fbA13-tira" aria-hidden="true">{Array.from({ length: t }, (_, i) => <b key={i} data-e={i + 1 < n ? 'h' : i + 1 === n ? 'a' : undefined} data-d={(p.semanas || []).some((w) => Number(w.numero) === i + 1 && w.foco === 'descarga') ? '' : undefined} />)}</i> : null;
              return d ? <><span data-donde-estas="">{d}</span>{tira}</> : <><span>Semana {semana.numero}</span>{semana.foco && <span>Foco: {NOMBRE_FOCO[semana.foco]?.toLowerCase()}</span>}</>; })()}
          </div>
          {/* (054) el objetivo del bloque, a la vista cada día */}
          {p.bloque.objetivo && <p class="hero-objetivo"><Icono n="bandera" /> {p.bloque.objetivo}</p>}
          {/* (belleza 326) FBE Esencial, en sus cuatro primeras semanas: cuánto le falta a la app para tener tus marcas */}
          {!propio && esPorSuCuenta(atleta) && p.bloque.nombre === NOMBRE_PRIMERAS_4 && semana.numero >= 1 && semana.numero <= 4 && <AroConociendo semana={semana.numero} hechas={hechas} total={sesiones.length} />}
          {/* (v0.200) los dos primeros días de un bloque nuevo, su estreno: el nombre se escribe solo */}
          {estreno && <p class="estreno-bloque"><span class="estreno-sello">Estreno</span><span class="estreno-nombre">{nombreBloque(p.bloque.nombre)}</span></p>}
          {/* (v0.200) Nochevieja y Año Nuevo, con sus fuegos detrás */}
          {fiesta && <span class="chip toca-hoy fiesta"><Icono n="estrella" />{fiesta}</span>}
          {e.tipo === 'entreno' && enSemana && toca.hoy && <span class="chip toca-hoy"><Icono n="calendario" />Hoy toca</span>}
          {e.tipo === 'descanso' && <span class="chip toca-hoy descanso"><Icono n="sueno" />Día de descanso</span>}
          {e.tipo === 'hecha' && <span class="chip toca-hoy hecha"><Icono n="hecho" />Hecha hoy</span>}
          {e.tipo === 'semana' && <span class="chip toca-hoy hecha"><Icono n="llama" />Semana completa</span>}
          {/* (belleza A16) un nombre de sesión largo se estrecha un punto (la Archivo tiene eje de anchura) antes de partirse */}
          <h2 class={e.tipo === 'entreno' && siguiente ? (siguiente.nombre.length > 20 ? 'amb-h2-estrecho amb-h2-largo' : siguiente.nombre.length > 12 ? 'amb-h2-estrecho' : undefined) : undefined}>{e.tipo === 'descanso' ? 'Hoy descansas' : e.tipo === 'hecha' ? '¡Sesión hecha!' : e.tipo === 'semana' ? (dias && natural && !natural.completa ? '¡Todo hecho!' : '¡Semana completa!') : siguiente ? siguiente.nombre : 'Semana completada'}</h2>
          {e.tipo === 'entreno' && !toca.hoy && previsto && <p class="peq secundario">{previsto > hoy ? `Prevista para ${cuandoDia(previsto, hoy)}.` : `La tenías prevista ${cuandoDia(previsto, hoy)}.`}</p>}
          {saltada && (
            <div class="pila-xs" data-saltada="">
              {/* (5/12/2026, belleza 9.6 y 9.7) con el calendario, y «Empezar por ella» como el botón principal */}
              <p class="peq secundario fbA9-salt"><Icono n="calendario" width="16" height="16" /><span>{textoSaltada(saltada)}</span></p>
              <div class="hero-acciones">
                <button type="button" class="btn btn-peq btn-sobre-hero fbA9-prim" onClick={empezarPorSaltada}>{BOTON_SALTADA}</button>
                <button type="button" class="btn btn-peq btn-sobre-hero" onClick={() => setSaltadaVista(semana.id)}>{BOTON_LA_DE_HOY}</button>
              </div>
            </div>
          )}
          {e.tipo === 'semana' && !dias && <p class="peq secundario">Has hecho las {hechas} sesiones de esta semana.</p>}
          {e.tipo === 'semana' && dias && (
            <p class="peq secundario">
              {natural ? `Semana hecha: ${natural.hechas} de ${natural.objetivo}.` : 'Has hecho todo lo que tienes publicado.'}
              {e.siguienteMicrociclo ? <> La siguiente, <strong>{e.siguienteMicrociclo.nombre}</strong>, cuando te toque.</> : natural && !natural.completa ? (esPorSuCuenta(atleta) ? ' La app te prepara lo siguiente.' : ' Tu coach publicará lo siguiente.') : ''}
            </p>
          )}
        </div>
        {semana.nota_coach && <NotaHero titulo={esencial || esPorSuCuenta(atleta) ? 'Esta semana: ' : 'Tu coach: '} texto={semana.nota_coach} />}
        {e.tipo === 'descanso' ? (
          <HeroDescanso proxima={e.proxima} hoy={hoy} abrirSesion={abrirSesion} abrirPlan={enSemana && sesiones.some((s) => !s.completada) ? () => setPlanAbierto(true) : null} />
        ) : e.tipo === 'hecha' ? (
          <HeroHecha sesion={e.hechaHoy} proxima={e.proxima} hoy={hoy} abrirSesion={abrirSesion} />
        ) : e.tipo === 'semana' ? (
          <div class="pila-s">
            {salud && !propio && !checkinHecho && <div class="hero-acciones"><button class="btn btn-grande btn-hero" onClick={() => irA('checkin')}><Icono n="checkin" /> Hacer el check-in semanal</button></div>}
            {checkinHecho && !propio && <p class="peq secundario">{esPorSuCuenta(atleta) ? 'Check-in de la semana enviado. La app te prepara lo siguiente con lo que has registrado.' : 'Check-in de la semana enviado. Tu coach prepara lo siguiente con lo que has registrado.'}</p>}
            {(checkinHecho || !salud || propio) && <div class="hero-acciones"><button class="btn btn-grande btn-hero" onClick={() => irA('progreso')}><Icono n="progreso" /> Ver tu progreso</button></div>}
            {e.hechaHoy && <div class="hero-acciones"><button class="btn btn-sobre-hero" onClick={() => abrirSesion(e.hechaHoy.id)}><Icono n="hecho" /> Ver la de hoy</button></div>}
            {e.siguienteMicrociclo && <div class="hero-acciones"><button class="btn btn-sobre-hero" onClick={() => abrirSesion(e.siguienteMicrociclo.id)}><Icono n="play" /> Adelantar {e.siguienteMicrociclo.nombre}</button></div>}
          </div>
        ) : siguiente ? (
          <>
            {(ejercicios.length > 0 || siguiente.dinamica || cardioValido(siguiente.cardio) || (det.cargando && !det.datos)) && (
              <div class="hero-meta">
                {det.cargando && !det.datos && !cardioValido(siguiente.cardio) && <span aria-hidden="true">&nbsp;</span>}
                {cardioValido(siguiente.cardio) && <span><b>{textoCardio(siguiente.cardio)}</b></span>}
                {ejercicios.length > 0 && <><span><Icono n="hoy" /><span><b>{ejercicios.length}</b> ejercicios</span></span><span><Icono n="reloj" /><span>unos <b>{duracionEstimada(ejercicios)}</b> min</span></span></>}
                {empezada && <span><Icono n="hecho" /><span><b>{ejercicios.reduce((n, x) => n + x.hechas.length, 0)}</b> series ya hechas</span></span>}
              </div>
            )}
            <div class="hero-acciones">
              <button class="btn btn-grande btn-hero" data-atajo="empezar" onClick={(ev) => { const h = ev.currentTarget.closest('.hero-dia'); abrirSesion(siguiente.id, h?.querySelector('.titular h2'), h?.querySelector('.hero-arte')); }}>
                <Icono n="play" /> {empezada ? 'Continuar sesión' : 'Empezar sesión'}
              </button>
            </div>
          </>
        ) : null}
        {(dias ? !!natural : sesiones.length > 0) && <ResumenSemana hechas={dias ? natural.hechas : hechas} total={dias ? natural.objetivo : sesiones.length} objetivo={dias} racha={constancia.datos?.racha ?? null} cargando={constancia.cargando && !constancia.datos} abrirRacha={constancia.datos ? () => setVerRacha(true) : null} />}
      </section>
      {e.tipo === 'entreno' && siguiente && <BarraEmpezar key={siguiente.id} nombre={siguiente.nombre} empezada={empezada} abrir={() => abrirSesion(siguiente.id)} />}
      <Diales sesiones={sesiones} semana={semana} siguiente={siguiente} previstaHoy={enSemana ? toca.hoy : null} ejerciciosSiguiente={ejercicios} bloques={p.bloques || []} salud={salud} hoy={hoy} alContestar={recargar}
        ocultos={P.dialesOcultos} entrenaHoy={enSemana && (!!toca.hoy || sesiones.some((s) => s.completada && s.fecha_realizada === hoy))}
        natural={dias ? { semana: natural, dias, semanas: p.semanas || [], sesionesPorSemana: p.sesiones || {} } : null} />
      {/* (17/12/2026, «que sepa siempre qué hace», 10) FBE Esencial, sus dos primeras semanas: las cifras se pueden tocar */}
      {esPorSuCuenta(atleta) && !propio && (semanaDelPlan(p.bloques, semana?.fecha_inicio) || 99) <= 2 && <p class="mini terciario hoy-pista-cifras" data-pista-cifras=""><Icono n="pregunta" width="14" height="14" /> {PISTA_CIFRAS}</p>}
      {/* (17/12/2026, 1) FBE Esencial, su primer mes: la bienvenida, los primeros pasos y los avisos de Pelayo, debajo de lo que toca */}
      {trasHeroe}

      {/* (vista 258) la tarjeta de hoy, «Empezar» y los diales, lo primero; debajo, «Tu día» (lo que toca hoy) y, después, lo
          que tu coach te deja escrito para hoy y su directo (antes, la frase iba encima y bajaba la tarjeta 150 px) */}
      {tuDia}
      {manana && <FilaManana sesion={manana} abrir={() => abrirSesion(manana.id)} />}
      <Reserva id="hoy-de-coach">
        <Tramo titulo={esPorSuCuenta(atleta) ? 'De Pelayo' : 'De tu coach'} apilado>
          {deCoach}
          {atleta.estado !== 'baja' && <FraseDeHoy estado={e.tipo} sesion={siguiente} ejercicios={ejercicios} semanaId={semana?.id} />}
          {!propio && !esPorSuCuenta(atleta) && <DirectoHoy />}
        </Tramo>
      </Reserva>
      {/* (a medida, 080) su ritmo de peso se sale de los márgenes que le puso su coach (con la tendencia de varias semanas) */}
      {atleta.estado !== 'baja' && <AvisoRitmoPeso salud={salud} />}
      {/* (v0.143) de viaje, en otra zona horaria: qué hora es en cada sitio y las notificaciones de noche */}
      <AvisoViaje />
      {/* (el directo de tu coach va arriba, con lo suyo; en FBE Esencial, solo con «El directo de dudas» encendido: lo pone HoyEsencial) */}
      {entre}
      {/* (compartir) «tu récord de ayer merece una historia», una vez y se puede quitar */}
      {!propio && <RecordatorioCompartir />}
      {/* (filosofía) de vuelta tras un parón, las dos reglas de oro */}
      {!propio && constancia.datos?.algunaVez && !constancia.datos?.ultimoDia && <GuiaSugerida ocasion="vuelta" />}
      {/* (054) una sesión que la app cerró sola (todas las series hechas, 3 horas sin tocar): pedir cómo fue */}
      <CerradasPorTi sesiones={Object.values(p.sesiones || {}).flat()} hoy={hoy} abrirSesion={abrirSesion} />
      {/* (vista 252) tus historias, en su fila: tu mes, tu año (en diciembre y enero), el bloque terminado y tu semana, una
          al lado de otra (antes, cuatro tarjetas repartidas por la pantalla) */}
      <Reserva id="hoy-informes">
        <Tramo titulo="Tus historias">
          {!propio && !P.ocultas.has('mes') && <TarjetaMes salud={salud} />}
          {!propio && <TarjetaAnio salud={salud} />}
          <BloqueTerminado salud={salud} />
          <SemanaPasada salud={salud} />
        </Tramo>
      </Reserva>
      {/* (vista 251) lo de aprender, en un estante que se desliza de lado: el mito de la semana (hasta que se lee), el vídeo
          de la semana, el apunte de hoy y la travesía (antes, uno debajo de otro: unos 600 px más de pantalla) */}
      <Reserva id="hoy-aprender">
        <Tramo titulo="Para aprender">
          {!propio && !P.ocultas.has('mito') && <MitoDeLaSemana />}
          {!propio && <VideoSemanaHoy enFila />}
          <TarjetaApuntes />
          <TarjetaTravesia compacta />
        </Tramo>
      </Reserva>
      {/* (diseño 9) Lo de debajo es detalle: va plegado en filas que se abren al tocarlas (y «Tu día» las abre al ir a ellas).
          (v0.140) en el orden que haya elegido el atleta («Ordenar Hoy»); lo que oculta, plegado al final */}
      {!propio && dentroDeLaApp() && <PiezaEquipo />}
      <Tramo titulo="El detalle de hoy" apilado>{visibles.map((id) => <Fragment key={id}>{bloquesHoy[id]}</Fragment>)}</Tramo>
      {carreraAbierta && <TuCarrera alCerrar={() => setCarreraAbierta(false)} />}
      {verRacha && <PantallaRacha racha={constancia.datos?.racha || 0} semanas={constancia.datos?.semanas || []} diasSemana={constancia.datos?.diasSemana || null} hoy={hoy} alCerrar={() => setVerRacha(false)} />}
      {turnoHito && <HitoRacha hito={hito} alCerrar={hitoVisto} />}
      {bloqueAbierto && <HojaBloque alCerrar={() => setBloqueAbierto(false)} abrirSesion={(id) => { setBloqueAbierto(false); abrirSesion(id); }} />}
      {planAbierto && (
        <Hoja titulo={`Tu plan, ${rangoSemana(semana.fecha_inicio)}`} alCerrar={() => setPlanAbierto(false)}>
          <PlanSemana semana={semana} sesiones={sesiones} alCambiar={recargar} compacto />
        </Hoja>
      )}

      {salud && !propio && !checkinHecho && siguiente && diaDeCheckin() && (
        <button class="nota-coach" style="border:0;text-align:left;cursor:pointer" onClick={() => irA('checkin')}>
          <Icono n="checkin" /><div><strong>Check-in semanal pendiente.</strong> {checkinCorto ? 'Tres toques: energía, recuperación y molestias.' : 'Un minuto: peso, sueño, energía y molestias.'}</div>
        </button>
      )}
      {ocultasHoy.length > 0 && (
        <details class="ocultas-hoy" data-ocultas-hoy="">
          <summary><Icono n="ojo" /> Lo que has ocultado ({ocultasHoy.length})<Icono n="abajo" class="plegable-flecha" /></summary>
          <div class="pila-s">{ocultasHoy.map((id) => <Fragment key={id}>{id === 'mes' ? tarjetaMes : id === 'mito' ? tarjetaMito : bloquesHoy[id]}</Fragment>)}</div>
        </details>
      )}
      <div class="ordenar-hoy-pie fac-grupo">
        <button type="button" class="btn-texto" onClick={() => setOrdenando(true)}><Icono n="ordenar" /> Ordenar Hoy</button>
        <BotonSemanaDificil />
      </div>
      {ordenando && <OrdenarHoy pref={panel} fijar={fijarPanel} disponibles={disponibles} arriba={propio ? [] : ['mes', 'mito']}
        diales={['constancia', 'carga', ...(salud ? ['llegas'] : []), ...(salud && conNutricion(atleta) ? ['comida'] : []), ...(salud ? ['pasos', 'sueno'] : [])]} alCerrar={() => setOrdenando(false)} />}
    </>
  );
}

// (vista 251, 252 y 255) Un tramo de Hoy: su título fino (se queda arriba al pasar) y sus piezas en una fila que se
// desliza de lado. Con una sola pieza, ocupa todo el ancho; sin ninguna, el tramo no sale (lo decide la hoja de estilos:
// cada pieza sabe sola si tiene algo que enseñar)
// apilado: sus piezas, una debajo de otra (lo de tu coach, el detalle de hoy)
// (belleza 487, v0.295) «Ver tu año», desde la bienvenida del aniversario: a tu perfil, en «Tu año» (tus días entrenados de
// los últimos doce meses)
function verTuAnio(irA) {
  try { sessionStorage.setItem('fbe-perfil-ir', 'estadisticas'); } catch { /* se queda en el resumen de su perfil */ }
  irA('perfil');
  let n = 0;
  const t = setInterval(() => {
    const el = document.getElementById('perfil-anio-t');
    if (el || ++n > 30) clearInterval(t);
    if (el) { try { el.scrollIntoView({ block: 'start', behavior: sinMovimiento() ? 'auto' : 'smooth' }); } catch { /* se queda arriba */ } }
  }, 120);
}

// (476) sin sesión que empezar hoy, no hay «Tu primera sesión te espera»: se da por visto
function SinPrimera({ cerrar }) { useEffect(() => { cerrar(); }, []); return null; }

function Tramo({ titulo, apilado = false, children }) {
  if (apilado) return <section class="tramo" aria-label={titulo}><h2 class="tramo-t">{titulo}</h2><div class="tramo-pila">{children}</div></section>;
  return (
    <section class="tramo" aria-label={titulo}>
      <h2 class="tramo-t">{titulo}</h2>
      {/* (la fila se imanta a cada pieza solo desde que se desliza: imantada desde el principio, el navegador sigue a la pieza
          que tenía delante cuando llega otra por su izquierda y la fila amanece movida. Y no al bajar el dedo: si la fila estaba
          a medio camino, se imantaba en ese momento, se movía bajo el dedo y el toque caía en otra pieza o en ninguna, como
          «Leer» en el apunte de hoy) */}
      <div class="tramo-fila" data-sin-deslizar="" onScroll={(ev) => { if (!ev.currentTarget.hasAttribute('data-suya')) ev.currentTarget.setAttribute('data-suya', ''); }}>{children}</div>
    </section>
  );
}

// (belleza 326) «La app te va conociendo»: en las cuatro primeras semanas de FBE Esencial, un aro fino de cuatro tramos (uno
// por semana: las pasadas, llenas; la de ahora, con lo que llevas de ella). Con las marcas de la cuarta, la app prepara
// las siguientes. Quieto: sin animación. Va en la línea del objetivo del bloque (sus estilos) y el aro, con sus atributos
// (sin estilos nuevos en el arranque, que va justo de peso)
function AroConociendo({ semana, hechas = 0, total = 0 }) {
  const n = Math.max(1, Math.min(4, Number(semana) || 1));
  const parte = total > 0 ? Math.max(0, Math.min(1, hechas / total)) : 0;
  const r = 9, vuelta = 2 * Math.PI * r, tramo = vuelta / 4 - 2;
  return (
    <p class="hero-objetivo" data-conociendo={n}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" aria-hidden="true" focusable="false">
        {[0, 1, 2, 3].map((k) => {
          const lleno = k < n - 1 ? 1 : k === n - 1 ? parte : 0;
          return (
            <g key={k} transform={`rotate(${k * 90 - 89} 12 12)`}>
              <circle cx="12" cy="12" r={r} stroke-opacity=".32" stroke-dasharray={`${tramo} ${vuelta}`} />
              {lleno > 0 && <circle cx="12" cy="12" r={r} data-lleno="" stroke-dasharray={`${tramo * lleno} ${vuelta}`} />}
            </g>
          );
        })}
      </svg>
      {/* (17/12/2026, 11) dicho en lo que hace */}
      {textoConociendo(n)}
    </p>
  );
}

// (diseño 9) Una sección secundaria de Hoy, plegada en una fila: se abre al tocarla y este móvil recuerda las que dejas
// abiertas. Si lo de dentro no pinta nada (sin hábitos, sin menú), la fila no sale. El título de dentro se esconde
// (diseno.css): manda el de la fila, que es el que se ve abierta y cerrada.
// (v0.142) El tiempo para salir, en su plegable: el resumen (grados y mejor hora) se ve aunque esté cerrado
function SeccionTiempo({ modalidad, ocultar }) {
  const t = useTiempo();
  const { detalle, icono } = resumenParaHoy(t);
  return <Plegable id="tiempo" titulo="El tiempo para salir" icono={icono} detalle={detalle}><TiempoHoy t={t} modalidad={modalidad} ocultar={ocultar} /></Plegable>;
}

function Plegable({ id, titulo, icono, detalle = null, abiertaDeSerie = false, children }) {
  const [abierta, setAbierta] = usePreferencia(`fbe-hoy-abierta-${id}`, abiertaDeSerie);
  const cuerpo = useRef(null);
  const [vacia, setVacia] = useState(true);
  useLayoutEffect(() => {
    const el = cuerpo.current;
    if (!el) return undefined;
    const mirar = () => setVacia(el.childElementCount === 0);
    mirar();
    const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(mirar) : null;
    mo?.observe(el, { childList: true });
    return () => mo?.disconnect();
  }, []);
  return (
    <Reserva id={`hoy-plegable-${id}`} clase="reserva-plegable">
    <details class="plegable-hoy" data-plegable={id} open={abierta} hidden={vacia} onToggle={(ev) => { const o = ev.currentTarget.open; if (o !== abierta) setAbierta(o); }}>
      <summary>
        <IcoIos n={icono} />
        <span class="plegable-texto"><h2>{titulo}</h2>{detalle && <span class="mini terciario">{detalle}</span>}</span>
        <Icono n="abajo" class="plegable-flecha" />
      </summary>
      <div class="plegable-cuerpo" ref={cuerpo}>{children}</div>
    </details>
    </Reserva>
  );
}

// Abre una de esas filas desde fuera («Tu día», los primeros pasos) antes de bajar a ella
function abrirPlegableHoy(id) {
  const d = typeof document !== 'undefined' ? document.querySelector(`details[data-plegable="${id}"]`) : null;
  if (d && !d.open) d.open = true;
  // (v0.140) si el atleta la ocultó, está dentro de «Lo que has ocultado»: se abre también
  const fuera = d?.parentElement?.closest('details');
  if (fuera && !fuera.open) fuera.open = true;
  return d;
}

// La semana pasada en una tarjeta, hasta que la ves o la ocultas
// Al terminar un bloque (hasta 3 semanas después), su informe en una tarjeta
const DIAS_INFORME = 21;
function BloqueTerminado({ salud }) {
  const { api, atleta } = useApp();
  const [visto, setVisto] = usePreferencia('fbe-informe-visto', null);
  const [abierto, setAbierto] = useState(false);
  // (v0.211, rendimiento) reciente y salvo: si no hay un bloque acabado hace poco que no haya visto, no se pide su
  // historial entero (casi nunca lo hay)
  const res = useCarga(() => api.informes(atleta.id, { salud, reciente: DIAS_INFORME, salvo: visto }).catch(() => []), [atleta.id], { recuerdo: `informes-hoy:${atleta.id}` });
  const r = (res.datos || []).find((x) => x.terminado && !x.vacio && diasEntre(x.fin, hoyISO()) <= DIAS_INFORME);
  if (!r || (visto === r.bloque.id && !abierto)) return null;
  return (
    <>
      <TarjetaBloque informe={r} alAbrir={() => { setAbierto(true); if (visto !== r.bloque.id) lanzarConfeti({ vibracion: 'anillo', momento: 'bloque', sonido: ['hito', { tipo: 'bloque' }] }); }} alQuitar={() => setVisto(r.bloque.id)} />
      {abierto && <InformeBloque informe={r} salud={salud} alCerrar={() => { setAbierto(false); setVisto(r.bloque.id); }} />}
    </>
  );
}

function SemanaPasada({ salud }) {
  const { api, atleta } = useApp();
  const [vista, setVista] = usePreferencia('fbe-tu-semana-vista', null);
  const [abierta, setAbierta] = useState(false);
  // (v0.211, rendimiento) la tarjeta es siempre la de la semana pasada: si ya la vio, no se calcula (pide el historial
  // entero y busca sus récords: con dos años de datos, unos 600 ms en un móvil lento cada vez que se vuelve a Hoy)
  const yaVista = vista === sumarDias(lunesDe(hoyISO()), -7);
  const res = useCarga(() => (yaVista ? Promise.resolve([]) : api.resumenesSemanales(atleta.id, 1).catch(() => [])), [atleta.id, yaVista], { recuerdo: `semana-pasada:${atleta.id}:${yaVista ? 1 : 0}` });
  const r = res.datos?.[0];
  if (!r || (vista === r.lunes && !abierta)) return null;
  return (
    <>
      <TarjetaSemana resumen={r} alAbrir={(ev) => viajeHistoria(() => setAbierta(true), ev.currentTarget)} alQuitar={() => setVista(r.lunes)} />
      {abierta && <HistoriaSemana resumen={r} salud={salud} alCerrar={() => { setAbierta(false); setVista(r.lunes); }} />}
    </>
  );
}

// Peso de hoy en un toque y la tendencia de las últimas semanas
function PesoHoy({ irA }) {
  const { api, backend, atleta, aviso } = useApp();
  const apuntar = useApuntar();
  const pesos = useCarga(() => api.pesos(atleta.id, 60).catch(() => []), [atleta.id], { recuerdo: `pesos-hoy:${atleta.id}` });
  const nutri = conNutricion(atleta);
  const planes = useCarga(() => (nutri ? api.planesNutricion(atleta.id).then((ps) => import('../../datos/api-pausa.js').then((m) => m.planesConPausa(backend, atleta.id, ps, hoyISO())).catch(() => ps)).catch(() => []) : Promise.resolve([])), [atleta.id, nutri], { recuerdo: `planes-hoy:${atleta.id}:${nutri}` });
  const [abierto, setAbierto] = useState(false);
  // La cifra, solo para quien la quiere ver (Ajustes): de serie, cómo va respecto a su objetivo, sin números
  const conCifra = !!ajuste('pesoCifra');
  const serie = tendenciaPeso(pesos.datos || []);
  const ult = serie[serie.length - 1];
  const hoy = hoyISO();
  const deHoy = ult?.fecha === hoy ? ult : null;
  const ritmo = ritmoPeso(serie);
  // (9/12/2026, pausa de dieta) en la pausa se busca mantener: la tendencia se lee contra eso
  const e = estadoPeso(ritmo, planParaPeso(planVigente(planes.datos || [], hoy)), ult ? diasEntre(ult.fecha, hoy) : 0);
  return (
    <section class="seccion">
      <div class="seccion-cab"><h2>Tu peso</h2>{serie.length > 1 && <button class="btn-texto" onClick={() => { pedirSubProgreso('cuerpo'); irA('progreso'); }}>Ver la gráfica</button>}</div>
      <div class="panel panel-pad peso-hoy">
        {pesos.datos == null || planes.datos == null ? <span class="peso-cargando" aria-hidden="true" />
          : !ult ? <p class="peq secundario">Pésate por la mañana, en ayunas, y apúntalo aquí. Con unos días verás tu tendencia, que es lo que importa.{esPorSuCuenta(atleta) ? (nutri ? ` Con tu peso, la app ${planVigente(planes.datos, hoy)?.mantenimiento != null ? 'revisa tu plan de comida cada 4 semanas' : 'ajusta tu plan de comida cada semana'}.` : ' Es opcional: si no quieres, no lo apuntes.') : ''}</p>
          : conCifra ? (
            <div class="pila-xs">
              <div class="cifra"><span class="v num">{num(ult.tendencia)}</span><span class="u">kg de tendencia</span></div>
              <span class="ritmo">{ritmo ? <>{signo(ritmo.kgSemana, 2)} kg por semana ({signo(ritmo.pctSemana)} %)</> : deHoy ? `Hoy, ${num(deHoy.kg)} kg` : `Último: ${num(ult.kg)} kg`}</span>
            </div>
          ) : (
            <div class={`peso-estado ${e.tono}`}>
              <span class="peso-marca" aria-hidden="true"><Icono n={e.tono === 'ok' ? 'diana' : e.tono === 'aviso' ? 'alerta' : 'progreso'} /></span>
              <span class="pila-xs"><strong>{e.titulo}</strong><span class="mini secundario">{sinTuCoach(e.detalle, atleta)}</span></span>
            </div>
          )}
        {deHoy ? <button class="chip ok" data-atajo="peso" onClick={() => setAbierto(true)} aria-label={conCifra ? `Hoy ${num(deHoy.kg)} kilos. Cambiarlo` : 'Peso de hoy apuntado. Cambiarlo'}><Icono n="hecho" />{conCifra ? `Hoy ${num(deHoy.kg)}` : 'Apuntado'}</button>
          : <button class="btn btn-peq btn-primario" data-atajo="peso" onClick={() => setAbierto(true)}><Icono n="bascula" /> Apuntar el de hoy</button>}
      </div>
      {abierto && (
        <HojaPeso inicial={deHoy?.kg ?? ult?.kg ?? null} alCerrar={() => setAbierto(false)} alGuardar={async (kg) => {
          // (pulido 3.9) sin conexión, se guarda en el móvil y se envía al volver (el aviso lo da useApuntar)
          const cambio = (xs) => [...xs.filter((x) => x.fecha !== hoy), { ...(xs.find((x) => x.fecha === hoy) || { id: `local-peso-${hoy}`, atleta_id: atleta.id, fecha: hoy }), kg: Number(kg) }].sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
          try {
            const r = await pesos.alMomento(cambio, () => apuntar(atleta.id, 'peso', { fecha: hoy, kg: Number(kg) }, () => api.guardarPeso(atleta.id, hoy, kg)));
            if (!r?.enCola) aviso('Peso guardado');
            setAbierto(false);
          } catch (e) { aviso(e.message, 'error'); }
        }} />
      )}
    </section>
  );
}

function HojaPeso({ inicial, alCerrar, alGuardar }) {
  const [kg, setKg] = useState(inicial);
  const [ocupado, setOcupado] = useState(false);
  return (
    <Hoja titulo="Peso de hoy" alCerrar={alCerrar}>
      <div class="campo">
        <label for="peso-hoy">Kilos, en ayunas</label>
        <Paso id="peso-hoy" valor={kg} paso={0.1} min={25} max={350} dec={1} etiqueta="peso en kilos" alCambiar={setKg} />
        <ReglaPeso variante="peso" valor={kg} base={inicial ?? 70} paso={0.1} min={25} max={350} dec={1} mayor={10} unidad="kg" etiqueta="Regla del peso: desliza para cambiar de 100 en 100 gramos" alCambiar={setKg} />
        <span class="ayuda">Por la mañana, después de ir al baño y antes de comer o beber. El peso de un día sube y baja con el agua y la sal: mira la tendencia, no la cifra suelta.</span>
      </div>
      <button class="btn btn-primario btn-grande" disabled={!kg || ocupado} onClick={async () => { setOcupado(true); await alGuardar(kg); setOcupado(false); }}>Guardar</button>
    </Hoja>
  );
}

// v0.50: el día de descanso: una idea para hoy (moverse un poco, movilidad, dormir, comer) y lo que viene
function HeroDescanso({ proxima, hoy, abrirSesion, abrirPlan }) {
  const idea = sugerenciaDescanso(hoy);
  return (
    <div class="pila">
      <div class="hero-sugerencia">
        <span class="hero-sugerencia-ico" aria-hidden="true"><Icono n={idea.icono} /></span>
        <span class="pila-xs"><strong>{idea.titulo}</strong><span class="peq">{idea.texto}</span></span>
      </div>
      <p class="hero-siguiente peq">
        {proxima ? <>Lo siguiente: <strong>{proxima.sesion.nombre}</strong>{proxima.dia ? `, ${cuandoDia(proxima.dia, hoy)}` : ''}.</> : 'Esta semana no tienes más sesiones. Descansar también es entrenar.'}
      </p>
      <span class="hero-acciones">
        {abrirPlan && <button class="btn btn-grande btn-hero" onClick={abrirPlan}><Icono n="calendario" /> Ver tu plan de la semana</button>}
        {proxima && <button class="btn btn-sobre-hero" onClick={() => abrirSesion(proxima.sesion.id)}><Icono n="play" /> Entrenar hoy igualmente</button>}
      </span>
    </div>
  );
}

// v0.50: la sesión de hoy ya está hecha: sus cifras (solo las sesiones hechas hoy, no el historial entero), «Ver
// resumen» y lo que viene (o lo que se quedó atrás)
function HeroHecha({ sesion, proxima, hoy, abrirSesion }) {
  const { api, atleta } = useApp();
  // (alta, FBE Esencial) quien va por su cuenta no hace dos el mismo día (la guía: dos días que no vayan seguidos): sin
  // «Adelantar» y, si la siguiente no tiene día, «otro día» en lugar de «cuando quieras»
  const suyo = esPorSuCuenta(atleta);
  const res = useCarga(() => api.sesionesHechas(atleta.id, { desde: hoy }).then((l) => l.find((x) => x.id === sesion.id) || null).catch(() => null), [atleta.id, sesion.id]);
  const r = res.datos;
  const cifras = r ? [
    r.duracion_min ? ['min', r.duracion_min, 'min'] : null,
    r.series ? ['series', r.series, r.series === 1 ? 'serie' : 'series'] : null,
    r.tonelaje ? ['t', num(Math.round(r.tonelaje / 100) / 10, 1), 't'] : null,
  ].filter(Boolean) : [];
  return (
    <div class="pila">
      <p class="hero-hecha-nombre"><strong>{sesion.nombre}</strong></p>
      {cifras.length > 0 && (
        <dl class="hero-cifras">
          {cifras.map(([k, v, u]) => <div key={k}><dt class="sr">{u}</dt><dd><span class="num">{v}</span> <span class="u">{u}</span></dd></div>)}
        </dl>
      )}
      {proxima && (proxima.atrasada
        ? <p class="hero-siguiente peq">Te queda pendiente: <strong>{proxima.sesion.nombre}</strong>{proxima.dia ? ` (la tenías prevista ${cuandoDia(proxima.dia, hoy)})` : ''}.</p>
        : <p class="hero-siguiente peq">Lo siguiente: <strong>{proxima.sesion.nombre}</strong>{proxima.dia ? `, ${cuandoDia(proxima.dia, hoy)}` : suyo ? ', otro día: deja uno entre una y otra' : ', cuando quieras'}.</p>)}
      <span class="hero-acciones">
        <button class="btn btn-grande btn-hero" onClick={() => abrirSesion(sesion.id)}><Icono n="hecho" /> Ver resumen</button>
        {proxima && !suyo && <button class="btn btn-sobre-hero" onClick={() => abrirSesion(proxima.sesion.id)}><Icono n="play" /> Adelantar {proxima.sesion.nombre}</button>}
      </span>
    </div>
  );
}

// v0.50: aún no hay semana publicada: tu coach la está preparando
function HeroEspera({ bloque, notion, irA, propio }) {
  return (
    <section class="hero-dia hero-espera" aria-label="Tu semana, en camino">
      <Ilustracion n="espera" clase="hero-ilu" />
      <div class="titular">
        {bloque && <div class="contexto"><span>Bloque {bloque.numero}: {nombreBloque(bloque.nombre)}</span></div>}
        <span class="chip toca-hoy descanso"><Icono n="reloj" />En preparación</span>
        <h2>Tu semana está en camino</h2>
        <p class="peq secundario">Tu programa aún no está publicado: tu coach lo publicará aquí.{notion ? ' Mientras tanto, tu plan sigue en tu página de Notion.' : ''}</p>
      </div>
      <span class="hero-acciones">
        {notion ? <a class="btn btn-grande btn-hero" href={notion} target="_blank" rel="noopener"><Icono n="enlace" /> Abrir mi página de Notion</a>
          : !propio && <button class="btn btn-grande btn-hero" onClick={() => irA('mensajes')}><Icono n="mensaje" /> Escribir a tu coach</button>}
      </span>
    </section>
  );
}

// Lo que queda de la semana y la racha de semanas completas (v0.51: el anillo pasa al dial «Constancia», justo debajo)
// v0.52: la racha es un botón que abre su pantalla (como en Duolingo)
// v0.53: objetivo (días por semana, si lo tiene): las que le quedan para llegar a él, de lunes a domingo
// (belleza A15) la nota de la semana en la tarjeta grande: tres líneas y «Leer más» si es larga (no ocupa media tarjeta)
function NotaHero({ titulo, texto }) {
  const [abierta, setAbierta] = useState(false);
  const larga = String(texto).length > 140;
  return (
    <div class="nota-coach con-lobo"><img class="nota-lobo" src={LOBO} alt="" width="24" height="24" aria-hidden="true" />
      <div class="amb-nota">
        <div class={larga && !abierta ? 'amb-nota-corta' : undefined}><strong>{titulo}</strong><TextoConEnlaces texto={texto} como="span" /></div>
        {larga && <button type="button" class="amb-leer" aria-expanded={abierta} onClick={() => setAbierta(!abierta)}>{abierta ? 'Leer menos' : 'Leer más'}</button>}
      </div>
    </div>
  );
}

function ResumenSemana({ hechas, total, racha, abrirRacha = null, objetivo = null, cargando = false }) {
  const quedan = Math.max(0, total - hechas);
  const empezar = objetivo ? `Llega a ${total} esta semana para empezar una racha de semanas completas.` : 'Termínalas todas para empezar una racha de semanas completas.';
  const texto = racha === 1 ? '1 semana completa' : `${racha} semanas completas seguidas`;
  return (
    <div class="semana-resumen sin-anillo">
      <div class="pila-xs">
        <strong>{quedan ? `Te ${quedan === 1 ? 'queda 1 sesión' : `quedan ${quedan} sesiones`}` : 'Semana completa'}{/* (belleza 9.9) un punto por sesión de la semana: llenos, las hechas */}{total > 0 && total <= 7 && <span class="fbA9-puntos" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} data-h={i < hechas ? '' : undefined} />)}</span>}</strong>
        {/* (pulido 2.3) la racha llega después (con la constancia): su línea ya tiene sitio */}
        <Reserva id="hoy-racha" liso cargando={cargando}>
        {racha > 0 ? (
          abrirRacha
            ? <button type="button" class="racha racha-boton" onClick={abrirRacha} aria-label={`${texto}. Ver tu racha`}><span class="amb-llama"><Icono n="llama" /></span><span><b class="amb-racha-n">{racha}</b>{texto.slice(String(racha).length)}</span><Icono n="derecha" class="racha-chevron" /></button>
            : <span class="racha"><span class="amb-llama"><Icono n="llama" /></span><span><b class="amb-racha-n">{racha}</b>{texto.slice(String(racha).length)}</span></span>
        ) : racha === 0 && quedan > 0 && (
          abrirRacha
            ? <button type="button" class="racha-boton racha-cero" onClick={abrirRacha}>{empezar}</button>
            : <span class="peq secundario">{empezar}</span>
        )}
        </Reserva>
      </div>
    </div>
  );
}

// resumen (v0.50, en Semana): los músculos que más trabaja, los minutos estimados y los pictogramas de sus ejercicios
// carrera (v0.218, la carrera por calendario): en lugar de su número en la semana, la zapatilla, y su pauta en palabras
export function DiaSesion({ sesion, semana = null, actual, abrir, mensajes, resumen = null, llegando = null, carrera = false }) {
  const { atleta: atletaDia } = useApp();
  const hecha = sesion.completada;
  const pautaCarrera = carrera && !hecha && cardioValido(sesion.cardio) ? textoCardio(sesion.cardio) : null;
  const previsto = !hecha && semana ? diaPrevistoValido(sesion, semana) : null;
  const conResumen = resumen && resumen.ejercicios > 0;
  const cuerpoResumen = conResumen && (
    <span class="dia-resumen">
      <span class="dia-pictos">{resumen.patrones.map((pt) => <Pictograma key={pt} patron={pt} />)}</span>
      <span class="dia-chips">
        {/* (17/12/2026, «que sepa siempre qué hace», arreglo) en FBE Esencial, una sesión de cuerpo entero se dice así */}
        {resumen.cuerpoEntero && esPorSuCuenta(atletaDia) ? <span class="chip-musculo">Cuerpo entero</span> : resumen.grupos.map((g) => <span key={g} class="chip-musculo">{NOMBRE_GRUPO[g] || g}</span>)}
        <span class="chip-min num">{resumen.minutos ? `unos ${resumen.minutos} min` : `${resumen.ejercicios} ejercicios`}</span>
      </span>
    </span>
  );
  return (
    <button class={`dia ${hecha ? 'hecha' : ''} ${actual ? 'actual' : ''} ${conResumen ? 'con-resumen' : ''}`} data-asoma={`sesion:${sesion.id}`} onClick={abrir}>
      <span class="marca-dia">{hecha ? <Icono n="hecho" /> : carrera ? <Icono n="pasos" /> : sesion.orden}</span>
      <span class="dia-cuerpo">
        <span class="nombre">{sesion.nombre}</span>
        <span class="detalle">
          {hecha ? `Hecha el ${fmtConDia(sesion.fecha_realizada)}${cardioHechoValido(sesion.cardio_hecho) ? `, ${textoCardioHecho(sesion.cardio_hecho)}` : ''}${sesion.rpe_sesion ? `, esfuerzo ${sesion.rpe_sesion}/10` : ''}`
            : previsto ? `${actual ? 'Siguiente, prevista' : 'Prevista'} ${cuandoDia(previsto)}`
            : actual ? 'Siguiente' : pautaCarrera ? '' : sesion.tipo && sesion.tipo !== 'fuerza' ? NOMBRE_TIPO_SESION[sesion.tipo] : NOMBRE_INTENCION[sesion.intencion] || 'Pendiente'}
          {pautaCarrera && <>{previsto || actual ? ' · ' : ''}{pautaCarrera}</>}
        </span>
        {/* (pulido 2.3) lo que trae la sesión llega después (en Semana; llegando dice si aún se espera): su sitio ya
            está, por el puesto de la sesión en la semana, y los días de debajo no bajan */}
        {llegando == null ? cuerpoResumen : <Reserva id={`dia-resumen-${sesion.orden}`} liso cargando={llegando}>{cuerpoResumen}</Reserva>}
      </span>
      {mensajes ? <span class="chip morado"><Icono n="mensaje" />Nuevo</span> : <Icono n="derecha" width="20" height="20" class="terciario" />}
    </button>
  );
}

function SiguienteSesion({ sesion, ejercicios, cargando }) {
  const { atleta } = useApp();
  const sobran = esPorSuCuenta(atleta);
  const etiquetas = etiquetasSuperserie(ejercicios);
  const cardio = cardioValido(sesion.cardio) ? sesion.cardio : null;
  if (!cargando && !ejercicios.length && !sesion.dinamica && !cardio) return null;
  return (
    <section class="seccion">
      <h2>Lo que vas a hacer</h2>
      {cardio && <TarjetaCardio pauta={cardio} hecho={sesion.cardio_hecho} completada={sesion.completada} sesionId={sesion.id} />}
      {cargando || ejercicios.length > 0 ? (
        <div class="panel lista-ejercicios-hoy">
          {cargando ? <Cargando /> : (
            <ul class="lista">
              {ejercicios.map((e) => {
                const pa = pauta(e, { sobran });
                return (
                  <li class="ej-fila" key={e.id} data-asoma={`ejercicio:${e.ejercicio_id}`}>
                    <span class="ej-marca"><Imagen id={imagenEjercicio(e.ejercicio)} clase="miniatura-ej ej-mini" tamanos="40px" alternativa={<PictoEjercicio ejercicio={e.ejercicio} />} /><Disco prioridad={e.prioridad} titulo={NOMBRE_PRIORIDAD[e.prioridad]} /></span>
                    <div>
                      <div class="nombre">{etiquetas[e.id] && <span class="ss-etq">{etiquetas[e.id]}</span>}{e.ejercicio.nombre}</div>
                      <div class="pauta"><span class="num">{pa.series}</span>{pa.esfuerzo && <span>{pa.esfuerzo}</span>}{pa.carga && <span class="num">{pa.carga}</span>}{e.variante && <span>{e.variante}</span>}</div>
                    </div>
                    {e.hechas.length > 0 && <span class={`estado-series ${e.hechas.length >= e.series ? 'hecho' : ''}`} style={{ '--f': Math.min(1, e.hechas.length / (e.series || 1)) }}>{e.hechas.length}/{e.series}</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : sesion.dinamica && <div class="nota-coach"><Icono n="mensaje" /><div style="white-space:pre-line">{sesion.dinamica}</div></div>}
      {/* (17/12/2026, «que sepa siempre qué hace», 9) en FBE Esencial, dicho para quien no tiene entrenador */}
      {ejercicios.length > 0 && <p class="mini terciario">{sobran ? TEXTO_DISCOS : 'El disco de color marca la prioridad: rojo obligatorio, azul muy importante, amarillo accesorio, verde prescindible.'}</p>}
    </section>
  );
}

export const diaSemana = (iso) => desdeISO(iso).getDay();
export { rangoSemana };


// (054) Las sesiones que la app cerró sola en los últimos 3 días: una tarjeta por sesión (hasta 2) para decir cómo fue;
// se quita al tocarla, al escribir la nota o al descartarla (y queda descartada en este móvil)
const VISTO_CIERRE = (id) => `fbe-cierre-visto-${id}`;
const vistoCierre = (id) => { try { return !!localStorage.getItem(VISTO_CIERRE(id)); } catch { return false; } };
function CerradasPorTi({ sesiones = [], hoy, abrirSesion }) {
  const { aviso } = useApp();
  const [, setV] = useState(0);
  const xs = sesiones.filter((s) => s.completada && s.cerrada_sola_en && !s.nota_atleta && !vistoCierre(s.id)).map((s) => ({ s, c: textoCierreAuto(s, hoy) })).filter((x) => x.c).slice(0, 2);
  if (!xs.length) return null;
  const quitar = (id) => { try { localStorage.setItem(VISTO_CIERRE(id), '1'); } catch { /* nada */ } setV((v) => v + 1); };
  return (
    <>
      {xs.map(({ s, c }) => (
        <section key={s.id} class="panel panel-pad cierre-auto pila-xs" aria-label={c.titulo}>
          <div class="separa">
            <p class="peq"><strong>{c.titulo}</strong> · {c.texto}</p>
            <button type="button" class="btn btn-icono plano" aria-label="Descartar" onClick={() => { quitar(s.id); aviso('Descartado', 'ok', { texto: 'Deshacer', fn: () => { try { localStorage.removeItem(VISTO_CIERRE(s.id)); } catch { /* nada */ } setV((v) => v + 1); } }); }}><Icono n="cerrar" /></button>
          </div>
          <button type="button" class="btn btn-peq btn-primario" style="justify-self:start" onClick={() => { quitar(s.id); abrirSesion(s.id); }}><Icono n="editar" /> Decir cómo fue</button>
        </section>
      ))}
    </>
  );
}
