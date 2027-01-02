// La comunidad del equipo (v0.43): el muro, los retos y el ranking de constancia, para el atleta (pestaña Equipo)
// y para el coach. Voluntaria: el atleta entra aceptando lo que se comparte, y puede salir cuando quiera. Los
// permisos los pone la base (migraciones 027 a 029): lo de aquí solo enseña o esconde botones.
// v0.47: resumen de la semana, rachas, podio, perfil del equipo, retos de equipo, celebración de logros, menciones,
// filtros y novedades del muro, encuestas del coach y ánimos.
// v0.69 (migración 041): bienvenida a los nuevos, «Entrenando ahora», compartir los entrenos sin preguntar (en el móvil),
// responder a un comentario y 💪 a un comentario. Sin la 041, lo que la necesita no sale (o lo dice).
// v0.70 (migración 042): compañeros de racha, plantillas de retos, retos por equipos, retos de minutos de cardio y de semanas
// completas, e insignias. Sin la 042, lo del atleta no sale y el coach ve «Disponible tras la migración 042».
// v0.71 (migración 043): temas en el muro, preguntas al coach y «Preguntas del equipo», varias fotos con su galería, guardar
// y buscar en el muro, y la mejor respuesta. Sin la 043, el muro va como antes (y el coach ve «Disponible tras la migración 043»).
// v0.72 (migración 044, lo nuevo en ComunidadCoach.jsx): eventos y quedadas («Próximos» y su tarjeta en el muro), avisos
// programados y plantillas, el atleta de la semana arriba del muro y la moderación (silenciar, lo retenido y el modo lento).
// v0.73 (migración 045, lo nuevo en Celebracion.jsx): el aniversario en FBE (arriba y en el muro), «<Mes> en el equipo», los hitos del
// equipo, las reacciones nuevas y las pegatinas, y los momentos de 24 horas en una tira arriba de Equipo.
import { AfinesCompanero } from './atleta/Compania.jsx';
import { createContext, Fragment } from 'preact';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { CabeceraGrande, useApp, useCarga, useUnaVez, Icono, Avatar, Hoja, Siluetas, Vacio, ErrorCaja, Pestanas, Cargando, cuando, Capa, useAtraparFoco, useSinCoach, Reserva, hayRecuerdo } from './comunes.jsx';
import { cronometro } from '../rendimiento.js';
import { Interruptor } from './Ajustes.jsx';
import { usePestanasDeslizables } from './deslizar.js';
import { sinMovimiento } from './transiciones.js';
import { tenirBarra } from './barra-color.js';
import { reducirFoto } from './FotoPerfil.jsx';
import { RetoTravesia } from './coach/RetoTravesia.jsx';
import { sonarFBE } from './sonido.js';
import { vibrar } from './hapticos.js';
import { Ilustracion } from './Ilustraciones.jsx';
import {
  MAX_POST, MAX_COMENTARIO, MAX_MOTIVO, MAX_PREGUNTA, MAX_OPCION, RETO_MAX, FILTROS_MURO, MEDALLAS, nombreEquipo, nombreValido, estadoReto, textoReto,
  ordenarRanking, posicionesRanking, quienes, textoRacha, mencionEnCurso, sugerenciasMencion, insertarMencion, mencionesDeTexto, trozosConMenciones, encuestaCerrada,
  hilosComentarios, DIAS_BIENVENIDA,
  MAX_COMPANEROS, MEDIDAS_RETO, MODOS_RETO, retoMaximo, unidadReto, EQUIPOS_DE_ENTRADA, PLANTILLAS_RETO, plantillaReto, plantillaCon042, repartirEquipos, siguienteInsignia,
  nombreTema, temasPara, temaPorDefecto, FILTROS_MURO_043, MAX_FOTOS, busquedaValida, puedeElegirMejor, etiquetaMejor, mejorPrimero,
  mezclarEventos, silenciadoHasta,
} from '../logica/comunidad.js';
import { puedeEditar, minutosParaEditar, puedeFijarEnPerfil, enPausa, soloVoz, MAX_ALT_FOTO, faltanNormasEquipo } from '../logica/comunidad-medida.js';
// (113) la comunidad a tu medida
import {
  useBorrador, LineaBorrador, HojaEditarPost, HojaBloquear, PersonasBloqueadas, AjustesAvisosEquipo, LineaPausa, VozComunidad, useVozComunidad, VideoCanalPost,
  HojaVideosCanal, VideoElegido, useAvisosVistos, LineaVistos, TextoNormasEquipo, AceptarNormasEquipo, FijadasPerfil, HojaCompartirConCoach, useVolverAlMuro, useMedida,
  avisarBloqueos, BotonVolverArriba,
} from './ComunidadMedida.jsx';
import { Proximos, TarjetaEvento, Programados, HojaPlantillas, TarjetaDestacado, HojaDestacar, HojaSilenciar, LineaSilencio } from './ComunidadCoach.jsx';
// (114) la segunda tanda
import {
  useComunidad114, useCon114, useSilenciados, postsParaVer, LineaOcultas, AjustesLoQueVes, HojaSilenciarPersona, BotonSilencioPerfil, PersonasSilenciadas,
  copiarEnlacePost, useIrAPost, puedeDestacar, CintaDestacada, AMiTambien, useCuentasAMiTambien, RespuestasRapidas, ProponerReto, PropuestasRetoCoach,
  TarjetaReceta, TextoConEnlaces, apuntarEmojis, EmojisRapidos, PostMini, EsqueletoComentarios, usePulsarLargo, AbanicoReacciones, Cuenta,
  ResaltarCtx, apuntarBusqueda, BusquedasSugeridas, usePuntosPestanas,
} from './ComunidadTanda2.jsx';
import { tarjetaVisible, separadoresDia, NOMBRE_GRUPO_DIA, fraseSola, meMenciona, REACCIONES_COMENTARIO, soloFoto, fijadoPrimero, retoNuevo, cuadritosRacha, ICONO_FILTRO, saludoHora } from '../logica/comunidad114.js';
import { soloEmojis, etiquetaDia } from '../logica/chat.js';
import { HojaProgramar } from './Programar.jsx';
import { TarjetaAniversario } from './Celebracion.jsx';
import { TarjetaAniversarioPost, resumenAniversario, MesEnEquipo, HitosEquipo, CelebrarHito, ReaccionesPost, Pegatina, ElegirPegatina, TiraMomentos, IconoReaccion } from './CelebracionEquipo.jsx';
import { REACCIONES_TODAS } from '../logica/celebracion.js';
import { fmtConDia, fmtCorta, hoyISO, sumarDias, lunesDe, aISO, fmtProgramado } from '../logica/fechas.js';
import { num } from '../logica/calculos.js';
import { Pictograma } from './Pictograma.jsx';
import { patronEjercicio } from '../logica/diseno.js';
import { VERSION_COMUNIDAD, AVISO_041, AVISO_042, AVISO_043 } from '../datos/api.js';
import { leerVistoEquipo, guardarVistoEquipo, leerCelebrados, marcarCelebrado, leerAutoCompartir, guardarAutoCompartir } from './comunidad-local.js';
import { leerUltimoMuro, guardarUltimoMuro } from './comunidad-borradores.js';
import { NORMAS_COMUNIDAD } from '../datos/normas-comunidad.js';
import { PlegableEquipo } from './PlegableEquipo.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { ListaEquipo } from './atleta/Musica.jsx';
import { LoQueSuena, RetoMusical, ListaPareja } from './atleta/MusicaEquipo.jsx';
import { pesoTxt } from '../logica/unidades.js';
import { PortadaPerfil, FotoConAnillo } from './PerfilVisual.jsx';
import { LOBO } from './marca-lobo.js';
import { HojaCompartir } from './Compartir.jsx';
import { miGrupo } from '../datos/api-juntos.js';
import { GRUPO_MIN, lineaSemanaGrupo } from '../logica/juntos.js';
// (social, 053) lo que los atletas hacen entre ellos
import { TarjetaAnioEquipo, FilaAnioEquipo } from './AnioEquipo.jsx';
import { TextoConEtiquetas, useFichasEtiquetas } from './Etiquetas.jsx';
import { etiquetaEnCurso, sugerenciasEtiqueta, insertarEtiqueta, etiquetaDe } from '../logica/etiquetas.js';
// (142) el amigo invisible de ánimos
import { AmigoInvisible } from './AmigoInvisible.jsx';
import { PreguntaDia, GraciasEquipo, BingoMes, PulsoEquipo, HorasEquipo, SelectorGrupo, ChipGrupo, AYUDA_GRUPO, useCon143 } from './Comunidad143.jsx';
import { useCon145, useMensajesRetos, ProtocoloReto, MensajesReto, ClubesEquipo } from './Comunidad145.jsx';
import { useCon147 } from './Comunidad147.jsx';
import { SemanaEquipo, TarjetaAdjunto, MarcaFoto148, useCon148 } from './Comunidad148.jsx';
import { CompromisosEquipo, QuienSabe, FichaSeDe, SeDeEnPerfil, useCon149 } from './Comunidad149.jsx';
import { ParejaMes, CapsulaTiempo, useCon150 } from './Comunidad150.jsx';
import { EntrenamosALaVez, useCon151 } from './Comunidad151.jsx';
import { InvitarAmigo, InterruptorSinInvitados, PanelAyudante, AyudantesEquipo, BotonAyudantePost, BotonAyudanteComentario, useSoyAyudante, useAyudanteFijar, useCon152 } from './Comunidad152.jsx';
import { MEDIDAS_145, PLANTILLAS_RETO_145, plantillaReto145, esPlantilla145, cuentaReto } from '../logica/comunidad-145.js';
// (A2 #11) el resumen de un hilo largo, hecho en el iPhone
import { ResumenHilo } from './ResumenHilo.jsx';
import { useCon141, ConFichas, ChipEstado, RetosAmigos, Temporada, LlamaEquipo, useMisPersonas, SeguirDeCerca, FichaMiembro, FichaEnPerfil, Competiciones, useServido, BotonServido, ConVideosMuro, VideoDePost } from './Comunidad141.jsx';
import { PreguntasParecidas, AvisoCuerpo, RitmoReto, PrimeraSemana, MientrasNoEstabas, PreguntasPendientes, useSinComparar, InterruptorSinComparar, RankingSinComparar, MesEnCurso, CompararConstancia, CanalAvisos, usePuntoAvisos } from './Comunidad1219.jsx';
import { CumplesEquipo, HoyEntrenan, Duelos, Padrinos, CompaneroSemana, NecesitanAnimo, LoMejorSemana, MismaSesionHoy, AlbumEquipo, AjustesSociales, HojaAnimo } from './Social.jsx';
import { datosDePost, datosEquipoSemana, datosReto } from '../logica/compartir.js';

const VISTAS = [['muro', 'Muro'], ['retos', 'Retos'], ['ranking', 'Ranking']];
// v0.71: con la 043, también las preguntas del equipo
// (19/12/2026) y «Avisos»: el canal del coach, sin el resto del muro
const VISTAS_043 = [...VISTAS, ['preguntas', 'Preguntas'], ['avisos', 'Avisos']];

// ---------------------------------------------------------------- lo que recuerda este móvil (v0.47)
// (pulido 2.10: en ui/comunidad-local.js, para que la app lo lea al arrancar sin cargar esta pantalla)
export { leerVistoEquipo, leerAutoCompartir };

// ---------------------------------------------------------------- el perfil en el equipo (v0.47)
// Tocar a alguien (su foto o su nombre en una publicación, un comentario, el ranking, un reto o una mención) abre su
// perfil en una hoja. Lo dan ConPerfiles (en Equipo, para el atleta y para el coach) y usePerfil.
const PerfilCtx = createContext(null);
const usePerfil = () => useContext(PerfilCtx) || (() => {});
// v0.72 (044): hasta cuándo está silenciado quien mira (null: puede publicar y comentar). Lo da el muro del atleta
const SilencioCtx = createContext(null);
// v0.51: quién ha compartido hoy un entreno en el muro (su foto lleva un aro, como en las historias). Solo con lo que
// ya se ve en el muro: no se comparte nada nuevo de nadie.
const HoyCtx = createContext(new Set());
export const useCompartioHoy = (perfilId) => useContext(HoyCtx).has(perfilId);
export function ConPerfiles({ children, cambios = 0 }) {
  const { api } = useApp();
  const [abierto, setAbierto] = useState(null);
  const hoy = useCarga(() => api.compartieronHoyComunidad().catch(() => new Set()), [cambios]);
  return (
    <PerfilCtx.Provider value={setAbierto}>
      <HoyCtx.Provider value={hoy.datos || new Set()}>
        {children}
        {abierto && <HojaPerfilEquipo perfilId={abierto} alCerrar={() => setAbierto(null)} />}
      </HoyCtx.Provider>
    </PerfilCtx.Provider>
  );
}
// La foto con su aro si ha compartido un entreno hoy. Lo que dice a los lectores de pantalla va después del nombre
// (NotaHoy), no antes
export function AvatarEquipo({ perfilId, nombre, foto = null, clase = '' }) {
  const hoy = useCompartioHoy(perfilId);
  const av = <Avatar nombre={nombre} foto={foto} clase={clase} />;
  return hoy ? <span class="aro-hoy">{av}</span> : av;
}
export function NotaHoy({ perfilId }) {
  return useCompartioHoy(perfilId) ? <span class="sr"> (ha compartido un entreno hoy)</span> : null;
}
// Un nombre (con su foto, si se quiere) que abre el perfil
export function BotonPersona({ perfilId, nombre, foto = null, clase = '', avatar = true, claseAvatar = 'peq', children }) {
  const abrir = usePerfil();
  return (
    <button type="button" class={`btn-persona ${clase}`} onClick={() => abrir(perfilId)}>
      {avatar && <AvatarEquipo perfilId={perfilId} nombre={nombre} foto={foto} clase={claseAvatar} />}
      <span class="sr">Ver el perfil de </span>
      {children || <span class="btn-persona-nombre">{nombre}</span>}
      <NotaHoy perfilId={perfilId} />
    </button>
  );
}

// La pestaña Equipo del atleta: la primera vez (o tras salir), la entrada; dentro, muro, retos y ranking
// (2/1/2027, medido en los móviles: una de cada dos veces, más de 3 s) Equipo por turnos. Al abrirlo se pedían más de 60 cosas
// a la vez y el muro hacía cola detrás de todas (en la base, 1,2 s esperando). Ahora, primero el muro y lo que se ve arriba; el
// resto (las filas plegadas, los resúmenes, la música, el año del equipo) cuando el muro ya está, guardándole su sitio.
// En la primera apertura, además, el muro se pide a la vez que la ficha de miembro, no después (adelantarMuro); y al volver a
// Equipo con la app abierta sale lo de antes al momento y se pone al día por detrás.
const Turno = createContext({ listo: true, muroListo: null });
const TURNO_MAX_MS = 3000;   // si el muro tarda más (o no se ve), el resto no espera
function EnSuTurno({ id, children }) {
  const { listo } = useContext(Turno);
  return <Reserva id={id} cargando={!listo}>{listo ? children : null}</Reserva>;
}
const claveMuro = (uid) => `mem:eq-muro:${uid}`;
let adelanto = null;   // { uid, pr, t }
function adelantarMuro(api) {
  const uid = api.uid();
  // (solo a quien ya ha visto el muro alguna vez en este dispositivo, o sea, a quien está en el equipo)
  if (!uid || !leerVistoEquipo(uid) || hayRecuerdo(claveMuro(uid))) return;
  const pr = api.muro({ limite: 20 });
  pr.catch(() => {});
  adelanto = { uid, pr, t: Date.now() };
}
const tomarAdelanto = (uid) => { const a = adelanto; adelanto = null; return a && a.uid === uid && Date.now() - a.t < 15000 ? a.pr : null; };

export function Equipo() {
  const { api } = useApp();
  const miembro = useCarga(() => api.miembroComunidad(), [], { recuerdo: `eq-miembro:${api.uid()}` });
  useState(() => adelantarMuro(api));
  const [reloj] = useState(() => cronometro('pantalla:equipo-muro'));   // cuánto tarda en verse el muro, para «Cómo va la app»
  // (113) las normas propias del equipo (las escribe el coach): se aceptan al entrar y, si cambian, otra vez
  const ajustesEq = useCarga(() => api.comunidad().catch(() => null), [], { recuerdo: `eq-ajustes:${api.uid()}` });
  // (y las normas del equipo, la primera vez: si no, el muro se vería un momento antes de pedirlas)
  if ((miembro.cargando && !miembro.datos) || (ajustesEq.cargando && ajustesEq.datos == null)) return <div class="contenido"><Siluetas forma="tarjetas" n={3} texto="Cargando el equipo" /></div>;
  const m = miembro.datos;
  if (m?.bloqueado) return <FueraDeLaComunidad />;
  // Sin haber entrado, tras salir o si ha cambiado lo que se comparte o las normas (hay que volver a aceptarlo)
  const dentroAntes = !!m && !m.salido_en;
  if (!m || m.salido_en || m.version !== VERSION_COMUNIDAD || api.faltanNormas(m)) {
    const cambio = !dentroAntes ? null : m.version !== VERSION_COMUNIDAD ? 'texto' : 'normas';
    return <EntrarComunidad antes={m} cambio={cambio} normasEquipo={ajustesEq.datos?.normas_equipo || null} alEntrar={async () => { await miembro.recargar(true); }} />;
  }
  if (faltanNormasEquipo(m, ajustesEq.datos)) {
    return (
      <div class="contenido">
        <CabeceraGrande><div class="titulo"><h1>Equipo</h1></div></CabeceraGrande>
        <AceptarNormasEquipo texto={ajustesEq.datos.normas_equipo} alAceptar={() => miembro.recargar(true)} />
      </div>
    );
  }
  return <ConFichas><ConPerfiles><DentroDelEquipo m={m} normasEquipo={ajustesEq.datos?.normas_equipo || null} reloj={reloj} alCambiar={() => miembro.recargar(true)} /></ConPerfiles></ConFichas>;
}

function DentroDelEquipo({ m, normasEquipo = null, reloj = null, alCambiar }) {
  const { api } = useApp();
  const abrirPerfil = usePerfil();
  const yo = api.uid();
  const [vista, setVista] = useState('muro');
  // (2/1/2027) el turno de lo demás: cuando el muro ya se ve
  const [listo, setListo] = useState(false);
  const turno = useMemo(() => ({ listo, muroListo: () => { reloj?.(); setListo(true); } }), [listo]);
  useEffect(() => { const t = setTimeout(() => setListo(true), TURNO_MAX_MS); return () => clearTimeout(t); }, []);
  const [ajustes, setAjustes] = useState(false);
  const con043 = useCarga(() => api.comunidad043().catch(() => null), []);
  const desliz = usePestanasDeslizables(con043.datos ? VISTAS_043 : VISTAS, vista, setVista);
  // Al compartir un logro, el muro, los retos y la racha se vuelven a leer
  const [cambios, setCambios] = useState(0);
  // v0.72: al apuntarse a un evento (en «Próximos» o en el muro), los dos se vuelven a leer
  const [eventos, setEventos] = useState(0);
  // (113) al bloquear o desbloquear a alguien (desde una publicación, su perfil o los ajustes), todo se vuelve a leer
  useEffect(() => {
    const otraVez = () => setCambios((c) => c + 1);
    window.addEventListener('fbe-equipo-bloqueos', otraVez);
    // (114) al llegar desde un enlace o un aviso a una publicación, al muro
    const alMuro = () => setVista('muro');
    window.addEventListener('fbe-equipo-ir', alMuro);
    return () => { window.removeEventListener('fbe-equipo-bloqueos', otraVez); window.removeEventListener('fbe-equipo-ir', alMuro); };
  }, []);
  // (114) las tarjetas de arriba que cada uno ha elegido ver
  const ver = (k) => tarjetaVisible(m, k);
  const racha = useCarga(() => api.rachasComunidad().then((r) => r[yo] || null).catch(() => null), [cambios]);
  const animos = useCarga(() => api.animosComunidad().catch(() => null), []);
  // La celebración: un reto conseguido que este móvil aún no ha celebrado (y que no está compartido)
  const logros = useCarga(() => api.logrosComunidad().catch(() => []), [cambios]);
  const [celebrar, setCelebrar] = useState(null);
  useEffect(() => {
    if (celebrar || !logros.datos) return;
    const ya = leerCelebrados(yo);
    const r = logros.datos.find((x) => !ya.includes(x.id));
    if (r) { setCelebrar({ reto: r, celebracion: true }); sonarFBE('reto'); }   // (sonido, tanda 2) con su sonido
  }, [logros.datos]);
  const cerrarCelebracion = (compartido) => {
    if (celebrar) marcarCelebrado(yo, celebrar.reto.id);
    setCelebrar(null);
    if (compartido) setCambios((c) => c + 1);
  };
  // v0.69: en su primera semana, quién le ha dado la bienvenida
  const nuevo = !!m.creado_en && Date.parse(m.creado_en) > Date.now() - DIAS_BIENVENIDA * 864e5;
  const bienvenidas = useCarga(() => (nuevo ? api.bienvenidasRecibidas().catch(() => []) : Promise.resolve([])), []);
  const n = racha.datos?.racha || 0;
  const recibidos = animos.datos?.recibidos || [];
  // (sonido, tanda 2) un ánimo nuevo (que este móvil no ha oído aún) suena al verlo
  useEffect(() => {
    if (!recibidos.length) return;
    const clave = `fbe-animos-oidos:${yo || ''}`, firma = recibidos.map((x) => `${x.nombre}${x.creado_en || ''}`).join('|');
    let antes = ''; try { antes = localStorage.getItem(clave) || ''; } catch { /* */ }
    if (firma !== antes && recibidos.length >= (antes ? antes.split('|').length : 0)) sonarFBE('animo');
    try { localStorage.setItem(clave, firma); } catch { /* */ }
  }, [recibidos.length]);
  const deBienvenida = bienvenidas.datos || [];
  // (belleza 36, segunda tanda) un punto en Retos y en Preguntas si hay algo nuevo desde la última vez que las abriste
  const punto = usePuntosPestanas({ vista, desde: m.entrado_en || m.creado_en || null, cambios });
  const puntoAvisos = usePuntoAvisos({ vista, cambios });
  const [tuCoach] = useTuCoach();
  const vistas = (con043.datos ? VISTAS_043 : VISTAS).map(([k, t]) => [k, punto(k) || (k === 'avisos' && puntoAvisos) ? <>{t}<span class="pestana-punto"><span class="sr"> (hay algo nuevo)</span></span></> : t]);
  return (
    <Turno.Provider value={turno}>
    <div class="contenido equipo muro-cielo">
      <CabeceraGrande>
        <div class="titulo">
          <h1>Equipo</h1>
          <div class="sub fila-envolver cab-equipo">
            {/* (belleza 45, segunda tanda) el saludo según la hora, con tu nombre en el equipo */}
            <span class="eq-saludo">{saludoHora(new Date().getHours())}, <button type="button" class="btn-texto btn-yo" onClick={() => abrirPerfil(yo)}><span class="sr">Ver tu perfil en el equipo, donde estás como </span>{m.nombre}</button></span>
            {n > 0 && <span class="racha-cab" style={{ '--llama': Math.min(1.45, 1 + n * 0.05).toFixed(2) }}><span class="llama-racha" aria-hidden="true">🔥</span> {textoRacha(n)}</span>}
          </div>
        </div>
        <button class="btn btn-icono plano" aria-label="Ajustes de la comunidad" onClick={() => setAjustes(true)}><Icono n="ajustes" /></button>
      </CabeceraGrande>
      {/* (113) mientras dura la pausa, a la vista y con «Quitar la pausa» */}
      {enPausa(m) && <LineaPausa hasta={enPausa(m)} alQuitar={alCambiar} />}
      <TarjetaAniversario />
      {/* (19/12/2026) en sus siete primeros días: cuatro pasos para empezar, con la presentación guiada */}
      <PrimeraSemana miembro={m} cambios={cambios} alPublicar={() => setCambios((c) => c + 1)}
        alIr={(k) => {
          if (k === 'anima') setVista('ranking'); else if (k === 'reacciona') setVista('muro');
          requestAnimationFrame(() => document.querySelector(k === 'cuando' ? '.hoy-entrenan' : '#eq-panel')?.scrollIntoView({ block: 'start', behavior: sinMovimiento() ? 'auto' : 'smooth' }));
        }} />
      {/* (2/1/2027) lo de arriba, con su sitio guardado: el muro llega ahora antes y no lo empuja al ir saliendo */}
      {ver('momentos') && <Reserva id="eq-momentos"><TiraMomentos silencio={silenciadoHasta(m)} cambios={cambios} /></Reserva>}
      {/* (belleza B) lo de al lado del muro: en el móvil, todo seguido (sin caja); en el escritorio, la columna de la derecha.
          El muro (pestañas y panel) no va envuelto: deslizar.js recorta el panel con su padre mientras se mueve */}
      <div class="eq-lado">
      <Reserva id="eq-arriba">
      {/* (social, 053) los cumpleaños de hoy */}
      {ver('cumples') && <CumplesEquipo cambios={cambios} />}
      {ver('animos') && deBienvenida.length > 0 && (
        <p class="animos-recibidos peq"><span class="animos-ico" aria-hidden="true">👋</span><span>Te han dado la bienvenida: <strong>{quienes(deBienvenida.map((x) => x.nombre), 3)}</strong></span></p>
      )}
      {ver('animos') && recibidos.length > 0 && (
        <p class="animos-recibidos peq"><span class="animos-ico" aria-hidden="true">🙌</span><span>Te han animado esta semana: <strong>{quienes(recibidos.map((x) => x.nombre), 3)}</strong></span></p>
      )}
      {ver('entrenando') && <EntrenandoAhora />}
      {/* (social, 053) quién entrena hoy, quién acompaña a quién y quién necesita un empujón */}
      {ver('hoy_entrenan') && <HoyEntrenan cambios={cambios} />}
      {ver('padrinos') && <Padrinos cambios={cambios} />}
      {ver('empujon') && <NecesitanAnimo cambios={cambios} />}
      </Reserva>
      {/* (v0.104) la lista colaborativa del equipo, si el coach la ha enlazado */}
      <EnSuTurno id="eq-luego">
      {ver('lista') && <ListaEquipo />}
      {/* (música 3) lo que suena en el equipo y el reto musical del mes */}
      {ver('musica') && <RetoMusical cambios={cambios} />}
      {ver('musica') && <LoQueSuena cambios={cambios} />}
      {/* (142) el amigo invisible de ánimos, mientras dura (y su final, una semana) */}
      <AmigoInvisible />
      {/* (143) el pulso del equipo: una pregunta al mes, anónima (si el coach lo ha encendido y aún no has contestado) */}
      <PulsoEquipo />
      {/* (150) la cápsula del tiempo: en enero y febrero, para escribirla; en diciembre, abierta */}
      <CapsulaTiempo />
      {/* (diseño) plegados en pastillas, para que el muro empiece por las publicaciones */}
      <div class="equipo-filas">
        {ver('proximos') && <PlegableEquipo id="proximos" titulo="Próximos" icono="calendario" cuenta=".pr-item"><Proximos cambios={eventos} alCambiar={() => setEventos((v) => v + 1)} proponer /></PlegableEquipo>}
        {/* (151) quién entrena hoy y a qué hora, para entrenar a la vez */}
        <EntrenamosALaVez cambios={cambios} />
        {/* (152) si eres ayudante, lo que has ocultado; e invitar a alguien una semana */}
        <PanelAyudante cambios={cambios} />
        <InvitarAmigo cambios={cambios} />
        {ver('companeros') && <PlegableEquipo id="companeros" titulo="Compañeros de racha" icono="equipo" cuenta=".cp-fila"><CompanerosRacha cambios={cambios} /></PlegableEquipo>}
        {ver('duelos') && <PlegableEquipo id="duelos" titulo="Duelos" icono="trofeo" cuenta=".duelo-fila"><Duelos cambios={cambios} /></PlegableEquipo>}
        {/* (141) quién compite y cuándo */}
        <PlegableEquipo id="competiciones" titulo="Competiciones" icono="trofeo" cuenta=".comp-item"><Competiciones cambios={cambios} /></PlegableEquipo>
        {/* (149) los compromisos del equipo y quién sabe de qué */}
        <CompromisosEquipo cambios={cambios} />
        <QuienSabe cambios={cambios} />
        {/* (150) la pareja del mes y, cerrada, la cápsula del tiempo */}
        <ParejaMes cambios={cambios} />
        <CapsulaTiempo donde="filas" />
        {/* (143) las gracias de esta semana y la pasada, y a qué horas entrena el equipo */}
        <GraciasEquipo cambios={cambios} />
        <HorasEquipo />
        {ver('album') && <PlegableEquipo id="album" titulo="Álbum" icono="imagen"><AlbumEquipo Foto={FotoPost} cambios={cambios} /></PlegableEquipo>}
      </div>
      </EnSuTurno>
      </div>
      <Pestanas opciones={vistas} valor={vista} alCambiar={desliz.cambiar} etiqueta="Equipo" idBase="eq" clase={con043.datos ? 'pestanas-justas c19-pestanas' : ''} />
      <div class="pestana-panel deslizable" role="tabpanel" id="eq-panel" aria-labelledby={`eq-${vista}`} key={vista} ref={desliz.panel} {...desliz.gesto}>
        {vista === 'muro' && <Muro cambios={cambios} miembro={m} eventos={eventos} alEventos={() => setEventos((v) => v + 1)} />}
        {vista === 'retos' && <Retos miembro={m} cambios={cambios} alCompartirLogro={(r) => setCelebrar({ reto: r, celebracion: false })} />}
        {vista === 'ranking' && <Ranking miembro={m} />}
        {vista === 'preguntas' && <PreguntasEquipo />}
        {vista === 'avisos' && <CanalAvisos Tarjeta={TarjetaPost} cambios={cambios} tuCoach={tuCoach} />}
      </div>
      {ajustes && <HojaAjustesComunidad miembro={m} normasEquipo={normasEquipo} alCerrar={() => setAjustes(false)} alCambiar={alCambiar} />}
      {celebrar && <HojaCelebracion reto={celebrar.reto} celebracion={celebrar.celebracion} alCerrar={() => cerrarCelebracion(false)} alCompartir={() => cerrarCelebracion(true)} />}
      {/* v0.73: los hitos del equipo, uno a la vez y nunca encima de la celebración de un logro */}
      {listo && <CelebrarHito pausado={!!celebrar || !logros.datos} alCompartir={() => setCambios((c) => c + 1)} />}
    </div>
    </Turno.Provider>
  );
}

// (FBE Esencial) quien va por su cuenta no tiene «tu coach»: en el equipo, quien lo lleva es Pelayo. → ['tu coach' | 'Pelayo', 'Tu coach' | 'Pelayo']
const useTuCoach = () => { const { atleta } = useApp(); return atleta?.modalidad === 'por_su_cuenta' ? ['Pelayo', 'Pelayo'] : ['tu coach', 'Tu coach']; };

// Qué se comparte y con quién (la entrada y los ajustes)
function QueSeComparte() {
  // (FBE Esencial) quien va por su cuenta no tiene coach ni chat: las encuestas son de Pelayo
  const { atleta } = useApp();
  const suyo = atleta?.modalidad === 'por_su_cuenta';
  // (141) lo que se ve solo si se elige, y los vídeos de técnica: privados salvo el que se comparta
  const con141 = useCon141();
  // (143) la pregunta del día y las gracias, con tu nombre; el pulso, anónimo
  const con143 = useCon143();
  const con145 = useCon145();
  const con147 = useCon147();
  const con148 = useCon148();
  const con149 = useCon149();
  const con150 = useCon150();
  const con151 = useCon151();
  const con152 = useCon152();
  return (
    <>
      <div class="pila-s qsc qsc-ven">
        <strong><span class="qsc-ico" aria-hidden="true"><Icono n="equipo" /></span>Qué ven los demás</strong>
        <ul class="puntos secundario">
          <li>Tu nombre en el equipo y tu foto de perfil.</li>
          <li>Lo que publiques, comentes o compartas, tus reacciones, tus votos en las encuestas {suyo ? 'de Pelayo' : 'del coach'}, los ánimos que mandas y a quién mencionas.</li>
          <li>Cuántas sesiones llevas en los retos y en el ranking de la semana, tu racha de semanas completas y, si juegas a La travesía, los metros de tu lobo en la semana (puedes no salir).</li>
          <li>Tu perfil del equipo: desde cuándo estás, tu racha, cuántos retos has conseguido (y cuáles) y cuántos entrenos has compartido.</li>
          {con141 && <li>Solo si tú lo eliges: tu gimnasio y tu estado, tus competiciones, lo que llevas en los retos entre amigos en los que entres y el vídeo de técnica que compartas, con su corrección.</li>}
          {con143 && <li>Tus respuestas a la pregunta del día y las gracias que das, con tu nombre. El pulso del equipo es anónimo: solo se guardan los recuentos.</li>}
          {con145 && <li>En los retos de un protocolo o de vídeos de técnica, cuántos días o vídeos llevas (nunca los vídeos); y tu nombre en los clubes a los que llegas o en los que entras.</li>}
          {con147 && <li>Si confirmas con el código que estuviste en una quedada, tu nombre entre los que fueron; y tu grupo de ritmo en las salidas de carrera.</li>}
          {con148 && <li>Las guías y los protocolos que compartes, y tus fotos de una quedada o de la receta de la semana, con tu nombre.</li>}
          {con149 && <li>Tus compromisos (y a quién animas) y de qué sabes, si lo dices, con tu nombre.</li>}
          {con150 && <li>Si te apuntas a la pareja del mes, tu nombre a tu pareja (y a nadie más). Tu cápsula del tiempo, solo tú.</li>}
          {con151 && <li>Si entrenas a la vez con otros, tu nombre y a qué hora entrenas; y, mientras dura, cuántas series llevas (nunca los kilos) a quienes entrenan contigo.</li>}
          {con152 && <li>Quien entra una semana con el enlace de un compañero ve lo que publicas, sin tu nombre ni tu foto (puedes decir que no en los ajustes).</li>}
          <AyudantesEquipo />
        </ul>
      </div>
      <div class="pila-s qsc qsc-nunca">
        <strong><span class="qsc-ico" aria-hidden="true"><Icono n="candado" /></span>Lo que nunca se comparte</strong>
        <p class="secundario">{suyo ? 'Tu peso, tus medidas, la nutrición, los check-ins ni las molestias.' : con141 ? 'Tu peso, tus medidas, la nutrición, los check-ins, las molestias ni lo que hablas con tu coach. Tus vídeos de técnica, solo el que tú decidas compartir.' : 'Tu peso, tus medidas, la nutrición, los check-ins, las molestias, los vídeos de técnica ni lo que hablas con tu coach.'} Los kilos de un entreno, solo si tú lo eliges al compartirlo.</p>
      </div>
    </>
  );
}

// El coach le ha sacado de la comunidad: no ve nada ni puede volver a entrar hasta que le readmita
function FueraDeLaComunidad() {
  const [, Tc] = useTuCoach();
  return (
    <div class="contenido">
      <CabeceraGrande><div class="titulo"><h1>Equipo</h1></div></CabeceraGrande>
      <Vacio icono="equipo" imagen="vacio-comunidad" ancha titulo="No estás en la comunidad">{Tc} te ha sacado de la comunidad del equipo. Si quieres volver, {Tc === 'Pelayo' ? 'escríbele' : 'habla con él'}.</Vacio>
    </div>
  );
}

// Las normas del equipo (v0.44), en una hoja. Con alLeer, abajo «He leído las normas» (la entrada); sin él, solo
// para leerlas (los ajustes)
// (113) normasEquipo: las propias del equipo (las escribe el coach), debajo de las de siempre
export function HojaNormas({ alCerrar, alLeer = null, normasEquipo = null }) {
  const [, Tc] = useTuCoach();
  return (
    <Hoja titulo={NORMAS_COMUNIDAD.titulo} alCerrar={alCerrar}>
      <div class="pila">
        <Imagen id="equipo-normas" clase="franja-ilu franja-hoja" tamanos="(min-width: 640px) 560px, 92vw" />
        <ListaNormas />
        {normasEquipo && <TextoNormasEquipo texto={normasEquipo} nombreCoach={Tc} />}
        {alLeer && <button class="btn btn-primario btn-grande" onClick={alLeer}><Icono n="hecho" /> He leído las normas</button>}
      </div>
    </Hoja>
  );
}
export function ListaNormas() {
  // (sin coach) quien va por su cuenta no tiene un coach que le lleve la salud: la misma norma, dicha para él
  const sinCoach = useSinCoach();
  const para = (t) => (sinCoach ? t.replace('eso lo lleva tu coach. Si alguien pregunta, que se lo pregunte a él.', 'eso es cosa de su médico o de un profesional que le conozca.') : t);
  return (
    <div class="pila normas">
      <p>{NORMAS_COMUNIDAD.intro}</p>
      <ol class="lista-normas">
        {NORMAS_COMUNIDAD.puntos.map(([principal, detalle]) => <li key={principal}><strong>{principal}</strong> {para(detalle)}</li>)}
      </ol>
      <p class="peq secundario">{NORMAS_COMUNIDAD.cierre}</p>
    </div>
  );
}

function EntrarComunidad({ antes, cambio = null, normasEquipo = null, alEntrar }) {
  const { api, atleta, aviso } = useApp();
  const medidas = useMedida();
  const [tc] = useTuCoach();
  const [nombre, setNombre] = useState(antes?.nombre || nombreEquipo(atleta?.nombre));
  const [ocupado, una] = useUnaVez();
  const [error, setError] = useState(null);
  const [verNormas, setVerNormas] = useState(false);
  const [leidas, setLeidas] = useState(false);
  const entrar = (e) => {
    e.preventDefault();
    if (!leidas) { setError('Antes de entrar, lee las normas del equipo.'); return; }
    una(async () => {
      setError(null);
      try {
        await api.entrarComunidad(nombre);
        // (113) las normas propias del equipo van en la misma hoja: leídas las dos, aceptadas las dos
        if (normasEquipo) await medidas.aceptarNormasEquipo().catch(() => {});
        aviso('¡Ya estás en el equipo!'); alEntrar();
      } catch (err) { setError(err.message); }
    });
  };
  return (
    <div class="contenido">
      <CabeceraGrande><div class="titulo"><h1>Equipo</h1><div class="sub">Para animaros entre los atletas de FBE</div></div></CabeceraGrande>
      <section class="panel panel-pad pila entrar-equipo">
        {/* (imágenes) la manada en fila bajo la luna */}
        <FranjaViva id="equipo-manada" clase="franja-manada" prioridad>
          <span class="fv-cielo"><span class="fv-luna" />{[[12, 14], [31, 9], [44, 22], [58, 7], [66, 27], [24, 34], [97, 30], [5, 30]].map(([x, y], i) => <i key={i} class="fv-estrella" style={{ left: `${x}%`, top: `${y}%`, '--espera': `${(i * 0.7) % 3}s` }} />)}</span>
        </FranjaViva>
        <Ilustracion n="equipo" clase="entrar-equipo-ilu" />
        <h2>{cambio === 'texto' ? 'Hemos cambiado lo que se comparte' : cambio === 'normas' ? 'Hemos actualizado las normas' : antes ? '¿Vuelves al equipo?' : 'Antes de entrar'}</h2>
        {cambio === 'texto' && <p class="nota peq">Para seguir en el equipo, lee lo que se comparte ahora (tu racha, tu perfil del equipo, tus votos, los ánimos y las menciones) y acéptalo. Mientras tanto, lo tuyo no se ve.</p>}
        {cambio === 'normas' && <p class="nota peq">Para seguir en el equipo, lee las normas y márcalas como leídas. Mientras tanto, lo tuyo no se ve.</p>}
        <p>Es voluntario. Dentro, los atletas de FBE que han entrado y {tc} os veis entre vosotros: os podéis animar, compartir un entreno y apuntaros a los retos.</p>
        <QueSeComparte />
        <p class="peq secundario">Puedes salir cuando quieras desde los ajustes del equipo: lo tuyo deja de verse para los demás.{antes ? ' Si vuelves, lo que dejaste vuelve a verse.' : ''}</p>
        <div class="panel-pad normas-entrada pila-s">
          <strong>{NORMAS_COMUNIDAD.titulo}</strong>
          <p class="peq secundario">Respeto, nada de comentarios sobre el cuerpo de nadie, ni consejos de salud, ni sacar fuera lo del equipo. Léelas antes de entrar.</p>
          <div class="separa">
            {leidas ? <span class="normas-leidas"><Icono n="hecho" /> Normas leídas</span> : <span class="peq terciario">Sin leer</span>}
            <button type="button" class="btn btn-peq" onClick={() => setVerNormas(true)}>{leidas ? 'Volver a leerlas' : 'Leer las normas'}</button>
          </div>
        </div>
        <form class="pila" onSubmit={entrar}>
          <div class="campo">
            <label for="eq-nombre">Tu nombre en el equipo</label>
            <input id="eq-nombre" class="entrada" maxLength={40} autoComplete="off" value={nombre} onInput={(e) => setNombre(e.currentTarget.value)} />
            <span class="ayuda">Es el que verán los demás (de 2 a 40 letras).</span>
          </div>
          {error && <div class="error" role="alert">{error}</div>}
          {!leidas && <p class="peq terciario" id="eq-falta-normas">Para entrar, lee antes las normas del equipo.</p>}
          <button class="btn btn-primario btn-grande" disabled={ocupado || !leidas || !nombreValido(nombre)} aria-describedby={leidas ? undefined : 'eq-falta-normas'}>
            {cambio ? 'Sí, quiero seguir' : 'Sí, quiero entrar'}
          </button>
        </form>
      </section>
      {verNormas && <HojaNormas normasEquipo={normasEquipo} alCerrar={() => setVerNormas(false)} alLeer={() => { setLeidas(true); setError(null); setVerNormas(false); }} />}
    </div>
  );
}

// ---------------------------------------------------------------- el muro
// v0.47: arriba, el resumen de la semana; filtros (en la propia consulta, así «Ver más» sigue funcionando); y, para
// el atleta, «Nuevo» en lo publicado por los demás desde su última visita (este móvil lo recuerda).
// (113) quien está en tu lista de bloqueados no sale al mencionar
const sinBloqueados = (personas, bloqueados) => (bloqueados?.length ? Object.fromEntries(Object.entries(personas).filter(([id]) => !bloqueados.some((b) => b.perfil_id === id))) : personas);
export function Muro({ coach = false, cambios = 0, miembro = null, eventos = 0, alEventos = null }) {
  const { api, aviso, backend, atleta } = useApp();
  // (1.0.5, punto 12; migración 134) quien va por su cuenta: «Mi grupo», los que empezaron su mismo lunes
  const grupo = useCarga(() => (!coach && atleta?.modalidad === 'por_su_cuenta' ? miGrupo(backend).catch(() => null) : Promise.resolve(null)), [atleta?.id], { recuerdo: atleta?.id ? `grupo-esencial:${atleta.id}` : null });
  const conGrupo = (grupo.datos?.personas || 0) >= GRUPO_MIN && grupo.datos.autores?.length > 0;
  const medidas = useMedida();
  const yo = api.uid();
  const abrirPerfil = usePerfil();
  // (diseño, tanda 37) el lobo de la marca para el chip «Coach» del muro y de sus hojas (que van fuera del muro)
  useEffect(() => { document.documentElement.style.setProperty('--lobo', `url(${LOBO})`); }, []);
  // v0.72 (044): los eventos (como tarjetas, en su sitio) y el atleta de la semana arriba, en «Todo» y sin búsqueda
  const [vEv, setVEv] = useState(0);
  const listaEventos = useCarga(() => api.eventosComunidad().catch(() => null), [eventos, vEv, cambios]);
  const destacado = useCarga(() => api.destacadoComunidad().catch(() => null), [cambios]);
  const recargarEventos = () => { setVEv((v) => v + 1); alEventos?.(); };
  const silencio = coach ? null : silenciadoHasta(miembro);
  const [filtro, setFiltro] = useState('todo');
  const [paginas, setPaginas] = useState(1);
  // v0.71: la búsqueda que se ha lanzado (la del cuadro, al darle a Buscar o a Intro)
  const [buscar, setBuscar] = useState('');
  const [escrito, setEscrito] = useState('');
  // (114) «Nuevo para ti» es «Todo» con solo lo de los demás desde tu última visita (se mira aquí, no en la base)
  // (141) «Mis personas»: lo de quienes sigo de cerca (como «Mi grupo»: «Todo», solo con sus autores)
  const misPersonas = useMisPersonas(cambios);
  const idsPersonas = Object.keys(misPersonas || {});
  // (2/1/2027) el muro de siempre, pedido ya al abrir Equipo (adelantarMuro) y recordado mientras la app esté abierta
  const deSiempre = !coach && filtro === 'todo' && paginas === 1 && !buscar && !cambios;
  const muro = useCarga(() => (deSiempre && tomarAdelanto(yo)) || api.muro({ limite: 20 * paginas, filtro: ['nuevo', 'grupo', 'personas'].includes(filtro) ? 'todo' : filtro, buscar, autores: filtro === 'grupo' ? grupo.datos?.autores || [] : filtro === 'personas' ? idsPersonas : null }), [paginas, filtro, cambios, buscar, filtro === 'personas' ? idsPersonas.join() : ''], { recuerdo: deSiempre ? claveMuro(yo) : null });
  const visto = useRef(coach ? null : leerVistoEquipo(yo)); // la visita anterior (al abrir el muro)
  const d = muro.datos;
  const { muroListo } = useContext(Turno);
  useEffect(() => { if (d || muro.error) muroListo?.(); }, [!!d, !!muro.error]);
  useEffect(() => {
    if (coach || !d || filtro !== 'todo' || buscar) return;
    const ultima = d.posts.filter((x) => !x.mio).map((x) => x.creado_en).sort().at(-1);
    const previo = leerVistoEquipo(yo);
    // (sonido 2, tanda 7) un aviso, una encuesta o un evento del coach que llega nuevo (de después de lo ya visto): su sonido
    if (previo && d.posts.some((x) => !x.mio && x.autor?.coach && ['aviso', 'encuesta', 'evento'].includes(x.tipo) && x.creado_en > previo)) sonarFBE('aviso-coach');
    guardarVistoEquipo(yo, [previo, ultima].filter(Boolean).sort().at(-1) || new Date().toISOString());
  }, [d]);
  // (v0.72: y lo programado, que sale en su lista)
  const [vProg, setVProg] = useState(0);
  const recargar = () => { setVProg((v) => v + 1); return muro.recargar(true); };
  const enTodo = filtro === 'todo' && !buscar;
  const posts = d ? (enTodo && listaEventos.datos?.length ? mezclarEventos(d.posts, listaEventos.datos, { hayMas: d.hayMas }) : d.posts) : [];
  const esNueva = (p) => !!visto.current && !p.mio && !p.fijada && p.creado_en > visto.current;
  // (comunidad viva) Las que llegan con el muro ya abierto (la tuya al publicarla, las de los demás al refrescar): entran
  // con un gesto. «hasta» es la más reciente que ya estaba; se pone al día al acabar el gesto.
  const claveLista = `${filtro}|${buscar}`;
  const cuando = (x) => new Date(x.creado_en).getTime() || 0;
  const reciente = d ? Math.max(0, ...d.posts.map(cuando)) : 0;
  const yaVistas = useRef({ clave: null, hasta: 0 });
  const [, repintar] = useState(0);
  // (otra lista, o muchas de golpe: eso es una carga, no una llegada)
  if (d && (yaVistas.current.clave !== claveLista || d.posts.filter((x) => cuando(x) > yaVistas.current.hasta).length > 3)) yaVistas.current = { clave: claveLista, hasta: reciente };
  const llega = (p) => !p.esEvento && cuando(p) > yaVistas.current.hasta;
  useEffect(() => {
    if (!d || reciente <= yaVistas.current.hasta) return undefined;
    const t = setTimeout(() => { yaVistas.current.hasta = reciente; repintar((n) => n + 1); }, 1600);
    return () => clearTimeout(t);
  }, [reciente]);
  const cambiarFiltro = (f) => { setFiltro(f); setPaginas(1); };
  const con043 = !!d?.con043;
  const filtros = con043 ? FILTROS_MURO_043 : FILTROS_MURO;
  const lanzarBusqueda = (e) => {
    e.preventDefault();
    const t = escrito.trim();
    if (t && !busquedaValida(t)) { aviso('Escribe al menos 2 letras para buscar.', 'error'); return; }
    apuntarBusqueda(yo, t);
    setBuscar(t); setPaginas(1);
  };
  const quitarBusqueda = () => { setEscrito(''); setBuscar(''); setPaginas(1); };
  const [verBuscar, setVerBuscar] = useState(false);
  const buscarAbierto = verBuscar || !!buscar;
  const alternarBuscar = () => {
    if (buscarAbierto) { quitarBusqueda(); setVerBuscar(false); return; }
    setVerBuscar(true);
    setTimeout(() => document.getElementById('eq-buscar')?.focus(), 0);
  };
  // (113) a quien has bloqueado no se le propone al mencionar; los avisos del coach que se ven quedan apuntados (solo cuántos);
  // y, en «Todo», el muro se abre en la última publicación que viste
  const caja = useRef(null);
  const bloqueados = useCarga(() => (coach || !d?.con113 ? Promise.resolve([]) : medidas.bloqueadosComunidad()), [cambios, !!d?.con113]);
  const personas = useMemo(() => sinBloqueados(d?.personas || {}, bloqueados.datos), [d?.personas, bloqueados.datos]);
  useAvisosVistos(caja, [d], !coach);
  const volver = useVolverAlMuro({ caja, posts: d?.posts, activo: !coach && enTodo && !!d, uid: yo, leer: leerUltimoMuro, guardar: guardarUltimoMuro });
  // (114) lo que cada uno ha elegido no ver (temas, palabras y a quién ha silenciado), con «Verlas»
  const con114 = !!d?.con114;
  const silenciados = useSilenciados(!coach && con114, cambios);
  const [verTodo, setVerTodo] = useState(false);
  const vistos = postsParaVer(posts, { coach, miembro, silenciados, filtro, visto: visto.current, todo: verTodo || !!buscar });
  const lista = vistos.posts;
  const primeraV = lista.findIndex(esNueva);
  const ultimaV = lista.map(esNueva).lastIndexOf(true);
  // (belleza 1) los separadores de días: Hoy, Ayer, Esta semana y Antes (no en una búsqueda)
  const seps = buscar ? {} : separadoresDia(lista);
  // (114) «A mí también» de las preguntas que se ven
  const amt = useCuentasAMiTambien(lista, con114);
  // (2 y belleza 12) al llegar desde un enlace o un aviso: a la publicación, resaltada (si no está cargada, su hoja)
  const [enlazada, setEnlazada] = useState(null);
  const resaltada = useIrAPost({ caja, posts: d?.posts, alAbrir: setEnlazada });
  // (belleza 10 y 50) cada minuto, con la app delante: las horas («hace 5 min») al día y, si hay publicaciones nuevas de los
  // demás, la pastilla «Hay publicaciones nuevas»
  const c114 = useComunidad114();
  const [nuevas, setNuevas] = useState(0);
  const [, tic] = useState(0);
  const masReciente = d?.posts?.filter((x) => !x.destacada).map((x) => x.creado_en).sort().at(-1) || null;
  useEffect(() => {
    if (!d) return undefined;
    setNuevas(0);
    const mirar = () => {
      if (document.visibilityState !== 'visible') return;
      tic((n) => n + 1);
      if (enTodo && masReciente) c114.nuevasDesde(masReciente).then(setNuevas).catch(() => {});
    };
    const i = setInterval(mirar, 60000);
    window.addEventListener('fbe-notificacion', mirar);
    return () => { clearInterval(i); window.removeEventListener('fbe-notificacion', mirar); };
  }, [masReciente, enTodo, !!d]);
  const verNuevas = () => { setNuevas(0); muro.recargar(true); caja.current?.scrollIntoView({ block: 'start', behavior: sinMovimiento() ? 'auto' : 'smooth' }); };
  // (belleza 46) en el ordenador, J y K bajan y suben de publicación en publicación (fuera de un cuadro de texto y de una hoja)
  useEffect(() => {
    const tecla = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || !['j', 'k'].includes(e.key)) return;
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"]') || document.querySelector('[aria-modal="true"]')) return;
      const arts = [...(caja.current?.querySelectorAll('article.post, article.evento-equipo') || [])];
      if (!arts.length) return;
      const ahora = arts.findIndex((a) => a === document.activeElement || a.contains(document.activeElement));
      const cab = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--alto-cab')) || 64) + 8;
      const sig = ahora >= 0 ? ahora + (e.key === 'j' ? 1 : -1) : e.key === 'j' ? arts.findIndex((a) => a.getBoundingClientRect().top > cab) : arts.length - 1;
      const el = arts[Math.max(0, Math.min(arts.length - 1, sig < 0 && e.key === 'j' ? arts.length - 1 : sig))];
      if (!el) return;
      e.preventDefault();
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: 'start', behavior: sinMovimiento() ? 'auto' : 'smooth' });
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, []);
  return (
    <SilencioCtx.Provider value={silencio}>
    <div class={`pila muro muro-caja${coach ? ' c19-muro-coach' : ''}`} ref={caja}>
      {volver.hayArriba && <button type="button" class="btn btn-peq ir-lo-nuevo" onClick={volver.irArriba}><Icono n="arriba" /> Ir a lo nuevo</button>}
      {nuevas > 0 && !volver.hayArriba && <button type="button" class="btn btn-peq ir-lo-nuevo hay-nuevas" onClick={verNuevas}><Icono n="arriba" /> Hay publicaciones nuevas</button>}
      {enTodo && destacado.datos?.actual && <TarjetaDestacado d={destacado.datos.actual} alAbrirPerfil={abrirPerfil} />}
      {/* (19/12/2026) «El año del equipo», en diciembre y enero, hasta que se abre o se quita */}
      {enTodo && <EnSuTurno id="eq-anio"><TarjetaAnioEquipo /></EnSuTurno>}
      {!coach && enTodo && <MientrasNoEstabas alVer={(a) => { setFiltro(a); setPaginas(1); }} />}
      <EnSuTurno id="eq-recuentos">
      {/* (diseño) los recuentos, plegados; los del mes (solo salen del 1 al 7) vienen abiertos hasta que se cierran */}
      <div class="equipo-filas">
        {enTodo && <PlegableEquipo id="mes" titulo="Resumen del mes" icono="trofeo" abiertaDeEntrada><MesEnEquipo cambios={cambios} /></PlegableEquipo>}
        {/* (19/12/2026) y el resto del mes, lo que va del mes en curso (plegado) */}
        {enTodo && <PlegableEquipo id="mes-curso" titulo="Lo que va de mes" icono="trofeo"><MesEnCurso cambios={cambios} /></PlegableEquipo>}
        <PlegableEquipo id="semana" titulo="Resumen de la semana" icono="progreso"><ResumenSemana cambios={cambios} /></PlegableEquipo>
      </div>
      </EnSuTurno>
      {filtro === 'todo' && !buscar && <BienvenidaNuevos />}
      {/* (social, 053) lo mejor de la semana pasada (lunes y martes) y quienes han hecho hoy la misma sesión */}
      {enTodo && d?.con053 && <LoMejorSemana posts={d.posts} Foto={FotoPost} />}
      {enTodo && d?.con053 && <MismaSesionHoy posts={d.posts} alCambiar={recargar} />}
      {/* (143) la pregunta del día (el lunes y el viernes, los rituales de la semana) */}
      {enTodo && <PreguntaDia coach={coach} cambios={cambios} />}
      {/* (148) la guía de la semana y «Cocinamos la misma» */}
      {enTodo && <SemanaEquipo coach={coach} cambios={cambios} alAbrir={setEnlazada} />}
      {silencio ? <LineaSilencio hasta={silencio} /> : <Compositor coach={coach} personas={personas} con043={con043} con044={!!d?.con044} con053={!!d?.con053} con113={!!d?.con113} con114={!!d?.con114} alPublicar={recargar} />}
      {coach && con043 && enTodo && <PreguntasPendientes cambios={cambios + vProg} alAbrir={setEnlazada} />}
      {coach && d?.con044 && <Programados cambios={cambios + vProg} alCambiar={() => muro.recargar(true)} />}
      {con043 && buscarAbierto && (
        <form class="buscar-muro" role="search" aria-label="Buscar en el muro" onSubmit={lanzarBusqueda}>
          <label class="sr" for="eq-buscar">Buscar en el muro</label>
          <input id="eq-buscar" type="search" class="entrada" maxLength={100} placeholder="Buscar por texto o nombre" value={escrito}
            onInput={(e) => { setEscrito(e.currentTarget.value); if (!e.currentTarget.value && buscar) quitarBusqueda(); }} />
          <button class="btn btn-icono" aria-label="Buscar"><Icono n="buscar" /></button>
        </form>
      )}
      {/* (belleza 35, segunda tanda) con el buscador vacío, lo último que has buscado y unas sugerencias */}
      {con043 && buscarAbierto && !escrito && !buscar && <BusquedasSugeridas alElegir={(t) => { setEscrito(t); apuntarBusqueda(yo, t); setBuscar(t); setPaginas(1); }} />}
      <div class="filtros-muro" role="group" aria-label="Qué ver en el muro">
        {con043 && (
          <button type="button" class="chip-filtro filtro-lupa" aria-expanded={buscarAbierto ? 'true' : 'false'} onClick={alternarBuscar}
            aria-label={buscarAbierto ? 'Cerrar la búsqueda' : 'Buscar en el muro'}><Icono n={buscarAbierto ? 'cerrar' : 'buscar'} /></button>
        )}
        {filtros.flatMap((x) => (x[0] === 'todo' && !coach ? [x, ['nuevo', 'Nuevo para ti']] : [x])).map(([k, t]) => (
          <button key={k} type="button" class="chip-filtro" data-filtro={k} aria-pressed={filtro === k ? 'true' : 'false'} onClick={() => cambiarFiltro(k)}>{ICONO_FILTRO[k] && <Icono n={ICONO_FILTRO[k]} class="ieq-16 fm-ico" />}{t}</button>
        ))}
        {!coach && idsPersonas.length > 0 && <button type="button" class="chip-filtro" data-filtro="personas" aria-pressed={filtro === 'personas' ? 'true' : 'false'} onClick={() => cambiarFiltro('personas')}><Icono n="equipo" class="ieq-16 fm-ico" />Mis personas</button>}
        {conGrupo && <button type="button" class="chip-filtro" data-filtro="grupo" aria-pressed={filtro === 'grupo' ? 'true' : 'false'} onClick={() => cambiarFiltro('grupo')}><Icono n="equipo" class="ieq-16 fm-ico" />Mi grupo</button>}
      </div>
      {filtro === 'grupo' && conGrupo && <p class="busqueda-activa peq" role="status"><span>{[lineaSemanaGrupo(grupo.datos, atleta?.esencial_inicio), `Sois ${grupo.datos.personas}; aquí salen los que están en Equipo`].filter(Boolean).join('. ')}.</span></p>}
      {!buscar && <LineaOcultas n={vistos.ocultas} viendo={verTodo} alCambiar={() => setVerTodo(!verTodo)} />}
      {buscar && (
        <p class="busqueda-activa peq" role="status"><span>Resultados de «<strong>{buscar}</strong>»</span>
          <button type="button" class="btn-texto mini" onClick={quitarBusqueda}>Quitar la búsqueda</button></p>
      )}
      <ErrorCaja error={muro.error} reintentar={() => muro.recargar()} />
      <ResaltarCtx.Provider value={buscar}>
      {!d ? <Siluetas forma="tarjetas" n={3} texto="Cargando el muro" />
        : !lista.length ? (buscar
          ? <Vacio icono="buscar" imagen="vacio-buscar" titulo="Nada por aquí">No hay publicaciones con «{buscar}»{filtro !== 'todo' ? ' en este filtro' : ''}. Prueba con otras palabras.</Vacio>
          : filtro === 'guardados'
            ? <Vacio icono="guardar" imagen="vacio-guardado" titulo="Aún no has guardado nada">Toca «Guardar» en una publicación para tenerla aquí (solo la ves tú, en todos tus móviles).</Vacio>
            : filtro === 'nuevo'
              ? <Vacio icono="hecho" imagen="vacio-buscar" titulo="Estás al día">No hay nada nuevo de los demás desde tu última visita.</Vacio>
            : filtro === 'todo'
              ? (posts.length
                ? <Vacio icono="ojo" imagen="vacio-buscar" titulo="Nada por aquí">Lo que hay ahora es de lo que has elegido no ver.</Vacio>
                : <Vacio ilustracion="equipo" imagen="vacio-comunidad" titulo="Aún no hay nada en el muro">{coach ? 'Publica un aviso para darles la bienvenida.' : 'Sé el primero: cuenta qué tal tu semana o comparte tu próximo entreno.'}</Vacio>)
              : <Vacio icono="equipo" imagen="vacio-buscar" titulo="Nada por aquí">No hay publicaciones con este filtro. Prueba con «Todo».</Vacio>
        ) : <ConVideosMuro posts={lista}>{lista.map((p, i) => (
          <Fragment key={p.id}>
            {i === primeraV && filtro !== 'nuevo' && <div class="muro-separa nuevo"><span>Nuevo<span class="sr"> desde tu última visita</span></span></div>}
            {seps[i] && <div class={`muro-dia muro-dia-${seps[i]}`}><span>{NOMBRE_GRUPO_DIA[seps[i]]}</span></div>}
            {p.esEvento ? <TarjetaEvento e={p} coach={coach} alCambiar={recargarEventos} />
              : <TarjetaPost post={p} coach={coach} personas={personas} alCambiar={recargar} llega={llega(p)} resaltada={resaltada === p.id} amt={amt[p.id] || null}
                nuevo={!coach && !!visto.current && !p.mio && p.creado_en > visto.current && !!p.autor?.coach && ['aviso', 'encuesta'].includes(p.tipo)} />}
            {i === ultimaV && i < lista.length - 1 && filtro !== 'nuevo' && <div class="muro-separa"><span>Ya lo habías visto</span></div>}
          </Fragment>
        ))}</ConVideosMuro>}
      </ResaltarCtx.Provider>
      {d?.hayMas && <button class="btn" onClick={() => setPaginas(paginas + 1)}>Ver más</button>}
      <BotonVolverArriba oculto={volver.hayArriba} />
      {enlazada && <HojaPostEnlazado id={enlazada} coach={coach} personas={personas} alCerrar={() => setEnlazada(null)} alCambiar={recargar} />}
    </div>
    </SilencioCtx.Provider>
  );
}

// (114) La publicación de un enlace o un aviso que no está en lo cargado del muro: su hoja de comentarios (con ella en pequeño arriba)
function HojaPostEnlazado({ id, coach, personas = {}, alCerrar, alCambiar }) {
  const { api, aviso } = useApp();
  const r = useCarga(() => api.muro({ id, limite: 1 }).then((x) => x.posts.find((p) => p.id === id) || null).catch(() => null), [id]);
  useEffect(() => { if (!r.cargando && r.datos === null) { aviso('Esa publicación ya no está (o no la puedes ver)', 'error'); alCerrar(); } }, [r.cargando, r.datos]);
  if (!r.datos) return null;
  return <HojaComentarios post={r.datos} coach={coach} personas={personas} alCerrar={alCerrar} alCambiar={alCambiar} />;
}

// ---------------------------------------------------------------- v0.69: bienvenida y «Entrenando ahora»
// Quien ha entrado por primera vez en los últimos 7 días: «Ana L. se ha unido al equipo» con «Dar la bienvenida 👋» (una vez
// por persona; nunca a uno mismo). Sale de comunidad_nuevos() (041): sin ella, nada.
function BienvenidaNuevos() {
  const { api, aviso } = useApp();
  const nuevos = useCarga(() => api.nuevosComunidad().catch(() => []), []);
  const [dadas, setDadas] = useState([]);
  const [ocupado, una] = useUnaVez();
  const lista = nuevos.datos || [];
  if (!lista.length) return null;
  const dar = (x) => una(async () => {
    try { await api.darBienvenida(x.perfil_id); setDadas((l) => [...l, x.perfil_id]); aviso(`Le has dado la bienvenida a ${x.nombre} 👋`); } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <div class="pila-s bienvenidas-nuevos">
      {lista.map((x) => {
        const dada = x.bienvenida || dadas.includes(x.perfil_id);
        return (
          <section key={x.perfil_id} class="panel panel-pad bienvenida-nuevo" aria-label={`${x.nombre} se ha unido al equipo`}>
            <span class="bn-ico" aria-hidden="true">👋</span>
            <div class="bn-texto pila-xs">
              <span><BotonPersona perfilId={x.perfil_id} nombre={x.nombre} foto={x.foto} avatar={false}><strong class="btn-persona-nombre">{x.nombre}</strong></BotonPersona> se ha unido al equipo</span>
              <span class="mini terciario">{cuando(x.desde)}</span>
            </div>
            <button type="button" class={`btn btn-peq ${dada ? 'hecho' : 'btn-primario'} bn-boton`} disabled={ocupado || dada} onClick={() => dar(x)}
              aria-label={dada ? `Bienvenida dada a ${x.nombre}` : `Dar la bienvenida a ${x.nombre}`}>
              {dada ? <><Icono n="hecho" /> Bienvenida dada</> : <>Dar la bienvenida <span aria-hidden="true">👋</span></>}
            </button>
          </section>
        );
      })}
    </div>
  );
}

// Arriba en Equipo: quién está entrenando ahora (solo quien lo ha encendido; ni horas ni nada de su sesión) con «🙌», que
// manda el ánimo de siempre (uno por persona y semana). Se vuelve a mirar cada dos minutos con la pestaña delante.
export function EntrenandoAhora() {
  const { api, aviso } = useApp();
  const [vuelta, setVuelta] = useState(0);
  const ahora = useCarga(() => api.entrenandoAhora(), [vuelta]);
  const animos = useCarga(() => api.animosComunidad().catch(() => null), []);
  const [nuevos, setNuevos] = useState([]);
  const [ocupado, una] = useUnaVez();
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) setVuelta((v) => v + 1); }, 120000);
    return () => clearInterval(t);
  }, []);
  const lista = ahora.datos || [];
  if (!lista.length) return null;
  const animado = (id) => nuevos.includes(id) || !!animos.datos?.mandados?.has(id);
  const animar = (x) => una(async () => {
    try { await api.animar(x.perfil_id); setNuevos((l) => [...l, x.perfil_id]); aviso(`Le has mandado ánimo a ${x.nombre} 🙌`); } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <section class="panel panel-pad entrenando-ahora" aria-labelledby="eq-entrenando-t">
      <h2 id="eq-entrenando-t" class="ea-t"><span class="ea-punto" aria-hidden="true" />Entrenando ahora</h2>
      <ul class="ea-lista">
        {lista.map((x) => (
          <li key={x.perfil_id} class="ea-persona">
            <BotonPersona perfilId={x.perfil_id} nombre={x.nombre} foto={x.foto} clase="ea-quien" claseAvatar="">
              <span class="btn-persona-nombre ea-nombre">{x.nombre}</span>
            </BotonPersona>
            <BotonAnimar nombre={x.nombre} animado={animado(x.perfil_id)} recien={nuevos.includes(x.perfil_id)} ocupado={ocupado} alAnimar={() => animar(x)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- v0.70: compañeros de racha e insignias
// Arriba en Equipo: tus parejas («Tú y Rubén M. · 🔥 4 semanas», con cómo va la semana de cada uno), las invitaciones que te
// llegan (Aceptar / Ahora no) y las que has mandado. Sin la 042, nada.
const estadoSemana = (v) => (v === true ? '✓ completa' : v === false ? 'aún no' : 'sin sesiones');
function CompanerosRacha({ cambios = 0 }) {
  const { api, aviso, perfil } = useApp();
  const [vuelta, setVuelta] = useState(0);
  const lista = useCarga(() => api.companerosComunidad(), [vuelta, cambios]);
  // (música 3) la lista de cada pareja (el coach no tiene parejas: no se pide)
  const esCoach = perfil?.rol === 'coach';
  const listasPar = useCarga(() => (esCoach || !api.listasCompaneros ? Promise.resolve(null) : api.listasCompaneros().catch(() => null)), [vuelta, cambios, esCoach]);
  const [invitar, setInvitar] = useState(false);
  const [terminar, setTerminar] = useState(null);
  const [ocupado, una] = useUnaVez();
  const filas = lista.datos;
  if (!filas) return null;
  const hacer = (fn, texto) => una(async () => {
    try { await fn(); if (texto) aviso(texto); setTerminar(null); setVuelta((v) => v + 1); } catch (e) { aviso(e.message, 'error'); }
  });
  const aceptadas = filas.filter((x) => x.estado === 'aceptada');
  const recibidas = filas.filter((x) => x.estado === 'pendiente' && !x.invito);
  const enviadas = filas.filter((x) => x.estado === 'pendiente' && x.invito);
  const libres = MAX_COMPANEROS - aceptadas.length - enviadas.length;
  const confirmar = (x, texto, fn) => (terminar === x.id ? (
    <span class="fila-envolver cp-confirmar">
      <span class="mini">{texto}</span>
      <button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={fn}>Sí</button>
      <button type="button" class="btn btn-peq" onClick={() => setTerminar(null)}>No</button>
    </span>
  ) : null);
  return (
    <section class="panel panel-pad pila-s companeros" aria-labelledby="eq-companeros-t">
      <div class="separa">
        <h2 id="eq-companeros-t" class="cp-t"><span aria-hidden="true">🤝 </span>Compañeros de racha</h2>
        {libres > 0 && <button type="button" class="btn btn-peq" onClick={() => setInvitar(true)}><Icono n="mas" /> Invitar</button>}
      </div>
      {!filas.length && <p class="peq secundario">Invita a hasta {MAX_COMPANEROS} del equipo: cada semana que los dos completéis la vuestra, sumáis racha juntos.</p>}
      {recibidas.map((x) => (
        <div key={x.id} class="cp-invitacion pila-xs">
          <span class="peq"><BotonPersona perfilId={x.perfil_id} nombre={x.nombre} foto={x.foto} avatar={false}><strong class="btn-persona-nombre">{x.nombre}</strong></BotonPersona> te invita a ser compañeros de racha</span>
          <span class="fila-envolver">
            <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} aria-label={`Aceptar a ${x.nombre} como compañero de racha`}
              onClick={() => hacer(() => api.responderCompanero(x.id, true), `${x.nombre} y tú ya sois compañeros de racha`)}>Aceptar</button>
            <button type="button" class="btn btn-peq" disabled={ocupado} aria-label={`Ahora no: rechazar la invitación de ${x.nombre}`}
              onClick={() => hacer(() => api.responderCompanero(x.id, false), 'Invitación rechazada')}>Ahora no</button>
          </span>
        </div>
      ))}
      {(aceptadas.length > 0 || enviadas.length > 0) && (
        <ul class="lista cp-lista">
          {aceptadas.map((x) => (
            <li key={x.id} class={`cp-fila${x.mi_semana === true && x.su_semana === true ? ' juntos' : ''}`}>
              <AvatarEquipo perfilId={x.perfil_id} nombre={x.nombre} foto={x.foto} clase="peq" />
              <span class="pila-xs cp-texto">
                <span class="cp-pareja">Tú y <BotonPersona perfilId={x.perfil_id} nombre={x.nombre} foto={x.foto} avatar={false}><strong class="btn-persona-nombre">{x.nombre}</strong></BotonPersona>
                  {x.racha > 0 && <> · {x.mi_semana === true && x.su_semana === true
                    ? <span class="cp-llamas" aria-hidden="true"><i>🔥</i><i>🔥</i></span>
                    : <span aria-hidden="true">🔥</span>} {x.racha} {x.racha === 1 ? 'semana' : 'semanas'}<span class="sr"> seguidas los dos</span></>}</span>
                <span class="mini terciario">Esta semana: tú {estadoSemana(x.mi_semana)} · {x.nombre} {estadoSemana(x.su_semana)}</span>
                {/* (música 3) vuestra lista: la ven los dos y les sale en la portada */}
                {(esCoach || !listasPar.datos) ? null : <ListaPareja id={x.id} nombre={x.nombre} listas={listasPar.datos} alCambiar={() => listasPar.recargar(true)} />}
                {confirmar(x, `¿Dejar de ser compañeros con ${x.nombre}?`, () => hacer(() => api.dejarCompanero(x.id), 'Ya no sois compañeros de racha'))}
              </span>
              {terminar !== x.id && <button type="button" class="btn btn-icono plano" aria-label={`Dejar de ser compañeros de racha con ${x.nombre}`} onClick={() => setTerminar(x.id)}><Icono n="cerrar" /></button>}
            </li>
          ))}
          {enviadas.map((x) => (
            <li key={x.id} class="cp-fila cp-enviada">
              <AvatarEquipo perfilId={x.perfil_id} nombre={x.nombre} foto={x.foto} clase="peq" />
              <span class="pila-xs cp-texto">
                <span class="peq">Invitación enviada a <strong>{x.nombre}</strong></span>
                {confirmar(x, '¿Retirar la invitación?', () => hacer(() => api.dejarCompanero(x.id), 'Invitación retirada'))}
              </span>
              {terminar !== x.id && <button type="button" class="btn btn-icono plano" aria-label={`Retirar la invitación a ${x.nombre}`} onClick={() => setTerminar(x.id)}><Icono n="cerrar" /></button>}
            </li>
          ))}
        </ul>
      )}
      {invitar && <HojaInvitarCompanero ya={filas.map((x) => x.perfil_id)} alCerrar={() => setInvitar(false)} alInvitar={() => { setInvitar(false); setVuelta((v) => v + 1); }} />}
    </section>
  );
}

// Elegir a quién invitar: los del equipo (ni uno mismo, ni el coach, ni con quien ya hay pareja o invitación)
function HojaInvitarCompanero({ ya = [], alCerrar, alInvitar }) {
  const { api, aviso } = useApp();
  const [tc] = useTuCoach();
  const personas = useCarga(() => api.personasComunidad(), []);
  const [ocupado, una] = useUnaVez();
  const lista = Object.entries(personas.datos || {}).map(([perfil_id, p]) => ({ perfil_id, ...p }))
    .filter((p) => !p.coach && p.perfil_id !== api.uid() && !ya.includes(p.perfil_id))
    .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
  const invitar = (p) => una(async () => {
    try { await api.invitarCompanero(p.perfil_id); aviso(`Invitación enviada a ${p.nombre}`); alInvitar(); } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <Hoja titulo="Invitar a un compañero de racha" alCerrar={alCerrar}>
      <div class="pila">
        <p class="peq secundario">Si acepta, cada semana que los dos completéis la vuestra sumáis racha juntos. La pareja la veis los dos, {tc} y el equipo (salvo si uno de los dos no sale en el ranking). Cualquiera la puede terminar.</p>
        {/* (personalización 3, tanda 8) quien entrena como tú, primero (si buscáis los dos) */}
        <AfinesCompanero ya={ya} invitar={invitar} ocupado={ocupado} />
        {personas.cargando && !personas.datos ? <Cargando texto="Cargando el equipo" /> : !lista.length ? <p class="secundario">No hay nadie más a quien invitar ahora mismo.</p> : (
          <ul class="lista cp-invitar">
            {lista.map((p) => (
              <li key={p.perfil_id} class="cp-fila">
                <Avatar nombre={p.nombre} foto={p.foto} clase="peq" />
                <span class="cp-texto">{p.nombre}</span>
                <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} aria-label={`Invitar a ${p.nombre}`} onClick={() => invitar(p)}>Invitar</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Hoja>
  );
}

// Las insignias conseguidas, en pequeño (junto al nombre en el ranking): emojis con su nombre para los lectores de pantalla
function InsigniasMini({ lista = [] }) {
  const ok = lista.filter((x) => x.conseguida);
  if (!ok.length) return null;
  return (
    <span class="insignias-mini" role="img" aria-label={`Insignias: ${ok.map((x) => x.nombre).join(', ')}`} title={ok.map((x) => x.nombre).join(' · ')}>
      {ok.map((x) => <span key={x.clave} aria-hidden="true">{x.emoji}</span>)}
    </span>
  );
}

// En el perfil: las conseguidas y, en el tuyo, la siguiente con su progreso
const claveInsignias = (uid) => `fbe-insignias-vistas:${uid}`;
function InsigniasPerfil({ lista = [], yo = false }) {
  const { api } = useApp();
  const ok = lista.filter((x) => x.conseguida);
  // (comunidad viva) en tu perfil, la insignia que aún no habías visto llega girando; se apunta en este móvil cuáles has
  // visto (la primera vez no se mueve ninguna: no se sabe cuál es nueva)
  const vistas = useRef(undefined);
  if (vistas.current === undefined) { try { vistas.current = JSON.parse(localStorage.getItem(claveInsignias(api.uid())) || 'null'); } catch { vistas.current = null; } }
  const nueva = (x) => yo && Array.isArray(vistas.current) && !vistas.current.includes(x.clave);
  useEffect(() => {
    if (!yo || !lista.length) return;
    try { localStorage.setItem(claveInsignias(api.uid()), JSON.stringify(ok.map((x) => x.clave))); } catch { /* sin sitio: se moverán otra vez */ }
  }, [yo, ok.length, lista.length]);
  const sig = yo ? siguienteInsignia(lista) : null;
  const huecos = yo ? lista.filter((x) => !x.conseguida) : [];
  if (!ok.length && !sig) return null;
  return (
    <section class="pila-s insignias-perfil" aria-labelledby="pe-insignias-t">
      <h3 id="pe-insignias-t" class="pe-sub">Insignias{yo && lista.length > 0 && <span class="mini terciario num pe-insignias-n"> {ok.length} de {lista.length}</span>}</h3>
      {!ok.length && <p class="peq terciario">{yo ? 'Aún ninguna: la primera está cerca.' : 'Aún ninguna.'}</p>}
      {(ok.length > 0 || huecos.length > 0) && (
        <ul class={`pe-insignias${huecos.length ? ' vitrina' : ''}`}>
          {ok.map((x) => <li key={x.clave} class={`chip insignia${nueva(x) ? ' nueva' : ''}`}><span aria-hidden="true">{x.emoji}</span>{x.nombre}</li>)}
          {huecos.map((x) => <li key={x.clave} class="chip insignia-hueco"><span aria-hidden="true">{x.emoji}</span>{x.nombre}<span class="sr"> (aún no{x.como ? `: ${x.como.toLowerCase()}` : ''})</span></li>)}
        </ul>
      )}
      {sig && (
        <div class="pila-xs insignia-siguiente">
          <span class="peq"><span aria-hidden="true">{sig.emoji} </span>Siguiente: <strong>{sig.nombre}</strong> · {sig.como.toLowerCase()}</span>
          <span class="barra-equipo" role="progressbar" aria-valuemin="0" aria-valuemax={sig.meta} aria-valuenow={sig.valor} aria-label={`${sig.nombre}: ${sig.valor} de ${sig.meta}`}>
            <span style={{ width: `${Math.max(sig.valor ? 4 : 0, Math.round((sig.valor / sig.meta) * 100))}%` }} />
          </span>
          <span class="mini terciario num">{sig.valor} de {sig.meta}</span>
        </div>
      )}
    </section>
  );
}

// Esta semana en el equipo (v0.47): solo recuentos, sin quien no sale en el ranking
function ResumenSemana({ cambios = 0 }) {
  const { api } = useApp();
  const r = useCarga(() => api.resumenSemanaComunidad(), [cambios]);
  // (compartir) la semana del equipo como tarjeta (solo recuentos, sin nombres): para el Instagram del coach o del equipo
  const [compartir, setCompartir] = useState(false);
  const x = r.datos;
  if (!x) return null;
  const datos = [
    [x.sesiones, x.sesiones === 1 ? 'sesión hecha' : 'sesiones hechas'],
    [<>{x.semana_completa}<span class="de"> de {x.miembros}</span></>, 'con la semana completa'],
    [x.records, x.records === 1 ? 'récord compartido' : 'récords compartidos'],
    [x.retos, x.retos === 1 ? 'reto en marcha' : 'retos en marcha'],
  ];
  return (
    <section class="panel panel-pad resumen-equipo" aria-labelledby="eq-resumen-t">
      <h2 id="eq-resumen-t" class="resumen-equipo-t">Esta semana en el equipo</h2>
      <dl class="resumen-equipo-num">
        {datos.map(([v, k], i) => <div key={i}><dt>{k}</dt><dd class="num">{v}</dd></div>)}
      </dl>
      {x.sesiones > 0 && <button type="button" class="btn btn-peq resumen-equipo-compartir" onClick={() => setCompartir(true)}><Icono n="compartir" /> Compartir la semana del equipo</button>}
      {compartir && <HojaCompartir logro tipo="equipo" titulo="Compartir la semana del equipo" datos={datosEquipoSemana(x)} nota="Solo lleva los recuentos del equipo: ningún nombre." alCerrar={() => setCompartir(false)} />}
    </section>
  );
}

// Un texto con menciones (v0.47): al escribir «@», propone a los del equipo (y al coach) por su nombre. alMencionar
// recibe a quien se elige; las menciones que se mandan son las que siguen en el texto (mencionesDeTexto).
function AreaConMenciones({ id, etiqueta, valor, alCambiar, personas = {}, alMencionar, maxLength, rows = 2, placeholder, claseEtiqueta = 'sr' }) {
  const { api } = useApp();
  const ref = useRef(null);
  const caja = useRef(null);
  const [en, setEn] = useState(null);
  const [activa, setActiva] = useState(0);
  const lista = useMemo(() => Object.entries(personas).map(([perfil_id, p]) => ({ perfil_id, ...p })), [personas]);
  const sug = en ? sugerenciasMencion(en.consulta, lista, api.uid()) : [];
  // (A2, 19/12) y al escribir «#», las fichas de técnica (se piden la primera vez que hace falta)
  const [et, setEt] = useState(null);
  const fichas = useFichasEtiquetas(!!et);
  const sugE = !sug.length && et && fichas ? sugerenciasEtiqueta(et.consulta, fichas) : [];
  const mirar = (el) => { const c = el.selectionStart ?? el.value.length; setEn(mencionEnCurso(el.value, c)); setEt(etiquetaEnCurso(el.value, c)); setActiva(0); };
  const elegirE = (f) => {
    const r = insertarEtiqueta(valor, et, f.nombre);
    alCambiar(r.texto);
    setEt(null);
    requestAnimationFrame(() => { const el = ref.current; if (el) { el.focus(); try { el.setSelectionRange(r.cursor, r.cursor); } catch { /* */ } } });
  };
  const elegir = (p) => {
    const r = insertarMencion(valor, en, p.nombre);
    alCambiar(r.texto);
    alMencionar?.(p);
    setEn(null);
    requestAnimationFrame(() => { const el = ref.current; if (el) { el.focus(); try { el.setSelectionRange(r.cursor, r.cursor); } catch { /* */ } } });
  };
  const tecla = (e) => {
    if (!sug.length && sugE.length) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActiva((activa + 1) % sugE.length); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActiva((activa - 1 + sugE.length) % sugE.length); }
      else if (e.key === 'Enter') { e.preventDefault(); elegirE(sugE[Math.min(activa, sugE.length - 1)]); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setEt(null); }
      return;
    }
    if (!sug.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiva((activa + 1) % sug.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActiva((activa - 1 + sug.length) % sug.length); }
    else if (e.key === 'Enter') { e.preventDefault(); elegir(sug[Math.min(activa, sug.length - 1)]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setEn(null); }
  };
  // Al salir del cuadro (y de sus propuestas), se cierran; con un margen para que llegue el toque en una propuesta
  const salir = () => setTimeout(() => { if (caja.current && !caja.current.contains(document.activeElement)) { setEn(null); setEt(null); } }, 300);
  return (
    <div class="area-menciones" ref={caja} onFocusOut={salir}>
      <label class={claseEtiqueta} for={id}>{etiqueta}</label>
      <textarea id={id} ref={ref} class="area" maxLength={maxLength} rows={rows} placeholder={placeholder} value={valor} aria-describedby={`${id}-ayuda`}
        onInput={(e) => { alCambiar(e.currentTarget.value); mirar(e.currentTarget); }} onKeyDown={tecla}
        onKeyUp={(e) => { if (!['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(e.key)) mirar(e.currentTarget); }} onClick={(e) => mirar(e.currentTarget)} />
      <span id={`${id}-ayuda`} class="sr">Escribe @ para mencionar a alguien del equipo, y # para enlazar la ficha de técnica de un ejercicio.</span>
      {sug.length > 0 && (
        <div class="menciones-sugeridas" role="group" aria-label="Mencionar a">
          {sug.map((p, i) => (
            <button key={p.perfil_id} type="button" class={i === activa ? 'activa' : ''} onMouseDown={(e) => e.preventDefault()} onClick={() => elegir(p)}>
              <Avatar nombre={p.nombre} foto={p.foto} clase="peq" /><span class="ms-nombre">{p.nombre}</span>{p.coach && <span class="chip morado chip-mini">Coach</span>}
            </button>
          ))}
        </div>
      )}
      {sugE.length > 0 && (
        <div class="menciones-sugeridas c19-tags-sug" role="group" aria-label="Fichas de técnica">
          {sugE.map((f, i) => (
            <button key={f.id} type="button" class={i === activa ? 'activa' : ''} onMouseDown={(e) => e.preventDefault()} onClick={() => elegirE(f)}>
              <span class="c19-tag-sug">{etiquetaDe(f.nombre)}</span><span class="ms-nombre">{f.nombre}</span>
            </button>
          ))}
        </div>
      )}
      <span class="sr" aria-live="polite">{sug.length ? `${sug.length === 1 ? 'Una persona' : `${sug.length} personas`} para mencionar: con las flechas eliges y con Intro la mencionas.`
        : sugE.length ? `${sugE.length === 1 ? 'Una ficha de técnica' : `${sugE.length} fichas de técnica`}: con las flechas eliges y con Intro la pones.` : ''}</span>
    </div>
  );
}

// El texto de una publicación o un comentario, con «@Nombre» resaltado (y que abre su perfil) solo para quien está
// mencionado de verdad
// (belleza 17) personas: con quién se ve en el equipo, para poner su foto pequeña en la pastilla de la mención
function TextoConMenciones({ texto, mencionados = [], clase = 'post-texto', como = 'p', personas = null }) {
  const abrir = usePerfil();
  const trozos = trozosConMenciones(texto, mencionados);
  const Etiqueta = como;
  return (
    <Etiqueta class={clase}>
      {trozos.map((t, i) => (t.perfil_id
        ? <button key={i} type="button" class={`mencion${personas?.[t.perfil_id] ? ' con-cara' : ''}`} onClick={() => abrir(t.perfil_id)}>{personas?.[t.perfil_id] && <Avatar nombre={personas[t.perfil_id].nombre} foto={personas[t.perfil_id].foto} clase="mencion-cara" />}{t.texto}</button>
        : <Fragment key={i}><TextoConEtiquetas texto={t.texto} Texto={TextoConEnlaces} /></Fragment>))}
    </Etiqueta>
  );
}

// (belleza 2, segunda tanda) Un texto largo, recortado con un degradado y «Leer más» (una vez abierto, se queda abierto)
function TextoLargo({ children, max = 8 }) {
  const ref = useRef(null);
  const [abierto, setAbierto] = useState(false);
  const [largo, setLargo] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || abierto || typeof ResizeObserver === 'undefined') return undefined;
    const medir = () => { if (!el.clientHeight) return; const lh = parseFloat(getComputedStyle(el.firstElementChild || el).lineHeight) || 22; setLargo(el.scrollHeight > lh * (max + 1)); };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [abierto]);
  return (
    <div class={`texto-largo${largo && !abierto ? ' tl-corto' : ''}`} style={{ '--tl-max': max }}>
      <div ref={ref} class="tl-dentro">{children}</div>
      {largo && !abierto && <button type="button" class="btn-texto mini tl-mas" onClick={() => setAbierto(true)}>Leer más</button>}
    </div>
  );
}

// v0.71 (043): con un tema (el de entrada, charla; el del coach, avisos) y hasta 4 fotos, reducidas en el móvil. Sin la 043,
// sin tema y con una foto.
// v0.72 (044): el coach, «Publicar ahora» o «Programar» (día y hora de Madrid) y sus plantillas de avisos
function Compositor({ coach, personas = {}, con043 = false, con044 = false, con053 = false, con113 = false, con114 = false, alPublicar }) {
  const { api, aviso } = useApp();
  // (114) encuestas anónimas y de varias respuestas
  const [anonima, setAnonima] = useState(false);
  const [varias, setVarias] = useState(false);
  // (belleza 41 y 42, segunda tanda) cómo va la subida de las fotos y la vista previa
  const [subida, setSubida] = useState(null); // { n, total }
  const [previa, setPrevia] = useState(false);
  const [tc] = useTuCoach();
  const [programar, setProgramar] = useState(false);
  const [plantillas, setPlantillas] = useState(false);
  const [modo, setModo] = useState('aviso'); // el coach: aviso o encuesta (v0.47)
  const [paraGrupo, setParaGrupo] = useState(null); // (143) el coach: para todo el equipo o para un grupo
  // (113) lo que empiezas a escribir se guarda si cierras sin publicar
  const [texto, setTexto, olvidarTexto, recuperado] = useBorrador('muro');
  const [verBorrador, setVerBorrador] = useState(recuperado);
  // (113) la frase que describe las fotos, un vídeo del canal (el coach) y la nota de voz de una pregunta
  const [alt, setAlt] = useState('');
  const [video, setVideo] = useState(null);
  const [elegirVideo, setElegirVideo] = useState(false);
  const [elegidas, setElegidas] = useState([]);
  const [fotos, setFotos] = useState([]); // [{ blob, url }]
  const [tema, setTema] = useState(temaPorDefecto(coach));
  const [fijada, setFijada] = useState(false);
  const [pregunta, setPregunta] = useState('');
  const [opciones, setOpciones] = useState(['', '']);
  const [cierre, setCierre] = useState('');
  const [ocupado, una] = useUnaVez();
  const input = useRef(null);
  const urls = useRef([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  // (diseño) El del atleta empieza plegado en una línea; al tocarlo se abre y ya se queda abierto mientras siga en el muro
  const [abierto, setAbierto] = useState(coach);
  // (053) los atletas también publican encuestas (una al día)
  const encuesta = (coach || con053) && modo === 'encuesta';
  const maxFotos = con043 ? MAX_FOTOS : 1;
  const elegir = async (e) => {
    const lista = [...(e.currentTarget.files || [])];
    e.currentTarget.value = '';
    if (!lista.length) return;
    const caben = Math.max(0, maxFotos - fotos.length);
    if (lista.length > caben) aviso(`Como mucho ${maxFotos} ${maxFotos === 1 ? 'foto' : 'fotos'} por publicación.`, 'error');
    const nuevas = [];
    for (const f of lista.slice(0, caben)) {
      try { const blob = await reducirFoto(f); const url = URL.createObjectURL(blob); urls.current.push(url); nuevas.push({ blob, url }); } catch (err) { aviso(err.message, 'error'); }
    }
    if (nuevas.length) setFotos((l) => [...l, ...nuevas].slice(0, maxFotos));
  };
  const quitarFoto = (i) => setFotos((l) => l.filter((_, k) => k !== i));
  const publicar = (e, publicarEn = null) => {
    e?.preventDefault();
    return una(async () => {
      try {
        const cuando = publicarEn ? ` para el ${fmtProgramado(publicarEn)}` : '';
        if (encuesta) {
          await api.publicarEnComunidad({ encuesta: { pregunta, opciones, cierre: cierre ? new Date(cierre).toISOString() : null, anonima: con114 && anonima, varias: con114 && varias }, fijada, publicarEn, paraGrupo: coach ? paraGrupo : null });
          setPregunta(''); setOpciones(['', '']); setCierre(''); setFijada(false); setAnonima(false); setVarias(false);
          aviso(publicarEn ? `Encuesta programada${cuando}` : coach ? 'Encuesta publicada en el muro' : 'Encuesta publicada: el equipo ya puede votar');
          setModo('aviso');
        } else {
          const post = await api.publicarEnComunidad({ texto, fotos: fotos.map((f) => f.blob), tema: con043 ? tema : null, fijada, menciones: mencionesDeTexto(texto, elegidas), publicarEn, paraGrupo: coach ? paraGrupo : null,
            ...(con113 && alt.trim() && fotos.length ? { alt } : {}), ...(con113 && video ? { video } : {}), alSubir: fotos.length ? (n, total) => setSubida({ n, total }) : null });
          olvidarTexto(); setVerBorrador(false); setFotos([]); setFijada(false); setElegidas([]); setAlt(''); setVideo(null);
          aviso(publicarEn ? `Aviso programado${cuando}` : post?.retenida ? 'Tu publicación está pendiente de revisión' : coach ? 'Aviso publicado en el muro' : tema === 'pregunta' && con043 ? `Pregunta publicada: ${tc} te contesta en los comentarios` : 'Publicado en el equipo');
          setTema(temaPorDefecto(coach));
        }
        setProgramar(false);
        setParaGrupo(null);
        alPublicar();
      } catch (err) { aviso(err.message, 'error'); } finally { setSubida(null); }
    });
  };
  // (belleza 40, segunda tanda) las fotos elegidas se reordenan arrastrándolas (o con las flechas, con el teclado)
  const mover = (de, a) => setFotos((l) => { if (a < 0 || a >= l.length || de === a) return l; const n = [...l]; const [x] = n.splice(de, 1); n.splice(a, 0, x); return n; });
  const arrastre = useRef(null);
  const empezarArrastre = (e, i) => {
    if (fotos.length < 2 || e.button > 0 || e.target.closest('button')) return;
    arrastre.current = { i, x: e.clientX, y: e.clientY, mueve: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const moverArrastre = (e) => {
    const a = arrastre.current;
    if (!a) return;
    if (!a.mueve && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 8) return;
    a.mueve = true;
    const sobre = document.elementFromPoint(e.clientX, e.clientY)?.closest('.compositor-foto');
    const j = sobre ? Number(sobre.dataset.i) : -1;
    if (j >= 0 && j !== a.i) { mover(a.i, j); a.i = j; vibrar('toque'); }
  };
  const soltarArrastre = () => { arrastre.current = null; };
  const guardarPlantilla = () => una(async () => {
    try { await api.guardarPlantilla(texto); aviso('Guardado como plantilla'); } catch (err) { aviso(err.message, 'error'); }
  });
  const vacio = !texto.trim() && !fotos.length;
  const encuestaLista = pregunta.trim() && opciones.filter((o) => o.trim()).length >= 2;
  const ahoraLocal = (() => { const d = new Date(Date.now() + 10 * 60000); return `${aISO(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; })();
  const esPregunta = con043 && !coach && tema === 'pregunta';
  const plegado = !coach && !abierto && vacio;
  // (113) una pregunta al coach, también con una nota de voz (hasta un minuto)
  const voz = useVozComunidad({
    clave: 'eq-pregunta',
    alEnviar: async ({ blob, segundos }) => {
      await api.publicarEnComunidad({ texto, tema: 'pregunta', menciones: mencionesDeTexto(texto, elegidas), voz: { blob, segundos } });
      olvidarTexto(); setVerBorrador(false); setElegidas([]);
      aviso(`Pregunta publicada: ${tc} te contesta en los comentarios`);
      setTema(temaPorDefecto(coach));
      alPublicar();
    },
  });
  return (
    <form class={`panel panel-pad pila-s compositor${plegado ? ' compositor-plegado' : ''}`} data-tema={tema || undefined} onSubmit={publicar} onFocusCapture={() => { if (!abierto) setAbierto(true); }} onClick={() => { if (!abierto) setAbierto(true); }}>
      {(coach || (con053 && !plegado)) && (
        <div class="segmentos compositor-modo" role="group" aria-label="Qué publicas">
          {[['aviso', coach ? 'Aviso' : 'Publicación'], ['encuesta', 'Encuesta']].map(([k, t]) => <button key={k} type="button" aria-pressed={modo === k ? 'true' : 'false'} onClick={() => setModo(k)}>{t}</button>)}
        </div>
      )}
      {encuesta ? (
        <div class="pila-s">
          <div class="campo"><label for="eq-pregunta">Pregunta</label>
            <textarea id="eq-pregunta" class="area" rows={2} maxLength={MAX_PREGUNTA} placeholder="¿Qué día os viene mejor para…?" value={pregunta} onInput={(e) => setPregunta(e.currentTarget.value)} /></div>
          {opciones.map((o, i) => (
            <div class="campo encuesta-campo" key={i}>
              <label for={`eq-opcion-${i}`}>Opción {i + 1}</label>
              <span class="fila encuesta-campo-fila">
                <input id={`eq-opcion-${i}`} class="entrada" maxLength={MAX_OPCION} value={o} onInput={(e) => { const n = [...opciones]; n[i] = e.currentTarget.value; setOpciones(n); }} />
                {i >= 2 && <button type="button" class="btn btn-icono plano" aria-label={`Quitar la opción ${i + 1}`} onClick={() => setOpciones(opciones.filter((_, k) => k !== i))}><Icono n="cerrar" /></button>}
              </span>
            </div>
          ))}
          {opciones.length < 4 && <button type="button" class="btn btn-peq plano" style="justify-self:start" onClick={() => setOpciones([...opciones, ''])}><Icono n="mas" /> Otra opción</button>}
          <div class="campo"><label for="eq-cierre">Cierre (opcional)</label>
            <input id="eq-cierre" type="datetime-local" class="entrada" min={ahoraLocal} value={cierre} onInput={(e) => setCierre(e.currentTarget.value)} />
            <span class="ayuda">Hasta entonces, cada uno puede cambiar su voto. Sin cierre, siempre abierta.</span></div>
          {/* (114) de varias respuestas y anónima */}
          {con114 && (
            <div class="pila-xs enc-ajustes">
              <label class="casilla casilla-peq"><input type="checkbox" checked={varias} onChange={(e) => setVarias(e.currentTarget.checked)} /><span>Se puede elegir más de una</span></label>
              <label class="casilla casilla-peq"><input type="checkbox" checked={anonima} onChange={(e) => setAnonima(e.currentTarget.checked)} /><span>Anónima: se ven los resultados, no quién ha votado qué{coach ? ' (tampoco tú)' : ''}</span></label>
            </div>
          )}
        </div>
      ) : (
        <AreaConMenciones id="eq-texto" etiqueta={coach ? 'Aviso para el equipo' : esPregunta ? 'Tu pregunta para el coach' : 'Tu publicación'} valor={texto} alCambiar={setTexto} personas={personas}
          alMencionar={(p) => setElegidas((l) => [...l.filter((x) => x.perfil_id !== p.perfil_id), p])} maxLength={MAX_POST} rows={plegado ? 1 : 2}
          placeholder={coach ? 'Un aviso para todo el equipo…' : esPregunta ? `¿Qué le quieres preguntar a ${tc}?` : plegado ? '¿Qué tal tu semana?' : '¿Qué tal tu semana? Anima al equipo… (@ para mencionar)'} />
      )}
      {coach && con044 && !encuesta && (
        <div class="fila-envolver compositor-plantillas">
          <button type="button" class="btn btn-peq plano" onClick={() => setPlantillas(true)}><Icono n="plantillas" /> Usar plantilla</button>
          <button type="button" class="btn btn-peq plano" disabled={ocupado || !texto.trim()} onClick={guardarPlantilla}><Icono n="guardar" /> Guardar como plantilla</button>
        </div>
      )}
      {!encuesta && con043 && (
        <div class="compositor-tema">
          <label for="eq-tema" class="peq">Tema</label>
          <select id="eq-tema" class="entrada entrada-peq" value={tema} onChange={(e) => setTema(e.currentTarget.value)}>
            {temasPara(coach).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        </div>
      )}
      {!encuesta && con043 && !coach && (
        <p class="mini terciario compositor-nota">{esPregunta
          ? `Te contesta ${tc} en los comentarios: aquí van las dudas de salud, lesiones, fármacos, suplementos o dieta.`
          : 'Dudas de salud, lesiones, fármacos, suplementos o dieta: al coach, con el tema «Pregunta para el coach».'}</p>
      )}
      {/* (19/12/2026) mientras escribes una pregunta, las que ya están contestadas; y si hablas de peso corporal o calorías, un aviso */}
      {!encuesta && esPregunta && <PreguntasParecidas texto={texto} />}
      {!encuesta && !coach && !esPregunta && <AvisoCuerpo texto={texto} tuCoach={tc} alPreguntar={con043 ? () => setTema('pregunta') : null} />}
      {!encuesta && fotos.length > 0 && (
        <ul class={`compositor-fotos${fotos.length > 1 ? ' ordenables' : ''}`} aria-label={fotos.length === 1 ? 'La foto que vas a publicar' : `Las ${fotos.length} fotos que vas a publicar (arrástralas para cambiar el orden)`}>
          {fotos.map((f, i) => (
            <li key={f.url} class="compositor-foto" data-i={i} tabIndex={fotos.length > 1 ? 0 : undefined}
              aria-label={fotos.length > 1 ? `Foto ${i + 1} de ${fotos.length}: con las flechas, cambia su orden` : undefined}
              onPointerDown={(e) => empezarArrastre(e, i)} onPointerMove={moverArrastre} onPointerUp={soltarArrastre} onPointerCancel={soltarArrastre}
              onKeyDown={(e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const a = i + (e.key === 'ArrowLeft' ? -1 : 1); mover(i, a); requestAnimationFrame(() => document.querySelector(`.compositor-foto[data-i="${Math.max(0, Math.min(fotos.length - 1, a))}"]`)?.focus()); } }}>
              {fotos.length > 1 && <span class="cf-n num" aria-hidden="true">{i + 1}</span>}
              <img src={f.url} alt={`Foto ${i + 1} que vas a publicar`} draggable={false} />
              <button type="button" class="btn btn-icono btn-peq quitar-foto" aria-label={`Quitar la foto ${i + 1}`} onClick={() => quitarFoto(i)}><Icono n="cerrar" /></button>
            </li>
          ))}
        </ul>
      )}
      {/* (113) qué se ve en la foto, para quien no la ve (lo leen los lectores de pantalla) */}
      {!encuesta && con113 && fotos.length > 0 && (
        <div class="campo compositor-alt"><label for="eq-alt" class="peq">Qué se ve en {fotos.length > 1 ? 'las fotos' : 'la foto'} (opcional)</label>
          <input id="eq-alt" class="entrada entrada-peq" maxLength={MAX_ALT_FOTO} value={alt} onInput={(e) => setAlt(e.currentTarget.value)} placeholder="Por ejemplo: yo en la sentadilla, con la barra a la espalda" />
          <span class="ayuda">Lo leen los lectores de pantalla a quien no ve la foto.</span></div>
      )}
      {!encuesta && coach && video && <VideoElegido video={video} alQuitar={() => setVideo(null)} />}
      {voz.panel}
      {verBorrador && texto.trim() && <LineaBorrador alDescartar={() => { olvidarTexto(); setVerBorrador(false); }} />}
      {/* (belleza 41) la subida de las fotos, foto a foto */}
      {subida && (
        <span class="fotos-subida" role="progressbar" aria-valuemin="0" aria-valuemax={subida.total} aria-valuenow={subida.n} aria-label={`Subiendo las fotos: ${subida.n} de ${subida.total}`}>
          <span class="sf-barra" style={{ '--p': subida.total ? (subida.n + 0.35) / (subida.total + 0.35) : 0 }} /><span class="mini terciario sf-texto">Subiendo {subida.total === 1 ? 'la foto' : `las fotos: ${subida.n} de ${subida.total}`}…</span>
        </span>
      )}
      <div class="separa compositor-pie">
        <span class="fila-envolver">
          {!encuesta && <input ref={input} type="file" accept="image/*" multiple={maxFotos > 1} class="sr" tabIndex={-1} aria-label={maxFotos > 1 ? 'Fotos para la publicación' : 'Foto para la publicación'} onChange={elegir} />}
          {!encuesta && fotos.length < maxFotos && (
            <button type="button" class="btn btn-peq plano" onClick={() => input.current?.click()}>
              <Icono n="imagen" /> {maxFotos > 1 ? (fotos.length ? 'Otra foto' : 'Fotos') : 'Foto'}
            </button>
          )}
          {/* (113) un vídeo de tu canal (el coach) y una nota de voz en una pregunta */}
          {!encuesta && coach && con113 && !video && <button type="button" class="btn btn-peq plano" onClick={() => setElegirVideo(true)}><Icono n="video" /> Vídeo del canal</button>}
          {!encuesta && esPregunta && con113 && !voz.ocupada && <button type="button" class="btn btn-peq plano" disabled={ocupado} onClick={voz.empezar}><Icono n="micro" /> Nota de voz</button>}
          {coach && <label class="casilla casilla-peq"><input type="checkbox" checked={fijada} onChange={(e) => setFijada(e.currentTarget.checked)} /><span>Fijar arriba</span></label>}
          {coach && <SelectorGrupo valor={paraGrupo} alCambiar={setParaGrupo} />}
          {coach && paraGrupo && <span class="mini terciario c43-grupo-ayuda">{AYUDA_GRUPO}</span>}
          {/* (belleza 42) así lo verá el equipo */}
          {!encuesta && !plegado && !vacio && <button type="button" class="btn btn-peq plano" onClick={() => setPrevia(true)}><Icono n="ojo" /> Vista previa</button>}
        </span>
        <span class="fila compositor-enviar">
          {coach && con044 && (
            <button type="button" class="btn btn-peq" disabled={ocupado || (encuesta ? !encuestaLista : !texto.trim())} onClick={() => setProgramar(true)}><Icono n="reloj" /> Programar</button>
          )}
          <button class="btn btn-peq btn-primario" disabled={ocupado || (encuesta ? !encuestaLista : coach ? !texto.trim() : vacio)}>
            {ocupado ? 'Publicando…' : encuesta ? (coach && con044 ? 'Publicar ahora' : 'Publicar encuesta') : coach ? (con044 ? 'Publicar ahora' : 'Publicar aviso') : esPregunta ? 'Preguntar' : 'Publicar'}
          </button>
        </span>
      </div>
      {/* (belleza 39) un contador redondo al acercarte al límite */}
      {!encuesta && texto.length > MAX_POST * 0.8 && (
        <span class={`contador-letras${MAX_POST - texto.length <= 50 ? ' casi' : ''}`}>
          <svg class="cl-aro" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" class="cl-fondo" /><circle cx="10" cy="10" r="8" class="cl-lleno" transform="rotate(-90 10 10)" style={{ strokeDasharray: `${((Math.min(texto.length, MAX_POST) / MAX_POST) * 50.27).toFixed(2)} 50.27` }} /></svg>
          <span class="mini terciario">{MAX_POST - texto.length} letras más como mucho</span>
        </span>
      )}
      {previa && <HojaVistaPrevia texto={texto} fotos={fotos} tema={con043 ? tema : null} coach={coach} personas={personas} elegidas={elegidas} alCerrar={() => setPrevia(false)} />}
      {programar && <HojaProgramar titulo={encuesta ? 'Programar la encuesta' : 'Programar el aviso'} boton={encuesta ? 'Programar la encuesta' : 'Programar el aviso'}
        alCerrar={() => setProgramar(false)} alGuardar={({ enviarEn }) => publicar(null, enviarEn)} />}
      {plantillas && <HojaPlantillas alCerrar={() => setPlantillas(false)} alUsar={(t) => { setTexto(t); setPlantillas(false); aviso('Plantilla puesta: cámbiala si quieres antes de publicar'); }} />}
      {elegirVideo && <HojaVideosCanal alCerrar={() => setElegirVideo(false)} alElegir={(v) => { setVideo(v); setElegirVideo(false); }} />}
      {voz.hojas}
    </form>
  );
}

const TIPOS_POST = { aviso: 'Aviso del coach', entreno: 'Entreno compartido', logro: 'Logro', encuesta: 'Encuesta', aniversario: 'Aniversario en FBE' };

// (belleza 42, segunda tanda) Así lo verá el equipo: la publicación como saldrá en el muro (aún sin publicar)
function HojaVistaPrevia({ texto, fotos = [], tema = null, coach, personas = {}, elegidas = [], alCerrar }) {
  const { api } = useApp();
  const yo = personas[api.uid()] || { nombre: coach ? 'Coach' : 'Tú', foto: null };
  const t = String(texto || '').trim();
  const mencionados = elegidas.filter((p) => t.includes(`@${p.nombre}`)).map((p) => ({ perfil_id: p.perfil_id, nombre: p.nombre }));
  const meta = [coach ? TIPOS_POST.aviso : null, tema && tema !== 'avisos' ? nombreTema(tema) : null].filter(Boolean).join(' · ');
  const n = Math.min(fotos.length, 4);
  return (
    <Hoja titulo="Así lo verá el equipo" alCerrar={alCerrar}>
      <div class="pila">
        <article class={`panel panel-pad pila-s post post-${coach ? 'aviso' : 'post'} vista-previa${!coach && !n && fraseSola({ tipo: 'post', texto: t }) ? ' post-frase' : ''}`} data-tema={tema || undefined} aria-label="Vista previa de tu publicación">
          <header class="post-cab">
            <span class="btn-persona post-autor"><Avatar nombre={yo.nombre} foto={yo.foto} />
              <span class="post-quien"><span class="fila-envolver"><strong>{yo.nombre}</strong>{coach && <span class="chip morado">Coach</span>}</span><span class="mini terciario">{meta ? `${meta} · ` : ''}ahora</span></span></span>
          </header>
          <div class="post-cuerpo">
            {t && <TextoConMenciones texto={t} mencionados={mencionados} personas={personas} />}
            {n === 1 && <span class="post-foto-boton"><img class="post-foto cargada" src={fotos[0].url} alt="" /></span>}
            {n > 1 && <div class={`galeria-post galeria-mosaico gm-${n}`}>{fotos.slice(0, 4).map((f) => <div key={f.url} class="galeria-foto"><span class="post-foto-boton"><img class="post-foto cargada" src={f.url} alt="" /></span></div>)}</div>}
          </div>
        </article>
        <p class="mini terciario">Aún no se ha publicado: cierra para seguir escribiendo.</p>
      </div>
    </Hoja>
  );
}



function TarjetaPost({ post, coach, personas = {}, alCambiar, llega = false, resaltada = false, amt = null, nuevo = false }) {
  const { api, aviso } = useApp();
  const [tc] = useTuCoach();
  const [hoja, setHoja] = useState(null); // 'comentarios' | 'opciones' | 'quien' | 'avisar' | 'votos'
  const [ocupado, una] = useUnaVez();
  // (belleza 11, segunda tanda) al volver de comentarla, la publicación se resalta un momento
  const comento = useRef(false);
  const [recien, setRecien] = useState(false);
  useEffect(() => { if (!recien) return undefined; const t = setTimeout(() => setRecien(false), 1800); return () => clearTimeout(t); }, [recien]);
  const cerrarComentarios = () => { setHoja(null); if (comento.current) { comento.current = false; setRecien(true); } };
  // (belleza 22) el marcador de «Guardar» cae con un rebote
  const [cae, setCae] = useState(0);
  useEffect(() => { if (!cae) return undefined; const t = setTimeout(() => setCae(0), 700); return () => clearTimeout(t); }, [cae]);
  // Doble toque en la publicación: 💪 (si aún no lo tiene), con un pequeño salto (v0.47)
  const [pop, setPop] = useState(0);
  const toque = useRef(0);
  useEffect(() => { if (!pop) return undefined; const t = setTimeout(() => setPop(0), 800); return () => clearTimeout(t); }, [pop]);
  const reaccionar = (k) => una(async () => {
    // (belleza 14) y una vibración corta al darle (el salto ya estaba)
    if (post.miReaccion !== k) vibrar('toque');
    try { await api.reaccionar(post.id, k); await alCambiar(); } catch (e) { aviso(e.message, 'error'); }
  });
  const tocar = (e) => {
    if (e.target.closest('button, a, input, textarea, select')) return;
    const t = Date.now();
    if (t - toque.current < 350) {
      toque.current = 0;
      setPop(t);
      if (post.miReaccion !== 'fuerza') reaccionar('fuerza');
    } else toque.current = t;
  };
  // v0.71 (043): guardar (solo lo ve quien guarda)
  const [guardado, setGuardado] = useState(!!post.guardado);
  useEffect(() => setGuardado(!!post.guardado), [post.guardado]);
  const guardar = () => una(async () => {
    try {
      const v = await api.guardarPost(post.id, !guardado);
      setGuardado(!!v);
      if (v) setCae(Date.now());
      aviso(v ? 'Guardada: la tienes en «Guardados»' : 'Ya no está en «Guardados»');
      alCambiar();
    } catch (e) { aviso(e.message, 'error'); }
  });
  const todos = Object.values(post.reacciones).flat();
  const tipo = TIPOS_POST[post.tipo] || null;
  // El tema (v0.71): el de una publicación, o el de un aviso que no es «Avisos»
  const tema = post.tipo === 'post' || (post.tipo === 'aviso' && post.tema && post.tema !== 'avisos') ? nombreTema(post.tema) : null;
  const meta = [tipo, tema].filter(Boolean).join(' · ');
  // (belleza 3, 4 y 12, segunda tanda) si te menciona, una publicación de una frase y la que llega desde un enlace o un aviso
  const menciona = meMenciona(post, api.uid());
  return (
    <article tabIndex={-1} class={`panel panel-pad pila-s post post-${post.tipo} ${post.fijada ? 'fijada' : ''} ${post.oculta ? 'oculta' : ''}${llega ? ` post-llega${post.mio ? ' mia' : ''}` : ''}${post.tipo === 'aviso' && post.autor.coach && !post.oculta && !post.retenida ? ' post-pizarra' : ''}${post.destacada ? ' post-destacada' : ''}${menciona ? ' post-me-menciona' : ''}${fraseSola(post) ? ' post-frase' : ''}${resaltada ? ' post-resaltada' : ''}${recien ? ' post-comentada' : ''}${nuevo ? ' post-cinta' : ''}`} data-tema={post.tema || undefined} aria-label={`${tipo || 'Publicación'} de ${post.autor.nombre}`}
      data-post-id={post.id} data-visto-id={!coach && post.con113 && post.autor.coach && ['aviso', 'encuesta'].includes(post.tipo) ? post.id : undefined}>
      {/* (114) la destacada del día, arriba del muro */}
      {post.destacada && <CintaDestacada />}
      {/* (belleza 7, segunda tanda) un aviso del coach que aún no habías visto: la cinta «Nuevo» en la esquina */}
      {nuevo && <span class="cinta-nuevo" aria-hidden="true">Nuevo</span>}
      <header class="post-cab">
        <BotonPersona perfilId={post.autor_id} nombre={post.autor.nombre} foto={post.autor.foto} clase="post-autor" claseAvatar="">
          <span class="post-quien">
            <span class="fila-envolver"><strong>{post.autor.nombre}</strong>{post.autor.coach && <span class="chip morado">Coach</span>}<ChipGrupo grupo={post.para_grupo} />{menciona && <span class="chip chip-mini te-menciona">Te menciona</span>}</span>
            <span class="mini terciario">{meta ? `${meta} · ` : ''}{cuando(post.creado_en)}{post.editado_en ? <span class="post-editado"> · editado</span> : ''}</span>
          </span>
        </BotonPersona>
        {post.fijada && <span class="chip post-fijado"><Icono n="chincheta" />Fijado</span>}
        {(coach || post.mio || !post.autor.coach || post.con113) && <button class="btn btn-icono plano" aria-label="Opciones de la publicación" onClick={() => setHoja('opciones')}><Icono n="opciones" stroke-width="3" /></button>}
      </header>
      {post.oculta && <p class="nota peq">Oculta: los atletas no la ven.</p>}
      {post.retenida && (coach
        ? <p class="nota peq fila-envolver retenida-linea"><span>Pendiente de revisión (lleva una palabra filtrada): los atletas no la ven.</span>
            <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={() => una(async () => { try { await api.aprobarComunidad({ postId: post.id }); aviso('Aprobada: ya se ve'); alCambiar(); } catch (e) { aviso(e.message, 'error'); } })}><Icono n="hecho" /> Aprobar</button></p>
        : post.mio && <p class="nota peq retenida-linea" role="status">Tu publicación está pendiente de revisión: la verá el equipo cuando {tc} la apruebe.</p>)}
      {post.tema === 'pregunta' && post.respondidaCoach && <p class="post-pregunta mini"><span class="chip chip-mini ok"><Icono n="hecho" />Respondida por el coach</span></p>}
      {post.tipo === 'encuesta' ? <EncuestaPost post={post} coach={coach} personas={personas} alCambiar={alCambiar} alVerVotos={() => setHoja('votos')} /> : (
        <div class="post-cuerpo" onClick={tocar}>
          {post.tipo === 'entreno' && <TarjetaEntreno r={post.resumen} />}
          {post.tipo === 'logro' && <TarjetaLogro r={post.resumen} />}
          {post.tipo === 'aniversario' && <TarjetaAniversarioPost post={post} />}
          {/* (114) la receta compartida del recetario */}
          {post.tipo === 'receta' && <TarjetaReceta post={post} />}
          {/* (148) una guía o un protocolo compartidos */}
          {post.adjunto && <TarjetaAdjunto post={post} coach={coach} />}
          {post.texto && !soloVoz(post) && <TextoLargo><TextoConMenciones texto={post.texto} mencionados={post.mencionados} personas={personas} /></TextoLargo>}
          {/* (113) la nota de voz de una pregunta y el vídeo del canal de un aviso del coach */}
          {post.audio_ruta && <VozComunidad ruta={post.audio_ruta} seg={post.audio_seg} propio={post.mio} />}
          <VideoCanalPost post={post} />
          {/* (141) un vídeo de técnica compartido, con la corrección del coach */}
          <VideoDePost post={post} />
          {/* (social, 053) la publicación citada */}
          {post.cita && <PostCitado cita={post.cita} />}
          {/* (148) la foto de una quedada o de la receta de la semana */}
          {(post.evento_id || post.cocinada_id) && <MarcaFoto148 post={post} />}
          {(post.fotos || []).length > 0 ? <GaleriaPost rutas={post.fotos} autor={post.autor.nombre} alt={post.foto_alt} /> : post.foto_ruta && <FotoPost ruta={post.foto_ruta} autor={post.autor.nombre} alt={post.foto_alt} />}
          {pop > 0 && <span class="pop-fuerza" key={pop} aria-hidden="true">💪</span>}
        </div>
      )}
      {/* (114) «A mí también» en una pregunta al coach */}
      {post.tema === 'pregunta' && post.con114 && <AMiTambien post={post} coach={coach} cuenta={amt} />}
      <div class="post-pie">
        <ReaccionesPost post={post} con045={!!post.con045} ocupado={ocupado} alReaccionar={reaccionar} />
        <span class="post-pie-der">
          <button type="button" class="btn btn-peq plano post-comentar" onClick={() => setHoja('comentarios')}>
            <Icono n="mensaje" /> {post.comentarios ? `${post.comentarios} ${post.comentarios === 1 ? 'comentario' : 'comentarios'}` : 'Comentar'}
          </button>
          {/* (v0.187) lo mio, fuera del equipo, a un toque (antes solo en las opciones) */}
          {post.mio && ['entreno', 'logro', 'aniversario'].includes(post.tipo) && (
            <button type="button" class="btn btn-icono plano post-fuera" aria-label="Compartir fuera" title="Compartir fuera del equipo (Instagram, WhatsApp…)" onClick={() => setHoja('fuera')}><Icono n="compartir" /></button>
          )}
          {post.con043 && (
            <button type="button" class={`btn btn-icono plano post-guardar ${guardado ? 'guardado' : ''}${cae ? ' cae' : ''}`} aria-label="Guardar" aria-pressed={guardado ? 'true' : 'false'}
              title={guardado ? 'Guardada (solo la ves tú)' : 'Guardar'} disabled={ocupado} onClick={guardar}><Icono n="guardar" /></button>
          )}
        </span>
      </div>
      {todos.length > 0 && (() => {
        const caras = todos.slice(0, 3).map((n) => Object.values(personas).find((x) => x.nombre === n)).filter(Boolean);
        return (
          <button type="button" class={`btn-texto mini quien-reacciona${caras.length ? ' con-caras' : ''}`} onClick={() => setHoja('quien')}>
            {caras.length > 0 && <span class="qr-caras c19-caras" aria-hidden="true">{caras.map((x) => <Avatar key={x.nombre} nombre={x.nombre} foto={x.foto} clase="qr-cara" />)}</span>}
            {quienes(todos)}
          </button>
        );
      })()}
      {/* (113) cuántos han visto tu aviso (solo el número) */}
      {coach && post.mio && post.con113 && ['aviso', 'encuesta'].includes(post.tipo) && <LineaVistos post={post} />}
      {hoja === 'comentarios' && <HojaComentarios post={post} coach={coach} personas={personas} alCerrar={cerrarComentarios} alCambiar={alCambiar} alComentar={() => { comento.current = true; }} />}
      {hoja === 'quien' && <HojaQuien post={post} alCerrar={() => setHoja(null)} />}
      {hoja === 'votos' && <HojaVotantes post={post} alCerrar={() => setHoja(null)} />}
      {hoja === 'opciones' && <HojaOpcionesPost post={post} coach={coach} alCerrar={() => setHoja(null)} alCambiar={alCambiar} alAvisar={() => setHoja('avisar')} alSilenciar={() => setHoja('silenciar')} alFuera={() => setHoja('fuera')} alCitar={() => setHoja('citar')}
        alEditar={() => setHoja('editar')} alBloquear={() => setHoja('bloquear')} alChat={() => setHoja('chat')} alSilenciarPersona={() => setHoja('silenciar-persona')} />}
      {hoja === 'silenciar-persona' && <HojaSilenciarPersona perfilId={post.autor_id} nombre={post.autor.nombre} alCerrar={() => setHoja(null)} />}
      {hoja === 'editar' && <HojaEditarPost post={{ ...post, soloVoz: soloVoz(post) }} alCerrar={() => setHoja(null)} alGuardado={() => { setHoja(null); alCambiar(); }} />}
      {hoja === 'bloquear' && <HojaBloquear perfilId={post.autor_id} nombre={post.autor.nombre} alCerrar={() => setHoja(null)} alHecho={alCambiar} />}
      {hoja === 'chat' && <HojaCompartirConCoach post={{ ...post, soloVoz: soloVoz(post) }} alCerrar={() => setHoja(null)} />}
      {hoja === 'citar' && <HojaCitar post={post} personas={personas} alCerrar={() => setHoja(null)} alPublicado={() => { setHoja(null); alCambiar(); }} />}
      {hoja === 'fuera' && (post.tipo === 'entreno'
        ? <HojaCompartir plantillas datos={datosDePost(post)} titulo="Compartir fuera del equipo" alCerrar={() => setHoja(null)} />
        : <HojaCompartir logro tipo="logro" datos={datosDePost(post)} titulo="Compartir fuera del equipo" alCerrar={() => setHoja(null)} />)}
      {hoja === 'avisar' && <HojaAvisar postId={post.id} alCerrar={() => setHoja(null)} />}
      {hoja === 'silenciar' && <HojaSilenciarDe perfilId={post.autor_id} nombre={post.autor.nombre} alCerrar={() => setHoja(null)} />}
    </article>
  );
}

// La tarjeta de un entreno (la de la base o, al compartir, la vista previa). v0.51: como en Strava: el nombre en
// grande, las cifras condensadas (minutos, series, ejercicios y récords), los ejercicios con su pictograma (sale del
// nombre, que ya se comparte) y los récords resaltados. El resumen no trae los músculos: no hay mapa muscular.
export function TarjetaEntreno({ r }) {
  if (!r) return null;
  const ejercicios = r.ejercicios || [];
  const records = ejercicios.filter((e) => e.record);
  const serie = (e) => (e.kg != null ? `${pesoTxt(e.kg, 2)} × ${e.reps}` : e.reps != null ? `${e.reps} rep` : null);
  // (belleza 6) Solo si ha compartido los kilos: el ejercicio estrella (el de más carga) y la carga de cada uno, en pequeño (la
  // gráfica es un adorno: cada ejercicio con su serie ya está en la lista de debajo)
  const conCarga = r.con_kilos ? ejercicios.filter((e) => e.kg > 0) : [];
  const carga = (e) => e.e1rm || (e.kg && e.reps ? e.kg * (1 + e.reps / 30) : e.kg || 0);
  const estrella = conCarga.length ? conCarga.reduce((a, b) => (carga(b) > carga(a) ? b : a)) : null;
  const tope = Math.max(1, ...conCarga.map(carga));
  const cifras = [
    ['min', r.minutos ?? '—', 'Minutos'],
    ['series', r.series ?? 0, 'Series'],
    ['ejercicios', ejercicios.length, ejercicios.length === 1 ? 'Ejercicio' : 'Ejercicios'],
    ...(records.length ? [['records', records.length, records.length === 1 ? 'Récord' : 'Récords']] : []),
  ];
  return (
    <div class="entreno-equipo">
      <div class="ee-cab">
        <div class="pila-xs"><strong class="t-titular">{r.nombre}</strong>{r.fecha && <span class="mini secundario">{fmtConDia(r.fecha)}</span>}</div>
      </div>
      <dl class="ee-num">
        {cifras.map(([k, v, t]) => <div key={k}><dt class="k">{t}</dt><dd class="v marcador" style="margin:0">{v}</dd></div>)}
      </dl>
      {estrella && (
        <div class="ee-estrella">
          <span class="ee-estrella-ico" aria-hidden="true"><Icono n="estrella" /></span>
          <span class="pila-xs ee-estrella-txt"><span class="mini terciario">El ejercicio estrella</span><strong class="peq">{estrella.nombre}</strong></span>
          {serie(estrella) && <span class="num ee-estrella-carga">{serie(estrella)}</span>}
        </div>
      )}
      {conCarga.length >= 2 && (
        <svg class="ee-grafica" viewBox={`0 0 ${conCarga.length * 16} 40`} preserveAspectRatio="none" aria-hidden="true">
          {conCarga.map((e, i) => { const h = Math.max(4, Math.round((carga(e) / tope) * 36)); return <rect key={i} x={i * 16 + 3} y={40 - h} width="10" height={h} rx="2" class={e === estrella ? 'ee-barra ee-barra-estrella' : 'ee-barra'} />; })}
        </svg>
      )}
      {ejercicios.length > 0 && (
        <ul class="ee-ejercicios">
          {ejercicios.map((e, i) => (
            <li key={i}><Pictograma patron={patronEjercicio(e.nombre || '')} /><span>{e.nombre}</span>{r.con_kilos && serie(e) ? <span class="num secundario">{serie(e)}</span> : <span />}</li>
          ))}
        </ul>
      )}
      {records.map((e, i) => (
        <p class="ee-record" key={i}><Icono n="trofeo" /><span>Récord en {e.nombre}{r.con_kilos && e.e1rm ? ` · 1RM estimado ${pesoTxt(e.e1rm, 1)}` : ''}</span></p>
      ))}
    </div>
  );
}

// La tarjeta de un logro (v0.47): la hace la base al compartirlo (título, modo, objetivo, sesiones y fechas)
export function TarjetaLogro({ r }) {
  if (!r) return null;
  const equipo = r.modo === 'equipo';
  const equipos = r.modo === 'equipos';
  const u = (n) => unidadReto(r.medida || 'sesiones', n);
  return (
    <div class="logro-equipo">
      <span class="le-ico" aria-hidden="true"><Icono n="trofeo" /></span>
      <div class="pila-xs">
        <span class="mini le-k">{equipos ? `Reto por equipos conseguido${r.equipo ? ` · ${r.equipo}` : ''}` : equipo ? 'Reto de equipo conseguido' : 'Reto conseguido'}</span>
        <strong class="le-titulo">{r.titulo}</strong>
        <span class="mini secundario">
          {equipo ? `${r.hechas} ${u(r.hechas)} entre todo el equipo (el objetivo era ${r.objetivo})`
            : equipos ? `${r.hechas} ${u(r.hechas)} su equipo (el objetivo era ${r.objetivo})`
              : `${r.hechas} de ${r.objetivo} ${u(r.objetivo)}`}
          {r.desde && r.hasta ? ` · ${fmtCorta(r.desde)} – ${fmtCorta(r.hasta)}` : ''}
        </span>
      </div>
    </div>
  );
}

// Una encuesta del coach (v0.47): votar (y cambiar el voto) hasta el cierre; los resultados, al votar, al cerrarse
// o para el coach; quién ha votado, en una hoja
function EncuestaPost({ post, coach, personas = {}, alCambiar, alVerVotos }) {
  const { api, aviso } = useApp();
  const [ocupado, una] = useUnaVez();
  const e = post.encuesta || { opciones: [] };
  const r = post.resultados || { conteos: [], porcentajes: [], total: 0, miVoto: null, misVotos: [] };
  // (114) de varias respuestas (cada opción se marca o se desmarca) y anónima (nadie ve quién ha votado qué)
  const varias = !!e.varias;
  const anonima = !!e.anonima;
  const mis = r.misVotos || (r.miVoto != null ? [r.miVoto] : []);
  const he = mis.length > 0;
  const cerrada = encuestaCerrada(e);
  const puede = !coach && !cerrada;
  const verResultados = coach || cerrada || he;
  // (belleza 33, segunda tanda) tu foto pequeña junto a tu voto
  const miCara = personas?.[api.uid()];
  const votar = (i) => una(async () => {
    if (!varias && r.miVoto === i) return;
    try {
      const v = await api.votarEncuesta(post.id, i);
      aviso(varias ? (v == null ? 'Opción desmarcada' : 'Opción marcada') : r.miVoto == null ? 'Voto guardado' : 'Has cambiado tu voto');
      await alCambiar();
    } catch (err) { aviso(err.message, 'error'); }
  });
  const cierre = e.cierre ? new Date(e.cierre) : null;
  const textoCierre = cerrada ? 'Cerrada' : cierre ? `Cierra el ${fmtConDia(aISO(cierre))} a las ${cierre.getHours()}:${String(cierre.getMinutes()).padStart(2, '0')}` : 'Sin cierre';
  const max = Math.max(0, ...e.opciones.map((_, j) => r.porcentajes[j] || 0));
  const votos = varias ? r.personas ?? r.total : r.total;
  return (
    <div class={`encuesta pila-s${puede && !he ? ' sin-votar' : ''}${cerrada ? ' cerrada' : ''}`}>
      <TextoConMenciones texto={post.texto} mencionados={post.mencionados} clase="post-texto encuesta-pregunta" />
      {(anonima || varias) && (
        <span class="fila-envolver enc-tipo">
          {anonima && <span class="chip chip-mini"><Icono n="privacidad" class="ieq-12" />Anónima</span>}
          {varias && <span class="chip chip-mini"><Icono n="hecho" class="ieq-12" />Varias respuestas</span>}
        </span>
      )}
      <div class="encuesta-opciones" role="group" aria-label="Opciones de la encuesta">
        {e.opciones.map((o, i) => {
          const pct = r.porcentajes[i] || 0;
          const mia = mis.includes(i);
          const gana = verResultados && pct > 0 && pct === max;
          // (tanda del fin de semana, accesibilidad) lo que se ve primero (la opción y su porcentaje) y después los votos
          const etiqueta = verResultados ? `${o} ${pct} %: ${r.conteos[i] || 0} ${r.conteos[i] === 1 ? 'voto' : 'votos'}${mia ? ', tu voto' : ''}${gana && cerrada ? ', la más votada' : ''}` : o;
          const dentro = (
            <>
              {verResultados && <span class="eo-barra" style={{ '--pct': pct / 100 }} aria-hidden="true" />}
              <span class="eo-texto">{mia && (miCara ? <Avatar nombre={miCara.nombre} foto={miCara.foto} /> : <Icono n="hecho" />)}{o}{gana && cerrada && <span class="eo-copa" aria-hidden="true"><Icono n="trofeo" class="ieq-16" /></span>}</span>{verResultados ? ' ' : null}
              {verResultados && <span class="eo-pct num" aria-hidden="true">{pct} %</span>}
            </>
          );
          return puede
            ? <button key={i} type="button" class={`encuesta-opcion c19-eo ${mia ? 'mia' : ''}${gana ? ' gana' : ''}${varias ? ' varias' : ''}`} aria-pressed={mia ? 'true' : 'false'} aria-label={etiqueta} disabled={ocupado} onClick={() => votar(i)}>{dentro}</button>
            : <div key={i} class={`encuesta-opcion c19-eo solo ${mia ? 'mia' : ''}${gana ? ' gana' : ''}`} role="img" aria-label={etiqueta}>{dentro}</div>;
        })}
      </div>
      <div class="separa encuesta-pie">
        <span class="mini terciario">{votos} {varias ? (votos === 1 ? 'persona ha votado' : 'personas han votado') : votos === 1 ? 'voto' : 'votos'} · {textoCierre}{puede && !he ? (varias ? ' · Elige una o más' : ' · Elige una opción') : ''}</span>
        {r.total > 0 && verResultados && !anonima && <button type="button" class="btn-texto mini" onClick={alVerVotos}>Ver quién ha votado</button>}
      </div>
    </div>
  );
}

function HojaVotantes({ post, alCerrar }) {
  const r = post.resultados;
  return (
    <Hoja titulo="Quién ha votado" alCerrar={alCerrar}>
      <ul class="lista lista-quien">
        {(post.encuesta?.opciones || []).map((o, i) => (
          <li key={i} class="panel-pad pila-xs">
            <span class="lq-cab">{o} <span class="lq-n"><span class="sr">(</span>{r.conteos[i] || 0}<span class="sr">)</span></span></span>
            <span class="peq secundario">{r.quien[i]?.length ? r.quien[i].join(', ') : 'Nadie todavía'}</span>
          </li>
        ))}
      </ul>
      <p class="mini terciario">Solo salen los votos de quien sigue en el equipo.</p>
    </Hoja>
  );
}

// v0.71 (043): de 2 a 4 fotos, una detrás de otra: se pasan con el dedo (con el teclado, o con «Anterior» y «Siguiente»)
// (113) alt: lo que se ve en las fotos, escrito por quien publica (para los lectores de pantalla)
// (belleza 3) Varias fotos, en mosaico: dos lado a lado, tres con la primera grande y cuatro en cuadrícula (cada una se abre en
// grande al tocarla). Antes, una tira que se deslizaba de una en una
function GaleriaPost({ rutas = [], autor, alt = null }) {
  if (rutas.length < 2) return rutas[0] ? <FotoPost ruta={rutas[0]} autor={autor} alt={alt} /> : null;
  const n = Math.min(rutas.length, 4);
  return (
    <div class={`galeria-post galeria-mosaico gm-${n}`} role="group" aria-label={`${rutas.length} fotos de ${autor}`}>
      {rutas.slice(0, 4).map((r, k) => <div key={r} class="galeria-foto"><FotoPost ruta={r} autor={autor} n={k + 1} total={rutas.length} alt={alt} /></div>)}
    </div>
  );
}

export function FotoPost({ ruta, autor, n = 0, total = 0, alt: altAutor = null }) {
  const { api } = useApp();
  const [url, setUrl] = useState(null);
  const [cargada, setCargada] = useState(false);
  const [error, setError] = useState(false);
  const [grande, setGrande] = useState(false);
  useEffect(() => {
    let vivo = true;
    api.urlFotoComunidad(ruta).then((u) => vivo && setUrl(u)).catch(() => vivo && setError(true));
    return () => { vivo = false; };
  }, [ruta]);
  if (error) return <p class="mini terciario">La foto no está disponible.</p>;
  if (!url) return <div class="post-foto post-foto-cargando" aria-hidden="true" />;
  const alt = altAutor ? (total > 1 ? `${altAutor} (foto ${n} de ${total} de ${autor})` : `${altAutor} (foto de ${autor})`) : total > 1 ? `Foto ${n} de ${total} de ${autor}` : `Foto de ${autor}`;
  // (diseño, tanda 21) la foto se abre en grande desde su sitio (FotoGrande): la miniatura viaja hasta la pantalla
  // (113) la frase que escribió su autor va tal cual (sin pasarla a minúsculas)
  return (
    <>
      <button type="button" class="post-foto-boton" aria-label={`Ver en grande: ${altAutor ? alt : alt.toLowerCase()}`} onClick={(e) => abrirGrande(e.currentTarget.querySelector('img'), url, alt, setGrande)}>
        <img class={`post-foto${cargada ? ' cargada' : ''}`} src={url} alt={alt} loading="lazy" onLoad={() => setCargada(true)} />
      </button>
      {grande && <FotoGrande src={url} alt={alt} alCerrar={() => cerrarGrande(setGrande)} />}
    </>
  );
}

// (diseño, tanda 21) Una foto del muro a pantalla completa, sobre la noche de la marca. Se abre con una transición de
// vista en la que la miniatura viaja hasta su sitio grande (vt-foto) y vuelve al cerrarse; sin soporte o con «reducir
// movimiento», aparece y se va sin más. Escape, el velo y el botón cierran; el foco vuelve a la miniatura.
let miniaturaGrande = null;
function conVista(cambio) {
  const r = typeof document !== 'undefined' ? document.documentElement : null;
  if (!r || typeof document.startViewTransition !== 'function' || sinMovimiento() || r.dataset.vt) { cambio(); return; }
  r.dataset.vt = 'foto';
  let vt;
  try { vt = document.startViewTransition(() => { cambio(); return new Promise((ok) => setTimeout(ok, 0)); }); } catch { delete r.dataset.vt; cambio(); return; }
  const fin = () => { if (r.dataset.vt === 'foto') delete r.dataset.vt; if (miniaturaGrande) { miniaturaGrande.style.viewTransitionName = ''; } };
  vt.finished.then(fin, fin);
}
// (el nombre compartido solo puede estar en un elemento a la vez: en la miniatura antes de abrir y después de cerrar,
// en la grande mientras está abierta)
function abrirGrande(img, url, alt, setGrande) {
  miniaturaGrande = img || null;
  if (img) img.style.viewTransitionName = 'vt-foto';
  conVista(() => { setGrande(true); if (img) img.style.viewTransitionName = ''; });
}
function cerrarGrande(setGrande) {
  const img = miniaturaGrande;
  conVista(() => { setGrande(false); if (img?.isConnected) img.style.viewTransitionName = 'vt-foto'; });
}
function FotoGrande({ src, alt, alCerrar }) {
  return <Capa><FotoGrandeDentro src={src} alt={alt} alCerrar={alCerrar} /></Capa>;
}
function FotoGrandeDentro({ src, alt, alCerrar }) {
  const ref = useRef(null);
  useAtraparFoco(ref);
  // (diseño, tanda 23) la barra del sistema, de la noche de la foto
  useEffect(() => tenirBarra('#0E0D15'), []);
  useLayoutEffect(() => {
    const previo = document.activeElement;
    ref.current?.querySelector('.foto-grande-cerrar')?.focus({ preventScroll: true });
    const cuerpo = document.body;
    cuerpo.dataset.hojas = String(Number(cuerpo.dataset.hojas || 0) + 1);
    cuerpo.style.overflow = 'hidden';
    return () => {
      const quedan = Math.max(0, Number(cuerpo.dataset.hojas || 1) - 1);
      if (quedan) cuerpo.dataset.hojas = String(quedan); else { delete cuerpo.dataset.hojas; cuerpo.style.overflow = ''; }
      previo?.focus?.({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const tecla = (e) => {
      const modales = document.querySelectorAll('[aria-modal="true"]');
      if (modales.length && modales[modales.length - 1] !== ref.current) return;
      if (e.key === 'Escape') { e.preventDefault(); alCerrar(); }
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  });
  return (
    <div class="foto-grande" ref={ref} role="dialog" aria-modal="true" aria-label={alt} onClick={(e) => { if (e.target === e.currentTarget) alCerrar(); }}>
      <button type="button" class="btn btn-icono foto-grande-cerrar" aria-label="Cerrar" onClick={alCerrar}><Icono n="cerrar" /></button>
      <img src={src} alt={alt} style={{ viewTransitionName: 'vt-foto' }} />
    </div>
  );
}

// (social, 053) La publicación citada, en pequeño dentro de otra: quién, qué (texto, el nombre de la sesión o del logro) y su primera foto
function PostCitado({ cita }) {
  if (cita.borrada) return <p class="post-cita post-cita-borrada mini terciario">La publicación citada ya no está.</p>;
  const texto = cita.texto || (cita.tipo === 'entreno' ? cita.resumen?.nombre : cita.tipo === 'logro' ? cita.resumen?.titulo : cita.tipo === 'encuesta' ? 'Una encuesta' : '') || (cita.fotos?.length ? 'Una foto' : '');
  return (
    <blockquote class={`post-cita post-cita-${cita.tipo}`} data-tema={cita.tema || undefined}>
      <span class="post-cita-cab"><BotonPersona perfilId={cita.autor_id} nombre={cita.autor?.nombre || 'Alguien del equipo'} foto={cita.autor?.foto} claseAvatar="mini" /><span class="mini terciario">· {cuando(cita.creado_en)}</span></span>
      {texto && <p class="post-cita-texto peq">{String(texto).slice(0, 220)}{String(texto).length > 220 ? '…' : ''}</p>}
      {cita.fotos?.length > 0 && <div class="post-cita-foto"><FotoPost ruta={cita.fotos[0]} autor={cita.autor?.nombre || 'Alguien del equipo'} /></div>}
    </blockquote>
  );
}
// (social, 053) Citar la publicación de otro en una mía: tu comentario y la citada debajo
function HojaCitar({ post, personas = {}, alCerrar, alPublicado }) {
  const { api, aviso } = useApp();
  const [texto, setTexto] = useState('');
  const [elegidas, setElegidas] = useState([]);
  const [ocupado, una] = useUnaVez();
  const publicar = (e) => {
    e.preventDefault();
    una(async () => {
      try {
        await api.publicarEnComunidad({ texto, tema: 'charla', menciones: mencionesDeTexto(texto, elegidas), citaPostId: post.id });
        aviso('Publicado en el muro con la cita'); alPublicado();
      } catch (err) { aviso(err.message, 'error'); }
    });
  };
  return (
    <Hoja titulo="Citar en el muro" alCerrar={alCerrar}>
      <form class="pila" onSubmit={publicar}>
        <AreaConMenciones id="eq-cita-texto" etiqueta="Tu comentario" valor={texto} alCambiar={setTexto} personas={personas} alMencionar={(p) => setElegidas((l) => [...l.filter((x) => x.perfil_id !== p.perfil_id), p])}
          maxLength={MAX_POST} rows={3} placeholder="¿Qué quieres decir sobre esto?" />
        <PostCitado cita={{ ...post, autor: post.autor }} />
        <p class="mini terciario">A {post.autor.nombre} le llega un aviso de que has compartido su publicación.</p>
        <button class="btn btn-primario" disabled={ocupado || !texto.trim()}>Publicar</button>
      </form>
    </Hoja>
  );
}

function HojaQuien({ post, alCerrar }) {
  return (
    <Hoja titulo="Reacciones" alCerrar={alCerrar}>
      <ul class="lista lista-quien">
        {REACCIONES_TODAS.filter(([k]) => post.reacciones[k]?.length).map(([k, emoji, nombre]) => (
          <li key={k} class="panel-pad pila-xs"><span class="lq-cab" data-k={k}><span aria-hidden="true" class="lq-emoji">{['fuerza', 'fuego', 'aplauso', 'corazon', 'risa', 'trofeo'].includes(k) ? <IconoReaccion k={k} /> : emoji}</span> {nombre} <span class="lq-n"><span class="sr">(</span>{post.reacciones[k].length}<span class="sr">)</span></span></span><span class="peq secundario">{post.reacciones[k].join(', ')}</span></li>
        ))}
      </ul>
    </Hoja>
  );
}

// v0.72 (044): silenciar (el coach), sabiendo hasta cuándo lo está ya (la fila del miembro solo la ve el coach)
function HojaSilenciarDe({ perfilId, nombre, alCerrar, alCambiar = null }) {
  const { api } = useApp();
  const p = useCarga(() => api.perfilComunidad(perfilId).catch(() => null), [perfilId]);
  if (p.cargando && !p.datos) return null;
  return <HojaSilenciar perfilId={perfilId} nombre={nombre} hasta={silenciadoHasta(p.datos)} alCerrar={alCerrar} alCambiar={alCambiar} />;
}

function HojaOpcionesPost({ post, coach, alCerrar, alCambiar, alAvisar, alSilenciar = null, alFuera = null, alCitar = null, alEditar = null, alBloquear = null, alChat = null, alSilenciarPersona = null }) {
  const { api, aviso } = useApp();
  const medidas = useMedida();
  // (114) destacar (el coach), copiar el enlace y silenciar a alguien
  const c114 = useComunidad114();
  const destacadaAhora = !!post.destacada_hasta && Date.parse(post.destacada_hasta) > Date.now();
  const [tc] = useTuCoach();
  const sinCoach = useSinCoach();
  // (113) editar (los 15 minutos), seguir o dejar de seguir, fijar en tu perfil, compartir con tu coach y bloquear
  const con113 = !!post.con113;
  const editarMin = con113 ? minutosParaEditar(post) : 0;
  const [borrar, setBorrar] = useState(false);
  const [ocupado, una] = useUnaVez();
  const hacer = (fn, texto) => una(async () => {
    try { await fn(); aviso(texto); alCerrar(); alCambiar(); } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <Hoja titulo="Publicación" alCerrar={alCerrar}>
      {borrar ? (
        <div class="pila">
          <p>¿Borrar esta publicación? Se borran también sus comentarios, reacciones{post.tipo === 'encuesta' ? ' y votos' : ''}.</p>
          <div class="fila-envolver">
            <button class="btn" onClick={() => setBorrar(false)}>Cancelar</button>
            <button class="btn btn-peligro" disabled={ocupado} onClick={() => hacer(() => api.borrarDeComunidad(post), 'Publicación borrada')}><Icono n="basura" /> Sí, borrar</button>
          </div>
        </div>
      ) : (
        <div class="pila-s opciones-post">
          {editarMin > 0 && alEditar && <button class="btn" onClick={alEditar}><Icono n="editar" /> Editar <span class="mini terciario">· quedan {editarMin} min</span></button>}
          {coach && ['aviso', 'encuesta'].includes(post.tipo) && <button class="btn" disabled={ocupado} onClick={() => hacer(() => api.fijarEnComunidad(post.id, !post.fijada), post.fijada ? 'Ya no está fijado' : 'Fijado arriba')}><Icono n="chincheta" /> {post.fijada ? 'Quitar de arriba' : 'Fijar arriba'}</button>}
          {con113 && !coach && puedeFijarEnPerfil(post) && (
            <button class="btn" disabled={ocupado} onClick={() => hacer(() => medidas.fijarEnMiPerfil(post.id, !post.fijada_perfil_en), post.fijada_perfil_en ? 'Ya no está en tu perfil' : 'Fijada en tu perfil del equipo')}>
              <Icono n="chincheta" /> {post.fijada_perfil_en ? 'Quitar de mi perfil' : 'Fijar en mi perfil'}</button>
          )}
          {con113 && post.tipo !== 'momento' && (post.sigo === true
            ? <button class="btn" disabled={ocupado} onClick={() => hacer(() => medidas.seguirEnComunidad(post.id, false), 'Ya no te avisamos de esta publicación')}><Icono n="campana" /> Dejar de seguir</button>
            : post.sigo === false
              ? <button class="btn" disabled={ocupado} onClick={() => hacer(() => medidas.seguirEnComunidad(post.id, null), 'Vuelves a recibir sus avisos')}><Icono n="campana" /> Volver a recibir sus avisos</button>
              : <>
                  {!post.mio && <button class="btn" disabled={ocupado} onClick={() => hacer(() => medidas.seguirEnComunidad(post.id, true), 'Te avisaremos de cada comentario nuevo')}><Icono n="campana" /> Seguir esta publicación</button>}
                  {(post.mio || post.comentarios > 0) && <button class="btn" disabled={ocupado} onClick={() => hacer(() => medidas.seguirEnComunidad(post.id, false), 'Ya no te avisamos de esta publicación')}><Icono n="silencio" /> No recibir avisos de esta publicación</button>}
                </>)}
          {con113 && !coach && !sinCoach && alChat && <button class="btn" onClick={alChat}><Icono n="mensaje" /> Compartir con {tc}</button>}
          {/* (114) el enlace a esta publicación (al abrirlo, la app va a ella) */}
          {post.tipo !== 'momento' && !post.oculta && <button class="btn" onClick={() => { copiarEnlacePost(post.id, aviso); alCerrar(); }}><Icono n="enlace" /> Copiar el enlace</button>}
          {coach && post.con114 && (destacadaAhora || puedeDestacar(post)) && (
            <button class="btn" disabled={ocupado} onClick={() => hacer(() => c114.destacarPost(post.id, !destacadaAhora), destacadaAhora ? 'Ya no está destacada' : 'Destacada hoy arriba del muro: le llega un aviso')}>
              <Icono n="estrella" /> {destacadaAhora ? 'Quitar lo destacado' : 'Destacar hoy arriba del muro'}</button>
          )}
          {coach && !post.mio && <button class="btn" disabled={ocupado} onClick={() => hacer(() => api.ocultarEnComunidad(post.id, !post.oculta), post.oculta ? 'Vuelve a verse' : 'Oculta para los atletas')}><Icono n="ojo" /> {post.oculta ? 'Volver a mostrarla' : 'Ocultarla'}</button>}
          {/* (152) un ayudante del equipo oculta la publicación de otro atleta */}
          {!coach && <BotonAyudantePost post={post} alCambiar={() => { alCerrar(); alCambiar(); }} />}
          {coach && post.con044 && !post.mio && !post.autor.coach && alSilenciar && <button class="btn" onClick={alSilenciar}><Icono n="silencio" /> Silenciar a {post.autor.nombre}</button>}
          {!coach && !post.mio && !post.autor.coach && <button class="btn" onClick={alAvisar}><Icono n="bandera" /> Avisar al coach</button>}
          {/* (compartir) lo mío (un entreno, un logro o un aniversario), como imagen para fuera del equipo */}
          {post.mio && ['entreno', 'logro', 'aniversario'].includes(post.tipo) && alFuera && <button class="btn" onClick={alFuera}><Icono n="compartir" /> Compartir fuera del equipo</button>}
          {/* (social, 053) citar la de otro en una publicación mía */}
          {!coach && !post.mio && post.con053 && post.tipo !== 'momento' && alCitar && <button class="btn" onClick={alCitar}><Icono n="mensaje" /> Citar en el muro</button>}
          {post.con114 && !coach && !post.mio && !post.autor.coach && alSilenciarPersona && <button class="btn" onClick={alSilenciarPersona}><Icono n="silencio" /> Silenciar a {post.autor.nombre}</button>}
          {con113 && !coach && !post.mio && !post.autor.coach && alBloquear && <button class="btn" onClick={alBloquear}><Icono n="candado" /> Bloquear a {post.autor.nombre}</button>}
          {(coach || post.mio) && <button class="btn btn-peligro" onClick={() => setBorrar(true)}><Icono n="basura" /> Borrar</button>}
          {!coach && post.mio && <p class="mini terciario">Lo ven los del equipo y {tc} mientras sigas en la comunidad.</p>}
        </div>
      )}
    </Hoja>
  );
}

function HojaAvisar({ postId = null, comentarioId = null, alCerrar }) {
  const { api, aviso } = useApp();
  const [tc, Tc] = useTuCoach();
  const [motivo, setMotivo] = useState('');
  const [ocupado, una] = useUnaVez();
  return (
    <Hoja titulo="Avisar al coach" alCerrar={alCerrar}>
      <form class="pila" onSubmit={(e) => {
        e.preventDefault();
        una(async () => {
          try { await api.avisarAlCoach({ postId, comentarioId, motivo }); aviso(`Hecho: ${tc} lo mirará`); alCerrar(); } catch (err) { aviso(err.message, 'error'); }
        });
      }}>
        <p class="secundario">{Tc} lo verá{Tc === 'Pelayo' ? '' : ' en Revisar'} y decidirá. A quien lo ha escrito no se le dice quién ha avisado.</p>
        <div class="campo">
          <label for="eq-motivo">Por qué (si quieres)</label>
          <textarea id="eq-motivo" class="area" maxLength={MAX_MOTIVO} value={motivo} onInput={(e) => setMotivo(e.currentTarget.value)} />
        </div>
        <button class="btn btn-primario" disabled={ocupado}><Icono n="bandera" /> Avisar al coach</button>
      </form>
    </Hoja>
  );
}

// v0.69 (041): cada comentario con «Responder» y 💪 (uno por persona, con cuántos); las respuestas, debajo y sangradas (un
// nivel: responder a una respuesta cuelga del mismo comentario). Sin la 041, como antes.
function HojaComentarios({ post, coach, personas = {}, alCerrar, alCambiar, alComentar = null }) {
  const { api, aviso } = useApp();
  const [tc] = useTuCoach();
  const lista = useCarga(() => api.comentariosComunidad(post.id), [post.id]);
  // (141) «Me ha servido» en los comentarios de los demás
  const servido = useServido((lista.datos || []).map((k) => k.id));
  // (113) lo que empiezas a escribir se guarda (por publicación) si cierras sin comentar
  const [texto, setTexto, olvidarTexto] = useBorrador(`post:${post.id}`);
  const [elegidas, setElegidas] = useState([]);
  const [avisar, setAvisar] = useState(null);
  const [respondiendo, setRespondiendo] = useState(null); // { id, nombre }
  // v0.71 (043): la mejor respuesta (primero, con su distintivo) y, en una pregunta, guardarla como pregunta frecuente
  const [mejor, setMejor] = useState(post.mejor_comentario || null);
  const [frecuente, setFrecuente] = useState(null); // el comentario del coach que se guarda
  const [silenciar, setSilenciar] = useState(null); // v0.72: { perfilId, nombre }
  const [pegatinas, setPegatinas] = useState(false); // v0.73: elegir una pegatina
  // (114) el comentario fijado, editar el tuyo, comentar con una foto y el abanico de reacciones de un comentario
  const c114 = useComunidad114();
  const [fijado, setFijado] = useState(post.comentario_fijado || null);
  const [editando, setEditando] = useState(null); // { id, texto }
  const [foto, setFoto] = useState(null); // { blob, url }
  const [abanico, setAbanico] = useState(null); // id del comentario
  const inputFoto = useRef(null);
  useEffect(() => () => { if (foto?.url) URL.revokeObjectURL(foto.url); }, [foto?.url]);
  // (belleza 13 y 18) las respuestas plegadas que se han abierto, y tu comentario recién enviado (entra con un rebote)
  const [abiertas, setAbiertas] = useState(() => new Set());
  const [recien, setRecien] = useState(null);
  useEffect(() => { if (!recien) return undefined; const t = setTimeout(() => setRecien(null), 1100); return () => clearTimeout(t); }, [recien]);
  const silencio = useContext(SilencioCtx);
  const yo = api.uid();
  const [ocupado, una] = useUnaVez();
  const recargar = async () => { await lista.recargar(true); alCambiar(); };
  const despuesDeComentar = async (c) => {
    olvidarTexto(); setElegidas([]); setRespondiendo(null); setFoto(null);
    if (c?.id) setRecien(c.id);
    if (c?.responde_a) setAbiertas((x) => new Set([...x, c.responde_a]));
    await recargar();
    alComentar?.();
    if (c?.retenido) aviso('Tu comentario está pendiente de revisión');
  };
  const enviar = (e) => {
    e.preventDefault();
    una(async () => {
      try {
        const c = await api.comentarEnComunidad(post.id, texto, mencionesDeTexto(texto, elegidas), respondiendo?.id || null, null, foto?.blob || null);
        apuntarEmojis(yo, texto);
        await despuesDeComentar(c);
      } catch (err) { aviso(err.message, 'error'); }
    });
  };
  // (113) una nota de voz de hasta un minuto (con el texto escrito, si lo hay)
  const con113 = !!post.con113;
  const con114 = !!post.con114;
  const voz = useVozComunidad({
    clave: `eq-com:${post.id}`,
    alEnviar: async ({ blob, segundos }) => {
      const c = await api.comentarEnComunidad(post.id, texto, mencionesDeTexto(texto, elegidas), respondiendo?.id || null, { blob, segundos });
      await despuesDeComentar(c);
      if (!c?.retenido) aviso('Nota de voz enviada');
    },
  });
  const accion = (fn, texto2) => una(async () => { try { await fn(); if (texto2) aviso(texto2); await recargar(); } catch (err) { aviso(err.message, 'error'); } });
  const responder = (c) => {
    setRespondiendo({ id: c.responde_a || c.id, nombre: c.autor.nombre });
    requestAnimationFrame(() => document.getElementById('eq-comentario')?.focus());
  };
  const elegirMejor = (c) => una(async () => {
    const quitar = mejor === c.id;
    try {
      await api.mejorRespuesta(post.id, quitar ? null : c.id);
      setMejor(quitar ? null : c.id);
      aviso(quitar ? 'Ya no está marcada' : `Marcada como ${etiquetaMejor(post, c).toLowerCase()}`);
      await recargar();
    } catch (err) { aviso(err.message, 'error'); }
  });
  // (114) fijar un comentario arriba del hilo: quien publicó, o el coach
  // (152) y un ayudante del equipo, en las publicaciones de los atletas
  const soyAyudante = useSoyAyudante();
  const c19Fijar = useAyudanteFijar();
  const comoAyudante = !coach && !post.mio && soyAyudante && !post.autor?.coach;
  const puedeFijar = con114 && (coach || post.mio || comoAyudante);
  const fijar = (c) => una(async () => {
    const quitar = fijado === c.id;
    try {
      await (comoAyudante ? c19Fijar(post.id, quitar ? null : c.id) : c114.fijarComentario(post.id, quitar ? null : c.id));
      setFijado(quitar ? null : c.id); aviso(quitar ? 'Ya no está fijado' : 'Fijado arriba del hilo'); alCambiar();
    } catch (err) { aviso(err.message, 'error'); }
  });
  const reaccionarCom = (c, k) => accion(() => c114.reaccionarComentario(c.id, k));
  const guardarEdicion = (c) => una(async () => {
    try {
      await c114.editarComentario(c.id, editando.texto, mencionesDeTexto(editando.texto, c.mencionados || []));
      setEditando(null); aviso('Comentario editado'); await recargar();
    } catch (err) { aviso(err.message, 'error'); }
  });
  const elegirFoto = async (e) => {
    const f = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!f) return;
    try { const blob = await reducirFoto(f); setFoto({ blob, url: URL.createObjectURL(blob) }); } catch (err) { aviso(err.message, 'error'); }
  };
  const hilos = fijadoPrimero(mejorPrimero(hilosComentarios(lista.datos || []), mejor), fijado);
  // (belleza 17) un separador cuando cambia el día (si los comentarios son de más de un día)
  const dias = hilos.map((c) => etiquetaDia(c.creado_en));
  const variosDias = new Set(dias).size > 1;
  const item = (c, respuesta = false) => {
    const editable = con114 && c.mio && !c.oculto && !c.pegatina && !c.audio_ruta && Date.parse(c.creado_en) > Date.now() - 15 * 60000;
    const emojis = !c.pegatina && !c.foto_ruta && !c.audio_ruta ? soloEmojis(c.texto) : 0;
    const resp = c.respuestas || [];
    const plegadas = resp.length >= 2 && !abiertas.has(c.id) && !resp.some((r) => r.id === fijado || r.id === recien || r.id === editando?.id) && respondiendo?.id !== c.id;
    return (
      <li key={c.id} class={`comentario-equipo ${respuesta ? 'respuesta' : ''} ${c.id === mejor ? 'mejor' : ''}${c.id === fijado ? ' fijado' : ''}${c.id === recien ? ' hc-recien' : ''}${emojis ? ` hc-emojis hc-emojis-${emojis}` : ''}`}>
        {/* (la foto también abre el perfil, con el dedo; con el teclado, el nombre) */}
        <BotonFoto c={c} />
        <div class="pila-xs">
          <span class="peq"><BotonPersona perfilId={c.autor_id} nombre={c.autor.nombre} avatar={false} clase="comentario-nombre"><strong>{c.autor.nombre}</strong></BotonPersona>{c.autor.coach && <span class="chip morado chip-mini">Coach</span>}
            {/* (belleza 14) quien publicó, en sus comentarios */}
            {c.autor_id === post.autor_id && !c.autor.coach && <span class="chip chip-mini chip-autor">Autor</span>}
            {' '}<span class="mini terciario">{cuando(c.creado_en)}{c.editado_en ? ' · editado' : ''}</span></span>
          {c.id === fijado && <span class="chip chip-mini hc-fijado"><Icono n="chincheta" class="ieq-12" />Fijado</span>}
          {c.id === mejor && <span class="chip chip-mini ok insignia-mejor"><Icono n="hecho" />{etiquetaMejor(post, c)}</span>}
          {editando?.id === c.id ? (
            <form class="pila-xs hc-editar" onSubmit={(e) => { e.preventDefault(); guardarEdicion(c); }}>
              <label class="sr" for={`eq-editar-${c.id}`}>Tu comentario</label>
              <textarea id={`eq-editar-${c.id}`} class="area" rows={2} maxLength={MAX_COMENTARIO} value={editando.texto} onInput={(e) => setEditando({ ...editando, texto: e.currentTarget.value })} />
              <span class="fila-envolver">
                <button class="btn btn-peq btn-primario" disabled={ocupado || (!editando.texto.trim() && !c.foto_ruta)}>Guardar</button>
                <button type="button" class="btn btn-peq" onClick={() => setEditando(null)}>Cancelar</button>
              </span>
            </form>
          ) : c.pegatina ? <Pegatina k={c.pegatina} clase="pegatina-comentario" /> : !soloVoz(c) && !soloFoto(c) && <TextoConMenciones texto={c.texto} mencionados={c.mencionados} clase="post-texto peq" como="span" personas={personas} />}
          {c.foto_ruta && <span class="hc-foto"><FotoPost ruta={c.foto_ruta} autor={c.autor.nombre} /></span>}
          {c.audio_ruta && <VozComunidad ruta={c.audio_ruta} seg={c.audio_seg} propio={c.mio} />}
          {c.oculto && <span class="mini terciario">Oculto: los atletas no lo ven.</span>}
          {c.retenido && (coach ? <span class="mini terciario">Pendiente de revisión: los atletas no lo ven.</span>
            : c.mio && <span class="mini terciario retenida-linea">Tu comentario está pendiente de revisión: lo verán cuando {tc} lo apruebe.</span>)}
          <span class="fila-envolver comentario-acciones">
            <BotonServido c={c} servido={servido} ocupado={ocupado} />
            {c.con041 && !c.oculto && (c.con114
              ? <ReaccionesComentario c={c} ocupado={ocupado} abierto={abanico === c.id} alAbrir={() => setAbanico(c.id)} alCerrar={() => setAbanico(null)} alReaccionar={(k) => reaccionarCom(c, k)} />
              : (
                <button type="button" class="btn-texto mini fuerza-comentario" aria-pressed={c.miFuerza ? 'true' : 'false'} disabled={ocupado}
                  aria-label={`Fuerza: ${c.fuerza.length}${c.fuerza.length ? ` (${c.fuerza.join(', ')})` : ''}`} onClick={() => accion(() => api.reaccionarComentario(c.id))}>
                  <span aria-hidden="true">💪</span>{c.fuerza.length > 0 && <span class="num" aria-hidden="true">{c.fuerza.length}</span>}
                </button>
              ))}
            {c.con041 && !c.oculto && <button type="button" class="btn-texto mini" onClick={() => responder(c)} aria-label={`Responder a ${c.autor.nombre}`}>Responder</button>}
            {editable && editando?.id !== c.id && <button type="button" class="btn-texto mini" onClick={() => setEditando({ id: c.id, texto: soloFoto(c) ? '' : c.texto })} aria-label={`Editar tu comentario (quedan ${Math.max(1, Math.ceil((Date.parse(c.creado_en) + 15 * 60000 - Date.now()) / 60000))} min)`}>Editar</button>}
            {puedeFijar && !respuesta && !c.oculto && !c.retenido && (
              <button type="button" class="btn-texto mini" disabled={ocupado} aria-pressed={c.id === fijado ? 'true' : 'false'} onClick={() => fijar(c)}
                aria-label={c.id === fijado ? `Soltar el comentario de ${c.autor.nombre}` : `Fijar arriba el comentario de ${c.autor.nombre}`}>{c.id === fijado ? 'Soltar' : 'Fijar'}</button>
            )}
            {post.con043 && puedeElegirMejor({ post, comentario: c, coach, yo }) && (
              <button type="button" class="btn-texto mini" disabled={ocupado} aria-pressed={c.id === mejor ? 'true' : 'false'} onClick={() => elegirMejor(c)}
                aria-label={c.id === mejor ? `Quitar la marca «${etiquetaMejor(post, c)}» al comentario de ${c.autor.nombre}` : `Marcar el comentario de ${c.autor.nombre} como ${etiquetaMejor(post, c).toLowerCase()}`}>
                {c.id === mejor ? 'Quitar la marca' : etiquetaMejor(post, c)}
              </button>
            )}
            {post.con043 && coach && post.tema === 'pregunta' && c.autor.coach && !c.oculto && (
              <button type="button" class="btn-texto mini" disabled={ocupado} onClick={() => setFrecuente(c)}>Guardar como pregunta frecuente</button>
            )}
            {(coach || c.mio) && <button class="btn-texto mini peligro" disabled={ocupado} onClick={() => accion(() => api.borrarComentarioComunidad(c.id, c.audio_ruta, c.foto_ruta), 'Comentario borrado')}>Borrar</button>}
            {coach && !c.mio && <button class="btn-texto mini" disabled={ocupado} onClick={() => accion(() => api.ocultarComentarioComunidad(c.id, !c.oculto), c.oculto ? 'Vuelve a verse' : 'Comentario oculto')}>{c.oculto ? 'Mostrar' : 'Ocultar'}</button>}
            {!coach && <BotonAyudanteComentario comentario={c} alCambiar={recargar} />}
            {coach && c.retenido && <button class="btn-texto mini" disabled={ocupado} onClick={() => accion(() => api.aprobarComunidad({ comentarioId: c.id }), 'Aprobado: ya se ve')} aria-label={`Aprobar el comentario de ${c.autor.nombre}`}>Aprobar</button>}
            {coach && post.con044 && !c.mio && !c.autor.coach && <button class="btn-texto mini" onClick={() => setSilenciar({ perfilId: c.autor_id, nombre: c.autor.nombre })} aria-label={`Silenciar a ${c.autor.nombre}`}>Silenciar</button>}
            {!coach && !c.mio && !c.autor.coach && <button class="btn-texto mini" onClick={() => setAvisar(c.id)}>Avisar al coach</button>}
            {/* (perfil, tanda 4) un comentario de un compañero en tu publicación, a tu rincón de ánimo (solo lo ves tú) */}
            {!coach && !c.mio && !c.oculto && post.autor_id === yo && api.fijarAnimo && (
              <button type="button" class="btn-texto mini" disabled={ocupado} onClick={() => una(async () => { try { await api.fijarAnimo('comunidad', c.id, true); aviso('Guardado en tu rincón de ánimo, en tu perfil'); } catch (err) { aviso(err.message, 'error'); } })}
                aria-label={`A tu rincón: guardar el comentario de ${c.autor.nombre} en tu rincón de ánimo`}>A tu rincón</button>
            )}
          </span>
          {/* (belleza 13) dos respuestas o más, plegadas: «Ver 3 respuestas» con las caras de quien responde */}
          {resp.length > 0 && (plegadas ? (
            <button type="button" class="btn-texto mini ver-respuestas" aria-expanded="false" onClick={() => setAbiertas((x) => new Set([...x, c.id]))}>
              <span class="vresp-caras" aria-hidden="true">{[...new Map(resp.map((r) => [r.autor_id, r])).values()].slice(0, 3).map((r) => <Avatar key={r.autor_id} nombre={r.autor.nombre} foto={r.autor.foto} />)}</span>
              Ver {resp.length} respuestas
            </button>
          ) : <ul class="lista respuestas-equipo" aria-label={`Respuestas a ${c.autor.nombre}`}>{resp.map((r) => item(r, true))}</ul>)}
        </div>
      </li>
    );
  };
  return (
    <Hoja titulo="Comentarios" alCerrar={alCerrar}>
      <div class="pila">
        {/* (belleza 16) la publicación, en pequeño, arriba */}
        <PostMini post={post} />
        {/* (A2 #11) con 8 comentarios o más, en la app de iPhone con Apple Intelligence: el hilo, resumido por el móvil */}
        {lista.datos && <ResumenHilo post={post} comentarios={lista.datos} />}
        {lista.cargando && !lista.datos ? <EsqueletoComentarios /> : !(lista.datos || []).length ? (
          <p class="secundario">Aún no hay comentarios. ¡Anímale!</p>
        ) : (
          <ul class="lista comentarios-equipo">{hilos.map((c, i) => (
            <Fragment key={c.id}>
              {variosDias && (i === 0 || dias[i] !== dias[i - 1]) && c.id !== fijado && <li class="hc-dia" aria-hidden="true"><span>{dias[i]}</span></li>}
              {item(c)}
            </Fragment>
          ))}</ul>
        )}
        {silencio ? <LineaSilencio hasta={silencio} /> : (
        <form class={`pila-s comentar-caja hoja-pie-fijo${texto.trim() || foto ? ' con-texto' : ''}`} onSubmit={enviar}>
          {respondiendo && (
            <p class="respondiendo peq"><span>Respondiendo a <strong>{respondiendo.nombre}</strong></span>
              <button type="button" class="btn-texto mini" onClick={() => setRespondiendo(null)}>Cancelar la respuesta</button></p>
          )}
          {/* (14) las respuestas rápidas del coach: sus plantillas, a un toque (también al contestar) */}
          {coach && <RespuestasRapidas alUsar={(t) => { setTexto(t); requestAnimationFrame(() => document.getElementById('eq-comentario')?.focus()); }} />}
          {foto && (
            <span class="hc-foto-elegida">
              <img src={foto.url} alt="La foto de tu comentario" />
              <button type="button" class="btn btn-icono btn-peq quitar-foto hc-quitar" aria-label="Quitar la foto" onClick={() => setFoto(null)}><Icono n="cerrar" /></button>
            </span>
          )}
          <div class="comentar-fila">
            {personas[api.uid()] && <Avatar nombre={personas[api.uid()].nombre} foto={personas[api.uid()].foto} clase="comentar-cara" />}
            <AreaConMenciones id="eq-comentario" etiqueta={respondiendo ? `Tu respuesta a ${respondiendo.nombre}` : 'Tu comentario'} valor={texto} alCambiar={setTexto} personas={personas}
              alMencionar={(p) => setElegidas((l) => [...l.filter((x) => x.perfil_id !== p.perfil_id), p])} maxLength={MAX_COMENTARIO} rows={2}
              placeholder={foto ? 'Escribe algo sobre la foto (si quieres)…' : respondiendo ? 'Escribe tu respuesta…' : 'Escribe un comentario… (@ para mencionar)'} />
          </div>
          {/* (belleza 43) tus emojis más usados, a un toque */}
          {!voz.ocupada && <EmojisRapidos alElegir={(e) => setTexto(`${texto}${texto && !/\s$/.test(texto) ? ' ' : ''}${e}`.slice(0, MAX_COMENTARIO))} />}
          {voz.panel}
          {!voz.ocupada && (
          <span class="fila-envolver comentar-botones">
            <button class="btn btn-primario" disabled={ocupado || (!texto.trim() && !foto)}><Icono n="enviar" /> {respondiendo ? 'Responder' : 'Comentar'}</button>
            {con113 && !foto && <button type="button" class="btn" disabled={ocupado} onClick={voz.empezar}><Icono n="micro" /> Nota de voz</button>}
            {/* (114) comentar con una foto */}
            {con114 && !foto && (
              <>
                <input ref={inputFoto} type="file" accept="image/*" class="sr" tabIndex={-1} aria-label="Foto para el comentario" onChange={elegirFoto} />
                <button type="button" class="btn" disabled={ocupado} onClick={() => inputFoto.current?.click()}><Icono n="imagen" /> Foto</button>
              </>
            )}
            {post.con045 && !foto && (
              <button type="button" class="btn" aria-expanded={pegatinas ? 'true' : 'false'} onClick={() => setPegatinas(!pegatinas)}><span aria-hidden="true">✨</span> Pegatina</button>
            )}
          </span>
          )}
          {pegatinas && post.con045 && !foto && (
            <ElegirPegatina ocupado={ocupado} alElegir={(k) => una(async () => {
              try {
                const c = await api.pegatinaEnComunidad(post.id, k, respondiendo?.id || null);
                setPegatinas(false); setRespondiendo(null); await recargar(); alComentar?.();
                if (c?.retenido) aviso('Tu comentario está pendiente de revisión');
              } catch (err) { aviso(err.message, 'error'); }
            })} />
          )}
        </form>
        )}
      </div>
      {silenciar && <HojaSilenciarDe perfilId={silenciar.perfilId} nombre={silenciar.nombre} alCerrar={() => setSilenciar(null)} />}
      {avisar && <HojaAvisar comentarioId={avisar} alCerrar={() => setAvisar(null)} />}
      {voz.hojas}
      {frecuente && <HojaPreguntaFrecuente post={post} comentario={frecuente} alCerrar={() => setFrecuente(null)}
        alGuardar={async () => { setFrecuente(null); setMejor(frecuente.id); await recargar(); }} />}
    </Hoja>
  );
}

// (6 y belleza 20-21, segunda tanda) Las reacciones de un comentario: las que tiene (con cuántas) y «+», que abre las cuatro en
// abanico (también manteniéndolo pulsado). La misma otra vez la quita; otra, la cambia
// (6 y belleza 20) 💪, siempre y a un toque, como antes; las otras tres, cuando alguien las ha puesto; «+» (tocar o mantener) abre
// el abanico con las cuatro
function ReaccionesComentario({ c, ocupado, abierto, alAbrir, alCerrar, alReaccionar }) {
  const largo = usePulsarLargo(alAbrir);
  const con = REACCIONES_COMENTARIO.filter(([k]) => k === 'fuerza' || (c.reacciones?.[k] || []).length || c.miReaccion === k);
  return (
    <span class="reacciones-comentario" role="group" aria-label="Reacciones al comentario">
      {con.map(([k, emoji, nombre]) => {
        const l = c.reacciones?.[k] || [];
        return (
          <button key={k} type="button" class={`btn-texto mini rc-reaccion${k === 'fuerza' ? ' fuerza-comentario' : ''}`} data-k={k} aria-pressed={c.miReaccion === k ? 'true' : 'false'} disabled={ocupado}
            aria-label={`${nombre}: ${l.length}${l.length ? ` (${l.join(', ')})` : ''}`} onClick={() => alReaccionar(k)}>
            <span aria-hidden="true">{emoji}</span>{l.length > 0 && <Cuenta n={l.length} />}
          </button>
        );
      })}
      <span class="rc-mas-caja">
        <button type="button" class="btn-texto mini rc-mas" aria-label="Más reacciones" aria-expanded={abierto ? 'true' : 'false'} disabled={ocupado}
          {...largo} onClick={() => { if (largo.hecho.current) { largo.hecho.current = false; return; } abierto ? alCerrar() : alAbrir(); }}>
          <Icono n="mas" class="ieq-14" />
        </button>
        {abierto && <AbanicoReacciones lista={REACCIONES_COMENTARIO} mia={c.miReaccion} alElegir={alReaccionar} alCerrar={alCerrar} etiqueta="Elige una reacción" />}
      </span>
    </span>
  );
}

// v0.71 (043): el coach guarda una pregunta y su respuesta como pregunta frecuente (puede retocar los dos textos). Se guarda sin el
// nombre de quien preguntó y la ven todos los de dentro en «Preguntas».
function HojaPreguntaFrecuente({ post, comentario, alCerrar, alGuardar }) {
  const { api, aviso } = useApp();
  const [pregunta, setPregunta] = useState(post.texto || '');
  const [respuesta, setRespuesta] = useState(comentario.texto || '');
  const [ocupado, una] = useUnaVez();
  const guardar = (e) => {
    e.preventDefault();
    una(async () => {
      try {
        await api.guardarPreguntaFrecuente({ postId: post.id, comentarioId: comentario.id, pregunta, respuesta });
        aviso('Guardada en «Preguntas del equipo»');
        await alGuardar();
      } catch (err) { aviso(err.message, 'error'); }
    });
  };
  return (
    <Hoja titulo="Guardar como pregunta frecuente" alCerrar={alCerrar}>
      <form class="pila" onSubmit={guardar}>
        <p class="peq secundario">La verán todos los del equipo en «Preguntas», sin el nombre de quien preguntó. Puedes retocar los textos (por ejemplo, quitar algo personal).</p>
        <div class="campo"><label for="eq-faq-pregunta">Pregunta</label>
          <textarea id="eq-faq-pregunta" class="area" rows={3} maxLength={MAX_POST} value={pregunta} onInput={(e) => setPregunta(e.currentTarget.value)} /></div>
        <div class="campo"><label for="eq-faq-respuesta">Respuesta</label>
          <textarea id="eq-faq-respuesta" class="area" rows={4} maxLength={MAX_POST} value={respuesta} onInput={(e) => setRespuesta(e.currentTarget.value)} /></div>
        <button class="btn btn-primario" disabled={ocupado || !pregunta.trim() || !respuesta.trim()}><Icono n="hecho" /> Guardar como pregunta frecuente</button>
      </form>
    </Hoja>
  );
}

// v0.71 (043): las preguntas del equipo, las que el coach ha contestado en el muro y ha guardado. El coach las puede quitar.
// Sin la 043, el coach ve «Disponible tras la migración 043» (al atleta no le sale la pestaña).
export function PreguntasEquipo({ coach = false }) {
  const { api, aviso } = useApp();
  const [tc] = useTuCoach();
  const [vuelta, setVuelta] = useState(0);
  const lista = useCarga(() => api.preguntasEquipo(), [vuelta]);
  const [ocupado, una] = useUnaVez();
  if (lista.datos === null && lista.cargando) return <Siluetas forma="tarjetas" n={2} texto="Cargando las preguntas" />;
  if (lista.datos === null) return <Vacio ilustracion="espera" imagen="vacio-preguntas" icono="pregunta" titulo="Preguntas del equipo">{AVISO_043}.</Vacio>;
  const filas = lista.datos || [];
  const quitar = (q) => una(async () => {
    try { await api.borrarPreguntaFrecuente(q.id); aviso('Pregunta quitada de la lista'); setVuelta((v) => v + 1); } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <section class="pila preguntas-equipo" aria-labelledby="eq-preguntas-t">
      <div class="pila-xs">
        <h2 id="eq-preguntas-t" class="preguntas-t">Preguntas del equipo</h2>
        <p class="peq secundario">{coach
          ? 'Las preguntas del muro que has contestado y guardado. Las ven todos los del equipo, sin el nombre de quien preguntó.'
          : `Lo que ${tc} ha contestado en el muro, a mano para todos. ¿Tienes otra? Publícala en el muro con el tema «Pregunta para el coach».`}</p>
      </div>
      {!filas.length ? (
        <Vacio ilustracion="preguntas" imagen="vacio-preguntas" icono="pregunta" titulo="Aún no hay preguntas guardadas">{coach ? 'En una pregunta del muro, en tu respuesta: «Guardar como pregunta frecuente».' : `Cuando ${tc} conteste y guarde alguna, saldrá aquí.`}</Vacio>
      ) : (
        <ul class="lista preguntas-lista">
          {filas.map((q) => (
            <li key={q.id} class="panel pregunta-equipo">
              <details>
                <summary class="c19-pq-s"><span class="pe-pregunta">{q.pregunta}</span></summary>
                <div class="pila-xs pe-respuesta">
                  <span class="mini le-k">Respuesta del coach</span>
                  <p class="post-texto peq">{q.respuesta}</p>
                  <span class="mini terciario">{fmtConDia(aISO(new Date(q.actualizado_en || q.creado_en)))}</span>
                  {coach && <button type="button" class="btn btn-peq btn-peligro" style="justify-self:start" disabled={ocupado} onClick={() => quitar(q)}><Icono n="basura" /> Quitar de la lista</button>}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
// La foto de quien comenta, que abre su perfil (fuera del orden del teclado: con él, el nombre)
function BotonFoto({ c }) {
  const abrir = usePerfil();
  return (
    <button type="button" class="btn-persona comentario-avatar" tabIndex={-1} aria-hidden="true" title={`Ver el perfil de ${c.autor.nombre}`} onClick={() => abrir(c.autor_id)}>
      <Avatar nombre={c.autor.nombre} foto={c.autor.foto} clase="peq" />
    </button>
  );
}

// ---------------------------------------------------------------- retos
export function Retos({ coach = false, miembro = null, cambios = 0, alCompartirLogro = null }) {
  const { api, aviso } = useApp();
  const [tc] = useTuCoach();
  const [vuelta, setVuelta] = useState(0);
  const retos = useCarga(() => api.retosComunidad(), [cambios, vuelta]);
  const con042 = useCarga(() => api.comunidad042().catch(() => null), []);
  const [editar, setEditar] = useState(null); // {} nuevo · reto
  // (v0.70) al encender «Contar mis minutos» desde un reto, ya cuentan en todos (aunque el miembro aún no se haya vuelto a leer)
  const [cardioYa, setCardioYa] = useState(false);
  const hoy = hoyISO();
  const lista = retos.datos || [];
  const orden = { en_marcha: 0, proximo: 1, terminado: 2 };
  const ordenados = [...lista].sort((a, b) => orden[estadoReto(a, hoy)] - orden[estadoReto(b, hoy)]);
  // (belleza 23, segunda tanda) los terminados, plegados en «Retos pasados»
  const activos = ordenados.filter((r) => estadoReto(r, hoy) !== 'terminado');
  const pasados = ordenados.filter((r) => estadoReto(r, hoy) === 'terminado');
  // (114) proponer un reto (los atletas) y sacar una propuesta (el coach: el formulario del reto, relleno con ella)
  const con114 = useCon114() === true;
  const c114 = useComunidad114();
  const [propuesta, setPropuesta] = useState(null); // { x, listo }
  // (145) los mensajes por el camino de todos los retos, de una vez
  const mensajes = useMensajesRetos(cambios + vuelta);
  const tarjeta = (r, i) => <TarjetaReto key={r.id} ilu={i === 0} r={r} hoy={hoy} coach={coach} miembro={miembro} alEditar={() => setEditar(r)} alCompartirLogro={alCompartirLogro} cardioYa={cardioYa} alContarCardio={() => { setCardioYa(true); setVuelta((v) => v + 1); }} mensajes={mensajes} />;
  return (
    <div class="pila retos">
      {/* (143) el bingo del mes: se marca solo */}
      <BingoMes coach={coach} />
      {coach && <button class="btn" style="justify-self:start" onClick={() => setEditar({})}><Icono n="mas" /> Nuevo reto</button>}
      {coach && con114 && <PropuestasRetoCoach cambios={vuelta} alSacar={(x, listo) => setPropuesta({ x, listo })} />}
      {!coach && con114 && <ProponerReto cambios={cambios} />}
      {/* (remate de La travesía, 063) el reto de la semana dentro del juego del descanso */}
      {coach && <RetoTravesia />}
      <ErrorCaja error={retos.error} reintentar={() => retos.recargar()} />
      {retos.cargando && !retos.datos ? <Siluetas forma="tarjetas" n={2} texto="Cargando los retos" />
        : !ordenados.length ? <Vacio icono="diana" imagen="vacio-retos" titulo="Aún no hay retos">{coach ? 'Crea uno: sesiones, minutos de cardio o semanas completas entre dos fechas, para cada uno, entre todo el equipo o por equipos.' : `Cuando ${tc} proponga uno, lo verás aquí.`}</Vacio>
          : (
            <>
              {activos.length ? activos.map(tarjeta) : <p class="peq secundario">Ahora no hay ningún reto en marcha.</p>}
              {pasados.length > 0 && (
                <details class="retos-pasados pila-s" open={!activos.length}>
                  <summary class="separa"><span><Icono n="historial" class="ieq-16" /> Retos pasados</span><span class="num mini terciario">{pasados.length}</span></summary>
                  <div class="pila">{pasados.map((r) => tarjeta(r, 1))}</div>
                </details>
              )}
            </>
          )}
      {editar && <HojaReto reto={editar.id ? editar : null} con042={con042.datos === true} alCerrar={() => setEditar(null)} alGuardar={() => { setEditar(null); retos.recargar(true); }} />}
      {propuesta && (
        <HojaReto reto={null} con042={con042.datos === true} inicial={{ titulo: propuesta.x.titulo, descripcion: propuesta.x.descripcion || '', desde: hoy, hasta: sumarDias(hoy, Math.max(1, propuesta.x.dias) - 1), objetivo: propuesta.x.objetivo }}
          alCerrar={() => setPropuesta(null)}
          alGuardar={async (g) => {
            const p = propuesta;
            setPropuesta(null);
            try { if (g?.id) { await c114.resolverPropuestaReto(p.x.id, g.id); aviso(`Reto creado: a ${p.x.autor.nombre} le llega un aviso`); } } catch (e) { aviso(e.message, 'error'); }
            p.listo(); retos.recargar(true);
          }} />
      )}
      {/* (145) los clubes de hitos */}
      <ClubesEquipo coach={coach} cambios={cambios} />
      {/* (141) los retos que montan entre ellos, con código */}
      {!coach && miembro && <RetosAmigos cambios={cambios} />}
    </div>
  );
}

// (comunidad viva) Una franja ilustrada con algo dibujado encima (la luz de la luna, la de la cumbre): el marco de siempre
// con la imagen dentro y, sobre ella, el adorno. Si la imagen no está o no carga, nada (como antes).
function FranjaViva({ id, clase = '', prioridad = false, children }) {
  const [rota, setRota] = useState(false);
  if (!hayImagen(id) || rota) return null;
  return (
    <div class={`franja-ilu franja-pegada franja-viva ${clase}`} aria-hidden="true">
      <Imagen id={id} clase="fv-img" tamanos="(min-width: 720px) 640px, 100vw" prioridad={prioridad} alFallar={() => setRota(true)} />
      {children}
    </div>
  );
}

function TarjetaReto({ ilu = false, r, hoy, coach, miembro, alEditar, alCompartirLogro, cardioYa = false, alContarCardio, mensajes = null }) {
  const { api, aviso } = useApp();
  const [ocupado, una] = useUnaVez();
  // (compartir, tanda 2) el reto en marcha como tarjeta (solo recuentos), para animar a la gente
  const [compartirReto, setCompartirReto] = useState(false);
  const medida = r.medida || 'sesiones';
  const u = (n) => unidadReto(medida, n);
  const equipo = r.modo === 'equipo';
  const equipos = r.modo === 'equipos';
  const yo = r.progreso.find((x) => x.yo);
  const conseguido = r.progreso.filter((x) => x.hechas >= r.objetivo).length;
  const estado = estadoReto(r, hoy);
  // En un reto «Entre todos», lo mío no cuenta si no salgo en el ranking (como en la base); por equipos, sí
  const fueraDelTotal = !!yo && !!miembro?.sin_ranking && (equipo || equipos);
  // En uno de cardio, mis minutos solo cuentan si lo he encendido (v0.70)
  const sinCardio = medida === 'cardio' && !!yo && !!miembro && !miembro.cardio_en_retos && !cardioYa;
  // (19/12/2026) «Sin comparaciones»: de los demás, nada; solo lo tuyo y el total
  const [sinComparar] = useSinComparar();
  const top = sinComparar ? [] : r.progreso.filter((x) => x.hechas > 0 && !(x.yo && (fueraDelTotal || sinCardio))).slice(0, 3);
  const pct = r.objetivo ? Math.min(100, Math.round((r.total / r.objetivo) * 100)) : 0;
  const contarCardio = () => una(async () => {
    try { await api.cardioEnRetos(true); aviso('Tus minutos de cardio ya cuentan en los retos'); alContarCardio?.(); } catch (e) { aviso(e.message, 'error'); }
  });
  const modoTexto = equipos ? 'Por equipos · ' : equipo ? 'De equipo · ' : '';
  const cinta = retoNuevo(r, hoy) && estado === 'en_marcha';
  return (
    <article class={`panel panel-pad pila-s reto ${equipo || equipos ? 'reto-de-equipo' : ''} ${equipos ? 'reto-equipos' : ''}${cinta ? ' reto-nuevo' : ''}`} data-estado={estado} aria-label={`Reto: ${r.titulo}`}>
      {/* (imágenes) el primero de la lista (el que está en marcha), con la montaña y su camino */}
      {ilu && <FranjaViva id="equipo-reto" clase={`franja-reto${r.conseguido || (r.modo === 'equipo' && r.total >= r.objetivo) ? ' cumbre' : ''}`}><span class="fv-cumbre" /></FranjaViva>}
      {/* (belleza 25, segunda tanda) una cinta «Nuevo reto» sus dos primeros días */}
      {cinta && <span class="cinta-nuevo-reto">Nuevo reto</span>}
      <div class="separa reto-cab">
        {/* (belleza 26) el icono de lo que cuenta, en grande */}
        <span class="reto-ico" data-medida={medida} aria-hidden="true"><Icono n={medida === 'cardio' ? 'intervalos' : medida === 'semanas' ? 'calendario' : medida === 'protocolo' ? 'sol' : medida === 'tecnica' ? 'video' : 'rayo'} class="ieq-24" /></span>
        <div class="pila-xs reto-cab-texto">
          <h2 class="reto-titulo">{r.titulo}</h2>
          <span class="mini terciario">{modoTexto}{fmtCorta(r.desde)} – {fmtCorta(r.hasta)} · {r.objetivo} {u(r.objetivo)}{equipo ? ' entre todos' : equipos ? ' por equipo' : ''}</span>
        </div>
        <span class={`chip ${estado === 'en_marcha' ? 'morado' : ''}`}>
          {estado === 'en_marcha' && (() => {
            const dias = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
            const total = Math.max(1, dias(r.desde, r.hasta) + 1);
            const queda = Math.max(0, Math.min(total, dias(hoy, r.hasta) + 1));
            return <svg class="reto-reloj" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" class="rr-fondo" /><circle cx="10" cy="10" r="8" class="rr-queda" transform="rotate(-90 10 10)" style={{ strokeDasharray: `${((queda / total) * 50.27).toFixed(2)} 50.27` }} /></svg>;
          })()}
          {textoReto(r, hoy)}
        </span>
      </div>
      {r.descripcion && <p class="peq secundario post-texto">{r.descripcion}</p>}
      {equipos ? <><MarcadorEquipos r={r} u={u} />{fueraDelTotal && <p class="peq reto-yo">No sales en el ranking: sigues en tu equipo, pero lo tuyo no suma a su total.</p>}</> : equipo ? (
        <div class="reto-equipo pila-s">
          <div class="separa re-cifra">
            <span class="c19-recifra"><strong class="num re-total">{r.total}</strong> <span class="secundario">de {r.objetivo} {u(r.objetivo)} entre todo el equipo</span></span>
            {r.total >= r.objetivo && <span class="chip ok"><Icono n="trofeo" /> ¡Conseguido!</span>}
          </div>
          <span class="barra-equipo barra-grande" role="progressbar" aria-valuemin="0" aria-valuemax={r.objetivo} aria-valuenow={Math.min(r.total, r.objetivo)} aria-label={`El equipo: ${r.total} de ${r.objetivo} ${u(r.objetivo)}`}>
            <span style={{ width: `${Math.max(pct ? 3 : 0, pct)}%` }} class={r.total >= r.objetivo ? 'lleno' : ''}><span class={`barra-pct${pct < 20 ? ' bp-fuera' : ''}`} aria-hidden="true">{pct} %</span></span>
          </span>
          {estado === 'en_marcha' && <RitmoReto r={r} hoy={hoy} unidad={u} />}
          {yo && !sinCardio && <p class="peq reto-yo c19-llevas">{fueraDelTotal ? `No sales en el ranking: lo tuyo no cuenta en el total del equipo.` : <>Tú has sumado <strong class="num">{yo.hechas}</strong></>}</p>}
          {top.length > 0 && (
            <div class="pila-xs">
              <span class="mini terciario">Los que más suman</span>
              <ol class="lista top-equipo">
                {top.map((x) => (
                  <li key={x.perfil_id} class={x.yo ? 'yo' : ''}>
                    <BotonPersona perfilId={x.perfil_id} nombre={x.nombre} foto={x.foto}><span class="btn-persona-nombre">{x.nombre}{x.yo ? ' (tú)' : ''}</span></BotonPersona>
                    <span class="num peq">{x.hechas}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      ) : (
        <>
          {yo && !sinCardio && <p class="peq reto-yo c19-llevas">{yo.hechas >= r.objetivo ? <><Icono n="trofeo" /> ¡Conseguido! {yo.hechas} de {r.objetivo}</> : <>Llevas <strong class="num">{yo.hechas}</strong> de {r.objetivo}</>}</p>}
          {!sinComparar && r.progreso.filter((x) => !(x.yo && sinCardio)).length > 0 && (
            <ul class="lista progreso-equipo">
              {r.progreso.filter((x) => !(x.yo && sinCardio)).map((x) => <FilaProgreso key={x.perfil_id} perfilId={x.perfil_id} nombre={x.nombre} foto={x.foto} yo={x.yo} hechas={x.hechas} total={r.objetivo} texto={`${Math.min(x.hechas, r.objetivo)}/${r.objetivo}`} unidad={u(r.objetivo)} />)}
            </ul>
          )}
        </>
      )}
      {sinCardio && (
        <div class="reto-cardio-optin pila-xs">
          <p class="peq">Tus minutos de cardio no cuentan en los retos. Si los cuentas, el equipo verá cuántos minutos llevas en los retos de cardio (nada más de tus sesiones).</p>
          <button type="button" class="btn btn-peq btn-primario" style="justify-self:start" disabled={ocupado} onClick={contarCardio}>Contar mis minutos</button>
        </div>
      )}
      {!coach && r.conseguido && !r.compartido && alCompartirLogro && (
        <button type="button" class="btn btn-peq btn-logro" style="justify-self:start" onClick={() => alCompartirLogro(r)}><Icono n="trofeo" /> Compartir el logro</button>
      )}
      {/* (belleza 24) las caras de quienes ya lo han conseguido, en una fila */}
      {!equipo && !equipos && conseguido > 0 && (
        <span class="reto-lo-tienen" aria-hidden="true">
          {r.progreso.filter((x) => x.hechas >= r.objetivo).slice(0, 7).map((x) => <Avatar key={x.perfil_id} nombre={x.nombre} foto={x.foto} />)}
          {conseguido > 7 && <span class="rlt-mas num">+{conseguido - 7}</span>}
        </span>
      )}
      {/* (145) los mensajes por el camino */}
      {mensajes && <MensajesReto r={r} lista={mensajes.lista} coach={coach} alCambiar={mensajes.recargar} />}
      <div class="separa reto-pie">
        <span class="mini terciario">{cuentaReto(r) ? cuentaReto(r) : equipos ? 'Cada equipo suma lo de los suyos (menos de quien no sale en el ranking).'
          : equipo ? (miembro || coach ? `Suman ${medida === 'cardio' ? 'los minutos de cardio' : medida === 'semanas' ? 'las semanas completas' : 'las sesiones terminadas'} de todos (menos de quien no sale en el ranking).` : '')
          : conseguido ? `${conseguido} ${conseguido === 1 ? 'lo ha conseguido' : 'lo han conseguido'}`
            : medida === 'cardio' ? 'Cuentan los minutos de cardio de las sesiones terminadas entre esas fechas.' : medida === 'semanas' ? 'Cuentan las semanas con todas tus sesiones hechas.' : 'Cuentan las sesiones terminadas entre esas fechas.'}</span>
        <span class="fila">
          {r.hasta >= hoy && <button class="btn btn-peq" onClick={() => setCompartirReto(true)}><Icono n="compartir" /> Compartir el reto</button>}
          {coach && <button class="btn btn-peq" onClick={alEditar}><Icono n="editar" /> Cambiar</button>}
        </span>
      </div>
      {compartirReto && <HojaCompartir logro tipo="reto" titulo="Compartir el reto" datos={datosReto(r, hoy)} nota="Solo lleva el reto y los recuentos: ningún nombre." alCerrar={() => setCompartirReto(false)} />}
    </article>
  );
}

// v0.70: el marcador de un reto por equipos: el total de cada uno con su barra, quién suma más de cada equipo y el tuyo
function MarcadorEquipos({ r, u }) {
  const eqs = r.equiposReto || [];
  if (eqs.length < 2) return <p class="peq terciario">Los equipos aún no están hechos.</p>;
  const hechas = Object.fromEntries(r.progreso.map((x) => [x.perfil_id, x]));
  const max = Math.max(r.objetivo, ...eqs.map((e) => e.total)) || 1;
  const terminado = estadoReto(r, hoyISO()) === 'terminado';
  const gana = eqs[0].total === eqs[1].total ? null : eqs[0].total > eqs[1].total ? eqs[0] : eqs[1];
  return (
    <div class="marcador-equipos pila-s">
      {eqs.map((e) => {
        const quien = e.personas.map((id) => hechas[id]).filter((x) => x && x.hechas > 0).sort((a, b) => b.hechas - a.hechas)[0];
        const pct = Math.min(100, Math.round((e.total / max) * 100));
        const deObjetivo = r.objetivo ? Math.min(100, Math.round((e.total / r.objetivo) * 100)) : 0;
        return (
          <div key={e.equipo} class={`me-equipo me-${e.equipo} ${e.mio ? 'mio' : ''}${gana === e ? ' delante' : ''} pila-xs`}>
            <div class="separa">
              <strong class="me-nombre">{e.nombre}{e.mio ? ' (el tuyo)' : ''}</strong>
              <span><strong class="num">{e.total}</strong> <span class="mini secundario">{u(e.total)}</span>{e.total >= r.objetivo && <span class="sr"> (objetivo conseguido)</span>}</span>
            </div>
            <span class="barra-equipo barra-grande" role="progressbar" aria-valuemin="0" aria-valuemax={r.objetivo} aria-valuenow={Math.min(e.total, r.objetivo)} aria-label={`${e.nombre}: ${e.total} de ${r.objetivo} ${u(r.objetivo)}`}>
              <span style={{ width: `${Math.max(pct ? 3 : 0, pct)}%` }} class={e.total >= r.objetivo ? 'lleno' : ''}><span class={`barra-pct${pct < 20 ? ' bp-fuera' : ''}`} aria-hidden="true">{deObjetivo} %</span></span>
            </span>
            {/* (belleza 48, segunda tanda) los de cada equipo, con el aro de su color */}
            {e.personas.length > 0 && (
              <span class={`me-caras me-caras-${e.equipo} c19-caras-eq`} aria-hidden="true">
                {e.personas.map((id) => hechas[id]).filter(Boolean).slice(0, 8).map((x) => <Avatar key={x.perfil_id} nombre={x.nombre} foto={x.foto} />)}
                {e.personas.length > 8 && <span class="me-caras-mas num">+{e.personas.length - 8}</span>}
              </span>
            )}
            <span class="mini terciario">{quien ? <>Quien más suma: <BotonPersona perfilId={quien.perfil_id} nombre={quien.nombre} foto={quien.foto} avatar={false}><span class="btn-persona-nombre">{quien.nombre}{quien.yo ? ' (tú)' : ''}</span></BotonPersona> ({quien.hechas})</> : 'Aún nadie ha sumado'}</span>
          </div>
        );
      })}
      {terminado && <p class="peq reto-yo"><Icono n="trofeo" /> {gana ? `Gana ${gana.nombre}` : 'Empate'}</p>}
    </div>
  );
}

function FilaProgreso({ perfilId, nombre, foto, yo, hechas, total, texto, unidad = '' }) {
  const pct = total ? Math.min(100, Math.round((hechas / total) * 100)) : 0;
  return (
    <li class={`fila-progreso ${yo ? 'yo' : ''}`}>
      <BotonPersona perfilId={perfilId} nombre={nombre} foto={foto}><span class="btn-persona-nombre nombre">{nombre}{yo ? ' (tú)' : ''}</span></BotonPersona>
      <span class="barra-equipo" role="progressbar" aria-valuemin="0" aria-valuemax={total} aria-valuenow={Math.min(hechas, total)} aria-label={`${nombre}: ${hechas} de ${total}${unidad ? ` ${unidad}` : ''}`}><span style={{ width: `${Math.max(pct ? 4 : 0, pct)}%` }} class={hechas >= total ? 'lleno' : ''} /></span>
      <span class="num peq">{texto}</span>
    </li>
  );
}

// El formulario del reto (el coach). v0.70: plantillas de un toque, qué cuenta (sesiones, minutos de cardio o semanas
// completas) y «Por equipos» con sus dos nombres y el reparto (igualado por las sesiones recientes, cambiable). Sin la 042,
// solo sesiones (y lo nuevo dice que falta la migración).
// (114) inicial: lo que trae un reto propuesto por un atleta (para crearlo a partir de él); alGuardar(reto guardado)
function HojaReto({ reto, con042 = false, inicial = null, alCerrar, alGuardar }) {
  const { api, aviso } = useApp();
  const lunes = lunesDe(hoyISO());
  const [f, setF] = useState(() => reto ? { titulo: reto.titulo, descripcion: reto.descripcion || '', desde: reto.desde, hasta: reto.hasta, objetivo: reto.objetivo, modo: reto.modo || 'individual', medida: reto.medida || 'sesiones', protocolo: reto.protocolo || null, equipos: reto.equipos || [...EQUIPOS_DE_ENTRADA] }
    : { titulo: '', descripcion: '', desde: lunes, hasta: sumarDias(lunes, 27), objetivo: 10, modo: 'individual', medida: 'sesiones', protocolo: null, equipos: [...EQUIPOS_DE_ENTRADA], ...(inicial || {}) });
  // (145) los retos de un protocolo y de vídeos de técnica
  const con145 = useCon145() === true;
  const [reparto, setReparto] = useState(null); // { a: [perfil_id], b: [perfil_id] }
  const [borrar, setBorrar] = useState(false);
  const [ocupado, una] = useUnaVez();
  const equipos = f.modo === 'equipos';
  const recientes = useCarga(() => (con042 && equipos ? api.recientesComunidad().catch(() => []) : Promise.resolve(null)), [con042, equipos]);
  // El reparto: el guardado (al cambiar un reto por equipos) o, si no, uno igualado
  useEffect(() => {
    if (!equipos || reparto || !recientes.datos) return;
    if (reto?.id && reto.modo === 'equipos') api.equiposDeReto(reto.id).then((x) => setReparto(x.a.length || x.b.length ? x : repartirEquipos(recientes.datos))).catch(() => setReparto(repartirEquipos(recientes.datos)));
    else setReparto(repartirEquipos(recientes.datos));
  }, [equipos, recientes.datos]);
  const c = (k) => (e) => setF({ ...f, [k]: e.currentTarget.value });
  const max = con042 ? retoMaximo(f.modo, f.medida) : RETO_MAX[f.modo] || 100;
  const cosa = { sesiones: 'Sesiones terminadas', cardio: 'Minutos de cardio', semanas: 'Semanas completas', protocolo: 'Días marcados', tecnica: 'Vídeos de técnica' }[f.medida] || 'Sesiones terminadas';
  const cambiarModo = (k) => setF({ ...f, modo: k, objetivo: k !== 'individual' && Number(f.objetivo) <= retoMaximo('individual', f.medida) && !reto ? (f.medida === 'cardio' ? 1000 : f.medida === 'semanas' ? 20 : 60) : f.objetivo });
  const usarPlantilla = (clave) => {
    const p = esPlantilla145(clave) ? plantillaReto145(clave, hoyISO()) : plantillaReto(clave, hoyISO());
    if (p) setF({ ...f, protocolo: null, ...p, equipos: f.equipos });
  };
  const mover = (id, a) => setReparto((r) => ({ a: a === 'a' ? [...r.a.filter((x) => x !== id), id] : r.a.filter((x) => x !== id), b: a === 'b' ? [...r.b.filter((x) => x !== id), id] : r.b.filter((x) => x !== id) }));
  const guardar = (e) => {
    e.preventDefault();
    una(async () => {
      try { const g = await api.guardarReto({ ...f, objetivo: Number(f.objetivo), reparto }, reto?.id || null); if (!inicial) aviso(reto ? 'Reto guardado' : 'Reto creado'); alGuardar(g); } catch (err) { aviso(err.message, 'error'); }
    });
  };
  const plantillas = [...PLANTILLAS_RETO.filter(([k]) => con042 || !plantillaCon042(plantillaReto(k, hoyISO()))), ...(con042 && con145 ? PLANTILLAS_RETO_145 : [])];
  return (
    <Hoja titulo={reto ? 'Cambiar el reto' : 'Nuevo reto'} alCerrar={alCerrar}>
      <form class="pila" onSubmit={guardar}>
        {!reto && (
          <div class="campo">
            <span class="etiqueta" id="reto-plantillas-t">Plantillas de un toque</span>
            <div class="plantillas-reto" role="group" aria-labelledby="reto-plantillas-t">
              {plantillas.map(([k, t]) => <button key={k} type="button" class="chip-filtro" onClick={() => usarPlantilla(k)}>{t}</button>)}
            </div>
            <span class="ayuda">Rellenan el formulario: puedes cambiar las fechas y todo lo demás antes de crearlo.</span>
          </div>
        )}
        <div class="campo"><label for="reto-titulo">Título</label><input id="reto-titulo" class="entrada" maxLength={80} required value={f.titulo} onInput={c('titulo')} placeholder={f.modo === 'equipo' ? 'Entre todos: 100 sesiones' : 'Noviembre constante'} /></div>
        <div class="campo">
          <span class="etiqueta" id="reto-medida-t">Qué cuenta</span>
          <div class="segmentos" role="group" aria-labelledby="reto-medida-t">
            {[...MEDIDAS_RETO, ...(con042 && con145 ? MEDIDAS_145 : [])].map(([k, t]) => <button key={k} type="button" aria-pressed={f.medida === k ? 'true' : 'false'} disabled={!con042 && k !== 'sesiones'} onClick={() => setF({ ...f, medida: k, protocolo: k === 'protocolo' ? f.protocolo || 'luz-manana' : null, objetivo: Math.min(Number(f.objetivo) || 1, retoMaximo(f.modo, k)) })}>{t}</button>)}
          </div>
          {!con042 && <span class="ayuda">Minutos de cardio y semanas completas: {AVISO_042}.</span>}
        </div>
        <div class="campo">
          <span class="etiqueta" id="reto-modo-t">Cómo se consigue</span>
          <div class="segmentos" role="group" aria-labelledby="reto-modo-t">
            {MODOS_RETO.map(([k, t]) => <button key={k} type="button" aria-pressed={f.modo === k ? 'true' : 'false'} disabled={!con042 && k === 'equipos'} onClick={() => cambiarModo(k)}>{t}</button>)}
          </div>
          {!con042 && <span class="ayuda">Por equipos: {AVISO_042}.</span>}
        </div>
        {f.medida === 'protocolo' && <ProtocoloReto valor={f.protocolo} alCambiar={(x) => setF({ ...f, protocolo: x })} />}
        <div class="campo"><label for="reto-desc">Descripción (opcional)</label><textarea id="reto-desc" class="area" maxLength={500} value={f.descripcion} onInput={c('descripcion')} /></div>
        <div class="fila-envolver">
          <div class="campo"><label for="reto-desde">Desde</label><input id="reto-desde" type="date" class="entrada" required value={f.desde} onInput={c('desde')} /></div>
          <div class="campo"><label for="reto-hasta">Hasta</label><input id="reto-hasta" type="date" class="entrada" required value={f.hasta} onInput={c('hasta')} /></div>
        </div>
        <div class="campo"><label for="reto-obj">{`${cosa} ${f.modo === 'equipo' ? 'entre todo el equipo' : equipos ? 'que tiene que sumar cada equipo' : 'para conseguirlo'}`}</label>
          <input id="reto-obj" type="number" inputMode="numeric" min="1" max={max} class="entrada entrada-num" required value={f.objetivo} onInput={c('objetivo')} /></div>
        {equipos && con042 && (
          <div class="pila-s reparto-equipos">
            <div class="fila-envolver">
              {[0, 1].map((i) => (
                <div class="campo" key={i}><label for={`reto-equipo-${i}`}>Nombre del equipo {i + 1}</label>
                  <input id={`reto-equipo-${i}`} class="entrada" maxLength={30} required value={f.equipos[i]} onInput={(e) => { const n = [...f.equipos]; n[i] = e.currentTarget.value; setF({ ...f, equipos: n }); }} /></div>
              ))}
            </div>
            <div class="separa">
              <span class="etiqueta">Quién va en cada uno</span>
              <button type="button" class="btn btn-peq" disabled={!recientes.datos} onClick={() => setReparto(repartirEquipos(recientes.datos || []))}>Repartir igualados</button>
            </div>
            {!recientes.datos || !reparto ? <Cargando texto="Cargando el equipo" /> : (
              <ul class="lista reparto-lista">
                {recientes.datos.map((p) => {
                  const en = reparto.a.includes(p.perfil_id) ? 'a' : reparto.b.includes(p.perfil_id) ? 'b' : null;
                  return (
                    <li key={p.perfil_id} class="reparto-fila">
                      <span class="pila-xs"><span>{p.nombre}</span><span class="mini terciario">{p.sesiones} {p.sesiones === 1 ? 'sesión' : 'sesiones'} en 4 semanas</span></span>
                      <span class="segmentos segmentos-peq" role="group" aria-label={`Equipo de ${p.nombre}`}>
                        {[['a', f.equipos[0] || 'Equipo 1'], ['b', f.equipos[1] || 'Equipo 2']].map(([k, t]) => <button key={k} type="button" aria-pressed={en === k ? 'true' : 'false'} onClick={() => mover(p.perfil_id, k)}>{t}</button>)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
        <p class="mini terciario">{equipos
          ? 'Dos barras, una por equipo: cada uno suma lo de los suyos. Quien ha elegido no salir en el ranking puede estar en un equipo, pero lo suyo no suma (ni sale por su nombre).'
          : f.modo === 'equipo'
            ? 'Una barra para todo el equipo: suma lo de todos (menos de quien ha elegido no salir en el ranking). Salen por su nombre los que más suman.'
            : `Lo puede conseguir todo el equipo. Cada uno ve cuánto lleva cada miembro (solo el número), menos quien ha elegido no salir en el ranking.`}
          {f.medida === 'cardio' ? ' Solo cuentan los minutos de cardio de quien los cuenta en los retos (cada atleta lo enciende).' : ''}
          {f.medida === 'tecnica' ? ' Cuentan los vídeos de técnica que cada uno te manda en esas fechas: el equipo solo ve cuántos, nunca los vídeos.' : ''}</p>
        <button class="btn btn-primario" disabled={ocupado}>{reto ? 'Guardar' : 'Crear el reto'}</button>
        {reto && (borrar ? (
          <div class="fila-envolver"><span class="peq">¿Borrar este reto?</span><button type="button" class="btn btn-peq" onClick={() => setBorrar(false)}>No</button>
            <button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={() => una(async () => { try { await api.borrarReto(reto.id); aviso('Reto borrado'); alGuardar(); } catch (err) { aviso(err.message, 'error'); } })}>Sí, borrar</button></div>
        ) : <button type="button" class="btn-texto peligro" style="justify-self:start" onClick={() => setBorrar(true)}><Icono n="basura" /> Borrar el reto</button>)}
      </form>
    </Hoja>
  );
}

// ---------------------------------------------------------------- ranking de constancia
// v0.47: los tres primeros, en un podio (los empates, con la misma medalla; con alguna sesión hecha), la racha de
// cada uno, «Semana completa» y «Animar» 🙌
export function Ranking({ miembro = null }) {
  const { api, aviso } = useApp();
  const abrirPerfilR = usePerfil();
  const ranking = useCarga(() => api.rankingComunidad(), []);
  const animos = useCarga(() => api.animosComunidad().catch(() => null), []);
  // v0.70 (042): las insignias conseguidas, junto al nombre (sin la 042, ninguna)
  const insignias = useCarga(() => api.insigniasComunidad().catch(() => ({})), []);
  const [nuevos, setNuevos] = useState([]);
  const [ocupado, una] = useUnaVez();
  const filas = (ranking.datos || []).map((x) => ({ ...x, insignias: insignias.datos?.[x.perfil_id] || [] }));
  const yo = filas.find((x) => x.yo);
  const fuera = !!miembro?.sin_ranking;
  const [sinComparar] = useSinComparar();
  const lista = ordenarRanking(filas.filter((x) => !(fuera && x.yo)));
  const pos = posicionesRanking(lista);
  let n = 0;
  while (n < Math.min(3, lista.length) && lista[n].hechas > 0) n++;
  const podio = lista.length >= 2 ? lista.slice(0, n) : [];
  const resto = lista.slice(podio.length);
  const animado = (id) => nuevos.includes(id) || !!animos.datos?.mandados?.has(id);
  const animar = (x) => una(async () => {
    try { await api.animar(x.perfil_id); setNuevos((l) => [...l, x.perfil_id]); aviso(`Le has mandado ánimo a ${x.nombre} 🙌`); } catch (e) { aviso(e.message, 'error'); }
  });
  const boton = (x) => (x.yo || !animos.datos ? null : <BotonAnimar nombre={x.nombre} animado={animado(x.perfil_id)} recien={nuevos.includes(x.perfil_id)} ocupado={ocupado} alAnimar={() => animar(x)} />);
  return (
    <div class="pila ranking">
      <p class="peq secundario">Sesiones hechas de las que tenéis esta semana. Solo cuenta la constancia: ni kilos ni peso.</p>
      <ErrorCaja error={ranking.error} reintentar={() => ranking.recargar()} />
      {fuera && <p class="nota peq">No sales en el ranking (lo cambias en los ajustes del equipo).{yo ? ` Tu semana: ${yo.hechas} de ${yo.previstas}.` : ''}{yo?.racha ? ` Tu racha: ${textoRacha(yo.racha)}.` : ''}</p>}
      {sinComparar ? <RankingSinComparar yo={yo} textoRacha={textoRacha} />
        : ranking.cargando && !ranking.datos ? <Siluetas forma="lista" n={4} texto="Cargando el ranking" />
        : !lista.length ? <Vacio icono="progreso" imagen="vacio-ranking" titulo="Aún no hay nadie en el ranking">Salen los del equipo con sesiones publicadas esta semana.</Vacio> : (
          <>
            {podio.length > 0 && (
              <ol class={`podio podio-${podio.length}`} aria-label="Podio de la semana">
                {podio.map((x, i) => (
                  <li key={x.perfil_id} class={`podio-sitio p${i + 1} m${pos[i]} ${x.yo ? 'yo' : ''}`}>
                    <span class="podio-medalla" role="img" aria-label={MEDALLAS[pos[i]][1]}>{MEDALLAS[pos[i]][0]}</span>
                    <BotonPersona perfilId={x.perfil_id} nombre={x.nombre} foto={x.foto} claseAvatar="grande" clase="podio-persona">
                      {pos[i] === 1 && <svg class="podio-corona" viewBox="0 0 24 16" aria-hidden="true"><path d="M2.5 13.5h19L23 3.5l-6 4.5L12 1 7 8 1 3.5z" /><circle cx="12" cy="10.5" r="1.4" /></svg>}
                      <span class="podio-nombre">{x.nombre}{x.yo ? ' (tú)' : ''}</span>
                    </BotonPersona>
                    <span class="podio-num num">{x.hechas} de {x.previstas}</span>
                    <span class="podio-chips"><Distintivos x={x} /></span>
                    {boton(x)}
                    <span class="podio-peana" aria-hidden="true">{pos[i]}</span>
                  </li>
                ))}
              </ol>
            )}
            {resto.length > 0 && (
              <div class="panel">
                <ol class="lista ranking-lista" start={podio.length + 1}>
                  {resto.map((x, k) => <FilaRanking key={x.perfil_id} x={x} pos={pos[podio.length + k]} boton={boton(x)} />)}
                </ol>
              </div>
            )}
            {(() => {
              const i = lista.findIndex((x) => x.yo);
              if (i < podio.length || resto.length < 6) return null;
              const ir = () => document.querySelector('.ranking .fila-ranking.yo')?.scrollIntoView({ block: 'center', behavior: sinMovimiento() ? 'auto' : 'smooth' });
              return (
                <button type="button" class="ranking-tu-puesto" onClick={ir}>
                  <span class="rtp-pos num">{pos[i]}.º</span>
                  <span class="rtp-txt">Tu puesto<span class="sr">: ir a tu fila</span></span>
                  <span class="num rtp-num">{lista[i].hechas} de {lista[i].previstas}</span>
                </button>
              );
            })()}
          </>
        )}
      {/* (social, 053) el compañero de la semana, elegido por el equipo */}
      {/* (141) la llama del equipo y la temporada (por trimestre) */}
      <LlamaEquipo coach={!miembro} />
      <Temporada alAbrirPerfil={abrirPerfilR} />
      <CompaneroSemana />
      <FilaAnioEquipo />
      <HitosEquipo />
    </div>
  );
}
// 🔥 N y «Semana completa»
function Distintivos({ x }) {
  return (
    <>
      {x.racha > 0 && <span class="chip racha" style={{ '--llama': Math.min(1.45, 1 + x.racha * 0.05).toFixed(2) }}><span class="llama-racha" aria-hidden="true">🔥</span> {x.racha}<span class="sr"> {x.racha === 1 ? 'semana seguida' : 'semanas seguidas'} con todo hecho</span></span>}
      {x.previstas > 0 && x.hechas >= x.previstas && <span class="chip ok chip-completa"><Icono n="hecho" />Semana completa</span>}
      <InsigniasMini lista={x.insignias} />
    </>
  );
}
function FilaRanking({ x, pos, boton }) {
  const pct = x.previstas ? Math.min(100, Math.round((x.hechas / x.previstas) * 100)) : 0;
  return (
    <li class={`fila-ranking ${x.yo ? 'yo' : ''}`}>
      <span class="pos num"><span class="sr">Puesto </span>{pos}</span>
      <BotonPersona perfilId={x.perfil_id} nombre={x.nombre} foto={x.foto} clase="fr-persona"><span class="btn-persona-nombre">{x.nombre}{x.yo ? ' (tú)' : ''}</span></BotonPersona>
      <span class="fr-animar">{boton}</span>
      <span class="fr-datos">
        <span class="barra-equipo" role="progressbar" aria-valuemin="0" aria-valuemax={x.previstas} aria-valuenow={Math.min(x.hechas, x.previstas)} aria-label={`${x.nombre}: ${x.hechas} de ${x.previstas}`}><span style={{ width: `${Math.max(pct ? 4 : 0, pct)}%` }} class={x.hechas >= x.previstas ? 'lleno' : ''} /></span>
        <span class="num peq">{x.hechas} de {x.previstas}</span>
        <Distintivos x={x} />
      </span>
    </li>
  );
}
// recien: el ánimo se acaba de mandar aquí mismo (la mano sale volando; comunidad viva)
function BotonAnimar({ nombre, animado, ocupado, alAnimar, grande = false, recien = false }) {
  if (grande) {
    return (
      <button type="button" class={`btn btn-primario btn-animar-grande${recien ? ' recien' : ''}`} disabled={ocupado || animado} onClick={alAnimar}>
        <span aria-hidden="true">🙌</span> {animado ? `Ya has animado a ${nombre} esta semana` : `Animar a ${nombre}`}
      </button>
    );
  }
  return (
    <button type="button" class={`btn btn-peq btn-animar ${animado ? 'hecho' : ''}${recien ? ' recien' : ''}`} disabled={ocupado || animado} onClick={alAnimar}
      aria-label={animado ? `Ya has animado a ${nombre} esta semana` : `Animar a ${nombre}`} title={animado ? 'Ya le has animado esta semana' : 'Animar'}>
      <span aria-hidden="true">🙌</span>{animado && <Icono n="hecho" />}
    </button>
  );
}

// ---------------------------------------------------------------- el perfil en el equipo (v0.47)
export function HojaPerfilEquipo({ perfilId, alCerrar }) {
  const { api, aviso } = useApp();
  const medidas = useMedida();
  const { perfil } = useApp();
  const p = useCarga(() => api.perfilComunidad(perfilId), [perfilId]);
  // v0.70 (042): sus compañeros de racha, sus insignias y si le puedo invitar (sin la 042, nada)
  const [vuelta, setVuelta] = useState(0);
  const parejas = useCarga(() => api.companerosComunidad(perfilId).catch(() => null), [perfilId, vuelta]);
  const mias = useCarga(() => (perfil?.rol === 'coach' ? Promise.resolve(null) : api.companerosComunidad().catch(() => null)), [vuelta]);
  const insignias = useCarga(() => api.insigniasComunidad(perfilId).catch(() => ({})), [perfilId]);
  const [animadoAhora, setAnimadoAhora] = useState(false);
  // (perfil, tanda 4) su foto de portada, si la ha puesto (y los dos estáis en la comunidad)
  const portadaEq = useCarga(() => (api.portadaFoto ? api.portadaFoto(perfilId).catch(() => null) : Promise.resolve(null)), [perfilId]);
  const [hojaCoach, setHojaCoach] = useState(null); // v0.72: 'destacar' | 'silenciar'; (113) 'bloquear'
  const [ocupado, una] = useUnaVez();
  const x = p.datos;
  // (113) bloquear desde su perfil y, si ya está bloqueada, desbloquearla aquí mismo (al coach no se le bloquea)
  const soyCoach = perfil?.rol === 'coach';
  const con113 = useCarga(() => (soyCoach ? Promise.resolve(false) : api.comunidad113().catch(() => false)), []).datos === true;
  // (114) silenciar desde su perfil (o quitarle el silencio)
  const con114 = useCarga(() => (soyCoach ? Promise.resolve(false) : api.comunidad114().catch(() => false)), []).datos === true;
  const bloqueos = useCarga(() => (soyCoach ? Promise.resolve([]) : medidas.bloqueadosComunidad({ forzar: vuelta > 0 }).catch(() => [])), [vuelta]);
  const bloqueada = (bloqueos.datos || []).find((k) => k.perfil_id === perfilId) || null;
  const desbloquear = () => una(async () => {
    try { await medidas.desbloquearEnComunidad(perfilId); aviso(`Has desbloqueado a ${bloqueada?.nombre || 'esta persona'}`); avisarBloqueos(); setVuelta((v) => v + 1); await p.recargar(true); } catch (e) { aviso(e.message, 'error'); }
  });
  const animar = () => una(async () => {
    try { await api.animar(perfilId); setAnimadoAhora(true); aviso(`Le has mandado ánimo a ${x.nombre} 🙌`); } catch (e) { aviso(e.message, 'error'); }
  });
  const invitar = () => una(async () => {
    try { await api.invitarCompanero(perfilId); aviso(`Invitación enviada a ${x.nombre}`); setVuelta((v) => v + 1); } catch (e) { aviso(e.message, 'error'); }
  });
  const conPareja = (parejas.datos || []).filter((c) => c.estado === 'aceptada');
  const yaConmigo = (mias.datos || []).some((c) => c.perfil_id === perfilId);
  const libres = mias.datos ? MAX_COMPANEROS - mias.datos.filter((c) => c.estado === 'aceptada' || c.invito).length : 0;
  const resumen = (q) => q.texto || (q.tipo === 'entreno' ? q.resumen?.nombre : q.tipo === 'logro' ? q.resumen?.titulo : resumenAniversario(q) || '') || (q.foto_ruta ? 'Una foto' : '');
  return (
    <Hoja titulo="Perfil en el equipo" alCerrar={alCerrar}>
      <ErrorCaja error={p.error} reintentar={() => p.recargar()} />
      {p.cargando && !x ? <Cargando texto="Cargando el perfil" /> : !x ? (!p.error && (bloqueada ? (
        <div class="pila-s pe-bloqueada">
          <p class="secundario">Has bloqueado a <strong>{bloqueada.nombre}</strong>: no os veis en el equipo.</p>
          <button type="button" class="btn" style="justify-self:start" disabled={ocupado} onClick={desbloquear}>Desbloquear</button>
        </div>
      ) : <p class="secundario">Esta persona ya no está en el equipo.</p>)) : (
        <div class="pila perfil-equipo">
          {/* v0.114: en la franja de arriba (diseño, tanda 37), un dibujo que sale de su nombre; y el aro de su racha alrededor de la foto */}
          <div class="perfil-equipo-cab">
            <PortadaPerfil texto={x.nombre} clase="perfil-equipo-portada" foto={portadaEq.datos || null} />
            <FotoConAnillo nombre={x.nombre} foto={x.foto} racha={x.coach ? 0 : x.racha} clase="grande" ampliable perfilId={perfilId} />
            <div class="pila-xs">
              <span class="fila-envolver"><strong class="pe-nombre">{x.nombre}{x.yo ? ' (tú)' : ''}</strong>{x.coach && <span class="chip morado">Coach</span>}</span>
              {x.desde && <span class="peq secundario">En el equipo desde el {fmtCorta(aISO(new Date(x.desde)))}</span>}
            </div>
          </div>
          {/* (sin racha ni retos no sale nada: igual que de quien no sale en el ranking, así no se deduce) */}
          {!x.coach && (
            <dl class="perfil-equipo-num">
              {x.racha > 0 && <div><dt>Racha</dt><dd class="pe-racha"><span aria-hidden="true">🔥 </span><span class="num">{x.racha}</span> <small>{textoRacha(x.racha).replace(/^\d+ /, '')}</small>
                {/* (belleza 27, segunda tanda) la racha como doce cuadritos, uno por semana (el último, esta) */}
                <span class="racha-cuadritos" aria-hidden="true">{cuadritosRacha(x.racha).map((si, i) => <i key={i} class={si ? 'si' : ''} />)}</span></dd></div>}
              {x.retos > 0 && <div><dt>Retos conseguidos</dt><dd class="num">{x.retos}</dd></div>}
              <div><dt>Entrenos compartidos</dt><dd class="num">{x.entrenos}</dd></div>
            </dl>
          )}
          {x.retos_titulos?.length > 0 && (
            <ul class="pe-retos" aria-label="Retos conseguidos">
              {x.retos_titulos.map((t) => <li key={t} class="chip aviso"><Icono n="trofeo" />{t}</li>)}
            </ul>
          )}
          {/* (141) su estado, dónde entrena y a cuántas personas ha ayudado */}
          {!x.coach && <FichaEnPerfil perfilId={perfilId} yo={x.yo} />}
          {!x.coach && <SeDeEnPerfil perfilId={perfilId} yo={x.yo} />}
          <InsigniasPerfil lista={insignias.datos?.[perfilId] || []} yo={x.yo} />
          {/* (19/12/2026) lo que tenéis en común y «Comparar constancia» (solo si los dos salís en el ranking; nunca kilos) */}
          {!x.yo && !x.coach && !soyCoach && <CompararConstancia perfilId={perfilId} nombre={x.nombre} retos={x.retos_titulos || []} />}
          {conPareja.length > 0 && (
            <div class="pila-s">
              <h3 class="pe-sub">Compañeros de racha</h3>
              <ul class="lista pe-parejas">
                {conPareja.map((c) => (
                  <li key={c.id} class="peq">{x.yo ? 'Tú y ' : 'Con '}<strong>{c.nombre}</strong>{c.racha > 0 ? <> · <span aria-hidden="true">🔥</span> {c.racha} {c.racha === 1 ? 'semana' : 'semanas'}</> : ''}</li>
                ))}
              </ul>
            </div>
          )}
          {!x.yo && !x.coach && <BotonAnimar grande nombre={x.nombre} animado={x.animado || animadoAhora} recien={animadoAhora} ocupado={ocupado} alAnimar={animar} />}
          {/* (social, 053) el ánimo con unas palabras */}
          {!x.yo && !x.coach && !(x.animado || animadoAhora) && <button type="button" class="btn-texto peq" style="justify-self:center" onClick={() => setHojaCoach('animo')}>Con unas palabras…</button>}
          {hojaCoach === 'animo' && <HojaAnimo perfilId={perfilId} nombre={x.nombre} alCerrar={() => setHojaCoach(null)} alHecho={() => setAnimadoAhora(true)} />}
          {/* v0.72 (044): el coach, el atleta de la semana y silenciar */}
          {perfil?.rol === 'coach' && !x.coach && !x.yo && (
            <div class="pila-s pe-coach">
              {x.silenciado_hasta && Date.parse(x.silenciado_hasta) > Date.now() && <p class="nota peq">Silenciado hasta el {fmtProgramado(x.silenciado_hasta)}.</p>}
              <div class="fila-envolver">
                <button type="button" class="btn" disabled={x.sin_ranking} onClick={() => setHojaCoach('destacar')} title={x.sin_ranking ? 'No sale en el ranking' : undefined}>🏅 Atleta de la semana</button>
                <button type="button" class="btn" onClick={() => setHojaCoach('silenciar')}><Icono n="silencio" /> Silenciar…</button>
              </div>
              {x.sin_ranking && <p class="mini terciario">Ha elegido no salir en el ranking: no se puede elegir atleta de la semana.</p>}
            </div>
          )}
          {hojaCoach === 'destacar' && <HojaDestacar perfilId={perfilId} alCerrar={() => setHojaCoach(null)} alGuardar={() => setHojaCoach(null)} />}
          {hojaCoach === 'silenciar' && <HojaSilenciar perfilId={perfilId} nombre={x.nombre} hasta={silenciadoHasta(x)} alCerrar={() => setHojaCoach(null)} alCambiar={() => p.recargar(true)} />}
          {/* (141) «Mis personas» */}
          {!x.yo && !x.coach && !soyCoach && <SeguirDeCerca perfilId={perfilId} nombre={x.nombre} />}
          {!x.yo && !x.coach && mias.datos && !yaConmigo && libres > 0 && (
            <button type="button" class="btn" disabled={ocupado} onClick={invitar}><span aria-hidden="true">🤝</span> Invitar a ser compañeros de racha</button>
          )}
          {/* (113) sus mejores momentos: hasta 3 publicaciones que ha fijado en su perfil */}
          <FijadasPerfil perfilId={perfilId} yo={x.yo} nombre={x.nombre} Resumen={({ q }) => String(resumen(q)).slice(0, 160)} />
          {/* v0.114: la galería, las fotos de sus publicaciones (las que ya se ven en el muro) */}
          {x.fotos?.length > 0 && (
            <section class="pila-s">
              <h3 class="pe-sub">Fotos</h3>
              <ul class="pe-galeria">
                {x.fotos.map((f, i) => <li key={f.id}><FotoPost ruta={f.ruta} autor={x.nombre} n={i + 1} total={x.fotos.length} /></li>)}
              </ul>
            </section>
          )}
          <section class="pila-s">
            <h3 class="pe-sub">{x.yo ? 'Lo último que has publicado' : 'Lo último que ha publicado'}</h3>
            {!x.posts.length ? <p class="peq terciario">Nada todavía.</p> : (
              <ul class="lista pe-posts">
                {x.posts.map((q) => (
                  <li key={q.id} class={`pila-xs c19-pp c19-pp-${q.tipo === 'entreno' || q.tipo === 'logro' ? q.tipo : 'otro'}`}>
                    <span class="mini terciario">{TIPOS_POST[q.tipo] || 'Publicación'} · {cuando(q.creado_en)}</span>
                    <span class="peq pe-post-texto">{String(resumen(q)).slice(0, 160)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {(con113 || con114) && !x.yo && !x.coach && (
            <span class="fila-envolver pe-silencio-bloqueo c19-sb">
              {con114 && <BotonSilencioPerfil perfilId={perfilId} nombre={x.nombre} />}
              {con113 && <button type="button" class="btn-texto mini peligro pe-bloquear" onClick={() => setHojaCoach('bloquear')}><Icono n="candado" /> Bloquear a {x.nombre}</button>}
            </span>
          )}
          {hojaCoach === 'bloquear' && <HojaBloquear perfilId={perfilId} nombre={x.nombre} alCerrar={() => setHojaCoach(null)} alHecho={() => { setVuelta((v) => v + 1); p.recargar(true); }} />}
        </div>
      )}
    </Hoja>
  );
}

// ---------------------------------------------------------------- celebración de un logro (v0.47)
// Al entrar en Equipo con un reto conseguido que este móvil aún no ha celebrado (o desde el reto, «Compartir el
// logro»). Compartirlo publica la tarjeta que hace la base, una vez por reto.
function HojaCelebracion({ reto, celebracion = true, alCerrar, alCompartir }) {
  const { api, aviso } = useApp();
  const [texto, setTexto] = useState('');
  const [ocupado, una] = useUnaVez();
  const equipo = reto.modo === 'equipo';
  const yo = reto.progreso?.find((x) => x.yo);
  const compartir = (e) => {
    e.preventDefault();
    una(async () => {
      try { await api.compartirLogro(reto.id, texto); aviso('Logro compartido en el muro'); alCompartir(); } catch (err) { aviso(err.message, 'error'); }
    });
  };
  return (
    <Hoja titulo={celebracion ? '¡Reto conseguido!' : 'Compartir el logro'} alCerrar={alCerrar}>
      <form class="pila celebracion" onSubmit={compartir}>
        <div class="celebracion-medalla" aria-hidden="true">
          <span class="cm-rayos" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <span key={i} class={`cm-confeti c${i}`} />)}
          <span class="cm-disco"><Icono n="trofeo" /></span>
        </div>
        <p class="celebracion-titulo">{reto.titulo}</p>
        <p class="secundario celebracion-texto">
          {equipo ? `Entre todo el equipo lleváis ${reto.total} ${unidadReto(reto.medida, reto.total)} (el objetivo era ${reto.objetivo}).`
            : reto.modo === 'equipos' ? `Tu equipo ha llegado a ${reto.objetivo} ${unidadReto(reto.medida, reto.objetivo)}.`
              : `Llevas ${yo?.hechas ?? reto.objetivo} de ${reto.objetivo} ${unidadReto(reto.medida, reto.objetivo)}.`}
          {celebracion ? ' ¡Enhorabuena!' : ''}
        </p>
        <div class="campo"><label for="eq-logro-texto">Unas palabras (opcional)</label>
          <textarea id="eq-logro-texto" class="area" rows={2} maxLength={MAX_POST} placeholder="¿Cómo lo has vivido?" value={texto} onInput={(e) => setTexto(e.currentTarget.value)} /></div>
        <p class="mini terciario">En el muro sale el reto, lo conseguido y las fechas, con tu comentario. Nada más.</p>
        <button class="btn btn-primario btn-grande" disabled={ocupado}><Icono n="trofeo" /> {ocupado ? 'Compartiendo…' : 'Compartirlo en el muro'}</button>
        <button type="button" class="btn" onClick={alCerrar}>Ahora no</button>
      </form>
    </Hoja>
  );
}

// ---------------------------------------------------------------- ajustes del atleta
function HojaAjustesComunidad({ miembro, normasEquipo = null, alCerrar, alCambiar }) {
  const { api, aviso } = useApp();
  const [nombre, setNombre] = useState(miembro.nombre);
  const [salir, setSalir] = useState(false);
  const [borrar, setBorrar] = useState(false);
  const [normas, setNormas] = useState(false);
  const [auto, setAuto] = useState(() => leerAutoCompartir(api.uid()));
  // (la columna llega con la 041: sin ella, «Entrenando ahora» dice que falta)
  const con041 = 'ver_entrenando' in miembro;
  // (y v0.70: «Contar mis minutos de cardio en los retos», con la 042)
  const con042 = 'cardio_en_retos' in miembro;
  // (113) los avisos a tu medida, la pausa y los bloqueos, con la 113 en la base
  const con113 = useCarga(() => api.comunidad113().catch(() => false), []).datos === true;
  const con114 = useCon114() === true;
  const [ocupado, una] = useUnaVez();
  const hacer = (fn, texto, cerrar = false) => una(async () => {
    try { await fn(); aviso(texto); if (cerrar) alCerrar(); alCambiar(); } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <>
    <Hoja titulo="Ajustes de la comunidad" alCerrar={alCerrar}>
      <div class="pila">
        <form class="pila-s" onSubmit={(e) => { e.preventDefault(); hacer(() => api.ajustesComunidad({ nombre }), 'Nombre guardado'); }}>
          <div class="campo"><label for="eq-nombre-aj">Tu nombre en el equipo</label><input id="eq-nombre-aj" class="entrada" maxLength={40} value={nombre} onInput={(e) => setNombre(e.currentTarget.value)} /></div>
          <button class="btn btn-peq" style="justify-self:start" disabled={ocupado || !nombreValido(nombre) || nombre.trim() === miembro.nombre}>Guardar el nombre</button>
        </form>
        {/* (141) el gimnasio y el estado, voluntarios */}
        <FichaMiembro miembro={miembro} />
        <FichaSeDe />
        <div class="panel"><ul class="lista">
          <Interruptor id="eq-sin-ranking" texto="No salir en el ranking" ayuda="Ni en el ranking ni en su podio, ni en los retos de los demás (lo tuyo no suma en los de «Entre todos» ni en los de «Por equipos»), ni tu racha, tus retos, tus insignias ni tus compañeros de racha en tu perfil. Tú sigues viendo lo tuyo." valor={!!miembro.sin_ranking} desactivado={ocupado}
            alCambiar={(v) => hacer(() => api.ajustesComunidad({ sinRanking: v }), v ? 'Ya no sales en el ranking' : 'Vuelves a salir en el ranking')} />
          {/* (19/12/2026) y al revés: no ver el ranking ni lo de los demás en los retos (un ajuste de este móvil) */}
          <InterruptorSinComparar />
          {/* (152) que quien entra una semana con un enlace no vea lo que publico */}
          <InterruptorSinInvitados />
          {/* v0.69 (041): «Entrenando ahora», voluntario y apagado de entrada; sin la 041 en la base, lo dice */}
          <Interruptor id="eq-entrenando" texto="Que el equipo vea cuándo estoy entrenando"
            ayuda={con041 ? 'Sales en «Entrenando ahora» mientras apuntas una sesión (hasta 20 minutos después de tu última serie) y te pueden mandar ánimo. Solo tu nombre y tu foto: ni la hora ni lo que haces.' : AVISO_041}
            valor={!!miembro.ver_entrenando} desactivado={ocupado || !con041}
            alCambiar={(v) => hacer(() => api.verEntrenandoComunidad(v), v ? 'El equipo verá cuándo estás entrenando' : 'Ya no se ve cuándo estás entrenando')} />
          {/* (social, 053) el cumpleaños en el equipo y «que me manden ánimo si paro» */}
          <AjustesSociales miembro={miembro} ocupado={ocupado} alCambiar={alCambiar} />
          <Interruptor id="eq-autocompartir" texto="Compartir mis entrenos sin preguntar"
            ayuda="Al terminar una sesión, se comparte sola con el equipo, sin los kilos (con «Deshacer» por si acaso). Se guarda en este móvil."
            valor={auto} alCambiar={(v) => { guardarAutoCompartir(api.uid(), v); setAuto(v); aviso(v ? 'Tus entrenos se compartirán solos al terminarlos' : 'Te volveremos a preguntar al terminar'); }} />
          <Interruptor id="eq-cardio-retos" texto="Contar mis minutos de cardio en los retos"
            ayuda={con042 ? 'En los retos de cardio, el equipo ve cuántos minutos de cardio llevas entre sus fechas (solo el número). Apagado, no cuentan.' : AVISO_042}
            valor={!!miembro.cardio_en_retos} desactivado={ocupado || !con042}
            alCambiar={(v) => hacer(() => api.cardioEnRetos(v), v ? 'Tus minutos de cardio cuentan en los retos' : 'Tus minutos de cardio ya no cuentan en los retos')} />
        </ul></div>
        {/* (113) los avisos del equipo a tu medida, pausar y a quién has bloqueado (con la 113 en la base) */}
        {con113 && <AjustesAvisosEquipo miembro={miembro} alCambiar={alCambiar} />}
        {/* (114) lo que ves en Equipo (temas, palabras y tarjetas de arriba) y a quién has silenciado */}
        {con114 && <AjustesLoQueVes miembro={miembro} alCambiar={alCambiar} />}
        {con114 && <PersonasSilenciadas />}
        {con113 && <PersonasBloqueadas />}
        <details class="pila-s que-se-comparte"><summary>Qué se comparte y con quién</summary><QueSeComparte /></details>
        <button class="btn" style="justify-self:start" onClick={() => setNormas(true)}><Icono n="escudo" /> Normas del equipo</button>
        {!salir ? (
          <button class="btn btn-peligro" style="justify-self:start" onClick={() => setSalir(true)}><Icono n="salir" /> Salir de la comunidad</button>
        ) : (
          <div class="panel panel-pad pila-s">
            <p>Al salir, lo tuyo deja de verse para los demás (y vuelve a verse si entras otra vez). La pestaña sigue ahí para volver cuando quieras.</p>
            <label class="casilla"><input type="checkbox" checked={borrar} onChange={(e) => setBorrar(e.currentTarget.checked)} /><span>Borrar también lo que he publicado, comentado, reaccionado y votado, y los ánimos que he mandado</span></label>
            <div class="fila-envolver">
              <button class="btn" onClick={() => setSalir(false)}>Cancelar</button>
              <button class="btn btn-peligro" disabled={ocupado} onClick={() => hacer(() => api.salirComunidad({ borrar }), 'Has salido de la comunidad', true)}>Salir</button>
            </div>
          </div>
        )}
      </div>
    </Hoja>
    {normas && <HojaNormas normasEquipo={normasEquipo} alCerrar={() => setNormas(false)} />}
    </>
  );
}

// ---------------------------------------------------------------- compartir un entreno (Resumen de la sesión)
// datos: { sesionId, nombre, fecha, minutos, series, mejores: [{ ejercicio_id, nombre, kg, reps }], textoInicial }. Los récords
// de la vista previa, con la misma regla que la base (recordsParaEquipo): así la tarjeta sale igual.
export function HojaCompartirEquipo({ datos, alCerrar, alCompartir }) {
  const { api, aviso, atleta } = useApp();
  const [tc] = useTuCoach();
  const [texto, setTexto] = useState(() => String(datos.textoInicial || '').slice(0, MAX_POST));   // (descansos, tanda 3) la etapa de La travesía, ya escrita
  const [kilos, setKilos] = useState(false);
  const [ocupado, una] = useUnaVez();
  const records = useCarga(() => api.recordsParaEquipo(atleta.id, datos.sesionId).catch(() => new Set()), [datos.sesionId]);
  const previa = {
    nombre: datos.nombre, fecha: datos.fecha, minutos: datos.minutos, series: datos.series, con_kilos: kilos,
    ejercicios: datos.mejores.map((m) => ({ nombre: m.nombre, record: !!records.datos?.has(m.ejercicio_id), ...(kilos ? { kg: m.kg, reps: m.reps, e1rm: m.e1rm } : {}) })),
  };
  return (
    <Hoja titulo="Compartir con el equipo" alCerrar={alCerrar}>
      <form class="pila" onSubmit={(e) => {
        e.preventDefault();
        una(async () => {
          try {
            await api.compartirEnEquipo(datos.sesionId, { texto, kilos });
            aviso('Compartido con el equipo');
            alCompartir();
          } catch (err) { aviso(err.message, 'error'); }
        });
      }}>
        <div class="campo"><label for="eq-entreno-texto">Un comentario (opcional)</label>
          <textarea id="eq-entreno-texto" class="area" maxLength={MAX_POST} rows={2} placeholder="¿Cómo ha ido?" value={texto} onInput={(e) => setTexto(e.currentTarget.value)} /></div>
        <div class="panel"><ul class="lista">
          <Interruptor id="eq-kilos" texto="Enseñar los kilos" ayuda="Tu mejor serie de cada ejercicio y las cifras de tus récords" valor={kilos} alCambiar={setKilos} />
        </ul></div>
        <div class="pila-s">
          <span class="mini terciario">Así lo verá el equipo:</span>
          <div class="post post-entreno ee-previa"><TarjetaEntreno r={previa} /></div>
        </div>
        <p class="mini terciario">Lo ven los del equipo y {tc}. Nunca va tu peso corporal ni datos de salud.</p>
        <button class="btn btn-primario btn-grande" disabled={ocupado}><Icono n="equipo" /> {ocupado ? 'Compartiendo…' : 'Compartir con el equipo'}</button>
      </form>
    </Hoja>
  );
}
