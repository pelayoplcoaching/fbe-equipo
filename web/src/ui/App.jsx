import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { olvidarTextosVoz } from './chat/voz-textos.js';
import { Ilustracion } from './Ilustraciones.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { esPorSuCuenta, soloEnLaWeb, AVISO_SOLO_WEB } from '../logica/esencial.js';
import { apuntarApp, appDe, olvidarPortada, caeLaNoche } from './app-movil.js';
import { apuntarQuien, olvidarQuien } from './quien-entro.js';
import { olvidarDonde } from './donde.js';
import { LOBO_CAJA, loboD } from './lobo-trazo.js';
import { borrarTodoEnCurso } from './en-curso.js';
import { borrarBorradores } from '../logica/mensajes.js';
import { salidaDe, borrarSalida } from '../datos/salida.js';
import { borrarCacheChat, reabrirCacheChat, cacheChat } from '../datos/cacheChat.js';
import { copia } from '../datos/copia.js';
import { olvidarAnalisis } from './tecnica/capas.js';
import { olvidarTiras } from './tecnica/Tira.jsx';
import { podarEntendidos, olvidarEntendidos } from './tecnica/entendidos.js';
import { borrarCompartido } from './Compartido.jsx';
import { borrarPendientes } from '../datos/pendientes.js';
const almacenLocal = () => { try { return window.localStorage; } catch { return null; } };
import { Ctx, Cargando, Icono, olvidarRecuerdos, Salvavidas, Petardo } from './comunes.jsx';
import { recargarPorTrozo, reintentarCarga } from './recarga-trozo.js';
import { vibrar } from './hapticos.js';
import { aligerarFotos } from './fotos-ligeras.js';
import { Acceso, Vincular, NuevaPassword, SegundoPaso, olvidarEnlace, invitacionDelEnlace, guardarCodigoMio, CLAVE_ALGUNA_VEZ } from './Acceso.jsx';
import { AtletaApp } from './atleta/AtletaApp.jsx';
import { quitarPortada } from './portada.js';
import { desactivarPush, desactivarPushLocal, sincronizarPush } from '../datos/push.js';
import { fichaCambiada } from '../logica/nivel.js';
import { CLAVES_COPIA } from '../logica/sin-red.js';
import { rendimientoDe, sinArranque } from '../rendimiento.js';
import { quitarInsignia } from './insignia-app.js';
import { estilosPendientes } from './estilos-trozo.js';
import { esApp, esAppAndroid, olvidarWidgetsApp, pluginNativo } from './nativo.js';

// (pulido 10) La app del coach (el panel, la ficha, el editor del programa, el motor…: una cuarta parte del código) va
// en su propio trozo: quien entra como atleta no la espera ni la procesa al abrir. El service worker la guarda con
// lo demás (por detrás), así que también abre sin conexión. En el dispositivo de un coach se empieza a pedir nada más arrancar
// (a la vez que se abre su sesión), para que no se note.
const CLAVE_ROL = 'fbe-ultimo-rol';
let CoachCargada = null;
let pidiendoCoach = null;
// (v0.209, estilos a dieta) Sus estilos van aparte (scripts/css-coach.mjs; index.html dice cuál es): se piden a la vez que
// su código y la app no se pinta hasta tenerlos (sin ellos, unos segundos sin estilo). Detrás de los comunes, como iban.
// En la demo de un solo archivo no hay: van con los demás.
let pidiendoEstilo = null;
function estiloCoach() {
  if (pidiendoEstilo) return pidiendoEstilo;
  const href = typeof document !== 'undefined' && document.querySelector('meta[name="fbe-coach-css"]')?.getAttribute('content');
  if (!href || document.querySelector('link[data-coach-css]')) return (pidiendoEstilo = Promise.resolve());
  pidiendoEstilo = new Promise((listo, mal) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href; l.dataset.coachCss = '';
    l.onload = () => listo();
    l.onerror = () => { l.remove(); pidiendoEstilo = null; mal(new Error(`Loading chunk ${href} failed (los estilos de la app del coach)`)); };
    const comun = document.querySelector('link[rel="stylesheet"][href^="app.css"]');
    if (comun) comun.after(l); else document.head.appendChild(l);
  });
  return pidiendoEstilo;
}
const cargarCoach = () => {
  pidiendoCoach ||= Promise.all([import('./coach/CoachApp.jsx'), estiloCoach()]).then(([m]) => estilosPendientes().then(() => { CoachCargada = m.CoachApp; return CoachCargada; })).catch((e) => { pidiendoCoach = null; throw e; });
  return pidiendoCoach;
};
try { if (localStorage.getItem(CLAVE_ROL) === 'coach') cargarCoach().catch(() => {}); } catch { /* */ }
function CoachApp() {
  const [C, setC] = useState(() => CoachCargada);
  const [error, setError] = useState(null);
  const pedir = () => { setError(null); cargarCoach().then((x) => setC(() => x)).catch((e) => { if (!recargarPorTrozo(e)) setError(e); }); };
  useEffect(() => {
    try { localStorage.setItem(CLAVE_ROL, 'coach'); } catch { /* */ }
    if (!C) pedir();
  }, []);
  if (C) return <C />;
  if (error) {
    return (
      <div class="acceso"><div class="acceso-caja pila">
        <div class="error" role="alert">No se ha podido cargar la app. Comprueba la conexión y vuelve a intentarlo.</div>
        <button class="btn" onClick={() => reintentarCarga(error, pedir)}>Reintentar</button>
      </div></div>
    );
  }
  return <div class="acceso"><Cargando /></div>;
}

const CLAVE_ACTIVACION = 'fbe-activacion-pendiente';
export function guardarActivacionPendiente(datos) { try { localStorage.setItem(CLAVE_ACTIVACION, JSON.stringify(datos)); } catch { /* */ } }
export function leerActivacionPendiente() { try { return JSON.parse(localStorage.getItem(CLAVE_ACTIVACION) || 'null'); } catch { return null; } }
function borrarActivacionPendiente() { try { localStorage.removeItem(CLAVE_ACTIVACION); } catch { /* */ } }
// Modo atleta del coach (v0.37): si lo dejó abierto, la app vuelve a él (en este dispositivo)
const CLAVE_MODO_ATLETA = 'fbe-modo-atleta';
const leerModoAtleta = () => { try { return localStorage.getItem(CLAVE_MODO_ATLETA) === '1'; } catch { return false; } };
const guardarModoAtleta = (v) => { try { if (v) localStorage.setItem(CLAVE_MODO_ATLETA, '1'); else localStorage.removeItem(CLAVE_MODO_ATLETA); } catch { /* */ } };

// (belleza 783, v0.302) lo que dura un aviso con botón («Deshacer», «Quitar»…): su filo de abajo lo va contando (avisos.css)
export const TOAST_ACCION_MS = 6000;
export function App({ backend, api, cola }) {
  const [estado, setEstado] = useState({ fase: 'cargando' });
  const [toast, setToast] = useState(null);
  const [pendientes, setPendientes] = useState(cola.pendientes());
  const [enLinea, setEnLinea] = useState(typeof navigator === 'undefined' ? true : navigator.onLine !== false);
  const ultimoUid = useRef(undefined);
  const [modoAtleta, setModoAtleta] = useState(leerModoAtleta);
  const [pedidoCoach, setPedidoCoach] = useState(null); // al volver del modo atleta: abrir algo en la vista de coach

  // accion: { texto, fn } añade un botón al aviso (p. ej. «Deshacer»)
  // (pulido 6) un aviso de error, además, se nota en la mano
  const aviso = (texto, tipo = 'ok', accion = null) => { if (tipo === 'error') vibrar('error'); setToast({ texto, tipo, accion, id: Date.now() }); };
  // (pulido 3.10) al acabar su tiempo baja y sale por abajo (clase «saliendo»), no desaparece de golpe
  const [toastFuera, setToastFuera] = useState(false);
  useEffect(() => {
    if (!toast) return undefined;
    setToastFuera(false);
    const ms = toast.accion ? TOAST_ACCION_MS : toast.tipo === 'error' || toast.tipo === 'record' ? 5000 : 2800;
    const t = setTimeout(() => setToastFuera(true), ms);
    const t2 = setTimeout(() => setToast(null), ms + 180);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, [toast]);

  // (mensajes con la app oficial, F31) en el navegador, los «Recuérdamelo» que ya han llegado, con «Ver el mensaje» (en la app
  // los avisa el móvil). Solo se carga lo suyo si hay alguno guardado
  useEffect(() => {
    const mirar = () => {
      let hay = false;
      try { hay = (localStorage.getItem('fbe-recordar-chat') || '[]') !== '[]'; } catch { /* */ }
      if (!hay || document.visibilityState !== 'visible') return;
      import('./recordar-chat.js').then((m) => {
        const v = m.recordatoriosVencidos();
        if (v.length) aviso(v[v.length - 1].texto, 'ok', { texto: 'Ver el mensaje', fn: () => m.irAlMensaje(v[v.length - 1].url, v[v.length - 1].m) });
      }).catch(() => {});
    };
    const t = setInterval(mirar, 30000);
    const t0 = setTimeout(mirar, 4000);
    document.addEventListener('visibilitychange', mirar);
    return () => { clearInterval(t); clearTimeout(t0); document.removeEventListener('visibilitychange', mirar); };
  }, []);

  // Decide qué pantalla toca según la sesión. Serializado: los avisos de Auth y las recargas pueden llegar a la vez.
  const cadena = useRef(Promise.resolve());
  function resolver(forzar = false) {
    cadena.current = cadena.current.then(() => resolverYa(forzar)).catch(() => {});
    return cadena.current;
  }
  async function resolverYa(forzar) {
    const s = backend.auth.sesion();
    const uid = s?.user.id || null;
    if (!forzar && uid === ultimoUid.current) return;
    ultimoUid.current = uid;
    // (pulido 4) lo que se mide en este dispositivo es de la cuenta que lo usa: con otra, se empieza de cero
    rendimientoDe(uid);
    if (!s) sinArranque();   // (entrar con la contraseña no es «lo que tarda en abrir»)
    if (!s) {
      // Sin sesión, este móvil no debe seguir recibiendo las notificaciones de nadie
      if (backend.modo === 'supabase') desactivarPushLocal();
      // (v0.54, revisión) Ni guardar lo de nadie: los borradores de los mensajes y la sesión en curso se van también
      // cuando la sesión se acaba sin «Salir» (caduca, se cierra en otro sitio, se cambia la contraseña)
      // (v0.55) y lo que quedaba en la bandeja de salida del chat
      borrarTodoEnCurso(); borrarBorradores(almacenLocal()); borrarSalida(api); borrarCacheChat().catch(() => {}); olvidarAnalisis(); olvidarTiras(); try { window.dispatchEvent(new Event('fbe-voz-olvidar')); } catch { /* */ } olvidarTextosVoz(); olvidarEntendidos(); borrarCompartido(); borrarPendientes(); backend.reiniciarChats?.();
      setEstado({ fase: 'fuera' });
      return;
    }
    // (revisión) con una cuenta dentro, la copia del chat vuelve a funcionar (y se limpia lo caducado)
    reabrirCacheChat(); cacheChat().purgar(uid).catch(() => {});
    // (v0.65) y la copia de la semana (lo caducado y las sesiones de más)
    copia().podar().catch(() => {});
    // (v0.59) los «Entendido» de otros días ya no valen
    podarEntendidos();
    // (alta, 19) en este móvil ya ha entrado alguien: «Activa tu cuenta» deja de salir arriba
    // (belleza 479, v0.295) y si es la primera vez que se entra en este móvil con la app ya instalada, se dice una vez («Ya
    // está en tu móvil»: lo enseña la app del atleta al abrir)
    try { if (localStorage.getItem(CLAVE_ALGUNA_VEZ) !== '1' && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone)) localStorage.setItem('fbe-instalada-nueva', '1'); } catch { /* */ }
    try { localStorage.setItem(CLAVE_ALGUNA_VEZ, '1'); } catch { /* */ }
    if (backend.auth.enRecuperacion?.()) { setEstado({ fase: 'nueva-password' }); return; }
    try {
      // Con la verificación en dos pasos activada, primero el código
      const nivel = await backend.auth.mfa?.nivel?.().catch(() => undefined); // undefined = no se ha podido saber
      if (nivel && nivel.siguiente === 'aal2' && nivel.actual !== 'aal2') { setEstado({ fase: 'mfa' }); return; }
      const perfil = await api.perfil();
      if (perfil?.rol === 'coach') {
        borrarActivacionPendiente();
        // Si no se ha podido comprobar el segundo paso, no se entra a ciegas (vería el panel vacío): se pide reintentar
        if (perfil.exige_2fa && nivel === undefined && backend.auth.mfa) { setEstado({ fase: 'error', error: new Error('no se ha podido comprobar la verificación en dos pasos. Revisa la conexión y vuelve a intentarlo') }); return; }
        // La base exige el segundo paso pero ya no hay ningún dispositivo: solo se arregla desde Supabase
        if (perfil.exige_2fa && nivel && nivel.actual !== 'aal2') { setEstado({ fase: 'sin-2fa', perfil }); return; }
        // Con dispositivos verificados, la base debe exigirlos siempre (por si se activó antes de la v0.3)
        if (nivel?.actual === 'aal2' && !perfil.exige_2fa) api.exigirDosPasos(true).catch(() => {});
        // Su propia ficha de atleta, si la tiene (modo atleta)
        const propio = await api.miAtleta().catch(() => null);
        setEstado({ fase: 'coach', perfil, propio });
        // (v0.55) lo que quedó en la bandeja de salida del chat (sin cobertura), en cuanto se pueda
        setTimeout(() => salidaDe(api)?.vaciar(), 1500);
        return;
      }
      let atleta = await api.miAtleta();
      const pendiente = leerActivacionPendiente();
      let codigoFallido = false;
      if (!atleta && pendiente?.codigo) {
        // (alta, 4) antes de canjearlo, por qué no valdría (097): así se le dice exactamente qué pasa. Sin la 097, a ciegas.
        const est = await api.estadoInvitacion(pendiente.codigo).catch(() => null);
        if (est && est.estado !== 'valido') { codigoFallido = est; borrarActivacionPendiente(); }
        else {
          const id = await api.canjearCodigo(pendiente.codigo).catch(() => null);
          if (id) atleta = await api.miAtleta();
          else { codigoFallido = true; borrarActivacionPendiente(); }
        }
      }
      if (atleta) {
        const enlace = invitacionDelEnlace();
        if (enlace?.codigo && enlace.codigo !== pendiente?.codigo && esPorSuCuenta(atleta)) guardarCodigoMio(enlace.codigo);
        olvidarEnlace();
      }
      if (atleta && pendiente) {
        const tipos = [...(pendiente.privacidad ? ['privacidad'] : []), ...(pendiente.salud ? ['datos_salud'] : [])];
        const dados = await api.consentimientos();
        const faltan = tipos.filter((t) => !dados.some((d) => d.tipo === t && !d.revocado_en));
        if (faltan.length) await api.darConsentimientos(faltan);
        borrarActivacionPendiente();
      }
      setEstado(atleta ? { fase: 'atleta', perfil, atleta } : { fase: 'vincular', perfil, codigoFallido });
      if (atleta) setTimeout(() => salidaDe(api)?.vaciar(), 1500);
    } catch (e) {
      setEstado({ fase: 'error', error: e });
    }
  }

  useEffect(() => {
    // (alta) sin sesión, las pantallas de entrada (su trozo) se piden ya, mientras arranca lo demás
    if (!backend.auth.sesion()) Acceso.precargar?.();
    resolver(true);
    const quitar = backend.auth.alCambiar(() => resolver());
    const quitarCola = cola.alCambiar(setPendientes);
    // Si el servidor rechaza algo que estaba guardado en el móvil, se avisa (no se pierde en silencio)
    const quitarRechazo = cola.alRechazo((op, e) => setToast({
      texto: op.tipo === 'serie' ? `No se ha podido guardar la serie ${op.datos.numero}: ${e?.message || 'error del servidor'}` : `No se ha podido guardar un cambio: ${e?.message || 'error del servidor'}`,
      tipo: 'error', id: Date.now(),
    }));
    // Red de seguridad: un error que ninguna pantalla ha recogido (un botón de borrar sin conexión, por ejemplo)
    // se enseña en un aviso en lugar de perderse en silencio
    const sinRecoger = (e) => {
      const m = e.reason?.message || String(e.reason || '');
      if (!m || e.reason?.name === 'AbortError') return;
      setToast({ texto: e.reason?.sinConexion ? 'Sin conexión: no se ha podido hacer. Prueba de nuevo cuando vuelva.' : `No se ha podido hacer: ${m}`, tipo: 'error', id: Date.now() });
    };
    window.addEventListener('unhandledrejection', sinRecoger);
    // (v0.65) si no se pudo abrir la cuenta por falta de cobertura (sin copia en el móvil), se vuelve a probar sola al volver
    const on = () => { setEnLinea(true); if (fase.current === 'error') resolver(true); }, off = () => setEnLinea(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { quitar(); quitarCola(); quitarRechazo(); window.removeEventListener('unhandledrejection', sinRecoger); window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  const fase = useRef(estado.fase);
  fase.current = estado.fase;
  // (pulido 3.8) Al abrir la app, tu perfil y tu ficha salen de la copia del móvil sin esperar a la base; lo que diga la
  // base llega enseguida («fbe-copia») y se pone aquí en su sitio. Si lo que llega no cuadra con lo que se enseñó (otra
  // cuenta, otro papel, ya sin ficha), se vuelve a resolver la entrada entera.
  const frescos = useRef({});
  const ponerFrescos = useRef(() => {});
  ponerFrescos.current = () => {
    const { perfil: pf, atleta: at } = frescos.current;
    frescos.current = {};
    if (estado.fase !== 'atleta' && estado.fase !== 'coach') return;
    const mia0 = estado.fase === 'atleta' ? estado.atleta : estado.propio;
    const otroPerfil = pf !== undefined && !!estado.perfil && (!pf || pf.id !== estado.perfil.id || pf.rol !== estado.perfil.rol);
    const otraFicha = at !== undefined && estado.fase === 'atleta' && (!at || at.id !== mia0?.id);
    if (otroPerfil || otraFicha) { resolver(true); return; }
    setEstado((e) => {
      if (e.fase !== 'atleta' && e.fase !== 'coach') return e;
      let s = e;
      if (pf && s.perfil && pf.id === s.perfil.id && pf.rol === s.perfil.rol && JSON.stringify(pf) !== JSON.stringify(s.perfil)) s = { ...s, perfil: pf };
      const mia = s.fase === 'atleta' ? s.atleta : s.propio;
      if (at && mia && at.id === mia.id && fichaCambiada(mia, at)) s = s.fase === 'atleta' ? { ...s, atleta: { ...mia, ...at } } : { ...s, propio: { ...mia, ...at } };
      return s;
    });
  };
  useEffect(() => {
    const al = (e) => {
      const { clave, datos } = e.detail || {};
      if (clave === CLAVES_COPIA.perfil()) frescos.current.perfil = datos ?? null;
      else if (clave === CLAVES_COPIA.atleta()) frescos.current.atleta = datos ?? null;
      else return;
      if (fase.current === 'atleta' || fase.current === 'coach') ponerFrescos.current();
    };
    window.addEventListener('fbe-copia', al);
    return () => window.removeEventListener('fbe-copia', al);
  }, []);
  // (si lo de la base llegó antes de que la app terminara de entrar, se pone al entrar)
  useEffect(() => { if ((estado.fase === 'atleta' || estado.fase === 'coach') && Object.keys(frescos.current).length) ponerFrescos.current(); }, [estado.fase]);
  // El coach en modo atleta (v0.37): la app de atleta con su propia ficha
  const enModoAtleta = estado.fase === 'coach' && modoAtleta && !!estado.propio;
  // La cola solo envía lo del atleta con la sesión abierta
  // (app de iPhone, 10/12/2026) con una cuenta de FBE Esencial, la app de iPhone solo enseña un aviso: ni su ficha, ni Salud, ni avisos
  const conCompras = !!pluginNativo('FbeApp')?.comprasProductos;
  const soloWeb = estado.fase === 'atleta' && soloEnLaWeb(estado.atleta, esApp(), conCompras, esAppAndroid());
  // (FBE Esencial en el App Store) quien va por su cuenta en la app que trae la compra: al entrar, lo que este iPhone tiene
  // pagado va al servidor (por si un aviso de Apple no llegó) y, mientras está abierta, las renovaciones; si cambia algo de
  // su ficha (alta, nivel, baja), se vuelve a leer
  const conApple = conCompras && estado.fase === 'atleta' && esPorSuCuenta(estado.atleta);
  useEffect(() => {
    if (!conApple) return;
    import('./esencial-compra.js').then((m) => {
      const releer = () => api.miAtleta().then((a) => { if (a) setEstado((e) => (e.fase === 'atleta' && e.atleta?.id === a.id && fichaCambiada(e.atleta, a) ? { ...e, atleta: { ...e.atleta, ...a } } : e)); }).catch(() => {});
      m.sincronizar(backend).then((r) => { if (r?.acceso || r?.ok === false) releer(); }).catch(() => {});
      m.escucharCompras(backend, releer);
    }).catch(() => {});
  }, [conApple, estado.atleta?.id]);
  const atletaId = soloWeb ? null : estado.fase === 'atleta' ? estado.atleta?.id : enModoAtleta ? estado.propio.id : null;
  useEffect(() => { cola.fijarAtleta(atletaId); }, [atletaId]);
  // Con la sesión dentro, si este móvil tiene las notificaciones activadas, la base se queda con su suscripción al día
  const dentro = !soloWeb && (estado.fase === 'atleta' || estado.fase === 'coach');
  useEffect(() => { if (dentro) sincronizarPush(api, backend.modo); }, [dentro, ultimoUid.current]);
  // v0.54: la última conexión («últ. vez hoy a las 18:42»), como mucho una vez por minuto mientras la app está a la
  // vista. Con «Mostrar cuándo estoy en línea» apagado, la base no la guarda (presencia_marcar no escribe nada).
  useEffect(() => {
    if (!dentro) return undefined;
    const latir = () => { if (document.visibilityState === 'visible') Promise.resolve(api.marcarPresencia()).catch(() => {}); };
    latir();
    const t = setInterval(latir, 60000);
    document.addEventListener('visibilitychange', latir);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', latir); };
  }, [dentro, ultimoUid.current]);
  // La ficha del atleta (servicio, estado…) la cambia el coach: se vuelve a leer al volver a la app y cada media
  // hora, para que, por ejemplo, la nutrición aparezca o desaparezca sin tener que cerrar la app (v0.22)
  useEffect(() => {
    if (!atletaId) return undefined;
    const releer = async () => {
      if (document.visibilityState !== 'visible') return;
      const nueva = await api.miAtleta().catch(() => null);
      if (!nueva || nueva.id !== atletaId) return;
      setEstado((e) => {
        if (e.fase === 'atleta' && e.atleta?.id === nueva.id) return fichaCambiada(e.atleta, nueva) ? { ...e, atleta: { ...e.atleta, ...nueva } } : e;
        // El coach en modo atleta: su propia ficha
        if (e.fase === 'coach' && e.propio?.id === nueva.id) return fichaCambiada(e.propio, nueva) ? { ...e, propio: { ...e.propio, ...nueva } } : e;
        return e;
      });
    };
    document.addEventListener('visibilitychange', releer);
    const t = setInterval(releer, 30 * 60 * 1000);
    return () => { document.removeEventListener('visibilitychange', releer); clearInterval(t); };
  }, [atletaId]);

  // (app de iPhone) Salud sin atajos: si está conectada en este móvil, se manda al entrar y al volver a la app (como
  // mucho, cada 2 horas; ui/salud-nativa.js, pedido aparte y solo en la app)
  useEffect(() => {
    if (!atletaId || backend.modo === 'demo' || !esApp()) return undefined;
    const mandar = () => { if (document.visibilityState === 'visible') import('./salud-nativa.js').then((m) => m.sincronizarSiToca(api, atletaId)).catch(() => {}); };
    // (nativas 7) el token de la tarjeta de hoy en la pantalla bloqueada, al día (si está puesto)
    import('./nativas-app.js').then((m) => m.alAbrirVivo(api, atletaId)).catch(() => {});
    // (salud 11) y el peso que apunta, también en Salud
    const peso = (e) => { if (e.detail?.atletaId === atletaId) import('./salud-nativa.js').then((m) => m.pesoASalud(atletaId, e.detail.fecha, e.detail.kg)).catch(() => {}); };
    mandar();
    document.addEventListener('visibilitychange', mandar);
    addEventListener('fbe-peso', peso);
    return () => { document.removeEventListener('visibilitychange', mandar); removeEventListener('fbe-peso', peso); };
  }, [atletaId]);

  // (avisos 57) al abrir la pantalla a la que lleva un aviso, se va de la pantalla bloqueada (ui/quitar-avisos.js, aparte)
  useEffect(() => {
    if (!dentro) return undefined;
    const limpiar = () => {
      if (document.visibilityState !== 'visible' || !/^#(mensajes|semana|checkin|equipo|revisar|progreso|videos|atletas)\b/.test(location.hash)) return;
      import('./quitar-avisos.js').then((m) => m.quitarAvisos(m.destinoQueLimpia(location.hash))).catch(() => {});
    };
    limpiar();
    addEventListener('hashchange', limpiar);
    document.addEventListener('visibilitychange', limpiar);
    return () => { removeEventListener('hashchange', limpiar); document.removeEventListener('visibilitychange', limpiar); };
  }, [dentro]);

  const ctx = {
    api, backend, cola, aviso, enLinea, pendientes,
    modo: backend.modo,
    perfil: estado.perfil, atleta: estado.atleta, codigoFallido: estado.codigoFallido,
    recargar: () => resolver(true),
    // Tras cambiar la foto o el nombre: el perfil nuevo, sin recargar toda la cuenta
    fijarPerfil: (p) => setEstado((e) => ({ ...e, perfil: p })),
    // (1.0.5) tras algo que cambia su ficha (empezar o dejar su plan de carrera): su ficha, otra vez
    releerAtleta: () => api.miAtleta().then((a) => a && setEstado((e) => (e.fase === 'atleta' && e.atleta?.id === a.id ? { ...e, atleta: { ...e.atleta, ...a } } : e))).catch(() => {}),
    // Al cerrar sesión, este móvil deja de recibir las notificaciones de esa cuenta
    // (v0.54) y los borradores de los mensajes de este móvil
    salir: async () => { caeLaNoche(); if (backend.modo === 'supabase') await desactivarPush(api); olvidarWidgetsApp(); quitarInsignia(); olvidarPortada(); olvidarQuien(); olvidarDonde(); borrarTodoEnCurso(); borrarBorradores(almacenLocal()); borrarSalida(api); borrarCacheChat().catch(() => {}); olvidarAnalisis(); olvidarTiras(); try { window.dispatchEvent(new Event('fbe-voz-olvidar')); } catch { /* */ } olvidarTextosVoz(); olvidarEntendidos(); borrarCompartido(); borrarPendientes(); olvidarRecuerdos(); backend.reiniciarChats?.(); await backend.auth.salir(); resolver(true); },
    reiniciarDemo: () => { backend.reiniciar?.(); olvidarRecuerdos(); ultimoUid.current = undefined; resolver(true); },
    // Modo atleta del coach (v0.37)
    propioCoach: estado.fase === 'coach' ? estado.propio || null : null,
    entrarModoAtleta: (propio = null) => {
      if (propio) setEstado((e) => ({ ...e, propio }));
      setModoAtleta(true); guardarModoAtleta(true); window.scrollTo(0, 0);
    },
    salirModoAtleta: (pedido = null) => { setPedidoCoach(pedido); setModoAtleta(false); guardarModoAtleta(false); },
    pedidoCoach, consumirPedidoCoach: () => setPedidoCoach(null),
  };
  // Dentro del modo atleta, para la app de atleta: su ficha es «el atleta» y propio = true
  const ctxAtleta = enModoAtleta ? { ...ctx, atleta: estado.propio, propio: true } : ctx;

  useEffect(() => { if (estado.fase === 'atleta') { try { localStorage.setItem(CLAVE_ROL, 'atleta'); } catch { /* */ } } }, [estado.fase]);
  // (belleza 357 y 362, v0.288) qué app es en este móvil, para que la próxima vez la portada y el nombre al instalarla sean los suyos
  useEffect(() => {
    if (estado.fase !== 'atleta' && estado.fase !== 'coach') return;
    if (soloWeb) return;  // (app de iPhone) con una cuenta de FBE Esencial la app no se viste de FBE Esencial ni lo recuerda
    apuntarApp(appDe(estado.fase === 'atleta' && esPorSuCuenta(estado.atleta)), { recordar: backend.modo !== 'demo' });
    // (belleza 455 y 464, v0.294) y quién ha entrado (su email y su nombre de pila), por si la sesión se acaba sin «Cerrar sesión»
    if (backend.modo !== 'demo') apuntarQuien(backend.auth.sesion()?.user.email, estado.perfil?.nombre);
  }, [estado.fase, estado.atleta?.id]);
  // (pulido 2.1) Las fotos de perfil que aún van enteras se aligeran una vez, en segundo plano (el coach, las de todos;
  // un atleta, la suya). Sin la migración 047 no hace nada. Si aligera alguna, el perfil propio se vuelve a leer
  useEffect(() => {
    if (estado.fase !== 'atleta' && estado.fase !== 'coach') return undefined;
    const t = setTimeout(() => {
      aligerarFotos(api).then(async (n) => { if (n) { const p = await api.perfil().catch(() => null); if (p) setEstado((e) => (e.perfil?.id === p.id ? { ...e, perfil: p } : e)); } }).catch(() => {});
    }, 4000);
    return () => clearTimeout(t);
  }, [estado.fase, ultimoUid.current]);
  // La portada de arranque se va cuando hay algo que enseñar: el acceso enseguida; la cuenta, con sus datos
  useEffect(() => {
    if (estado.fase !== 'cargando') quitarPortada({ esperarDatos: estado.fase === 'atleta' || estado.fase === 'coach' });
  }, [estado.fase]);

  let vista;
  if (estado.fase === 'cargando') vista = <div class="acceso"><Cargando /></div>;
  else if (estado.fase === 'fuera') vista = <Acceso />;
  else if (estado.fase === 'vincular') vista = <Vincular />;
  else if (estado.fase === 'nueva-password') vista = <NuevaPassword />;
  else if (estado.fase === 'mfa') vista = <SegundoPaso />;
  else if (estado.fase === 'sin-2fa') vista = (
    <div class="acceso"><div class="acceso-caja pila">
      <h1 class="peq">Falta tu dispositivo de verificación</h1>
      <p class="secundario">Tu cuenta de coach exige la verificación en dos pasos, pero no tiene ningún dispositivo. Para volver a entrar, quita la exigencia desde el SQL Editor de Supabase (está en el README, «Si pierdes el móvil de la verificación en dos pasos») y actívala de nuevo desde Cuenta.</p>
      <button class="btn" onClick={ctx.salir}>Cerrar sesión</button>
    </div></div>
  );
  else if (estado.fase === 'coach') vista = enModoAtleta ? <Ctx.Provider value={ctxAtleta}><AtletaApp key="modo-atleta" /></Ctx.Provider> : <CoachApp />;
  else if (soloWeb) vista = (
    <div class="acceso"><div class="acceso-caja pila" data-solo-web="">
      <h1 class="peq">{AVISO_SOLO_WEB.titulo}</h1>
      <p class="secundario">{AVISO_SOLO_WEB.texto}</p>
      <p class="mini terciario">{AVISO_SOLO_WEB.nota}</p>
      <button class="btn" onClick={ctx.salir}>Cerrar sesión</button>
    </div></div>
  );
  else if (estado.fase === 'atleta') vista = <AtletaApp />;
  else vista = (
    <div class="acceso"><div class="acceso-caja acceso-paso">
      {/* (diseño, tanda 18) una pantalla de paso también es de la casa: su escena y un título, además del aviso */}
      {/* (imágenes, bloque T) sin conexión, la antena apagada en su colina; si no se puede cargar (sin red, lo normal aquí
          salvo que el móvil la guarde), el dibujo de siempre */}
      {estado.error?.sinConexion
        ? <Imagen id="sin-conexion" clase="paso-foto" tamanos="(min-width: 700px) 440px, 90vw" prioridad alternativa={<Ilustracion n="sinred" clase="paso-ilu" />} />
        : <Imagen id="estado-error" clase="paso-foto" tamanos="(min-width: 700px) 440px, 90vw" alternativa={<Ilustracion n="fallo" clase="paso-ilu" />} />}
      <h1 class="peq">{estado.error?.sinConexion ? 'Sin conexión' : 'No hemos podido abrir tu cuenta'}</h1>
      {estado.error?.sinConexion
        ? <div class="nota nota-sin-red" role="status"><Icono n="sinred" /> Sin conexión. Tu cuenta se abrirá en cuanto vuelva la cobertura.</div>
        : <div class="error" role="alert">No se ha podido cargar tu cuenta: {estado.error?.message}</div>}
      <button class="btn" onClick={() => resolver(true)}>Reintentar</button>
      <button class="btn-texto" onClick={ctx.salir}>Cerrar sesión</button>
    </div></div>
  );

  return (
    <Ctx.Provider value={ctx}>
      {/* (belleza 780) si la app entera no se puede pintar, «Algo ha fallado», con dos salidas (antes, la pantalla en blanco) */}
      <Salvavidas donde="app" alFallar={() => quitarPortada()} entera={(reintentar) => (
        <main><div class="acceso"><div class="acceso-caja acceso-paso">
          <Imagen id="estado-error" clase="paso-foto" tamanos="(min-width: 700px) 440px, 90vw" alternativa={<Ilustracion n="fallo" clase="paso-ilu" />} />
          <h1 class="peq">Algo ha fallado</h1>
          <div class="error" role="alert">Esta pantalla no se ha podido pintar. No has hecho nada mal.</div>
          <button class="btn" onClick={reintentar}>Reintentar</button>
          <button class="btn-texto" onClick={() => { try { location.reload(); } catch { /* */ } }}>Volver a cargar</button>
        </div></div></main>
      )}>
        <Petardo donde="app" />
        {estado.fase === 'coach' || (estado.fase === 'atleta' && !soloWeb) ? vista : <main>{vista}</main>}
      </Salvavidas>
      {/* (belleza 193) con el nombre de su app (antes decía siempre «FBE Equipo») */}
      <AvisoVersion nombre={estado.fase === 'atleta' && esPorSuCuenta(estado.atleta) ? 'FBE Esencial' : 'FBE Equipo'} />
      {toast && <div class={`toast ${toast.tipo === 'error' || toast.tipo === 'record' ? toast.tipo : ''}${toastFuera ? ' saliendo' : ''}${toast.accion ? ' av-cuenta' : ''}`} style={toast.accion ? { '--av-ms': `${TOAST_ACCION_MS}ms` } : undefined} role="status" key={toast.id}>{toast.tipo === 'record' && <Icono n="trofeo" />}{toast.tipo === 'error' && <Icono n="alerta" />}{toast.tipo !== 'record' && toast.tipo !== 'error' && <Icono n="hecho" />}{toast.texto}
        {toast.accion && <button class="toast-accion" onClick={() => { const a = toast.accion; setToast(null); a.fn(); }}>{toast.accion.texto}</button>}</div>}
    </Ctx.Provider>
  );
}

// Versión nueva publicada (v0.19): con la app abierta, el service worker la descarga en segundo plano y aquí se
// ofrece «Actualizar»; al tocarlo, la nueva toma el control y la página se recarga (lo pendiente sin conexión
// sigue guardado en el móvil). Al abrir la app de cero ya arranca con la última versión, sin aviso.
function AvisoVersion({ nombre = 'FBE Equipo' }) {
  const [nueva, setNueva] = useState(() => (typeof window !== 'undefined' && window.__fbeVersionNueva) || null);
  const [actualizando, setActualizando] = useState(false);
  useEffect(() => {
    const llega = (e) => setNueva(e.detail || window.__fbeVersionNueva || null);
    window.addEventListener('fbe-version', llega);
    return () => window.removeEventListener('fbe-version', llega);
  }, []);
  if (!nueva) return null;
  // (belleza 193) con su ilustración (unas zapatillas nuevas en su caja), en un círculo a la izquierda; sin ella, el lobo
  const conImg = hayImagen('estado-version-nueva');
  const lobo = <svg class="aviso-version-lobo" viewBox={LOBO_CAJA} aria-hidden="true"><path fill-rule="evenodd" d={loboD()} /></svg>;
  return (
    <div class={`aviso-version${conImg ? ' amb-con-img' : ''}`} role="status">
      {conImg ? <Imagen id="estado-version-nueva" clase="amb-aviso-img" tamanos="36px" alternativa={lobo} /> : lobo}
      <span>Hay una versión nueva de {nombre}.</span>
      <button class="btn btn-peq btn-primario" disabled={actualizando} onClick={() => {
        setActualizando(true);
        window.__fbeActualizando = true;
        // (tacto 220) sin pantallazo: la pantalla se funde con la noche de la portada antes de recargar
        import('./actualizar-suave.js').then((m) => m.cubrir()).catch(() => {}).then(() => {
          try { nueva.postMessage('activar'); } catch { location.reload(); }
          // Por si el navegador no avisa del cambio: recargar igualmente
          setTimeout(() => location.reload(), 4000);
        });
      }}>{actualizando ? 'Actualizando…' : 'Actualizar'}</button>
      {!actualizando && <button class="btn btn-icono plano aviso-version-cerrar" aria-label="Ahora no" onClick={() => setNueva(null)}><Icono n="cerrar" /></button>}
    </div>
  );
}

// Banda de estado: sin conexión o con series pendientes de enviar
// (v0.65) sin conexión, una línea tranquila (no un error): lo de la pantalla sale del móvil y lo que apuntes se guarda
export function BandaConexion() {
  const { enLinea, pendientes } = useAppCtx();
  // (belleza 393, v0.290) con red pero sin llegar al servidor (lo avisa datos/api.js al tirar de la copia)
  const [sinServidor, setSinServidor] = useState(false);
  useEffect(() => {
    const oir = (e) => setSinServidor(!!e.detail?.caido);
    window.addEventListener('fbe-servidor', oir);
    return () => window.removeEventListener('fbe-servidor', oir);
  }, []);
  if (enLinea && sinServidor && !pendientes) return <div class="banda-conexion sin-red" role="status"><Icono n="sinred" /><span>No llegamos al servidor. Puedes seguir con lo guardado en este móvil.</span></div>;
  if (enLinea && !pendientes) return null;
  return (
    <div class={`banda-conexion ${enLinea ? '' : 'sin-red'}`} role="status">
      <Icono n="sinred" />
      {!enLinea
        ? <span>Sin conexión · se guardará al volver{pendientes ? <span class="banda-cuenta">{` · ${pendientes} pendiente${pendientes > 1 ? 's' : ''}`}</span> : ''}</span>
        : `Enviando ${pendientes} registro${pendientes > 1 ? 's' : ''} guardado${pendientes > 1 ? 's' : ''} sin conexión…`}
    </div>
  );
}

function useAppCtx() { return useContext(Ctx); }

export function BandaDemo() {
  const { modo, salir, reiniciarDemo } = useAppCtx();
  const [confirmar, setConfirmar] = useState(false);
  if (modo !== 'demo') return null;
  return (
    <div class="banda-demo">
      <span>Demo: lo que hagas se queda en este navegador.</span>
      <span class="fila">
        {confirmar
          ? <><button class="btn btn-peq" onClick={() => setConfirmar(false)}>No</button><button class="btn btn-peq btn-primario" onClick={reiniciarDemo}>Sí, reiniciar</button></>
          : <><button class="btn btn-peq" onClick={() => setConfirmar(true)}>Reiniciar</button><button class="btn btn-peq" onClick={salir}>Cambiar de cuenta</button></>}
      </span>
    </div>
  );
}
