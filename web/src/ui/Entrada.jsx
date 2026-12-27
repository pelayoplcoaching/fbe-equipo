// (alta, v0.239) Las pantallas de entrada, en su propio trozo (Acceso.jsx las carga al hacer falta): entrar, activar la
// cuenta con el código de la invitación, recuperar la contraseña, vincular el código si falló y el segundo paso del coach.
// «Activa tu cuenta»: con el enlace de la invitación, el código ya va puesto; si el email ya tiene cuenta, «Entrar» o «He
// olvidado mi contraseña» (el código se aplica al entrar); si hay que confirmar el email, «Revisa tu correo» con «Reenviar
// el enlace»; y, para FBE Esencial, por qué hace falta el consentimiento de salud.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, Marca, Icono, Hoja } from './comunes.jsx';
import { vibrar } from './hapticos.js';
import { nombreDePila } from '../logica/bienvenida.js';
import { CampoPuerta, DiezPuntos, Casillas, Reenviar, DibujoCorreo, PersonaDemo, BarraPasos, useTiembla } from './Puerta.jsx';
import { quienEntro } from './quien-entro.js';
import { formaDelCodigo } from './entrada-codigo.js';
import { guardarActivacionPendiente, leerActivacionPendiente } from './App.jsx';
import { conComprasApple, compraAbiertaAhora } from './esencial-compra.js';
import { perezoso } from './perezoso.jsx';
import { TEXTO_CONSENTIMIENTO_SALUD } from '../legal-version.js';
import { Imagen, hayImagen } from './Imagen.jsx';
import { useMarcaPagina } from './marca-pagina.js';
import { useBarraDeNoche } from './barra-color.js';
import { CieloHora } from './Cielo.jsx';
import { CORREO_CONTACTO, SIN_CUENTA_ANDROID } from '../logica/esencial.js';
import { invitacionDelEnlace, CLAVE_ALGUNA_VEZ, TextoPrivacidad } from './Acceso.jsx';
import { pluginNativo, esApp, esAppAndroid } from './nativo.js';
import { leerLlegada, llegadaPendiente, resumenPlan } from '../logica/esencial-llegada.js';
import { pidePlan, URL_ESENCIAL } from '../logica/plan-navegador.js';
// (FBE Esencial en el App Store) la pantalla de los planes, en su trozo (solo la app de iPhone con la compra de Apple)
const PlanesEsencial = perezoso(() => import('./EsencialCompra.jsx'), 'PlanesEsencial', { mientras: null });
// (La llegada a FBE Esencial, 16/12/2026) la portada, las cuatro preguntas y «Tu plan está listo», en su trozo
const PortadaEsencial = perezoso(() => import('./EsencialLlegada.jsx'), 'PortadaEsencial', { mientras: null });
const PreguntasLlegada = perezoso(() => import('./EsencialLlegada.jsx'), 'PreguntasLlegada', { mientras: null });
const PlanListo = perezoso(() => import('./EsencialLlegada.jsx'), 'PlanListo', { mientras: null });
// (en un navegador automático, las pruebas piden la llegada en la demo con «fbe-probar-llegada»: fuera de la demo no hace falta)
const probarLlegada = () => { try { return !!navigator.webdriver && localStorage.getItem('fbe-probar-llegada') === '1'; } catch { return false; } };
// (Entrar con Apple, 16/12/2026) el nombre que da Apple la primera vez: se guarda hasta que hay sesión y se pone en su perfil
// (de él sale el nombre de su ficha al comprar)
const CLAVE_NOMBRE_APPLE = 'fbe-nombre-apple';
const conEntrarApple = () => !!pluginNativo('FbeApp')?.entrarConApple;
// ¿En este iPhone se puede empezar con FBE Esencial sin código? (la app trae la compra y ya está abierta: desde el 3/1; en
// TestFlight y para el revisor de Apple, siempre)
function useEsencialApple(activo = true) {
  const [si, setSi] = useState(false);
  useEffect(() => { if (activo && conComprasApple()) compraAbiertaAhora().then(setSi).catch(() => {}); }, [activo]);
  return si;
}

const algunaVez = () => { try { return localStorage.getItem(CLAVE_ALGUNA_VEZ) === '1'; } catch { return true; } };

// (alta, 10) Al volver del enlace del correo con un error («#error_code=otp_expired…»), una frase llana en lugar de nada
function errorDelEnlace() {
  try {
    const h = new URLSearchParams(String(location.hash || '').replace(/^#/, ''));
    const codigo = h.get('error_code') || (h.get('error') ? 'otro' : null);
    if (!codigo) return null;
    history.replaceState(history.state, '', location.pathname + location.search);
    return codigo === 'otp_expired'
      ? 'El enlace del correo ha caducado o ya se usó. Si aún no habías confirmado tu cuenta, actívala otra vez y te llegará otro; si ya la confirmaste, entra con tu email y tu contraseña.'
      : 'No se ha podido abrir el enlace del correo. Entra con tu email y tu contraseña o pide otro enlace.';
  } catch { return null; }
}


// (alta, 5) La contraseña, con el ojo para verla y el aviso de las mayúsculas activadas
// (belleza 454, 457, 458 y 460; v0.294) con su candado delante y la etiqueta que sube al escribir; el ojo se cierra y se
// abre al tocarlo; el aviso de las mayúsculas, en pastilla; si la contraseña no es, el campo tiembla una vez (sin borrar
// lo escrito); y, al crear una, el requisito se va marcando con sus diez puntos.
export function CampoClave({ id, etiqueta, valor, alCambiar, nueva = false, ayuda = null, fallo = 0, enfocar = false }) {
  const [ver, setVer] = useState(false);
  const [tocado, setTocado] = useState(false);
  const [mayus, setMayus] = useState(false);
  const mirar = (e) => { try { setMayus(!!e.getModifierState?.('CapsLock')); } catch { /* */ } };
  const marco = useTiembla(fallo);
  const campo = useRef(null);
  // (455) con el email ya puesto, el cursor va a la contraseña; y, si no es, vuelve a ella con lo escrito seleccionado
  useEffect(() => { if (enfocar) { try { campo.current?.focus({ preventScroll: true }); } catch { /* */ } } }, []);
  useEffect(() => { if (fallo) { try { campo.current?.focus({ preventScroll: true }); campo.current?.select(); } catch { /* */ } } }, [fallo]);
  const describe = [mayus ? `${id}-mayus` : null, ayuda ? `${id}-ayuda` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div class="campo pta-campo">
      <span class="alta-clave pta-marco" ref={marco} data-lleno={valor ? '' : undefined}>
        <span class="pta-ico" aria-hidden="true"><Icono n="candado" /></span>
        <input id={id} ref={campo} class="entrada pta-entrada" type={ver ? 'text' : 'password'} autoComplete={nueva ? 'new-password' : 'current-password'} required minLength={nueva ? 10 : undefined}
          autoCapitalize="none" spellcheck={false} value={valor} onInput={(e) => alCambiar(e.currentTarget.value)} onKeyDown={mirar} onKeyUp={mirar} onBlur={() => setMayus(false)}
          aria-describedby={describe} />
        <label for={id} class="pta-etq">{etiqueta}</label>
        <button type="button" class={`alta-ojo pta-ojo${tocado ? ' pta-ojo-vivo' : ''}`} aria-controls={id} aria-pressed={ver ? 'true' : 'false'} aria-label={ver ? 'Ocultar la contraseña' : 'Mostrar la contraseña'}
          onClick={() => { setTocado(true); setVer(!ver); }}><Icono key={ver ? 'abierto' : 'cerrado'} n={ver ? 'ojo' : 'ojo-abierto'} /></button>
      </span>
      {mayus && <span id={`${id}-mayus`} class="ayuda alta-mayus pta-pastilla" role="status"><Icono n="alerta" width="14" height="14" /> Tienes las mayúsculas activadas.</span>}
      {ayuda && <span id={`${id}-ayuda`} class={`ayuda${nueva ? ' pta-requisito' : ''}`}>{nueva && <DiezPuntos n={valor.length} />}{ayuda}</span>}
    </div>
  );
}


const PERSONAS_DEMO = [
  ['pelayo@fbe.demo', 'Pelayo', 'Coach: panel de atletas y programación', 'P'],
  ['ana@fbe.demo', 'Ana López', 'Atleta: semana 4 de su bloque de fuerza', 'A'],
  ['ruben@fbe.demo', 'Rubén Martín', 'Atleta: con una molestia lumbar', 'R'],
  ['carlos@fbe.demo', 'Carlos Vera', 'Atleta: recomposición, con cardio y dos semanas parado', 'C'],
  ['lucia@fbe.demo', 'Lucía Ferrer', 'Atleta: solo nutrición, con su recetario y su menú', 'L'],
  ['ivan@fbe.demo', 'Iván Prieto', 'Atleta: microciclos de 4 sesiones, 3 días por semana', 'I'],
];
// (FBE Esencial) en ?demo=esencial: quienes van por su cuenta, con la plantilla de la guía del vídeo
const PERSONAS_ESENCIAL = [
  ['marina@fbe.demo', 'Marina Ortega', 'FBE Esencial: acaba de entrar (su cuestionario y su semana 1)', 'M'],
  ['tomas@fbe.demo', 'Tomás Rey', 'FBE Esencial: ha terminado las cuatro semanas; sus marcas', 'T'],
  ['clara@fbe.demo', 'Clara Prieto', 'FBE Esencial: espera que Pelayo confirme su visto bueno médico', 'C'],
  ['ines@fbe.demo', 'Inés Gil', 'FBE Esencial con nutrición: prepara su plan de comida', 'I'],
  ['luciav@fbe.demo', 'Lucía Vidal', 'FBE Esencial: empieza de cero dentro de dos lunes (la espera)', 'L'],
  ['andresm@fbe.demo', 'Andrés Mora', 'FBE Esencial: ya entrena y empieza el lunes que viene', 'A'],
  ['carmen@fbe.demo', 'Carmen Soto', 'FBE Esencial con nutrición: su plan de comida, ajustado esta semana', 'S'],
  ['pelayo@fbe.demo', 'Pelayo', 'Coach: panel de atletas', 'P'],
];


// (diseño) Mientras se ve una pantalla de entrada, la barra del sistema sigue del color de la noche de la portada de arranque
// (la franja de arriba de estas pantallas, en diseno.css, bloque 17). (22/12/2026) Y al subir la hoja hasta la hora del iPhone, la
// franja vuelve y la hora va en negro: si no, lo escrito pasaba por debajo de ella
function useHojaArriba(caja) {
  const [arriba, setArriba] = useState(false);
  useEffect(() => {
    const mira = () => { const zona = parseFloat(getComputedStyle(document.body, '::before').height) || 0; setArriba(zona > 0 && (caja.current?.getBoundingClientRect().top ?? 999) < zona - 8); };
    mira(); addEventListener('scroll', mira, { passive: true }); addEventListener('resize', mira);
    return () => { removeEventListener('scroll', mira); removeEventListener('resize', mira); };
  }, []);
  return arriba;
}

// (belleza 456, v0.294) Al entrar, la puerta se abre sin fotograma gris: la noche se queda puesta (un telón encima de todo,
// con el mismo dibujo) hasta que lo siguiente está pintado (la bienvenida del día, que también es de noche, o Hoy con sus
// datos) y entonces se retira. Como mucho, 4 s. Y la tarjeta baja: una copia de la hoja (sin sus identificadores y sin la
// contraseña: en su sitio van puntos) se va por abajo, con «Entrar» ya en ✓ si se entró por el botón.
const quieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const MARCA_HECHO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function copiaDeLaHoja() {
  const caja = document.querySelector('.pta-noche .acceso-caja');
  if (!caja || quieto()) return null;
  const r = caja.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const c = caja.cloneNode(true);
  c.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  c.querySelectorAll('[for]').forEach((el) => el.removeAttribute('for'));
  const de = caja.querySelectorAll('input');
  c.querySelectorAll('input').forEach((el, i) => {
    const largo = String(de[i]?.value || '').length;
    // (v0.296) la copia es un adorno inerte y oculto al lector, pero cada campo conserva su nombre: sin su identificador,
    // la etiqueta ya no lo nombra
    const nombre = (de[i]?.id && caja.querySelector(`label[for="${de[i].id}"]`)?.textContent.trim()) || de[i]?.getAttribute('aria-label') || '';
    if (nombre) el.setAttribute('aria-label', nombre);
    el.removeAttribute('name'); el.setAttribute('autocomplete', 'off'); el.tabIndex = -1;
    el.value = el.type === 'password' || de[i]?.autocomplete === 'current-password' ? '•'.repeat(Math.min(largo, 24)) : String(de[i]?.value || '');
  });
  const b = c.querySelector('.pta-entrar');
  if (b && /pta-entrando|pta-hecho/.test(caja.querySelector('.pta-entrar')?.className || '')) { b.className = 'btn btn-primario btn-grande pta-entrar pta-hecho'; b.innerHTML = MARCA_HECHO; }
  c.classList.add('pta-baja');
  c.setAttribute('inert', '');
  c.style.left = `${r.left}px`; c.style.top = `${r.top}px`; c.style.width = `${r.width}px`; c.style.height = `${r.height}px`;
  return c;
}
export function telonDePuerta() {
  try {
    if (document.querySelector('.pta-telon')) return;
    const t = document.createElement('div');
    t.className = 'pta-telon';
    t.setAttribute('aria-hidden', 'true');
    const img = document.querySelector('img.pta-fondo');
    if (img?.currentSrc) { const c = document.createElement('img'); c.src = img.currentSrc; c.alt = ''; c.decoding = 'sync'; t.appendChild(c); }
    const hoja = copiaDeLaHoja();
    if (hoja) t.appendChild(hoja);
    document.body.appendChild(t);
    const t0 = Date.now();
    let hecho = false;
    const quitar = () => {
      if (hecho) return; hecho = true;
      clearInterval(mira); window.removeEventListener('fbe-siluetas-fuera', revisar);
      t.classList.add('pta-telon-fuera');
      setTimeout(() => t.remove(), 420);
    };
    // lo siguiente está pintado: la bienvenida (la del día o la de la primera vez), otra pantalla de la puerta (el código
    // de dos pasos, vincular el código: la de antes ya no está) o la app sin siluetas de carga; y la hoja ha tenido tiempo
    // de bajar. (belleza 471, v0.295) Con la app ya pintada se espera un instante más, por si lo que viene es una
    // bienvenida: así no se ve Hoy un fotograma antes del «Hola, Inés» (en un móvil que aún no ha visto las pantallas de
    // la primera vez, hasta 0,9 s; si no, 0,15 s).
    const vieja = document.querySelector('.acceso');
    let nuevoAqui = true;
    try { nuevoAqui = !localStorage.getItem('fbe-bienvenida-vista'); } catch { /* como si lo fuera */ }
    let desde = 0;
    const listo = () => {
      if (hoja && Date.now() - t0 <= 380) return false;
      if (document.querySelector('[data-bv], .bienvenida') || (!vieja?.isConnected && document.querySelector('.acceso-caja'))) return true;
      const dentro = !document.querySelector('.pta-noche, .acceso') && !!document.querySelector('nav.tabs') && !document.querySelector('.siluetas');
      if (!dentro) { desde = 0; return false; }
      desde ||= Date.now();
      return Date.now() - desde >= (nuevoAqui ? 900 : 150);
    };
    const revisar = () => requestAnimationFrame(() => { if (listo() || Date.now() - t0 > 4000) quitar(); });
    const mira = setInterval(revisar, 120);
    window.addEventListener('fbe-siluetas-fuera', revisar);
  } catch { /* sin telón: entra como siempre */ }
}

const esEsencial = (backend, enlace = null) => backend?.variante === 'esencial' || !!enlace?.esencial || (typeof document !== 'undefined' && document.documentElement.dataset.app === 'esencial');

// (belleza 451 a 453, v0.294) El marco de todas las pantallas de la puerta. La noche, a toda pantalla: el lobo bajo la luna
// (al activar, la puerta del gimnasio) ocupa la pantalla entera y el formulario va abajo, sobre cristal. Y cada app, con su
// nombre. Sin las imágenes (o con «ahorro de datos»), el marco de siempre.
function Marco({ vista = 'entrar', esencial = false, alEnviar = null, fondoDeSiempre = false, children }) {
  const idPuerta = vista === 'activar' ? 'puerta-gimnasio' : 'puerta-lobo';
  const deNoche = hayImagen(idPuerta);
  const nombre = esencial ? 'FBE Esencial' : 'FBE Equipo';
  const caja = useRef(null);
  const tapada = useHojaArriba(caja);
  useMarcaPagina('hay-puerta', deNoche && !tapada);   // (el cielo, también detrás de la hora del iPhone: puerta.css)
  useBarraDeNoche(!tapada);
  const Caja = alEnviar ? 'form' : 'div';
  return (
    <div class={`app${deNoche ? ' pta-noche' : ''}`} data-acc={vista}>
      {deNoche ? (
        <>
          <Imagen key={idPuerta} id={idPuerta} clase="pta-fondo" tamanos="(min-width: 900px) and (min-aspect-ratio: 1/1) 50vw, 100vw" prioridad />
          {/* (la marca, arriba a la izquierda, sobre el cielo: donde la lleva también la bienvenida del día) */}
          <div class="pta-marca"><Marca nombre={nombre} /></div>
        </>
      ) : fondoDeSiempre ? (
        <>
          {/* (imágenes, bloque T) la noche de arriba: el lobo bajo la luna al entrar; la puerta del gimnasio al activar la cuenta */}
          <Imagen key={vista === 'activar' ? 'activar' : 'acceso'} id={vista === 'activar' ? 'activar-fondo' : 'acceso-fondo'} clase="acceso-fondo" tamanos="(min-width: 700px) 480px, 85vw" prioridad />
          {/* (v0.200) y encima, el cielo de la hora: la luz del amanecer o del atardecer, o las estrellas de la noche */}
          <CieloHora clase="acceso-cielo" />
        </>
      ) : null}
      <div class="acceso"><Caja class="acceso-caja" ref={caja} onSubmit={alEnviar || undefined}>
        {!deNoche && <Marca nombre={nombre} />}
        {children}
      </Caja></div>
    </div>
  );
}

export function Acceso() {
  const { backend, modo } = useApp();
  // (alta, 2) con el enlace de la invitación, directamente «Activa tu cuenta», con su código
  const enlace = invitacionDelEnlace();
  // (464) si la sesión se acabó sin «Cerrar sesión», quien entró la última vez (más abajo, su email y su cursor)
  const [quien] = useState(quienEntro);
  // (La llegada a FBE Esencial, 16/12/2026) quien abre la app de iPhone sin cuenta (nunca ha entrado en este iPhone, o vio su
  // plan y no compró), cuando FBE Esencial ya se puede comprar: la portada en lugar del formulario. Mientras se pregunta a la
  // app si la compra está abierta, nada (un instante): así no asoma el formulario de entrar.
  const [llegada, setLlegada] = useState(leerLlegada);
  const llegadaPosible = !enlace && !quien && conComprasApple() && (modo !== 'demo' || probarLlegada()) && (!algunaVez() || llegadaPendiente(llegada));
  // (27/12/2026, apagado) «Tu plan antes de reservar»: desde la web, con «?miplan», las preguntas y su plan sin crear cuenta
  const [planWeb] = useState(() => !enlace && pidePlan(location.search, { demo: modo === 'demo', app: esApp() }));
  const [vista, setVista] = useState(enlace ? 'activar' : planWeb ? 'preguntas' : llegadaPosible ? 'cargando' : 'entrar'); // entrar | activar | recuperar | esencial | portada | preguntas | plan
  const [respuestas, setRespuestas] = useState(() => llegada?.respuestas || null);
  useEffect(() => {
    if (vista !== 'cargando') return;
    compraAbiertaAhora().then((si) => setVista((v) => (v === 'cargando' ? (si ? 'portada' : 'entrar') : v))).catch(() => setVista('entrar'));
  }, []);
  const [error, setError] = useState(errorDelEnlace);
  const [ocupado, setOcupado] = useState(false);
  // (alta, 6) el email que ya escribió al activar, si resulta que ya tenía cuenta (para entrar o recuperar la contraseña)
  const [email, setEmail] = useState('');
  // (belleza 455 y 464) quien entró la última vez (arriba): su email ya puesto y el cursor en la contraseña
  const primera = !algunaVez() && modo !== 'demo';
  // (diseño, tanda 12) al cambiar de formulario se empieza arriba: si no, viniendo de una pantalla más larga, el título
  // del nuevo quedaba cortado
  useEffect(() => { try { window.scrollTo(0, 0); } catch { /* */ } }, [vista]);
  const irActivar = () => { setError(null); setVista('activar'); };

  async function comoDemo(email) {
    setError(null);
    try { await backend.auth.entrar(email, 'demo'); } catch (e) { setError(e.message); }
  }
  // (456) al irse la puerta porque ya hay sesión, la noche se queda hasta que lo siguiente está pintado
  useEffect(() => () => { try { if (backend.auth.sesion()) telonDePuerta(); } catch { /* entra como siempre */ } }, []);
  // (v0.249) «Ver como…» del panel de FBE Esencial: en la demo, «?como=tomas» entra directamente con esa persona
  useEffect(() => { if (modo === 'demo') { const m = /[?&]como=([a-z]{2,12})(&|$)/.exec(location.search); if (m) comoDemo(`${m[1]}@fbe.demo`); } }, []);

  const esencial = esEsencial(backend, enlace);
  const deVuelta = !!quien && !email;
  const conApple = useEsencialApple((modo !== 'demo' || probarLlegada()) && !enlace);
  const enLlegada = ['cargando', 'portada', 'preguntas', 'plan', 'esencial'].includes(vista);
  // (desde «Entra en tu cuenta»: sin plan visto, a las preguntas; con su plan, a crear la cuenta)
  const irEmpezar = () => { setError(null); setVista(llegadaPendiente(llegada) ? 'esencial' : 'preguntas'); };
  return (
    <Marco vista={vista} esencial={esencial || enLlegada} fondoDeSiempre>
      {vista === 'cargando' && <div class="lle-cargando" aria-busy="true" />}
      {vista === 'portada' && <PortadaEsencial llegada={llegada} alEmpezar={() => setVista('preguntas')} alSeguir={() => setVista('esencial')}
        alEntrar={() => { setError(null); setVista('entrar'); }} alActivar={irActivar} />}
      {vista === 'preguntas' && <PreguntasLlegada inicial={respuestas} alVolver={() => { if (!planWeb) setVista('portada'); else if (modo === 'demo') setVista('entrar'); else location.assign(URL_ESENCIAL); }}
        alListo={(r) => { setRespuestas(r); setVista('plan'); }} />}
      {vista === 'plan' && respuestas && <PlanListo respuestas={respuestas} reserva={planWeb ? URL_ESENCIAL : null} alCuenta={() => { setLlegada(leerLlegada()); setVista('esencial'); }} alCambiar={() => setVista('preguntas')} />}
      {vista === 'entrar' && (
        <>
          {/* (FBE Esencial en el App Store) sin cuenta: empezar con FBE Esencial (crear la cuenta y elegir el plan) */}
          {conApple && !deVuelta && (
            <section class="alta-primera esc-entrada" aria-labelledby="esc-entrada-t">
              <strong id="esc-entrada-t">¿Aún no tienes cuenta?</strong>
              <span class="peq">Empieza con FBE Esencial: entrena por tu cuenta, con mis reglas de progresión.</span>
              <button type="button" class="btn btn-primario btn-grande" onClick={irEmpezar}>Empezar con FBE Esencial</button>
            </section>
          )}
          {/* (Android, 16/12/2026) la app de Google Play no vende nada: a quien no tiene cuenta, dónde hacerse de FBE Esencial,
              como texto (sin botón ni enlace: lo que Google permite a una app «solo para usar») */}
          {esAppAndroid() && !deVuelta && (
            <section class="alta-primera esc-entrada esc-android" aria-labelledby="esc-android-t">
              <strong id="esc-android-t">{SIN_CUENTA_ANDROID.titulo}</strong>
              <span class="peq">{SIN_CUENTA_ANDROID.texto}</span>
            </section>
          )}
          {/* (alta, 19) la primera vez en este móvil, lo primero: activar la cuenta con el código de la invitación */}
          {primera && (
            <section class="alta-primera" aria-labelledby="alta-primera-t">
              <strong id="alta-primera-t">¿Es tu primera vez?</strong>
              <span class="peq">Si te ha llegado una invitación, activa tu cuenta con su código.</span>
              <button type="button" class="btn btn-primario btn-grande" onClick={irActivar}>Activa tu cuenta</button>
            </section>
          )}
          <div class="pila-s">
            {/* (464) con la sesión caducada, «Vuelve a entrar», con tu nombre */}
            {deVuelta && quien.nombre && <p class="pta-quien"><span class="avatar" aria-hidden="true">{quien.nombre.charAt(0).toUpperCase()}</span>{quien.nombre}</p>}
            <h1>{deVuelta ? 'Vuelve a entrar' : 'Entra en tu cuenta'}</h1>
            <p class="lema">{esencial ? 'Tu plan de fuerza y el registro de cada serie.' : 'Tu programa y el registro de cada serie.'}</p>
          </div>
          {modo === 'demo' && (
            <div class="pila pta-demo">
              {/* (463) la demo, presentable: su cinta y cada persona en su ficha */}
              <div class="nota"><span class="pta-cinta">Demo</span> Esto es una demo con atletas ficticios. Elige con quién entrar:</div>
              {(backend.variante === 'esencial' ? PERSONAS_ESENCIAL : PERSONAS_DEMO).map(([correo, nombre, rol, ini]) => (
                <PersonaDemo key={correo} nombre={nombre} rol={rol} inicial={ini} alEntrar={() => comoDemo(correo)} />
              ))}
              <PersonaDemo nombre="Marta Gil" rol="Atleta nueva: activa su cuenta con el código FBE-MARTA-7K3PQ" inicial="M" alEntrar={() => setVista('activar')} />
            </div>
          )}
          <FormEntrar setError={setError} error={error} ocupado={ocupado} setOcupado={setOcupado} irRecuperar={() => setVista('recuperar')}
            emailInicial={email || (deVuelta ? quien.email : '')} alCursorEnClave={deVuelta} />
          {!primera && <div class="nota">¿Tienes un código de invitación? <button class="btn-texto" onClick={irActivar}>Activa tu cuenta</button></div>}
        </>
      )}
      {vista === 'activar' && <Activar volver={() => { setError(null); setVista('entrar'); }} codigoInicial={enlace?.codigo || null} esencial={!!enlace?.esencial}
        irEntrar={(e) => { setEmail(e || ''); setError(null); setVista('entrar'); }} irRecuperar={(e) => { setEmail(e || ''); setVista('recuperar'); }} />}
      {vista === 'recuperar' && <Recuperar volver={() => setVista('entrar')} emailInicial={email || (deVuelta ? quien.email : '')} />}
      {vista === 'esencial' && <CrearCuentaEsencial plan={llegadaPendiente(llegada) ? llegada : null} volver={() => { setError(null); setVista('entrar'); }}
        irEntrar={(e) => { setEmail(e || ''); setError(null); setVista('entrar'); }} irRecuperar={(e) => { setEmail(e || ''); setVista('recuperar'); }} />}
    </Marco>
  );
}

// (457) el email o la contraseña no son (y no otra cosa: sin cobertura, demasiados intentos…)
const noSonLasClaves = (err) => err?.codigo === 'invalid_credentials' || /contrase\u00f1a incorrectos/i.test(String(err?.message || ''));

function FormEntrar({ error, setError, ocupado, setOcupado, irRecuperar, emailInicial = '', alCursorEnClave = false }) {
  const { backend, modo } = useApp();
  const [email, setEmail] = useState(emailInicial || '');
  const [password, setPassword] = useState('');
  const [fallo, setFallo] = useState(0);
  // (456) «Entrar» se llena mientras entra y, al entrar, se vuelve ✓ (y la puerta se abre)
  const [hecho, setHecho] = useState(false);
  async function enviar(e) {
    e.preventDefault();
    setError(null); setOcupado(true);
    try { await backend.auth.entrar(email.trim(), password); setHecho(true); }
    catch (err) {
      setError(err.message);
      // (457) si la contraseña no es: el campo tiembla, un toque en la mano y lo escrito se queda
      if (noSonLasClaves(err)) { setFallo((n) => n + 1); vibrar('aviso'); }
    } finally { setOcupado(false); }
  }
  return (
    <form class="pila" onSubmit={enviar}>
      {error && <div class="error" role="alert">{error}</div>}
      <CampoPuerta id="acc-email" etiqueta="Email" icono="sobre" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellcheck={false} required valor={email} alCambiar={setEmail} />
      <CampoClave id="acc-pass" etiqueta="Contraseña" valor={password} alCambiar={setPassword} fallo={fallo} enfocar={alCursorEnClave}
        ayuda={modo === 'demo' ? 'En la demo, la contraseña de todas las cuentas es «demo».' : null} />
      <button class={`btn btn-primario btn-grande pta-entrar${ocupado ? ' pta-entrando' : ''}${hecho ? ' pta-hecho' : ''}`} disabled={ocupado || hecho} aria-label={hecho ? 'Entrando…' : undefined}>
        <span class="pta-llena" aria-hidden="true" />
        {hecho ? <Icono n="hecho" /> : <span class="pta-entrar-t">{ocupado ? 'Entrando…' : 'Entrar'}</span>}
      </button>
      <button type="button" class="btn-texto" onClick={irRecuperar}>He olvidado mi contraseña</button>
    </form>
  );
}

function Recuperar({ volver, emailInicial = '' }) {
  const { backend } = useApp();
  const [email, setEmail] = useState(emailInicial || '');
  const [hecho, setHecho] = useState(false);
  const [error, setError] = useState(null);
  async function enviar(e) {
    e.preventDefault();
    try { await backend.auth.recuperar(email.trim()); setHecho(true); } catch (err) { setError(err.message); }
  }
  return (
    <form class="pila" onSubmit={enviar}>
      {/* (459) enviado: el sobre con el sello del lobo, a quién se ha mandado y «Reenviar el enlace» con su cuenta atrás */}
      {hecho && <DibujoCorreo />}
      <h1>{hecho ? 'Revisa tu correo' : 'Recupera tu contraseña'}</h1>
      {hecho ? (
        <>
          <div class="nota">Si hay una cuenta con ese email, te llegará un enlace para crear una contraseña nueva.</div>
          <p class="pta-a-quien"><strong>{email.trim()}</strong></p>
          <Reenviar alReenviar={() => backend.auth.recuperar(email.trim())} />
        </>
      ) : (
        <>
          {error && <div class="error" role="alert">{error}</div>}
          <CampoPuerta id="rec-email" etiqueta="Email de tu cuenta" icono="sobre" type="email" required autoComplete="email" inputMode="email" autoCapitalize="none" spellcheck={false} valor={email} alCambiar={setEmail} />
          <button class="btn btn-primario btn-grande">Enviar enlace</button>
        </>
      )}
      <button type="button" class="btn-texto" onClick={volver}><Icono n="atras" /> Volver</button>
    </form>
  );
}


// (alta, 4) Por qué no vale el código (invitacion_estado, migración 097). Sin la 097 (f === true), la frase de siempre.
export function textoCodigoFallido(f) {
  if (!f) return null;
  const otro = f.esencial ? `Escribe a Pelayo (${CORREO_CONTACTO}) y te manda uno nuevo.` : 'Pide uno nuevo a tu coach.';
  switch (f.estado) {
    case 'no_existe': return 'Ese código no existe. Revisa que esté bien escrito: FBE y dos grupos de cinco letras y números (FBE-XXXXX-XXXXX).';
    case 'caducado': return `Ese código ha caducado. ${otro}`;
    case 'reemplazado': return 'Ese código ya no vale porque hay uno más nuevo: búscalo en el último mensaje de tu invitación.';
    case 'usado': return 'Ese código ya se usó para activar una cuenta. Si fuiste tú, cierra la sesión y entra con el email con el que la activaste.';
    case 'demasiados': return 'Demasiados intentos con códigos que no valen. Prueba dentro de una hora.';
    default: return 'El código no vale: puede que esté mal escrito o que haya caducado. Pide uno nuevo a quien te invitó.';
  }
}

const alEscribirCodigo = (poner) => (v, e) => {
  const el = e?.currentTarget;
  const alFinal = !el || el.selectionStart == null || el.selectionStart >= String(v).length;
  poner(formaDelCodigo(v, alFinal));
};

// (466) El campo del código: letra grande y ancha, su llave delante y, cuando tiene la forma de un código, su ✓ dorado
function CampoCodigo({ id, valor, alCambiar, ayuda = null }) {
  const vale = FORMATO.test(String(valor || '').trim());
  return (
    <div class="campo pta-campo pta-codigo" data-vale={vale ? '' : undefined}>
      <span class="pta-marco" data-lleno={valor ? '' : undefined}>
        <span class="pta-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM11.5 12H21M18 12v3M15 12v2" /></svg></span>
        <input id={id} class="entrada num pta-entrada" autoCapitalize="characters" autoComplete="one-time-code" autoCorrect="off" spellcheck={false} placeholder="FBE-XXXXX-XXXXX" required maxLength={24}
          value={valor} onInput={(e) => alEscribirCodigo(alCambiar)(e.currentTarget.value, e)} />
        <label for={id} class="pta-etq">Código de invitación</label>
        {vale && <span class="pta-vale" aria-hidden="true"><Icono n="hecho" /></span>}
      </span>
      {ayuda && <span class="ayuda">{ayuda}</span>}
    </div>
  );
}

// Cuenta creada pero sin vincular a una ficha de atleta (el código falló o se confirmó el email en otro dispositivo)
export function Vincular() {
  const { backend, api, recargar, salir, perfil, codigoFallido } = useApp();
  // (Entrar con Apple, 16/12/2026) el nombre que dio Apple, a su perfil antes de comprar (de él sale el de su ficha)
  useEffect(() => {
    let n = null;
    try { n = localStorage.getItem(CLAVE_NOMBRE_APPLE); } catch { /* */ }
    if (n) Promise.resolve(api?.cambiarNombre?.(n)).then(() => { try { localStorage.removeItem(CLAVE_NOMBRE_APPLE); } catch { /* */ } }).catch(() => {});
  }, []);
  const [f, setF] = useState(() => ({ codigo: codigoFallido ? '' : (invitacionDelEnlace()?.codigo || ''), privacidad: false, salud: false }));
  const [error, setError] = useState(() => textoCodigoFallido(codigoFallido));
  // (470) si el código no vale o está usado: qué ha pasado y, al lado, lo que se puede hacer
  const [fallido, setFallido] = useState(() => (codigoFallido && codigoFallido !== true ? codigoFallido : null));
  const [verPrivacidad, setVerPrivacidad] = useState(false);
  // (FBE Esencial en el App Store) sin ficha y sin código: los planes (con «Tengo un código de invitación»)
  const conApple = useEsencialApple(!codigoFallido && !invitacionDelEnlace()?.codigo);
  const [conCodigo, setConCodigo] = useState(false);
  const cambiar = (k) => (e) => setF({ ...f, [k]: e.currentTarget.type === 'checkbox' ? e.currentTarget.checked : e.currentTarget.value });
  if (conApple && !conCodigo) {
    return (
      <Marco vista="vincular" esencial>
        <PlanesEsencial cuentaId={backend.auth.sesion()?.user?.id} consentir={!leerActivacionPendiente()?.privacidad}
          alComprado={recargar} alCodigo={() => setConCodigo(true)} alSalir={salir} />
      </Marco>
    );
  }
  async function enviar(e) {
    e.preventDefault();
    if (!f.privacidad) { setError('Para continuar tienes que aceptar la política de privacidad.'); setFallido(null); return; }
    setError(null); setFallido(null);
    guardarActivacionPendiente({ codigo: f.codigo.trim(), privacidad: true, salud: f.salud });
    await recargar();
  }
  return (
    <Marco vista="vincular" esencial={esEsencial(backend)} alEnviar={enviar}>
      <div class="pila-s">
        <h1>Introduce tu código</h1>
        <p class="lema">Hola{perfil?.nombre ? `, ${perfil.nombre}` : ''}. Tu cuenta está creada; falta vincularla con el código de tu invitación.</p>
      </div>
      {error && (
        <div class={`error${fallido ? ' pta-fallido' : ''}`} role="alert">
          <span>{error}</span>
          {fallido?.estado === 'usado' && <button type="button" class="btn btn-peq" onClick={salir}><Icono n="salir" /> Cerrar sesión</button>}
          {fallido?.esencial && fallido?.estado === 'caducado' && <a class="btn btn-peq" href={`mailto:${CORREO_CONTACTO}`}><Icono n="enviar" /> {CORREO_CONTACTO}</a>}
        </div>
      )}
      <CampoCodigo id="vin-codigo" valor={f.codigo} alCambiar={(v) => setF({ ...f, codigo: v })} />
      <label class="casilla">
        <input type="checkbox" checked={f.privacidad} onChange={cambiar('privacidad')} />
        <span>He leído y acepto la <button type="button" class="btn-texto" style="padding:0;min-height:0" onClick={() => setVerPrivacidad(true)}>política de privacidad</button>.</span>
      </label>
      <label class="casilla">
        <input type="checkbox" checked={f.salud} onChange={cambiar('salud')} />
        <span>{TEXTO_CONSENTIMIENTO_SALUD}</span>
      </label>
      <button class="btn btn-primario btn-grande">Vincular cuenta</button>
      {conApple && <button type="button" class="btn-texto" onClick={() => setConCodigo(false)}><Icono n="atras" /> Ver los planes de FBE Esencial</button>}
      <button type="button" class="btn-texto" onClick={salir}><Icono n="salir" /> Cerrar sesión</button>
      {verPrivacidad && <Hoja titulo="Política de privacidad" alCerrar={() => setVerPrivacidad(false)}><TextoPrivacidad /></Hoja>}
    </Marco>
  );
}

// Tras abrir el enlace de recuperación: crear la contraseña nueva
export function NuevaPassword() {
  const { backend, recargar, aviso } = useApp();
  const [pass, setPass] = useState('');
  const [error, setError] = useState(null);
  return (
    <Marco vista="nueva" esencial={esEsencial(backend)} alEnviar={async (e) => {
      e.preventDefault();
      if (pass.length < 10) { setError('La contraseña necesita al menos 10 caracteres.'); return; }
      try { await backend.auth.cambiarPassword(pass); aviso('Contraseña cambiada'); try { history.replaceState(null, '', location.pathname); } catch { /* */ } await recargar(); }
      catch (err) { setError(err.message); }
    }}>
      <h1>Crea una contraseña nueva</h1>
      {error && <div class="error" role="alert">{error}</div>}
      <CampoClave id="np-pass" etiqueta="Contraseña nueva" valor={pass} alCambiar={setPass} nueva ayuda="Al menos 10 caracteres." />
      <button class="btn btn-primario btn-grande">Guardar y entrar</button>
    </Marco>
  );
}

// Segundo paso al entrar, para cuentas con la verificación en dos pasos activada
export function SegundoPaso() {
  const { backend, recargar, salir, modo } = useApp();
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState(0);
  const tiembla = useTiembla(fallo);
  async function enviar(e) {
    e.preventDefault();
    setOcupado(true); setError(null);
    try {
      const factores = (await backend.auth.mfa.factores()).filter((f) => f.estado === 'verified');
      let ultimoError = null;
      for (const f of factores) {
        try { await backend.auth.mfa.verificar(f.id, codigo); ultimoError = null; break; } catch (err) { ultimoError = err; }
      }
      if (ultimoError) throw ultimoError;
      await recargar();
    } catch (err) {
      setError(err.message); setOcupado(false); setFallo((n) => n + 1); vibrar('aviso');
      // (el cursor vuelve al código, con lo escrito seleccionado: al teclear, se sustituye)
      setTimeout(() => { try { const c = document.getElementById('sp-codigo'); c?.focus({ preventScroll: true }); c?.select(); } catch { /* */ } }, 0);
    }
  }
  return (
    <Marco vista="codigo" esencial={esEsencial(backend)} alEnviar={enviar}>
      <div class="pila-s">
        <h1>Código de verificación</h1>
        <p class="lema">Escribe el código de 6 cifras de tu app de verificación.</p>
      </div>
      {error && <div class="error" role="alert">{error}</div>}
      <div class="campo" ref={tiembla}>
        <label for="sp-codigo">Código</label>
        {/* (461) seis casillas grandes: pegar lo rellena todo y el móvil lo propone solo */}
        <Casillas id="sp-codigo" valor={codigo} alCambiar={(v) => setCodigo(v.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" required autoFocus />
        {modo === 'demo' && <span class="ayuda">En la demo, el código es 123456.</span>}
      </div>
      <button class="btn btn-primario btn-grande" disabled={ocupado || codigo.length < 6}>{ocupado ? 'Comprobando…' : 'Entrar'}</button>
      <button type="button" class="btn-texto" onClick={salir}><Icono n="salir" /> Cerrar sesión</button>
    </Marco>
  );
}


// ---------- Activa tu cuenta ----------
const FORMATO = /^FBE[-\s]?[A-Z0-9]{5}[-\s]?[A-Z0-9]{5}$/i;
const PASOS_ACTIVAR = ['Código', 'Contraseña', 'Listo'];
const pareceEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());

export function Activar({ volver, irEntrar, irRecuperar, codigoInicial = null, esencial = false }) {
  const { backend, modo } = useApp();
  const [f, setF] = useState({ codigo: codigoInicial || (modo === 'demo' ? 'FBE-MARTA-7K3PQ' : ''), nombre: '', email: '', password: '', privacidad: false, salud: false });
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [verPrivacidad, setVerPrivacidad] = useState(false);
  // (alta, 6) el email ya tiene cuenta: entrar con ella (el código se canjea al entrar, si aún no está vinculada)
  const [existe, setExiste] = useState(false);
  // (alta, 8) FBE Esencial sin el consentimiento de salud: se avisa una vez antes de seguir
  const [avisoSalud, setAvisoSalud] = useState(false);
  // (467) «Hola, Marta»: en cuanto el código tiene su forma y has escrito tu nombre (al salir del campo), la puerta te
  // llama por él. Es el nombre que escribes: la app no pregunta a nadie por tu código antes de crear la cuenta.
  const [nombreDicho, setNombreDicho] = useState('');
  // (468) sin saltos de altura al pasar a «Revisa tu correo»: la hoja guarda el alto del formulario
  const hoja = useRef(null);
  const [alto, setAlto] = useState(0);
  const cambiar = (k) => (e) => setF({ ...f, [k]: e.currentTarget.type === 'checkbox' ? e.currentTarget.checked : e.currentTarget.value });

  async function enviar(e) {
    e.preventDefault();
    setError(null); setExiste(false);
    if (!FORMATO.test(f.codigo.trim())) { setError('El código tiene este formato: FBE-XXXXX-XXXXX.'); return; }
    if (!f.nombre.trim()) { setError('Escribe tu nombre.'); return; }
    if (f.password.length < 10) { setError('La contraseña necesita al menos 10 caracteres.'); return; }
    if (!f.privacidad) { setError('Para activar la cuenta tienes que aceptar la política de privacidad.'); return; }
    if (esencial && !f.salud && !avisoSalud) { setAvisoSalud(true); return; }
    setOcupado(true);
    // El canje y los consentimientos los completa App al detectar la sesión nueva (también si hay que confirmar el email).
    guardarActivacionPendiente({ codigo: f.codigo.trim(), privacidad: true, salud: f.salud });
    try {
      const r = await backend.auth.registrar(f.email.trim(), f.password, f.nombre.trim());
      if (r?.confirmarEmail) { setAlto(hoja.current?.offsetHeight || 0); setConfirmar(true); return; }
    } catch (err) {
      if (err?.codigo === 'user_already_exists') setExiste(true);
      else setError(err.message);
    } finally {
      setOcupado(false);
    }
  }

  // (468) los tres tramos: el código, la cuenta (nombre, email y contraseña) y listo (con la privacidad aceptada)
  const conCodigo = FORMATO.test(f.codigo.trim());
  const conCuenta = conCodigo && !!f.nombre.trim() && pareceEmail(f.email) && f.password.length >= 10;
  const hechos = confirmar ? 3 : conCuenta && f.privacidad ? 3 : conCuenta ? 2 : conCodigo ? 1 : 0;
  const hola = conCodigo && nombreDicho ? nombreDePila(nombreDicho) : '';

  if (confirmar) {
    return (
      <div class="pila" style={alto ? { minHeight: `${alto}px` } : undefined}>
        <BarraPasos pasos={PASOS_ACTIVAR} hechos={3} />
        <RevisaCorreo email={f.email.trim()} cambiarEmail={() => setConfirmar(false)} volver={volver} />
      </div>
    );
  }

  return (
    <form class="pila" onSubmit={enviar} ref={hoja}>
      <BarraPasos pasos={PASOS_ACTIVAR} hechos={hechos} />
      <div class="pila-s">
        {hola && <p class="pta-hola" role="status">Hola, {hola}</p>}
        <h1>Activa tu cuenta</h1>
        {/* (469) con el enlace de FBE Esencial, lo que vas a encontrar, en una línea */}
        {esencial && <p class="lema pta-encuentras">Tu plan de fuerza y el registro de cada serie.</p>}
        <p class="lema">Con el código de tu invitación. Solo se usa una vez.</p>
      </div>
      {error && <div class="error" role="alert">{error}</div>}
      {existe && (
        <div class="nota pila-s alta-existe" role="alert">
          <span>Ya hay una cuenta con <strong>{f.email.trim()}</strong>. Si es tuya, entra con tu contraseña: tu código se aplicará al entrar.</span>
          <span class="fila-envolver">
            <button type="button" class="btn btn-primario btn-peq" onClick={() => irEntrar?.(f.email.trim())}>Entrar</button>
            <button type="button" class="btn btn-peq" onClick={() => irRecuperar?.(f.email.trim())}>He olvidado mi contraseña</button>
          </span>
        </div>
      )}
      <CampoCodigo id="act-codigo" valor={f.codigo} alCambiar={(v) => setF({ ...f, codigo: v })}
        ayuda={codigoInicial && f.codigo === codigoInicial ? 'Ya viene puesto desde tu invitación.' : null} />
      <CampoPuerta id="act-nombre" etiqueta="Tu nombre" icono="persona" autoComplete="given-name" required valor={f.nombre} alCambiar={(v) => setF({ ...f, nombre: v })} onBlur={() => setNombreDicho(f.nombre.trim())} />
      <CampoPuerta id="act-email" etiqueta="Email" icono="sobre" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellcheck={false} required valor={f.email} alCambiar={(v) => setF({ ...f, email: v })} />
      <CampoClave id="act-pass" etiqueta="Crea una contraseña" valor={f.password} alCambiar={(v) => setF({ ...f, password: v })} nueva ayuda="Al menos 10 caracteres." />
      <label class="casilla">
        <input type="checkbox" checked={f.privacidad} onChange={cambiar('privacidad')} />
        <span>He leído y acepto la <button type="button" class="btn-texto" style="padding:0;min-height:0" onClick={() => setVerPrivacidad(true)}>política de privacidad</button>.</span>
      </label>
      <label class="casilla">
        <input type="checkbox" checked={f.salud} onChange={(e) => { cambiar('salud')(e); setAvisoSalud(false); }} />
        <span>{TEXTO_CONSENTIMIENTO_SALUD} <span class="terciario">{esencial
          ? 'En FBE Esencial lo necesitas: sin él, la app no puede usar las preguntas de salud de tu cuestionario para prepararte el plan.'
          : 'Sin él podrás entrenar, pero no registrar peso, check-in ni molestias. Si te has apuntado a FBE Esencial, lo necesitas para que la app te prepare el plan.'}</span></span>
      </label>
      {avisoSalud && (
        <div class="nota alta-aviso-salud" role="alert">Sin el consentimiento de salud, la app no podrá prepararte el plan de FBE Esencial (lo podrás dar después, desde tu perfil). Si quieres seguir sin él, toca otra vez «Activar cuenta».</div>
      )}
      <button class="btn btn-primario btn-grande" disabled={ocupado}>{ocupado ? 'Activando…' : 'Activar cuenta'}</button>
      <button type="button" class="btn-texto" onClick={volver}><Icono n="atras" /> Ya tengo cuenta</button>
      {verPrivacidad && <Hoja titulo="Política de privacidad" alCerrar={() => setVerPrivacidad(false)}><TextoPrivacidad /></Hoja>}
    </form>
  );
}

// (alta, 7) «Revisa tu correo»: el enlace se abre en este móvil; si no llega, mirar en spam o en promociones y reenviarlo
// (una vez por minuto, como deja Supabase); y, si el email estaba mal, volver a escribirlo
// (belleza 459) con su dibujo (el sobre con el sello del lobo), los pasos uno debajo de otro, cada uno con su icono (son las
// mismas frases), y «Reenviar el enlace» con su cuenta atrás a la vista
// (La llegada a FBE Esencial, 16/12/2026) conCodigoCorreo: al crear la cuenta de FBE Esencial, el código de seis cifras del
// correo se escribe aquí y se sigue sin salir de la app (hace falta que el correo «Confirm signup» de Supabase lleve el
// código: mientras lleve solo el enlace, se puede seguir con el enlace, como siempre)
function RevisaCorreo({ email, cambiarEmail, volver, sinCodigo = false, conCodigoCorreo = false }) {
  const { backend } = useApp();
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  async function verificar(e) {
    e.preventDefault();
    const c = codigo.replace(/\D/g, '');
    if (c.length < 6) { setError('Escribe el código que te hemos enviado.'); return; }
    setError(null); setOcupado(true);
    try {
      await backend.auth.verificarCodigo(email, c);   // (con la sesión, la app sigue sola: los planes)
    } catch (err) {
      setError(err?.sinConexion ? err.message : 'Ese código no vale o ha caducado. Mira el último correo que te ha llegado o pide otro.');
      setOcupado(false);
    }
  }
  if (conCodigoCorreo) {
    return (
      <div class="pila">
        <DibujoCorreo />
        <h1>Revisa tu correo</h1>
        <p class="lema">Te hemos enviado un código a <strong>{email}</strong>. Escríbelo aquí para confirmar tu cuenta.</p>
        <form class="pila-s lle-codigo-f" onSubmit={verificar} noValidate>
          <label class="etq" for="lle-codigo">Código del correo</label>
          <input id="lle-codigo" class="entrada num lle-codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={codigo}
            onInput={(e) => { setError(null); setCodigo(e.currentTarget.value.replace(/\D/g, '').slice(0, 10)); }} />
          {error && <p class="error" role="alert">{error}</p>}
          <button class="btn btn-primario btn-grande" disabled={ocupado}>{ocupado ? 'Comprobando…' : 'Confirmar mi cuenta'}</button>
        </form>
        <ul class="pta-lista">
          <li><Icono n="reloj" /><p class="peq secundario">¿No te llega? Mira en spam o en promociones: a veces tarda unos minutos.</p></li>
          <li><Icono n="enlace" /><p class="peq secundario">Si en el correo hay un enlace en lugar de un código, ábrelo y vuelve aquí para entrar con tu email y tu contraseña.</p></li>
        </ul>
        <span class="fila-envolver">
          <Reenviar alReenviar={async () => { await backend.auth.reenviarConfirmacion?.(email); }} />
          <button type="button" class="btn-texto" onClick={cambiarEmail}>Me he equivocado de email</button>
        </span>
        <button type="button" class="btn-texto" onClick={volver}><Icono n="atras" /> Volver</button>
      </div>
    );
  }
  return (
    <div class="pila">
      <DibujoCorreo />
      <h1>Revisa tu correo</h1>
      <ul class="pta-lista">
        <li><Icono n="enviar" /><p class="lema">Te hemos enviado un enlace a <strong>{email}</strong>.</p></li>
        <li><Icono n="movil" /><p class="lema">{sinCodigo ? 'Ábrelo y vuelve aquí para entrar con tu email y tu contraseña.' : 'Ábrelo desde este móvil y tu cuenta quedará activada con tu código.'}</p></li>
        <li><Icono n="reloj" /><p class="peq secundario">¿No te llega? Mira en spam o en promociones: a veces tarda unos minutos.</p></li>
      </ul>
      <span class="fila-envolver">
        <Reenviar alReenviar={async () => { await backend.auth.reenviarConfirmacion?.(email); }} />
        <button type="button" class="btn-texto" onClick={cambiarEmail}>Me he equivocado de email</button>
      </span>
      <button type="button" class="btn-texto" onClick={volver}><Icono n="atras" /> Volver</button>
    </div>
  );
}

// (FBE Esencial en el App Store, 15/12/2026) Crear la cuenta sin código, para elegir después el plan de FBE Esencial y
// comprarlo con Apple (solo en la app de iPhone con la compra, desde el 3/1; en pruebas, siempre). Como «Activa tu cuenta»
// sin el código: los consentimientos se guardan al tener ficha (App, como siempre) y, con la sesión, salen los planes.
// (La llegada a FBE Esencial, 16/12/2026) plan: el que acaba de ver («Crea tu cuenta para guardar tu plan»); con la app que
// lo trae (compilación 35 en adelante), «Continuar con Apple» (sin contraseña ni correo que confirmar), con las dos casillas
// antes, que valen para las dos formas; y, con el correo, el código del correo en la propia app.
function CrearCuentaEsencial({ plan = null, volver, irEntrar, irRecuperar }) {
  const { backend } = useApp();
  const [f, setF] = useState({ nombre: '', email: '', password: '', privacidad: false, salud: false });
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [existe, setExiste] = useState(false);
  const [avisoSalud, setAvisoSalud] = useState(false);
  const [verPrivacidad, setVerPrivacidad] = useState(false);
  const apple = conEntrarApple();
  const cambiar = (k) => (e) => setF({ ...f, [k]: e.currentTarget.type === 'checkbox' ? e.currentTarget.checked : e.currentTarget.value });
  // (las dos casillas, antes de crear la cuenta de cualquiera de las dos formas)
  const consentimientos = () => {
    if (!f.privacidad) { setError('Para crear la cuenta tienes que aceptar la política de privacidad.'); return false; }
    if (!f.salud && !avisoSalud) { setAvisoSalud(true); return false; }
    return true;
  };
  async function enviar(e) {
    e.preventDefault();
    setError(null); setExiste(false);
    if (!f.nombre.trim()) { setError('Escribe tu nombre.'); return; }
    if (f.password.length < 10) { setError('La contraseña necesita al menos 10 caracteres.'); return; }
    if (!consentimientos()) return;
    setOcupado(true);
    guardarActivacionPendiente({ privacidad: true, salud: f.salud });
    try {
      const r = await backend.auth.registrar(f.email.trim(), f.password, f.nombre.trim());
      if (r?.confirmarEmail) setConfirmar(true);
    } catch (err) {
      if (err?.codigo === 'user_already_exists') setExiste(true);
      else setError(err.message);
    } finally {
      setOcupado(false);
    }
  }
  // Entrar con Apple: la hoja de Apple (FbeApp.entrarConApple) y, con su token, la cuenta (nueva o la que ya tenía con Apple)
  async function conApple() {
    setError(null); setExiste(false);
    if (!consentimientos()) return;
    setOcupado('apple');
    guardarActivacionPendiente({ privacidad: true, salud: f.salud });
    try {
      const r = await Promise.resolve(pluginNativo('FbeApp')?.entrarConApple?.()).catch(() => null);
      if (r?.estado === 'cancelada') return;
      if (r?.estado !== 'hecha' || !r.token) { setError('No se ha podido continuar con Apple. Inténtalo de nuevo o crea la cuenta con tu email.'); return; }
      const nombre = [r.nombre, r.apellidos].filter(Boolean).join(' ').trim();
      if (nombre) { try { localStorage.setItem(CLAVE_NOMBRE_APPLE, nombre.slice(0, 60)); } catch { /* */ } }
      vibrar('hecho');
      await backend.auth.entrarConApple(r.token, r.nonce);
      // (134) su permiso de Apple, para poder retirarlo si un día borra la cuenta (la compilación 36 manda el código)
      if (r.codigo) backend.funcion?.('apple-compras', { codigo: r.codigo }).catch(() => {});
    } catch (err) {
      setError(err?.sinConexion ? err.message : 'No se ha podido continuar con Apple. Inténtalo de nuevo o crea la cuenta con tu email.');
    } finally {
      setOcupado(false);
    }
  }
  if (confirmar) return <RevisaCorreo email={f.email.trim()} cambiarEmail={() => setConfirmar(false)} volver={() => irEntrar?.(f.email.trim())} sinCodigo conCodigoCorreo />;
  const casillas = (
    <>
      <label class="casilla">
        <input type="checkbox" checked={f.privacidad} onChange={cambiar('privacidad')} />
        <span>He leído y acepto la <button type="button" class="btn-texto" style="padding:0;min-height:0" onClick={() => setVerPrivacidad(true)}>política de privacidad</button>.</span>
      </label>
      <label class="casilla">
        <input type="checkbox" checked={f.salud} onChange={(e) => { cambiar('salud')(e); setAvisoSalud(false); }} />
        <span>{TEXTO_CONSENTIMIENTO_SALUD} <span class="terciario">En FBE Esencial lo necesitas: sin él, la app no puede usar las preguntas de salud de tu cuestionario para prepararte el plan.</span></span>
      </label>
      {avisoSalud && <div class="nota alta-aviso-salud" role="alert">{apple
        ? 'Sin el consentimiento de salud, la app no podrá prepararte el plan de FBE Esencial (lo podrás dar después, desde tu perfil). Si quieres seguir sin él, toca otra vez «Continuar con Apple» o «Crear cuenta».'
        : 'Sin el consentimiento de salud, la app no podrá prepararte el plan de FBE Esencial (lo podrás dar después, desde tu perfil). Si quieres seguir sin él, toca otra vez «Crear cuenta».'}</div>}
    </>
  );
  return (
    <form class="pila" onSubmit={enviar}>
      <div class="pila-s">
        <h1>{plan ? 'Crea tu cuenta para guardar tu plan' : 'Crea tu cuenta'}</h1>
        <p class="lema">{plan ? 'Así lo tienes guardado. Después eliges tu suscripción.' : 'Para empezar con FBE Esencial. Después eliges tu plan.'}</p>
        {plan && <p class="lle-tu-plan"><span class="lle-tu-plan-i"><Icono n="estrella" width="16" height="16" /></span> <span><span class="peq secundario">Tu plan</span> <strong>{resumenPlan(plan)}</strong></span></p>}
      </div>
      {error && <div class="error" role="alert">{error}</div>}
      {existe && (
        <div class="nota pila-s alta-existe" role="alert">
          <span>Ya hay una cuenta con <strong>{f.email.trim()}</strong>. Si es tuya, entra con tu contraseña.</span>
          <span class="fila-envolver">
            <button type="button" class="btn btn-primario btn-peq" onClick={() => irEntrar?.(f.email.trim())}>Entrar</button>
            <button type="button" class="btn btn-peq" onClick={() => irRecuperar?.(f.email.trim())}>He olvidado mi contraseña</button>
          </span>
        </div>
      )}
      {apple && (
        <>
          {casillas}
          <button type="button" class="btn btn-grande lle-apple" disabled={!!ocupado} onClick={conApple}>
            <svg class="lle-apple-i" viewBox="0 0 17 20" aria-hidden="true"><path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.4c-1.9 3.2-.5 8 1.3 10.6.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.9 3.4-.9s2 .9 3.4.8c1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-3-4.3zM11.5 3c.7-.9 1.2-2.1 1.1-3.3-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.2 1.1.1 2.3-.6 3-1.5z" /></svg>
            {ocupado === 'apple' ? 'Un momento…' : 'Continuar con Apple'}
          </button>
          <p class="lle-o" role="separator"><span>o con tu email</span></p>
        </>
      )}
      <CampoPuerta id="esc-nombre" etiqueta="Tu nombre" icono="persona" autoComplete="given-name" required valor={f.nombre} alCambiar={(v) => setF({ ...f, nombre: v })} />
      <CampoPuerta id="esc-email" etiqueta="Email" icono="sobre" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellcheck={false} required valor={f.email} alCambiar={(v) => setF({ ...f, email: v })} />
      <CampoClave id="esc-pass" etiqueta="Crea una contraseña" valor={f.password} alCambiar={(v) => setF({ ...f, password: v })} nueva ayuda="Al menos 10 caracteres." />
      {!apple && casillas}
      <button class="btn btn-primario btn-grande" disabled={!!ocupado}>{ocupado === true ? 'Creando…' : 'Crear cuenta'}</button>
      <button type="button" class="btn-texto" onClick={volver}><Icono n="atras" /> Ya tengo cuenta</button>
      {verPrivacidad && <Hoja titulo="Política de privacidad" alCerrar={() => setVerPrivacidad(false)}><TextoPrivacidad /></Hoja>}
    </form>
  );
}
