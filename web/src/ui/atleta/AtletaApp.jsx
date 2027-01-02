import { rutaAprende } from '../../logica/aprende-ruta.js';
import { apuntarAprende } from '../aprende-ir.js';
import { pedirAbrirTravesia } from '../travesia-ir.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useWidgetsDe, esApp, esAppAndroid, pluginNativo } from '../nativo.js';
import { pedirVistaPerfil } from './perfil-vista.js';
import { useCambioDeDia, Siluetas, useApp, useCarga, Icono, Marca, Insignia, usePildora, medirPantalla, Salvavidas, PantallaRota, Petardo, activarRecuerdosGuardados, cuandoQuieta } from '../comunes.jsx';
import { apuntarDonde, dondeEstabas } from '../donde.js';
import { hitoArranque, hitoArranqueEntero, enPantalla } from '../../rendimiento.js';
import { conTransicion } from '../transiciones.js';
import { usePosicion, subirArriba } from '../posiciones.js';
import { useAtras, ponerRuta } from '../atras.js';
import { Hoy, precargarHoy } from './Hoy.jsx';
import { recetarioEquipo, hayRecetarioEquipo } from '../../datos/recetario-equipo.js';
import { hayGuias } from '../../datos/guias.js';
import { leerVistoEquipo, apuntarIrAPost } from '../comunidad-local.js';
import { perezoso, precargarEnReposo } from '../perezoso.jsx';
import { HojaCompartir } from '../compartir-perezoso.jsx';
import { conEntrenamiento, conNutricion } from '../../logica/nivel.js';
import { esPorSuCuenta } from '../../logica/esencial.js';
import { verManual, rutaManual, conPrevia } from '../../logica/manual-ruta.js';
import { verProtocolos } from '../../logica/protocolos-ver.js';
import { apuntarProtocolo } from '../protocolos-ir.js';
import { diasSemanaValido } from '../../logica/semana-natural.js';
import { TextoPrivacidad } from '../Acceso.jsx';
import { AvisoPrivacidad } from '../AvisoPrivacidad.jsx';
import { AvisoNovedades, prepararVersionVista } from '../Novedades.jsx';
import { Escena200, useEscena200 } from '../Escena200.jsx';
import { useBienvenidaAbierta } from '../Bienvenida.jsx';
import { programaConCola, CLAVES_COPIA } from '../../logica/sin-red.js';
import { usePendientesArchivos, BandaPendientes, PildoraSubida } from '../Pendientes.jsx';
import { TEXTO_CONSENTIMIENTO_SALUD } from '../../legal-version.js';
import { hoyISO, semanaCheckin, diaDeCheckin } from '../../logica/fechas.js';
import { RecibirCompartido, limpiarDireccion } from '../Compartido.jsx';
import { ponerInsignia } from '../insignia-app.js';
import { queToca } from '../../logica/plan.js';
import { tareasDelDia } from '../../logica/tareas.js';
import { ActividadSesion, useEnCurso, comprobarEnCurso } from './EnCurso.jsx';
import { estadoActividad } from '../../logica/actividad.js';
import { leerEnlaceVideo } from '../../logica/tecnica.js';
import { repartirPestanas, PREFERIDAS_ATLETA, MAX_BARRA } from '../../logica/pestanas.js';
import { useEstrecha, BotonMas, HojaMas } from '../BarraMas.jsx';
import { leerAjustes, EVENTO_AJUSTES } from '../ajustes.js';
import { fijarUnidadPeso } from '../../logica/unidades.js';
import { useMarcaPagina } from '../marca-pagina.js';

// (pulido 2.10) Equipo (el muro, los retos, el ranking: lo más grande después del chat) y el check-in de la semana se
// cargan al abrirlos, y por detrás en cuanto la app se queda quieta: no hacen falta para arrancar
// (tacto 243) el buscador único de «Más»: se pide al tocarlo
const BuscadorTodo = perezoso(() => import('./BuscadorTodo.jsx'), 'BuscadorTodo', { mientras: null });
// (manual de la app, 14/12/2026) «Manual de la app»: con #manual, #manual/<capítulo> o #manual/<capítulo>/<ficha>
const HojaManual = perezoso(() => import('../Manual.jsx'), 'HojaManual', { mientras: null });
// (nativas) solo en la app: los vídeos grabados con el iPhone bloqueado
const VideosBloqueada = perezoso(() => import('./VideosBloqueada.jsx'), 'VideosBloqueada', { mientras: null });
const PiezaChat = perezoso(() => import('./PiezaChat.jsx'), 'PiezaChat', { mientras: null });
const AvisoDentro = perezoso(() => import('../AvisoDentro.jsx'), 'AvisoDentro', { mientras: null });
const Equipo = perezoso(() => import('../Comunidad.jsx'), 'Equipo');
const Checkin = perezoso(() => import('./Checkin.jsx'), 'Checkin');
// (v0.207, rendimiento) Al abrir la app solo se carga Hoy: la sesión y el resto de pantallas van en su propio trozo, que
// se pide al abrirlas o, antes, por detrás en cuanto la app se queda quieta (la sesión, la primera). El service worker los
// guarda con lo demás, así que también abren sin conexión.
const Sesion = perezoso(() => import('./Sesion.jsx'), 'Sesion');
const Semana = perezoso(() => import('./Semana.jsx'), 'Semana');
const Progreso = perezoso(() => import('./Progreso.jsx'), 'Progreso');
const Mensajes = perezoso(() => import('./Mensajes.jsx'), 'Mensajes');
const Perfil = perezoso(() => import('./Perfil.jsx'), 'Perfil');
const Comidas = perezoso(() => import('./Comidas.jsx'), 'Comidas');
const Recetas = perezoso(() => import('./Comidas.jsx'), 'Recetas');
const Aprende = perezoso(() => import('../Guias.jsx'), 'Aprende');
// (protocolos, 1/12/2026) los protocolos FBE: se ve con algún protocolo (logica/protocolos.js); de momento, solo en la demo con #protocolos
const Protocolos = perezoso(() => import('../Protocolos.jsx'), 'Protocolos');
const VideoEnlazado = perezoso(() => import('../tecnica/MiTecnica.jsx'), 'VideoEnlazado', { mientras: null });
// (tacto 245) Precarga al bajar el dedo: la pantalla que se va a abrir empieza a pedirse al tocar, no al soltar (en reposo
// ya se piden todas por detrás; esto cubre los primeros segundos y el móvil lento)
const PANTALLA = { semana: Semana, progreso: Progreso, mensajes: Mensajes, perfil: Perfil, comidas: Comidas, recetas: Recetas, aprende: Aprende, protocolos: Protocolos, equipo: Equipo, checkin: Checkin };
const alBajarElDedo = (e) => { if (e.target.closest?.('[data-atajo="empezar"], [data-asoma^="sesion:"]')) Sesion.precargar(); };

// Perfil solo está en la barra en pantallas anchas; en el móvil se abre desde el avatar de arriba (como en cualquier app).
// Comidas (v0.26), a quien le llevas la nutrición; Semana, a quien le llevas el entrenamiento. Equipo (v0.43), solo con
// la comunidad abierta y a quien no está de baja.
// Pulido 9: las pestañas de consulta, donde tirar hacia abajo pone al día lo que se ve (ui/tirar.js)
const TIRAR = ['hoy', 'semana', 'progreso', 'comidas', 'equipo'];
const TODAS = [
  ['hoy', 'Hoy', 'hoy'], ['semana', 'Semana', 'semana'], ['comidas', 'Comidas', 'receta'], ['recetas', 'Recetas', 'receta'], ['checkin', 'Check-in', 'checkin'],
  ['progreso', 'Progreso', 'progreso'], ['mensajes', 'Mensajes', 'mensaje'], ['equipo', 'Equipo', 'equipo'], ['aprende', 'Aprende', 'biblioteca'], ['protocolos', 'Protocolos', 'sol'], ['perfil', 'Perfil', 'perfil'],
];
// (055) «Recetas»: el recetario del equipo, para quien no tiene Comidas (ahí va dentro) y solo si hay recetas
// (057) «Aprende»: las guías del coach, solo si hay alguna (también para quien solo lleva la nutrición: hay guías de comer)
// (FBE Esencial) quien va por su cuenta no tiene chat con el coach: sin «Mensajes»
export const pestanasAtleta = (atleta, { equipo = false, recetas = false, aprende = false, protocolos = false } = {}) => TODAS.filter(([t]) => (t !== 'mensajes' || !esPorSuCuenta(atleta)) && (t !== 'semana' || conEntrenamiento(atleta)) && (t !== 'comidas' || conNutricion(atleta))
  && (t !== 'recetas' || (recetas && !conNutricion(atleta))) && (t !== 'aprende' || aprende) && (t !== 'protocolos' || protocolos)
  && (t !== 'equipo' || (equipo && atleta?.estado !== 'baja')));
// Modo atleta del coach (v0.37): solo el entrenamiento (sin check-in, mensajes, perfil ni nutrición, que son cosas
// entre atleta y coach), y una pestaña para volver a la vista de coach
// (protocolos FBE, 1/12/2026) el coach en modo atleta también tiene sus protocolos, para verlos y aplicarlos (lo pidió Pelayo)
// (3/12/2026) y «Aprende», para que el coach vea las guías y las fichas como las ven sus atletas (si hay guías publicadas)
const PESTANAS_PROPIO = [['hoy', 'Hoy', 'hoy'], ['semana', 'Semana', 'semana'], ['progreso', 'Progreso', 'progreso'], ['aprende', 'Aprende', 'biblioteca'], ['protocolos', 'Protocolos', 'sol']];

// (belleza 484, v0.295) si se abre sin ir a ningún sitio (sin dirección: así abre la app instalada; o en la misma pestaña
// que se dejó: el navegador la recuerda) antes de 15 minutos de haberla dejado, donde estabas. vuelta: donde se deja
// apuntada la altura que hay que recuperar.
// (con un navegador automático, solo si la prueba lo pide con «fbe-probar-donde»: las pruebas de siempre vuelven a abrir la
// app contando con que sale Hoy)
const pideDonde = () => { try { return !navigator.webdriver || localStorage.getItem('fbe-probar-donde') === '1'; } catch { return true; } };
function tabInicial(tabs, vuelta = null, de = '') {
  const h = (typeof location !== 'undefined' ? location.hash : '').slice(1);
  if (vuelta && typeof document !== 'undefined' && pideDonde() && !document.documentElement.hasAttribute('data-de-fuera') && !/[?&]accion=/.test(location.search)) {
    const d = dondeEstabas(tabs.map(([t]) => t), undefined, undefined, de);
    if (d && (!h || h === d.tab)) { vuelta.y = d.y; return d.tab; }
  }
  // (v0.246) «#hoy/<clave>»: el aviso de FBE Esencial que abrió la app. Se guarda para la ayuda de Hoy, que carga después
  // de que la dirección ya se haya puesto en «#hoy»
  const k = /^hoy\/([a-z_]{2,20})$/.exec(h);
  if (k) { try { sessionStorage.setItem('fbe-hoy-aviso', k[1]); } catch { /* sin almacenamiento */ } }
  // (v0.57) el vídeo de un aviso (#videos/<id>@<s>) se abre sobre Progreso
  if (leerEnlaceVideo(`#${h}`) && tabs.some(([t]) => t === 'progreso')) return 'progreso';
  // (114) una publicación del equipo (#equipo/<id>, un enlace o un aviso): se apunta para el muro y se va a Equipo (si aún no se sabe
  // si está abierta, en cuanto se sepa: más abajo)
  if (apuntarIrAPost(`#${h}`)) return tabs.some(([t]) => t === 'equipo') ? 'equipo' : 'hoy';
  // (protocolos, 24) un enlace directo a un protocolo (#protocolo/<id>): se apunta y se va a Protocolos
  if (h.startsWith('protocolo/') && tabs.some(([t]) => t === 'protocolos')) { apuntarProtocolo(h.slice(10)); return 'protocolos'; }
  // (visual 3) #ajustes: Perfil, en su vista de ajustes
  if (h === 'ajustes' && tabs.some(([t]) => t === 'perfil')) { pedirVistaPerfil('ajustes'); return 'perfil'; }
  // (App Store, 15/12/2026) una guía, una ficha o una palabra de «Aprende» (el buscador del iPhone o un enlace compartido)
  const ap = rutaAprende(h);
  if (ap && tabs.some(([t]) => t === 'aprende')) { apuntarAprende(ap); return 'aprende'; }
  // (App Store) el widget «Tu travesía»: a Hoy, con «Tu travesía» abierta
  if (h === 'travesia') { pedirAbrirTravesia(); return 'hoy'; }
  return tabs.some(([t]) => t === h) ? h : 'hoy';   // (también «#hoy/<aviso>», v0.245: lo lee FBE Esencial en Hoy)
}

export function AtletaApp() {
  const { api, atleta, aviso, propio, salirModoAtleta, cola, backend } = useApp();
  // (Widgets) en la app de iPhone, los widgets son de esta cuenta (también el coach en su modo atleta, con su ficha), y lo
  // marcado desde ellos se apunta al abrir
  useWidgetsDe({ uid: api.uid(), api, backend, marcas: !propio });
  // (rendimiento, 18/12/2026) lo que carga la app del atleta se guarda también en el móvil, para volver a abrirla el mismo día
  // con todo ya pintado (ui/recuerdos-guardados.js). El coach en su modo atleta, no. (Antes de que lo de dentro empiece a cargar)
  useLayoutEffect(() => (propio ? undefined : activarRecuerdosGuardados(api.uid())), [propio, api]);
  // v0.112: kilos o libras para las cargas del entreno (el ajuste de este móvil, Perfil → Este móvil); el modo atleta del
  // coach, en kilos. Al cambiarlo, se vuelve a pintar todo con la unidad nueva
  const [, setUnidad] = useState(() => fijarUnidadPeso(propio ? 'kg' : leerAjustes().unidadPeso));
  useEffect(() => {
    if (propio) return undefined;
    const leer = () => setUnidad(fijarUnidadPeso(leerAjustes().unidadPeso));
    window.addEventListener(EVENTO_AJUSTES, leer);
    return () => window.removeEventListener(EVENTO_AJUSTES, leer);
  }, [propio]);
  // (v0.65) la versión de la app que vio esta cuenta en este móvil (para «Novedades»), antes de nada; y el aviso de privacidad
  // va primero: las novedades esperan a que no esté (y a estar en Hoy, fuera de una sesión)
  useState(() => { if (!propio) prepararVersionVista(api.uid()); });
  // (v0.200) la escena de la versión 200, una vez (antes que «Novedades», y nunca encima de la bienvenida del día)
  const [verEscena200, cerrarEscena200] = useEscena200(propio ? null : api.uid());
  const bienvenidaAbierta = useBienvenidaAbierta();
  const [privacidadLista, setPrivacidadLista] = useState(false);
  // Vídeos guardados en el móvil sin cobertura: se envían solos (en cualquier pestaña)
  const pendientesArchivos = usePendientesArchivos(api, atleta?.id, aviso);
  // La comunidad (v0.43): la pestaña Equipo solo si está abierta (sin la migración 027, nunca). El coach la puede
  // cerrar con la app abierta: se vuelve a mirar al volver a la app.
  // (rendimiento, 18/12/2026) con «recuerdo»: al volver a abrir la app el mismo día salen al momento (ui/recuerdos-guardados.js)
  const comunidad = useCarga(() => (propio || atleta.estado === 'baja' ? Promise.resolve({ activa: false }) : api.comunidad()), [atleta.id, atleta.estado], { recuerdo: propio || atleta.estado === 'baja' ? null : `comunidad-mia:${atleta.id}` });
  // (pulido 2.10) con la app ya quieta, se van trayendo por detrás las pantallas que se cargan al abrirlas
  // (v0.208) la etapa del día de La travesía que se quedó sin mandar (sin conexión), si es de hoy
  useEffect(() => { api.enviarEtapaPendiente?.().catch(() => {}); }, []);
  // (2/1/2027) la sesión, enseguida (es a donde se va desde Hoy); el resto, cuando Hoy ya tiene lo suyo
  useEffect(() => precargarEnReposo([Sesion]), []);
  useEffect(() => precargarEnReposo([Semana, ...precargarHoy, Progreso, Mensajes, Perfil, Comidas, Recetas, Aprende, ...(comunidad.datos?.activa ? [Equipo] : []), Checkin, VideoEnlazado, HojaCompartir], { quieta: true }), [!!comunidad.datos?.activa]);
  useEffect(() => {
    const al = () => { if (document.visibilityState === 'visible') comunidad.recargar(true); };
    document.addEventListener('visibilitychange', al);
    return () => document.removeEventListener('visibilitychange', al);
  }, []);
  const equipo = !!comunidad.datos?.activa;
  // v0.47: cuántas publicaciones nuevas de los demás hay desde su última visita al muro (lo recuerda este móvil),
  // solo con la comunidad abierta y estando dentro
  const [nuevasEquipo, setNuevasEquipo] = useState(0);
  // (055) ¿hay recetario del equipo? Solo hace falta saberlo para quien no lleva la nutrición (su pestaña «Recetas»)
  const hayRecetas = useCarga(() => (propio || conNutricion(atleta) ? Promise.resolve(false) : hayRecetarioEquipo({ backend }).catch(() => false)), [atleta.id], { recuerdo: `hay-recetario-equipo:${atleta.id}` });
  const hayAprende = useCarga(() => hayGuias({ backend }).catch(() => false), [atleta.id], { recuerdo: `hay-guias:${atleta.id}` });
  const [conProtocolos] = useState(() => verProtocolos({ demo: backend.modo === 'demo', hash: typeof location !== 'undefined' ? location.hash : '',
    guardar: (k, v) => localStorage.setItem(k, v), leer: (k) => localStorage.getItem(k) }));
  const TABS = propio ? PESTANAS_PROPIO.filter(([t]) => (t !== 'protocolos' || conProtocolos) && (t !== 'aprende' || !!hayAprende.datos)) : pestanasAtleta(atleta, { equipo, recetas: !!hayRecetas.datos, aprende: !!hayAprende.datos, protocolos: conProtocolos });
  const tabsRef = useRef(TABS);
  // (mejoras nativas, 11/12/2026) en la app de iPhone: sus pantallas y los protocolos en el buscador del iPhone (Spotlight),
  // y la foto y el nombre del coach para los avisos de sus mensajes (ui/app-extra.js)
  const claveTabs = TABS.map(([t]) => t).join(',');
  useEffect(() => {
    if (esApp() && !propio) import('../app-extra.js').then((m) => m.alEntrar({ api, id: atleta?.id, pestanas: TABS.filter(([t]) => t !== 'perfil'), protocolos: conProtocolos })).catch(() => {});
  }, [claveTabs, conProtocolos, propio, atleta?.id]);
  tabsRef.current = TABS;
  const inicial = useRef(typeof location !== 'undefined' ? location.hash.slice(1) : '');
  const vuelta = useRef({ y: 0 });
  const [tab, setTab] = useState(() => tabInicial(TABS, propio ? null : vuelta.current, atleta.id));
  // (484) y a la misma altura, en cuanto la pantalla tiene ese largo (como mucho, 2 s)
  useEffect(() => {
    const y = vuelta.current.y;
    if (!y) return undefined;
    let n = 0;
    const t = setInterval(() => {
      const tope = document.documentElement.scrollHeight - window.innerHeight;
      if (tope >= y || ++n > 24) { clearInterval(t); try { window.scrollTo(0, Math.min(y, Math.max(0, tope))); } catch { /* arriba */ } }
    }, 80);
    return () => clearInterval(t);
  }, []);
  // (belleza 479, v0.295) la primera apertura con la app ya instalada: «Ya está en tu móvil», una vez
  useEffect(() => {
    try { if (localStorage.getItem('fbe-instalada-nueva') !== '1') return; localStorage.removeItem('fbe-instalada-nueva'); } catch { return; }
    aviso('Ya está en tu móvil');
  }, []);
  // (484) al dejar la app (pasa a segundo plano o se cierra), se apunta dónde estabas; con una sesión abierta, no (tiene lo suyo)
  const dondeAhora = useRef({ tab, sesion: false });
  useEffect(() => {
    if (propio) return undefined;
    const apuntar = (e) => { if ((e.type === 'pagehide' || document.visibilityState === 'hidden') && !dondeAhora.current.sesion) apuntarDonde(dondeAhora.current.tab, window.scrollY, undefined, atleta.id); };
    document.addEventListener('visibilitychange', apuntar);
    window.addEventListener('pagehide', apuntar);
    return () => { document.removeEventListener('visibilitychange', apuntar); window.removeEventListener('pagehide', apuntar); };
  }, []);
  const [videoEnlace, setVideoEnlace] = useState(() => (typeof location !== 'undefined' && !propio ? leerEnlaceVideo(location.hash) : null));
  // Si el coach cambia su servicio (o cierra la comunidad) con la app abierta y la pestaña ya no está, a Hoy; si
  // se abrió la app en #equipo (una notificación), se va ahí en cuanto se sabe que está abierta
  useEffect(() => {
    if (equipo && (inicial.current === 'equipo' || inicial.current.startsWith('equipo/'))) { inicial.current = ''; setTab('equipo'); return; }
    // (055) y en #recetas, en cuanto se sabe que hay recetario del equipo
    if (hayRecetas.datos && inicial.current === 'recetas') { inicial.current = ''; setTab('recetas'); return; }
    if (!comunidad.cargando && !TABS.some(([t]) => t === tab)) setTab('hoy');
  }, [atleta.entrenamiento, atleta.nutricion, equipo, comunidad.cargando, hayRecetas.datos]);
  useEffect(() => {
    if (!equipo || propio) { setNuevasEquipo(0); return undefined; }
    let vivo = true;
    const contar = () => {
      const desde = leerVistoEquipo(api.uid());
      if (!desde) { setNuevasEquipo(0); return; }
      api.novedadesComunidad(desde).then((n) => { if (vivo) setNuevasEquipo(n); }).catch(() => {});
    };
    contar();
    const al = () => { if (document.visibilityState === 'visible') contar(); };
    window.addEventListener('fbe-equipo-visto', contar);
    document.addEventListener('visibilitychange', al);
    return () => { vivo = false; window.removeEventListener('fbe-equipo-visto', contar); document.removeEventListener('visibilitychange', al); };
  }, [equipo, propio, tab]);
  const [sesionId, setSesionId] = useState(null);
  // (2/1/2027) en qué pantalla se está, para apuntar dónde pasan los toques que tardan (rendimiento.js)
  useEffect(() => { enPantalla(sesionId ? 'sesion' : tab); }, [tab, sesionId]);
  // (13/12/2026) para «#sesion» (el widget «Hoy» y la sesión en vivo): si ya hay una sesión abierta, no se cambia
  const sesionAbierta = useRef(null);
  sesionAbierta.current = sesionId;
  dondeAhora.current = { tab, sesion: !!sesionId };
  // (pulido 3.8) al abrir la app salen de la copia del móvil; lo de la base llega enseguida («fbe-copia») y se pone en su sitio
  const consentimientos = useCarga(() => api.consentimientos(), [], { copia: CLAVES_COPIA.consentimientos() });
  // (tanda de diciembre) los accesos rápidos del icono, con «Apuntar mi peso» si lo apunta (consentimiento de salud)
  const pesoEnApp = (consentimientos.datos || []).some((c) => !c.revocado_en && c.tipo === 'datos_salud') && !leerAjustes().ocultar?.peso;
  useEffect(() => {
    if (esApp() && !propio && consentimientos.datos) import('../app-extra.js').then((m) => m.ponerAccesos('atleta', { pestanas: TABS.map(([t]) => t), conPeso: pesoEnApp })).catch(() => {});
  }, [claveTabs, pesoEnApp, propio, !!consentimientos.datos]);
  // Si la app se queda abierta de un día para otro (o se vuelve a ella por la mañana), todo se recalcula con el día nuevo
  const [dia, setDia] = useState(hoyISO);
  useCambioDeDia(setDia);
  // (v0.65) con lo marcado sin conexión encima (una sesión terminada sin cobertura sale terminada); sin red, de la copia del móvil,
  // y lo de la base, en cuanto llega
  const conCola = (p) => programaConCola(p, cola.operaciones());
  const programa = useCarga(() => api.programa(atleta.id).then(conCola), [atleta.id, dia], { copia: CLAVES_COPIA.programa(atleta.id), transformar: conCola });
  // (pulido 4, rendimiento) la app ha arrancado cuando el programa está: de abrir la página a aquí, «arranque»
  // (rendimiento, 18/12/2026) y hasta ver Hoy entero (sin nada cargándose a la vista), una vez
  const arranqueEntero = useRef(false);
  useEffect(() => {
    if (programa.cargando) return;
    hitoArranque();
    if (!arranqueEntero.current) { arranqueEntero.current = true; cuandoQuieta(hitoArranqueEntero); }
  }, [programa.cargando]);
  // (v0.225, 088) a quien le va la carrera por calendario (microciclos y plan de carrera), su móvil le pone al abrir la
  // carrera de esta semana de su plan (también si el coach no abre la app); si pone o mueve algo, se vuelve a leer el programa
  useEffect(() => {
    if (propio || !atleta?.carrera || !diasSemanaValido(atleta.dias_semana) || atleta.entrenamiento === false || atleta.estado === 'baja') return undefined;
    let vivo = true;
    Promise.resolve(api.miCarreraAlDia?.()).then((r) => { if (vivo && r && (r.puestas || r.quitadas || r.movida)) programa.recargar(true); }).catch(() => {});
    return () => { vivo = false; };
  }, [atleta.id, dia]);
  const checkinSemana = useCarga(() => (propio ? Promise.resolve(null) : api.checkin(atleta.id, semanaCheckin(hoyISO()))), [atleta.id, dia], { recuerdo: propio ? null : `checkin-semana:${atleta.id}:${semanaCheckin(dia)}` });
  // (2/1/2027) enviado desde el resumen de la sesión (CheckinCorto.jsx): que Hoy no lo siga dando por pendiente
  useEffect(() => {
    const al = () => checkinSemana.recargar(true);
    window.addEventListener('fbe-checkin', al);
    return () => window.removeEventListener('fbe-checkin', al);
  }, []);
  const noLeidos = useCarga(() => (propio ? Promise.resolve([]) : api.noLeidos(atleta.id).catch(() => [])), [atleta.id, dia], { recuerdo: propio ? null : `no-leidos:${atleta.id}` });
  // v0.48: las tareas del coach que ya tocan (para el número del icono de la app)
  const tareas = useCarga(() => (propio ? Promise.resolve([]) : api.tareas(atleta.id)), [atleta.id, dia, tab], { recuerdo: propio ? null : `tareas-mias:${atleta.id}` });
  useEffect(() => {
    let t = null;
    const al = () => { clearTimeout(t); t = setTimeout(() => tareas.recargar(true), 800); };
    window.addEventListener('fbe-cambio', al);
    return () => { clearTimeout(t); window.removeEventListener('fbe-cambio', al); };
  }, []);
  // v0.48: el acceso directo «Empezar la sesión de hoy» (?accion=sesion): en cuanto está el programa, a la sesión que toca
  const accion = useRef(typeof location !== 'undefined' ? new URLSearchParams(location.search).get('accion') : null);
  // (mejoras nativas) lo mismo desde la app de iPhone, con #empezar: «Empieza mi sesión» (Siri, Atajos) y «Empezar» en el aviso
  const [pideSesion, setPideSesion] = useState(0);
  useEffect(() => {
    if (accion.current !== 'sesion' || !programa.datos) return;
    accion.current = null;
    limpiarDireccion(['accion']);
    const p = programa.datos;
    const sig = p.actual ? queToca(p.sesiones[p.actual.id] || [], p.actual).siguiente : null;
    if (sig && conEntrenamiento(atleta)) setSesionId(sig.id);
  }, [programa.datos, pideSesion]);

  // (v0.65) Tras una visita con conexión, la semana se queda en el móvil (las sesiones que quedan, con «ant.», marcas y
  // recordatorios), sin estorbar a lo que se está pintando; al volver la cobertura, Hoy se pone al día solo
  useEffect(() => {
    if (!programa.datos) return undefined;
    const t = setTimeout(() => { Promise.resolve(api.prepararSinRed?.(programa.datos)).catch(() => {}); }, 3000);
    return () => clearTimeout(t);
  }, [programa.datos]);
  useEffect(() => {
    const vuelve = () => { programa.recargar(true); noLeidos.recargar(true); };
    window.addEventListener('online', vuelve);
    return () => window.removeEventListener('online', vuelve);
  }, []);

  useEffect(() => {
    ponerRuta(`#${tab}`);
  }, [tab]);
  // Pulido 2: cada pestaña recuerda por dónde iba (al volver de otra o al cerrar una sesión); la sesión y el chat, no
  usePosicion(sesionId ? `sesion:${sesionId}` : tab, !sesionId && tab !== 'mensajes');
  // Pulido 3: «atrás» en el móvil cierra la sesión abierta y, si no, vuelve a la primera pestaña (las ventanas se
  // cierran solas antes: atras.js). (Lo que hace cada uno se define más abajo, tras los retornos tempranos)
  const alAtras = useRef({});
  useAtras(!sesionId && tab !== TABS[0]?.[0], () => alAtras.current.inicio?.(), 0);
  useAtras(!!sesionId, () => alAtras.current.sesion?.(), 1);
  // Al tocar una notificación con la app abierta, se va a su pestaña; si llega una, se ponen al día las respuestas
  useEffect(() => {
    // (con una sesión abierta no se sale de ella: la pestaña queda elegida para cuando la cierre)
    const ir = () => {
      const h = location.hash.slice(1);
      if (h === 'empezar') { accion.current = 'sesion'; setPideSesion((n) => n + 1); setTab('hoy'); ponerRuta('#hoy'); return; }
      // (13/12/2026) el widget «Hoy» y la sesión en vivo (fbeequipo://sesion): a la sesión de hoy; si ya hay una abierta, se
      // queda en ella (nunca cambia de sesión ni la cierra)
      if (h === 'sesion') { if (!sesionAbierta.current) { accion.current = 'sesion'; setPideSesion((n) => n + 1); } setTab('hoy'); ponerRuta('#hoy'); return; }
      const v = leerEnlaceVideo(location.hash);
      if (v && !propio) { if (tabsRef.current.some(([t]) => t === 'progreso')) setTab('progreso'); setVideoEnlace(v); noLeidos.recargar(true); return; }
      if (h === 'ajustes' && tabsRef.current.some(([t]) => t === 'perfil')) { pedirVistaPerfil('ajustes'); setTab('perfil'); return; }
      // (manual) el manual se abre sobre la pantalla en la que se está (lo escucha Pantallas): aquí no se cambia nada
      if (rutaManual(h)) return;
      // (protocolos, 24) un enlace directo a un protocolo (del chat o de fuera): a su ficha, y la dirección vuelve a «#protocolos»
      if (h.startsWith('protocolo/') && tabsRef.current.some(([t]) => t === 'protocolos')) { apuntarProtocolo(h.slice(10)); setTab('protocolos'); ponerRuta('#protocolos'); return; }
      // (App Store, 15/12/2026) «Aprende»: a esa guía, ficha o búsqueda, y la dirección vuelve a «#aprende»
      const ap = rutaAprende(h);
      if (ap && tabsRef.current.some(([t]) => t === 'aprende')) { apuntarAprende(ap); setTab('aprende'); ponerRuta('#aprende'); return; }
      if (h === 'travesia') { pedirAbrirTravesia(); setTab('hoy'); ponerRuta('#hoy'); return; }
      // (114) una publicación del equipo: a Equipo, y la dirección vuelve a «#equipo» (así el siguiente enlace también llega)
      if (apuntarIrAPost(location.hash)) { if (tabsRef.current.some(([t]) => t === 'equipo')) setTab('equipo'); ponerRuta('#equipo'); return; }
      if (tabsRef.current.some(([t]) => t === h)) { setTab(h); noLeidos.recargar(true); }
      else if (h.startsWith('hoy/')) setTab('hoy');
      // (13/12/2026) el widget «Menú de hoy» (fbeequipo://ir/comidas/cena): a Comidas (y la app baja hasta esa comida)
      else if (h.startsWith('comidas/') && tabsRef.current.some(([t]) => t === 'comidas')) { setTab('comidas'); ponerRuta('#comidas'); }
    };
    const llega = () => { noLeidos.recargar(true); programa.recargar(true); };
    window.addEventListener('hashchange', ir);
    window.addEventListener('fbe-notificacion', llega);
    return () => { window.removeEventListener('hashchange', ir); window.removeEventListener('fbe-notificacion', llega); };
  }, []);

  if (consentimientos.cargando && !consentimientos.datos) return <div class="app"><div class="contenido"><Siluetas forma="hoy" /></div></div>;
  const activos = (consentimientos.datos || []).filter((c) => !c.revocado_en);
  // El coach en su modo atleta no ve la pantalla de consentimientos: los dejó al crear su ficha
  if (!propio && consentimientos.datos && !activos.some((c) => c.tipo === 'privacidad')) {
    return <Consentimiento alTerminar={() => consentimientos.recargar()} />;
  }
  const salud = activos.some((c) => c.tipo === 'datos_salud');
  const checkinPendiente = salud && checkinSemana.datos && !checkinSemana.datos.checkin && diaDeCheckin();

  // A quien solo lleva la nutrición no se le abren sesiones (una respuesta antigua en una sesión se lee en Mensajes)
  // v0.49: abrir y cerrar la sesión, y cambiar de pestaña, con una transición corta (donde se puede)
  // v0.52: desde la tarjeta de Hoy, su título pasa al de la portada (o al de la sesión, si ya está empezada)
  // (diseño, tanda 19) desde la tarjeta de Hoy viajan el título y el dibujo de la sesión (arte: el .hero-arte de la tarjeta)
  const abrirSesion = (id, titulo = null, arte = null) => {
    if (!conEntrenamiento(atleta)) { setTab('mensajes'); return; }
    medirPantalla('sesion');
    const compartidos = [];
    if (titulo) compartidos.push({ nombre: 'vt-titulo-sesion', desde: titulo, hasta: '.portada-sesion h1, .sesion-vista > .cabecera h1' });
    if (arte) compartidos.push({ nombre: 'vt-arte-sesion', desde: arte, hasta: '.portada-sesion .portada-arte' });
    conTransicion(() => { setSesionId(id); window.scrollTo(0, 0); }, 'abrir', compartidos.length ? compartidos : null);
  };
  // (tacto 244) al volver, además de quedarse donde estaba (ui/posiciones.js), la fila de esa sesión se marca un instante
  const cerrarSesion = () => {
    const id = sesionId;
    conTransicion(() => setSesionId(null), 'cerrar'); programa.recargar(true); noLeidos.recargar(true);
    import('./barra-gestos.jsx').then((m) => m.marcarVuelta(`[data-asoma="sesion:${id}"]`)).catch(() => { /* sin marca */ });
  };
  const irAPestana = (id) => {
    if (id === tab) { subirArriba(); return; }   // tocar la pestaña en la que ya se está: arriba
    const orden = TABS.map(([t]) => t);
    medirPantalla(id);
    conTransicion(() => setTab(id), orden.indexOf(id) < orden.indexOf(tab) ? 'atras' : 'adelante');
  };
  const releer = () => noLeidos.recargar(true);
  alAtras.current = { inicio: () => irAPestana(TABS[0][0]), sesion: cerrarSesion };

  // Los mensajes sueltos del coach cuentan en Mensajes; los de sesiones, check-ins y vídeos, en Hoy
  const mensajesSinLeer = (noLeidos.datos || []).filter((c) => api.esMensaje(c)).length;
  const respuestasSueltas = (noLeidos.datos || []).some((c) => !api.esMensaje(c));
  // El número del icono (v0.48): lo sin leer de tu coach y lo que tienes pendiente (sus tareas y el check-in)
  const pendientesTareas = tareasDelDia(tareas.datos || []).filter((t) => !t.hecha_en).length;
  const insignia = (noLeidos.datos || []).length + pendientesTareas + (checkinPendiente ? 1 : 0);
  const compartido = {
    programa, salud, recargarConsentimientos: () => consentimientos.recargar(true), irA: irAPestana, abrirSesion, checkinSemana,
    noLeidos: noLeidos.datos || [], releer,
  };
  return (
    <>
      <Pantallas {...{ sesionId, pendientesArchivos, propio, compartido, cerrarSesion, releer, salud, tab, dia, TABS, checkinPendiente, respuestasSueltas, mensajesSinLeer, nuevasEquipo, irAPestana, salirModoAtleta, insignia, atletaId: atleta.id }} />
      {/* (mensajes con la app oficial, B62) lo nuevo de tu coach, en un aviso de la app si estás en otra pantalla */}
      {/* (iPhone 1.0.10, F28) el widget «Tu coach» */}
      {!propio && !esPorSuCuenta(atleta) && esApp() && noLeidos.datos && <PiezaChat noLeidos={noLeidos.datos} dia={dia} />}
      {!propio && <AvisoDentro n={mensajesSinLeer} listo={!!noLeidos.datos} en={sesionId ? 'sesion' : tab} ultimo={(noLeidos.datos || []).find((c) => api.esMensaje(c)) || null} alAbrir={() => irAPestana('mensajes')} />}
      {videoEnlace && <VideoEnlazado key={`${videoEnlace.id}@${videoEnlace.t}`} id={videoEnlace.id} t={videoEnlace.t} alCerrar={() => setVideoEnlace(null)} />}
      {/* (v0.56) las novedades de la política, una vez (el coach en su modo atleta, no) */}
      {!propio && <AvisoPrivacidad alTerminar={() => setPrivacidadLista(true)} />}
      {/* (v0.65) y después, las de la app tras actualizarla: en Hoy, nunca en mitad de una sesión */}
      {!propio && privacidadLista && !sesionId && tab === 'hoy' && (verEscena200 ? !bienvenidaAbierta && <Escena200 rol="atleta" alCerrar={cerrarEscena200} /> : <AvisoNovedades uid={api.uid()} rol="atleta" equipo={!esPorSuCuenta(atleta)} />)}
    </>
  );
}

// La pantalla: la sesión abierta o la pestaña elegida con la barra de abajo (aparte, para la píldora de la barra)
function Pantallas({ sesionId, pendientesArchivos, propio, compartido, cerrarSesion, releer, salud, tab, dia, TABS, checkinPendiente, respuestasSueltas, mensajesSinLeer, nuevasEquipo, irAPestana, salirModoAtleta, insignia, atletaId }) {
  // En el móvil la barra tiene cinco huecos: las cuatro de cada día y «Más» con el resto (en pantallas anchas caben todas)
  const estrecha = useEstrecha();
  // (3/12/2026) en el modo atleta del coach, un hueco es para «Entrenador»: con Aprende y Protocolos, los dos van en «Más»
  const reparto = repartirPestanas(TABS, PREFERIDAS_ATLETA, { estrecha, max: propio ? MAX_BARRA - 1 : MAX_BARRA });
  const [verMas, setVerMas] = useState(false);
  // (tacto 243) el buscador único, desde «Más»
  const [buscando, setBuscando] = useState(false);
  // (IA del iPhone, tercera tanda) «Oye Siri, pregunta a FBE Equipo»: abre «Buscar en la app» con la pregunta
  useEffect(() => {
    if (!esApp()) return undefined;
    const al = () => import('../buscar-pedido.js').then((b) => { const q = b.tomarBusquedaApp(); if (q != null) { setVerMas(false); setBuscando({ q }); } }).catch(() => {});
    al();
    window.addEventListener('fbe-buscar-app', al);
    return () => window.removeEventListener('fbe-buscar-app', al);
  }, []);
  useEffect(() => { if (!estrecha) setVerMas(false); }, [estrecha]);   // al ensanchar la pantalla, «Más» deja de existir
  const enMas = (id) => reparto.mas.some(([t]) => t === id);
  const nuevasEnMas = enMas('equipo') && tab !== 'equipo' ? nuevasEquipo : 0;
  const barra = usePildora(sesionId ? null : `${tab}:${reparto.barra.length}:${reparto.mas.length}`);
  // (tacto 224 y 225) la barra, con el dedo: deslizar por ella cambia de pestaña y mantener una pulsada abre sus atajos
  // (su código llega con la app ya abierta)
  const { aviso, api: apiG, atleta: atletaG, backend: backendG } = useApp();
  // (manual) la ruta del manual abierto ({ cap, ficha }) o null, que se abre con #manual, #manual/<capítulo> o
  // #manual/<capítulo>/<ficha> (también al cambiar la dirección: desde Ajustes o el buscador); y si se ve (publicado,
  // el coach en modo atleta o la demo con ?previa=1)
  const [manualRuta, setManualRuta] = useState(() => (typeof location !== 'undefined' ? rutaManual(location.hash) : null));
  useEffect(() => {
    const al = () => { const rm = rutaManual(location.hash); if (rm) setManualRuta(rm); };
    window.addEventListener('hashchange', al);
    return () => window.removeEventListener('hashchange', al);
  }, []);
  const conManual = verManual({ coach: !!propio, demo: backendG?.modo === 'demo', previa: conPrevia(), porSuCuenta: esPorSuCuenta(atletaG) });
  // (1.0.4) app104: la app de iPhone que trae la carrera al reloj (y lo demás de la 1.0.4)
  const quienManual = { app: esApp() && !esAppAndroid(), app104: !!pluginNativo('FbeSalud')?.carreraReloj, propio: esPorSuCuenta(atletaG), entreno: conEntrenamiento(atletaG), comida: conNutricion(atletaG), equipo: TABS.some(([t]) => t === 'equipo') };
  const paraBarra = useRef(null);
  // (tacto 221-223: con ella llega «asomarse», que pide la sesión o el ejercicio que se mantiene pulsado)
  paraBarra.current = { tab, irAPestana, tabs: TABS.map(([t]) => t), mas: reparto.mas, salud, aviso, api: apiG, atleta: atletaG };
  useEffect(() => { document.addEventListener('pointerdown', alBajarElDedo, { passive: true }); return () => document.removeEventListener('pointerdown', alBajarElDedo); }, []);
  useEffect(() => {
    let quitar = null, fuera = false;
    import('./barra-gestos.jsx').then((m) => { if (!fuera) quitar = m.instalarBarra(() => paraBarra.current); }).catch(() => { /* sin gestos: tocar sigue valiendo */ });
    return () => { fuera = true; quitar?.(); };
  }, []);
  // v0.52: «Sesión en curso» (fuera de la sesión, con series hechas y sin terminar): la píldora de arriba
  const enCurso = useEnCurso(atletaId);
  const programa = compartido.programa.datos;
  useEffect(() => { comprobarEnCurso(atletaId, programa); }, [programa]);
  const conActividad = !sesionId && !!estadoActividad(enCurso);
  useMarcaPagina('hay-actividad', conActividad);
  useMarcaPagina('hay-tabs', !sesionId);
  // (belleza A2) la barra de abajo del atleta flota: el hueco del final de cada pantalla y del desplazamiento lo tienen en cuenta
  useMarcaPagina('barra-flota', !sesionId);
  // (belleza C148) el nombre de la pestaña y del selector de apps, el de su app (al salir, el de siempre)
  const { atleta } = useApp();
  const nombreApp = esPorSuCuenta(atleta) ? 'FBE Esencial' : 'FBE Equipo';
  useEffect(() => { document.title = nombreApp; return () => { document.title = 'FBE Equipo'; }; }, [nombreApp]);

  return (
    <div class={`app ${sesionId ? 'en-sesion' : ''} ${conActividad ? 'con-actividad' : ''}`}>
      {conActividad && <ActividadSesion datos={enCurso} alVolver={(id) => compartido.abrirSesion(id)} />}
      <InsigniaApp n={propio ? 0 : insignia} m={propio ? 0 : mensajesSinLeer} />
      <PildoraSubida />
      {!propio && <RecibirCompartido programa={compartido.programa} />}
      {/* (nativas) los vídeos grabados con el iPhone bloqueado */}
      {!propio && esApp() && <VideosBloqueada programa={compartido.programa} />}
      {/* (belleza 777) la sesión y cada pestaña fallan por su cuenta: si no se pueden pintar, lo dicen ellas (con «Reintentar»
          y, en la sesión, «Volver») y la barra de abajo sigue en su sitio */}
      {sesionId ? <main><BandaPendientes pendientes={pendientesArchivos} /><Salvavidas key={sesionId} donde="sesion" entera={(reintentar) => <PantallaRota reintentar={reintentar} alVolver={cerrarSesion} />}><Petardo donde="sesion" /><Sesion id={sesionId} alCerrar={cerrarSesion} alLeer={releer} salud={salud} programa={programa} /></Salvavidas></main> : (
        <>
          <main key={`${tab}:${dia}`} class="vista" data-tirar={TIRAR.includes(tab) ? '' : undefined}>
            <BandaPendientes pendientes={pendientesArchivos} />
            {propio && <BandaModoAtleta />}
            <Salvavidas donde={`pantalla:${tab}`} entera={(reintentar) => <PantallaRota reintentar={reintentar} />}>
            <Petardo donde={`pantalla:${tab}`} />
            {tab === 'hoy' && <Hoy {...compartido} />}
            {tab === 'semana' && <Semana {...compartido} />}
            {tab === 'comidas' && <Comidas {...compartido} />}
            {tab === 'recetas' && <Recetas />}
            {tab === 'aprende' && <Aprende />}
            {tab === 'protocolos' && <Protocolos salud={salud} pestanas={TABS.map(([t]) => t)} irA={irAPestana} />}
            {tab === 'checkin' && <Checkin {...compartido} />}
            {tab === 'progreso' && <Progreso {...compartido} />}
            {tab === 'mensajes' && <Mensajes {...compartido} />}
            {tab === 'equipo' && <Equipo {...compartido} />}
            {tab === 'perfil' && <Perfil {...compartido} />}
            </Salvavidas>
          </main>
          <nav class="tabs tabs-flota" aria-label="Secciones">
            <div ref={barra} class={`tabs-in ${reparto.barra.filter(([t]) => t !== 'perfil').length >= 7 ? 'tabs-muchas' : ''}`}>
              <span class="tabs-pildora" aria-hidden="true" />
              {/* (análisis 8/12, 17) en el ordenador, la barra es el menú de la izquierda y lleva arriba la marca (como el del coach) */}
              <Marca nombre={nombreApp} />
              {reparto.barra.map(([id, texto, icono]) => (
                <button key={id} data-tab={id} class={`tab ${id === 'perfil' ? 'tab-perfil' : ''}`} aria-current={tab === id ? 'page' : undefined} onPointerDown={() => PANTALLA[id]?.precargar()} onClick={() => irAPestana(id)}>
                  <span class={`tab-ico ${(id === 'checkin' && checkinPendiente) || (id === 'hoy' && respuestasSueltas) ? 'punto' : ''}`}>
                    <Icono n={icono} class={`ico-${icono}`} />{id === 'mensajes' && <Insignia n={mensajesSinLeer} etiqueta={`${mensajesSinLeer} mensajes sin leer`} />}
                    {id === 'equipo' && tab !== 'equipo' && <Insignia n={nuevasEquipo} etiqueta={`${nuevasEquipo} ${nuevasEquipo === 1 ? 'publicación nueva' : 'publicaciones nuevas'} en el equipo`} />}
                  </span>
                  {texto}
                </button>
              ))}
              {reparto.mas.length > 0 && (
                <BotonMas activa={enMas(tab)} abierta={verMas} n={nuevasEnMas} punto={enMas('checkin') && checkinPendiente}
                  etiqueta={`${nuevasEnMas} ${nuevasEnMas === 1 ? 'publicación nueva' : 'publicaciones nuevas'} en el equipo`} alAbrir={() => setVerMas(true)} />
              )}
              {propio && (
                <button class="tab" onClick={() => salirModoAtleta()}>
                  <span class="tab-ico"><Icono n="atletas" /></span>Entrenador
                </button>
              )}
            </div>
          </nav>
          {verMas && reparto.mas.length > 0 && (
            <HojaMas pestanas={reparto.mas} actual={tab} alCerrar={() => setVerMas(false)} alElegir={(id) => { setVerMas(false); irAPestana(id); }}
              alBuscar={() => { setVerMas(false); setBuscando(true); }}
              alManual={conManual ? () => { setVerMas(false); setManualRuta({ cap: null, ficha: null }); } : null}
              detalles={{ comidas: 'Tu menú de la semana y tus recetas', recetas: 'Recetas para todos, con sus cantidades y sus pasos', aprende: 'Guías por grupo muscular y la técnica de cada ejercicio', protocolos: 'Sueño, luz, estrés y más: hábitos con evidencia', checkin: 'Tu repaso de la semana, en un minuto', equipo: 'El muro de los atletas de FBE', perfil: 'Tu cuenta y los ajustes de este móvil' }}
              valores={{
                checkin: checkinPendiente ? <span class="chip aviso">Pendiente</span> : null,
                equipo: nuevasEnMas ? <span class="chip morado num">{nuevasEnMas > 99 ? '99+' : nuevasEnMas} {nuevasEnMas === 1 ? 'nueva' : 'nuevas'}</span> : null,
              }} />
          )}
          {buscando && <BuscadorTodo key={buscando?.q || "buscar"} pregunta={buscando?.q || null} secciones={TABS} irA={irAPestana} abrirSesion={compartido.abrirSesion} alCerrar={() => setBuscando(false)} leerRecetas={() => recetarioEquipo({ backend: backendG }, atletaId)}
            manual={conManual ? quienManual : null} />}
          {conManual && manualRuta && <HojaManual ruta={manualRuta} q={quienManual} irA={irAPestana} alCerrar={() => { setManualRuta(null); if (/^#manual/.test(location.hash)) history.replaceState(null, '', `#${tab}`); }} />}
        </>
      )}
    </div>
  );
}

// El número en el icono de la app (donde se puede): se pone al día con lo que hay
// (mensajes, F29) o solo los mensajes, si lo eliges en Notificaciones
function InsigniaApp({ n, m = 0 }) {
  useEffect(() => { ponerInsignia(leerAjustes().insigniaMensajes ? m : n); }, [n, m]);
  return null;
}

// Arriba en el modo atleta del coach: qué es y cómo programarse o volver
function BandaModoAtleta() {
  const { atleta, salirModoAtleta } = useApp();
  return (
    <div class="banda-modo-atleta" role="note">
      <span><Icono n="hoy" /> Modo atleta</span>
      <span class="fila">
        <button class="btn btn-peq" onClick={() => salirModoAtleta({ atletaId: atleta.id, pestana: 'programa' })}><Icono n="editar" /> Programarlo</button>
        <button class="btn btn-peq" onClick={() => salirModoAtleta()} title="Volver a la vista de entrenador">Salir</button>
      </span>
    </div>
  );
}

function Consentimiento({ alTerminar }) {
  const { api, salir, atleta } = useApp();
  const [privacidad, setPrivacidad] = useState(false);
  const [salud, setSalud] = useState(false);
  const [error, setError] = useState(null);
  async function aceptar(e) {
    e.preventDefault();
    if (!privacidad) { setError('Para usar la app tienes que aceptar la política de privacidad.'); return; }
    try { await api.darConsentimientos(['privacidad', ...(salud ? ['datos_salud'] : [])]); alTerminar(); } catch (err) { setError(err.message); }
  }
  return (
    <div class="app"><div class="acceso"><form class="acceso-caja" onSubmit={aceptar}>
      <Marca nombre={esPorSuCuenta(atleta) ? 'FBE Esencial' : undefined} />
      <h1>Antes de empezar</h1>
      <TextoPrivacidad />
      {error && <div class="error" role="alert">{error}</div>}
      <label class="casilla"><input type="checkbox" checked={privacidad} onChange={(e) => setPrivacidad(e.currentTarget.checked)} /><span>He leído y acepto la política de privacidad.</span></label>
      <label class="casilla"><input type="checkbox" checked={salud} onChange={(e) => setSalud(e.currentTarget.checked)} /><span>{TEXTO_CONSENTIMIENTO_SALUD}</span></label>
      <button class="btn btn-primario btn-grande">Continuar</button>
      <button type="button" class="btn-texto" onClick={salir}><Icono n="salir" /> Cerrar sesión</button>
    </form></div></div>
  );
}
