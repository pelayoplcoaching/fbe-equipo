import { render } from 'preact';
// (v0.211) antes que nada: los trozos con estilos propios los piden al cargarse
import { estilosPendientes } from './ui/estilos-trozo.js';
import './color.css';
import './sistema.css';
import './estilos.css';
import './diseno.css';
import './pulido.css';
// (salud 1) pronto en la cascada: sus reglas comunes no obligan a dejar en el común las de cada pantalla que van detrás
import './salud.css';
// (avisos 1) igual: la hoja de Notificaciones, la tarjeta de Hoy y «Tus avisos»
import './notificaciones.css';
import './imagenes.css';
import './personal.css';
import './perfil.css';
import './equipo-belleza.css';
import './comunidad-viva.css';
import './estrecho.css';
import './recetario-equipo.css';
import './guias.css';
import './productos.css';
import './youtube.css';
import './carrera.css';
import './panel-hoy.css';
import './tiempo.css';
import './viaje.css';
import './travesia.css';
import './sonido.css';
import './apuntes.css';
import './bloque-nuevo.css';
import './bloques-coach.css';
import './gimnasios.css';
import './visual.css';
import './revision.css';
import './atletas-lista.css';
import './belleza.css';
import './radar.css';
import './progreso-visual.css';
import './progreso-visual-2.css';
import './registro-actividad.css';
import './belleza-a.css';
import './belleza-b.css';
import './belleza-c.css';
import './alta.css';
import './rutinas.css';
import './esencial-arte.css';
import './ayuda.css';
import './cerca.css';
import './vida.css';
import './espera.css';
import './traer-pesos.css';
import './bloques-esencial.css';
import './mayores.css';
import './dos-esencial.css';
import './revision-grupo.css';
import './que-funciona.css';
import './preparar-fecha.css';
import './tension.css';
import './panel-esencial.css';
import './comida.css';
import './nutricion-motor.css';
import './pruebas.css';
import './dolor.css';
import './como-llegas.css';
import './constancia.css';
import './ambas-a.css';
import './ambas-b.css';
import './ambas-c.css';
import './ambas-d.css';
import './ambas-e.css';
import './ambas-f.css';
import './ambas-g.css';
import './ambas-h.css';
import './ambas-i.css';
import './ambas-j.css';
import './tacto-a.css';
import './tacto-b.css';
import './vista-a.css';
import './vista-b.css';
import './vista-c.css';
import './momentos.css';
import './inicio.css';
import './puerta.css';
import './primera.css';
import './serie.css';
import './dia.css';
import './mano.css';
import './avisos.css';
// (113) la comunidad a tu medida: al final (antes de la capa de color), para que sus reglas vayan con su trozo
import './comunidad-medida.css';
import './protocolos.css';
// (5/12/2026) la belleza por capítulos del libro: antes de la capa de color, con sus reglas en el trozo de cada pantalla
import './capitulos.css';
// (belleza nativa, 12/12/2026) lo nuevo de la app de iPhone en la web: el pulso, Traer de Salud, la comida y la alarma
import './nativa-belleza.css';
// (manual de la app, 14/12/2026) el manual: el indice, los capitulos y sus fichas (clases man-*, en su trozo)
import './manual.css';
// (tu lado, 12/12/2026) la belleza de los paneles del entrenador: revisar y programar (todo con .app.coach: va con sus estilos)
import './coach-revisar.css';
import './coach-programar.css';
// (sesión bella, 12/12/2026) la belleza de las sesiones de entrenamiento del atleta, en tres tandas (la tercera, el descanso) (todo con html.sbella: va con el trozo de la sesión)
import './sesion-bella-a.css';
import './sesion-bella-b.css';
import './sesion-bella-c.css';
import './hoy-bello.css';
// (17/12/2026) FBE Esencial: que el atleta sepa siempre qué hace y por qué
import './explica.css';
import './seguimiento.css';
import './color-capa.css';
// (19/12/2026) el análisis automático de los vídeos y el encuadre en la cámara (clases aa-)
import './analisis-auto.css';
// (19/12/2026) la comunidad, tanda del 19/12: detras de todo y con :not(#n) en cada regla, para que vaya con el trozo de Equipo
import './comunidad-1219.css';
// (20/12/2026) los mensajes con la app oficial: la belleza del chat y del aviso dentro de la app (detras de todo: sin empates)
import './mensajes-a.css';
import './maquinas.css';
import './material.css';
import { App } from './ui/App.jsx';
import { configurarRecuerdosGuardados, precargarRecuerdos } from './ui/comunes.jsx';
import { aplicarTema } from './ui/ajustes.js';
import { instalarPulido } from './ui/pulido.js';
import { instalarLlegada } from './ui/llegada.js';
import { instalarPastilla } from './ui/pastilla.js';
import { instalarTacto } from './ui/tacto.js';
import { instalarPantalla } from './ui/pantalla.js';
import { instalarBelleza } from './ui/belleza.js';
import { instalarLigero } from './ui/ligero.js';
import { estilosApp } from './ui/estilos-app.js';
import { avanzarPortada } from './ui/portada.js';
import { adelantarBienvenida } from './ui/adelanto.js';
import { aullarSiToca } from './ui/aullido.js';

// (belleza 364, v0.288) la barra de la portada avanza por tramos de verdad: aquí, el código de la app ya ha llegado
avanzarPortada(0.45);
// (v0.305) el aullido del lobo, si toca (la primera vez del día): en cuanto acaba de dibujarse, y la portada lo espera
aullarSiToca();
aplicarTema();
// (belleza 361, v0.288) los estilos ya no frenan el primer pintado (web/arranque.js): lo que mira o mide la página se
// instala cuando están puestos, y siempre antes de montar la app (que también los espera, abajo)
estilosApp().then(() => {
  instalarPulido();
  instalarLlegada();
  instalarPastilla();
  instalarTacto();
  instalarPantalla();
  instalarBelleza();
  instalarLigero();
});
import { crearApi } from './datos/api.js';
import { cargarListaImagenes } from './logica/imagenes.js';
import { crearCola } from './datos/cola.js';
import { instalarRegistro } from './registro-errores.js';
import { instalarRendimiento, enviarRendimiento, faseArranque } from './rendimiento.js';

/* global __DEMO__, __APP_VERSION__ */
// Android/Chrome avisa de que la app se puede instalar: se guarda para ofrecer el botón «Instalar»
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__fbeInstalar = e; });

async function arrancar() {
  // (rendimiento, 18/12/2026) el código ya está cargado y en marcha: lo que va del icono hasta aquí (Cuenta → Cómo va la app)
  faseArranque('codigo');
  // (v0.207) la lista de las ilustraciones, en su propio trozo: se pide ya, a la vez que lo demás, y se espera antes de pintar
  const listaImagenes = cargarListaImagenes().catch(() => {});
  // (belleza 363, v0.288) y, con ella, el fondo de la bienvenida de esta hora: mientras se ve la portada
  listaImagenes.then(() => { adelantarBienvenida(); });
  const cfg = window.FBE_CONFIG || {};
  const conSupabase = !__DEMO__ && cfg.supabaseUrl && cfg.supabaseAnonKey && !new URLSearchParams(location.search).has('demo');
  let backend;
  if (conSupabase) {
    const { crearBackendSupabase } = await import('./datos/backend-supabase.js');
    backend = crearBackendSupabase({ url: cfg.supabaseUrl, anonKey: cfg.supabaseAnonKey });
  } else {
    const [{ crearBackendMemoria }, { semillaDemo }] = await Promise.all([import('./datos/backend-memoria.js'), import('./datos/semilla-demo.js')]);
    // (FBE Esencial) ?demo=esencial: la demo de quien va por su cuenta, con su propia copia en el almacenamiento
    const esencial = new URLSearchParams(location.search).get('demo') === 'esencial';
    backend = crearBackendMemoria({ semilla: () => semillaDemo(undefined, { esencial }), ...(esencial ? { clave: 'fbe-demo-esencial-v2' } : {}) });
    if (esencial) backend.variante = 'esencial';
    // (solo en la demo, para las pruebas: lo que haría el coach desde el SQL Editor, como pasar un vídeo a otro atleta)
    globalThis.__fbeDemo = backend;
    // (y mandar ya lo medido en este dispositivo: en la demo no se manda solo)
    globalThis.__fbeRendimiento = enviarRendimiento;
  }
  // (belleza 389 y 390, v0.290) sin cobertura, o si se ha pedido «Abrir sin conexión» en la portada, no se espera a renovar la
  // sesión: se entra con lo guardado en el móvil (y la dirección vuelve a ser la de siempre)
  const pedidoSinRed = new URLSearchParams(location.search).has('sinred');
  if (pedidoSinRed) { try { const u = new URL(location.href); u.searchParams.delete('sinred'); history.replaceState(history.state, '', u); } catch { /* se queda en la dirección */ } }
  await backend.iniciar({ sinEspera: pedidoSinRed || navigator.onLine === false });
  faseArranque('sesion');
  avanzarPortada(0.65);
  const api = crearApi(backend);
  // (rendimiento, 18/12/2026) lo que el atleta ya vio hoy en este móvil, a la memoria antes de pintar: al volver a abrir la app,
  // Hoy sale entero al momento y se pone al día por detrás (ui/recuerdos-guardados.js). En la demo, solo si se pide
  // (localStorage «fbe-recuerdos-demo» = 1), para que las pruebas que recargan la página vean siempre lo último
  const recuerdosDemo = (() => { try { return localStorage.getItem('fbe-recuerdos-demo') === '1'; } catch { return false; } })();
  configurarRecuerdosGuardados({ version: String(__APP_VERSION__), permitido: conSupabase || recuerdosDemo });
  const precarga = precargarRecuerdos(api.uid?.()).catch(() => 0);
  // (en la demo, para las pruebas: cuántas cosas se han traído)
  if (!conSupabase) precarga.then((n) => { globalThis.__fbeRecuerdosTraidos = n; });
  // Los errores que se escapen se apuntan en la base (Cuenta → Errores de la app); en la demo, no
  instalarRegistro((d) => api.registrarError(d), String(__APP_VERSION__));
  // (pulido 4) y cómo va la app en este dispositivo (Cuenta → Cómo va la app); en la demo solo se manda al abrir esa pantalla
  instalarRendimiento((fila) => api.apuntarRendimiento(fila), String(__APP_VERSION__), { automatico: backend.modo !== 'demo' });
  const cola = crearCola(api, { mas: (op) => import('./datos/api-ajustes.js').then((m) => m.deLaCola(backend, op)) });
  // (pulido 3.9) lo apuntado sin conexión se ve encima de lo que diga la base hasta que se envía
  api.usarCola(() => cola.operaciones());
  // (belleza 361, v0.288) nada se monta sin sus estilos
  await estilosApp();
  // (152) la página del invitado: con el enlace de una semana (?invitado=…), sin cuenta y sin la app (ui/VistaInvitado.jsx)
  const tokenInvitado = (() => { try { const t = new URLSearchParams(location.search).get('invitado'); return t && /^[0-9a-f]{64}$/.test(t) ? t : null; } catch { return null; } })();
  if (tokenInvitado) {
    const { VistaInvitado } = await import('./ui/VistaInvitado.jsx');
    await estilosPendientes();
    render(<VistaInvitado api={api} backend={backend} token={tokenInvitado} />, document.getElementById('app'));
    import('./ui/portada.js').then((m) => m.quitarPortada()).catch(() => {});
    return;
  }
  // (color, mejora 20) «Paleta»: solo en la demo (?demo&paleta), para revisar el color de un vistazo
  if (!conSupabase && new URLSearchParams(location.search).has('paleta')) {
    const { PaletaDemo } = await import('./ui/PaletaDemo.jsx');
    render(<PaletaDemo />, document.getElementById('app'));
    import('./ui/portada.js').then((m) => m.quitarPortada()).catch(() => {});
    return;
  }
  await listaImagenes;
  // (si el móvil tarda en leerlo, no se le espera más de 300 ms: se pinta como siempre)
  await Promise.race([precarga, new Promise((ok) => { setTimeout(ok, 300); })]);
  // (tacto 220) tras «Actualizar», a la altura a la que se estaba
  try { if (sessionStorage.getItem('fbe-vuelta')) import('./ui/actualizar-suave.js').then((m) => m.volver()).catch(() => {}); } catch { /* sin almacenamiento */ }
  render(<App backend={backend} api={api} cola={cola} />, document.getElementById('app'));
  // (sonido, tanda 2) el audio de la app, listo con el primer toque (sin sonar nada)
  import('./ui/sonido.js').then((m) => m.prepararAlTocar()).catch(() => {});

  // (v0.65) en localhost solo si se pide (localStorage «fbe-sw-local» = 1): para probar «abrir sin cobertura» con la app empaquetada
  const swLocal = location.hostname === 'localhost' && (() => { try { return localStorage.getItem('fbe-sw-local') === '1'; } catch { return false; } })();
  // (Android, rama app-android) dentro de la app no hace falta: la web ya va dentro y la pone al día la tienda. En Android la
  // app se sirve desde https://localhost y, sin esto, se apuntaría (y guardaría una copia vieja de la web tras actualizar)
  const enLaApp = (() => { try { return !!globalThis.Capacitor?.isNativePlatform?.(); } catch { return false; } })();
  if (!__DEMO__ && !enLaApp && 'serviceWorker' in navigator && (location.protocol === 'https:' || swLocal)) {
    // Versiones nuevas (v0.19): la nueva se instala en segundo plano y espera. Al abrir la app de cero ya se carga
    // la última (la página va primero a la red), así que la que espera se activa sin más. Con la app abierta (lo
    // normal en el móvil: días sin cerrarla), se comprueba al volver a ella y cada media hora, y se ofrece
    // «Actualizar» (AvisoVersion, en App.jsx).
    // (pulido 3.7) el código de la demo no va en la instalación: si esto es la demo, se le pide que lo guarde ahora
    if (!conSupabase) navigator.serviceWorker.ready.then((reg) => reg.active?.postMessage('guardar-demo')).catch(() => {});
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      const ofrecer = (sw) => { window.__fbeVersionNueva = sw; window.dispatchEvent(new CustomEvent('fbe-version', { detail: sw })); };
      const vigilar = (sw) => sw?.addEventListener('statechange', () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) ofrecer(sw); });
      if (reg.waiting && navigator.serviceWorker.controller) reg.waiting.postMessage('activar');
      vigilar(reg.installing);
      reg.addEventListener('updatefound', () => vigilar(reg.installing));
      const comprobar = () => { reg.update().catch(() => {}); };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') comprobar(); });
      setInterval(comprobar, 30 * 60 * 1000);
    }).catch(() => {});
    // Solo se recarga si lo ha pedido la persona («Actualizar»); el primer arranque también cambia de control
    let recargando = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (recargando || !window.__fbeActualizando) return;
      recargando = true;
      location.reload();
    });
    // Lo que manda el service worker: «abrir» (se tocó una notificación con la app ya abierta) o «notificacion»
    // (ha llegado una con la app a la vista)
    navigator.serviceWorker.addEventListener('message', (e) => {
      const d = e.data || {};
      if (d.tipo === 'abrir' && typeof d.url === 'string') {
        const h = new URL(d.url, location.href).hash;
        // (v0.55) también «#mensajes/<atleta>»: la conversación de esa notificación; (v0.57) y «#videos/<vídeo>@<segundos>»
        if ((/^#[a-z]+(\/[0-9a-f-]{36})?$/.test(h) || /^#hoy\/[a-z_]{2,20}$/.test(h) || /^#videos\/[0-9a-f-]{36}(@[0-9]{1,4}(\.[0-9])?)?$/.test(h)) && h !== location.hash) location.hash = h;
        else window.dispatchEvent(new Event('fbe-notificacion'));
      }
      if (d.tipo === 'notificacion') window.dispatchEvent(new Event('fbe-notificacion'));
    });
  }
}

arrancar().catch((e) => {
  // (belleza 392, v0.290) si la app no puede arrancar, la portada lo dice (con el lobo y «Volver a cargar») en vez de una
  // página en blanco; si la portada ya no está, el texto de siempre
  const detalle = document.querySelector('#portada .portada-detalle');
  if (detalle) { detalle.textContent = String(e?.message || e).slice(0, 300); document.documentElement.setAttribute('data-fallo', ''); return; }
  document.getElementById('portada')?.remove(); document.getElementById('tc-portada')?.remove(); document.documentElement.classList.remove('hay-portada');
  document.getElementById('app').innerHTML = `<div style="padding:24px;font-family:system-ui">No se ha podido iniciar la app: ${String(e.message || e).replace(/</g, '&lt;')}</div>`;
});
